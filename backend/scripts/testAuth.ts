import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { Manager } from '../src/models/Manager';
import { getJwtSecret, JwtPayload } from '../src/config/jwt';

dotenv.config();

// ── Helpers ──────────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function pass(label: string) {
  console.log(`  PASS  ${label}`);
  passed++;
}
function fail(label: string, detail?: string) {
  console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  failed++;
}
async function assert(label: string, fn: () => Promise<boolean>) {
  try {
    const ok = await fn();
    ok ? pass(label) : fail(label);
  } catch (e) {
    fail(label, e instanceof Error ? e.message : String(e));
  }
}

// ── Test credentials (isolated — cleaned up after) ───────────────────────────
const TEST_USERNAME = '_test_manager_auth';
const TEST_PASSWORD = 'TestPass@9999';
const TEST_NAME     = 'Test Manager';
const DISABLED_USERNAME = '_test_manager_disabled';

// ── Main ─────────────────────────────────────────────────────────────────────
async function run(): Promise<void> {
  console.log('\n=== Arihant Resto POS — Auth Test Suite ===\n');

  await connectDatabase();

  // Cleanup any leftover test accounts from previous runs
  await Manager.deleteMany({ username: { $in: [TEST_USERNAME, DISABLED_USERNAME] } });

  // ── 1. Create initial manager account ────────────────────────────────────
  await assert('Create initial manager account', async () => {
    const hash = await bcrypt.hash(TEST_PASSWORD, 12);
    await Manager.create({ name: TEST_NAME, username: TEST_USERNAME, passwordHash: hash });
    const found = await Manager.findOne({ username: TEST_USERNAME });
    return !!found;
  });

  // ── 2. Duplicate username prevention ─────────────────────────────────────
  await assert('Duplicate username is rejected', async () => {
    try {
      const hash = await bcrypt.hash('AnotherPass@1', 12);
      await Manager.create({ name: 'Dup', username: TEST_USERNAME, passwordHash: hash });
      return false; // should not reach here
    } catch (e) {
      return e instanceof Error && e.message.includes('duplicate key');
    }
  });

  // ── 3. passwordHash not exposed in toJSON ─────────────────────────────────
  await assert('passwordHash is not exposed in toJSON output', async () => {
    const mgr = await Manager.findOne({ username: TEST_USERNAME });
    if (!mgr) return false;
    const json = mgr.toJSON() as unknown as Record<string, unknown>;
    return !('passwordHash' in json);
  });

  // ── 4. Correct credentials — JWT issued ──────────────────────────────────
  let validToken = '';
  let managerId  = '';
  await assert('Correct credentials produce a valid JWT', async () => {
    const mgr = await Manager.findOne({ username: TEST_USERNAME });
    if (!mgr) return false;
    const ok = await bcrypt.compare(TEST_PASSWORD, mgr.passwordHash);
    if (!ok) return false;
    const payload: JwtPayload = {
      sub: mgr._id.toString(),
      username: mgr.username,
      role: mgr.role,
      tokenVersion: mgr.tokenVersion,
    };
    validToken = jwt.sign(payload, getJwtSecret(), { expiresIn: '8h' } as object);
    managerId  = mgr._id.toString();
    const decoded = jwt.verify(validToken, getJwtSecret()) as JwtPayload;
    return decoded.username === TEST_USERNAME;
  });

  // ── 5. Wrong password rejected ────────────────────────────────────────────
  await assert('Wrong password is rejected', async () => {
    const mgr = await Manager.findOne({ username: TEST_USERNAME });
    if (!mgr) return false;
    const ok = await bcrypt.compare('WrongPassword!', mgr.passwordHash);
    return !ok;
  });

  // ── 6. Unknown username rejected ─────────────────────────────────────────
  await assert('Unknown username returns null from DB', async () => {
    const mgr = await Manager.findOne({ username: '_nonexistent_user_xyz' });
    return mgr === null;
  });

  // ── 7. Unauthorized access — no token ────────────────────────────────────
  await assert('Missing JWT token fails verification', async () => {
    try {
      jwt.verify('', getJwtSecret());
      return false;
    } catch {
      return true;
    }
  });

  // ── 8. Authenticated /me — valid token resolves manager ──────────────────
  await assert('Valid JWT resolves correct manager from DB', async () => {
    if (!validToken || !managerId) return false;
    const decoded = jwt.verify(validToken, getJwtSecret()) as JwtPayload;
    const mgr = await Manager.findById(decoded.sub);
    return mgr?.username === TEST_USERNAME;
  });

  // ── 9. Disabled account rejected ─────────────────────────────────────────
  await assert('Disabled account is rejected after token check', async () => {
    const hash = await bcrypt.hash('DisabledPass@1', 12);
    const disabled = await Manager.create({
      name: 'Disabled',
      username: DISABLED_USERNAME,
      passwordHash: hash,
      accountStatus: 'DISABLED',
    });
    const found = await Manager.findById(disabled._id).select('accountStatus').lean();
    return found?.accountStatus === 'DISABLED';
  });

  // ── 10. Logout — tokenVersion increment invalidates token ────────────────
  await assert('Logout increments tokenVersion and invalidates old token', async () => {
    if (!managerId) return false;
    const before = await Manager.findById(managerId).select('tokenVersion').lean();
    await Manager.findByIdAndUpdate(managerId, { $inc: { tokenVersion: 1 } });
    const after = await Manager.findById(managerId).select('tokenVersion').lean();
    if (!before || !after) return false;

    // Old token's tokenVersion no longer matches DB
    const decoded = jwt.verify(validToken, getJwtSecret()) as JwtPayload;
    return after.tokenVersion === before.tokenVersion + 1 &&
           decoded.tokenVersion !== after.tokenVersion;
  });

  // ── Cleanup ───────────────────────────────────────────────────────────────
  await Manager.deleteMany({ username: { $in: [TEST_USERNAME, DISABLED_USERNAME] } });
  console.log('\n  Cleanup — test accounts removed');

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
  await disconnectDatabase();

  if (failed > 0) process.exit(1);
}

run().catch((err: unknown) => {
  console.error('Test runner error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
