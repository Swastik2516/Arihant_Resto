import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import multer from 'multer';

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    const first = err.issues[0];
    const msg = first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Validation error';
    res.status(400).json({ success: false, error: msg });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({ success: false, error: `File upload error: ${err.message}` });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ success: false, error: 'Invalid record identifier' });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    res.status(400).json({ success: false, error: first?.message ?? 'Validation failed' });
    return;
  }

  if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    const keyVal = (err as { keyValue?: Record<string, unknown> }).keyValue;
    const field = keyVal ? Object.keys(keyVal)[0] : 'Record';
    res.status(409).json({ success: false, error: `${field} already exists` });
    return;
  }

  const msg = err instanceof Error ? err.message : 'Unknown error';
  console.error('[UNHANDLED ERROR]', msg);
  res.status(500).json({ success: false, error: 'Internal server error' });
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

