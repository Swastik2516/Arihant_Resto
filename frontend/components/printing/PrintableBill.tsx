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

const rs = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function istTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function PrintableBill({ bill, isDuplicate = false }: Props) {
  const halfGst = bill.gstRatePercent / 2;

  return (
    <div className="bill-receipt" aria-hidden="true">
      {/* Restaurant header */}
      <p className="receipt-center receipt-bold receipt-large">ARIHANT RESTO</p>
      <p className="receipt-center">Pure Veg Family Restaurant</p>
      <p className="receipt-center receipt-small">
        Railway Station Road, opp. BPCL Pump, Raibag, Karnataka 591317
      </p>
      <p className="receipt-center receipt-small">Ph: 9986593284</p>
      {bill.gstinSnapshot && (
        <p className="receipt-center receipt-small">GSTIN: {bill.gstinSnapshot}</p>
      )}

      <p className="receipt-divider-eq" />
      {isDuplicate && <p className="receipt-center receipt-bold">** DUPLICATE COPY **</p>}
      <p className="receipt-center receipt-bold">TAX INVOICE</p>
      <p className="receipt-divider-eq" />

      {/* Bill meta */}
      <table className="receipt-meta">
        <tbody>
          <tr><td>Bill#</td><td>{bill.invoiceNumber}</td></tr>
          <tr><td>Date</td><td>{istTime(bill.createdAt)}</td></tr>
          {bill.tableNumber && (
            <tr><td>Table</td><td>T{String(bill.tableNumber).padStart(2, '0')}</td></tr>
          )}
          <tr><td>Order#</td><td>{bill.orderNumber}</td></tr>
          <tr><td>Type</td><td>{bill.orderType.replace('_', ' ')}</td></tr>
          {bill.customerName && <tr><td>Guest</td><td>{bill.customerName}</td></tr>}
          {bill.customerPhone && <tr><td>Phone</td><td>{bill.customerPhone}</td></tr>}
        </tbody>
      </table>

      <p className="receipt-divider" />

      {/* Items table */}
      <table className="receipt-items">
        <thead>
          <tr>
            <th className="item-name">Item</th>
            <th className="item-num">Qty</th>
            <th className="item-num">Rate</th>
            <th className="item-num">Amt</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((item, idx) => {
            const label = item.variant && item.variant !== 'FULL'
              ? `${item.name} (${item.variant})`
              : item.name;
            return (
              <tr key={idx}>
                <td className="item-name">{label}</td>
                <td className="item-num">{item.quantity}</td>
                <td className="item-num">{rs(item.unitPricePaise)}</td>
                <td className="item-num">{rs(item.totalPaise)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="receipt-divider" />

      {/* Summary */}
      <table className="receipt-summary">
        <tbody>
          <tr><td>Subtotal</td><td>{rs(bill.subtotalPaise)}</td></tr>
          {bill.discountPaise > 0 && (
            <tr><td>Discount</td><td>-{rs(bill.discountPaise)}</td></tr>
          )}
          {bill.parcelChargePaise > 0 && (
            <tr><td>Parcel charge</td><td>{rs(bill.parcelChargePaise)}</td></tr>
          )}
          {bill.cgstPaise > 0 && (
            <>
              <tr><td>CGST @{halfGst}%</td><td>{rs(bill.cgstPaise)}</td></tr>
              <tr><td>SGST @{halfGst}%</td><td>{rs(bill.sgstPaise)}</td></tr>
            </>
          )}
          {bill.igstPaise > 0 && (
            <tr><td>IGST @{bill.gstRatePercent}%</td><td>{rs(bill.igstPaise)}</td></tr>
          )}
          {bill.roundOffPaise !== 0 && (
            <tr><td>Round off</td><td>{rs(bill.roundOffPaise)}</td></tr>
          )}
        </tbody>
      </table>

      <p className="receipt-divider-eq" />
      <div className="receipt-row receipt-bold receipt-large">
        <span>GRAND TOTAL</span>
        <span>{rs(bill.grandTotalPaise)}</span>
      </div>
      <p className="receipt-divider-eq" />

      <table className="receipt-summary">
        <tbody>
          <tr><td>Payment</td><td>{bill.paymentMethod}</td></tr>
          <tr><td>Status</td><td>{bill.paymentStatus}</td></tr>
          {bill.paidPaise > 0 && <tr><td>Paid</td><td>{rs(bill.paidPaise)}</td></tr>}
          {bill.balancePaise > 0 && <tr><td>Balance due</td><td>{rs(bill.balancePaise)}</td></tr>}
        </tbody>
      </table>

      <p className="receipt-divider" />
      <p className="receipt-center">Thank You! Visit Again.</p>
    </div>
  );
}
