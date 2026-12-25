import { Schema, model, Document } from 'mongoose';

export type GstStatus = 'UNCONFIRMED' | 'REGISTERED' | 'NOT_REGISTERED';
export type TaxMode   = 'INCLUSIVE' | 'EXCLUSIVE';

export interface IRestaurantSettings extends Document {
  restaurantName: string;
  logoUrl: string;
  tagline?: string;
  address?: string;
  phone1?: string;
  phone2?: string;
  email?: string;
  gstStatus: GstStatus;
  gstin?: string;
  gstRatePercent: number;
  taxMode: TaxMode;
  isInterStateDefault: boolean;
  parcelChargePerItem: number;   // paise
  parcelChargeEnabled: boolean;
  upiId?: string;
  upiMerchantName?: string;
  onlineOrderingEnabled: boolean;
  deliveryEnabled: boolean;
  takeawayEnabled: boolean;
  dineInOnlineEnabled: boolean;
  // Legacy flat charge (kept for backward compat)
  deliveryChargePaise: number;
  freeDeliveryAbovePaise: number;
  minimumOrderPaise: number;
  paymentMethodCOD: boolean;
  paymentMethodPayAtRestaurant: boolean;
  paymentMethodUPIOnDelivery: boolean;
  // Distance-based delivery
  restaurantLatitude?: number;
  restaurantLongitude?: number;
  deliveryPricingModel: 'SLAB' | 'PER_KM';
  deliveryBaseChargePaise: number;
  deliveryBaseKm: number;
  deliveryPerKmChargePaise: number;
  deliveryMaxDistanceKm: number;
  deliverySlabs: Array<{ upToKm: number; chargePaise: number }>;
  freeDeliveryEnabled: boolean;
  freeDeliveryMaxDistanceKm: number;
  invoicePrefix: string;
  invoiceFooter: string;
  currency: string;
  timezone: string;
  paperSize: string;
  sections: string[];
  openingTime?: string;
  closingTime?: string;
  // Printer
  printerName: string;
  paperWidthMm: number;
  kotCopies: number;
  billCopies: number;
  updatedAt: Date;
}

const SettingsSchema = new Schema<IRestaurantSettings>(
  {
    restaurantName:      { type: String, default: 'HOTEL ARIHANT' },
    logoUrl:             { type: String, default: '/arihant-logo.png' },
    tagline:             { type: String, default: '' },
    address:             { type: String, default: '' },
    phone1:              { type: String, default: '' },
    phone2:              { type: String, default: '' },
    email:               { type: String, default: '' },
    gstStatus:           { type: String, enum: ['UNCONFIRMED', 'REGISTERED', 'NOT_REGISTERED'], default: 'UNCONFIRMED' },
    gstin:               { type: String, default: '' },
    gstRatePercent:      { type: Number, default: 0, min: 0, max: 28 },
    taxMode:             { type: String, enum: ['INCLUSIVE', 'EXCLUSIVE'], default: 'INCLUSIVE' },
    isInterStateDefault: { type: Boolean, default: false },
    parcelChargePerItem: { type: Number, default: 0, min: 0 },
    parcelChargeEnabled: { type: Boolean, default: false },
    upiId:               { type: String, default: '' },
    upiMerchantName:     { type: String, default: '' },
    onlineOrderingEnabled:      { type: Boolean, default: true },
    deliveryEnabled:            { type: Boolean, default: true },
    takeawayEnabled:            { type: Boolean, default: true },
    dineInOnlineEnabled:        { type: Boolean, default: false },
    deliveryChargePaise:        { type: Number, default: 0, min: 0 },
    freeDeliveryAbovePaise:     { type: Number, default: 0, min: 0 },
    minimumOrderPaise:          { type: Number, default: 0, min: 0 },
    paymentMethodCOD:           { type: Boolean, default: true },
    paymentMethodPayAtRestaurant: { type: Boolean, default: true },
    paymentMethodUPIOnDelivery: { type: Boolean, default: true },
    // Distance-based delivery
    restaurantLatitude:         { type: Number, default: 16.4678 },
    restaurantLongitude:        { type: Number, default: 74.7659 },
    deliveryPricingModel:       { type: String, enum: ['SLAB', 'PER_KM'], default: 'SLAB' },
    deliveryBaseChargePaise:    { type: Number, default: 2000, min: 0 },
    deliveryBaseKm:             { type: Number, default: 2, min: 0 },
    deliveryPerKmChargePaise:   { type: Number, default: 500, min: 0 },
    deliveryMaxDistanceKm:      { type: Number, default: 10, min: 1 },
    deliverySlabs: {
      type: [{ upToKm: { type: Number, required: true }, chargePaise: { type: Number, required: true } }],
      default: [
        { upToKm: 2,  chargePaise: 2000 },
        { upToKm: 4,  chargePaise: 3000 },
        { upToKm: 6,  chargePaise: 4000 },
        { upToKm: 8,  chargePaise: 5000 },
        { upToKm: 10, chargePaise: 6000 },
      ],
    },
    freeDeliveryEnabled:        { type: Boolean, default: false },
    freeDeliveryMaxDistanceKm:  { type: Number, default: 2, min: 0 },
    invoicePrefix:       { type: String, default: 'AR' },
    invoiceFooter:       { type: String, default: 'Thank you for dining with us!' },
    currency:            { type: String, default: 'INR' },
    timezone:            { type: String, default: 'Asia/Kolkata' },
    paperSize:           { type: String, default: 'A4' },
    sections:            { type: [String], default: ['Ground Floor'] },
    openingTime:         { type: String, default: '' },
    closingTime:         { type: String, default: '' },
    printerName:         { type: String, default: '' },
    paperWidthMm:        { type: Number, default: 80 },
    kotCopies:           { type: Number, default: 1, min: 1, max: 5 },
    billCopies:          { type: Number, default: 1, min: 1, max: 5 },
  },
  { timestamps: true }
);

export const RestaurantSettings = model<IRestaurantSettings>('RestaurantSettings', SettingsSchema);
