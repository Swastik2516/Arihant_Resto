import { Schema, model, Document, Types } from 'mongoose';

export type KotStatus = 'PENDING' | 'PREPARING' | 'READY' | 'SERVED';

export interface IKotItem {
  name: string;
  variant: string;
  quantity: number;
  instructions?: string;
}

export interface IKitchenOrder extends Document {
  kotNumber: string;
  orderId: Types.ObjectId;
  orderNumber: string;
  tableNumber?: number;
  orderType: string;
  items: IKotItem[];
  status: KotStatus;
  printedAt?: Date;
  reprintCount: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const KotItemSchema = new Schema<IKotItem>(
  {
    name:         { type: String, required: true },
    variant:      { type: String, default: 'FULL' },
    quantity:     { type: Number, required: true, min: 1 },
    instructions: { type: String },
  },
  { _id: false }
);

const KitchenOrderSchema = new Schema<IKitchenOrder>(
  {
    kotNumber:    { type: String, required: true, unique: true },
    orderId:      { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    orderNumber:  { type: String, required: true },
    tableNumber:  { type: Number },
    orderType:    { type: String, required: true },
    items:        { type: [KotItemSchema], required: true },
    status:       { type: String, enum: ['PENDING', 'PREPARING', 'READY', 'SERVED'], default: 'PENDING' },
    printedAt:    { type: Date },
    reprintCount: { type: Number, default: 0 },
    createdBy:    { type: Schema.Types.ObjectId, ref: 'Manager' },
  },
  { timestamps: true }
);

KitchenOrderSchema.index({ orderId: 1 });
KitchenOrderSchema.index({ status: 1, createdAt: -1 });

export const KitchenOrder = model<IKitchenOrder>('KitchenOrder', KitchenOrderSchema);
