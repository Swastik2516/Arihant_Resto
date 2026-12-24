import { IKitchenOrder } from '../models/KitchenOrder';
import { IBill } from '../models/Bill';
import { IRestaurantSettings } from '../models/RestaurantSettings';

// 80mm thermal printer — ~42 usable chars at 12cpi
const WIDTH = 42;

function line(char = '-'): string { return char.repeat(WIDTH); }

function center(text: string): string {
  const pad = Math.max(0, Math.floor((WIDTH - text.length) / 2));
  return ' '.repeat(pad) + text;
}

function cols(left: string, right: string): string {
  const space = Math.max(1, WIDTH - left.length - right.length);
  return left + ' '.repeat(space) + right;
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

function istNow(): string {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export function formatKotReceipt(kot: IKitchenOrder, isAdditional = false): string {
  const lines: string[] = [
    center('ARIHANT RESTO'),
    center('KITCHEN ORDER TICKET'),
    line('='),
    cols('KOT#:', kot.kotNumber),
    cols('Order#:', kot.orderNumber),
    cols('Table:', kot.tableNumber ? `T${String(kot.tableNumber).padStart(2, '0')}` : 'Parcel'),
    cols('Type:', kot.orderType.replace('_', ' ')),
    cols('Time:', istNow()),
    line('='),
    center(isAdditional ? '*** ADDITIONAL ORDER ***' : '*** NEW ORDER ***'),
    line('-'),
    'ITEMS:',
    line('-'),
  ];

  let totalQty = 0;
  for (const item of kot.items) {
    totalQty += item.quantity;
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})`
      : item.name;
    const nameLines = wrap(label, WIDTH - 6);
    lines.push(cols(`  ${nameLines[0]}`, `x${item.quantity}`));
    for (let i = 1; i < nameLines.length; i++) lines.push(`  ${nameLines[i]}`);
    if (item.instructions) {
      wrap(`  ** ${item.instructions}`, WIDTH).forEach(l => lines.push(l));
    }
  }

  lines.push(line('-'));
  lines.push(cols('Total Qty:', String(totalQty)));
  lines.push(line('='));
  lines.push(center('KITCHEN COPY'));
  lines.push('');
  lines.push('');

  return lines.join('\n');
}

export function formatBillReceipt(
  bill: IBill,
  settings: IRestaurantSettings,
  isDuplicate = false
): string {
  const lines: string[] = [
    center(settings.restaurantName || 'ARIHANT RESTO'),
    center(settings.tagline || 'Pure Veg Family Restaurant'),
  ];

  if (settings.address) wrap(settings.address, WIDTH).forEach(l => lines.push(center(l)));
  if (settings.phone1) lines.push(center(`Ph: ${settings.phone1}`));
  if (settings.gstStatus === 'REGISTERED' && settings.gstin) {
    lines.push(center(`GSTIN: ${settings.gstin}`));
  }

  lines.push(line('='));
  if (isDuplicate) lines.push(center('** DUPLICATE COPY **'));
  lines.push(center('TAX INVOICE'));
  lines.push(line('='));
  lines.push(cols('Bill#:', bill.invoiceNumber));
  lines.push(cols('Date:', istNow()));
  if (bill.tableNumber) lines.push(cols('Table:', `T${String(bill.tableNumber).padStart(2, '0')}`));
  lines.push(cols('Type:', bill.orderType.replace('_', ' ')));
  lines.push(line('-'));
  lines.push(cols('Item', 'Qty  Rate    Amt'));
  lines.push(line('-'));

  for (const item of bill.items) {
    const nameLines = wrap(item.name, WIDTH - 20);
    const rate = (item.unitPricePaise / 100).toFixed(2);
    const amt  = (item.totalPaise / 100).toFixed(2);
    lines.push(cols(nameLines[0], `${item.quantity}  ${rate}  ${amt}`));
    for (let i = 1; i < nameLines.length; i++) lines.push(`  ${nameLines[i]}`);
  }

  lines.push(line('-'));
  lines.push(cols('Subtotal:', money(bill.subtotalPaise)));
  if (bill.discountPaise > 0)      lines.push(cols('Discount:', `-${money(bill.discountPaise)}`));
  if (bill.parcelChargePaise > 0)  lines.push(cols('Parcel charge:', money(bill.parcelChargePaise)));

  if (bill.cgstPaise > 0) {
    const r = bill.gstRatePercent / 2;
    lines.push(cols(`CGST @${r}%:`, money(bill.cgstPaise)));
    lines.push(cols(`SGST @${r}%:`, money(bill.sgstPaise)));
  } else if (bill.igstPaise > 0) {
    lines.push(cols(`IGST @${bill.gstRatePercent}%:`, money(bill.igstPaise)));
  }

  if (bill.roundOffPaise !== 0) lines.push(cols('Round off:', money(bill.roundOffPaise)));

  lines.push(line('='));
  lines.push(cols('GRAND TOTAL:', money(bill.grandTotalPaise)));
  lines.push(line('='));
  lines.push(cols('Payment:', bill.paymentMethod));
  lines.push(cols('Status:', bill.paymentStatus));
  lines.push(line('-'));
  lines.push(center(settings.invoiceFooter || 'Thank You! Visit Again.'));
  lines.push('');
  lines.push('');

  return lines.join('\n');
}
