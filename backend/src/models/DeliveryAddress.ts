import { Schema, model, Document, Types } from 'mongoose';

export interface IDeliveryAddress extends Document {
  customerId: Types.ObjectId;
  label?: string;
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
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DeliveryAddressSchema = new Schema<IDeliveryAddress>(
  {
    customerId:              { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    label:                   { type: String, trim: true, maxlength: 60 },
    recipientName:           { type: String, required: true, trim: true, maxlength: 120 },
    contactNumber:           { type: String, required: true, trim: true, maxlength: 20 },
    flatHouseNo:             { type: String, required: true, trim: true, maxlength: 100 },
    streetArea:              { type: String, required: true, trim: true, maxlength: 200 },
    landmark:                { type: String, trim: true, maxlength: 200 },
    villageCity:             { type: String, required: true, trim: true, maxlength: 100 },
    district:                { type: String, required: true, trim: true, maxlength: 100 },
    state:                   { type: String, required: true, trim: true, maxlength: 100 },
    pinCode:                 { type: String, required: true, trim: true, maxlength: 10 },
    additionalInstructions:  { type: String, trim: true, maxlength: 500 },
    latitude:                { type: Number },
    longitude:               { type: Number },
    googleMapsLink:          { type: String, trim: true, maxlength: 500 },
    isDefault:               { type: Boolean, default: false },
    isActive:                { type: Boolean, default: true },
  },
  { timestamps: true }
);

DeliveryAddressSchema.index({ customerId: 1, isActive: 1 });
DeliveryAddressSchema.index({ customerId: 1, isDefault: 1 });

export const DeliveryAddress = model<IDeliveryAddress>('DeliveryAddress', DeliveryAddressSchema);
