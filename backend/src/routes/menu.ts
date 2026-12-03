import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { FoodCategory } from '../models/FoodCategory';
import { FoodItem } from '../models/FoodItem';
import { logAudit } from '../services/auditService';
import { createFoodItemCode } from '../utils/itemCode';
import { ok, paginated } from '../utils/response';

const router = Router();
router.use(requireAuth);

const variantsSchema = z.array(z.object({
  name: z.string().trim().min(1).max(40),
  pricePaise: z.number().int().positive(),
})).max(20).superRefine((variants, context) => {
  const names = variants.map(variant => variant.name.toLocaleLowerCase());
  if (new Set(names).size !== names.length) {
    context.addIssue({ code: 'custom', message: 'Variant names must be unique.' });
  }
});

function actor(req: AuthRequest) {
  return {
    actorId: req.manager!.id,
    actorUsername: req.manager!.username,
    ip: req.ip,
    throwOnError: true,
  };
}

function itemSnapshot(item: {
  _id: unknown;
  name: string;
  itemCode: string;
  category: unknown;
  description?: string;
  pricePaise: number;
  halfPricePaise?: number;
  variants?: Array<{ name: string; pricePaise: number }>;
  isAvailable: boolean;
  isActive: boolean;
}) {
  return {
    id: String(item._id),
    name: item.name,
    itemCode: item.itemCode,
    category: String(item.category),
    description: item.description ?? '',
    pricePaise: item.pricePaise,
    halfPricePaise: item.halfPricePaise,
    variants: item.variants ?? [],
    isAvailable: item.isAvailable,
    isActive: item.isActive,
  };
}

router.get('/categories', asyncHandler(async (req: AuthRequest, res: Response) => {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const categories = await FoodCategory.find(filter).sort({ displayOrder: 1, name: 1 });
  ok(res, categories);
}));

router.post('/categories', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).optional(),
    displayOrder: z.number().int().min(0).optional(),
  }).parse(req.body);
  const category = await FoodCategory.create(data);
  await logAudit({
    ...actor(req),
    action: 'MENU_CATEGORY_CREATED',
    entityType: 'FoodCategory',
    entityId: String(category._id),
    details: { oldValue: null, newValue: { name: category.name, description: category.description } },
  });
  ok(res, category, 201);
}));

router.put('/categories/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }).refine(value => Object.keys(value).length > 0, 'At least one category field is required.').parse(req.body);
  const category = await FoodCategory.findById(req.params.id);
  if (!category) throw new AppError('Category not found', 404);
  const oldValue = { name: category.name, description: category.description, displayOrder: category.displayOrder, isActive: category.isActive };
  Object.assign(category, data);
  await category.save();
  await logAudit({
    ...actor(req),
    action: 'MENU_CATEGORY_UPDATED',
    entityType: 'FoodCategory',
    entityId: String(category._id),
    details: { oldValue, newValue: { name: category.name, description: category.description, displayOrder: category.displayOrder, isActive: category.isActive } },
  });
  ok(res, category);
}));

router.get('/items', asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
  const filter: Record<string, unknown> = {};
  if (req.query.includeInactive !== 'true') filter.isActive = true;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.available !== undefined) filter.isAvailable = req.query.available === 'true';
  if (req.query.search) filter.$text = { $search: String(req.query.search) };
  const [items, total] = await Promise.all([
    FoodItem.find(filter).populate('category', 'name isActive').sort({ name: 1 }).skip((page - 1) * limit).limit(limit),
    FoodItem.countDocuments(filter),
  ]);
  paginated(res, items, total, page, limit);
}));

router.post('/items', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    name: z.string().trim().min(1).max(160),
    itemCode: z.string().trim().min(1).max(40).toUpperCase().optional(),
    category: z.string().min(1),
    description: z.string().trim().max(1000).optional(),
    pricePaise: z.number().int().positive(),
    halfPricePaise: z.number().int().positive().optional(),
    variants: variantsSchema.optional(),
    imageUrl: z.string().trim().max(500).optional(),
    isAvailable: z.boolean().default(true),
  }).parse(req.body);
  const category = await FoodCategory.findOne({ _id: data.category, isActive: true });
  if (!category) throw new AppError('Select an active food category.', 400);
  const itemCode = data.itemCode || createFoodItemCode(category.name, data.name);
  const duplicate = await FoodItem.findOne({ $or: [{ itemCode }, { category: category._id, name: data.name }] });
  if (duplicate) throw new AppError('An item with this code or name already exists in the category.', 409);

  const item = await FoodItem.create({
    ...data,
    itemCode,
    hasVariants: Boolean(data.variants?.length || data.halfPricePaise),
    isVegetarian: true,
    isActive: true,
  });
  await logAudit({
    ...actor(req),
    action: 'MENU_ITEM_CREATED',
    entityType: 'FoodItem',
    entityId: String(item._id),
    details: { oldValue: null, newValue: itemSnapshot(item) },
  });
  ok(res, item, 201);
}));

router.put('/items/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    name: z.string().trim().min(1).max(160).optional(),
    itemCode: z.string().trim().min(1).max(40).toUpperCase().optional(),
    category: z.string().min(1).optional(),
    description: z.string().trim().max(1000).optional(),
    pricePaise: z.number().int().positive().optional(),
    halfPricePaise: z.number().int().positive().optional().nullable(),
    variants: variantsSchema.optional(),
    imageUrl: z.string().trim().max(500).optional(),
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }).refine(value => Object.keys(value).length > 0, 'At least one food item field is required.').parse(req.body);
  const item = await FoodItem.findById(req.params.id);
  if (!item) throw new AppError('Food item not found', 404);
  const oldValue = itemSnapshot(item);
  if (data.category) {
    const category = await FoodCategory.findOne({ _id: data.category, isActive: true });
    if (!category) throw new AppError('Select an active food category.', 400);
  }
  const nextName = data.name ?? item.name;
  const nextCategory = data.category ?? String(item.category);
  const duplicate = await FoodItem.findOne({
    _id: { $ne: item._id },
    $or: [
      ...(data.itemCode ? [{ itemCode: data.itemCode }] : []),
      { category: nextCategory, name: nextName },
    ],
  });
  if (duplicate) throw new AppError('An item with this code or name already exists in the category.', 409);
  Object.assign(item, data);
  if (data.variants !== undefined || data.halfPricePaise !== undefined) {
    item.hasVariants = Boolean(item.variants.length || item.halfPricePaise != null);
  }
  await item.save();
  const newValue = itemSnapshot(item);
  await logAudit({
    ...actor(req),
    action: 'MENU_ITEM_UPDATED',
    entityType: 'FoodItem',
    entityId: String(item._id),
    details: { oldValue, newValue },
  });
  ok(res, item);
}));

router.delete('/items/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const item = await FoodItem.findById(req.params.id);
  if (!item) throw new AppError('Food item not found', 404);
  const oldValue = itemSnapshot(item);
  item.isActive = false;
  await item.save();
  await logAudit({
    ...actor(req),
    action: 'MENU_ITEM_DEACTIVATED',
    entityType: 'FoodItem',
    entityId: String(item._id),
    details: { oldValue, newValue: itemSnapshot(item) },
  });
  ok(res, { message: 'Food item deactivated', item });
}));

export default router;
