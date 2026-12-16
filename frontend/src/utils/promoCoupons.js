export const PROMO_COUPONS = [
  {
    code: 'WELCOME10',
    label: 'WELCOME10 · 10% off (up to ₹2,000)',
    description: '10% off base space rental, up to ₹2,000',
  },
  {
    code: 'FESTIVE500',
    label: 'FESTIVE500 · Flat ₹500 off',
    description: 'Flat ₹500 off Function Hall bookings above ₹10,000',
  },
  {
    code: 'CORP15',
    label: 'CORP15 · 15% off (5+ seats)',
    description: '15% off Co-Working team bookings for 5+ seats',
  },
];

export function evaluatePromoCoupon(rawCode, { baseAmount = 0, category = '', seats = 1 } = {}) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, discount: 0, error: 'Please enter a promo code.' };
  }

  if (code === 'WELCOME10') {
    const discount = Math.min(2000, Math.round(baseAmount * 0.1));
    return {
      valid: true,
      code,
      discount,
      message: `WELCOME10 applied! You saved ₹${discount.toLocaleString('en-IN')}.`,
    };
  }

  if (code === 'FESTIVE500') {
    if (category !== 'Function Hall') {
      return {
        valid: false,
        discount: 0,
        error: 'FESTIVE500 is valid only for Function Hall bookings.',
      };
    }
    if (baseAmount <= 10000) {
      return {
        valid: false,
        discount: 0,
        error: 'FESTIVE500 requires a Function Hall booking above ₹10,000.',
      };
    }
    return {
      valid: true,
      code,
      discount: 500,
      message: 'FESTIVE500 applied! Flat ₹500 off your Function Hall booking.',
    };
  }

  if (code === 'CORP15') {
    if (category !== 'Co-Working') {
      return {
        valid: false,
        discount: 0,
        error: 'CORP15 is valid only for Co-Working team bookings.',
      };
    }
    if (Number(seats) < 5) {
      return {
        valid: false,
        discount: 0,
        error: 'CORP15 requires a Co-Working booking with 5 or more seats.',
      };
    }
    const discount = Math.round(baseAmount * 0.15);
    return {
      valid: true,
      code,
      discount,
      message: `CORP15 applied! 15% team discount (₹${discount.toLocaleString('en-IN')}) applied.`,
    };
  }

  return {
    valid: false,
    discount: 0,
    error: `Invalid promo code "${code}". Try WELCOME10, FESTIVE500, or CORP15.`,
  };
}
