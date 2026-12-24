import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { FoodCategory } from '../models/FoodCategory';
import { FoodItem } from '../models/FoodItem';
import { Customer } from '../models/Customer';
import { Manager } from '../models/Manager';
import { DeliveryAddress } from '../models/DeliveryAddress';
import { OnlineOrder } from '../models/OnlineOrder';
import { Notification } from '../models/Notification';
import { PasswordResetToken } from '../models/PasswordResetToken';
import { getOrCreateSettings } from '../services/settingsService';
import { calculateOrderFinancials } from '../services/taxService';
import { getDeliveryQuote, validateCoordinates } from '../services/distanceService';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { ok } from '../utils/response';
import { getJwtSecret } from '../config/jwt';

const router = Router();

const MEMBER_COOKIE = 'member_token';
const isProd = process.env.NODE_ENV === 'production';

function memberCookieOptions() {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'strict' : 'lax') as 'strict' | 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

// ── Member JWT middleware ─────────────────────────────────────────────────────
interface MemberRequest extends Request {
  memberId?: string;
}

function requireMember(req: MemberRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.[MEMBER_COOKIE] as string | undefined;
  if (!token) { res.status(401).json({ error: 'Please log in to continue' }); return; }
  try {
    const payload = jwt.verify(token, getJwtSecret()) as { sub: string; tv?: number };
    req.memberId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

// ── Rate limiters ─────────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many registrations from this IP.' },
});

// ── GET /api/public/menu ──────────────────────────────────────────────────────
router.get('/menu', asyncHandler(async (_req: Request, res: Response) => {
  const [categories, items] = await Promise.all([
    FoodCategory.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }),
    FoodItem.find({ isActive: true, isAvailable: true })
      .populate('category', 'name')
      .sort({ name: 1 }),
  ]);
  ok(res, { categories, items });
}));

// ── GET /api/public/restaurant ────────────────────────────────────────────────
router.get('/restaurant', asyncHandler(async (_req: Request, res: Response) => {
  const s = await getOrCreateSettings();
  ok(res, {
    restaurantName: s.restaurantName,
    tagline: s.tagline,
    address: s.address,
    phone1: s.phone1,
    phone2: s.phone2,
    logoUrl: s.logoUrl,
    onlineOrderingEnabled: s.onlineOrderingEnabled,
    deliveryEnabled: s.deliveryEnabled,
    takeawayEnabled: s.takeawayEnabled,
    dineInOnlineEnabled: s.dineInOnlineEnabled,
    deliveryChargePaise: s.deliveryChargePaise,
    freeDeliveryAbovePaise: s.freeDeliveryAbovePaise,
    minimumOrderPaise: s.minimumOrderPaise,
    paymentMethodCOD: s.paymentMethodCOD,
    paymentMethodPayAtRestaurant: s.paymentMethodPayAtRestaurant,
    paymentMethodUPIOnDelivery: s.paymentMethodUPIOnDelivery,
  });
}));

// ── POST /api/public/delivery/quote ──────────────────────────────────────────
const routingLimiter = rateLimit({
  windowMs: 60 * 1000, max: 20,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many routing requests. Please wait.' },
});

router.post('/delivery/quote', routingLimiter, asyncHandler(async (req: Request, res: Response) => {
  const data = z.object({
    latitude:     z.number().min(-90).max(90),
    longitude:    z.number().min(-180).max(180),
    subtotalPaise: z.number().int().min(0).default(0),
  }).parse(req.body);

  const settings = await getOrCreateSettings();
  if (!settings.deliveryEnabled) {
    ok(res, { distanceKm: -1, durationMinutes: -1, deliveryChargePaise: 0, isFree: false, isOutOfRange: false, routingSource: 'unavailable', pricingModel: 'SLAB', error: 'Delivery not available' });
    return;
  }

  const quote = await getDeliveryQuote(data.latitude, data.longitude, settings, data.subtotalPaise);
  ok(res, quote);
}));


