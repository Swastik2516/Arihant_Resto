import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireServiceOrAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { PrintJob } from '../models/PrintJob';
import { KitchenOrder } from '../models/KitchenOrder';
import { Bill } from '../models/Bill';
import { Manager } from '../models/Manager';
import { getOrCreateSettings } from '../services/settingsService';
import { ok } from '../utils/response';
import { formatKotReceipt, formatBillReceipt } from '../utils/receiptFormatter';

const router = Router();

// ── GET /api/print/jobs  (called by local print-service via X-Service-Token) ──
// Must use requireServiceOrAuth so the print service can poll without a cookie.
router.get('/jobs', requireServiceOrAuth, asyncHandler(async (_req: AuthRequest, res: Response) => {
  const jobs = await PrintJob.find({ status: 'QUEUED' }).sort({ createdAt: 1 }).limit(50);
  ok(res, jobs);
}));

// ── GET /api/print/jobs/:id  (polled by frontend for live status updates) ────
router.get('/jobs/:id', requireAuth, asyncHandler(async (req: AuthRequest, res: Response) => {
  const job = await PrintJob.findById(req.params.id).select('status errorMessage type referenceNumber');
  if (!job) throw new AppError('Print job not found', 404);
  ok(res, job);
}));

router.use(requireAuth);

// ── POST /api/print/kot/:kotId ────────────────────────────────────────────────
router.post('/kot/:kotId', asyncHandler(async (req: AuthRequest, res: Response) => {
  const { isAdditional } = z.object({ isAdditional: z.boolean().default(false) }).parse(req.body);
  const kot = await KitchenOrder.findById(req.params.kotId);
  if (!kot) throw new AppError('KOT not found', 404);

  const settings = await getOrCreateSettings();
  const manager = await Manager.findById(kot.createdBy).select('name').lean();
  const job = await PrintJob.create({
    type: 'KOT',
    referenceId: String(kot._id),
    referenceNumber: kot.kotNumber,
    printerName: settings.printerName || '',
    copies: settings.kotCopies || 1,
    content: formatKotReceipt(kot, isAdditional, manager?.name),
    status: 'QUEUED',
    createdBy: req.manager!.id,
  });
  ok(res, job, 201);
}));

// ── POST /api/print/bill/:billId ──────────────────────────────────────────────
router.post('/bill/:billId', asyncHandler(async (req: AuthRequest, res: Response) => {
  const { isDuplicate } = z.object({ isDuplicate: z.boolean().default(false) }).parse(req.body);
  const bill = await Bill.findById(req.params.billId);
  if (!bill) throw new AppError('Bill not found', 404);

  const settings = await getOrCreateSettings();
  const job = await PrintJob.create({
    type: 'BILL',
    referenceId: String(bill._id),
    referenceNumber: bill.invoiceNumber,
    printerName: settings.printerName || '',
    copies: settings.billCopies || 1,
    content: formatBillReceipt(bill, settings, isDuplicate),
    status: 'QUEUED',
    createdBy: req.manager!.id,
  });
  ok(res, job, 201);
}));

// ── POST /api/print/test ──────────────────────────────────────────────────────
router.post('/test', asyncHandler(async (req: AuthRequest, res: Response) => {
  const settings = await getOrCreateSettings();
  const content = [
    '==========================================',
    '           ARIHANTA HOTEL',
    '             TEST PRINT',
    '==========================================',
    `Printer : ${settings.printerName || 'Default'}`,
    `Paper   : ${settings.paperWidthMm || 80}mm`,
    `Time    : ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    '==========================================',
    '       Print service is working!',
    '==========================================',
    '',
    '',
  ].join('\n');

  const job = await PrintJob.create({
    type: 'TEST',
    referenceId: 'test',
    referenceNumber: 'TEST',
    printerName: settings.printerName || '',
    copies: 1,
    content,
    status: 'QUEUED',
    createdBy: req.manager!.id,
  });
  ok(res, job, 201);
}));

// ── PATCH /api/print/jobs/:id/status  (called by print-service) ──────────────
// When claimIfQueued=true the update is conditional: only applies if status is
// currently QUEUED. Returns 409 if another process already claimed the job.
// This makes job claiming atomic across concurrent print-service instances.
router.patch('/jobs/:id/status', requireServiceOrAuth, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status, errorMessage, claimIfQueued } = z.object({
    status: z.enum(['QUEUED', 'PRINTING', 'SUBMITTED', 'FAILED']),
    errorMessage: z.string().max(500).optional(),
    claimIfQueued: z.boolean().optional(),
  }).parse(req.body);

  const $set: Record<string, unknown> = { status };
  if (errorMessage) $set.errorMessage = errorMessage;
  const updateDoc: Record<string, unknown> = { $set };
  if (status === 'FAILED') updateDoc.$inc = { retryCount: 1 };

  if (claimIfQueued && status === 'PRINTING') {
    // Atomic claim: only update if still QUEUED
    const job = await PrintJob.findOneAndUpdate(
      { _id: req.params.id, status: 'QUEUED' },
      updateDoc,
      { returnDocument: 'after' }
    );
    if (!job) {
      const exists = await PrintJob.exists({ _id: req.params.id });
      if (!exists) throw new AppError('Print job not found', 404);
      res.status(409).json({ error: 'Job already claimed' });
      return;
    }
    ok(res, job);
    return;
  }

  const job = await PrintJob.findByIdAndUpdate(req.params.id, updateDoc, { returnDocument: 'after' });
  if (!job) throw new AppError('Print job not found', 404);
  ok(res, job);
}));

// ── POST /api/print/jobs/:id/retry ───────────────────────────────────────────
router.post('/jobs/:id/retry', asyncHandler(async (req: AuthRequest, res: Response) => {
  const job = await PrintJob.findByIdAndUpdate(
    req.params.id,
    { $set: { status: 'QUEUED', retryCount: 0 }, $unset: { errorMessage: 1 } },
    { returnDocument: 'after' }
  );
  if (!job) throw new AppError('Print job not found', 404);
  ok(res, job);
}));

// ── GET /api/print/printers  (proxied from local print-service) ───────────────
router.get('/printers', asyncHandler(async (_req: AuthRequest, res: Response) => {
  try {
    const port = process.env.PRINT_SERVICE_PORT || 6001;
    const resp = await fetch(`http://127.0.0.1:${port}/printers`, {
      signal: AbortSignal.timeout(2000),
    });
    if (resp.ok) {
      const data = await resp.json() as { printers: string[] };
      ok(res, data.printers);
      return;
    }
  } catch { /* print service not running */ }
  ok(res, []);
}));

export default router;
