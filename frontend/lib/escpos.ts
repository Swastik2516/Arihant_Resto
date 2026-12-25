/*
 * escpos.ts — Pure ESC/POS command builder for 80 mm thermal printers.
 *
 * All values are standard ESC/POS codes supported by virtually every
 * 80 mm thermal printer (Epson, Star, Xprinter, TVS, etc.).
 *
 * Output: base64-encoded string ready for QZ Tray's { type:'raw', format:'base64' }.
 *
 * Character encoding: CP1252 (Windows-1252) — the default code page for most
 * thermal printers shipped in India. The ₹ symbol is at 0x80 in CP1252.
 * If your printer uses a different code page, change RUPEE_BYTE below.
 */

// ── ESC/POS constants ────────────────────────────────────────────────────────
const ESC  = 0x1b;
const GS   = 0x1d;
const LF   = 0x0a;

// Initialise printer
const INIT            = [ESC, 0x40];

// Alignment
const ALIGN_LEFT      = [ESC, 0x61, 0x00];
const ALIGN_CENTER    = [ESC, 0x61, 0x01];
const ALIGN_RIGHT     = [ESC, 0x61, 0x02];

// Bold
const BOLD_ON         = [ESC, 0x45, 0x01];
const BOLD_OFF        = [ESC, 0x45, 0x00];

// Double-height + double-width (for grand total amount)
const DOUBLE_ON       = [GS,  0x21, 0x11];
const DOUBLE_OFF      = [GS,  0x21, 0x00];

// Underline
// const UNDERLINE_ON  = [ESC, 0x2d, 0x01];
// const UNDERLINE_OFF = [ESC, 0x2d, 0x00];

// Paper cut — full cut with feed
const CUT_FULL        = [GS,  0x56, 0x00];
// Partial cut (safer for most printers)
const CUT_PARTIAL     = [GS,  0x56, 0x01];

// Feed N lines
function feedLines(n: number): number[] {
  return [ESC, 0x64, n];
}

// ── Character encoding ───────────────────────────────────────────────────────
/*
 * CP1252 byte for the Rupee sign (₹).
 * In Windows-1252 (CP1252), 0x80 = €, not ₹.
 * The ₹ symbol was added to Unicode as U+20B9 in 2010.
 * Most modern thermal printers support it via the UTF-8 or CP1252 extension.
 *
 * Strategy: send the UTF-8 bytes for ₹ (0xE2 0x82 0xB9) and rely on the
 * printer's built-in UTF-8 support. If your printer shows garbage for ₹,
 * replace the symbol with "Rs." by setting RUPEE = 'Rs.'.
 */
const RUPEE = '₹';

// ── Text encoding ────────────────────────────────────────────────────────────
/*
 * TextEncoder produces UTF-8 bytes. Most modern 80 mm printers (2018+)
 * accept UTF-8 natively. If yours does not, swap this for a CP1252 encoder.
 */
const enc = new TextEncoder();

function textBytes(s: string): number[] {
  return Array.from(enc.encode(s));
}

// ── Layout constants ─────────────────────────────────────────────────────────
/*
 * At the default font (Font A, 12×24 dots), an 80 mm printer fits exactly
 * 48 characters per line. Font B (9×17) fits 64 chars but is harder to read.
 * We use 48 columns throughout.
 */
const COLS = 48;

function repeat(ch: string, n: number): string {
  return ch.repeat(Math.max(0, n));
}

function dashedLine(): string {
  return repeat('-', COLS);
}

/*
 * Left-align `left`, right-align `right` within COLS total characters.
 * If left is too long it is truncated to leave at least 1 space for right.
 */
function twoCol(left: string, right: string): string {
  const maxLeft = COLS - right.length - 1;
  const l = left.length > maxLeft ? left.slice(0, maxLeft) : left;
  return l + repeat(' ', COLS - l.length - right.length) + right;
}

