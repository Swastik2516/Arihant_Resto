'use client';

import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import autoTable from 'jspdf-autotable';
import jsPDF from 'jspdf';
import { apiGet, apiPost } from '@/lib/api';

interface BillItem {
  name: string;
  itemCode: string;
  variant: string;
  quantity: number;
  unitPricePaise: number;
  totalPaise: number;
}

interface Bill {
  _id: string;
  invoiceNumber: string;
  orderNumber: string;
  orderType: string;
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  items: BillItem[];
  subtotalPaise: number;
  discountPaise: number;
  parcelChargePaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  balancePaise: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
}

interface Payment {
  _id: string;
  status: string;
  amountPaise: number;
}

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const rupees = (paise: number) => `Rs. ${(paise / 100).toFixed(2)}`;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char] ?? char);
}

async function logoDataUrl(): Promise<string> {
  const response = await fetch('/arihant-logo.png');
  if (!response.ok) throw new Error('Restaurant logo could not be loaded for the PDF.');
  const blob = await response.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not encode restaurant logo.'));
    reader.onerror = () => reject(new Error('Could not encode restaurant logo.'));
    reader.readAsDataURL(blob);
  });
}

export default function BillingPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [method, setMethod] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [amount, setAmount] = useState('');
  const [received, setReceived] = useState('');
  const [reference, setReference] = useState('');
  const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
  const [confirmReference, setConfirmReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function loadBills() {
    try {
      const rows = await apiGet<Bill[]>('/api/bills?limit=100');
      setBills(rows);
      const requestedInvoice = new URLSearchParams(window.location.search).get('invoice');
      const requestedBill = requestedInvoice ? rows.find(bill => bill.invoiceNumber === requestedInvoice) : undefined;
      if (requestedBill) {
        setSelectedBill(requestedBill);
        setAmount((requestedBill.balancePaise / 100).toFixed(2));
        setReceived((requestedBill.balancePaise / 100).toFixed(2));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load bills');
    }
  }

  useEffect(() => {
    void loadBills();
  }, []);

  function selectBill(bill: Bill) {
    setSelectedBill(bill);
    setAmount((bill.balancePaise / 100).toFixed(2));
    setReceived((bill.balancePaise / 100).toFixed(2));
    setReference('');
    setPendingPayment(null);
    setMessage('');
  }

  async function refreshSelectedBill(id: string) {
    const updated = await apiGet<Bill>(`/api/bills/${encodeURIComponent(id)}`);
    setSelectedBill(updated);
    setBills(rows => rows.map(row => row._id === id ? updated : row));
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
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Payment could not be recorded');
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
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not confirm UPI payment');
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf(bill: Bill) {
    setBusy(true);
    setMessage('');
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(await logoDataUrl(), 'PNG', 14, 10, 22, 22);
      pdf.setFontSize(18);
      pdf.setTextColor('#101418');
      pdf.text('ARIHANT RESTO', 42, 18);
      pdf.setFontSize(9);
      pdf.setTextColor('#64748B');
      pdf.text(`Invoice ${bill.invoiceNumber}  |  Order ${bill.orderNumber}`, 42, 24);
      pdf.text(`${new Date(bill.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}  |  ${bill.orderType.replace('_', ' ')}`, 42, 29);
      if (bill.tableNumber) pdf.text(`Table T${String(bill.tableNumber).padStart(2, '0')}`, 14, 38);
      if (bill.customerName) pdf.text(`Customer: ${bill.customerName}`, 14, 43);
      autoTable(pdf, {
        startY: bill.customerName ? 49 : 44,
        head: [['#', 'Item', 'Qty', 'Unit price', 'Total']],
        body: bill.items.map((item, index) => [
          String(index + 1),
          `${item.name}${item.variant && item.variant !== 'FULL' ? ` (${item.variant})` : ''}`,
          String(item.quantity),
          rupees(item.unitPricePaise),
          rupees(item.totalPaise),
        ]),
        theme: 'grid',
        headStyles: { fillColor: [149, 107, 32] },
        styles: { fontSize: 9, cellPadding: 2.5 },
      });
      const finalY = (pdf as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
      if (typeof finalY !== 'number') throw new Error('Invoice table layout could not be calculated.');
      const taxLines: Array<[string, number]> = bill.cgstPaise || bill.sgstPaise || bill.igstPaise
        ? [['CGST', bill.cgstPaise], ['SGST', bill.sgstPaise], ['IGST', bill.igstPaise]]
        : [['Tax', bill.taxPaise]];
      const summaryRows: Array<[string, number]> = [
        ['Subtotal', bill.subtotalPaise],
        ['Discount', -bill.discountPaise],
        ['Parcel charge', bill.parcelChargePaise],
        ...taxLines,
        ['Round off', bill.roundOffPaise],
      ];
      const summary = summaryRows.filter(([, value]) => value !== 0);
      const summaryStart = finalY > 260 ? (pdf.addPage(), 20) : finalY + 8;
      pdf.setFontSize(9);
      summary.forEach(([label, value], index) => {
        const y = summaryStart + index * 5;
        pdf.text(String(label), 135, y);
        pdf.text(rupees(Number(value)), 195, y, { align: 'right' });
      });
      const totalY = summaryStart + summary.length * 5 + 4;
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Grand total', 135, totalY);
      pdf.text(rupees(bill.grandTotalPaise), 195, totalY, { align: 'right' });
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Paid: ${rupees(bill.paidPaise)}  |  Balance: ${rupees(bill.balancePaise)}  |  ${bill.paymentStatus}`, 14, totalY + 9);
      pdf.text('Thank you for dining with us!', 105, totalY + 19, { align: 'center' });
      pdf.save(`${bill.invoiceNumber.replace(/[^\w.-]/g, '_')}.pdf`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'PDF generation failed');
    } finally {
      setBusy(false);
    }
  }

  async function printBill(bill: Bill) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setMessage('Allow pop-ups to print this invoice.');
      return;
    }
    const rows = bill.items.map((item, index) =>
      `<tr><td>${index + 1}</td><td>${escapeHtml(item.name)}${item.variant && item.variant !== 'FULL' ? ` (${escapeHtml(item.variant)})` : ''}</td><td>${item.quantity}</td><td>${rupees(item.unitPricePaise)}</td><td>${rupees(item.totalPaise)}</td></tr>`
    ).join('');
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(bill.invoiceNumber)}</title><style>
      @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#101418;margin:0}
      header{display:flex;align-items:center;gap:14px;border-bottom:1px solid #ddd;padding-bottom:12px}
      header img{width:64px;height:64px;object-fit:contain}h1{font-size:20px;margin:0 0 6px;color:#956B20}
      p{margin:4px 0;color:#475569}.meta{display:flex;justify-content:space-between;margin:16px 0}
      table{border-collapse:collapse;width:100%;margin-top:16px}th,td{border:1px solid #ddd;padding:8px;text-align:left}
      th{background:#f4ebdc}td:nth-child(n+3),th:nth-child(n+3){text-align:right}
      .totals{width:260px;margin:18px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:4px}
      .grand{border-top:1px solid #999;font-size:15px;font-weight:bold;margin-top:5px;padding-top:8px!important}
      footer{text-align:center;margin-top:28px;color:#64748b}
    </style></head><body>
      <header><img src="${window.location.origin}/arihant-logo.png" alt="Arihant Resto logo"><div><h1>ARIHANT RESTO</h1><p>Invoice ${escapeHtml(bill.invoiceNumber)}</p><p>${new Date(bill.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p></div></header>
      <div class="meta"><span>Order ${escapeHtml(bill.orderNumber)} · ${escapeHtml(bill.orderType.replace('_', ' '))}${bill.tableNumber ? ` · Table T${String(bill.tableNumber).padStart(2, '0')}` : ''}</span><span>${bill.customerName ? `Customer: ${escapeHtml(bill.customerName)}` : ''}</span></div>
      <table><thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
      <section class="totals"><div><span>Subtotal</span><span>${rupees(bill.subtotalPaise)}</span></div><div><span>Discount</span><span>${rupees(bill.discountPaise)}</span></div><div><span>Parcel charges</span><span>${rupees(bill.parcelChargePaise)}</span></div>${bill.cgstPaise || bill.sgstPaise || bill.igstPaise ? `<div><span>CGST</span><span>${rupees(bill.cgstPaise)}</span></div><div><span>SGST</span><span>${rupees(bill.sgstPaise)}</span></div><div><span>IGST</span><span>${rupees(bill.igstPaise)}</span></div>` : `<div><span>Tax</span><span>${rupees(bill.taxPaise)}</span></div>`}<div><span>Round off</span><span>${rupees(bill.roundOffPaise)}</span></div><div class="grand"><span>Grand total</span><span>${rupees(bill.grandTotalPaise)}</span></div><div><span>Paid (${escapeHtml(bill.paymentMethod)})</span><span>${rupees(bill.paidPaise)}</span></div><div><span>Balance (${escapeHtml(bill.paymentStatus)})</span><span>${rupees(bill.balancePaise)}</span></div></section>
      <footer>Thank you for dining with us!</footer><script>window.onload=()=>{window.print();window.close()}</script></body></html>`);
    printWindow.document.close();
    try {
      await apiPost(`/api/bills/${bill._id}/reprint`, {});
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Invoice print count could not be updated');
    }
  }

  const payableBills = bills.filter(bill => bill.status === 'FINAL' && bill.balancePaise > 0);
  const activeBills = bills.filter(bill => bill.status === 'FINAL');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-brand-ink">Billing</h2>
        <p className="mt-1 text-sm text-brand-muted">Finalize invoices, record payments, print or download A4 bills.</p>
      </div>
      {message && <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-brand-ink">{message}</p>}

      {selectedBill && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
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
                <select value={method} onChange={event => setMethod(event.target.value as 'CASH' | 'UPI' | 'CARD')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-brand-ink">
                  <option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Payment amount (₹)
                <input required min="0.01" max={(selectedBill.balancePaise / 100).toFixed(2)} step="0.01" type="number" value={amount} onChange={event => setAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
              </label>
              {method === 'CASH' && <label className="text-sm font-medium text-slate-700">Cash received (₹)
                <input required min={amount || '0.01'} step="0.01" type="number" value={received} onChange={event => setReceived(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
              </label>}
              <label className="text-sm font-medium text-slate-700">{method === 'UPI' ? 'Transaction reference (optional until verified)' : 'Reference (optional)'}
                <input value={reference} onChange={event => setReference(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
              </label>
              <button disabled={busy} type="submit" className="min-h-11 rounded-lg bg-brand-gold px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#805A19] disabled:opacity-60">
                {busy ? 'Recording…' : 'Record payment'}
              </button>
            </form>
          )}

          {method === 'CASH' && selectedBill.balancePaise > 0 && Number(received) > Number(amount) && (
            <p className="mt-2 text-sm text-brand-success">Change due: {money(Math.round((Number(received) - Number(amount)) * 100))}</p>
          )}

          {pendingPayment && (
            <form onSubmit={confirmUpiPayment} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="text-sm font-medium text-slate-700">Verified UPI transaction reference
                <input required value={confirmReference} onChange={event => setConfirmReference(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-brand-ink" />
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
              <div><p className="font-semibold text-brand-ink">{bill.invoiceNumber}</p><p className="mt-1 text-xs text-brand-muted">{bill.orderNumber} · {bill.paymentStatus} · Due {money(bill.balancePaise)}</p></div>
              <button type="button" onClick={() => selectBill(bill)} className="min-h-10 rounded-lg bg-brand-gold px-4 py-2 text-sm font-semibold text-white hover:bg-[#805A19]">Take payment</button>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h3 className="font-semibold text-brand-ink">Final invoices</h3>
        {activeBills.length ? activeBills.map(bill => (
          <div key={bill._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div><p className="font-semibold text-brand-ink">{bill.invoiceNumber}</p><p className="mt-1 text-xs text-brand-muted">{bill.orderNumber} · {bill.paymentStatus} · {new Date(bill.createdAt).toLocaleDateString('en-IN')}</p></div>
            <div className="flex flex-wrap items-center gap-2"><strong className="mr-2 text-brand-ink">{money(bill.grandTotalPaise)}</strong>
              {bill.balancePaise > 0 && <button type="button" onClick={() => selectBill(bill)} className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50">Payment</button>}
              <button type="button" disabled={busy} onClick={() => void printBill(bill)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-brand-ink hover:bg-slate-50 disabled:opacity-60"><Printer className="h-4 w-4" />Print</button>
              <button type="button" disabled={busy} onClick={() => void downloadPdf(bill)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-ink px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-60"><Download className="h-4 w-4" />PDF</button>
            </div>
          </div>
        )) : (
          <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-brand-muted">No finalized invoices yet. Generate a bill from an active order.</p>
        )}
      </section>
    </div>
  );
}
