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

// ── Component ─────────────────────────────────────────────────────────────────

export default function PrintableKOT({ kot, isAdditional = false }: Props) {
  return (
    <div className="kot-receipt">

      <p className="rct-name">ARIHANT HOTEL</p>
      <div className="rct-dash" />
      <p className="rct-kot-table">TABLE: {tableLabel(kot)}</p>
      <p className="rct-kot-number">KOT: {kot.kotNumber}&nbsp;&nbsp;({isAdditional ? 'CHANGED' : 'NEW ORDER'})</p>
      <p className="rct-kot-type">{kot.orderType.replace('_', ' ')}</p>
      <p className="rct-kot-datetime">{istDate(kot.createdAt)}&nbsp;&nbsp;{istTime(kot.createdAt)}{kot.waiterName ? `  (${kot.waiterName})` : ''}</p>
      <div className="rct-dash" />

      {/* Items — HTML table so names wrap and never overflow 72mm */}
      <table className="kot-items">
        <thead>
          <tr>
            <th className="kot-col-qty-hdr">QTY</th>
            <th className="kot-col-item-hdr">ITEM</th>
          </tr>
        </thead>
        <tbody>
          {kot.items.map((item, i) => {
            const label = item.variant && item.variant !== 'FULL'
              ? `${item.name} (${item.variant})` : item.name;
            return (
              <tr key={i} className="kot-item">
                <td className="kot-item-qty">{item.quantity}</td>
                <td className="kot-item-name">
                  {label}
                  {item.instructions && <div className="kot-item-note">** {item.instructions}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="rct-dash" />
    </div>
  );
}
