import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler } from '../middleware/errorHandler';
import { RestaurantTable } from '../models/RestaurantTable';
import { ok } from '../utils/response';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (_req: AuthRequest, res: Response) => {
  ok(res, await RestaurantTable.find({}).populate('activeOrderId', 'orderNumber grandTotalPaise status items').sort({ tableNumber: 1 }));
}));

router.post('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    tableNumber: z.number().int().positive(),
    tableName: z.string().trim().min(1).max(100),
    capacity: z.number().int().min(1).max(100).optional(),
    section: z.string().trim().min(1).max(100).optional(),
  }).parse(req.body);
  ok(res, await RestaurantTable.create(data), 201);
}));

router.put('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    tableNumber: z.number().int().positive().optional(),
    tableName: z.string().trim().min(1).max(100).optional(),
    capacity: z.number().int().min(1).max(100).optional(),
    section: z.string().trim().min(1).max(100).optional(),
    status: z.enum(['AVAILABLE','OCCUPIED','RESERVED','CLEANING','INACTIVE']).optional(),
    isActive: z.boolean().optional(),
  }).parse(req.body);
  const table = await RestaurantTable.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after', runValidators: true });
  if (!table) { res.status(404).json({ error: 'Table not found' }); return; }
  ok(res, table);
}));

router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const table = await RestaurantTable.findByIdAndUpdate(req.params.id, { isActive: false, status: 'INACTIVE' }, { returnDocument: 'after' });
  if (!table) { res.status(404).json({ error: 'Table not found' }); return; }
  ok(res, { message: 'Table deactivated' });
}));

export default router;
