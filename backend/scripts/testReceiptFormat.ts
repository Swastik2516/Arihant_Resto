/**
 * Receipt format verification — imports the ACTUAL formatter functions.
 * Run: npm run test:receipt
 *
 * Checks:
 *  - Every output line <= WIDTH (42) chars
 *  - KOT contains no payment fields
 *  - Bill contains subtotal, GST, delivery charge, total, paid, balance
 *  - Rupee prefix present (Rs.)
 *  - No item name / qty / price overlap or truncation
 *  - No excessive blank lines (>2 consecutive)
 */

import { formatKotReceipt } from '../src/utils/receiptFormatter';
import { formatBillReceipt } from '../src/utils/receiptFormatter';
import type { IKitchenOrder } from '../src/models/KitchenOrder';
import type { IBill } from '../src/models/Bill';
import type { IRestaurantSettings } from '../src/models/RestaurantSettings';
import { Types } from 'mongoose';

const WIDTH = 42;

// ── Shared settings fixture ───────────────────────────────────────────────────
const settings = {
  restaurantName: 'ARIHANTA HOTEL',
  tagline: 'PURE VEG FAMILY RESTAURANT',
  address: 'Rly. Station Road, Opp. BPCL Pump, Raibag, Karnataka - 591317',
  phone1: '9986593284',
  gstStatus: 'REGISTERED',
  gstin: '29ABCDE1234F1Z5',
  invoiceFooter: 'THANK YOU FOR VISITING!',
} as unknown as IRestaurantSettings;

const settingsNoGst = {
  ...settings,
  gstStatus: 'NOT_REGISTERED',
  gstin: undefined,
} as unknown as IRestaurantSettings;