// ── POST /api/public/auth/register ────────────────────────────────────────────
router.post('/auth/register', registerLimiter, asyncHandler(async (req: Request, res: Response) => {
  const data = z.object({
    name:            z.string().trim().min(2).max(120),
    email:           z.string().trim().email(),
    phone:           z.string().trim().min(7).max(20),
    password:        z.string().min(6).max(128),
    confirmPassword: z.string().min(1),
  }).refine(d => d.password === d.confirmPassword, {
    message: 'Passwords do not match', path: ['confirmPassword'],
  }).parse(req.body);

  const existing = await Customer.findOne({
    $or: [{ email: data.email.toLowerCase() }, { phone: data.phone }],
  });
  if (existing) {
    throw new AppError(
      existing.email === data.email.toLowerCase()
        ? 'An account with this email already exists'
        : 'An account with this phone number already exists',
      409
    );
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const customer = await Customer.create({
    name: data.name,
    email: data.email.toLowerCase(),
    phone: data.phone,
    passwordHash,
    tokenVersion: 0,
  });

  const token = jwt.sign({ sub: String(customer._id), tv: 0 }, getJwtSecret(), { expiresIn: '30d' });
  res.cookie(MEMBER_COOKIE, token, memberCookieOptions());
  ok(res, { _id: customer._id, name: customer.name, email: customer.email, phone: customer.phone }, 201);
}));

// ── POST /api/public/auth/login ───────────────────────────────────────────────
router.post('/auth/login', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const data = z.object({
    email:    z.string().trim().email(),
    password: z.string().min(1),
  }).parse(req.body);

  const customer = await Customer.findOne({ email: data.email.toLowerCase(), isActive: true })
    .select('+passwordHash +tokenVersion');
  const dummy = '$2a$12$invalidhashfortimingprotectiononly000000000000000000000';
  const match = await bcrypt.compare(data.password, customer?.passwordHash ?? dummy);
  if (!customer || !match) throw new AppError('Invalid email or password', 401);

  const tv = customer.tokenVersion ?? 0;
  const token = jwt.sign({ sub: String(customer._id), tv }, getJwtSecret(), { expiresIn: '30d' });
  res.cookie(MEMBER_COOKIE, token, memberCookieOptions());
  ok(res, { _id: customer._id, name: customer.name, email: customer.email, phone: customer.phone });
}));

// ── POST /api/public/auth/logout ──────────────────────────────────────────────
router.post('/auth/logout', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  await Customer.findByIdAndUpdate(req.memberId, { $inc: { tokenVersion: 1 } });
  res.clearCookie(MEMBER_COOKIE, { path: '/' });
  res.json({ message: 'Logged out' });
}));

// ── GET /api/public/auth/me ───────────────────────────────────────────────────
router.get('/auth/me', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const customer = await Customer.findById(req.memberId);
  if (!customer || !customer.isActive) { res.status(401).json({ error: 'Account not found' }); return; }
  ok(res, { _id: customer._id, name: customer.name, email: customer.email, phone: customer.phone });
}));

// ── PUT /api/public/auth/profile ──────────────────────────────────────────────
router.put('/auth/profile', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const data = z.object({
    name:  z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(7).max(20).optional(),
  }).refine(d => Object.keys(d).length > 0, 'At least one field required').parse(req.body);

  if (data.phone) {
    const conflict = await Customer.findOne({ phone: data.phone, _id: { $ne: req.memberId } });
    if (conflict) throw new AppError('Phone number already in use', 409);
  }
  const customer = await Customer.findByIdAndUpdate(req.memberId, data, { returnDocument: 'after', runValidators: true });
  if (!customer) { res.status(404).json({ error: 'Account not found' }); return; }
  ok(res, { _id: customer._id, name: customer.name, email: customer.email, phone: customer.phone });
}));

