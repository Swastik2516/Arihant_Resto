/**
 * Secure CLI to create the single manager account.
 * Usage: npx tsx scripts/createManager.ts
 *
 * Only runs if NO manager account exists in the database.
 * Never exposed via any public API.
 */
import dotenv from 'dotenv';
import readline from 'readline';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { Manager } from '../src/models/Manager';

dotenv.config();

function prompt(rl: readline.Interface, question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, resolve));
}

async function run(): Promise<void> {
  await connectDatabase();

  const existing = await Manager.findOne({ role: 'MANAGER' });
  if (existing) {
    console.log(`\nA manager account already exists (username: "${existing.username}").\nDelete it first before creating a new one.\n`);
    await disconnectDatabase();
    process.exit(0);
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  console.log('\n=== Create Manager Account ===\n');
  const name     = (await prompt(rl, 'Full name     : ')).trim();
  const username = (await prompt(rl, 'Username      : ')).trim().toLowerCase();
  const password = (await prompt(rl, 'Password      : ')).trim();
  const confirm  = (await prompt(rl, 'Confirm pass  : ')).trim();
  rl.close();

  if (!name || !username || !password) {
    console.error('\nAll fields are required.\n');
    await disconnectDatabase();
    process.exit(1);
  }
  if (password !== confirm) {
    console.error('\nPasswords do not match.\n');
    await disconnectDatabase();
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('\nPassword must be at least 8 characters.\n');
    await disconnectDatabase();
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await Manager.create({ name, username, passwordHash, role: 'MANAGER', accountStatus: 'ACTIVE' });

  console.log(`\nManager account created: ${username}\n`);
  await disconnectDatabase();
}

run().catch((err: unknown) => {
  console.error('Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
