import { Router } from 'express';
import { db, withTransaction } from '../db/database.js';
import { toReviewDto, toSpaceDto } from '../db/mappers.js';
import { authenticate, optionalAuthenticate, requireRoles } from '../middleware/auth.js';
import { checkSlotAvailability, expireStaleHolds } from '../utils/availability.js';
import {
  ACTIVE_HOLD_BOOKING_STATUSES,
  COWORKING_SUBTYPES,
  FUNCTION_HALL_SUBTYPES,
  ROLES,
  SPACE_CATEGORIES,
} from '../utils/constants.js';

const router = Router();

function validateSpaceCategoryAndSubtype(category, subType) {
  if (![SPACE_CATEGORIES.COWORKING, SPACE_CATEGORIES.FUNCTION_HALL].includes(category)) {
    return `Invalid category "${category}". Must be "${SPACE_CATEGORIES.COWORKING}" or "${SPACE_CATEGORIES.FUNCTION_HALL}".`;
  }
  const allowedSubTypes =
    category === SPACE_CATEGORIES.COWORKING ? COWORKING_SUBTYPES : FUNCTION_HALL_SUBTYPES;
  if (!allowedSubTypes.includes(subType)) {
    return `Invalid subType "${subType}" for category "${category}". Allowed: ${allowedSubTypes.join(', ')}.`;
  }
  return null;
}

function assertPropertyAccess(user, propertyId) {
  if (user.role === ROLES.PLATFORM_ADMIN) return true;
  if (user.role === ROLES.PROPERTY_ADMIN && user.propertyId === propertyId) return true;
  return false;
}

/**
 * GET /api/spaces
 * Query: ?category=&subType=&city=&propertyId=&minCapacity=&status=
 */
