import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { OnlineOrder, OnlineOrderStatus } from '../models/OnlineOrder';
import { Notification, NotificationType } from '../models/Notification';
import { logAudit } from '../services/auditService';
import { ok, paginated } from '../utils/response';

const router = Router();
router.use(requireAuth);

const STATUS_NOTIFICATIONS: Partial<Record<OnlineOrderStatus, { type: NotificationType; title: string; message: (n: string) => string }>> = {
  ACCEPTED:         { type: 'ORDER_ACCEPTED',   title: 'Order Accepted',        message: n => `Your order ${n} has been accepted and will be prepared soon.` },
  PREPARING:        { type: 'ORDER_PREPARING',  title: 'Preparing Your Order',  message: n => `Your order ${n} is being prepared.` },
  READY:            { type: 'ORDER_READY',       title: 'Order Ready',           message: n => `Your order ${n} is ready!` },
  OUT_FOR_DELIVERY: { type: 'OUT_FOR_DELIVERY',  title: 'Out for Delivery',      message: n => `Your order ${n} is on the way.` },
  DELIVERED:        { type: 'ORDER_DELIVERED',   title: 'Order Delivered',       message: n => `Your order ${n} has been delivered.` },
  COMPLETED:        { type: 'ORDER_COMPLETED',   title: 'Order Completed',       message: n => `Your order ${n} is complete. Thank you!` },
  REJECTED:         { type: 'ORDER_REJECTED',    title: 'Order Rejected',        message: n => `Your order ${n} could not be accepted.` },
  CANCELLED:        { type: 'ORDER_CANCELLED',   title: 'Order Cancelled',       message: n => `Your order ${n} has been cancelled.` },
};

// ── GET /api/online-orders/pending-count ─────────────────────────────────────
router.get('/pending-count', asyncHandler(async (_req: AuthRequest, res: Response) => {
  const count = await OnlineOrder.countDocuments({ status: 'PENDING' });
  const recent = await OnlineOrder.find({ status: 'PENDING' })
    .sort({ createdAt: -1 }).limit(10)
    .select('orderNumber customerName grandTotalPaise orderType createdAt');
  ok(res, { count, orders: recent });
}));

// ── GET /api/online-orders ────────────────────────────────────────────────────
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const page  = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter: Record<string, unknown> = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.orderType) filter.orderType = req.query.orderType;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
  if (req.query.search) {
    const s = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { orderNumber: { $regex: s, $options: 'i' } },
      { customerName: { $regex: s, $options: 'i' } },
      { customerPhone: { $regex: s, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    OnlineOrder.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    OnlineOrder.countDocuments(filter),
  ]);
  paginated(res, items, total, page, limit);
}));

// ── GET /api/online-orders/:id ────────────────────────────────────────────────
router.get('/:id', asyncHandler(async (_req: AuthRequest, res: Response) => {
  const order = await OnlineOrder.findById(_req.params.id);
  if (!order) throw new AppError('Online order not found', 404);
  ok(res, order);
}));

// ── PATCH /api/online-orders/:id/delivery-charge ────────────────────────────
router.patch('/:id/delivery-charge', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    deliveryChargePaise: z.number().int().min(0),
    reason: z.string().trim().min(5).max(500),
  }).parse(req.body);

  const order = await OnlineOrder.findById(req.params.id);
  if (!order) throw new AppError('Online order not found', 404);
  if (!['PENDING', 'ACCEPTED'].includes(order.status)) {
    throw new AppError('Delivery charge can only be overridden on pending or accepted orders', 400);
  }

  const oldCharge = order.deliveryChargePaise;
  const diff = data.deliveryChargePaise - oldCharge;
  order.deliveryChargePaise = data.deliveryChargePaise;
  order.grandTotalPaise = order.grandTotalPaise + diff;
  order.deliveryChargeOverridden = true;
  order.deliveryChargeOverrideReason = data.reason;
  await order.save();

  await logAudit({
    actorId: req.manager!.id,
    actorUsername: req.manager!.username,
    action: 'DELIVERY_CHARGE_OVERRIDDEN',
    entityType: 'OnlineOrder',
    entityId: String(order._id),
    details: { oldCharge, newCharge: data.deliveryChargePaise, reason: data.reason },
    ip: req.ip,
  });

  if (diff !== 0) {
    await Notification.create({
      customerId: order.customerId,
      onlineOrderId: order._id,
      orderNumber: order.orderNumber,
      type: 'ORDER_ACCEPTED',
      title: 'Delivery Charge Updated',
      message: `Delivery charge for order ${order.orderNumber} updated. New total: ₹${(order.grandTotalPaise / 100).toFixed(0)}.`,
    });
  }

  ok(res, order);
}));

// ── PATCH /api/online-orders/:id/status ──────────────────────────────────────
router.patch('/:id/status', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    status: z.enum(['ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','DELIVERED','COMPLETED','REJECTED','CANCELLED']),
    reason: z.string().trim().max(500).optional(),
  }).parse(req.body);

  const order = await OnlineOrder.findById(req.params.id);
  if (!order) throw new AppError('Online order not found', 404);

  const terminal: OnlineOrderStatus[] = ['DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED'];
  if (terminal.includes(order.status)) throw new AppError('Order is already in a terminal state', 400);

  const prev = order.status;
  order.status = data.status as OnlineOrderStatus;
  order.managerId = req.manager!.id as unknown as typeof order.managerId;

  if (data.status === 'REJECTED') order.rejectionReason = data.reason ?? 'Rejected by manager';
  if (data.status === 'CANCELLED') order.cancellationReason = data.reason ?? 'Cancelled by manager';
  if (data.status === 'ACCEPTED' && !order.acceptedAt) order.acceptedAt = new Date();
  if (data.status === 'READY' && !order.readyAt) order.readyAt = new Date();
  if (data.status === 'DELIVERED' && !order.deliveredAt) order.deliveredAt = new Date();
  if (data.status === 'COMPLETED' && !order.completedAt) order.completedAt = new Date();

  await order.save();

  // After terminal state: clean up stored data
  if (['DELIVERED', 'COMPLETED'].includes(data.status)) {
    // Keep the order as revenue record but strip heavy embedded data
    await OnlineOrder.findByIdAndUpdate(order._id, {
      $unset: { items: 1, deliveryAddress: 1, deliveryPricingSnapshot: 1 },
    });
  } else if (['REJECTED', 'CANCELLED'].includes(data.status)) {
    // No revenue — delete entirely
    await OnlineOrder.findByIdAndDelete(order._id);
  }

  // Notify customer
  const notif = STATUS_NOTIFICATIONS[data.status as OnlineOrderStatus];
  if (notif && prev !== data.status) {
    await Notification.create({
      customerId: order.customerId,
      onlineOrderId: order._id,
      orderNumber: order.orderNumber,
      type: notif.type,
      title: notif.title,
      message: notif.message(order.orderNumber),
    });
  }

  ok(res, order);
}));

export default router;
