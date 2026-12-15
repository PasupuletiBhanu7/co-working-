import { GST_RATE, SPACE_CATEGORIES } from './constants.js';

/**
 * Compute GST-inclusive pricing and advance/full split.
 * Matches frontend PriceBreakdown.jsx and CheckoutPage.jsx:
 *   subtotal = max(0, baseAmount + addOnsTotal - discount)
 *   gstAmount = round(subtotal * 0.18)
 *   totalAmount = subtotal + gstAmount
 *   advancePercent = Function Hall ? 50 : 100
 */
export function calculateBookingFinancials({
  category,
  baseAmount = 0,
  addOnsAmount = 0,
  discountAmount = 0,
  totalAmountOverride = null,
}) {
  const safeBase = Math.max(0, Number(baseAmount) || 0);
  const safeAddOns = Math.max(0, Number(addOnsAmount) || 0);
  const safeDiscount = Math.max(0, Number(discountAmount) || 0);

  let subtotal;
  let gstAmount;
  let totalAmount;

  if (totalAmountOverride != null && Number(totalAmountOverride) > 0 && safeBase === 0 && safeAddOns === 0) {
    totalAmount = Math.round(Number(totalAmountOverride));
    subtotal = Math.round(totalAmount / (1 + GST_RATE));
    gstAmount = totalAmount - subtotal;
  } else {
    subtotal = Math.max(0, safeBase + safeAddOns - safeDiscount);
    gstAmount = Math.round(subtotal * GST_RATE);
    totalAmount = subtotal + gstAmount;
  }

  const advancePercent = category === SPACE_CATEGORIES.FUNCTION_HALL ? 50 : 100;
  const advanceAmount = Math.round((totalAmount * advancePercent) / 100);
  const remainingAmount = totalAmount - advanceAmount;

  return {
    baseAmount: safeBase || subtotal,
    addOnsAmount: safeAddOns,
    discountAmount: safeDiscount,
    subtotal,
    gstRate: GST_RATE,
    gstAmount,
    totalAmount,
    advancePercent,
    advanceAmount,
    remainingAmount,
  };
}
