'use client';

import { useEffect, useState, useCallback } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { Plus, TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react';

interface Cat     { _id: string; name: string }
interface Expense { _id: string; title: string; amountPaise: number; date: string; isCancelled: boolean; categoryId?: { name: string } }
interface DayData   { label: string; earnings: number; expenses: number; net: number }
interface MonthData { label: string; posEarnings: number; onlineEarnings: number; earnings: number; expenses: number; profit: number }

const money = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const inp   = 'h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20';
const MONTH_LABELS: { [k: string]: string } = { posEarnings: 'POS Billing', onlineEarnings: 'Online Billing', expenses: 'Expenses', profit: 'Profit' };
const monthLabel = (k: string) => MONTH_LABELS[k] ?? k;

const DAYS_OPTIONS   = [7, 14, 30] as const;
const MONTH_OPTIONS  = [3, 6, 12] as const;

export default function ExpensesPage() {
  const [cats,    setCats]    = useState<Cat[]>([]);
  const [items,   setItems]   = useState<Expense[]>([]);
  const [chart,   setChart]   = useState<DayData[]>([]);
  const [monthly, setMonthly] = useState<MonthData[]>([]);
  const [view,    setView]    = useState<'daily' | 'monthly'>('daily');
  const [days,    setDays]    = useState<7 | 14 | 30>(30);
  const [months,  setMonths]  = useState<3 | 6 | 12>(6);
  const [loading,      setLoading]      = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [adding,  setAdding]  = useState(false);
  const [err,     setErr]     = useState('');
  const [form, setForm] = useState({
    title: '', categoryId: '', amountRupees: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: 'CASH',
  });

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const [c, e] = await Promise.all([
        apiGet<Cat[]>('/api/expenses/categories'),
        apiGet<Expense[]>('/api/expenses?limit=100'),
      ]);
      setCats(c);
      setItems(Array.isArray(e) ? e : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  const loadChart = useCallback(async () => {
    setChartLoading(true);
    try {
      const data = await apiGet<DayData[]>(`/api/expenses/daily-comparison?days=${days}`);
      setChart(data);
    } catch { /* ignore */ }
    finally { setChartLoading(false); }
  }, [days]);

  const loadMonthly = useCallback(async () => {
    setChartLoading(true);
    try {
      const data = await apiGet<MonthData[]>(`/api/expenses/monthly-profit?months=${months}`);
      setMonthly(data);
    } catch { /* ignore */ }
    finally { setChartLoading(false); }
  }, [months]);

  useEffect(() => { loadExpenses(); }, [loadExpenses]);
  useEffect(() => { if (view === 'daily') loadChart(); }, [view, loadChart]);
  useEffect(() => { if (view === 'monthly') loadMonthly(); }, [view, loadMonthly]);

  async function handleAdd() {
    setErr('');
    if (!form.title.trim())      { setErr('Title is required'); return; }
    if (!form.categoryId)        { setErr('Category is required'); return; }
    if (!form.amountRupees || isNaN(Number(form.amountRupees)) || Number(form.amountRupees) <= 0) {
      setErr('Enter a valid amount'); return;
    }
    setAdding(true);
    try {
      await apiPost('/api/expenses', {
        title: form.title.trim(),
        categoryId: form.categoryId,
        amountPaise: Math.round(Number(form.amountRupees) * 100),
        date: form.date,
        paymentMethod: form.paymentMethod,
      });
      setForm(f => ({ ...f, title: '', amountRupees: '' }));
      await Promise.all([loadExpenses(), view === 'daily' ? loadChart() : loadMonthly()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add expense');
    } finally {
      setAdding(false);
    }
  }

  // Summary stats
  const summaryData  = view === 'daily' ? chart : monthly;
  const totalEarnings = summaryData.reduce((s, d) => s + d.earnings, 0);
  const totalExpenses = summaryData.reduce((s, d) => s + d.expenses, 0);
  const netBalance    = totalEarnings - totalExpenses;

  const tickInterval = days === 7 ? 0 : days === 14 ? 1 : 4;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-[#53351E]">Expenses</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <span className="text-xs text-slate-500">Earnings ({view === 'daily' ? `${days}d` : `${months}mo`})</span>
          </div>
          <p className="text-lg font-bold text-green-600">{money(totalEarnings)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="h-4 w-4 text-red-500" />
            <span className="text-xs text-slate-500">Expenses ({view === 'daily' ? `${days}d` : `${months}mo`})</span>
          </div>
          <p className="text-lg font-bold text-red-500">{money(totalExpenses)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <Minus className="h-4 w-4 text-[#C49A45]" />
            <span className="text-xs text-slate-500">{view === 'monthly' ? 'Profit' : 'Net'} ({view === 'daily' ? `${days}d` : `${months}mo`})</span>
          </div>
          <p className={`text-lg font-bold ${netBalance >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {money(netBalance)}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          {/* View toggle */}
          <div className="flex gap-1 rounded-full border border-slate-200 p-0.5">
            {(['daily', 'monthly'] as const).map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${view === v ? 'bg-[#53351E] text-white' : 'text-[#53351E] hover:bg-slate-100'}`}>
                {v === 'daily' ? 'Daily' : 'Monthly'}
              </button>
            ))}
          </div>

          {/* Period selector */}
          <div className="flex gap-1">
            {view === 'daily'
              ? DAYS_OPTIONS.map(d => (
                  <button key={d} onClick={() => setDays(d)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors border ${days === d ? 'bg-[#53351E] text-white border-[#53351E]' : 'bg-white text-[#53351E] border-slate-200 hover:border-[#C49A45]'}`}>
                    {d}d
                  </button>
                ))
              : MONTH_OPTIONS.map(m => (
                  <button key={m} onClick={() => setMonths(m)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors border ${months === m ? 'bg-[#53351E] text-white border-[#53351E]' : 'bg-white text-[#53351E] border-slate-200 hover:border-[#C49A45]'}`}>
                    {m}mo
                  </button>
                ))
            }
          </div>
        </div>

        <p className="text-xs font-semibold text-[#101418] mb-3">
          {view === 'daily' ? 'Daily Earnings vs Expenses' : 'Monthly Profit (POS + Online Billing vs Expenses)'}
        </p>

        {chartLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" />
          </div>
        ) : view === 'daily' ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} barCategoryGap="30%">
                <defs>
                  <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#22c55e" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0.7} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#ef4444" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval={tickInterval} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false}
                  tickFormatter={v => `₹${v >= 100000 ? `${(v/100/1000).toFixed(1)}k` : (v/100).toFixed(0)}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12 }}
                  formatter={(value, name) => [money(Number(value ?? 0)), name === 'earnings' ? 'Earnings' : 'Expenses']}
                  labelStyle={{ fontWeight: 600, color: '#101418', marginBottom: 4 }}
                />
                <Legend formatter={v => v === 'earnings' ? 'Earnings' : 'Expenses'} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="earnings" fill="url(#earnGrad)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expenses" fill="url(#expGrad)"  radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} barCategoryGap="25%">
                <defs>
                  <linearGradient id="posGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#22c55e" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0.7} />
                  </linearGradient>
                  <linearGradient id="onlineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#C49A45" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#a07830" stopOpacity={0.7} />
                  </linearGradient>
                  <linearGradient id="expGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#ef4444" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.7} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#6366f1" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false}
                  tickFormatter={v => `₹${v >= 100000 ? `${(v/100/1000).toFixed(0)}k` : (v/100).toFixed(0)}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12 }}
                  formatter={(value, name) => [money(Number(value ?? 0)), monthLabel(String(name))]}
                  labelStyle={{ fontWeight: 600, color: '#101418', marginBottom: 4 }}
                />
                <Legend
                  formatter={v => monthLabel(v)}
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
                <Bar dataKey="posEarnings"    fill="url(#posGrad)"    radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="onlineEarnings" fill="url(#onlineGrad)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="expenses"       fill="url(#expGrad2)"   radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="profit"         fill="url(#profitGrad)" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {!chartLoading && view === 'monthly' && monthly.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-1.5 font-semibold">Month</th>
                  <th className="text-right py-1.5 font-semibold text-green-600">POS</th>
                  <th className="text-right py-1.5 font-semibold text-[#C49A45]">Online</th>
                  <th className="text-right py-1.5 font-semibold text-slate-700">Total Earnings</th>
                  <th className="text-right py-1.5 font-semibold text-red-500">Expenses</th>
                  <th className="text-right py-1.5 font-semibold text-indigo-600">Profit</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map(row => (
                  <tr key={row.label} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-1.5 font-medium">{row.label}</td>
                    <td className="text-right py-1.5 text-green-600">{money(row.posEarnings)}</td>
                    <td className="text-right py-1.5 text-[#C49A45]">{money(row.onlineEarnings)}</td>
                    <td className="text-right py-1.5 font-semibold">{money(row.earnings)}</td>
                    <td className="text-right py-1.5 text-red-500">{money(row.expenses)}</td>
                    <td className={`text-right py-1.5 font-bold ${row.profit >= 0 ? 'text-indigo-600' : 'text-red-600'}`}>{money(row.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add expense + list */}
      <div className="grid md:grid-cols-[1fr_320px] gap-5">

        {/* Expense list */}
        <div className="space-y-2">
          <h2 className="font-semibold text-[#101418] text-sm">Recent Expenses</h2>
          {loading && <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-[#C49A45]" /></div>}
          {!loading && items.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-8">No expenses recorded yet</p>
          )}
          {items.map(e => (
            <div key={e._id}
              className={`flex items-center justify-between rounded-xl border bg-white px-4 py-3 shadow-sm ${e.isCancelled ? 'opacity-40' : ''}`}>
              <div>
                <p className="text-sm font-medium text-[#101418]">{e.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {e.categoryId?.name ?? '—'} · {new Date(e.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  {e.isCancelled && <span className="ml-2 text-red-400">Cancelled</span>}
                </p>
              </div>
              <span className="text-sm font-bold text-red-500">{money(e.amountPaise)}</span>
            </div>
          ))}
        </div>

        {/* Add form */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 h-fit">
          <h2 className="font-semibold text-[#101418]">Add Expense</h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Vegetables, Gas bill" className={inp} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category *</label>
            <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
              className={inp + ' bg-white'}>
              <option value="">Select category</option>
              {cats.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (₹) *</label>
            <input type="number" min="0" step="0.01" value={form.amountRupees}
              onChange={e => setForm(f => ({ ...f, amountRupees: e.target.value }))}
              placeholder="0.00" className={inp} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date *</label>
            <input type="date" value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className={inp} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Payment Method</label>
            <select value={form.paymentMethod} onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))}
              className={inp + ' bg-white'}>
              <option>CASH</option>
              <option>UPI</option>
              <option>CARD</option>
              <option>OTHER</option>
            </select>
          </div>

          {err && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">{err}</p>}

          <button onClick={handleAdd} disabled={adding}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#53351E] text-sm font-semibold text-white hover:bg-[#3d2614] disabled:opacity-70 transition-colors">
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Expense
          </button>
        </div>
      </div>
    </div>
  );
}
