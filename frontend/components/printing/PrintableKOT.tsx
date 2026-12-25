'use client';

export interface KotItem {
  name: string;
  variant: string;
  quantity: number;
  instructions?: string;
}

export interface KotData {
  kotNumber: string;
  orderNumber: string;
  tableNumber?: number;
  orderType: string;
  items: KotItem[];
  createdAt?: string;
  waiterName?: string;
}

interface Props {
  kot: KotData;
  isAdditional?: boolean;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function istDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}
function istTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function tableLabel(kot: KotData): string {
  if (kot.tableNumber != null)
    return `T${String(kot.tableNumber).padStart(2, '0')}`;
  if (kot.orderType === 'PARTY')    return 'Party';
  if (kot.orderType === 'DELIVERY') return 'Delivery';
  return 'Parcel';
}

// ── Fixed-width KOT columns (matches receiptFormatter.ts exactly) ─────────────
// Total width = 48: NAME=42, QTY=6
const KOT_NAME = 42;
const KOT_QTY  =  6;
const KOT_TOTAL = KOT_NAME + KOT_QTY; // 48

function wrapKot(text: string, maxLen: number): string[] {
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

function kotLines(kot: KotData): string {
  const SEP = '-'.repeat(KOT_TOTAL);
  const out: string[] = [];

  // Column header
  out.push('ITEM'.padEnd(KOT_NAME) + 'QTY'.padStart(KOT_QTY));
  out.push(SEP);

  // Item rows
  for (const item of kot.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})` : item.name;
    const nameLines = wrapKot(label, KOT_NAME);
    out.push(nameLines[0].padEnd(KOT_NAME) + String(item.quantity).padStart(KOT_QTY));
    for (let i = 1; i < nameLines.length; i++) {
      out.push(('  ' + nameLines[i]).padEnd(KOT_NAME) + ' '.repeat(KOT_QTY));
    }
    if (item.instructions) out.push('  ** ' + item.instructions);
  }

  out.push(SEP);

  // Total qty
  const totalQty = kot.items.reduce((s, i) => s + i.quantity, 0);
  const tLabel = 'Total Qty';
  const tVal   = String(totalQty);
  out.push(tLabel + ' '.repeat(KOT_TOTAL - tLabel.length - tVal.length) + tVal);

  return out.join('\n');
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PrintableKOT({ kot, isAdditional = false }: Props) {
  return (
    <div className="kot-receipt">

      {/* Header */}
      <p className="rct-name">ARIHANTA HOTEL</p>
      <p className="rct-tagline">PURE VEG FAMILY RESTAURANT</p>
      <p className="rct-kot-sub">KITCHEN ORDER TICKET</p>

      <div className="rct-dash" />

      {/* Meta */}
      <table className="rct-meta">
        <tbody>
          <tr>
            <td className="rct-meta-key">KOT No</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{kot.kotNumber}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Order No</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{kot.orderNumber}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Table</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{tableLabel(kot)}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Date</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{istDate(kot.createdAt)}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Time</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{istTime(kot.createdAt)}</td>
          </tr>
          {kot.waiterName && (
            <tr>
              <td className="rct-meta-key">Waiter</td>
              <td className="rct-meta-sep">:</td>
              <td className="rct-meta-val">{kot.waiterName}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* Order type banner */}
      <p className="rct-kot-banner">
        {isAdditional ? '★ ADDITIONAL ORDER ★' : '★ NEW ORDER ★'}
      </p>

      <div className="rct-dash" />

      {/* Items — monospace fixed-width pre block */}
      <pre className="rct-pre">{kotLines(kot)}</pre>

      <div className="rct-dash" />

      {/* Footer */}
      <p className="rct-kot-footer">*** KITCHEN COPY ***</p>
    </div>
  );
}
