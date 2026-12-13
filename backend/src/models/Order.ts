import { Schema, model, Document, Types } from 'mongoose';

export type OrderType     = 'DINE_IN' | 'PARCEL' | 'PARTY';
export type OrderSource   = 'POS' | 'ONLINE';
export type OrderStatus   = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type Variant       = string;

export interface IOrderItem {
  _id?: Types.ObjectId;
  foodItemId: Types.ObjectId;
  name: string;           // snapshot
  itemCode: string;       // snapshot
  variant: Variant;
  unitPricePaise: number; // snapshot
  quantity: number;
  totalPaise: number;
  instructions?: string;
  kotSent: boolean;
  kotSentQty: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  orderType: OrderType;
  tableId?: Types.ObjectId;
  tableNumber?: number;
  customerId?: Types.ObjectId;
  customerName?: string;
  customerPhone?: string;
  items: IOrderItem[];
  subtotalPaise: number;
  discountPaise: number;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  parcelChargePaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  gstRatePercent: number;
  taxMode: string;
  gstStatusSnapshot: string;
  grandTotalPaise: number;
  roundOffPaise: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  cancelReason?: string;
  cancelledBy?: Types.ObjectId;
  cancelledAt?: Date;
  source: OrderSource;
  deliveryAddress?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    foodItemId:     { type: Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name:           { type: String, required: true },
    itemCode:       { type: String, required: true },
    variant:        { type: String, trim: true, default: 'FULL' },
    unitPricePaise: { type: Number, required: true },
    quantity:       { type: Number, required: true, min: 1 },
    totalPaise:     { type: Number, required: true },
    instructions:   { type: String, trim: true },
    kotSent:        { type: Boolean, default: false },
    kotSentQty:     { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber:       { type: String, required: true, unique: true },
    orderType:         { type: String, enum: ['DINE_IN', 'PARCEL', 'PARTY'], required: true },
    tableId:           { type: Schema.Types.ObjectId, ref: 'RestaurantTable' },
    tableNumber:       { type: Number },
    customerId:        { type: Schema.Types.ObjectId, ref: 'Customer' },
    customerName:      { type: String, trim: true },
    customerPhone:     { type: String, trim: true },
    items:             { type: [OrderItemSchema], default: [] },
    subtotalPaise:     { type: Number, default: 0 },
    discountPaise:     { type: Number, default: 0 },
    discountType:      { type: String, enum: ['PERCENT', 'FIXED'], default: 'FIXED' },
    discountValue:     { type: Number, default: 0 },
    parcelChargePaise: { type: Number, default: 0 },
    taxPaise:          { type: Number, default: 0 },
    cgstPaise:         { type: Number, default: 0 },
    sgstPaise:         { type: Number, default: 0 },
    igstPaise:         { type: Number, default: 0 },
    gstRatePercent:    { type: Number, default: 0 },
    taxMode:           { type: String, default: 'INCLUSIVE' },
    gstStatusSnapshot: { type: String, default: 'UNCONFIRMED' },
    grandTotalPaise:   { type: Number, default: 0 },
    roundOffPaise:     { type: Number, default: 0 },
    status:            { type: String, enum: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED'], default: 'PENDING' },
    paymentStatus:     { type: String, enum: ['UNPAID', 'PARTIAL', 'PAID'], default: 'UNPAID' },
    cancelReason:      { type: String },
    cancelledBy:       { type: Schema.Types.ObjectId, ref: 'Manager' },
    cancelledAt:       { type: Date },
    source:            { type: String, enum: ['POS', 'ONLINE'], default: 'POS' },
    deliveryAddress:   { type: String, trim: true },
    createdBy:         { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  },
  { timestamps: true }
);

OrderSchema.index({ orderNumber: 1 }, { unique: true });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ tableId: 1, status: 1 });
OrderSchema.index({ customerId: 1, createdAt: -1 });
OrderSchema.index({ createdAt: -1 });

export const Order = model<IOrder>('Order', OrderSchema);
