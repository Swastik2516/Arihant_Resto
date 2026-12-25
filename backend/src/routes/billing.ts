import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { Order } from '../models/Order';
import { Bill } from '../models/Bill';
import { Payment } from '../models/Payment';
import { Customer } from '../models/Customer';
import { RestaurantTable } from '../models/RestaurantTable';
import { KitchenOrder } from '../models/KitchenOrder';
import { PrintJob } from '../models/PrintJob';
import { getOrCreateSettings } from '../services/settingsService';
import { nextInvoiceNumber } from '../services/sequenceService';
import { currentFinancialYear, parseISTDateRange } from '../utils/dates';
import { ok, paginated } from '../utils/response';
import { logAudit } from '../services/auditService';
import { formatBillReceipt } from '../utils/receiptFormatter';

const router = Router();
router.use(requireAuth);

router.get('/bills', asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter: Record<string, unknown> = {};
  const search = String(req.query.search || '').trim();
  if (search) {
    filter.$or = [
      { invoiceNumber: { $regex: search, $options: 'i' } },
      { orderNumber: { $regex: search, $options: 'i' } },
      { customerName: { $regex: search, $options: 'i' } },
      { customerPhone: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.orderType) filter.orderType = req.query.orderType;
  if (req.query.status) filter.status = req.query.status;
  const { start, end } = parseISTDateRange(
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined
  );
  if (start || end) filter.createdAt = { ...(start ? { $gte: start } : {}), ...(end ? { $lte: end } : {}) };
  const [items, total] = await Promise.all([
    Bill.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Bill.countDocuments(filter),
  ]);
  paginated(res, items, total, page, limit);
}));

router.get('/bills/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const bill = await Bill.findById(req.params.id);
  if (!bill) throw new AppError('Bill not found', 404);
  ok(res, bill);
}));

router.post('/bills', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    orderId: z.string(),
    idempotencyKey: z.string().trim().min(1).optional(),
  }).parse(req.body);
  if (data.idempotencyKey) {
    const existing = await Bill.findOne({ idempotencyKey: data.idempotencyKey });
    if (existing) { ok(res, existing); return; }
  }
  const session = await mongoose.startSession();
  let bill: InstanceType<typeof Bill> | undefined;
  let printSettings: Awaited<ReturnType<typeof getOrCreateSettings>> | undefined;
  let isNewBill = false;
  await session.withTransaction(async () => {
    const order = await Order.findById(data.orderId).session(session);
    if (!order) throw new AppError('Order not found', 404);
    if (order.status === 'CANCELLED') throw new AppError('Cancelled orders cannot be billed', 400);
    const existing = await Bill.findOne({ orderId: order._id, status: 'FINAL' } as Record<string, unknown>).session(session);
    if (existing) { bill = existing; return; }
    printSettings = await getOrCreateSettings();
    const invoiceNumber = await nextInvoiceNumber(printSettings.invoicePrefix, currentFinancialYear(), session);
    [bill] = await Bill.create([{
      invoiceNumber,
      financialYear: currentFinancialYear(),
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      tableNumber: order.tableNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      items: order.items.map(i => ({
        name: i.name, itemCode: i.itemCode, variant: i.variant, quantity: i.quantity,
        unitPricePaise: i.unitPricePaise, totalPaise: i.totalPaise,
      })),
      subtotalPaise: order.subtotalPaise,
      discountPaise: order.discountPaise,
      parcelChargePaise: order.parcelChargePaise,
      taxPaise: order.taxPaise,
      cgstPaise: order.cgstPaise,
      sgstPaise: order.sgstPaise,
      igstPaise: order.igstPaise,
      gstRatePercent: order.gstRatePercent,
      taxMode: order.taxMode,
      gstStatusSnapshot: order.gstStatusSnapshot,
      gstinSnapshot: printSettings.gstStatus === 'REGISTERED' ? printSettings.gstin : undefined,
      isInterState: false,
      roundOffPaise: order.roundOffPaise,
      grandTotalPaise: order.grandTotalPaise,
      balancePaise: order.grandTotalPaise,
      paymentMethod: 'PENDING',
      paymentStatus: 'UNPAID',
      status: 'FINAL',
      idempotencyKey: data.idempotencyKey,
      finalizedAt: new Date(),
      createdBy: req.manager!.id,
    }], { session });
    isNewBill = true;
  });
  session.endSession();
  // Queue print job AFTER transaction commits — only when using the local print service.
  // In browser mode (PRINT_MODE=browser) the frontend handles printing via window.print().
  let printJobId: string | undefined;
  if (isNewBill && bill && printSettings && process.env.PRINT_MODE !== 'browser') {
    try {
      const pj = await PrintJob.create({
        type: 'BILL',
        referenceId: String(bill._id),
        referenceNumber: bill.invoiceNumber,
        printerName: printSettings.printerName || '',
        copies: printSettings.billCopies || 1,
        content: formatBillReceipt(bill, printSettings, false),
        status: 'QUEUED',
        createdBy: req.manager!.id,
      });
      printJobId = String(pj._id);
    } catch { /* print job failure must not block bill response */ }
  }
  ok(res, { ...bill!.toObject(), printJobId }, 201);
}));

