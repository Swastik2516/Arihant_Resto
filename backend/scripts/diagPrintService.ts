/**
 * diagPrintService.ts
 * Checks connectivity and authentication against the backend API.
 * Read-only — does NOT claim or print any jobs.
 *
 * Usage:
 *   cd backend
 *   npx tsx scripts/diagPrintService.ts [BASE_URL]
 *
 * BASE_URL defaults to BACKEND_URL env var, then https://arihant-resto.onrender.com
 */

import dotenv from 'dotenv';
dotenv.config();

const BASE = (
  process.argv[2] ??
  process.env.BACKEND_URL ??
  'https://arihant-resto.onrender.com'
).replace(/\/$/, '');

const TOKEN = process.env.PRINT_SERVICE_TOKEN ?? '';

function ok(label: string, detail = ''): void {
  console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`);
}
function fail(label: string, detail = ''): void {
  console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
}
function warn(label: string, detail = ''): void {
  console.warn(`  ⚠ ${label}${detail ? ` — ${detail}` : ''}`);
}

async function get(path: string, headers: Record<string, string> = {}): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${BASE}${path}`, {
    headers,
    signal: AbortSignal.timeout(12000),
  });
  let body: unknown;
  try { body = await res.json(); } catch { body = null; }
  return { status: res.status, body };
}

async function run(): Promise<void> {
  console.log(`\nArihant Resto Print Service Diagnostics`);
  console.log(`Target: ${BASE}`);
  console.log('─'.repeat(60));

  let allOk = true;

  // 1. Local env check
  console.log('\n[1] Local environment');
  if (TOKEN) {
    ok('PRINT_SERVICE_TOKEN is set in backend/.env', `length=${TOKEN.length}`);
  } else {
    fail('PRINT_SERVICE_TOKEN is NOT set in backend/.env');
    allOk = false;
  }

  // 2. Backend reachability
  console.log('\n[2] Backend reachability');
  try {
    const { status, body } = await get('/api/health');
    if (status === 200) {
      const b = body as Record<string, unknown>;
      ok('Health check passed', `db=${b.database}`);
    } else {
      fail('Health check returned non-200', `HTTP ${status}`);
      allOk = false;
    }
  } catch (e) {
    fail('Cannot reach backend', e instanceof Error ? e.message : String(e));
    allOk = false;
    console.log('\nCannot continue — backend unreachable.\n');
    process.exit(1);
  }

  // 3. Token authentication
  console.log('\n[3] Service token authentication');
  if (!TOKEN) {
    warn('Skipping token auth test — token not set locally');
  } else {
    try {
      const { status } = await get('/api/print/jobs', {
        'X-Service-Token': TOKEN,
        'X-Requested-With': 'XMLHttpRequest',
      });
      if (status === 200) {
        ok('GET /api/print/jobs with valid token → 200');
      } else if (status === 401) {
        fail(
          'GET /api/print/jobs with valid token → 401',
          'PRINT_SERVICE_TOKEN is likely NOT set on the Render backend. ' +
          'Add it in Render → Environment → PRINT_SERVICE_TOKEN'
        );
        allOk = false;
      } else {
        warn(`GET /api/print/jobs → unexpected HTTP ${status}`);
      }
    } catch (e) {
      fail('Token auth request failed', e instanceof Error ? e.message : String(e));
      allOk = false;
    }
  }

  // 4. No-token request (should be 401)
  console.log('\n[4] Unauthenticated request (should be 401)');
  try {
    const { status } = await get('/api/print/jobs');
    if (status === 401) {
      ok('GET /api/print/jobs with no token → 401 (correct)');
    } else {
      fail(`Expected 401 but got HTTP ${status} — endpoint may be unprotected`);
      allOk = false;
    }
  } catch (e) {
    fail('Request failed', e instanceof Error ? e.message : String(e));
    allOk = false;
  }

  // 5. Queued job count (read-only, no claiming)
  console.log('\n[5] Queued print jobs (read-only)');
  if (TOKEN) {
    try {
      const { status, body } = await get('/api/print/jobs', {
        'X-Service-Token': TOKEN,
        'X-Requested-With': 'XMLHttpRequest',
      });
      if (status === 200) {
        const jobs = (body as { data: unknown[] }).data ?? [];
        ok(`${jobs.length} queued job(s) found`);
        if (jobs.length > 0) {
          warn('There are stuck QUEUED jobs — print service may not be running or was failing');
        }
      }
    } catch { /* already reported above */ }
  } else {
    warn('Skipping — token not set');
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(60));
  if (allOk) {
    console.log('✓ All checks passed. Print service should authenticate correctly.\n');
  } else {
    console.error('✗ One or more checks failed. See above for details.\n');
    console.log('Most likely fix:');
    console.log('  Render Dashboard → arihant-resto service → Environment');
    console.log('  Add variable: PRINT_SERVICE_TOKEN = <value from backend/.env>');
    console.log('  Then: Manual Deploy → Deploy latest commit\n');
    process.exit(1);
  }
}

run().catch(e => { console.error(e); process.exit(1); });
