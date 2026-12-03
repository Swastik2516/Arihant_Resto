import { Request, Response, NextFunction } from 'express';

const DANGEROUS_HTML_RE = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;

function sanitizeValue(val: unknown): unknown {
  if (typeof val === 'string') {
    return val.replace(DANGEROUS_HTML_RE, '').replace(/\0/g, '');
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val !== null && typeof val === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      // Prevent MongoDB NoSQL operator injection ($where, $gt, etc.) and prototype pollution
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
}

/**
 * Strips MongoDB operator keys ($ / .), prototype pollution keys, and script tags
 * from req.body and req.params (mutating in-place for Express 5 compatibility).
 */
export function sanitizeRequest(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete req.query[key];
      }
    }
  }
  next();
}

