import { Schema, model, Document } from 'mongoose';

export interface ICustomer extends Document {
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  notes?: string;
  totalOrders: number;
  totalSpentPaise: number;
  lastVisit?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name:            { type: String, required: true, trim: true },
    phone:           { type: String, required: true, unique: true, trim: true },
    email:           { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash:    { type: String, required: true, select: false },
    tokenVersion:    { type: Number, default: 0 },
    notes:           { type: String, trim: true },
    totalOrders:     { type: Number, default: 0, min: 0 },
    totalSpentPaise: { type: Number, default: 0, min: 0 },
    lastVisit:       { type: Date },
    isActive:        { type: Boolean, default: true },
  },
  { timestamps: true }
);

CustomerSchema.index({ name: 'text', phone: 'text' });
CustomerSchema.index({ phone: 1 }, { unique: true });
CustomerSchema.index({ email: 1 }, { unique: true });
CustomerSchema.index({ lastVisit: -1 });

export const Customer = model<ICustomer>('Customer', CustomerSchema);

