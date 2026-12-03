'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Armchair, ArrowRight, ShoppingBag } from 'lucide-react';
import { apiGet, apiPut } from '@/lib/api';

interface ActiveOrder {
  _id: string;
  orderNumber: string;
  grandTotalPaise: number;
  status: string;
  items: { quantity: number }[];
}

interface Table {
  _id: string;
  tableNumber: number;
  tableName: string;
  capacity?: number;
  section?: string;
  status: string;
  isActive: boolean;
  activeOrderId?: ActiveOrder | string;
}

const tableCode = (number: number) => `T${String(number).padStart(2, '0')}`;
const currency = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

export default function TablesPage() {
  const router = useRouter();
  const [tables, setTables] = useState<Table[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setTables(await apiGet<Table[]>('/api/tables'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load tables');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function releaseTable(table: Table) {
    try {
      await apiPut(`/api/tables/${table._id}`, { status: 'AVAILABLE' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to release table');
    }
  }

  function openTable(table: Table) {
    if (table.status === 'AVAILABLE') {
      router.push(`/dashboard/new-order?tableId=${encodeURIComponent(table._id)}`);
      return;
    }
    if (table.status === 'OCCUPIED' && typeof table.activeOrderId === 'object') {
      router.push(`/dashboard/new-order?orderId=${encodeURIComponent(table.activeOrderId._id)}`);
    }
  }

  const physicalTables = tables.filter(table => table.tableNumber >= 1 && table.tableNumber <= 8);
  const activeTables = physicalTables.filter(table => table.isActive);

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-brand-error">{error}</p>}

      {loading ? (
        <p className="py-8 text-center text-sm text-brand-muted">Loading tables…</p>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-[#0F1111] p-5 text-white shadow-xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Table Management</h2>
            <span className="text-sm font-medium text-green-500">{activeTables.filter(table => table.status === 'AVAILABLE').length} available · {physicalTables.length}/8 tables</span>
          </div>
          {physicalTables.length ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              {physicalTables.map(table => {
                const occupied = table.status === 'OCCUPIED';
                const available = table.status === 'AVAILABLE' && table.isActive;
                const reserved = table.status === 'RESERVED';
                const currentOrder = typeof table.activeOrderId === 'object' ? table.activeOrderId : undefined;
                const colors = !table.isActive || table.status === 'INACTIVE'
                  ? 'border-slate-700 bg-[#151819] text-slate-400'
                  : available
                  ? 'border-green-900/70 bg-[#0C1510] text-green-500'
                  : occupied
                    ? 'border-red-900/70 bg-[#190D0D] text-red-400'
                    : reserved
                      ? 'border-orange-900/70 bg-[#191309] text-orange-400'
                      : 'border-white/10 bg-[#151819] text-slate-400';
                return (
                  <article key={table._id} className={`flex min-h-44 flex-col items-center justify-between rounded-2xl border px-3 py-4 text-center transition hover:brightness-125 ${colors}`}>
                    <div className="flex flex-col items-center">
                      <Armchair className="mb-2 h-6 w-6" aria-hidden="true" />
                      <span className="text-[11px] font-semibold tracking-widest text-slate-400">{tableCode(table.tableNumber)}</span>
                      <span className="text-base font-semibold text-white">{table.tableName}</span>
                      <span className="mt-1 text-sm capitalize">{table.isActive ? table.status.toLocaleLowerCase() : 'inactive'}</span>
                    </div>
                    <div className="mt-3">
                      <span className="block text-lg font-bold text-white">{occupied && currentOrder ? currency(currentOrder.grandTotalPaise) : currency(0)}</span>
                      {occupied && currentOrder && <>
                        <span className="block text-[11px] text-slate-400">{currentOrder.orderNumber}</span>
                        <span className="block text-xs text-slate-300">{currentOrder.items.reduce((sum, item) => sum + item.quantity, 0)} ordered items</span>
                      </>}
                    </div>
                    <button
                      type="button"
                      onClick={() => openTable(table)}
                      disabled={!available && !occupied}
                      className="mt-3 min-h-9 w-full rounded-lg border border-current/30 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {occupied ? 'Open Order' : available ? 'Start Order' : 'Unavailable'}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-white/10 bg-black/20 p-8 text-center text-sm text-slate-400">
              No configured tables found. Run <code className="text-brand-gold-light">npm run seed:tables</code> to configure T01–T08.
            </p>
          )}
          <button
            type="button"
            onClick={() => router.push('/dashboard/new-order?type=PARCEL')}
            className="mt-4 flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left text-white transition hover:bg-white/5"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="flex-1 font-semibold">Parcel / Takeaway</span>
            <ArrowRight className="h-5 w-5 text-slate-300" />
          </button>
        </section>
      )}

      {activeTables.some(table => table.status === 'CLEANING') && (
        <section className="rounded-xl border border-orange-200 bg-white p-4">
          <h3 className="font-semibold text-brand-ink">Cleaning</h3>
          <p className="mt-1 text-sm text-brand-muted">Mark a cleaned table available when it is ready for guests.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {activeTables.filter(table => table.status === 'CLEANING').map(table => (
              <button key={table._id} onClick={() => releaseTable(table)} className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-medium text-orange-800 hover:bg-orange-100">
                Mark {tableCode(table.tableNumber)} available
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
