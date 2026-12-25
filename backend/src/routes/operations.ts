import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { FoodItem } from '../models/FoodItem';
import { RestaurantTable } from '../models/RestaurantTable';
import { Order } from '../models/Order';
import { KitchenOrder } from '../models/KitchenOrder';
import { Bill, InvoiceCounter } from '../models/Bill';
import { Payment } from '../models/Payment';
import { Customer } from '../models/Customer';
import { Manager } from '../models/Manager';
import { PrintJob } from '../models/PrintJob';
import { getOrCreateSettings } from '../services/settingsService';
import { calculateOrderFinancials } from '../services/taxService';
import { nextOrderNumber, nextKotNumber, nextInvoiceNumber } from '../services/sequenceService';
import { currentFinancialYear, startOfTodayIST, endOfTodayIST, startOfMonthIST } from '../utils/dates';
import { ok, paginated } from '../utils/response';
import { logAudit } from '../services/auditService';
import { formatKotReceipt } from '../utils/receiptFormatter';

const router = Router();
router.use(requireAuth);

const orderItemInputSchema = z.object({
  foodItemId: z.string(),
  variant: z.string().trim().min(1).max(40).default('FULL'),
  quantity: z.number().int().positive(),
  instructions: z.string().trim().max(500).optional(),
});

const discountValueSchema = z.number().min(0);

function priceForVariant(
  food: { name: string; pricePaise: number; halfPricePaise?: number; variants: Array<{ name: string; pricePaise: number }> },
  variantName: string
): number {
  const variant = food.variants.find(item => item.name.toLocaleLowerCase() === variantName.toLocaleLowerCase());
  if (variant) return variant.pricePaise;
  if (variantName === 'HALF' && food.halfPricePaise != null) return food.halfPricePaise;
  if (variantName === 'FULL' && !food.variants.length) return food.pricePaise;
  if (food.variants.length || variantName !== 'FULL') {
    throw new AppError(`Select a valid variant for ${food.name}.`, 400);
  }
  return food.pricePaise;
}

router.get('/orders', asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const filter: Record<string, unknown> = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.active === 'true') filter.status = { $in: ['PENDING','CONFIRMED','PREPARING','READY','SERVED'] };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);
  paginated(res, items, total, page, limit);
}));

router.get('/orders/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  ok(res, order);
}));

router.post('/orders', asyncHandler(async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    orderType: z.enum(['DINE_IN','PARCEL','PARTY']),
    tableId: z.string().optional(),
    customerId: z.string().optional(),
    customerName: z.string().trim().max(120).optional(),
    customerPhone: z.string().trim().max(30).optional(),
    discountType: z.enum(['PERCENT','FIXED']).default('FIXED'),
    discountValue: discountValueSchema.default(0),
    isInterState: z.boolean().optional(),
    items: z.array(orderItemInputSchema).min(1),
  }).superRefine((data, context) => {
    if (data.discountType === 'PERCENT' && data.discountValue > 100) {
      context.addIssue({ code: 'custom', path: ['discountValue'], message: 'Percentage discount cannot exceed 100.' });
    }
  });
  const data = schema.parse(req.body);

  let createdOrder;
  if (data.tableId) {
    const table = await RestaurantTable.findOne({ _id: data.tableId, isActive: true });
    if (!table) throw new AppError('Table not found', 404);
    if (table.status === 'OCCUPIED' && table.activeOrderId) throw new AppError('Table already has an active order', 409);
  }
  const ids = data.items.map(i => i.foodItemId);
  const foods = await FoodItem.find({ _id: { $in: ids }, isActive: true, isAvailable: true });
  if (foods.length !== new Set(ids).size) throw new AppError('One or more food items are unavailable', 400);
  const foodMap = new Map(foods.map(f => [String(f._id), f]));
  const items = data.items.map(i => {
    const food = foodMap.get(i.foodItemId)!;
    const unitPricePaise = priceForVariant(food, i.variant);
    return {
      foodItemId: food._id,
      name: food.name,
      itemCode: food.itemCode,
      variant: i.variant,
      unitPricePaise,
      quantity: i.quantity,
      totalPaise: unitPricePaise * i.quantity,
      instructions: i.instructions,
      kotSent: false,
      kotSentQty: 0,
    };
  });
  const settings = await getOrCreateSettings();
  const totals = calculateOrderFinancials({
    items: items.map(i => ({ unitPricePaise: i.unitPricePaise, quantity: i.quantity })),
    orderType: data.orderType,
    discountType: data.discountType,
    discountValue: data.discountValue,
    settings,
    isInterState: data.isInterState,
  });
  const orderNumber = await nextOrderNumber();
  let tableNumber: number | undefined;
  if (data.tableId) {
    const table = await RestaurantTable.findById(data.tableId);
    tableNumber = table?.tableNumber;
  }
  [createdOrder] = await Order.create([{
    orderNumber,
    orderType: data.orderType,
    tableId: data.tableId,
    tableNumber,
    customerId: data.customerId,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    items,
    ...totals,
    status: 'PENDING',
    createdBy: req.manager!.id,
  }]);
  if (data.tableId) {
    await RestaurantTable.findByIdAndUpdate(data.tableId, {
      status: 'OCCUPIED', activeOrderId: createdOrder._id, occupiedSince: new Date(),
    });
  }
  ok(res, createdOrder, 201);
}));