/*
 * Three-column item row: ITEM NAME (left) | QTY (right) | PRICE (right)
 * Fixed widths that sum to exactly COLS=48:
 *   name = 30 chars  (left-aligned, wraps to next lines)
 *   qty  =  4 chars  (right-aligned)
 *   amt  = 14 chars  (right-aligned, fits Rs.99999.00)
 * Continuation lines indent by 2 spaces so wrapped text is visually grouped.
 */
const W_NAME = 30;
const W_QTY  =  4;
const W_AMT  = 14;  // 30+4+14 = 48

function billItemRow(name: string, qty: number, amt: string): string[] {
  // Wrap name into W_NAME-char segments
  const words = name.split(' ');
  const nameLines: string[] = [];
  let cur = '';
  for (const w of words) {
    const word = w.slice(0, W_NAME); // hard-truncate single words longer than column
    if (cur.length === 0) {
      cur = word;
    } else if (cur.length + 1 + word.length <= W_NAME) {
      cur += ' ' + word;
    } else {
      nameLines.push(cur);
      cur = word;
    }
  }
  if (cur) nameLines.push(cur);

  const rows: string[] = [];
  nameLines.forEach((seg, i) => {
    if (i === 0) {
      // First line carries qty and amount in fixed columns
      rows.push(seg.padEnd(W_NAME) + String(qty).padStart(W_QTY) + amt.padStart(W_AMT));
    } else {
      // Continuation: indent 2 spaces, qty+amt columns are blank spaces
      rows.push(('  ' + seg).padEnd(W_NAME) + repeat(' ', W_QTY + W_AMT));
    }
  });
  return rows;
}

function centerText(s: string): string {
  if (s.length >= COLS) return s.slice(0, COLS);
  const pad = Math.floor((COLS - s.length) / 2);
  return repeat(' ', pad) + s;
}

// ── Money formatter ──────────────────────────────────────────────────────────
function rs(paise: number): string {
  return RUPEE + (paise / 100).toFixed(2);
}

// ── Date/time helpers ────────────────────────────────────────────────────────
function istDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function istTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

// ── Command buffer ───────────────────────────────────────────────────────────
class Buf {
  private bytes: number[] = [];

  raw(cmds: number[]): this { this.bytes.push(...cmds); return this; }
  text(s: string):     this { this.bytes.push(...textBytes(s)); return this; }
  line(s = ''):        this { return this.text(s).raw([LF]); }

  alignLeft():   this { return this.raw(ALIGN_LEFT); }
  alignCenter(): this { return this.raw(ALIGN_CENTER); }
  alignRight():  this { return this.raw(ALIGN_RIGHT); }
  boldOn():      this { return this.raw(BOLD_ON); }
  boldOff():     this { return this.raw(BOLD_OFF); }
  doubleOn():    this { return this.raw(DOUBLE_ON); }
  doubleOff():   this { return this.raw(DOUBLE_OFF); }
  feed(n = 1):   this { return this.raw(feedLines(n)); }
  cut():         this { return this.raw(CUT_PARTIAL); }
  cutFull():     this { return this.raw(CUT_FULL); }