// ── POST /api/public/auth/change-password ─────────────────────────────────────
router.post('/auth/change-password', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const data = z.object({
    currentPassword: z.string().min(1),
    newPassword:     z.string().min(6).max(128),
  }).parse(req.body);

  const customer = await Customer.findById(req.memberId).select('+passwordHash +tokenVersion');
  if (!customer) { res.status(404).json({ error: 'Account not found' }); return; }

  const match = await bcrypt.compare(data.currentPassword, customer.passwordHash);
  if (!match) throw new AppError('Current password is incorrect', 401);

  const newHash = await bcrypt.hash(data.newPassword, 12);
  const newTv = (customer.tokenVersion ?? 0) + 1;
  await Customer.findByIdAndUpdate(customer._id, { passwordHash: newHash, tokenVersion: newTv });

  const token = jwt.sign({ sub: String(customer._id), tv: newTv }, getJwtSecret(), { expiresIn: '30d' });
  res.cookie(MEMBER_COOKIE, token, memberCookieOptions());
  ok(res, { message: 'Password updated' });
}));

// ── POST /api/public/auth/forgot-password ─────────────────────────────────────
router.post('/auth/forgot-password', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const { email } = z.object({ email: z.string().trim().email() }).parse(req.body);
  const customer = await Customer.findOne({ email: email.toLowerCase(), isActive: true });
  // Always respond OK to prevent email enumeration
  if (!customer) { ok(res, { message: 'If that email exists, a reset token has been generated.' }); return; }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await PasswordResetToken.create({
    customerId: customer._id,
    tokenHash,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
  });

  // In production, send via email. For now, return token in response (dev only).
  const responseData: Record<string, unknown> = { message: 'If that email exists, a reset token has been generated.' };
  if (process.env.NODE_ENV !== 'production') responseData.resetToken = rawToken;
  ok(res, responseData);
}));

// ── POST /api/public/auth/reset-password ──────────────────────────────────────
router.post('/auth/reset-password', asyncHandler(async (req: Request, res: Response) => {
  const data = z.object({
    token:       z.string().min(1),
    newPassword: z.string().min(6).max(128),
  }).parse(req.body);

  const tokenHash = crypto.createHash('sha256').update(data.token).digest('hex');
  const record = await PasswordResetToken.findOne({ tokenHash, usedAt: { $exists: false }, expiresAt: { $gt: new Date() } });
  if (!record) throw new AppError('Invalid or expired reset token', 400);

  const newHash = await bcrypt.hash(data.newPassword, 12);
  await Customer.findByIdAndUpdate(record.customerId, { passwordHash: newHash, $inc: { tokenVersion: 1 } });
  await PasswordResetToken.findByIdAndUpdate(record._id, { usedAt: new Date() });

  ok(res, { message: 'Password reset successful. Please log in.' });
}));

// ── DELETE /api/public/auth/account ───────────────────────────────────────────
router.delete('/auth/account', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const { password } = z.object({ password: z.string().min(1) }).parse(req.body);
  const customer = await Customer.findById(req.memberId).select('+passwordHash');
  if (!customer) { res.status(404).json({ error: 'Account not found' }); return; }

  const match = await bcrypt.compare(password, customer.passwordHash);
  if (!match) throw new AppError('Incorrect password', 401);

  // Soft-delete: anonymise PII, keep order history for business records
  await Customer.findByIdAndUpdate(customer._id, {
    isActive: false,
    name: 'Deleted User',
    email: `deleted_${String(customer._id)}@deleted.invalid`,
    phone: `deleted_${String(customer._id)}`,
    $inc: { tokenVersion: 1 },
  });

  res.clearCookie(MEMBER_COOKIE, { path: '/' });
  ok(res, { message: 'Account deleted' });
}));

// ── Delivery Addresses ────────────────────────────────────────────────────────
const AddressSchema = z.object({
  label:                  z.string().trim().max(60).optional(),
  recipientName:          z.string().trim().min(1).max(120),
  contactNumber:          z.string().trim().min(7).max(20),
  flatHouseNo:            z.string().trim().min(1).max(100),
  streetArea:             z.string().trim().min(1).max(200),
  landmark:               z.string().trim().max(200).optional(),
  villageCity:            z.string().trim().min(1).max(100),
  district:               z.string().trim().min(1).max(100),
  state:                  z.string().trim().min(1).max(100),
  pinCode:                z.string().trim().min(4).max(10),
  additionalInstructions: z.string().trim().max(500).optional(),
  latitude:               z.number().optional(),
  longitude:              z.number().optional(),
  googleMapsLink:         z.string().trim().max(500).optional(),
  isDefault:              z.boolean().optional(),
});

