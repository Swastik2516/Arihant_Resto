import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler } from '../middleware/errorHandler';
import { getOrCreateSettings } from '../services/settingsService';
import { logAudit } from '../services/auditService';
import { ok } from '../utils/response';

const router = Router();

const UpdateSettingsSchema = z.object({
  restaurantName: z.string().trim().min(1).max(120).optional(),
  logoUrl: z.string().trim().max(300).optional(),
  tagline: z.string().trim().max(160).optional(),
  address: z.string().trim().max(400).optional(),
  phone1: z.string().trim().max(30).optional(),
  phone2: z.string().trim().max(30).optional(),
  email: z.string().trim().email().or(z.literal('')).optional(),
  gstStatus: z.enum(['UNCONFIRMED', 'REGISTERED', 'NOT_REGISTERED']).optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, 'GSTIN must be 15 alphanumeric characters')
    .or(z.literal(''))
    .optional(),
  gstRatePercent: z.number().min(0).max(28).optional(),
  taxMode: z.enum(['INCLUSIVE', 'EXCLUSIVE']).optional(),
  isInterStateDefault: z.boolean().optional(),
  parcelChargePerItem: z.number().int().min(0).max(100000).optional(),
  parcelChargeEnabled: z.boolean().optional(),
  upiId: z.string().trim().max(120).optional(),
  upiMerchantName: z.string().trim().max(120).optional(),
  onlineOrderingEnabled: z.boolean().optional(),
  deliveryEnabled: z.boolean().optional(),
  takeawayEnabled: z.boolean().optional(),
  dineInOnlineEnabled: z.boolean().optional(),
  deliveryChargePaise: z.number().int().min(0).optional(),
  freeDeliveryAbovePaise: z.number().int().min(0).optional(),
  minimumOrderPaise: z.number().int().min(0).optional(),
  paymentMethodCOD: z.boolean().optional(),
  paymentMethodPayAtRestaurant: z.boolean().optional(),
  paymentMethodUPIOnDelivery: z.boolean().optional(),
  // Distance-based delivery
  restaurantLatitude: z.number().min(-90).max(90).optional().nullable(),
  restaurantLongitude: z.number().min(-180).max(180).optional().nullable(),
  deliveryPricingModel: z.enum(['SLAB', 'PER_KM']).optional(),
  deliveryBaseChargePaise: z.number().int().min(0).optional(),
  deliveryBaseKm: z.number().min(0).optional(),
  deliveryPerKmChargePaise: z.number().int().min(0).optional(),
  deliveryMaxDistanceKm: z.number().min(1).max(100).optional(),
  deliverySlabs: z.array(z.object({
    upToKm: z.number().min(0),
    chargePaise: z.number().int().min(0),
  })).optional(),
  freeDeliveryEnabled: z.boolean().optional(),
  freeDeliveryMaxDistanceKm: z.number().min(0).optional(),
  invoicePrefix: z.string().trim().min(1).max(10).toUpperCase().optional(),
  invoiceFooter: z.string().trim().max(240).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
  paperSize: z.enum(['A4']).optional(),
  sections: z.array(z.string().trim().min(1).max(60)).min(1).optional(),
  openingTime: z.string().trim().max(20).optional(),
  closingTime: z.string().trim().max(20).optional(),
});

// Safe public branding for login page (no tax/UPI/secrets exposed)
router.get(
  '/public',
  asyncHandler(async (_req: Request, res: Response) => {
    const s = await getOrCreateSettings();
    ok(res, {
      restaurantName: s.restaurantName || 'ARIHANT RESTO',
      logoUrl: s.logoUrl || '/arihant-logo.png',
      tagline: s.tagline || '',
      address: s.address || '',
      phone1: s.phone1 || '',
      phone2: s.phone2 || '',
      openingTime: s.openingTime || '',
      closingTime: s.closingTime || '',
    });
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const settings = await getOrCreateSettings();
    ok(res, settings);
  })
);

router.put(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = UpdateSettingsSchema.parse(req.body);
    const settings = await getOrCreateSettings();

    // Enforce GST consistency: if status becomes REGISTERED and GSTIN is required or rate validated
    const nextStatus = data.gstStatus ?? settings.gstStatus;
    const nextGstin = data.gstin !== undefined ? data.gstin : settings.gstin;
    if (nextStatus === 'REGISTERED' && !nextGstin) {
      res.status(400).json({ success: false, error: 'GSTIN is required when GST status is REGISTERED' });
      return;
    }

    Object.assign(settings, data);
    if (data.sections) {
      settings.sections = Array.from(new Set(data.sections.map((s) => s.trim()).filter(Boolean)));
    }
    await settings.save();

    await logAudit({
      actorId: req.manager!.id,
      actorUsername: req.manager!.username,
      action: 'SETTINGS_UPDATED',
      entityType: 'RestaurantSettings',
      entityId: String(settings._id),
      details: { updatedFields: Object.keys(data) },
      ip: req.ip,
    });

    ok(res, settings);
  })
);

export default router;

