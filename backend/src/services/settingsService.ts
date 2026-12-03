import { RestaurantSettings, IRestaurantSettings } from '../models/RestaurantSettings';

export async function getOrCreateSettings(): Promise<IRestaurantSettings> {
  let settings = await RestaurantSettings.findOne();
  if (!settings) {
    settings = await RestaurantSettings.create({
      restaurantName: 'ARIHANT RESTO',
      logoUrl: '/arihant-logo.png',
      gstStatus: 'UNCONFIRMED',
      gstRatePercent: 0,
      taxMode: 'INCLUSIVE',
      isInterStateDefault: false,
      parcelChargePerItem: 0,
      parcelChargeEnabled: false,
      invoicePrefix: 'AR',
      invoiceFooter: 'Thank you for dining with us!',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      paperSize: 'A4',
      sections: ['Ground Floor'],
    });
  }
  return settings;
}

