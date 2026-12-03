import dotenv from 'dotenv';
dotenv.config();

import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { RestaurantTable } from '../src/models/RestaurantTable';

const tableDefinitions = Array.from({ length: 8 }, (_, index) => ({
  tableNumber: index + 1,
  tableName: `Table ${index + 1}`,
}));

async function seedTables(): Promise<void> {
  await connectDatabase();

  for (const definition of tableDefinitions) {
    const existing = await RestaurantTable.findOne({ tableNumber: definition.tableNumber });
    if (!existing) {
      await RestaurantTable.create({
        ...definition,
        status: 'AVAILABLE',
        isActive: true,
      });
      continue;
    }

    const update: Record<string, unknown> = { tableName: definition.tableName };
    if (!existing.isActive && !existing.activeOrderId) {
      update.isActive = true;
      update.status = 'AVAILABLE';
    } else if (!existing.isActive) {
      update.isActive = true;
    } else if (existing.status === 'INACTIVE' && !existing.activeOrderId) {
      update.status = 'AVAILABLE';
    }
    await RestaurantTable.updateOne({ _id: existing._id }, { $set: update });
  }

  const desiredNumbers = tableDefinitions.map(table => table.tableNumber);
  const extras = await RestaurantTable.find({
    isActive: true,
    tableNumber: { $nin: desiredNumbers },
  });
  const preservedExtras = extras.filter(table =>
    Boolean(table.activeOrderId) || ['OCCUPIED', 'RESERVED', 'CLEANING'].includes(table.status)
  );
  const safeToDeactivate = extras.filter(table => !preservedExtras.includes(table));
  if (safeToDeactivate.length) {
    await RestaurantTable.updateMany(
      { _id: { $in: safeToDeactivate.map(table => table._id) } },
      { $set: { isActive: false, status: 'INACTIVE' } }
    );
  }

  const activeCount = await RestaurantTable.countDocuments({ isActive: true });
  console.log(`Configured tables 1–8. Active table count: ${activeCount}.`);
  if (preservedExtras.length) {
    console.warn(
      `Preserved ${preservedExtras.length} additional table(s) with active orders or reserved/cleaning status; active count remains ${activeCount}.`
    );
  }
  if (activeCount !== 8) {
    throw new Error(`Expected exactly 8 active tables after seeding, found ${activeCount}.`);
  }

  const tables = await RestaurantTable.find({ isActive: true }).sort({ tableNumber: 1 }).lean();
  for (const table of tables) {
    console.log(`T${String(table.tableNumber).padStart(2, '0')} — ${table.tableName} (${table.status})`);
  }
}

seedTables()
  .catch((error: unknown) => {
    console.error('Table seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
