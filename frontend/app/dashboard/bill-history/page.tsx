'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import { type BillData } from '@/components/printing/PrintableBill';
import { useThermalPrint } from '@/hooks/useThermalPrint';

export default function BillHistoryPage() {
  const [bills, setBills] = useState<BillData[]>([]);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { printBill, portal } = useThermalPrint();

  async function load() {
    try {
      setBills(await apiGet<BillData[]>(`/api/bills?search=${encodeURIComponent(search)}&limit=100`));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to load bills');
    }
  }

  useEffect(() => { void load(); }, []);

  async function reprint(bill: BillData) {
    setBusy(true);
    setMessage('');
    try {
      const updated = await apiPost<BillData>(`/api/bills/${bill._id}/reprint`, {});
      const fullBill = updated.items?.length
        ? updated
        : await apiGet<BillData>(`/api/bills/${bill._id}`);
      printBill(fullBill, true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Reprint failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {portal}

      <div className="space-y-4">
        <h1 className="text-xl font-bold text-brand-ink">Bill History</h1>

        {message && (
          <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-brand-ink">
            {message}
          </p>
        )}

        <div className="flex gap-2">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyUp={e => e.key === 'Enter' && void load()}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-ink outline-none focus:border-brand-gold"
            placeholder="Search invoice, order, customer or phone"
          />
          <button
            onClick={() => void load()}
            className="rounded-lg bg-brand-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </div>

        <div className="space-y-2">
          {bills.map(b => (
            <div key={b._id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <p className="font-semibold text-brand-ink">{b.invoiceNumber}</p>
                <p className="mt-0.5 text-xs text-brand-muted">
                  {b.orderNumber} · {b.paymentStatus} · {new Date(b.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <strong className="text-brand-ink">
                  ₹{(b.grandTotalPaise / 100).toFixed(2)}
                </strong>
                <button
                  disabled={busy}
                  onClick={() => void reprint(b)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50 disabled:opacity-60"
                >
                  <Printer className="h-4 w-4" />
                  Reprint
                </button>
              </div>
            </div>
          ))}
          {bills.length === 0 && (
            <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-brand-muted">
              No bills found.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
