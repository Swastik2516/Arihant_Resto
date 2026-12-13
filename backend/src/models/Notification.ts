import { Schema, model, Document, Types } from 'mongoose';

export type NotificationType =
  | 'ORDER_PLACED' | 'ORDER_ACCEPTED' | 'ORDER_PREPARING'
  | 'ORDER_READY' | 'OUT_FOR_DELIVERY' | 'ORDER_DELIVERED'
  | 'ORDER_COMPLETED' | 'ORDER_REJECTED' | 'ORDER_CANCELLED';

export interface INotification extends Document {
  customerId: Types.ObjectId;
  onlineOrderId: Types.ObjectId;
  orderNumber: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    customerId:    { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    onlineOrderId: { type: Schema.Types.ObjectId, ref: 'OnlineOrder', required: true },
    orderNumber:   { type: String, required: true },
    type:          { type: String, enum: ['ORDER_PLACED','ORDER_ACCEPTED','ORDER_PREPARING','ORDER_READY','OUT_FOR_DELIVERY','ORDER_DELIVERED','ORDER_COMPLETED','ORDER_REJECTED','ORDER_CANCELLED'], required: true },
    title:         { type: String, required: true },
    message:       { type: String, required: true },
    isRead:        { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ customerId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ onlineOrderId: 1 });

export const Notification = model<INotification>('Notification', NotificationSchema);
