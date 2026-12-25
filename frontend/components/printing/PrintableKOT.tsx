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

export default function PrintableKOT({ kot, isAdditional = false }: Props) {
  const totalQty = kot.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="kot-receipt">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <p className="rct-name">ARIHANTA HOTEL</p>
      <p className="rct-tagline">PURE VEG FAMILY RESTAURANT</p>
      <p className="rct-kot-sub">KITCHEN ORDER TICKET</p>

      <div className="rct-dash" />

      {/* ── Meta ───────────────────────────────────────────────────────── */}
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

      {/* ── Order type banner ──────────────────────────────────────────── */}
      <p className="rct-kot-banner">
        {isAdditional ? '★ ADDITIONAL ORDER ★' : '★ NEW ORDER ★'}
      </p>

      <div className="rct-dash" />

      {/* ── Column header ──────────────────────────────────────────────── */}
      <div className="kot-col-header">
        <span className="kot-col-item-hdr">ITEM</span>
        <span className="kot-col-qty-hdr">QTY</span>
      </div>

      <div className="rct-dash" />

      {/* ── Items ──────────────────────────────────────────────────────── */}
      {kot.items.map((item, idx) => {
        const label =
          item.variant && item.variant !== 'FULL'
            ? `${item.name} (${item.variant})`
            : item.name;
        return (
          <div key={idx} className="kot-item">
            <div className="kot-item-row">
              <span className="kot-item-name">{label}</span>
              <span className="kot-item-qty">{item.quantity}</span>
            </div>
            {item.instructions && (
              <p className="kot-item-note">↳ {item.instructions}</p>
            )}
          </div>
        );
      })}

      <div className="rct-dash" />

      {/* ── Total qty ──────────────────────────────────────────────────── */}
      <div className="kot-total-row">
        <span className="kot-total-label">Total Qty</span>
        <span className="kot-total-qty">{totalQty}</span>
      </div>

      <div className="rct-dash" />

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <p className="rct-kot-footer">*** KITCHEN COPY ***</p>
    </div>
  );
}
