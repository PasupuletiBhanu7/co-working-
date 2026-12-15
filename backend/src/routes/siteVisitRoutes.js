import { Router } from 'express';
import { db } from '../db/database.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.post('/', (req, res) => {
  const {
    spaceId,
    customerName,
    customerPhone,
    customerEmail,
    visitType = 'Site Visit',
    preferredDate,
    timeSlot,
    guestCount = 2,
    notes = '',
  } = req.body || {};

  if (!spaceId || !customerName || !customerPhone || !preferredDate || !timeSlot) {
    return res.status(400).json({ error: 'spaceId, customerName, customerPhone, preferredDate, and timeSlot are required.' });
  }

  const space = db.prepare('SELECT id, property_id, name FROM spaces WHERE id = ?').get(spaceId);
  if (!space) {
    return res.status(404).json({ error: 'Space not found.' });
  }

  const id = `vst_${Date.now()}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO site_visits (
      id, space_id, property_id, customer_name, customer_phone, customer_email,
      visit_type, preferred_date, time_slot, guest_count, notes, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Requested', ?)`
  ).run(
    id,
    space.id,
    space.property_id,
    customerName,
    customerPhone,
    customerEmail || '',
    visitType,
    preferredDate,
    timeSlot,
    Number(guestCount) || 2,
    notes,
    createdAt
  );

  return res.status(201).json({
    id,
    spaceId: space.id,
    spaceName: space.name,
    propertyId: space.property_id,
    customerName,
    customerPhone,
    customerEmail: customerEmail || '',
    visitType,
    preferredDate,
    timeSlot,
    guestCount: Number(guestCount) || 2,
    notes,
    status: 'Requested',
    createdAt,
  });
});

router.get('/', authenticate, (req, res) => {
  let rows = [];
  if (req.user.role === ROLES.PLATFORM_ADMIN) {
    rows = db
      .prepare(
        `SELECT v.*, s.name AS space_name
         FROM site_visits v
         LEFT JOIN spaces s ON v.space_id = s.id
         ORDER BY v.created_at DESC`
      )
      .all();
  } else {
    rows = db
      .prepare(
        `SELECT v.*, s.name AS space_name
         FROM site_visits v
         LEFT JOIN spaces s ON v.space_id = s.id
         WHERE v.property_id = ?
         ORDER BY v.created_at DESC`
      )
      .all(req.user.propertyId || '');
  }

  return res.json(
    rows.map((r) => ({
      id: r.id,
      spaceId: r.space_id,
      spaceName: r.space_name || r.space_id,
      propertyId: r.property_id,
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      customerEmail: r.customer_email,
      visitType: r.visit_type,
      preferredDate: r.preferred_date,
      timeSlot: r.time_slot,
      guestCount: r.guest_count,
      notes: r.notes,
      status: r.status,
      createdAt: r.created_at,
    }))
  );
});

router.patch('/:id/status', authenticate, requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN), (req, res) => {
  const { status } = req.body || {};
  if (!['Requested', 'Confirmed', 'Completed', 'Cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid site visit status.' });
  }
  const existing = db.prepare('SELECT * FROM site_visits WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Site visit not found.' });
  }
  db.prepare('UPDATE site_visits SET status = ? WHERE id = ?').run(status, req.params.id);
  return res.json({ id: existing.id, status });
});

export default router;
