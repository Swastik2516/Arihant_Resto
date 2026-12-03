import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret, JwtPayload } from '../config/jwt';
import { Manager } from '../models/Manager';

export interface AuthRequest extends Request {
  manager?: { id: string; username: string; role: string };
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token: string | undefined = req.cookies?.auth_token;

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, getJwtSecret()) as JwtPayload;
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  // Validate tokenVersion to support logout invalidation
  const manager = await Manager.findById(payload.sub).select('tokenVersion accountStatus').lean();
  if (!manager) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  if (manager.accountStatus === 'DISABLED') {
    res.status(403).json({ error: 'Account is disabled' });
    return;
  }
  if (manager.tokenVersion !== payload.tokenVersion) {
    res.status(401).json({ error: 'Session has been invalidated' });
    return;
  }

  req.manager = { id: payload.sub, username: payload.username, role: payload.role };
  next();
}
