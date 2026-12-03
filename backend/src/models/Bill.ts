import { Schema, model, Document, Types } from 'mongoose';

// ── Invoice Counter ───────────────────────────────────────────────────────────
export interface IInvoiceCounter extends Document {
  financialYear: string;
  prefix: string;
  lastNumber: number;
}

const InvoiceCounterSchema = new Schema<IInvoiceCounter>({
  financialYear: { type: String, required: true },
  prefix:        { type: String, required: true },
  lastNumber:    { type: Number, default: 0 },
});
InvoiceCounterSchema.index({ financialYear: 1, prefix: 1 }, { unique: true });
export const InvoiceCounter = model<IInvoiceCounter>('InvoiceCounter', InvoiceCounterSchema);

// ── Bill ─────────────────────────────────────────────────────────────────────
export type BillStatus    = 'DRAFT' | 'FINAL' | 'CANCELLED' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'MIXED' | 'PENDING';

export interface IBillItem {
  name: string;
  itemCode: string;
  variant: string;
  quantity: number;
  unitPricePaise: number;
  totalPaise: number;
}

export interface IBill extends Document {
  invoiceNumber: string;
  financialYear: string;
  orderId: Types.ObjectId;
  orderNumber: string;
  orderType: string;
  tableNumber?: number;
  customerId?: Types.ObjectId;
  customerName?: string;
  customerPhone?: string;
  items: IBillItem[];
  subtotalPaise: number;
  discountPaise: number;
  parcelChargePaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  gstRatePercent: number;
  taxMode: string;
  gstStatusSnapshot: string;
  gstinSnapshot?: string;
  isInterState: boolean;
  roundOffPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  balancePaise: number;
  refundedPaise: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  transactionRef?: string;
  status: BillStatus;
  isSplit: boolean;
  splitLabel?: string;
  idempotencyKey?: string;
  reprintCount: number;
  finalizedAt?: Date;
  cancelReason?: string;
  cancelledBy?: Types.ObjectId;
  cancelledAt?: Date;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BillItemSchema = new Schema<IBillItem>(
  {
    name:           { type: String, required: true },
    itemCode:       { type: String, required: true },
    variant:        { type: String, default: 'FULL' },
    quantity:       { type: Number, required: true },
    unitPricePaise: { type: Number, required: true },
    totalPaise:     { type: Number, required: true },
  },
  { _id: false }
);

const BillSchema = new Schema<IBill>(
  {
    invoiceNumber:     { type: String, required: true, unique: true },
    financialYear:     { type: String, required: true },
    orderId:           { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    orderNumber:       { type: String, required: true },
    orderType:         { type: String, required: true },
    tableNumber:       { type: Number },
    customerId:        { type: Schema.Types.ObjectId, ref: 'Customer' },
    customerName:      { type: String },
    customerPhone:     { type: String },
    items:             { type: [BillItemSchema], required: true },
    subtotalPaise:     { type: Number, required: true },
    discountPaise:     { type: Number, default: 0 },
    parcelChargePaise: { type: Number, default: 0 },
    taxPaise:          { type: Number, default: 0 },
    cgstPaise:         { type: Number, default: 0 },
    sgstPaise:         { type: Number, default: 0 },
    igstPaise:         { type: Number, default: 0 },
    gstRatePercent:    { type: Number, default: 0 },
    taxMode:           { type: String, default: 'INCLUSIVE' },
    gstStatusSnapshot: { type: String, default: 'UNCONFIRMED' },
    gstinSnapshot:     { type: String },
    isInterState:      { type: Boolean, default: false },
    roundOffPaise:     { type: Number, default: 0 },
    grandTotalPaise:   { type: Number, required: true },
    paidPaise:         { type: Number, default: 0 },
    balancePaise:      { type: Number, default: 0 },
    refundedPaise:     { type: Number, default: 0 },
    paymentMethod:     { type: String, enum: ['CASH', 'UPI', 'CARD', 'MIXED', 'PENDING'], default: 'PENDING' },
    paymentStatus:     { type: String, enum: ['UNPAID', 'PARTIAL', 'PAID'], default: 'UNPAID' },
    transactionRef:    { type: String },
    status:            { type: String, enum: ['DRAFT', 'FINAL', 'CANCELLED', 'REFUNDED'], default: 'FINAL' },
    isSplit:           { type: Boolean, default: false },
    splitLabel:        { type: String },
    idempotencyKey:    { type: String },
    reprintCount:      { type: Number, default: 0 },
    finalizedAt:       { type: Date },
    cancelReason:      { type: String },
    cancelledBy:       { type: Schema.Types.ObjectId, ref: 'Manager' },
    cancelledAt:       { type: Date },
    createdBy:         { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  },
  { timestamps: true }
);

BillSchema.index({ invoiceNumber: 1 }, { unique: true });
BillSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
BillSchema.index({ orderId: 1 });
BillSchema.index({ customerId: 1 });
BillSchema.index({ createdAt: -1 });
BillSchema.index({ paymentStatus: 1, status: 1 });

export const Bill = model<IBill>('Bill', BillSchema);
