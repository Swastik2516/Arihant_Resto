import { Schema, model, Document, Types } from 'mongoose';

export type OnlineOrderType    = 'HOME_DELIVERY' | 'TAKEAWAY' | 'DINE_IN';
export type OnlineOrderStatus  =
  | 'PENDING' | 'ACCEPTED' | 'PREPARING' | 'READY'
  | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'COMPLETED'
  | 'REJECTED' | 'CANCELLED';
export type OnlinePaymentMethod = 'CASH_ON_DELIVERY' | 'PAY_AT_RESTAURANT' | 'UPI_ON_DELIVERY';
export type OnlinePaymentStatus = 'UNPAID' | 'PAID' | 'FAILED';

export interface IOnlineOrderItem {
  foodItemId: Types.ObjectId;
  name: string;
  itemCode: string;
  variant: string;
  unitPricePaise: number;
  quantity: number;
  totalPaise: number;
}

export interface IOnlineDeliveryAddress {
  recipientName: string;
  contactNumber: string;
  flatHouseNo: string;
  streetArea: string;
  landmark?: string;
  villageCity: string;
  district: string;
  state: string;
  pinCode: string;
  additionalInstructions?: string;
  latitude?: number;
  longitude?: number;
  googleMapsLink?: string;
}

export interface IOnlineOrder extends Document {
  orderNumber: string;
  customerId: Types.ObjectId;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  orderType: OnlineOrderType;
  items: IOnlineOrderItem[];
  deliveryAddress?: IOnlineDeliveryAddress;
  subtotalPaise: number;
  discountPaise: number;
  deliveryChargePaise: number;
  deliveryDistanceKm?: number;
  deliveryDurationMinutes?: number;
  deliveryPricingSnapshot?: string; // JSON snapshot of pricing config at order time
  deliveryChargeOverridden?: boolean;
  deliveryChargeOverrideReason?: string;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  gstRatePercent: number;
  gstStatusSnapshot: string;
  grandTotalPaise: number;
  paymentMethod: OnlinePaymentMethod;
  paymentStatus: OnlinePaymentStatus;
  status: OnlineOrderStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  managerId?: Types.ObjectId;
  linkedOrderId?: Types.ObjectId;
  linkedBillId?: Types.ObjectId;
  placedAt: Date;
  acceptedAt?: Date;
  readyAt?: Date;
  deliveredAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OnlineOrderItemSchema = new Schema<IOnlineOrderItem>(
  {
    foodItemId:     { type: Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name:           { type: String, required: true },
    itemCode:       { type: String, required: true },
    variant:        { type: String, default: 'FULL' },
    unitPricePaise: { type: Number, required: true },
    quantity:       { type: Number, required: true, min: 1 },
    totalPaise:     { type: Number, required: true },
  },
  { _id: true }
);

const DeliveryAddressEmbedSchema = new Schema<IOnlineDeliveryAddress>(
  {
    recipientName:          { type: String, required: true },
    contactNumber:          { type: String, required: true },
    flatHouseNo:            { type: String, required: true },
    streetArea:             { type: String, required: true },
    landmark:               { type: String },
    villageCity:            { type: String, required: true },
    district:               { type: String, required: true },
    state:                  { type: String, required: true },
    pinCode:                { type: String, required: true },
    additionalInstructions: { type: String },
    latitude:               { type: Number },
    longitude:              { type: Number },
    googleMapsLink:         { type: String },
  },
  { _id: false }
);

const OnlineOrderSchema = new Schema<IOnlineOrder>(
  {
    orderNumber:       { type: String, required: true, unique: true },
    customerId:        { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName:      { type: String, required: true },
    customerPhone:     { type: String, required: true },
    customerEmail:     { type: String },
    orderType:         { type: String, enum: ['HOME_DELIVERY','TAKEAWAY','DINE_IN'], required: true },
    items:             { type: [OnlineOrderItemSchema], required: true },
    deliveryAddress:   { type: DeliveryAddressEmbedSchema },
    subtotalPaise:     { type: Number, default: 0 },
    discountPaise:     { type: Number, default: 0 },
    deliveryChargePaise: { type: Number, default: 0 },
    deliveryDistanceKm:  { type: Number },
    deliveryDurationMinutes: { type: Number },
    deliveryPricingSnapshot: { type: String },
    deliveryChargeOverridden: { type: Boolean, default: false },
    deliveryChargeOverrideReason: { type: String },
    taxPaise:          { type: Number, default: 0 },
    cgstPaise:         { type: Number, default: 0 },
    sgstPaise:         { type: Number, default: 0 },
    gstRatePercent:    { type: Number, default: 0 },
    gstStatusSnapshot: { type: String, default: 'UNCONFIRMED' },
    grandTotalPaise:   { type: Number, required: true },
    paymentMethod:     { type: String, enum: ['CASH_ON_DELIVERY','PAY_AT_RESTAURANT','UPI_ON_DELIVERY'], required: true },
    paymentStatus:     { type: String, enum: ['UNPAID','PAID','FAILED'], default: 'UNPAID' },
    status:            { type: String, enum: ['PENDING','ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','DELIVERED','COMPLETED','REJECTED','CANCELLED'], default: 'PENDING' },
    rejectionReason:   { type: String },
    cancellationReason:{ type: String },
    managerId:         { type: Schema.Types.ObjectId, ref: 'Manager' },
    linkedOrderId:     { type: Schema.Types.ObjectId, ref: 'Order' },
    linkedBillId:      { type: Schema.Types.ObjectId, ref: 'Bill' },
    placedAt:          { type: Date, default: Date.now },
    acceptedAt:        { type: Date },
    readyAt:           { type: Date },
    deliveredAt:       { type: Date },
    completedAt:       { type: Date },
  },
  { timestamps: true }
);

OnlineOrderSchema.index({ orderNumber: 1 }, { unique: true });
OnlineOrderSchema.index({ customerId: 1, createdAt: -1 });
OnlineOrderSchema.index({ status: 1, createdAt: -1 });
OnlineOrderSchema.index({ createdAt: -1 });

export const OnlineOrder = model<IOnlineOrder>('OnlineOrder', OnlineOrderSchema);