router.post('/bills/:id/payments', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    method: z.enum(['CASH','UPI','CARD']),
    amountPaise: z.number().int().positive(),
    receivedPaise: z.number().int().positive().optional(),
    transactionRef: z.string().trim().max(200).optional(),
    idempotencyKey: z.string().trim().min(1).optional(),
  }).parse(req.body);
  if (data.idempotencyKey) {
    const existing = await Payment.findOne({ idempotencyKey: data.idempotencyKey });
    if (existing) { ok(res, existing); return; }
  }
  const session = await mongoose.startSession();
  let payment;
  await session.withTransaction(async () => {
    const bill = await Bill.findById(req.params.id).session(session);
    if (!bill || bill.status !== 'FINAL') throw new AppError('Final bill not found', 404);
    if (data.amountPaise > bill.balancePaise) throw new AppError('Payment would exceed bill balance', 400);
    if (data.method === 'CASH' && data.receivedPaise != null && data.receivedPaise < data.amountPaise) {
      throw new AppError('Cash received is less than payment amount', 400);
    }
    [payment] = await Payment.create([{
      billId: bill._id,
      invoiceNumber: bill.invoiceNumber,
      method: data.method,
      amountPaise: data.amountPaise,
      receivedPaise: data.method === 'CASH' ? data.receivedPaise : undefined,
      changePaise: data.method === 'CASH' && data.receivedPaise != null ? data.receivedPaise - data.amountPaise : 0,
      transactionRef: data.transactionRef,
      status: data.method === 'UPI' ? 'PENDING' : 'CONFIRMED',
      recordedBy: req.manager!.id,
      idempotencyKey: data.idempotencyKey,
    }], { session });
    if (data.method !== 'UPI') {
      bill.paidPaise += data.amountPaise;
      bill.balancePaise = bill.grandTotalPaise - bill.paidPaise;
      bill.paymentStatus = bill.balancePaise === 0 ? 'PAID' : 'PARTIAL';
      bill.paymentMethod = bill.paidPaise >= bill.grandTotalPaise ? data.method : 'MIXED';
      await bill.save({ session });
      if (bill.paymentStatus === 'PAID') {
        // Free the table
        if (bill.tableNumber) {
          await RestaurantTable.findOneAndUpdate({ tableNumber: bill.tableNumber }, {
            status: 'AVAILABLE', $unset: { activeOrderId: 1, occupiedSince: 1 },
          }, { session });
        }
        // Delete transient operational records — Bill is the permanent revenue record
        await KitchenOrder.deleteMany({ orderId: bill.orderId }, { session });
        await Payment.deleteMany({ billId: bill._id }, { session });
        await Order.findByIdAndDelete(bill.orderId, { session });
      } else {
        await Order.findByIdAndUpdate(bill.orderId, {
          paymentStatus: bill.paymentStatus, status: 'SERVED',
        }, { session });
      }
    }
  });
  session.endSession();
  ok(res, payment, 201);
}));

