import { Router } from 'express';
import { db, withTransaction } from '../db/database.js';
import { toReviewDto } from '../db/mappers.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

/**
 * GET /api/reviews?spaceId=
 */
router.get('/', (req, res) => {
  const { spaceId } = req.query;
  const rows = spaceId
    ? db.prepare('SELECT * FROM reviews WHERE space_id = ? ORDER BY created_at DESC').all(spaceId)
    : db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all();
  return res.json(rows.map(toReviewDto));
});

/**
 * POST /api/reviews
 * Body: { spaceId, bookingId?, rating, cleanliness?, ambience?, amenities?, staffSupport?, comment }
 * Protected: Customer, Platform Admin
 */
router.post('/', authenticate, requireRoles(ROLES.CUSTOMER, ROLES.PLATFORM_ADMIN), (req, res) => {
  const { spaceId, bookingId, rating, cleanliness, ambience, amenities, staffSupport, comment } =
    req.body || {};

  if (!spaceId) {
    return res.status(400).json({ error: 'spaceId is required.' });
  }
  const space = db.prepare('SELECT id FROM spaces WHERE id = ?').get(spaceId);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }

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
      spaceId,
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
      .get(spaceId);
    db.prepare('UPDATE spaces SET rating = ?, updated_at = ? WHERE id = ?').run(
      stats.avgRating || ratingNum,
      nowIso,
      spaceId
    );
  });

  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  return res.status(201).json(toReviewDto(created));
});

export default router;
