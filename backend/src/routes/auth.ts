import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { Manager } from '../models/Manager';
import { getJwtSecret, JWT_EXPIRES_IN, JwtPayload } from '../config/jwt';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { logAudit } from '../services/auditService';

const router = Router();

const isProd = process.env.NODE_ENV === 'production';

const COOKIE_NAME = 'auth_token';
export function getCookieOptions() {
  return {
    httpOnly: true,
    secure: isProd,
    // 'lax' works correctly with Next.js server-side rewrites:
    // the cookie is stored under the Vercel domain and sent same-site.
    // 'strict' would block it on the first request after a cross-origin redirect.
    sameSite: 'lax' as const,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    path: '/',
  };
}

// ── Rate limiter: max 10 login attempts per 15 min per IP ────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

// ── Zod schemas ──────────────────────────────────────────────────────────────
const LoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'Password too long'),
});

// ── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', loginLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  const { username, password } = parsed.data;

  const manager = await Manager.findOne({ username: username.toLowerCase() }).select(
    '+passwordHash +tokenVersion +accountStatus'
  );

  // Constant-time rejection — always run bcrypt to prevent timing attacks
  const dummyHash = '$2a$12$invalidhashfortimingprotectiononly000000000000000000000';
  const passwordMatch = await bcrypt.compare(
    password,
    manager?.passwordHash ?? dummyHash
  );

  if (!manager || !passwordMatch) {
    await logAudit({
      actorUsername: username.toLowerCase(),
      action: 'LOGIN_FAILED',
      entityType: 'Manager',
      ip: req.ip,
    });
    res.status(401).json({ error: 'Invalid username or password' });
    return;
  }

  if (manager.accountStatus === 'DISABLED') {
    res.status(403).json({ error: 'Account is disabled' });
    return;
  }

  const payload: JwtPayload = {
    sub: (manager._id as unknown as string).toString(),
    username: manager.username,
    role: manager.role,
    tokenVersion: manager.tokenVersion,
  };

  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN } as object);

  await Manager.findByIdAndUpdate(manager._id, { lastLogin: new Date() });
  await logAudit({
    actorId: manager._id as unknown as string,
    actorUsername: manager.username,
    action: 'LOGIN_SUCCESS',
    entityType: 'Manager',
    entityId: (manager._id as unknown as string).toString(),
    ip: req.ip,
  });

  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.json({ message: 'Login successful', manager: manager.toJSON() });
});

// ── POST /api/auth/logout ────────────────────────────────────────────────────
router.post('/logout', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await Manager.findByIdAndUpdate(req.manager!.id, { $inc: { tokenVersion: 1 } });
  await logAudit({
    actorId: req.manager!.id,
    actorUsername: req.manager!.username,
    action: 'LOGOUT',
    entityType: 'Manager',
    entityId: req.manager!.id,
    ip: req.ip,
  });

  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ message: 'Logged out successfully' });
});

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const manager = await Manager.findById(req.manager!.id);
  if (!manager) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }
  res.json({ manager: manager.toJSON() });
});

// ── POST /api/auth/change-password ───────────────────────────────────────────
router.post('/change-password', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = ChangePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input' });
    return;
  }

  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    res.status(400).json({ error: 'New password must be different from current password' });
    return;
  }

  const manager = await Manager.findById(req.manager!.id).select('+passwordHash +tokenVersion');
  if (!manager) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }

  const matches = await bcrypt.compare(currentPassword, manager.passwordHash);
  if (!matches) {
    res.status(401).json({ error: 'Current password is incorrect' });
    return;
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  const newTokenVersion = (manager.tokenVersion ?? 0) + 1;

  await Manager.findByIdAndUpdate(manager._id, {
    passwordHash: newHash,
    tokenVersion: newTokenVersion,
  });

  // Issue a fresh JWT cookie for the current session while invalidating all old sessions
  const payload: JwtPayload = {
    sub: (manager._id as unknown as string).toString(),
    username: manager.username,
    role: manager.role,
    tokenVersion: newTokenVersion,
  };
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN } as object);
  res.cookie(COOKIE_NAME, token, getCookieOptions());

  await logAudit({
    actorId: req.manager!.id,
    actorUsername: req.manager!.username,
    action: 'PASSWORD_CHANGED',
    entityType: 'Manager',
    entityId: req.manager!.id,
    ip: req.ip,
  });

  res.json({ message: 'Password updated successfully' });
});

const UpdateProfileSchema = z.object({
  name:     z.string().trim().min(1).max(120).optional(),
  username: z.string().trim().min(3).max(60).toLowerCase().optional(),
  email:    z.string().trim().email().optional().or(z.literal('')),
}).refine(d => Object.keys(d).length > 0, 'At least one field required');

const DeleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

// ── PUT /api/auth/profile ────────────────────────────────────────────────────
router.put('/profile', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = UpdateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { name, username, email } = parsed.data;
  if (username) {
    const conflict = await Manager.findOne({ username, _id: { $ne: req.manager!.id } });
    if (conflict) { res.status(409).json({ error: 'Username already taken' }); return; }
  }
  const manager = await Manager.findByIdAndUpdate(
    req.manager!.id,
    { ...(name && { name }), ...(username && { username }), ...(email !== undefined && { email: email || undefined }) },
    { new: true, runValidators: true }
  );
  if (!manager) { res.status(404).json({ error: 'Account not found' }); return; }
  // If username changed, issue fresh token
  if (username && username !== req.manager!.username) {
    const payload: JwtPayload = { sub: req.manager!.id, username: manager.username, role: manager.role, tokenVersion: manager.tokenVersion };
    const token = jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN } as object);
    res.cookie(COOKIE_NAME, token, getCookieOptions());
  }
  await logAudit({ actorId: req.manager!.id, actorUsername: req.manager!.username, action: 'PROFILE_UPDATED', entityType: 'Manager', entityId: req.manager!.id, ip: req.ip });
  res.json({ message: 'Profile updated', manager: manager.toJSON() });
});

// ── DELETE /api/auth/account ─────────────────────────────────────────────────
router.delete('/account', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = DeleteAccountSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Password required' }); return; }

  const manager = await Manager.findById(req.manager!.id).select('+passwordHash');
  if (!manager) { res.status(404).json({ error: 'Account not found' }); return; }

  const matches = await bcrypt.compare(parsed.data.password, manager.passwordHash);
  if (!matches) { res.status(401).json({ error: 'Incorrect password' }); return; }

  await Manager.findByIdAndDelete(manager._id);
  await logAudit({ actorId: req.manager!.id, actorUsername: req.manager!.username, action: 'MANAGER_ACCOUNT_DELETED', entityType: 'Manager', entityId: req.manager!.id, ip: req.ip });

  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ message: 'Manager account deleted. All sessions revoked.' });
});

export default router;