  toBase64(): string {
    const u8 = new Uint8Array(this.bytes);
    let bin = '';
    u8.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
}

// ── Public API ───────────────────────────────────────────────────────────────

export interface EscPosBillData {
  invoiceNumber: string;
  orderNumber: string;
  orderType: string;
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    variant: string;
    quantity: number;
    unitPricePaise: number;
    totalPaise: number;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  parcelChargePaise: number;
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
  gstinSnapshot?: string;
  createdAt: string;
}

export interface EscPosKotData {
  kotNumber: string;
  orderNumber: string;
  tableNumber?: number;
  orderType: string;
  items: Array<{
    name: string;
    variant: string;
    quantity: number;
    instructions?: string;
  }>;
  createdAt?: string;
  isAdditional?: boolean;
  waiterName?: string;
}

function orderTypeLabel(orderType: string, tableNumber?: number): string {
  if (tableNumber != null) return `Table T${String(tableNumber).padStart(2, '0')}`;
  switch (orderType) {
    case 'DINE_IN':  return 'Dine-in';
    case 'PARCEL':   return 'Parcel / Takeaway';
    case 'PARTY':    return 'Party Order';
    case 'DELIVERY': return 'Home Delivery';
    default:         return orderType;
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

export function buildBillEscPos(bill: EscPosBillData, isDuplicate = false): string {
  const buf = new Buf();
  const halfGst = bill.gstRatePercent / 2;

  buf.raw(INIT);

  // ── Header ────────────────────────────────────────────────────────────────
  buf.alignCenter()
     .boldOn().doubleOn()
     .line('ARIHANTA HOTEL')
     .doubleOff().boldOff()
     .boldOn().line('PURE VEG FAMILY RESTAURANT').boldOff()
     .line('Rly. Station Road, Opp. BPCL Pump,')
     .line('Raibag, Karnataka - 591317')
     .line('Ph: 9986593284');

  if (bill.gstinSnapshot) {
    buf.line(`GSTIN: ${bill.gstinSnapshot}`);
  }

  buf.alignLeft().line(dashedLine());

  // ── Bill title ────────────────────────────────────────────────────────────
  if (isDuplicate) {
    buf.alignCenter().boldOn().line('*** DUPLICATE COPY ***').boldOff();
  }
  buf.alignCenter().boldOn().line('CUSTOMER BILL').boldOff();
  buf.alignLeft().line(dashedLine());

  // ── Meta ──────────────────────────────────────────────────────────────────
  buf.alignLeft();
  buf.line(`Bill No     : ${bill.invoiceNumber}`);
  buf.line(`Order No    : ${bill.orderNumber}`);
  buf.line(`Date        : ${istDate(bill.createdAt)}`);
  buf.line(`Time        : ${istTime(bill.createdAt)}`);
  buf.line(`${(bill.tableNumber != null ? 'Table No' : 'Order Type').padEnd(12)}: ${orderTypeLabel(bill.orderType, bill.tableNumber)}`);
  if (bill.customerName)  buf.line(`Customer    : ${bill.customerName}`);
  if (bill.customerPhone) buf.line(`Phone       : ${bill.customerPhone}`);

  buf.line(dashedLine());

  // ── Items header ──────────────────────────────────────────────────────────
  buf.boldOn();
  buf.line(
    'ITEM'.padEnd(W_NAME) +
    'QTY'.padStart(W_QTY) +
    'AMOUNT'.padStart(W_AMT)
  );
  buf.boldOff();
  buf.line(dashedLine());

  // ── Items ─────────────────────────────────────────────────────────────────
  for (const item of bill.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})`
      : item.name;
    const rows = billItemRow(label, item.quantity, rs(item.totalPaise));
    rows.forEach(r => buf.line(r));
  }

  buf.line(dashedLine());

  // ── Summary ───────────────────────────────────────────────────────────────
  buf.line(twoCol('Subtotal', rs(bill.subtotalPaise)));
  if (bill.discountPaise > 0)
    buf.line(twoCol('Discount', '- ' + rs(bill.discountPaise)));
  if (bill.parcelChargePaise > 0)
    buf.line(twoCol('Parcel Charge', rs(bill.parcelChargePaise)));
  if (bill.cgstPaise > 0) {
    buf.line(twoCol(`CGST @${halfGst}%`, rs(bill.cgstPaise)));
    buf.line(twoCol(`SGST @${halfGst}%`, rs(bill.sgstPaise)));
  }
  if (bill.igstPaise > 0)
    buf.line(twoCol(`IGST @${bill.gstRatePercent}%`, rs(bill.igstPaise)));
  if (bill.roundOffPaise !== 0)
    buf.line(twoCol('Round Off', rs(bill.roundOffPaise)));

  // ── Grand total ───────────────────────────────────────────────────────────
  buf.line(dashedLine());
  // Bold-only (no doubleOn) so fixed-column layout is preserved at 48 chars
  buf.boldOn().line(twoCol('GRAND TOTAL', rs(bill.grandTotalPaise))).boldOff();
  buf.line(dashedLine());

  // ── Payment ───────────────────────────────────────────────────────────────
  const showMethod = bill.paymentMethod && bill.paymentMethod.toUpperCase() !== 'PENDING';
  if (showMethod)
    buf.line(twoCol('Payment Mode', paymentMethodLabel(bill.paymentMethod)));

  const statusLabel =
    bill.paymentStatus === 'PAID'    ? 'PAID' :
    bill.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'PENDING';
  buf.boldOn().line(twoCol('Status', statusLabel)).boldOff();

  if (bill.paidPaise > 0)
    buf.line(twoCol('Paid', rs(bill.paidPaise)));
  if (bill.balancePaise > 0)
    buf.boldOn().line(twoCol('Balance Due', rs(bill.balancePaise))).boldOff();

  buf.line(dashedLine());

  // ── Footer ────────────────────────────────────────────────────────────────
  buf.alignCenter()
     .boldOn().line('THANK YOU FOR VISITING!').boldOff()
     .line('Visit Again | Ph: 9986593284');

  // Feed and cut
  buf.feed(3).cut();

  return buf.toBase64();
}

export function buildKotEscPos(data: EscPosKotData): string {
  const buf = new Buf();
  const tableLabel = data.tableNumber
    ? `T${String(data.tableNumber).padStart(2, '0')}`
    : data.orderType === 'PARTY' ? 'Party' : 'Parcel';

  buf.raw(INIT);

  // ── Header ────────────────────────────────────────────────────────────────
  buf.alignCenter()
     .boldOn().doubleOn().line('ARIHANTA HOTEL').doubleOff().boldOff()
     .boldOn().line('PURE VEG FAMILY RESTAURANT').boldOff()
     .boldOn().line('KITCHEN ORDER TICKET').boldOff();

  buf.alignLeft().line(dashedLine());

  // ── Meta ──────────────────────────────────────────────────────────────────
  buf.line(`KOT No  : ${data.kotNumber}`);
  buf.line(`Order No: ${data.orderNumber}`);
  buf.line(`Table   : ${tableLabel}`);
  if (data.createdAt) {
    buf.line(`Date    : ${istDate(data.createdAt)}`);
    buf.line(`Time    : ${istTime(data.createdAt)}`);
  }
  if (data.waiterName) buf.line(`Waiter  : ${data.waiterName}`);

  buf.line(dashedLine());

  // ── Order type banner ─────────────────────────────────────────────────────
  buf.alignCenter().boldOn()
     .line(data.isAdditional ? 'ADDITIONAL ORDER' : 'NEW ORDER')
     .boldOff().alignLeft();

  buf.line(dashedLine());

  // ── Column header ─────────────────────────────────────────────────────────
  buf.boldOn()
     .line('ITEM'.padEnd(COLS - 6) + 'QTY'.padStart(6))
     .boldOff();
  buf.line(dashedLine());

  // ── Items ─────────────────────────────────────────────────────────────────
  const totalQty = data.items.reduce((s, i) => s + i.quantity, 0);

  for (const item of data.items) {
    const label = item.variant && item.variant !== 'FULL'
      ? `${item.name} (${item.variant})`
      : item.name;

    // Wrap label to (COLS-6) chars, qty on first line
    const maxW = COLS - 6;
    const words = label.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      if (!cur) { cur = w.slice(0, maxW); }
      else if (cur.length + 1 + w.length <= maxW) { cur += ' ' + w; }
      else { lines.push(cur); cur = w.slice(0, maxW); }
    }
    if (cur) lines.push(cur);

    buf.boldOn();
    lines.forEach((l, i) => {
      if (i === 0) {
        buf.line(l.padEnd(maxW) + String(item.quantity).padStart(6));
      } else {
        buf.line(l);
      }
    });
    buf.boldOff();

    if (item.instructions) {
      buf.line(`  ** ${item.instructions}`);
    }
  }

  buf.line(dashedLine());
  buf.boldOn().line(twoCol('Total Qty', String(totalQty))).boldOff();
  buf.line(dashedLine());

  buf.alignCenter().boldOn().line('*** KITCHEN COPY ***').boldOff();

  buf.feed(3).cut();

  return buf.toBase64();
}