router.get('/addresses', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const addresses = await DeliveryAddress.find({ customerId: req.memberId, isActive: true }).sort({ isDefault: -1, createdAt: -1 });
  ok(res, addresses);
}));

router.post('/addresses', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const data = AddressSchema.parse(req.body);
  if (data.isDefault) {
    await DeliveryAddress.updateMany({ customerId: req.memberId }, { isDefault: false });
  }
  const address = await DeliveryAddress.create({ ...data, customerId: req.memberId });
  ok(res, address, 201);
}));

router.put('/addresses/:id', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const data = AddressSchema.partial().parse(req.body);
  const address = await DeliveryAddress.findOne({ _id: req.params.id, customerId: req.memberId, isActive: true });
  if (!address) throw new AppError('Address not found', 404);
  if (data.isDefault) {
    await DeliveryAddress.updateMany({ customerId: req.memberId }, { isDefault: false });
  }
  Object.assign(address, data);
  await address.save();
  ok(res, address);
}));

router.delete('/addresses/:id', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const address = await DeliveryAddress.findOneAndUpdate(
    { _id: req.params.id, customerId: req.memberId },
    { isActive: false },
    { returnDocument: 'after' }
  );
  if (!address) throw new AppError('Address not found', 404);
  ok(res, { message: 'Address removed' });
}));

// ── Online Orders ─────────────────────────────────────────────────────────────
const OnlineOrderSchema = z.object({
  orderType:     z.enum(['HOME_DELIVERY', 'TAKEAWAY', 'DINE_IN']),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'PAY_AT_RESTAURANT', 'UPI_ON_DELIVERY']),
  items: z.array(z.object({
    foodItemId: z.string(),
    variant:    z.string().trim().min(1).max(40).default('FULL'),
    quantity:   z.number().int().positive(),
  })).min(1),
  deliveryAddress: z.object({
    recipientName:          z.string().trim().min(1).max(120),
    contactNumber:          z.string().trim().min(7).max(20),
    flatHouseNo:            z.string().trim().min(1).max(100),
    streetArea:             z.string().trim().min(1).max(200),
    landmark:               z.string().trim().max(200).optional(),
    villageCity:            z.string().trim().min(1).max(100),
    district:               z.string().trim().min(1).max(100),
    state:                  z.string().trim().min(1).max(100),
    pinCode:                z.string().trim().min(4).max(10),
    additionalInstructions: z.string().trim().max(500).optional(),
    latitude:               z.number().optional(),
    longitude:              z.number().optional(),
    googleMapsLink:         z.string().trim().max(500).optional(),
  }).optional(),
}).superRefine((d, ctx) => {
  if (d.orderType === 'HOME_DELIVERY' && !d.deliveryAddress) {
    ctx.addIssue({ code: 'custom', path: ['deliveryAddress'], message: 'Delivery address is required for home delivery' });
  }
});

