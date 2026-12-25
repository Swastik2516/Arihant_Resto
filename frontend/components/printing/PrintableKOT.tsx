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
  if (kot.tableNumber != null) return String(kot.tableNumber);
  if (kot.orderType === 'PARTY')    return 'PARTY';
  if (kot.orderType === 'DELIVERY') return 'DELIVERY';
  return 'PARCEL';
}

// ── Fixed-width KOT columns: QTY(6) left, ITEMS(36) right — total=42 ─────────
const KOT_QTY_W  =  6;
const KOT_NAME_W = 36;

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
  const SEP = '-'.repeat(KOT_QTY_W + KOT_NAME_W);
  const out: string[] = [];

  out.push('QTY'.padEnd(KOT_QTY_W) + 'ITEMS');
  out.push(SEP);

  for (const item of kot.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})` : item.name;
    const nameLines = wrapKot(label, KOT_NAME_W);
    out.push(String(item.quantity).padEnd(KOT_QTY_W) + nameLines[0]);
    for (let i = 1; i < nameLines.length; i++) {
      out.push(' '.repeat(KOT_QTY_W) + nameLines[i]);
    }
    if (item.instructions) out.push(' '.repeat(KOT_QTY_W) + '** ' + item.instructions);
    out.push('');
  }

  out.push(SEP);
  return out.join('\n');
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PrintableKOT({ kot, isAdditional = false }: Props) {
  return (
    <div className="kot-receipt">

      {/* Header */}
      <p className="rct-name">ARIHANT HOTEL</p>

      <div className="rct-dash" />

      {/* Large centered meta */}
      <p className="rct-kot-table">TABLE: {tableLabel(kot)}</p>
      <p className="rct-kot-number">KOT: {kot.kotNumber}&nbsp;&nbsp;({isAdditional ? 'CHANGED' : 'NEW ORDER'})</p>
      <p className="rct-kot-type">{kot.orderType.replace('_', ' ')}</p>
      <p className="rct-kot-datetime">{istDate(kot.createdAt)}&nbsp;&nbsp;{istTime(kot.createdAt)}{kot.waiterName ? `  (${kot.waiterName})` : ''}</p>

      <div className="rct-dash" />

      {/* Items — monospace fixed-width pre block */}
      <pre className="rct-pre">{kotLines(kot)}</pre>

      <div className="rct-dash" />
    </div>
  );
}
