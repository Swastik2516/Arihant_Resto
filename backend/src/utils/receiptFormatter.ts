import { IKitchenOrder } from '../models/KitchenOrder';
import { IBill } from '../models/Bill';
import { IRestaurantSettings } from '../models/RestaurantSettings';

// 80mm thermal printer — Generic/Text GDI driver: safe usable width is 42 chars.
const WIDTH = 42;
const RESTAURANT_NAME = 'ARIHANT HOTEL';

function line(char = '-'): string { return char.repeat(WIDTH); }

function center(text: string): string {
  const pad = Math.max(0, Math.floor((WIDTH - text.length) / 2));
  return ' '.repeat(pad) + text;
}

function cols(left: string, right: string): string {
  const space = Math.max(1, WIDTH - left.length - right.length);
  // If combined length still exceeds WIDTH, truncate left to fit
  if (left.length + 1 + right.length > WIDTH) {
    const maxLeft = WIDTH - right.length - 1;
    left = left.slice(0, maxLeft);
  }
  return left + ' '.repeat(Math.max(1, WIDTH - left.length - right.length)) + right;
}

function wrap(text: string, maxLen = WIDTH): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxLen) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word.length > maxLen ? word.slice(0, maxLen) : word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function money(paise: number): string {
  return `Rs.${(paise / 100).toFixed(2)}`;
}

function orderTypeLabel(t: string): string {
  switch (t) {
    case 'DINE_IN':  return 'Dine In';
    case 'PARCEL':   return 'Parcel';
    case 'PARTY':    return 'Party';
    case 'DELIVERY': return 'Delivery';
    default:         return t.replace(/_/g, ' ');
  }
}

