'use client';

import { useEffect, useState, useCallback } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import { UserRound, Plus, Search, Loader2, X, ShoppingBag } from 'lucide-react';

interface Customer {
  _id: string; name: string; phone: string; email?: string;
  totalOrders: number; totalSpentPaise: number; lastVisit?: string; createdAt: string;
}

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      setCustomers(await apiGet<Customer[]>(`/api/customers?${params}`));
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd() {
    setAddErr('');
    if (!form.name.trim()) { setAddErr('Name is required'); return; }
    if (!form.phone.trim()) { setAddErr('Phone is required'); return; }
    setAdding(true);
    try {
      await apiPost('/api/customers', form);
      setForm({ name: '', phone: '', email: '' });
      setShowAdd(false);
      await load();
    } catch (err) {
      setAddErr(err instanceof Error ? err.message : 'Failed to add customer');
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#53351E]">Customers</h1>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors">
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && load()}
          placeholder="Search by name or phone…"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20" />
      </div>

      {loading && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" /></div>}

      {!loading && customers.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-400">
          No customers found
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {customers.map(c => (
          <div key={c._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C49A45]/10">
                <UserRound className="h-5 w-5 text-[#C49A45]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#101418] truncate">{c.name}</p>
                <p className="text-xs text-slate-500">{c.phone}</p>
                {c.email && <p className="text-xs text-slate-400 truncate">{c.email}</p>}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>{c.totalOrders} orders</span>
              </div>
              <span className="text-sm font-bold text-[#C49A45]">{money(c.totalSpentPaise)}</span>
            </div>
            {c.lastVisit && (
              <p className="mt-1 text-[10px] text-slate-400">
                Last visit: {new Date(c.lastVisit).toLocaleDateString('en-IN')}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Add customer drawer */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button className="flex-1 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b">
              <h2 className="font-bold text-[#101418]">Add Customer</h2>
              <button onClick={() => setShowAdd(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 px-4 py-4 space-y-3">
              {[
                { k: 'name', label: 'Full Name *', type: 'text' },
                { k: 'phone', label: 'Phone *', type: 'tel' },
                { k: 'email', label: 'Email (optional)', type: 'email' },
              ].map(({ k, label, type }) => (
                <div key={k}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                  <input type={type} value={form[k as keyof typeof form]}
                    onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                    disabled={adding}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] disabled:opacity-60" />
                </div>
              ))}
              {addErr && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">{addErr}</p>}
              <button onClick={handleAdd} disabled={adding}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors mt-2">
                {adding ? <><Loader2 className="h-4 w-4 animate-spin" />Adding…</> : <><Plus className="h-4 w-4" />Add Customer</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
