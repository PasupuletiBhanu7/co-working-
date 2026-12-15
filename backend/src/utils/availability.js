import { db } from '../db/database.js';
import { ACTIVE_HOLD_BOOKING_STATUSES, SLOT_HOLD_MINUTES } from './constants.js';

/**
 * Mark any expired slot holds as 'Expired' before availability checks.
 */
export function expireStaleHolds() {
  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE slot_holds
     SET status = 'Expired'
     WHERE status = 'Active' AND expires_at <= ?`
  ).run(nowIso);
}

/**
 * Check whether a (spaceId, startDate, timeSlot) is available.
 * Enforces:
 * 1. Space exists & is Active
 * 2. Blocked dates (full-day or slot-specific)
 * 3. Active bookings ('Pending', 'Awaiting payment', 'Confirmed')
 * 4. Active 5-minute slot holds owned by another customer
 */
export function checkSlotAvailability({
  spaceId,
  startDate,
  timeSlot,
  customerId = null,
}) {
  expireStaleHolds();

  const space = db.prepare('SELECT id, category, status, capacity FROM spaces WHERE id = ?').get(spaceId);
  if (!space) {
    return { available: false, code: 404, reason: 'Space not found' };
  }
  if (space.status !== 'Active') {
    return { available: false, code: 409, reason: `Space is currently ${space.status}` };
  }

  // 1. Check blocked dates (NULL time_slot means whole day blocked)
  const blocked = db
    .prepare(
      `SELECT id, reason, time_slot AS timeSlot
       FROM blocked_dates
       WHERE space_id = ?
         AND blocked_date = ?
         AND (time_slot IS NULL OR time_slot = '')`
    )
    .get(spaceId, startDate);

  if (blocked) {
    return {
      available: false,
      code: 409,
      reason: `Date ${startDate} is blocked (${blocked.reason || 'Unavailable'})`,
    };
  }

  if (timeSlot) {
    const slotBlocked = db
      .prepare(
        `SELECT id, reason
         FROM blocked_dates
         WHERE space_id = ? AND blocked_date = ? AND time_slot = ?`
      )
      .get(spaceId, startDate, timeSlot);
    if (slotBlocked) {
      return {
        available: false,
        code: 409,
        reason: `Slot ${timeSlot} on ${startDate} is blocked (${slotBlocked.reason || 'Unavailable'})`,
      };
    }
  }

  // 2. Check existing active bookings on (spaceId, startDate, timeSlot)
  const placeholders = ACTIVE_HOLD_BOOKING_STATUSES.map(() => '?').join(',');
  const existingBooking = db
    .prepare(
      `SELECT id, status, time_slot AS timeSlot
       FROM bookings
       WHERE space_id = ?
         AND start_date = ?
         AND time_slot = ?
         AND status IN (${placeholders})`
    )
    .get(spaceId, startDate, timeSlot, ...ACTIVE_HOLD_BOOKING_STATUSES);

  if (existingBooking) {
    return {
      available: false,
      code: 409,
      reason: `Duplicate booking conflict: ${existingBooking.id} (${existingBooking.status}) already occupies this slot`,
      conflictBookingId: existingBooking.id,
    };
  }

  // 3. Check active 5-minute slot holds by other customers
  const nowIso = new Date().toISOString();
  const activeHold = db
    .prepare(
      `SELECT id, customer_id AS customerId, expires_at AS expiresAt
       FROM slot_holds
       WHERE space_id = ?
         AND start_date = ?
         AND time_slot = ?
         AND status = 'Active'
         AND expires_at > ?`
    )
    .get(spaceId, startDate, timeSlot, nowIso);

  if (activeHold && (!customerId || activeHold.customerId !== customerId)) {
    return {
      available: false,
      code: 409,
      reason: `Slot is temporarily held by another user until ${activeHold.expiresAt}`,
      holdExpiresAt: activeHold.expiresAt,
    };
  }

  return {
    available: true,
    code: 200,
    existingUserHold: activeHold && activeHold.customerId === customerId ? activeHold : null,
    holdDurationSeconds: SLOT_HOLD_MINUTES * 60,
  };
}
