import dotenv from 'dotenv';
import mongoose, { Schema, model, Document } from 'mongoose';
import {
  connectDatabase,
  getConnectionState,
  getConnectedDbName,
  disconnectDatabase,
} from '../src/config/database';

dotenv.config();

// ── Temporary test schema ────────────────────────────────────────────────────
interface ITestDoc extends Document {
  label: string;
  value: number;
}

const TestSchema = new Schema<ITestDoc>({ label: String, value: Number });
const TestModel = model<ITestDoc>('_connection_test', TestSchema);

// ── Helpers ──────────────────────────────────────────────────────────────────
function pass(msg: string) { console.log(`  PASS  ${msg}`); }
function fail(msg: string) { console.error(`  FAIL  ${msg}`); process.exitCode = 1; }

// ── Test runner ──────────────────────────────────────────────────────────────
async function run(): Promise<void> {
  console.log('\n=== Arihant Resto POS — Database Verification ===\n');

  // 1. MONGO_URI present
  if (process.env.MONGO_URI) {
    pass('MONGO_URI is set in .env');
  } else {
    fail('MONGO_URI is not set in .env');
    process.exit(1);
  }

  // 2. Connect
  await connectDatabase();
  if (getConnectionState() === 'connected') {
    pass('MongoDB connection established');
  } else {
    fail('MongoDB connection failed');
    process.exit(1);
  }

  // 3. Correct database name
  const dbName = getConnectedDbName();
  if (dbName === 'ayodhya_restaurant_pos') {
    pass(`Connected to correct database: ${dbName}`);
  } else {
    fail(`Wrong database: expected ayodhya_restaurant_pos, got ${dbName}`);
  }

  // 4. CREATE
  let docId: mongoose.Types.ObjectId | undefined;
  try {
    const doc = await TestModel.create({ label: 'test_ping', value: 1 });
    docId = doc._id as mongoose.Types.ObjectId;
    pass('CREATE — test document inserted');
  } catch (e) {
    fail(`CREATE — ${e instanceof Error ? e.message : e}`);
  }

  // 5. READ
  if (docId) {
    try {
      const found = await TestModel.findById(docId).lean();
      if (found && (found as ITestDoc).label === 'test_ping') {
        pass('READ   — test document retrieved');
      } else {
        fail('READ   — document not found or data mismatch');
      }
    } catch (e) {
      fail(`READ   — ${e instanceof Error ? e.message : e}`);
    }
  }

  // 6. UPDATE
  if (docId) {
    try {
      const updated = await TestModel.findByIdAndUpdate(
        docId,
        { value: 2 },
        { returnDocument: 'after' }
      ).lean();
      if (updated && (updated as ITestDoc).value === 2) {
        pass('UPDATE — test document updated');
      } else {
        fail('UPDATE — value not updated');
      }
    } catch (e) {
      fail(`UPDATE — ${e instanceof Error ? e.message : e}`);
    }
  }

  // 7. DELETE
  if (docId) {
    try {
      await TestModel.findByIdAndDelete(docId);
      const gone = await TestModel.findById(docId).lean();
      if (!gone) {
        pass('DELETE — test document removed');
      } else {
        fail('DELETE — document still exists after delete');
      }
    } catch (e) {
      fail(`DELETE — ${e instanceof Error ? e.message : e}`);
    }
  }

  // 8. Cleanup: drop the temporary collection
  try {
    await mongoose.connection.db?.dropCollection('_connection_tests');
    pass('CLEANUP — temporary collection dropped');
  } catch {
    pass('CLEANUP — temporary collection already clean');
  }

  console.log('\n=== Verification complete ===\n');
  await disconnectDatabase();
}

run().catch((err: unknown) => {
  console.error('Unexpected error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
