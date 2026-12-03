import {
  addExclusiveGST,
  extractInclusiveGST,
  roundOff,
  splitGST,
} from '../utils/money';
import { GstStatus, TaxMode } from '../models/RestaurantSettings';
import { OrderType } from '../models/Order';

export interface TaxSettingsInput {
  gstStatus: GstStatus;
  gstRatePercent: number;
  taxMode: TaxMode;
  isInterStateDefault?: boolean;
  parcelChargeEnabled: boolean;
  parcelChargePerItem: number; // paise per dish
}

export interface CalcItemInput {
  unitPricePaise: number;
  quantity: number;
}

export interface CalcOrderInput {
  items: CalcItemInput[];
  orderType: OrderType;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number; // percent (0-100) or paise (>= 0)
  settings: TaxSettingsInput;
  isInterState?: boolean;
}

export interface CalcOrderResult {
  subtotalPaise: number;
  discountPaise: number;
  parcelChargePaise: number;
  taxableAmountPaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  gstRatePercent: number;
  taxMode: TaxMode;
  gstStatusSnapshot: GstStatus;
  gstApplied: boolean;
  roundOffPaise: number;
  grandTotalPaise: number;
}

/**
 * Pure server-side calculation for order/bill totals, discounts, parcel charges,
 * inclusive/exclusive GST, and rupee rounding.
 */
export function calculateOrderFinancials(input: CalcOrderInput): CalcOrderResult {
  const subtotalPaise = input.items.reduce(
    (sum, item) => sum + Math.round(item.unitPricePaise) * Math.round(item.quantity),
    0
  );

  const totalQty = input.items.reduce((sum, item) => sum + Math.round(item.quantity), 0);

  let discountPaise = 0;
  if (input.discountType === 'PERCENT') {
    const pct = Math.min(100, Math.max(0, Number(input.discountValue) || 0));
    discountPaise = Math.round((subtotalPaise * pct) / 100);
  } else {
    const fixed = Math.max(0, Math.round(Number(input.discountValue) || 0));
    discountPaise = Math.min(subtotalPaise, fixed);
  }

  const parcelChargePaise =
    input.orderType === 'PARCEL' &&
    input.settings.parcelChargeEnabled &&
    input.settings.parcelChargePerItem > 0
      ? totalQty * Math.round(input.settings.parcelChargePerItem)
      : 0;

  const netBeforeTax = Math.max(0, subtotalPaise - discountPaise) + parcelChargePaise;

  const gstApplied =
    input.settings.gstStatus === 'REGISTERED' && input.settings.gstRatePercent > 0;

  let taxPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let taxableAmountPaise = netBeforeTax;
  let rawGrandTotalPaise = netBeforeTax;
  const effectiveRate = gstApplied ? input.settings.gstRatePercent : 0;

  if (gstApplied) {
    if (input.settings.taxMode === 'INCLUSIVE') {
      const extracted = extractInclusiveGST(netBeforeTax, effectiveRate);
      taxPaise = extracted.taxPaise;
      taxableAmountPaise = extracted.basePaise;
      rawGrandTotalPaise = netBeforeTax;
    } else {
      const added = addExclusiveGST(netBeforeTax, effectiveRate);
      taxPaise = added.taxPaise;
      taxableAmountPaise = netBeforeTax;
      rawGrandTotalPaise = added.totalPaise;
    }

    const interState = input.isInterState ?? input.settings.isInterStateDefault ?? false;
    if (interState) {
      igstPaise = taxPaise;
    } else {
      const split = splitGST(taxPaise);
      cgstPaise = split.cgstPaise;
      sgstPaise = split.sgstPaise;
    }
  }

  const grandTotalPaise = roundOff(rawGrandTotalPaise);
  const roundOffPaise = grandTotalPaise - rawGrandTotalPaise;

  return {
    subtotalPaise,
    discountPaise,
    parcelChargePaise,
    taxableAmountPaise,
    taxPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    gstRatePercent: effectiveRate,
    taxMode: input.settings.taxMode,
    gstStatusSnapshot: input.settings.gstStatus,
    gstApplied,
    roundOffPaise,
    grandTotalPaise,
  };
}

