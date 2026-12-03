import { Response } from 'express';

export function ok<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ success: true, data });
}

export function created<T>(res: Response, data: T): void {
  ok(res, data, 201);
}

export function paginated<T>(
  res: Response,
  items: T[],
  total: number,
  page: number,
  limit: number
): void {
  res.json({
    success: true,
    data: items,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

export function fail(res: Response, message: string, status = 400): void {
  res.status(status).json({ success: false, error: message });
}

export function notFound(res: Response, entity = 'Resource'): void {
  fail(res, `${entity} not found`, 404);
}

export function unauthorized(res: Response, message = 'Authentication required'): void {
  fail(res, message, 401);
}

export function forbidden(res: Response, message = 'Forbidden'): void {
  fail(res, message, 403);
}

export function serverError(res: Response, err: unknown): void {
  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('[SERVER ERROR]', message);
  fail(res, 'Internal server error', 500);
}
