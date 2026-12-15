export const ROLES = {
  CUSTOMER: 'Customer',
  PROPERTY_ADMIN: 'Property Admin',
  PROPERTY_STAFF: 'Property Staff',
  PLATFORM_ADMIN: 'Platform Admin',
};

export const ROLE_ALIASES = {
  CUSTOMER: ROLES.CUSTOMER,
  Customer: ROLES.CUSTOMER,
  PROPERTY_ADMIN: ROLES.PROPERTY_ADMIN,
  'Property Admin': ROLES.PROPERTY_ADMIN,
  PROPERTY_STAFF: ROLES.PROPERTY_STAFF,
  'Property Staff': ROLES.PROPERTY_STAFF,
  PLATFORM_ADMIN: ROLES.PLATFORM_ADMIN,
  'Platform Admin': ROLES.PLATFORM_ADMIN,
};

export function normalizeRole(role) {
  if (!role) return null;
  const trimmed = String(role).trim();
  return ROLE_ALIASES[trimmed] || ROLE_ALIASES[trimmed.toUpperCase()] || null;
}

export const SPACE_CATEGORIES = {
  COWORKING: 'Co-Working',
  FUNCTION_HALL: 'Function Hall',
};

export const COWORKING_SUBTYPES = [
  'Hot Desk',
  'Dedicated Desk',
  'Private Cabin',
  'Meeting/Conference Room',
  'Virtual Office',
];

export const FUNCTION_HALL_SUBTYPES = [
  'Wedding Hall',
  'Reception Hall',
  'Birthday/Party Venue',
  'Corporate Event/Conference Hall',
];

export const BOOKING_STATUSES = [
  'Pending',
  'Awaiting payment',
  'Confirmed',
  'Rejected',
  'Cancelled',
  'Completed',
  'Refund pending',
  'Refunded',
];

export const ACTIVE_HOLD_BOOKING_STATUSES = ['Pending', 'Awaiting payment', 'Confirmed'];

export const PAYMENT_STATUSES = [
  'Unpaid',
  'Awaiting payment',
  'Paid',
  'Refund pending',
  'Refunded',
];

export const PAYMENT_METHODS = ['UPI', 'Card', 'Net Banking', 'Bank Transfer', 'Bank Transfer / Advance'];

export const GST_RATE = Number(process.env.GST_RATE || 0.18);
export const SLOT_HOLD_MINUTES = Number(process.env.SLOT_HOLD_MINUTES || 5);
