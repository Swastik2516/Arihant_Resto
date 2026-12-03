import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { Manager } from '../src/models/Manager';

dotenv.config();

async function seed(): Promise<void> {
  const name     = process.env.MANAGER_NAME;
  const username = process.env.MANAGER_USERNAME;
  const password = process.env.MANAGER_PASSWORD;

  if (!name || !username || !password) {
    console.error('ERROR: MANAGER_NAME, MANAGER_USERNAME and MANAGER_PASSWORD must be set in .env');
    process.exit(1);
  }

  await connectDatabase();

  const existing = await Manager.findOne({ username: username.toLowerCase() });
  if (existing) {
    console.log(`Manager "${username}" already exists — skipping creation`);
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await Manager.create({
    name,
    username: username.toLowerCase(),
    passwordHash,
    role: 'MANAGER',
    accountStatus: 'ACTIVE',
  });

  console.log(`Manager account created: ${username}`);
  await disconnectDatabase();
}

seed().catch((err: unknown) => {
  console.error('Seed error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
