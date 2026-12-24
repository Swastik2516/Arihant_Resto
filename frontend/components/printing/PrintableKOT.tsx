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
}

interface Props {
  kot: KotData;
  isAdditional?: boolean;
}

function istTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function PrintableKOT({ kot, isAdditional = false }: Props) {
  const totalQty = kot.items.reduce((s, i) => s + i.quantity, 0);
  const tableLabel = kot.tableNumber
    ? `T${String(kot.tableNumber).padStart(2, '0')}`
    : 'Parcel';

  return (
    <div className="kot-receipt" aria-hidden="true">
      {/* Header */}
      <p className="receipt-center receipt-bold">ARIHANT RESTO</p>
      <p className="receipt-center">KITCHEN ORDER TICKET</p>
      <p className="receipt-divider-eq" />

      {/* Meta */}
      <table className="receipt-meta">
        <tbody>
          <tr><td>KOT#</td><td>{kot.kotNumber}</td></tr>
          <tr><td>Order#</td><td>{kot.orderNumber}</td></tr>
          <tr><td>Table</td><td>{tableLabel}</td></tr>
          <tr><td>Type</td><td>{kot.orderType.replace('_', ' ')}</td></tr>
          <tr><td>Time</td><td>{istTime(kot.createdAt)}</td></tr>
        </tbody>
      </table>

      <p className="receipt-divider-eq" />
      <p className="receipt-center receipt-bold">
        {isAdditional ? '*** ADDITIONAL ORDER ***' : '*** NEW ORDER ***'}
      </p>
      <p className="receipt-divider" />
      <p className="receipt-bold">ITEMS:</p>
      <p className="receipt-divider" />

      {/* Items */}
      {kot.items.map((item, idx) => {
        const label = item.variant && item.variant !== 'FULL'
          ? `${item.name} (${item.variant})`
          : item.name;
        return (
          <div key={idx} className="kot-item">
            <div className="kot-item-row">
              <span className="kot-item-name">{label}</span>
              <span className="kot-item-qty">x{item.quantity}</span>
            </div>
            {item.instructions && (
              <p className="kot-item-note">** {item.instructions}</p>
            )}
          </div>
        );
      })}

      <p className="receipt-divider" />
      <div className="receipt-row">
        <span>Total Qty:</span>
        <span>{totalQty}</span>
      </div>
      <p className="receipt-divider-eq" />
      <p className="receipt-center receipt-bold">KITCHEN COPY</p>
    </div>
  );
}
