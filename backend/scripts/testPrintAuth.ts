/**
 * testPrintAuth.ts
 * Automated authentication tests for the print-service endpoints.
 * Tests: valid token, invalid token, missing token, manager cookie (skipped — no live session).
 *
 * Usage:
 *   cd backend
 *   npx tsx scripts/testPrintAuth.ts [BASE_URL]
 *
 * BASE_URL defaults to http://localhost:5000
 */

import dotenv from 'dotenv';
dotenv.config();

const BASE = (process.argv[2] ?? process.env.BACKEND_URL ?? 'http://localhost:5000').replace(/\/$/, '');
const TOKEN = process.env.PRINT_SERVICE_TOKEN ?? '';

type Result = { label: string; pass: boolean; detail: string };
const results: Result[] = [];

async function req(label: string, url: string, opts: RequestInit, expectStatus: number): Promise<void> {
  try {
    const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(10000) });
    const body = await res.text();
    const pass = res.status === expectStatus;
    results.push({ label, pass, detail: `HTTP ${res.status} (expected ${expectStatus}) — ${body.slice(0, 120)}` });
  } catch (e) {
    results.push({ label, pass: false, detail: `Network error: ${e instanceof Error ? e.message : String(e)}` });
  }
}

async function run(): Promise<void> {
  console.log(`\nPrint Auth Tests → ${BASE}\n${'─'.repeat(60)}`);

  if (!TOKEN) {
    console.error('PRINT_SERVICE_TOKEN is not set in backend/.env — cannot run token tests.');
    process.exit(1);
  }

  const jobsUrl = `${BASE}/api/print/jobs`;
  const fakeJobId = '000000000000000000000000';
  const patchUrl = `${BASE}/api/print/jobs/${fakeJobId}/status`;

  // ── GET /api/print/jobs ───────────────────────────────────────────────────
  await req(
    'GET /jobs — valid token',
    jobsUrl,
    { headers: { 'X-Service-Token': TOKEN, 'X-Requested-With': 'XMLHttpRequest' } },
    200
  );

  await req(
    'GET /jobs — invalid token',
    jobsUrl,
    { headers: { 'X-Service-Token': 'invalid-token', 'X-Requested-With': 'XMLHttpRequest' } },
    401
  );

  await req(
    'GET /jobs — missing token',
    jobsUrl,
    { headers: { 'X-Requested-With': 'XMLHttpRequest' } },
    401
  );

  await req(
    'GET /jobs — no headers at all',
    jobsUrl,
    {},
    401
  );

  // ── PATCH /api/print/jobs/:id/status ─────────────────────────────────────
  // Expect 404 (job not found) with valid token — proves auth passed
  await req(
    'PATCH /jobs/:id/status — valid token (expect 404 not 401)',
    patchUrl,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Token': TOKEN,
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ status: 'PRINTING', claimIfQueued: true }),
    },
    404
  );

  await req(
    'PATCH /jobs/:id/status — invalid token (expect 401)',
    patchUrl,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Token': 'bad-token',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ status: 'PRINTING', claimIfQueued: true }),
    },
    401
  );

  await req(
    'PATCH /jobs/:id/status — missing token (expect 401)',
    patchUrl,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ status: 'PRINTING', claimIfQueued: true }),
    },
    401
  );

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('');
  let passed = 0;
  for (const r of results) {
    const icon = r.pass ? '✓' : '✗';
    console.log(`  ${icon} ${r.label}`);
    if (!r.pass) console.log(`      ${r.detail}`);
    if (r.pass) passed++;
  }
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`${passed}/${results.length} tests passed\n`);
  process.exit(passed === results.length ? 0 : 1);
}

run().catch(e => { console.error(e); process.exit(1); });
