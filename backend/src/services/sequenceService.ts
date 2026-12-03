import { ClientSession } from 'mongoose';
import { SequenceCounter } from '../models/SequenceCounter';
import { InvoiceCounter } from '../models/Bill';
import { istDateKey } from '../utils/dates';

export async function nextOrderNumber(session?: ClientSession): Promise<string> {
  const dateKey = istDateKey();
  const key = `ORD-${dateKey}`;
  const doc = await SequenceCounter.findOneAndUpdate(
    { key },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: 'after', session }
  );
  return `ORD-${dateKey}-${String(doc.lastNumber).padStart(4, '0')}`;
}

export async function nextKotNumber(session?: ClientSession): Promise<string> {
  const dateKey = istDateKey();
  const key = `KOT-${dateKey}`;
  const doc = await SequenceCounter.findOneAndUpdate(
    { key },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: 'after', session }
  );
  return `KOT-${dateKey}-${String(doc.lastNumber).padStart(4, '0')}`;
}

export async function nextInvoiceNumber(
  prefix: string,
  financialYear: string,
  session?: ClientSession
): Promise<string> {
  const cleanPrefix = prefix.trim().toUpperCase() || 'AR';
  const doc = await InvoiceCounter.findOneAndUpdate(
    { financialYear, prefix: cleanPrefix },
    { $inc: { lastNumber: 1 } },
    { upsert: true, returnDocument: 'after', session }
  );
  return `${cleanPrefix}/${financialYear}/${String(doc.lastNumber).padStart(4, '0')}`;
}