function istNow(): string {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export function formatKotReceipt(kot: IKitchenOrder, isAdditional = false, waiterName?: string): string {
  const now = istNow();
  const [datePart, timePart] = now.split(', ');

  const tableDisplay = kot.tableNumber
    ? String(kot.tableNumber)
    : kot.orderType === 'PARTY' ? 'PARTY' : 'PARCEL';

  const orderTypeDisplay = orderTypeLabel(kot.orderType).toUpperCase();
  const staffName = waiterName || '';
  const dateTimeStaff = `${datePart ?? now}  ${timePart ?? ''}${staffName ? `  (${staffName})` : ''}`;

  const lines: string[] = [
    '',
    center(RESTAURANT_NAME),
    '',
    center(`TABLE: ${tableDisplay}`),
    '',
    center(`KOT: ${kot.kotNumber}  (${isAdditional ? 'CHANGED' : 'NEW ORDER'})`),
    '',
    center(orderTypeDisplay),
    '',
    center(dateTimeStaff),
    line('-'),
    // QTY col=6, ITEMS col=36 — QTY on left, ITEMS on right
    'QTY'.padEnd(6) + 'ITEMS',
    line('-'),
  ];

  // QTY(6) ITEMS — QTY left-aligned, item name left-aligned after gap
  const QTY_W  = 6;
  const ITEM_W = WIDTH - QTY_W; // 36

  for (const item of kot.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})`
      : item.name;
    const nameLines = wrap(label, ITEM_W);
    lines.push(String(item.quantity).padEnd(QTY_W) + nameLines[0]);
    for (let i = 1; i < nameLines.length; i++) {
      lines.push(' '.repeat(QTY_W) + nameLines[i]);
    }
    if (item.instructions) {
      wrap(`** ${item.instructions}`, ITEM_W).forEach(l =>
        lines.push(' '.repeat(QTY_W) + l)
      );
    }
    lines.push('');
  }

  lines.push(line('-'));
  lines.push('');

  return lines.join('\n');
}

export function formatBillReceipt(
  bill: IBill,
  settings: IRestaurantSettings,
  isDuplicate = false
): string {
  const now = istNow();
  const [datePart, timePart] = now.split(', ');
  const tableLabel = bill.tableNumber
    ? `T${String(bill.tableNumber).padStart(2, '0')}`
    : orderTypeLabel(bill.orderType);

  const lines: string[] = [
    center(settings.restaurantName || RESTAURANT_NAME),
    center(settings.tagline || 'PURE VEG FAMILY RESTAURANT'),
  ];

  if (settings.address) wrap(settings.address, WIDTH).forEach(l => lines.push(center(l)));
  if (settings.phone1) lines.push(center(`Ph: ${settings.phone1}`));
  if (settings.gstStatus === 'REGISTERED' && settings.gstin) {
    lines.push(center(`GSTIN: ${settings.gstin}`));
  }

  lines.push(line('-'));
  lines.push(center('TAX INVOICE'));
  if (isDuplicate) lines.push(center('** DUPLICATE COPY **'));
  lines.push(line('-'));
  lines.push(cols('Bill No:', bill.invoiceNumber));
  lines.push(cols('Order No:', bill.orderNumber));
  lines.push(cols('Date:', datePart ?? now));
  lines.push(cols('Time:', timePart ?? ''));
  lines.push(cols('Order Type:', orderTypeLabel(bill.orderType)));
  if (bill.tableNumber) lines.push(cols('Table No:', `T${String(bill.tableNumber).padStart(2, '0')}`));
  lines.push(line('-'));

  // Items: NAME(left) QTY(4) AMT(right-aligned, 11 chars)
  // Columns: name=WIDTH-4-11=27, qty=4, amt=11  (total=42)
  // AMT_W=11 fits Rs.99999.00 (10 chars) with 1 space padding.
  const AMT_W  = 11;
  const QTY_W  = 4;
  const NAME_W = WIDTH - QTY_W - AMT_W;  // 27
  const hdr = 'ITEM'.padEnd(NAME_W) + 'QTY'.padStart(QTY_W) + 'AMOUNT'.padStart(AMT_W);
  lines.push(hdr);
  lines.push(line('-'));

  for (const item of bill.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})`
      : item.name;
    const amt = money(item.totalPaise).padStart(AMT_W);
    const nameLines = wrap(label, NAME_W);
    // First line: name + qty + amount in fixed columns
    lines.push(
      nameLines[0].padEnd(NAME_W) +
      String(item.quantity).padStart(QTY_W) +
      amt
    );
    // Continuation lines: indent 2 spaces, blank qty+amt columns
    for (let i = 1; i < nameLines.length; i++) {
      lines.push(('  ' + nameLines[i]).padEnd(NAME_W) + ' '.repeat(QTY_W + AMT_W));
    }
  }

  lines.push(line('-'));
  lines.push(cols('Subtotal:', money(bill.subtotalPaise)));
  if (bill.discountPaise > 0)      lines.push(cols('Discount:', `-${money(bill.discountPaise)}`));
  if (bill.parcelChargePaise > 0)  lines.push(cols('Parcel Charge:', money(bill.parcelChargePaise)));

  if (bill.cgstPaise > 0) {
    const r = bill.gstRatePercent / 2;
    lines.push(cols(`CGST @${r}%:`, money(bill.cgstPaise)));
    lines.push(cols(`SGST @${r}%:`, money(bill.sgstPaise)));
  } else if (bill.igstPaise > 0) {
    lines.push(cols(`IGST @${bill.gstRatePercent}%:`, money(bill.igstPaise)));
  }

  if (bill.roundOffPaise !== 0) lines.push(cols('Round Off:', money(bill.roundOffPaise)));

  lines.push(line('='));
  lines.push(cols('GRAND TOTAL:', money(bill.grandTotalPaise)));
  lines.push(line('='));

  const showMethod = bill.paymentMethod && bill.paymentMethod.toUpperCase() !== 'PENDING';
  if (showMethod) lines.push(cols('Payment Mode:', bill.paymentMethod));
  if (bill.paidPaise > 0) lines.push(cols('Paid Amount:', money(bill.paidPaise)));
  if (bill.balancePaise > 0) lines.push(cols('** Balance Due:', money(bill.balancePaise)));
  lines.push(cols('Status:', bill.paymentStatus));

  lines.push(line('-'));
  lines.push(center(settings.invoiceFooter || 'THANK YOU FOR VISITING!'));
  lines.push(center(`Visit Again | Ph: ${settings.phone1 || '9986593284'}`));
  lines.push('');

  return lines.join('\n');
}