router.post('/orders/:id/items', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    items: z.array(orderItemInputSchema).default([]),
    discountType: z.enum(['PERCENT','FIXED']).optional(),
    discountValue: discountValueSchema.optional(),
  }).superRefine((value, context) => {
    if (!value.items.length && value.discountType === undefined && value.discountValue === undefined) {
      context.addIssue({ code: 'custom', message: 'Add an item or provide discount details.' });
    }
    if (value.discountType === 'PERCENT' && value.discountValue !== undefined && value.discountValue > 100) {
      context.addIssue({ code: 'custom', path: ['discountValue'], message: 'Percentage discount cannot exceed 100.' });
    }
  }).parse(req.body);
  const order = await Order.findById(req.params.id);
  if (!order || ['COMPLETED','CANCELLED'].includes(order.status)) throw new AppError('Active order not found', 404);
  if (data.discountType !== undefined) order.discountType = data.discountType;
  if (data.discountValue !== undefined) order.discountValue = data.discountValue;
  for (const input of data.items) {
    const food = await FoodItem.findOne({ _id: input.foodItemId, isActive: true, isAvailable: true });
    if (!food) throw new AppError('One or more food items are unavailable', 400);
    const unitPricePaise = priceForVariant(food, input.variant);
    const existing = order.items.find(i => String(i.foodItemId) === input.foodItemId && i.variant === input.variant);
    if (existing) {
      // Only add the NEW quantity on top — do NOT reset kotSentQty so the
      // KOT endpoint can correctly identify only the unsent delta.
      existing.quantity += input.quantity;
      existing.totalPaise = existing.unitPricePaise * existing.quantity;
    } else {
      order.items.push({
        foodItemId: food._id, name: food.name, itemCode: food.itemCode, variant: input.variant,
        unitPricePaise, quantity: input.quantity, totalPaise: unitPricePaise * input.quantity,
        instructions: input.instructions, kotSent: false, kotSentQty: 0,
      } as never);
    }
  }
  const settings = await getOrCreateSettings();
  const totals = calculateOrderFinancials({
    items: order.items.map(i => ({ unitPricePaise: i.unitPricePaise, quantity: i.quantity })),
    orderType: order.orderType,
    discountType: order.discountType,
    discountValue: order.discountValue,
    settings,
  });
  Object.assign(order, totals);
  await order.save();
  ok(res, order);
}));

router.patch('/orders/:id/status', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({ status: z.enum(['PENDING','CONFIRMED','PREPARING','READY','SERVED','COMPLETED','CANCELLED']), reason: z.string().trim().max(500).optional() }).parse(req.body);
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (data.status === 'CANCELLED') {
    if (order.status === 'CONFIRMED' || order.status === 'PREPARING' || order.status === 'READY') {
      if (!data.reason) throw new AppError('Cancellation reason is required', 400);
    }
    order.cancelReason = data.reason;
    order.cancelledBy = new mongoose.Types.ObjectId(req.manager!.id);
    order.cancelledAt = new Date();
  }
  order.status = data.status;
  await order.save();
  if ((data.status === 'CANCELLED' || data.status === 'COMPLETED') && order.tableId) {
    await RestaurantTable.findByIdAndUpdate(order.tableId, { status: 'AVAILABLE', $unset: { activeOrderId: 1, occupiedSince: 1 } });
  }
  ok(res, order);
}));

router.post('/orders/:id/kot', asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  const newItems = order.items.filter(i => i.kotSentQty < i.quantity);
  if (!newItems.length) throw new AppError('No new items to send to kitchen', 409);
  const isAdditional = order.status !== 'PENDING';
  const kotNumber = await nextKotNumber();
  const kotItems = newItems.map(i => ({
    name: i.name,
    variant: i.variant,
    quantity: i.quantity - i.kotSentQty,  // only the unsent delta
    instructions: i.instructions,
  }));

  // Create KOT then update order — no multi-doc transaction needed (Atlas M0 compatible).
  let kot: InstanceType<typeof KitchenOrder>;
  [kot] = await KitchenOrder.create([{
    kotNumber, orderId: order._id, orderNumber: order.orderNumber, tableNumber: order.tableNumber,
    orderType: order.orderType,
    items: kotItems,
    createdBy: req.manager!.id,
  }]);
  for (const item of newItems) {
    item.kotSentQty = item.quantity;
    item.kotSent = true;
  }
  order.status = order.status === 'PENDING' ? 'CONFIRMED' : order.status;
  await order.save();

  // Auto-create print job only when using the local print service
  let printJobId: string | undefined;
  if (process.env.PRINT_MODE !== 'browser') {
    try {
      const settings = await getOrCreateSettings();
      const manager = await Manager.findById(req.manager!.id).select('name').lean();
      const waiterName = manager?.name;
      const pj = await PrintJob.create({
        type: 'KOT',
        referenceId: String(kot!._id),
        referenceNumber: kot!.kotNumber,
        printerName: settings.printerName || '',
        copies: settings.kotCopies || 1,
        content: formatKotReceipt(kot!, isAdditional, waiterName),
        status: 'QUEUED',
        createdBy: req.manager!.id,
      });
      printJobId = String(pj._id);
    } catch { /* print job failure must not block the KOT response */ }
  }
  ok(res, { ...kot!.toObject(), isAdditional, printQueued: !!printJobId, printJobId }, 201);
}));

router.get('/kots', asyncHandler(async (_req: AuthRequest, res: Response) => {
  ok(res, await KitchenOrder.find({ status: { $ne: 'SERVED' } }).sort({ createdAt: -1 }));
}));

router.patch('/kots/:id/status', asyncHandler(async (req: AuthRequest, res: Response) => {
  const status = z.enum(['PENDING','PREPARING','READY','SERVED']).parse(req.body.status);
  const kot = await KitchenOrder.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });
  if (!kot) throw new AppError('KOT not found', 404);
  ok(res, kot);
}));

export default router;
