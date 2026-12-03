import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { Customer } from '../models/Customer';
import { Order } from '../models/Order';
import { Bill } from '../models/Bill';
import { ok, created, paginated, notFound } from '../utils/response';

const router = Router();
router.use(requireAuth);

const CustomerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, 'Valid phone number is required'),
  email: z.string().trim().email().optional().or(z.literal('')),
  notes: z.string().trim().max(300).optional(),
});

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const search = String(req.query.search ?? '').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 25)));

    const filter: Record<string, unknown> = { isActive: true };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { phone: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Customer.find(filter)
        .sort({ lastVisit: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter),
    ]);

    paginated(res, items, total, page, limit);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) {
      notFound(res, 'Customer');
      return;
    }

    const [orders, bills] = await Promise.all([
      Order.find({
        $or: [{ customerId: customer._id }, { customerPhone: customer.phone }],
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Bill.find({
        $or: [{ customerId: customer._id }, { customerPhone: customer.phone }],
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    ok(res, { customer, orders, bills });
  })
);

router.post(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = CustomerSchema.parse(req.body);
    const cleanPhone = data.phone.replace(/\s+/g, '');
    const existing = await Customer.findOne({ phone: cleanPhone });
    if (existing) {
      throw new AppError('A customer with this phone number already exists', 409);
    }

    const customer = await Customer.create({
      name: data.name,
      phone: cleanPhone,
      email: data.email || undefined,
      notes: data.notes,
    });

    created(res, customer);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = CustomerSchema.partial().parse(req.body);
    const update: Record<string, unknown> = { ...data };
    if (data.phone) update.phone = data.phone.replace(/\s+/g, '');

    const customer = await Customer.findByIdAndUpdate(req.params.id, update, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!customer) {
      notFound(res, 'Customer');
      return;
    }
    ok(res, customer);
  })
);

export default router;

