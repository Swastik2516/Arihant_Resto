import { Schema, model, Document, Types } from 'mongoose';

export type PaymentMethodType = 'CASH' | 'UPI' | 'CARD';
export type PaymentStatusType = 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REFUNDED';

export interface IPayment extends Document {
  billId: Types.ObjectId;
  invoiceNumber: string;
  method: PaymentMethodType;
  amountPaise: number;
  transactionRef?: string;
  receivedPaise?: number;   // for cash — amount tendered
  changePaise?: number;     // for cash — change returned
  status: PaymentStatusType;
  recordedBy: Types.ObjectId;
  confirmedBy?: Types.ObjectId;
  confirmedAt?: Date;
  refundedAmountPaise: number;
  refundReason?: string;
  refundRef?: string;
  refundedBy?: Types.ObjectId;
  refundedAt?: Date;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    billId:              { type: Schema.Types.ObjectId, ref: 'Bill', required: true },
    invoiceNumber:       { type: String, required: true },
    method:              { type: String, enum: ['CASH', 'UPI', 'CARD'], required: true },
    amountPaise:         { type: Number, required: true, min: 1 },
    transactionRef:      { type: String, trim: true },
    receivedPaise:       { type: Number },
    changePaise:         { type: Number },
    status:              { type: String, enum: ['PENDING', 'CONFIRMED', 'FAILED', 'REFUNDED'], default: 'CONFIRMED' },
    recordedBy:          { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
    confirmedBy:         { type: Schema.Types.ObjectId, ref: 'Manager' },
    confirmedAt:         { type: Date },
    refundedAmountPaise: { type: Number, default: 0 },
    refundReason:        { type: String },
    refundRef:           { type: String },
    refundedBy:          { type: Schema.Types.ObjectId, ref: 'Manager' },
    refundedAt:          { type: Date },
    idempotencyKey:      { type: String },
  },
  { timestamps: true }
);

PaymentSchema.index({ billId: 1 });
PaymentSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
PaymentSchema.index({ createdAt: -1 });
PaymentSchema.index({ method: 1, status: 1 });

export const Payment = model<IPayment>('Payment', PaymentSchema);
