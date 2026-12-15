import { Router } from 'express';
import { db, withTransaction } from '../db/database.js';
import { toBookingDto } from '../db/mappers.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { checkSlotAvailability, expireStaleHolds } from '../utils/availability.js';
import { BOOKING_STATUSES, ROLES, SLOT_HOLD_MINUTES, SPACE_CATEGORIES } from '../utils/constants.js';
import { calculateBookingFinancials } from '../utils/pricing.js';

const router = Router();

function canAccessBooking(user, bookingRow) {
  if (user.role === ROLES.PLATFORM_ADMIN) return true;
  if (user.role === ROLES.CUSTOMER) return bookingRow.customer_id === user.id;
  if ([ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF].includes(user.role)) {
    return bookingRow.property_id === user.propertyId;
  }
  return false;
}

/**
 * Derive baseAmount and addOnsAmount from space pricing if client omitted explicit amounts.
 */
function inferAmountsFromSpace(spaceRow, payload) {
  let baseAmount = 0;
  let addOnsAmount = 0;

  if (spaceRow.category === SPACE_CATEGORIES.FUNCTION_HALL) {
    const pkgName = payload.functionHallFields?.package;
    if (pkgName) {
      const pkg = db
        .prepare('SELECT price FROM space_packages WHERE space_id = ? AND name = ?')
        .get(spaceRow.id, pkgName);
      if (pkg) baseAmount = pkg.price;
    }
    if (!baseAmount) {
      baseAmount = spaceRow.pricing_daily || 0;
    }

    const addOnNames = payload.functionHallFields?.addOns || [];
    if (Array.isArray(addOnNames) && addOnNames.length > 0) {
      const spaceAddons = db
        .prepare('SELECT name, price FROM space_addons WHERE space_id = ?')
        .all(spaceRow.id);
      for (const name of addOnNames) {
        const match = spaceAddons.find((a) => a.name === name);
        if (match) addOnsAmount += match.price;
      }
    }
  } else {
    const planType = (payload.coworkingFields?.planType || 'Daily').toLowerCase();
    const deskCount = Number(payload.coworkingFields?.deskCount || 1);
    const rateMap = {
      hourly: spaceRow.pricing_hourly,
      daily: spaceRow.pricing_daily,
      weekly: spaceRow.pricing_weekly,
      monthly: spaceRow.pricing_monthly,
    };
    const unitRate = rateMap[planType] || spaceRow.pricing_daily || spaceRow.pricing_monthly || 0;
    baseAmount = unitRate * Math.max(1, deskCount);
  }

  return { baseAmount, addOnsAmount };
}

/**
 * GET /api/bookings
 * Query: ?status=&category=&customerId=&propertyId=
 * Role-scoped:
 * - Customer: own bookings only
 * - Property Admin / Staff: own propertyId bookings only
 * - Platform Admin: all bookings
 */