router.post('/orders', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const data = OnlineOrderSchema.parse(req.body);

  const settings = await getOrCreateSettings();
  if (!settings.onlineOrderingEnabled) throw new AppError('Online ordering is currently unavailable', 503);

  const customer = await Customer.findById(req.memberId);
  if (!customer || !customer.isActive) throw new AppError('Account not found', 401);

  // Validate payment method is enabled
  const pmMap: Record<string, boolean> = {
    CASH_ON_DELIVERY: settings.paymentMethodCOD,
    PAY_AT_RESTAURANT: settings.paymentMethodPayAtRestaurant,
    UPI_ON_DELIVERY: settings.paymentMethodUPIOnDelivery,
  };
  if (!pmMap[data.paymentMethod]) throw new AppError('Selected payment method is not available', 400);

  // Fetch and validate food items
  const ids = data.items.map(i => i.foodItemId);
  const foods = await FoodItem.find({ _id: { $in: ids }, isActive: true, isAvailable: true });
  if (foods.length !== new Set(ids).size) throw new AppError('One or more items are unavailable', 400);
  const foodMap = new Map(foods.map(f => [String(f._id), f]));

  const orderItems = data.items.map(i => {
    const food = foodMap.get(i.foodItemId)!;
    const unitPricePaise = i.variant === 'HALF' && food.halfPricePaise != null ? food.halfPricePaise : food.pricePaise;
    return {
      foodItemId: food._id, name: food.name, itemCode: food.itemCode,
      variant: i.variant, unitPricePaise, quantity: i.quantity,
      totalPaise: unitPricePaise * i.quantity,
    };
  });

  // Calculate totals server-side
  const totals = calculateOrderFinancials({
    items: orderItems.map(i => ({ unitPricePaise: i.unitPricePaise, quantity: i.quantity })),
    orderType: 'PARCEL',
    discountType: 'FIXED', discountValue: 0,
    settings,
  });

  // Calculate delivery charge server-side using distance (never trust frontend)
  let deliveryChargePaise = 0;
  let deliveryDistanceKm: number | undefined;
  let deliveryDurationMinutes: number | undefined;
  let deliveryPricingSnapshot: string | undefined;

  // Build google maps link from coordinates if not provided
  let deliveryAddr = data.deliveryAddress;
  if (deliveryAddr && deliveryAddr.latitude && deliveryAddr.longitude && !deliveryAddr.googleMapsLink) {
    deliveryAddr = {
      ...deliveryAddr,
      googleMapsLink: `https://www.google.com/maps?q=${deliveryAddr.latitude},${deliveryAddr.longitude}`,
    };
  }

  if (data.orderType === 'HOME_DELIVERY' && deliveryAddr) {
    const lat = deliveryAddr.latitude;
    const lon = deliveryAddr.longitude;

    if (lat != null && lon != null && validateCoordinates(lat, lon)) {
      const quote = await getDeliveryQuote(lat, lon, settings, totals.subtotalPaise);

      if (quote.isOutOfRange) {
        throw new AppError(
          `Delivery is not available beyond ${settings.deliveryMaxDistanceKm ?? 10} km. Your location is ${quote.distanceKm} km away.`,
          400
        );
      }

      deliveryChargePaise = quote.deliveryChargePaise;
      if (quote.distanceKm >= 0) deliveryDistanceKm = quote.distanceKm;
      if (quote.durationMinutes >= 0) deliveryDurationMinutes = quote.durationMinutes;

      // Snapshot pricing config for historical preservation
      deliveryPricingSnapshot = JSON.stringify({
        model: settings.deliveryPricingModel,
        baseChargePaise: settings.deliveryBaseChargePaise,
        baseKm: settings.deliveryBaseKm,
        perKmChargePaise: settings.deliveryPerKmChargePaise,
        maxDistanceKm: settings.deliveryMaxDistanceKm,
        slabs: settings.deliverySlabs,
        freeDeliveryEnabled: settings.freeDeliveryEnabled,
        freeDeliveryAbovePaise: settings.freeDeliveryAbovePaise,
        freeDeliveryMaxDistanceKm: settings.freeDeliveryMaxDistanceKm,
        routingSource: quote.routingSource,
        calculatedAt: new Date().toISOString(),
      });
    } else {
      // No coordinates — use legacy flat charge as fallback
      const freeByAmount = settings.freeDeliveryEnabled &&
        settings.freeDeliveryAbovePaise > 0 &&
        totals.subtotalPaise >= settings.freeDeliveryAbovePaise;
      deliveryChargePaise = freeByAmount ? 0 : (settings.deliveryChargePaise ?? 0);
    }
  }

  const grandTotalPaise = totals.grandTotalPaise + deliveryChargePaise;

  if (settings.minimumOrderPaise > 0 && totals.subtotalPaise < settings.minimumOrderPaise) {
    throw new AppError(`Minimum order amount is ₹${(settings.minimumOrderPaise / 100).toFixed(0)}`, 400);
  }

  // Generate order number
  const manager = await Manager.findOne({ accountStatus: 'ACTIVE' }).select('_id');
  const dateKey = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = await OnlineOrder.countDocuments({
    createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
  });
  const orderNumber = `ONL-${dateKey}-${String(count + 1).padStart(4, '0')}`;

  const onlineOrder = await OnlineOrder.create({
    orderNumber,
    customerId: customer._id,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    orderType: data.orderType,
    items: orderItems,
    deliveryAddress: deliveryAddr,
    subtotalPaise: totals.subtotalPaise,
    discountPaise: totals.discountPaise,
    deliveryChargePaise,
    deliveryDistanceKm,
    deliveryDurationMinutes,
    deliveryPricingSnapshot,
    taxPaise: totals.taxPaise,
    cgstPaise: totals.cgstPaise,
    sgstPaise: totals.sgstPaise,
    gstRatePercent: totals.gstRatePercent,
    gstStatusSnapshot: totals.gstStatusSnapshot,
    grandTotalPaise,
    paymentMethod: data.paymentMethod,
    status: 'PENDING',
    managerId: manager?._id,
    placedAt: new Date(),
  });

  // Create notification
  await Notification.create({
    customerId: customer._id,
    onlineOrderId: onlineOrder._id,
    orderNumber,
    type: 'ORDER_PLACED',
    title: 'Order Placed',
    message: `Your order ${orderNumber} has been placed successfully.`,
  });

  await Customer.findByIdAndUpdate(customer._id, { $inc: { totalOrders: 1 }, lastVisit: new Date() });

  ok(res, {
    orderNumber: onlineOrder.orderNumber,
    grandTotalPaise: onlineOrder.grandTotalPaise,
    deliveryChargePaise: onlineOrder.deliveryChargePaise,
    deliveryDistanceKm: onlineOrder.deliveryDistanceKm,
    deliveryDurationMinutes: onlineOrder.deliveryDurationMinutes,
    status: onlineOrder.status,
    _id: onlineOrder._id,
  }, 201);
}));