router.get('/', (req, res) => {
  const { category, subType, city, propertyId, minCapacity, status } = req.query;
  const conditions = [];
  const params = [];

  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  if (subType) {
    conditions.push('sub_type = ?');
    params.push(subType);
  }
  if (city) {
    conditions.push('LOWER(city) = LOWER(?)');
    params.push(String(city).trim());
  }
  if (propertyId) {
    conditions.push('property_id = ?');
    params.push(propertyId);
  }
  if (minCapacity !== undefined && minCapacity !== '') {
    const minCapNum = Number(minCapacity);
    if (!Number.isNaN(minCapNum)) {
      conditions.push('capacity >= ?');
      params.push(minCapNum);
    }
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM spaces ${whereClause} ORDER BY created_at DESC, id ASC`)
    .all(...params);

  return res.json(rows.map(toSpaceDto));
});

/**
 * GET /api/spaces/:id
 */
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM spaces WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Space not found.' });
  }
  return res.json(toSpaceDto(row));
});

/**
 * POST /api/spaces
 * Protected: Property Admin (own property), Platform Admin
 */
router.post(
  '/',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const body = req.body || {};
    const propertyId = body.propertyId || req.user.propertyId;
    const propertyName = body.propertyName || req.user.propertyName || 'UrbanHub Property';

    if (!propertyId) {
      return res.status(400).json({ error: 'propertyId is required.' });
    }
    if (!assertPropertyAccess(req.user, propertyId)) {
      return res.status(403).json({ error: 'Forbidden: cannot create spaces for another property.' });
    }

    const { category, subType, name, city, address, capacity, operatingHours } = body;
    if (!category || !subType || !name || !city || !capacity || !operatingHours) {
      return res.status(400).json({
        error: 'category, subType, name, city, capacity, and operatingHours are required.',
      });
    }

    const validationError = validateSpaceCategoryAndSubtype(category, subType);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const capacityNum = Number(capacity);
    if (!Number.isFinite(capacityNum) || capacityNum <= 0) {
      return res.status(400).json({ error: 'capacity must be a positive number.' });
    }

    const id = body.id || `spc_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const pricing = body.pricing || {};

    withTransaction(() => {
      db.prepare(
        `INSERT INTO spaces (
          id, property_id, property_name, category, sub_type, name, city, address,
          description, capacity, operating_hours, images_json,
          pricing_hourly, pricing_daily, pricing_weekly, pricing_monthly, currency,
          amenities_json, included_items_json, rules_json,
          coworking_details_json, function_hall_details_json, status, rating,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        propertyId,
        propertyName,
        category,
        subType,
        String(name).trim(),
        String(city).trim(),
        address || `${String(city).trim()} Central`,
        body.description || '',
        capacityNum,
        operatingHours,
        JSON.stringify(Array.isArray(body.images) ? body.images : []),
        pricing.hourly ?? null,
        pricing.daily ?? null,
        pricing.weekly ?? null,
        pricing.monthly ?? null,
        pricing.currency || 'INR',
        JSON.stringify(Array.isArray(body.amenities) ? body.amenities : []),
        JSON.stringify(Array.isArray(body.includedItems) ? body.includedItems : []),
        JSON.stringify(Array.isArray(body.rules) ? body.rules : []),
        body.coworkingDetails ? JSON.stringify(body.coworkingDetails) : null,
        body.functionHallDetails ? JSON.stringify(body.functionHallDetails) : null,
        body.status || 'Active',
        Number(body.rating || 0),
        nowIso,
        nowIso
      );

      const insertPkg = db.prepare(
        'INSERT INTO space_packages (space_id, name, price, duration_hours, description) VALUES (?, ?, ?, ?, ?)'
      );
      for (const pkg of pricing.packages || []) {
        if (pkg?.name && pkg?.price != null) {
          insertPkg.run(id, pkg.name, Number(pkg.price), pkg.durationHours ?? null, pkg.description ?? null);
        }
      }

      const insertAddon = db.prepare(
        'INSERT INTO space_addons (space_id, name, price, unit) VALUES (?, ?, ?, ?)'
      );
      for (const addon of body.optionalAddOns || []) {
        if (addon?.name && addon?.price != null) {
          insertAddon.run(id, addon.name, Number(addon.price), addon.unit || 'event');
        }
      }
    });

    const created = db.prepare('SELECT * FROM spaces WHERE id = ?').get(id);
    return res.status(201).json(toSpaceDto(created));
  }
);

/**
 * PUT /api/spaces/:id
 * Protected: Property Admin (own property), Platform Admin
 */
router.put(
  '/:id',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const existing = db.prepare('SELECT * FROM spaces WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Space not found.' });
    }
    if (!assertPropertyAccess(req.user, existing.property_id)) {
      return res.status(403).json({ error: 'Forbidden: cannot update spaces of another property.' });
    }

    const updates = req.body || {};
    const nextCategory = updates.category ?? existing.category;
    const nextSubType = updates.subType ?? existing.sub_type;
    const validationError = validateSpaceCategoryAndSubtype(nextCategory, nextSubType);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const nextCapacity = updates.capacity !== undefined ? Number(updates.capacity) : existing.capacity;
    if (!Number.isFinite(nextCapacity) || nextCapacity <= 0) {
      return res.status(400).json({ error: 'capacity must be a positive number.' });
    }

    const nowIso = new Date().toISOString();
    const pricing = updates.pricing;

    withTransaction(() => {
      db.prepare(
        `UPDATE spaces SET
          property_name = ?,
          category = ?,
          sub_type = ?,
          name = ?,
          city = ?,
          address = ?,
          description = ?,
          capacity = ?,
          operating_hours = ?,
          images_json = ?,
          pricing_hourly = ?,
          pricing_daily = ?,
          pricing_weekly = ?,
          pricing_monthly = ?,
          currency = ?,
          amenities_json = ?,
          included_items_json = ?,
          rules_json = ?,
          coworking_details_json = ?,
          function_hall_details_json = ?,
          status = ?,
          updated_at = ?
        WHERE id = ?`
      ).run(
        updates.propertyName ?? existing.property_name,
        nextCategory,
        nextSubType,
        updates.name ?? existing.name,
        updates.city ?? existing.city,
        updates.address ?? existing.address,
        updates.description ?? existing.description,
        nextCapacity,
        updates.operatingHours ?? existing.operating_hours,
        updates.images !== undefined ? JSON.stringify(updates.images) : existing.images_json,
        pricing ? (pricing.hourly ?? null) : existing.pricing_hourly,
        pricing ? (pricing.daily ?? null) : existing.pricing_daily,
        pricing ? (pricing.weekly ?? null) : existing.pricing_weekly,
        pricing ? (pricing.monthly ?? null) : existing.pricing_monthly,
        pricing?.currency ?? existing.currency,
        updates.amenities !== undefined ? JSON.stringify(updates.amenities) : existing.amenities_json,
        updates.includedItems !== undefined ? JSON.stringify(updates.includedItems) : existing.included_items_json,
        updates.rules !== undefined ? JSON.stringify(updates.rules) : existing.rules_json,
        updates.coworkingDetails !== undefined
          ? JSON.stringify(updates.coworkingDetails)
          : existing.coworking_details_json,
        updates.functionHallDetails !== undefined
          ? JSON.stringify(updates.functionHallDetails)
          : existing.function_hall_details_json,
        updates.status ?? existing.status,
        nowIso,
        req.params.id
      );

      if (pricing && Array.isArray(pricing.packages)) {
        db.prepare('DELETE FROM space_packages WHERE space_id = ?').run(req.params.id);
        const insertPkg = db.prepare(
          'INSERT INTO space_packages (space_id, name, price, duration_hours, description) VALUES (?, ?, ?, ?, ?)'
        );
        for (const pkg of pricing.packages) {
          if (pkg?.name && pkg?.price != null) {
            insertPkg.run(
              req.params.id,
              pkg.name,
              Number(pkg.price),
              pkg.durationHours ?? null,
              pkg.description ?? null
            );
          }
        }
      }

      if (Array.isArray(updates.optionalAddOns)) {
        db.prepare('DELETE FROM space_addons WHERE space_id = ?').run(req.params.id);
        const insertAddon = db.prepare(
          'INSERT INTO space_addons (space_id, name, price, unit) VALUES (?, ?, ?, ?)'
        );
        for (const addon of updates.optionalAddOns) {
          if (addon?.name && addon?.price != null) {
            insertAddon.run(req.params.id, addon.name, Number(addon.price), addon.unit || 'event');
          }
        }
      }
    });

    const updated = db.prepare('SELECT * FROM spaces WHERE id = ?').get(req.params.id);
    return res.json(toSpaceDto(updated));
  }
);

/**
 * GET /api/spaces/:id/availability?startDate=YYYY-MM-DD&timeSlot=...
 */
router.get('/:id/availability', optionalAuthenticate, (req, res) => {
  expireStaleHolds();
  const { startDate, timeSlot } = req.query;
  const space = db.prepare('SELECT id, name, operating_hours FROM spaces WHERE id = ?').get(req.params.id);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }

  const blockedDates = db
    .prepare('SELECT id, blocked_date AS date, time_slot AS timeSlot, reason FROM blocked_dates WHERE space_id = ? ORDER BY blocked_date ASC')
    .all(req.params.id);

  const placeholders = ACTIVE_HOLD_BOOKING_STATUSES.map(() => '?').join(',');
  const activeBookings = db
    .prepare(
      `SELECT id, start_date AS startDate, end_date AS endDate, time_slot AS timeSlot, status
       FROM bookings
       WHERE space_id = ? AND status IN (${placeholders})
       ORDER BY start_date ASC`
    )
    .all(req.params.id, ...ACTIVE_HOLD_BOOKING_STATUSES);

  const nowIso = new Date().toISOString();
  const activeHolds = db
    .prepare(
      `SELECT id, start_date AS startDate, time_slot AS timeSlot, expires_at AS expiresAt
       FROM slot_holds
       WHERE space_id = ? AND status = 'Active' AND expires_at > ?`
    )
    .all(req.params.id, nowIso);

  let slotCheck = null;
  if (startDate && timeSlot) {
    slotCheck = checkSlotAvailability({
      spaceId: req.params.id,
      startDate,
      timeSlot,
      customerId: req.user?.id || null,
    });
  }

  return res.json({
    spaceId: space.id,
    operatingHours: space.operating_hours,
    ...(slotCheck ? { available: slotCheck.available, reason: slotCheck.reason || null } : {}),
    blockedDates,
    activeBookings,
    activeHolds,
  });
});

/**
 * GET /api/spaces/:id/availability-calendar?month=YYYY-MM
 * Returns date-level availability statuses ('Available', 'Partially Booked', 'Booked', 'Muhurtham Peak')
 * and occupied zone/slot metadata from bookings, blocked_dates, and active slot_holds.
 */
router.get('/:id/availability-calendar', (req, res) => {
  expireStaleHolds();
  const space = db
    .prepare('SELECT id, name, category, capacity, operating_hours FROM spaces WHERE id = ?')
    .get(req.params.id);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = String(req.query.month || defaultMonth).trim();
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'Invalid month format. Expected YYYY-MM.' });
  }

  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const monthNum = Number(monthStr);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const monthPrefix = `${month}-%`;

  const blockedDates = db
    .prepare(
      `SELECT id, blocked_date AS date, time_slot AS timeSlot, reason
       FROM blocked_dates
       WHERE space_id = ? AND blocked_date LIKE ?`
    )
    .all(req.params.id, monthPrefix);

  const placeholders = ACTIVE_HOLD_BOOKING_STATUSES.map(() => '?').join(',');
  const activeBookings = db
    .prepare(
      `SELECT id, start_date AS startDate, end_date AS endDate, time_slot AS timeSlot,
              status, event_type AS eventType, layout, quantity, guest_count AS guestCount
       FROM bookings
       WHERE space_id = ? AND status IN (${placeholders}) AND start_date LIKE ?`
    )
    .all(req.params.id, ...ACTIVE_HOLD_BOOKING_STATUSES, monthPrefix);

  const nowIso = new Date().toISOString();
  const activeHolds = db
    .prepare(
      `SELECT id, start_date AS startDate, time_slot AS timeSlot, expires_at AS expiresAt
       FROM slot_holds
       WHERE space_id = ? AND status = 'Active' AND expires_at > ? AND start_date LIKE ?`
    )
    .all(req.params.id, nowIso, monthPrefix);

  // Curated Muhurtham / Peak auspicious dates (day-of-month) for Function Halls
  const muhurthamDays = new Set([4, 8, 11, 15, 18, 22, 25, 29]);

  const dates = {};
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${month}-${String(day).padStart(2, '0')}`;
    const dayBlocked = blockedDates.filter((b) => b.date === dateKey);
    const dayBookings = activeBookings.filter((b) => b.startDate === dateKey);
    const dayHolds = activeHolds.filter((h) => h.startDate === dateKey);

    const occupiedSlots = [];
    const occupiedZones = [];

    for (const b of dayBlocked) {
      occupiedSlots.push({
        timeSlot: b.timeSlot || 'Full Day',
        status: 'Blocked',
        reason: b.reason || 'Unavailable',
      });
    }
    for (const b of dayBookings) {
      occupiedSlots.push({
        timeSlot: b.timeSlot || 'Full Day',
        status: b.status,
        eventType: b.eventType || null,
      });
      if (b.layout) {
        occupiedZones.push(b.layout);
      }
    }
    for (const h of dayHolds) {
      occupiedSlots.push({
        timeSlot: h.timeSlot || 'Slot Hold',
        status: 'Held',
      });
    }

    const hasFullDayBlock = dayBlocked.some((b) => !b.timeSlot);
    const isMuhurtham = space.category === SPACE_CATEGORIES.FUNCTION_HALL && muhurthamDays.has(day);

    let status = 'Available';
    if (hasFullDayBlock || dayBookings.length >= 2) {
      status = 'Booked';
    } else if (dayBlocked.length > 0 || dayBookings.length === 1 || dayHolds.length > 0) {
      status = 'Partially Booked';
    } else if (isMuhurtham) {
      status = 'Muhurtham Peak';
    }

    dates[dateKey] = {
      status,
      isMuhurtham,
      occupiedSlots,
      occupiedZones: [...new Set(occupiedZones)],
    };
  }

  return res.json({
    spaceId: space.id,
    month,
    category: space.category,
    capacity: space.capacity,
    dates,
  });
});

/**
 * GET /api/spaces/:id/blocked-dates
 */
router.get('/:id/blocked-dates', (req, res) => {
  const space = db.prepare('SELECT id FROM spaces WHERE id = ?').get(req.params.id);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }
  const rows = db
    .prepare(
      'SELECT id, space_id AS spaceId, blocked_date AS date, time_slot AS timeSlot, reason, created_at AS createdAt FROM blocked_dates WHERE space_id = ? ORDER BY blocked_date ASC'
    )
    .all(req.params.id);
  return res.json(rows);
});

/**
 * POST /api/spaces/:id/blocked-dates
 * Body: { date, timeSlot?, reason? }
 * Protected: Property Admin (own property), Platform Admin
 */
router.post(
  '/:id/blocked-dates',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const space = db.prepare('SELECT id, property_id FROM spaces WHERE id = ?').get(req.params.id);
    if (!space) {
      return res.status(404).json({ error: 'Space not found.' });
    }
    if (!assertPropertyAccess(req.user, space.property_id)) {
      return res.status(403).json({ error: 'Forbidden: cannot block dates for another property.' });
    }

    const { date, blockedDate, timeSlot = null, reason = 'Blocked by property admin' } = req.body || {};
    const targetDate = date || blockedDate;
    if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return res.status(400).json({ error: 'A valid date in YYYY-MM-DD format is required.' });
    }

    const existing = db
      .prepare(
        `SELECT id FROM blocked_dates
         WHERE space_id = ? AND blocked_date = ? AND (time_slot IS ? OR time_slot = ?)`
      )
      .get(req.params.id, targetDate, timeSlot, timeSlot);

    if (existing) {
      return res.status(409).json({ error: `Date ${targetDate} is already blocked for this space.` });
    }

    const nowIso = new Date().toISOString();
    const info = db
      .prepare(
        'INSERT INTO blocked_dates (space_id, blocked_date, time_slot, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(req.params.id, targetDate, timeSlot, reason, req.user.id, nowIso);

    const created = db
      .prepare(
        'SELECT id, space_id AS spaceId, blocked_date AS date, time_slot AS timeSlot, reason, created_at AS createdAt FROM blocked_dates WHERE id = ?'
      )
      .get(info.lastInsertRowid);

    return res.status(201).json(created);
  }
);

/**
 * DELETE /api/spaces/:id/blocked-dates
 * Query or Body: ?date=YYYY-MM-DD&timeSlot=...
 * Protected: Property Admin (own property), Platform Admin
 */
router.delete(
  '/:id/blocked-dates',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const space = db.prepare('SELECT id, property_id FROM spaces WHERE id = ?').get(req.params.id);
    if (!space) {
      return res.status(404).json({ error: 'Space not found.' });
    }
    if (!assertPropertyAccess(req.user, space.property_id)) {
      return res.status(403).json({ error: 'Forbidden: cannot unblock dates for another property.' });
    }

    const targetDate = req.query.date || req.body?.date;
    if (!targetDate) {
      return res.status(400).json({ error: 'date query parameter or body field is required.' });
    }

    const timeSlot = req.query.timeSlot ?? req.body?.timeSlot ?? null;
    const result = timeSlot
      ? db
          .prepare('DELETE FROM blocked_dates WHERE space_id = ? AND blocked_date = ? AND time_slot = ?')
          .run(req.params.id, targetDate, timeSlot)
      : db
          .prepare('DELETE FROM blocked_dates WHERE space_id = ? AND blocked_date = ?')
          .run(req.params.id, targetDate);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Blocked date entry not found.' });
    }
    return res.json({ deleted: true, spaceId: req.params.id, date: targetDate });
  }
);

