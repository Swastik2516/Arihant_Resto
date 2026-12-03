import { Schema, model, Document, Types } from 'mongoose';

export interface IExpenseCategory extends Document {
  name: string;
  isActive: boolean;
  createdAt: Date;
}

const ExpenseCategorySchema = new Schema<IExpenseCategory>(
  {
    name:     { type: String, required: true, unique: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ExpenseCategory = model<IExpenseCategory>('ExpenseCategory', ExpenseCategorySchema);

// ── Expense ───────────────────────────────────────────────────────────────────
export interface IExpense extends Document {
  title: string;
  categoryId: Types.ObjectId;
  amountPaise: number;
  date: Date;
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'OTHER';
  description?: string;
  receiptRef?: string;
  isCancelled: boolean;
  cancelReason?: string;
  cancelledBy?: Types.ObjectId;
  cancelledAt?: Date;
  recordedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    title:         { type: String, required: true, trim: true },
    categoryId:    { type: Schema.Types.ObjectId, ref: 'ExpenseCategory', required: true },
    amountPaise:   { type: Number, required: true, min: 1 },
    date:          { type: Date, required: true },
    paymentMethod: { type: String, enum: ['CASH', 'UPI', 'CARD', 'OTHER'], default: 'CASH' },
    description:   { type: String, trim: true },
    receiptRef:    { type: String, trim: true },
    isCancelled:   { type: Boolean, default: false },
    cancelReason:  { type: String },
    cancelledBy:   { type: Schema.Types.ObjectId, ref: 'Manager' },
    cancelledAt:   { type: Date },
    recordedBy:    { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  },
  { timestamps: true }
);

ExpenseSchema.index({ date: -1 });
ExpenseSchema.index({ categoryId: 1 });
ExpenseSchema.index({ isCancelled: 1, date: -1 });

export const Expense = model<IExpense>('Expense', ExpenseSchema);