// ── GET /api/public/orders/my ─────────────────────────────────────────────────
router.get('/orders/my', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const orders = await OnlineOrder.find({ customerId: req.memberId })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('-deliveryAddress.latitude -deliveryAddress.longitude');
  ok(res, orders);
}));

// ── GET /api/public/orders/:id ────────────────────────────────────────────────
router.get('/orders/:id', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const order = await OnlineOrder.findOne({ _id: req.params.id, customerId: req.memberId });
  if (!order) throw new AppError('Order not found', 404);
  ok(res, order);
}));

// ── POST /api/public/orders/:id/cancel ───────────────────────────────────────
router.post('/orders/:id/cancel', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const { reason } = z.object({ reason: z.string().trim().max(500).optional() }).parse(req.body);
  const order = await OnlineOrder.findOne({ _id: req.params.id, customerId: req.memberId });
  if (!order) throw new AppError('Order not found', 404);
  if (!['PENDING'].includes(order.status)) throw new AppError('Order cannot be cancelled at this stage', 400);

  order.status = 'CANCELLED';
  order.cancellationReason = reason ?? 'Cancelled by customer';
  await order.save();

  await Notification.create({
    customerId: order.customerId,
    onlineOrderId: order._id,
    orderNumber: order.orderNumber,
    type: 'ORDER_CANCELLED',
    title: 'Order Cancelled',
    message: `Your order ${order.orderNumber} has been cancelled.`,
  });

  ok(res, { message: 'Order cancelled', status: order.status });
}));

// ── GET /api/public/notifications ─────────────────────────────────────────────
router.get('/notifications', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  const notifications = await Notification.find({ customerId: req.memberId })
    .sort({ createdAt: -1 })
    .limit(30);
  ok(res, notifications);
}));

// ── POST /api/public/notifications/read ───────────────────────────────────────
router.post('/notifications/read', requireMember, asyncHandler(async (req: MemberRequest, res: Response) => {
  await Notification.updateMany({ customerId: req.memberId, isRead: false }, { isRead: true });
  ok(res, { message: 'Notifications marked as read' });
}));

export default router;