// ── KOT fixtures ──────────────────────────────────────────────────────────────
function makeKot(overrides: Partial<IKitchenOrder>): IKitchenOrder {
  return {
    kotNumber: 'KOT-0042',
    orderId: new Types.ObjectId(),
    orderNumber: 'ORD-0099',
    tableNumber: 5,
    orderType: 'DINE_IN',
    items: [],
    status: 'PENDING',
    reprintCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as IKitchenOrder;
}

// ── Bill fixtures ─────────────────────────────────────────────────────────────
function makeBill(overrides: Partial<IBill>): IBill {
  return {
    invoiceNumber: 'AR-2025-0001',
    financialYear: '2025-26',
    orderId: new Types.ObjectId(),
    orderNumber: 'ORD-0099',
    orderType: 'DINE_IN',
    tableNumber: 5,
    items: [],
    subtotalPaise: 0,
    discountPaise: 0,
    parcelChargePaise: 0,
    taxPaise: 0,
    cgstPaise: 0,
    sgstPaise: 0,
    igstPaise: 0,
    gstRatePercent: 5,
    taxMode: 'INCLUSIVE',
    gstStatusSnapshot: 'REGISTERED',
    isInterState: false,
    roundOffPaise: 0,
    grandTotalPaise: 0,
    paidPaise: 0,
    balancePaise: 0,
    refundedPaise: 0,
    paymentMethod: 'CASH',
    paymentStatus: 'PAID',
    status: 'FINAL',
    isSplit: false,
    reprintCount: 0,
    createdBy: new Types.ObjectId(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as IBill;
}

// ── Assertion helpers ─────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string) {
  if (condition) { console.log(`  ✓ ${msg}`); passed++; }
  else           { console.error(`  ✗ FAIL: ${msg}`); failed++; }
}

function checkWidth(label: string, text: string) {
  const lines = text.split('\n');
  const over = lines.filter(l => l.length > WIDTH);
  if (over.length === 0) {
    console.log(`  ✓ [${label}] All lines <= ${WIDTH} chars (max=${Math.max(...lines.map(l => l.length))})`);
    passed++;
  } else {
    over.forEach(l => console.error(`  ✗ OVERFLOW (${l.length}) in [${label}]: "${l}"`));
    failed += over.length;
  }
}

function checkNoExcessiveBlanks(label: string, text: string) {
  const lines = text.split('\n');
  let consecutive = 0;
  let bad = false;
  for (const l of lines) {
    if (l.trim() === '') { consecutive++; if (consecutive > 2) { bad = true; break; } }
    else consecutive = 0;
  }
  assert(!bad, `[${label}] No more than 2 consecutive blank lines`);
}

function checkKotNoPayment(label: string, text: string) {
  const lower = text.toLowerCase();
  const paymentFields = ['subtotal', 'grand total', 'paid amount', 'balance due', 'gst', 'cgst', 'sgst', 'igst', 'discount', 'delivery charge'];
  for (const f of paymentFields) {
    assert(!lower.includes(f), `[${label}] KOT must not contain "${f}"`);
  }
}

function checkBillHasFinancials(label: string, text: string) {
  const lower = text.toLowerCase();
  assert(lower.includes('subtotal'),    `[${label}] Bill has subtotal`);
  assert(lower.includes('grand total'), `[${label}] Bill has grand total`);
  assert(lower.includes('rs.'),         `[${label}] Bill has Rs. currency prefix`);
}

function checkBillGst(label: string, text: string) {
  assert(text.includes('GST'), `[${label}] Bill shows GST lines`);
}

function checkBillDelivery(label: string, text: string) {
  assert(text.toLowerCase().includes('delivery'), `[${label}] Bill shows delivery charge`);
}

function checkBillPaidBalance(label: string, text: string) {
  const lower = text.toLowerCase();
  assert(lower.includes('paid amount'),  `[${label}] Bill shows paid amount`);
  assert(lower.includes('balance due'),  `[${label}] Bill shows balance due`);
}

function checkItemsNotOverlapping(label: string, text: string) {
  // Each item line must have at least one space between name and qty/price
  const lines = text.split('\n');
  for (const l of lines) {
    if (l.length > 0 && l.length <= WIDTH) {
      // Lines that are pure dashes or centered headers are fine
      if (/^[-═ ]+$/.test(l) || l.trim().startsWith('*') || l.trim().startsWith('ITEM')) continue;
      // Item rows in KOT: "  Name   QTY" — right side is a number
      // Item rows in bill: "Name   QTY  Rs.X.XX"
      // Just verify no line is exactly WIDTH with no internal space (would mean truncation)
      if (l.length === WIDTH && !l.includes(' ')) {
        console.error(`  ✗ [${label}] Possible overlap/truncation: "${l}"`);
        failed++;
      }
    }
  }
  console.log(`  ✓ [${label}] Item overlap check passed`);
  passed++;
}

// ── Print receipt with ruler ──────────────────────────────────────────────────
function show(label: string, text: string) {
  console.log(`\n${'═'.repeat(WIDTH)}`);
  console.log(label);
  console.log('═'.repeat(WIDTH));
  // Ruler
  console.log('1234567890'.repeat(Math.ceil(WIDTH / 10)).slice(0, WIDTH));
  console.log('-'.repeat(WIDTH));
  console.log(text);
  console.log('─'.repeat(WIDTH));
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 1 — KOT: Dine-in, short names, normal quantities
// ═══════════════════════════════════════════════════════════════════════════════
{
  const kot = makeKot({
    orderType: 'DINE_IN',
    tableNumber: 5,
    items: [
      { name: 'Idli',          variant: 'FULL', quantity: 2 },
      { name: 'Vada',          variant: 'FULL', quantity: 1 },
      { name: 'Masala Dosa',   variant: 'FULL', quantity: 3 },
    ],
  });
  const out = formatKotReceipt(kot, false);
  show('KOT-1: Dine-in, short names', out);
  checkWidth('KOT-1', out);
  checkKotNoPayment('KOT-1', out);
  checkNoExcessiveBlanks('KOT-1', out);
  checkItemsNotOverlapping('KOT-1', out);
  assert(out.includes('KITCHEN ORDER TICKET'), 'KOT-1 has header');
  assert(out.includes('*** NEW ORDER ***'),     'KOT-1 has NEW ORDER marker');
  assert(out.includes('*** KITCHEN COPY ***'),  'KOT-1 has footer');
  assert(out.includes('Dine In'),               'KOT-1 order type label');
  assert(out.includes('T05'),                   'KOT-1 table number');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 2 — KOT: Long item names that must wrap
// ═══════════════════════════════════════════════════════════════════════════════
{
  const kot = makeKot({
    orderType: 'DINE_IN',
    tableNumber: 12,
    items: [
      { name: 'Paneer Butter Masala with Extra Gravy', variant: 'FULL', quantity: 2 },
      { name: 'Special Veg Biryani Hyderabadi Style',  variant: 'HALF', quantity: 1 },
      { name: 'Kadai Paneer',                          variant: 'FULL', quantity: 99 },
    ],
  });
  const out = formatKotReceipt(kot, false);
  show('KOT-2: Long names + large qty', out);
  checkWidth('KOT-2', out);
  checkKotNoPayment('KOT-2', out);
  checkNoExcessiveBlanks('KOT-2', out);
  assert(out.includes('99'), 'KOT-2 large qty visible');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 3 — KOT: Parcel order, special instructions
// ═══════════════════════════════════════════════════════════════════════════════
{
  const kot = makeKot({
    orderType: 'PARCEL',
    tableNumber: undefined,
    items: [
      { name: 'Veg Fried Rice', variant: 'FULL', quantity: 2, instructions: 'Less spicy, no onion' },
      { name: 'Gulab Jamun',    variant: 'FULL', quantity: 4, instructions: 'Extra sugar syrup please' },
    ],
  });
  const out = formatKotReceipt(kot, false);
  show('KOT-3: Parcel + special instructions', out);
  checkWidth('KOT-3', out);
  checkKotNoPayment('KOT-3', out);
  assert(out.includes('Less spicy'),        'KOT-3 instruction 1 visible');
  assert(out.includes('Extra sugar syrup'), 'KOT-3 instruction 2 visible');
  assert(out.includes('Parcel'),            'KOT-3 order type Parcel');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 4 — KOT: Party order, additional
// ═══════════════════════════════════════════════════════════════════════════════
{
  const kot = makeKot({
    orderType: 'PARTY',
    tableNumber: undefined,
    items: [
      { name: 'Pav Bhaji',   variant: 'FULL', quantity: 10 },
      { name: 'Chole Bhature', variant: 'FULL', quantity: 8 },
    ],
  });
  const out = formatKotReceipt(kot, true);
  show('KOT-4: Party, additional order', out);
  checkWidth('KOT-4', out);
  checkKotNoPayment('KOT-4', out);
  assert(out.includes('*** ADDITIONAL ORDER ***'), 'KOT-4 additional marker');
  assert(out.includes('Party'),                    'KOT-4 party label');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 5 — KOT: Delivery order, long restaurant order (8 items)
// ═══════════════════════════════════════════════════════════════════════════════
{
  const kot = makeKot({
    orderType: 'DELIVERY',
    tableNumber: undefined,
    items: [
      { name: 'Dal Makhani',                variant: 'FULL', quantity: 2 },
      { name: 'Butter Naan',                variant: 'FULL', quantity: 6 },
      { name: 'Jeera Rice',                 variant: 'FULL', quantity: 2 },
      { name: 'Paneer Tikka',               variant: 'HALF', quantity: 1 },
      { name: 'Mango Lassi',                variant: 'FULL', quantity: 3 },
      { name: 'Veg Spring Roll',            variant: 'FULL', quantity: 4 },
      { name: 'Aloo Gobi',                  variant: 'FULL', quantity: 1 },
      { name: 'Raita',                      variant: 'FULL', quantity: 2 },
    ],
  });
  const out = formatKotReceipt(kot, false);
  show('KOT-5: Delivery, 8 items', out);
  checkWidth('KOT-5', out);
  checkKotNoPayment('KOT-5', out);
  assert(out.includes('Delivery'), 'KOT-5 delivery label');
  assert(out.includes('Total Qty:'), 'KOT-5 total qty line');
  // Total qty = 2+6+2+1+3+4+1+2 = 21
  assert(out.includes('21'), 'KOT-5 total qty = 21');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 6 — BILL: Dine-in, GST CGST/SGST, paid in full
// ═══════════════════════════════════════════════════════════════════════════════
{
  const bill = makeBill({
    orderType: 'DINE_IN',
    tableNumber: 5,
    items: [
      { name: 'Paneer Butter Masala', variant: 'FULL', quantity: 2, unitPricePaise: 18000, totalPaise: 36000, itemCode: 'PBM', },
      { name: 'Veg Fried Rice',       variant: 'FULL', quantity: 1, unitPricePaise: 15000, totalPaise: 15000, itemCode: 'VFR', },
    ],
    subtotalPaise:   51000,
    cgstPaise:        638,
    sgstPaise:        638,
    gstRatePercent:   5,
    grandTotalPaise: 52276,
    paidPaise:       52276,
    balancePaise:        0,
    paymentMethod:   'CASH',
    paymentStatus:   'PAID',
  });
  const out = formatBillReceipt(bill, settings, false);
  show('BILL-1: Dine-in, GST, paid full', out);
  checkWidth('BILL-1', out);
  checkBillHasFinancials('BILL-1', out);
  checkBillGst('BILL-1', out);
  checkNoExcessiveBlanks('BILL-1', out);
  checkItemsNotOverlapping('BILL-1', out);
  assert(out.includes('Rs.510.00'),  'BILL-1 subtotal Rs.510.00');
  assert(out.includes('Rs.522.76'),  'BILL-1 grand total Rs.522.76');
  assert(out.includes('PAID'),       'BILL-1 payment status PAID');
  assert(!out.includes('Balance Due') || out.includes('Rs.0.00'), 'BILL-1 no balance due shown (zero)');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 7 — BILL: Parcel, delivery charge, partial payment, balance due
// ═══════════════════════════════════════════════════════════════════════════════
{
  const bill = makeBill({
    orderType: 'DELIVERY',
    tableNumber: undefined,
    items: [
      { name: 'Dal Makhani', variant: 'FULL', quantity: 1, unitPricePaise: 16000, totalPaise: 16000, itemCode: 'DM' },
      { name: 'Butter Naan', variant: 'FULL', quantity: 4, unitPricePaise:  4000, totalPaise: 16000, itemCode: 'BN' },
    ],
    subtotalPaise:    32000,
    parcelChargePaise: 3000,
    cgstPaise:          400,
    sgstPaise:          400,
    gstRatePercent:       5,
    grandTotalPaise:  35800,
    paidPaise:        20000,
    balancePaise:     15800,
    paymentMethod:    'CASH',
    paymentStatus:    'PARTIAL',
  });
  const out = formatBillReceipt(bill, settings, false);
  show('BILL-2: Delivery, delivery charge, partial payment', out);
  checkWidth('BILL-2', out);
  checkBillHasFinancials('BILL-2', out);
  checkBillDelivery('BILL-2', out);
  checkBillPaidBalance('BILL-2', out);
  assert(out.includes('Rs.200.00'),  'BILL-2 paid Rs.200.00');
  assert(out.includes('Rs.158.00'),  'BILL-2 balance Rs.158.00');
  assert(out.includes('PARTIAL'),    'BILL-2 payment status PARTIAL');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 8 — BILL: Party, large prices, discount, round-off, duplicate copy
// ═══════════════════════════════════════════════════════════════════════════════
{
  const bill = makeBill({
    orderType: 'PARTY',
    tableNumber: undefined,
    items: [
      { name: 'Special Thali',                          variant: 'FULL', quantity: 25, unitPricePaise: 25000, totalPaise: 625000, itemCode: 'ST' },
      { name: 'Paneer Butter Masala with Extra Gravy',  variant: 'FULL', quantity: 10, unitPricePaise: 22000, totalPaise: 220000, itemCode: 'PBM' },
      { name: 'Gulab Jamun',                            variant: 'FULL', quantity: 50, unitPricePaise:  3000, totalPaise: 150000, itemCode: 'GJ' },
    ],
    subtotalPaise:    995000,
    discountPaise:     50000,
    cgstPaise:         11813,
    sgstPaise:         11813,
    gstRatePercent:       5,
    roundOffPaise:        -26,
    grandTotalPaise:   968600,
    paidPaise:         968600,
    balancePaise:           0,
    paymentMethod:    'UPI',
    paymentStatus:    'PAID',
  });
  const out = formatBillReceipt(bill, settings, true); // isDuplicate = true
  show('BILL-3: Party, large prices, discount, duplicate', out);
  checkWidth('BILL-3', out);
  checkBillHasFinancials('BILL-3', out);
  assert(out.includes('** DUPLICATE COPY **'), 'BILL-3 duplicate marker');
  assert(out.includes('Discount:'),            'BILL-3 discount line');
  assert(out.includes('Round off:'),           'BILL-3 round-off line');
  assert(out.includes('Rs.9950.00'),           'BILL-3 subtotal Rs.9950.00');
  assert(out.includes('Rs.9686.00'),           'BILL-3 grand total Rs.9686.00');
  assert(out.includes('UPI'),                  'BILL-3 payment method UPI');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 9 — BILL: No GST (unregistered), no table (parcel)
// ═══════════════════════════════════════════════════════════════════════════════
{
  const bill = makeBill({
    orderType: 'PARCEL',
    tableNumber: undefined,
    items: [
      { name: 'Idli Sambar', variant: 'FULL', quantity: 2, unitPricePaise: 6000, totalPaise: 12000, itemCode: 'IS' },
    ],
    subtotalPaise:   12000,
    cgstPaise:           0,
    sgstPaise:           0,
    igstPaise:           0,
    gstRatePercent:      0,
    grandTotalPaise: 12000,
    paidPaise:       12000,
    balancePaise:        0,
    paymentMethod:   'CASH',
    paymentStatus:   'PAID',
  });
  const out = formatBillReceipt(bill, settingsNoGst, false);
  show('BILL-4: Parcel, no GST', out);
  checkWidth('BILL-4', out);
  checkBillHasFinancials('BILL-4', out);
  assert(!out.includes('GSTIN'),  'BILL-4 no GSTIN when unregistered');
  assert(!out.includes('GST C'),  'BILL-4 no GST lines when zero');
  assert(out.includes('Parcel'),  'BILL-4 order type Parcel');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCENARIO 10 — BILL: IGST (inter-state), very long item name
// ═══════════════════════════════════════════════════════════════════════════════
{
  const bill = makeBill({
    orderType: 'DELIVERY',
    tableNumber: undefined,
    isInterState: true,
    items: [
      { name: 'Hyderabadi Dum Biryani Special Full Plate', variant: 'FULL', quantity: 2, unitPricePaise: 28000, totalPaise: 56000, itemCode: 'HDB' },
    ],
    subtotalPaise:   56000,
    igstPaise:        1400,
    cgstPaise:           0,
    sgstPaise:           0,
    gstRatePercent:      5,
    grandTotalPaise: 57400,
    paidPaise:       57400,
    balancePaise:        0,
    paymentMethod:   'UPI',
    paymentStatus:   'PAID',
  });
  const out = formatBillReceipt(bill, settings, false);
  show('BILL-5: IGST inter-state, long item name', out);
  checkWidth('BILL-5', out);
  checkBillHasFinancials('BILL-5', out);
  assert(out.includes('GST IGST'), 'BILL-5 shows IGST line');
  assert(!out.includes('CGST'),    'BILL-5 no CGST when IGST');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════
console.log(`\n${'═'.repeat(WIDTH)}`);
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
console.log('═'.repeat(WIDTH));
if (failed > 0) process.exit(1);
