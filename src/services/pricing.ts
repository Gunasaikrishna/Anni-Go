import { CartItem, PaymentMethod, PriceBreakup, PricingSettings } from '../types';

/**
 * AnniGo pricing model (admin-editable in Admin > Finance > Pricing & Commission).
 *
 * Example: vendor lists Biryani at ₹150
 *   customer item price = 150 + markup 8%          = ₹162
 *   + delivery fee (₹25 up to 2 km, then ₹6/km)    = ₹25
 *   + platform fee                                  = ₹3
 *   customer pays                                   = ₹190
 *   vendor gets   150 - commission (0% at launch)   = ₹150
 *   rider gets    ₹20 base + ₹5/km                   = ~₹30
 *   Razorpay fee  2% of 190 (online only)           = ₹3.80
 *   AnniGo profit = 12 + 25 + 3 - 30 - 3.80          = ₹6.20
 *
 * Raise markupPct / vendorCommissionPct as the business grows.
 */
export const DEFAULT_PRICING: PricingSettings = {
  markupPct: 8,
  vendorCommissionPct: 0,
  deliveryBaseFee: 25,
  deliveryBaseKm: 2,
  deliveryPerKm: 6,
  freeDeliveryAbove: 499,
  platformFee: 3,
  riderBasePay: 20,
  riderPerKm: 5,
  gatewayPct: 2,
  codEnabled: true,
  codLimit: 2000,
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export const customerPrice = (vendorPrice: number, s: PricingSettings) =>
  Math.round(vendorPrice * (1 + s.markupPct / 100));

export const deliveryFeeFor = (itemTotal: number, distanceKm: number, s: PricingSettings) => {
  if (itemTotal >= s.freeDeliveryAbove) return 0;
  const extraKm = Math.max(0, distanceKm - s.deliveryBaseKm);
  return Math.round(s.deliveryBaseFee + extraKm * s.deliveryPerKm);
};

export const riderPayoutFor = (distanceKm: number, s: PricingSettings) =>
  Math.round(s.riderBasePay + distanceKm * s.riderPerKm);

export function computePricing(
  items: Pick<CartItem, 'vendorPrice' | 'qty'>[],
  distanceKm: number,
  method: PaymentMethod,
  s: PricingSettings,
  discount = 0,
): PriceBreakup {
  const vendorItemTotal = items.reduce((a, i) => a + i.vendorPrice * i.qty, 0);
  const itemTotal = items.reduce((a, i) => a + customerPrice(i.vendorPrice, s) * i.qty, 0);
  const markup = itemTotal - vendorItemTotal;
  const vendorCommission = r2((vendorItemTotal * s.vendorCommissionPct) / 100);
  const vendorPayout = r2(vendorItemTotal - vendorCommission);
  const deliveryFee = deliveryFeeFor(itemTotal, distanceKm, s);
  const platformFee = s.platformFee;
  const total = Math.max(0, itemTotal + deliveryFee + platformFee - discount);
  const riderPayout = riderPayoutFor(distanceKm, s);
  const gatewayFee = method === 'razorpay' ? r2((total * s.gatewayPct) / 100) : 0;
  const platformProfit = r2(
    markup + vendorCommission + deliveryFee + platformFee - discount - riderPayout - gatewayFee,
  );
  return {
    itemTotal, vendorItemTotal, markup, vendorCommission, vendorPayout, deliveryFee,
    platformFee, discount, total, riderPayout, gatewayFee, platformProfit,
  };
}

/** Rough industry estimate used only for the admin comparison card. */
export const TYPICAL_AGGREGATOR = {
  label: 'Typical aggregator (est.)',
  vendorCommissionPct: 22,
  platformFee: 10,
  deliveryBaseFee: 35,
};

export const formatINR = (n: number, decimals = 0) =>
  '₹' +
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
