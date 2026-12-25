// Quick receipt format test — run with: node scripts/testReceiptFormat.mjs
const WIDTH = 42;
const line = (c = '-') => c.repeat(WIDTH);
const center = t => { const p = Math.max(0, Math.floor((WIDTH - t.length) / 2)); return ' '.repeat(p) + t; };
const cols = (left, right) => {
  if (left.length + 1 + right.length > WIDTH) { left = left.slice(0, WIDTH - right.length - 1); }
  return left + ' '.repeat(Math.max(1, WIDTH - left.length - right.length)) + right;
};
const money = p => 'Rs.' + (p / 100).toFixed(2);

// ── KOT ──────────────────────────────────────────────────────────────────────
const kot = [
  center('ARIHANTA HOTEL'),
  center('KITCHEN ORDER TICKET'),
  line(),
  cols('KOT Number:', 'KOT-0042'),
  cols('Order Number:', 'ORD-0099'),
  cols('Date:', '25/07/2025'),
  cols('Time:', '07:30 pm'),
  cols('Order Type:', 'Dine In'),
  cols('Table Number:', 'T05'),
  line(),
  center('*** NEW ORDER ***'),
  line(),
  cols('ITEM', 'QTY'),
  line(),
  cols('  Paneer Butter Masala', '2'),
  cols('  Veg Fried Rice', '1'),
  cols('  Dal Makhani (Half)', '3'),
  cols('  Very Long Item Name That Should Wrap', '1'),
  line(),
  cols('Total Qty:', '7'),
  line(),
  center('*** KITCHEN COPY ***'),
  '', '',
].join('\n');

// ── BILL ─────────────────────────────────────────────────────────────────────
const priceW = 16;
const nameW = WIDTH - 6 - priceW;
const bill = [
  center('ARIHANTA HOTEL'),
  center('PURE VEG FAMILY RESTAURANT'),
  center('Rly. Station Road, Opp. BPCL Pump'),
  center('Raibag, Karnataka - 591317'),
  center('Ph: 9986593284'),
  line(),
  cols('Bill No:', 'INV-2025-0001'),
  cols('Date:', '25/07/2025'),
  cols('Time:', '07:30 pm'),
  cols('Order Type:', 'Dine In'),
  cols('Table No:', 'T05'),
  line(),
  cols('ITEM'.padEnd(nameW) + '  QTY', 'PRICE'),
  line(),
  cols('Paneer Butter Masala'.padEnd(nameW) + '    2', money(36000)),
  cols('Veg Fried Rice'.padEnd(nameW) + '    1', money(18000)),
  line(),
  cols('Subtotal:', money(54000)),
  cols('GST CGST @2.5%:', money(675)),
  cols('GST SGST @2.5%:', money(675)),
  line(),
  cols('Grand Total:', money(55350)),
  line(),
  cols('Payment Status:', 'UNPAID'),
  line(),
  center('THANK YOU FOR VISITING!'),
  center('Visit Again | Ph: 9986593284'),
  '', '',
].join('\n');

console.log('══════════════════════════════════════════');
console.log('KOT RECEIPT');
console.log('══════════════════════════════════════════');
console.log(kot);

console.log('\n══════════════════════════════════════════');
console.log('BILL RECEIPT');
console.log('══════════════════════════════════════════');
console.log(bill);

// Overflow check
const allLines = [...kot.split('\n'), ...bill.split('\n')];
const overflows = allLines.filter(l => l.length > WIDTH);
console.log('\n── Overflow check ──────────────────────────');
if (overflows.length === 0) {
  console.log('✓ No lines exceed ' + WIDTH + ' chars');
} else {
  overflows.forEach(l => console.log('✗ OVERFLOW (' + l.length + '): ' + l));
}
console.log('Max line length:', Math.max(...allLines.map(l => l.length)));