/**
 * GET /api/spaces/:id/reviews
 */
router.get('/:id/reviews', (req, res) => {
  const space = db.prepare('SELECT id, rating FROM spaces WHERE id = ?').get(req.params.id);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }
  const rows = db
    .prepare('SELECT * FROM reviews WHERE space_id = ? ORDER BY created_at DESC')
    .all(req.params.id);
  const reviews = rows.map(toReviewDto);

  const avg = (key) => {
    const vals = rows.map((r) => r[key]).filter((v) => v != null);
    if (vals.length === 0) return null;
    return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  };

  return res.json({
    spaceId: space.id,
    averageRating: space.rating,
    totalReviews: reviews.length,
    metricsBreakdown: {
      cleanliness: avg('cleanliness'),
      ambience: avg('ambience'),
      amenities: avg('amenities'),
      staffSupport: avg('staff_support'),
    },
    reviews,
  });
});

/**
 * POST /api/spaces/:id/reviews
 * Protected: Customer, Platform Admin
 */
router.post(
  '/:id/reviews',
  authenticate,
  requireRoles(ROLES.CUSTOMER, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const space = db.prepare('SELECT id FROM spaces WHERE id = ?').get(req.params.id);
    if (!space) {
      return res.status(404).json({ error: 'Space not found.' });
    }

    const { rating, cleanliness, ambience, amenities, staffSupport, comment, bookingId } = req.body || {};
    const ratingNum = Number(rating);
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'rating must be a number between 1 and 5.' });
    }
    if (!comment || !String(comment).trim()) {
      return res.status(400).json({ error: 'comment is required.' });
    }

    const id = `rev_${Date.now()}`;
    const nowIso = new Date().toISOString();

    withTransaction(() => {
      db.prepare(
        `INSERT INTO reviews (
          id, space_id, booking_id, customer_id, customer_name,
          rating, cleanliness, ambience, amenities, staff_support, comment, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        req.params.id,
        bookingId || null,
        req.user.id,
        req.user.name,
        ratingNum,
        cleanliness ?? ratingNum,
        ambience ?? ratingNum,
        amenities ?? ratingNum,
        staffSupport ?? ratingNum,
        String(comment).trim(),
        nowIso
      );

      const stats = db
        .prepare('SELECT ROUND(AVG(rating), 1) AS avgRating FROM reviews WHERE space_id = ?')
        .get(req.params.id);
      db.prepare('UPDATE spaces SET rating = ?, updated_at = ? WHERE id = ?').run(
        stats.avgRating || ratingNum,
        nowIso,
        req.params.id
      );
    });

    const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
    return res.status(201).json(toReviewDto(created));
  }
);

export default router;