router.get('/', authenticate, (req, res) => {
  const { status, category, customerId, propertyId } = req.query;
  const conditions = [];
  const params = [];

  if (req.user.role === ROLES.CUSTOMER) {
    if (customerId && customerId !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: customers can only view their own bookings.' });
    }
    conditions.push('customer_id = ?');
    params.push(req.user.id);
  } else if ([ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF].includes(req.user.role)) {
    if (propertyId && propertyId !== req.user.propertyId) {
      return res.status(403).json({ error: 'Forbidden: cannot view bookings for another property.' });
    }
    conditions.push('property_id = ?');
    params.push(req.user.propertyId);
    if (customerId) {
      conditions.push('customer_id = ?');
      params.push(customerId);
    }
  } else {
    if (customerId) {
      conditions.push('customer_id = ?');
      params.push(customerId);
    }
    if (propertyId) {
      conditions.push('property_id = ?');
      params.push(propertyId);
    }
  }

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.map((c) => `b.${c}`).join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT b.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone,
              s.name AS joined_space_name, s.property_name AS joined_property_name
       FROM bookings b
       LEFT JOIN users u ON b.customer_id = u.id
       LEFT JOIN spaces s ON b.space_id = s.id
       ${whereClause}
       ORDER BY b.created_at DESC`
    )
    .all(...params);

  return res.json(rows.map(toBookingDto));
});

/**
 * POST /api/bookings/hold
 * Creates a 5-minute temporary slot hold to prevent race conditions during checkout.
 * Body: { spaceId, startDate, endDate?, timeSlot }
 */
router.post('/hold', authenticate, (req, res) => {
  const { spaceId, startDate, endDate, timeSlot } = req.body || {};
  if (!spaceId || !startDate || !timeSlot) {
    return res.status(400).json({ error: 'spaceId, startDate, and timeSlot are required.' });
  }

  const result = withTransaction(() => {
    const check = checkSlotAvailability({
      spaceId,
      startDate,
      timeSlot,
      customerId: req.user.id,
    });

    if (!check.available) {
      return { errorStatus: check.code, error: check.reason };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + SLOT_HOLD_MINUTES * 60 * 1000).toISOString();
    const nowIso = now.toISOString();

    if (check.existingUserHold) {
      db.prepare('UPDATE slot_holds SET expires_at = ? WHERE id = ?').run(
        expiresAt,
        check.existingUserHold.id
      );
      return {
        hold: db.prepare('SELECT * FROM slot_holds WHERE id = ?').get(check.existingUserHold.id),
      };
    }

    const holdId = `hold_${Date.now()}`;
    db.prepare(
      `INSERT INTO slot_holds (id, space_id, customer_id, start_date, end_date, time_slot, status, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)`
    ).run(holdId, spaceId, req.user.id, startDate, endDate || startDate, timeSlot, expiresAt, nowIso);

    return {
      hold: db.prepare('SELECT * FROM slot_holds WHERE id = ?').get(holdId),
    };
  });

  if (result.error) {
    return res.status(result.errorStatus).json({ error: result.error });
  }

  const h = result.hold;
  return res.status(201).json({
    id: h.id,
    spaceId: h.space_id,
    customerId: h.customer_id,
    startDate: h.start_date,
    endDate: h.end_date,
    timeSlot: h.time_slot,
    status: h.status,
    expiresAt: h.expires_at,
    holdSeconds: SLOT_HOLD_MINUTES * 60,
    createdAt: h.created_at,
  });
});

/**
 * DELETE /api/bookings/hold/:holdId
 * Release a slot hold early.
 */
router.delete('/hold/:holdId', authenticate, (req, res) => {
  expireStaleHolds();
  const hold = db.prepare('SELECT * FROM slot_holds WHERE id = ?').get(req.params.holdId);
  if (!hold) {
    return res.status(404).json({ error: 'Slot hold not found.' });
  }
  if (hold.customer_id !== req.user.id && req.user.role !== ROLES.PLATFORM_ADMIN) {
    return res.status(403).json({ error: 'Forbidden: cannot release another user’s hold.' });
  }
  db.prepare("UPDATE slot_holds SET status = 'Released' WHERE id = ?").run(hold.id);
  return res.json({ released: true, id: hold.id });
});

/**
 * GET /api/bookings/:id
 */
router.get('/:id', authenticate, (req, res) => {
  const row = db
    .prepare(
      `SELECT b.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone,
              s.name AS joined_space_name, s.property_name AS joined_property_name
       FROM bookings b
       LEFT JOIN users u ON b.customer_id = u.id
       LEFT JOIN spaces s ON b.space_id = s.id
       WHERE b.id = ?`
    )
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  if (!canAccessBooking(req.user, row)) {
    return res.status(403).json({ error: 'Forbidden: you do not have access to this booking.' });
  }
  return res.json(toBookingDto(row));
});

/**
 * POST /api/bookings
 * Protected: Customer, Property Admin, Platform Admin
 */
router.post(
  '/',
  authenticate,
  requireRoles(ROLES.CUSTOMER, ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const payload = req.body || {};
    const { spaceId, startDate, endDate, timeSlot, holdId } = payload;

    if (!spaceId || !startDate || !timeSlot) {
      return res.status(400).json({ error: 'spaceId, startDate, and timeSlot are required.' });
    }

    const effectiveCustomerId =
      req.user.role === ROLES.CUSTOMER ? req.user.id : payload.customerId || req.user.id;
    const customerRow = db.prepare('SELECT id, name, email, phone FROM users WHERE id = ?').get(effectiveCustomerId);
    if (!customerRow) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const result = withTransaction(() => {
      const spaceRow = db.prepare('SELECT * FROM spaces WHERE id = ?').get(spaceId);
      if (!spaceRow) {
        return { errorStatus: 404, error: 'Space not found.' };
      }

      // Check capacity for guestCount or occupancy
      const guestCount = payload.functionHallFields?.guestCount || payload.coworkingFields?.occupancy;
      if (guestCount && Number(guestCount) > spaceRow.capacity) {
        return {
          errorStatus: 400,
          error: `Requested count (${guestCount}) exceeds space maximum capacity (${spaceRow.capacity}).`,
        };
      }

      const check = checkSlotAvailability({
        spaceId,
        startDate,
        timeSlot,
        customerId: effectiveCustomerId,
      });
      if (!check.available) {
        return { errorStatus: check.code, error: check.reason };
      }

      // Validate explicit holdId if provided, or consume user's active hold
      let resolvedHoldId = null;
      if (holdId) {
        const hold = db.prepare('SELECT * FROM slot_holds WHERE id = ?').get(holdId);
        if (!hold || hold.status !== 'Active' || hold.expires_at <= new Date().toISOString()) {
          return { errorStatus: 409, error: 'Slot hold is invalid or has expired. Please recheck availability.' };
        }
        if (hold.customer_id !== effectiveCustomerId || hold.space_id !== spaceId || hold.start_date !== startDate) {
          return { errorStatus: 403, error: 'Hold does not match this user or slot.' };
        }
        resolvedHoldId = hold.id;
      } else if (check.existingUserHold) {
        resolvedHoldId = check.existingUserHold.id;
      }

      if (resolvedHoldId) {
        db.prepare("UPDATE slot_holds SET status = 'Converted' WHERE id = ?").run(resolvedHoldId);
      }

      const requestedStatus = payload.status || 'Pending';
      if (!BOOKING_STATUSES.includes(requestedStatus)) {
        return { errorStatus: 400, error: `Invalid booking status: ${requestedStatus}` };
      }
      if (
        req.user.role === ROLES.CUSTOMER &&
        !['Pending', 'Awaiting payment'].includes(requestedStatus)
      ) {
        return {
          errorStatus: 403,
          error: 'Customers can only create bookings with status "Pending" or "Awaiting payment".',
        };
      }

      const inferred = inferAmountsFromSpace(spaceRow, payload);
      const financials = calculateBookingFinancials({
        category: spaceRow.category,
        baseAmount: payload.baseAmount ?? (payload.totalAmount ? 0 : inferred.baseAmount),
        addOnsAmount: payload.addOnsAmount ?? (payload.totalAmount ? 0 : inferred.addOnsAmount),
        discountAmount: payload.discountAmount ?? 0,
        totalAmountOverride: payload.totalAmount ?? null,
      });

      const bookingId = `bkg_${Date.now()}`;
      const nowIso = new Date().toISOString();

      db.prepare(
        `INSERT INTO bookings (
          id, customer_id, customer_name, customer_email, customer_phone,
          organization_event_name, special_requests,
          space_id, space_name, property_id,
          category, sub_type, status, start_date, end_date, time_slot,
          base_amount, addons_amount, discount_amount, gst_amount, total_amount, currency,
          coworking_fields_json, function_hall_fields_json, hold_id, rejection_reason,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        bookingId,
        customerRow.id,
        payload.customerName || customerRow.name,
        payload.customerEmail || customerRow.email || '',
        payload.customerPhone || customerRow.phone || '',
        payload.organizationOrEventName || payload.coworkingFields?.companyName || payload.functionHallFields?.eventType || '',
        payload.specialRequests || '',
        spaceRow.id,
        payload.spaceName || spaceRow.name,
        spaceRow.property_id,
        spaceRow.category,
        spaceRow.sub_type,
        requestedStatus,
        startDate,
        endDate || startDate,
        timeSlot,
        financials.baseAmount,
        financials.addOnsAmount,
        financials.discountAmount,
        financials.gstAmount,
        financials.totalAmount,
        payload.currency || spaceRow.currency || 'INR',
        payload.coworkingFields ? JSON.stringify(payload.coworkingFields) : null,
        payload.functionHallFields ? JSON.stringify(payload.functionHallFields) : null,
        resolvedHoldId,
        payload.rejectionReason || null,
        nowIso,
        nowIso
      );

      return { booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) };
    });

    if (result.error) {
      return res.status(result.errorStatus).json({ error: result.error });
    }
    return res.status(201).json(toBookingDto(result.booking));
  }
);

