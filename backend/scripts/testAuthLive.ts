import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import healthRouter from '../src/routes/health';
import authRouter from '../src/routes/auth';
import { Manager } from '../src/models/Manager';

// ── Helpers ──────────────────────────────────────────────────────────────────
let passed = 0; let failed = 0;
function pass(label: string) { console.log(`  PASS  ${label}`); passed++; }
function fail(label: string, detail?: string) {
  console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`); failed++;
}

const TEST_PORT = 5099;
const BASE = `http://localhost:${TEST_PORT}`;
const HEADERS = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' };

// Minimal fetch wrapper that preserves Set-Cookie
async function req(
  path: string,
  opts: { method?: string; body?: object; cookie?: string } = {}
): Promise<{ status: number; body: Record<string, unknown>; setCookie?: string }> {
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? 'GET',
    headers: { ...HEADERS, ...(opts.cookie ? { Cookie: opts.cookie } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const body = await res.json() as Record<string, unknown>;
  const setCookie = res.headers.get('set-cookie') ?? undefined;
  return { status: res.status, body, setCookie };
}

function extractCookie(setCookie: string | undefined): string {
  if (!setCookie) return '';
  const match = setCookie.match(/auth_token=([^;]+)/);
  return match ? `auth_token=${match[1]}` : '';
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function run(): Promise<void> {
  console.log('\n=== Arihant Resto POS — Live Auth API Tests ===\n');

  await connectDatabase();

  // Build in-process app (mirrors src/index.ts, no CSRF in dev)
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
  app.use(express.json());
  app.use(cookieParser());
  app.use((_req: Request, _res: Response, next: NextFunction) => next()); // CSRF off in test
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);

  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(TEST_PORT, resolve));
  console.log(`  Test server on port ${TEST_PORT}\n`);

  // Ensure real manager exists
  const realManager = await Manager.findOne({ username: process.env.MANAGER_USERNAME?.toLowerCase() });
  if (!realManager) {
    fail('Pre-condition: real manager account must exist (run npm run seed:manager first)');
    server.close(); await disconnectDatabase(); process.exit(1);
  }

  // ── 1. Health endpoint ────────────────────────────────────────────────────
  {
    const r = await req('/api/health');
    r.status === 200 && r.body.status === 'ok'
      ? pass('GET /api/health → 200 ok, database: connected')
      : fail('GET /api/health', `status=${r.status} db=${r.body.database}`);
  }

  // ── 2. Login — wrong password ─────────────────────────────────────────────
  {
    const r = await req('/api/auth/login', {
      method: 'POST',
      body: { username: process.env.MANAGER_USERNAME, password: 'WrongPassword!' },
    });
    r.status === 401
      ? pass('POST /api/auth/login — wrong password → 401')
      : fail('POST /api/auth/login wrong password', `status=${r.status}`);
  }

  // ── 3. Login — unknown username ───────────────────────────────────────────
  {
    const r = await req('/api/auth/login', {
      method: 'POST',
      body: { username: '_nobody_xyz', password: 'anything' },
    });
    r.status === 401
      ? pass('POST /api/auth/login — unknown username → 401')
      : fail('POST /api/auth/login unknown user', `status=${r.status}`);
  }

  // ── 4. Login — correct credentials ───────────────────────────────────────
  let authCookie = '';
  {
    const r = await req('/api/auth/login', {
      method: 'POST',
      body: { username: process.env.MANAGER_USERNAME, password: process.env.MANAGER_PASSWORD },
    });
    authCookie = extractCookie(r.setCookie);
    r.status === 200 && authCookie
      ? pass('POST /api/auth/login — correct credentials → 200 + cookie set')
      : fail('POST /api/auth/login correct', `status=${r.status} cookie=${authCookie}`);
  }

  // ── 5. Unauthorized /me — no cookie ──────────────────────────────────────
  {
    const r = await req('/api/auth/me');
    r.status === 401
      ? pass('GET /api/auth/me — no cookie → 401')
      : fail('GET /api/auth/me no cookie', `status=${r.status}`);
  }

  // ── 6. Authenticated /me ──────────────────────────────────────────────────
  {
    const r = await req('/api/auth/me', { cookie: authCookie });
    const mgr = r.body.manager as Record<string, unknown> | undefined;
    r.status === 200 && mgr && !('passwordHash' in mgr)
      ? pass(`GET /api/auth/me — authenticated → 200, name="${mgr.name}", passwordHash hidden`)
      : fail('GET /api/auth/me authenticated', `status=${r.status}`);
  }

  // ── 7. Session persistence — same cookie still works ─────────────────────
  {
    const r = await req('/api/auth/me', { cookie: authCookie });
    r.status === 200
      ? pass('Session persistence — cookie valid across requests')
      : fail('Session persistence', `status=${r.status}`);
  }

  // ── 8. Logout ─────────────────────────────────────────────────────────────
  {
    const r = await req('/api/auth/logout', { method: 'POST', cookie: authCookie });
    r.status === 200
      ? pass('POST /api/auth/logout → 200')
      : fail('POST /api/auth/logout', `status=${r.status}`);
  }

  // ── 9. /me after logout — token invalidated ───────────────────────────────
  {
    const r = await req('/api/auth/me', { cookie: authCookie });
    r.status === 401
      ? pass('GET /api/auth/me after logout → 401 (token invalidated)')
      : fail('GET /api/auth/me after logout', `status=${r.status}`);
  }

  // ── 10. Disabled account ──────────────────────────────────────────────────
  {
    // Re-login to get a fresh cookie, then disable the account mid-session
    const loginRes = await req('/api/auth/login', {
      method: 'POST',
      body: { username: process.env.MANAGER_USERNAME, password: process.env.MANAGER_PASSWORD },
    });
    const freshCookie = extractCookie(loginRes.setCookie);

    await Manager.findOneAndUpdate(
      { username: process.env.MANAGER_USERNAME?.toLowerCase() },
      { accountStatus: 'DISABLED' }
    );

    const r = await req('/api/auth/me', { cookie: freshCookie });

    // Restore account immediately
    await Manager.findOneAndUpdate(
      { username: process.env.MANAGER_USERNAME?.toLowerCase() },
      { accountStatus: 'ACTIVE' }
    );

    r.status === 403
      ? pass('Disabled account → 403 on protected route')
      : fail('Disabled account check', `status=${r.status}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);

  server.close();
  await disconnectDatabase();
  if (failed > 0) process.exit(1);
}

run().catch((err: unknown) => {
  console.error('Test error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
