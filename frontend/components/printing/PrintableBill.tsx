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

// Use ₹ symbol — change to 'Rs.' if your printer driver cannot render it
const CURRENCY = '₹';

const rs = (paise: number) =>
  `${CURRENCY}${(paise / 100).toFixed(2)}`;

function istDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function istTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function orderTypeLabel(bill: BillData): string {
  if (bill.tableNumber != null) return `Table T${String(bill.tableNumber).padStart(2, '0')}`;
  switch (bill.orderType) {
    case 'DINE_IN':  return 'Dine-in';
    case 'PARCEL':   return 'Parcel / Takeaway';
    case 'PARTY':    return 'Party Order';
    case 'DELIVERY': return 'Home Delivery';
    default:         return bill.orderType;
  }
}

function paymentMethodLabel(method: string): string {
  switch (method.toUpperCase()) {
    case 'CASH':   return 'Cash';
    case 'UPI':    return 'UPI';
    case 'CARD':   return 'Card';
    case 'ONLINE': return 'Online';
    default:       return method;
  }
}

export default function PrintableBill({ bill, isDuplicate = false }: Props) {
  const halfGst = bill.gstRatePercent / 2;
  const showPaymentMethod = bill.paymentMethod && bill.paymentMethod.toUpperCase() !== 'PENDING';

  return (
    <div className="bill-receipt">

      {/* ── Restaurant header ─────────────────────────────────────────── */}
      <p className="rct-name">ARIHANTA HOTEL</p>
      <p className="rct-tagline">PURE VEG FAMILY RESTAURANT</p>
      <p className="rct-addr">Rly. Station Road, Opp. BPCL Pump,</p>
      <p className="rct-addr">Raibag, Karnataka – 591317</p>
      <p className="rct-addr">Ph: 9986593284</p>
      {bill.gstinSnapshot && (
        <p className="rct-addr">GSTIN: {bill.gstinSnapshot}</p>
      )}

      <div className="rct-dash" />

      {/* ── Bill heading ──────────────────────────────────────────────── */}
      {isDuplicate && <p className="rct-dup">*** DUPLICATE COPY ***</p>}
      <p className="rct-title">CUSTOMER BILL</p>

      <div className="rct-dash" />

      {/* ── Bill meta ─────────────────────────────────────────────────── */}
      <table className="rct-meta">
        <tbody>
          <tr>
            <td className="rct-meta-key">Bill No</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{bill.invoiceNumber}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Date</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{istDate(bill.createdAt)}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">Time</td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{istTimeOnly(bill.createdAt)}</td>
          </tr>
          <tr>
            <td className="rct-meta-key">
              {bill.tableNumber != null ? 'Table No' : 'Order Type'}
            </td>
            <td className="rct-meta-sep">:</td>
            <td className="rct-meta-val">{orderTypeLabel(bill)}</td>
          </tr>
          {bill.customerName && (
            <tr>
              <td className="rct-meta-key">Customer</td>
              <td className="rct-meta-sep">:</td>
              <td className="rct-meta-val">{bill.customerName}</td>
            </tr>
          )}
          {bill.customerPhone && (
            <tr>
              <td className="rct-meta-key">Phone</td>
              <td className="rct-meta-sep">:</td>
              <td className="rct-meta-val">{bill.customerPhone}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* ── Items table ───────────────────────────────────────────────── */}
      <table className="rct-items">
        <thead>
          <tr>
            <th className="rct-col-item">ITEM</th>
            <th className="rct-col-qty">QTY</th>
            <th className="rct-col-rate">RATE</th>
            <th className="rct-col-amt">AMT</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((item, idx) => {
            const label = item.variant && item.variant !== 'FULL'
              ? `${item.name} (${item.variant})`
              : item.name;
            return (
              <tr key={idx}>
                <td className="rct-col-item">{label}</td>
                <td className="rct-col-qty">{item.quantity}</td>
                <td className="rct-col-rate">{rs(item.unitPricePaise)}</td>
                <td className="rct-col-amt">{rs(item.totalPaise)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* ── Summary ───────────────────────────────────────────────────── */}
      <table className="rct-summary">
        <tbody>
          <tr>
            <td className="rct-sum-key">Subtotal</td>
            <td className="rct-sum-val">{rs(bill.subtotalPaise)}</td>
          </tr>
          {bill.discountPaise > 0 && (
            <tr>
              <td className="rct-sum-key">Discount</td>
              <td className="rct-sum-val">- {rs(bill.discountPaise)}</td>
            </tr>
          )}
          {bill.parcelChargePaise > 0 && (
            <tr>
              <td className="rct-sum-key">Parcel Charge</td>
              <td className="rct-sum-val">{rs(bill.parcelChargePaise)}</td>
            </tr>
          )}
          {bill.cgstPaise > 0 && (
            <>
              <tr>
                <td className="rct-sum-key">CGST @{halfGst}%</td>
                <td className="rct-sum-val">{rs(bill.cgstPaise)}</td>
              </tr>
              <tr>
                <td className="rct-sum-key">SGST @{halfGst}%</td>
                <td className="rct-sum-val">{rs(bill.sgstPaise)}</td>
              </tr>
            </>
          )}
          {bill.igstPaise > 0 && (
            <tr>
              <td className="rct-sum-key">IGST @{bill.gstRatePercent}%</td>
              <td className="rct-sum-val">{rs(bill.igstPaise)}</td>
            </tr>
          )}
          {bill.roundOffPaise !== 0 && (
            <tr>
              <td className="rct-sum-key">Round Off</td>
              <td className="rct-sum-val">{rs(bill.roundOffPaise)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* ── Grand total ───────────────────────────────────────────────── */}
      <div className="rct-total-row">
        <span className="rct-total-label">GRAND TOTAL</span>
        <span className="rct-total-amt">{rs(bill.grandTotalPaise)}</span>
      </div>

      <div className="rct-dash" />

      {/* ── Payment info ──────────────────────────────────────────────── */}
      <table className="rct-summary">
        <tbody>
          {showPaymentMethod && (
            <tr>
              <td className="rct-sum-key">Payment Mode</td>
              <td className="rct-sum-val">{paymentMethodLabel(bill.paymentMethod)}</td>
            </tr>
          )}
          <tr>
            <td className="rct-sum-key">Status</td>
            <td className="rct-sum-val rct-sum-status">
              {bill.paymentStatus === 'PAID' ? 'PAID' :
               bill.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'PENDING'}
            </td>
          </tr>
          {bill.paidPaise > 0 && (
            <tr>
              <td className="rct-sum-key">Paid</td>
              <td className="rct-sum-val">{rs(bill.paidPaise)}</td>
            </tr>
          )}
          {bill.balancePaise > 0 && (
            <tr>
              <td className="rct-sum-key">Balance Due</td>
              <td className="rct-sum-val rct-sum-due">{rs(bill.balancePaise)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="rct-dash" />

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <p className="rct-footer rct-footer-main">THANK YOU FOR VISITING!</p>
      <p className="rct-footer">Visit Again!</p>
      <p className="rct-footer">Ph: 9986593284</p>
    </div>
  );
}