router.post('/payments/:id/confirm', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({ transactionRef: z.string().trim().min(1).max(200) }).parse(req.body);
  const session = await mongoose.startSession();
  let payment;
  await session.withTransaction(async () => {
    payment = await Payment.findById(req.params.id).session(session);
    if (!payment || payment.method !== 'UPI') throw new AppError('Pending UPI payment not found', 404);
    if (payment.status !== 'PENDING') throw new AppError('UPI payment is no longer pending confirmation', 409);

    const bill = await Bill.findById(payment.billId).session(session);
    if (!bill || bill.status !== 'FINAL') throw new AppError('Final bill not found', 404);
    if (payment.amountPaise > bill.balancePaise) {
      throw new AppError('Payment exceeds the remaining bill balance', 409);
    }

    payment.status = 'CONFIRMED';
    payment.transactionRef = data.transactionRef;
    payment.confirmedBy = new mongoose.Types.ObjectId(req.manager!.id);
    payment.confirmedAt = new Date();
    await payment.save({ session });

    bill.paidPaise += payment.amountPaise;
    bill.balancePaise = bill.grandTotalPaise - bill.paidPaise;
    bill.paymentStatus = bill.balancePaise === 0 ? 'PAID' : 'PARTIAL';
    bill.paymentMethod = bill.balancePaise === 0 ? 'UPI' : 'MIXED';
    await bill.save({ session });

    if (bill.paymentStatus === 'PAID') {
      if (bill.tableNumber) {
        await RestaurantTable.findOneAndUpdate({ tableNumber: bill.tableNumber }, {
          status: 'AVAILABLE', $unset: { activeOrderId: 1, occupiedSince: 1 },
        }, { session });
      }
      await KitchenOrder.deleteMany({ orderId: bill.orderId }, { session });
      await Payment.deleteMany({ billId: bill._id }, { session });
      await Order.findByIdAndDelete(bill.orderId, { session });
    } else {
      await Order.findByIdAndUpdate(bill.orderId, {
        paymentStatus: bill.paymentStatus, status: 'SERVED',
      }, { session });
    }
  });
  session.endSession();
  ok(res, payment);
}));

router.post('/bills/:id/cancel', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({ reason: z.string().trim().min(1).max(500) }).parse(req.body);
  const bill = await Bill.findById(req.params.id);
  if (!bill) throw new AppError('Bill not found', 404);
  if (bill.paidPaise > 0) throw new AppError('Use a refund/adjustment record for paid bills', 400);
  bill.status = 'CANCELLED';
  bill.cancelReason = data.reason;
  bill.cancelledBy = new mongoose.Types.ObjectId(req.manager!.id);
  bill.cancelledAt = new Date();
  await bill.save();
  await logAudit({ actorId: req.manager!.id, actorUsername: req.manager!.username, action: 'BILL_CANCELLED', entityType: 'Bill', entityId: String(bill._id), details: { reason: data.reason } });
  ok(res, bill);
}));

router.post('/bills/:id/reprint', asyncHandler(async (req: AuthRequest, res: Response) => {
  const bill = await Bill.findByIdAndUpdate(req.params.id, { $inc: { reprintCount: 1 } }, { returnDocument: 'after' });
  if (!bill) throw new AppError('Bill not found', 404);
  // Queue a duplicate-copy print job only when using the local print service
  let printJobId: string | undefined;
  if (process.env.PRINT_MODE !== 'browser') {
    try {
      const settings = await getOrCreateSettings();
      const pj = await PrintJob.create({
        type: 'BILL',
        referenceId: String(bill._id),
        referenceNumber: bill.invoiceNumber,
        printerName: settings.printerName || '',
        copies: 1,
        content: formatBillReceipt(bill, settings, true),
        status: 'QUEUED',
        createdBy: req.manager!.id,
      });
      printJobId = String(pj._id);
    } catch { /* non-fatal */ }
  }
  ok(res, { ...bill.toObject(), printJobId });
}));

export default router;
