export const ROLES = {
  CUSTOMER: 'Customer',
  PROPERTY_ADMIN: 'Property Admin',
  PROPERTY_STAFF: 'Property Staff',
  PLATFORM_ADMIN: 'Platform Admin',
};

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

export const SPACE_CATEGORIES = {
  COWORKING: 'Co-Working',
  FUNCTION_HALL: 'Function Hall',
};

// Keep the stored/API category value stable while showing the updated venue name.
export function getSpaceCategoryLabel(category, plural = false) {
  if (category === SPACE_CATEGORIES.FUNCTION_HALL) return plural ? 'Banquet Halls' : 'Banquet Hall';
  if (category === SPACE_CATEGORIES.COWORKING && plural) return 'Co-Working Spaces';
  return category || '';
}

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
