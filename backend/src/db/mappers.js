import { db } from './database.js';

function parseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function toPublicUser(row) {
  if (!row) return null;
  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    avatar: row.avatar,
  };
  if (row.company) user.company = row.company;
  if (row.property_id) user.propertyId = row.property_id;
  if (row.property_name) user.propertyName = row.property_name;
  return user;
}

export function toSpaceDto(row) {
  if (!row) return null;
  const packages = db
    .prepare('SELECT id, name, price, duration_hours AS durationHours, description FROM space_packages WHERE space_id = ? ORDER BY id ASC')
    .all(row.id)
    .map((pkg) => ({
      name: pkg.name,
      price: pkg.price,
      ...(pkg.durationHours != null ? { durationHours: pkg.durationHours } : {}),
      ...(pkg.description ? { description: pkg.description } : {}),
    }));

  const optionalAddOns = db
    .prepare('SELECT id, name, price, unit FROM space_addons WHERE space_id = ? ORDER BY id ASC')
    .all(row.id)
    .map((addon) => ({
      name: addon.name,
      price: addon.price,
      unit: addon.unit,
    }));

  const blockedDates = db
    .prepare('SELECT id, blocked_date AS date, time_slot AS timeSlot, reason FROM blocked_dates WHERE space_id = ? ORDER BY blocked_date ASC')
    .all(row.id);

  const pricing = {
    ...(row.pricing_hourly != null ? { hourly: row.pricing_hourly } : {}),
    ...(row.pricing_daily != null ? { daily: row.pricing_daily } : {}),
    ...(row.pricing_weekly != null ? { weekly: row.pricing_weekly } : {}),
    ...(row.pricing_monthly != null ? { monthly: row.pricing_monthly } : {}),
    ...(packages.length > 0 ? { packages } : {}),
    currency: row.currency || 'INR',
  };

  const space = {
    id: row.id,
    propertyId: row.property_id,
    propertyName: row.property_name,
    category: row.category,
    subType: row.sub_type,
    name: row.name,
    city: row.city,
    address: row.address,
    description: row.description || '',
    capacity: row.capacity,
    operatingHours: row.operating_hours,
    images: parseJson(row.images_json, []),
    pricing,
    amenities: parseJson(row.amenities_json, []),
    includedItems: parseJson(row.included_items_json, []),
    optionalAddOns,
    rules: parseJson(row.rules_json, []),
    blockedDates,
    status: row.status,
    rating: row.rating,
  };

  const coworkingDetails = parseJson(row.coworking_details_json, null);
  if (coworkingDetails) space.coworkingDetails = coworkingDetails;

  const functionHallDetails = parseJson(row.function_hall_details_json, null);
  if (functionHallDetails) space.functionHallDetails = functionHallDetails;

  return space;
}

export function toBookingDto(row) {
  if (!row) return null;
  const booking = {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name || row.user_name || '',
    customerEmail: row.customer_email || row.user_email || '',
    customerPhone: row.customer_phone || row.user_phone || '',
    organizationOrEventName: row.organization_event_name || '',
    specialRequests: row.special_requests || '',
    spaceId: row.space_id,
    spaceName: row.space_name || row.joined_space_name || '',
    propertyId: row.property_id,
    propertyName: row.joined_property_name || '',
    category: row.category,
    subType: row.sub_type,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    timeSlot: row.time_slot,
    baseAmount: row.base_amount,
    addOnsAmount: row.addons_amount,
    discountAmount: row.discount_amount,
    gstAmount: row.gst_amount,
    totalAmount: row.total_amount,
    securityDeposit: row.security_deposit ?? (row.category === 'Function Hall' ? 25000 : 0),
    depositStatus: row.deposit_status || (row.category === 'Function Hall' ? 'Held' : 'Not Applicable'),
    depositRefundNotes: row.deposit_refund_notes || '',
    currency: row.currency || 'INR',
    createdAt: row.created_at,
  };

  const cwFields = parseJson(row.coworking_fields_json, null);
  if (cwFields) booking.coworkingFields = cwFields;

  const fhFields = parseJson(row.function_hall_fields_json, null);
  if (fhFields) booking.functionHallFields = fhFields;

  if (row.hold_id) booking.holdId = row.hold_id;
  if (row.rejection_reason) booking.rejectionReason = row.rejection_reason;

  return booking;
}

export function toPaymentDto(row) {
  if (!row) return null;
  const payment = {
    id: row.id,
    bookingId: row.booking_id,
    amount: row.amount,
    currency: row.currency || 'INR',
    method: row.method,
    paymentType: row.payment_type,
    status: row.status,
    breakdown: {
      baseAmount: row.base_amount,
      gstRate: row.gst_rate,
      gstAmount: row.gst_amount,
      totalBookingAmount: row.total_booking_amount,
      advancePercent: row.advance_percent,
      advanceAmount: row.advance_amount,
      remainingAmount: row.remaining_amount,
    },
    paidAt: row.paid_at || null,
  };

  if (row.refund_requested_at) payment.refundRequestedAt = row.refund_requested_at;
  if (row.refunded_at) payment.refundedAt = row.refunded_at;

  return payment;
}

export function toReviewDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    spaceId: row.space_id,
    ...(row.booking_id ? { bookingId: row.booking_id } : {}),
    customerId: row.customer_id,
    customerName: row.customer_name,
    rating: row.rating,
    metrics: {
      cleanliness: row.cleanliness,
      ambience: row.ambience,
      amenities: row.amenities,
      staffSupport: row.staff_support,
    },
    comment: row.comment,
    createdAt: row.created_at,
  };
}
