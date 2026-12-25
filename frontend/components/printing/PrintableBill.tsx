'use client';

export interface BillItem {
  name: string;
  itemCode: string;
  variant: string;
  quantity: number;
  unitPricePaise: number;
  totalPaise: number;
}

export interface BillData {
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
  gstRatePercent: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  balancePaise: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  gstinSnapshot?: string;
  createdAt: string;
}

interface Props {
  bill: BillData;
  isDuplicate?: boolean;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const rs = (paise: number) => `Rs.${(paise / 100).toFixed(2)}`;

function istDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
  });
}
function istTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function orderTypeLabel(t: string) {
  switch (t) {
    case 'DINE_IN':  return 'Dine-in';
    case 'PARCEL':   return 'Parcel / Takeaway';
    case 'PARTY':    return 'Party Order';
    case 'DELIVERY': return 'Home Delivery';
    default:         return t;
  }
}

function paymentLabel(m: string) {
  switch (m.toUpperCase()) {
    case 'CASH':  return 'Cash';
    case 'UPI':   return 'UPI';
    case 'CARD':  return 'Card';
    case 'MIXED': return 'Mixed';
    default:      return m;
  }
}

// ── Fixed-width column layout (matches receiptFormatter.ts exactly) ───────────
// Total width = 42 chars: NAME=27, QTY=4, AMT=11
// AMT=11 fits Rs.99999.00 (10 chars) with 1 space padding.
const W_NAME = 27;
const W_QTY  =  4;
const W_AMT  = 11;
const W_TOTAL = W_NAME + W_QTY + W_AMT; // 42

function colPad(s: string, width: number, right = false): string {
  const str = String(s);
  if (str.length >= width) return str.slice(0, width);
  const sp = ' '.repeat(width - str.length);
  return right ? sp + str : str + sp;
}

function wrapName(text: string, maxLen: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const word = w.length > maxLen ? w.slice(0, maxLen) : w;
    if (!cur) { cur = word; }
    else if (cur.length + 1 + word.length <= maxLen) { cur += ' ' + word; }
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

function twoColRow(label: string, val: string): string {
  const maxL = W_TOTAL - val.length - 1;
  const l = label.length > maxL ? label.slice(0, maxL) : label;
  return l + ' '.repeat(W_TOTAL - l.length - val.length) + val;
}

function billLines(bill: BillData): string {
  const SEP  = '-'.repeat(W_TOTAL);
  const SEP2 = '='.repeat(W_TOTAL);
  const out: string[] = [];

  // Header row
  out.push(SEP);
  out.push(
    colPad('ITEM', W_NAME) +
    colPad('QTY',  W_QTY, true) +
    colPad('AMOUNT', W_AMT, true)
  );
  out.push(SEP);

  // Item rows
  for (const item of bill.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})` : item.name;
    const nameLines = wrapName(label, W_NAME);
    const amt = rs(item.totalPaise);
    out.push(
      colPad(nameLines[0], W_NAME) +
      colPad(String(item.quantity), W_QTY, true) +
      colPad(amt, W_AMT, true)
    );
    for (let i = 1; i < nameLines.length; i++) {
      out.push(colPad('  ' + nameLines[i], W_NAME) + ' '.repeat(W_QTY + W_AMT));
    }
  }

  out.push(SEP);

  // Summary rows
  const halfGst = bill.gstRatePercent / 2;
  out.push(twoColRow('Subtotal', rs(bill.subtotalPaise)));
  if (bill.discountPaise > 0)
    out.push(twoColRow('Discount', '- ' + rs(bill.discountPaise)));
  if (bill.parcelChargePaise > 0)
    out.push(twoColRow('Parcel Charge', rs(bill.parcelChargePaise)));
  if (bill.cgstPaise > 0) {
    out.push(twoColRow(`CGST @${halfGst}%`, rs(bill.cgstPaise)));
    out.push(twoColRow(`SGST @${halfGst}%`, rs(bill.sgstPaise)));
  }
  if (bill.igstPaise > 0)
    out.push(twoColRow(`IGST @${bill.gstRatePercent}%`, rs(bill.igstPaise)));
  if (bill.roundOffPaise !== 0)
    out.push(twoColRow('Round Off', rs(bill.roundOffPaise)));

  // Grand total — visually prominent with === separators
  out.push(SEP2);
  out.push(twoColRow('GRAND TOTAL', rs(bill.grandTotalPaise)));
  out.push(SEP2);

  // Payment section
  const showMethod = bill.paymentMethod && bill.paymentMethod.toUpperCase() !== 'PENDING';
  if (showMethod)
    out.push(twoColRow('Payment Mode', paymentLabel(bill.paymentMethod)));
  if (bill.paidPaise > 0)
    out.push(twoColRow('Paid Amount', rs(bill.paidPaise)));
  if (bill.balancePaise > 0)
    out.push(twoColRow('Balance Due', rs(bill.balancePaise)));
  out.push(twoColRow(
    'Status',
    bill.paymentStatus === 'PAID' ? 'PAID' :
    bill.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'UNPAID'
  ));

  return out.join('\n');
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PrintableBill({ bill, isDuplicate = false }: Props) {
  return (
    <div className="bill-receipt">

      {/* Header */}
      <p className="rct-name">ARIHANTA HOTEL</p>
      <p className="rct-tagline">PURE VEG FAMILY RESTAURANT</p>
      <p className="rct-addr">Railway Station Road, Opp. BPCL Pump</p>
      <p className="rct-addr">Raibag, Karnataka – 591317</p>
      <p className="rct-addr">Ph: 9986593284</p>
      {bill.gstinSnapshot && <p className="rct-addr">GSTIN: {bill.gstinSnapshot}</p>}

      <div className="rct-dash" />

      <p className="rct-title">TAX INVOICE</p>
      {isDuplicate && <p className="rct-dup">** DUPLICATE COPY **</p>}

      <div className="rct-dash" />

      {/* Meta */}
      <table className="rct-meta">
        <tbody>
          <tr><td className="rct-meta-key">Bill No</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{bill.invoiceNumber}</td></tr>
          <tr><td className="rct-meta-key">Order No</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{bill.orderNumber}</td></tr>
          <tr><td className="rct-meta-key">Date</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{istDate(bill.createdAt)}</td></tr>
          <tr><td className="rct-meta-key">Time</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{istTime(bill.createdAt)}</td></tr>
          {bill.tableNumber != null ? (
            <tr><td className="rct-meta-key">Table</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">T{String(bill.tableNumber).padStart(2, '0')}</td></tr>
          ) : (
            <tr><td className="rct-meta-key">Order Type</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{orderTypeLabel(bill.orderType)}</td></tr>
          )}
          {bill.customerName && <tr><td className="rct-meta-key">Customer</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{bill.customerName}</td></tr>}
          {bill.customerPhone && <tr><td className="rct-meta-key">Phone</td><td className="rct-meta-sep">:</td><td className="rct-meta-val">{bill.customerPhone}</td></tr>}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* Items + Summary + Grand Total + Payment — monospace fixed-width pre block */}
      <pre className="rct-pre">{billLines(bill)}</pre>

      <div className="rct-dash" />

      {/* Footer */}
      <p className="rct-footer rct-footer-main">THANK YOU FOR VISITING!</p>
      <p className="rct-footer">Visit Again | Ph: 9986593284</p>
    </div>
  );
}