/**
 * PATCH /api/bookings/:id/status
 * Body: { status, rejectionReason? }
 */
router.patch('/:id/status', authenticate, (req, res) => {
  const { status, rejectionReason } = req.body || {};
  if (!status || !BOOKING_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid booking status: ${status}` });
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  if (!canAccessBooking(req.user, booking)) {
    return res.status(403).json({ error: 'Forbidden: you cannot modify this booking.' });
  }

  // Enforce role-specific status permissions
  if (req.user.role === ROLES.CUSTOMER) {
    const customerAllowed = ['Cancelled', 'Refund pending'];
    if (booking.status === status && status === 'Confirmed') {
      // Idempotent confirmation after CheckoutPage payment
      return res.json(toBookingDto(booking));
    }
    if (!customerAllowed.includes(status)) {
      return res.status(403).json({
        error: `Forbidden: Customers can only update booking status to [${customerAllowed.join(', ')}].`,
      });
    }
  } else if (req.user.role === ROLES.PROPERTY_STAFF) {
    if (status !== 'Completed') {
      return res.status(403).json({
        error: 'Forbidden: Property Staff can only mark bookings as "Completed".',
      });
    }
  }

  const nowIso = new Date().toISOString();
  const nextRejectionReason =
    status === 'Rejected'
      ? rejectionReason || booking.rejection_reason || 'Declined by Property Admin'
      : booking.rejection_reason;

  db.prepare(
    'UPDATE bookings SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?'
  ).run(status, nextRejectionReason, nowIso, booking.id);

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
  return res.json(toBookingDto(updated));
});

export default router;
