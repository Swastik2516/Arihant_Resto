'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import { type BillData } from '@/components/printing/PrintableBill';
import { useThermalPrint } from '@/hooks/useThermalPrint';

interface Payment {
  _id: string;
  status: string;
  amountPaise: number;
}

const money = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BillingPage() {
  const [bills, setBills] = useState<BillData[]>([]);
  const [selectedBill, setSelectedBill] = useState<BillData | null>(null);
  const [method, setMethod] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [amount, setAmount] = useState('');
  const [received, setReceived] = useState('');
  const [reference, setReference] = useState('');
  const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
  const [confirmReference, setConfirmReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingBill, setPendingBill] = useState<BillData | null>(null);
  const { printBill, portal } = useThermalPrint();

  async function loadBills() {
    try {
      const rows = await apiGet<BillData[]>('/api/bills?limit=100');
      setBills(rows);
      const requestedInvoice = new URLSearchParams(window.location.search).get('invoice');
      const match = requestedInvoice ? rows.find(b => b.invoiceNumber === requestedInvoice) : undefined;
      if (match) {
        setSelectedBill(match);
        setAmount((match.balancePaise / 100).toFixed(2));
        setReceived((match.balancePaise / 100).toFixed(2));
        setTimeout(() => document.getElementById('payment-section')?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to load bills');
    }
  }

  useEffect(() => { void loadBills(); }, []);

  function selectBill(bill: BillData) {
    setSelectedBill(bill);
    setAmount((bill.balancePaise / 100).toFixed(2));
    setReceived((bill.balancePaise / 100).toFixed(2));
    setReference('');
    setPendingPayment(null);
    setMessage('');
  }

  async function refreshSelectedBill(id: string) {
    const updated = await apiGet<BillData>(`/api/bills/${encodeURIComponent(id)}`);
    setSelectedBill(updated);
    setBills(rows => rows.map(r => r._id === id ? updated : r));
    setAmount((updated.balancePaise / 100).toFixed(2));
    setReceived((updated.balancePaise / 100).toFixed(2));
  }

  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBill) return;
    setBusy(true);
    setMessage('');
    try {
      const amountPaise = Math.round(Number(amount) * 100);
      const recorded = await apiPost<Payment>(`/api/bills/${selectedBill._id}/payments`, {
        method,
        amountPaise,
        receivedPaise: method === 'CASH' ? Math.round(Number(received) * 100) : undefined,
        transactionRef: reference.trim() || undefined,
        idempotencyKey: crypto.randomUUID(),
      });
      if (recorded.status === 'PENDING') {
        setPendingPayment(recorded);
        setMessage('UPI payment recorded as pending. Confirm only after verifying receipt.');
      } else {
        await refreshSelectedBill(selectedBill._id);
        await loadBills();
        setMessage('Payment recorded.');
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Payment could not be recorded');
    } finally {
      setBusy(false);
    }
  }

  async function confirmUpiPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingPayment || !selectedBill) return;
    setBusy(true);
    setMessage('');
    try {
      await apiPost(`/api/payments/${pendingPayment._id}/confirm`, { transactionRef: confirmReference.trim() });
      setPendingPayment(null);
      setConfirmReference('');
      await refreshSelectedBill(selectedBill._id);
      await loadBills();
      setMessage('UPI receipt confirmed and payment applied.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not confirm UPI payment');
    } finally {
      setBusy(false);
    }
  }

  async function reprintBill(bill: BillData) {
    setBusy(true);
    setMessage('');
    try {
      const updated = await apiPost<BillData>(`/api/bills/${bill._id}/reprint`, {});
      setPendingBill(updated);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Reprint failed');
    } finally {
      setBusy(false);
    }
  }

  function confirmPaymentAndPrint(method: string) {
    if (!pendingBill) return;
    void printBill(pendingBill, true, method);
    setPendingBill(null);
  }

  const payableBills = bills.filter(b => b.status === 'FINAL' && b.balancePaise > 0);
  const activeBills  = bills.filter(b => b.status === 'FINAL');

  return (
    <>
      {portal}

      {/* Payment mode modal — shown before reprinting */}
      {pendingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-brand-ink">Payment Mode on Receipt</h3>
            <p className="mt-1 text-sm text-brand-muted">
              {pendingBill.invoiceNumber} · Grand Total:{' '}
              <strong>₹{(pendingBill.grandTotalPaise / 100).toFixed(2)}</strong>
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {(['CASH', 'UPI', 'CARD'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => confirmPaymentAndPrint(m)}
                  className="min-h-14 rounded-xl border-2 border-brand-gold bg-brand-cream text-sm font-bold text-brand-ink hover:bg-brand-gold hover:text-white transition"
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { void printBill(pendingBill, true); setPendingBill(null); }}
              className="mt-4 w-full rounded-xl border border-slate-200 py-2.5 text-sm text-brand-muted hover:bg-slate-50"
            >
              Skip — print as stored
            </button>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-brand-ink">Billing</h2>
          <p className="mt-1 text-sm text-brand-muted">Finalize invoices, record payments and reprint receipts.</p>
        </div>

        {message && (
          <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-brand-ink">
            {message}
          </p>
        )}

        {selectedBill && (
          <section id="payment-section" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-brand-ink">{selectedBill.invoiceNumber}</h3>
                <p className="mt-1 text-sm text-brand-muted">{selectedBill.orderNumber} · Due {money(selectedBill.balancePaise)}</p>
              </div>
              <button type="button" onClick={() => setSelectedBill(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50">Close</button>
            </div>

            {!pendingPayment && selectedBill.balancePaise > 0 && (
              <form onSubmit={recordPayment} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                <label className="text-sm font-medium text-slate-700">Method
                  <select value={method} onChange={e => setMethod(e.target.value as 'CASH' | 'UPI' | 'CARD')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-brand-ink">
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">Card</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">Payment amount (₹)
                  <input required min="0.01" max={(selectedBill.balancePaise / 100).toFixed(2)} step="0.01" type="number" value={amount} onChange={e => setAmount(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
                </label>
                {method === 'CASH' && (
                  <label className="text-sm font-medium text-slate-700">Cash received (₹)
                    <input required min={amount || '0.01'} step="0.01" type="number" value={received} onChange={e => setReceived(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
                  </label>
                )}
                <label className="text-sm font-medium text-slate-700">
                  {method === 'UPI' ? 'Transaction reference (optional until verified)' : 'Reference (optional)'}
                  <input value={reference} onChange={e => setReference(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
                </label>
                <button disabled={busy} type="submit" className="min-h-11 rounded-lg bg-brand-gold px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#805A19] disabled:opacity-60">
                  {busy ? 'Recording…' : 'Record payment'}
                </button>
              </form>
            )}

            {method === 'CASH' && selectedBill.balancePaise > 0 && Number(received) > Number(amount) && (
              <p className="mt-2 text-sm text-brand-success">
                Change due: {money(Math.round((Number(received) - Number(amount)) * 100))}
              </p>
            )}

            {pendingPayment && (
              <form onSubmit={confirmUpiPayment} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <label className="text-sm font-medium text-slate-700">Verified UPI transaction reference
                  <input required value={confirmReference} onChange={e => setConfirmReference(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
                </label>
                <button disabled={busy} type="submit" className="min-h-11 rounded-lg bg-brand-success px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Confirm receipt</button>
              </form>
            )}
          </section>
        )}

        {payableBills.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-semibold text-brand-ink">Outstanding bills</h3>
            {payableBills.map(bill => (
              <div key={bill._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <p className="font-semibold text-brand-ink">{bill.invoiceNumber}</p>
                  <p className="mt-1 text-xs text-brand-muted">{bill.orderNumber} · {bill.paymentStatus} · Due {money(bill.balancePaise)}</p>
                </div>
                <button type="button" onClick={() => selectBill(bill)} className="min-h-10 rounded-lg bg-brand-gold px-4 py-2 text-sm font-semibold text-white hover:bg-[#805A19]">Take payment</button>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-3">
          <h3 className="font-semibold text-brand-ink">Final invoices</h3>
          {activeBills.length ? activeBills.map(bill => (
            <div key={bill._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <p className="font-semibold text-brand-ink">{bill.invoiceNumber}</p>
                <p className="mt-1 text-xs text-brand-muted">{bill.orderNumber} · {bill.paymentStatus} · {new Date(bill.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="mr-2 text-brand-ink">{money(bill.grandTotalPaise)}</strong>
                {bill.balancePaise > 0 && (
                  <button type="button" onClick={() => selectBill(bill)} className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50">Payment</button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void reprintBill(bill)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50 disabled:opacity-60"
                >
                  <Printer className="h-4 w-4" />Reprint
                </button>
              </div>
            </div>
          )) : (
            <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-brand-muted">
              No finalized invoices yet. Generate a bill from an active order.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
