import { Router } from 'express';
import { db, withTransaction } from '../db/database.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { ROLES, SPACE_CATEGORIES } from '../utils/constants.js';

const router = Router();

router.post('/apply', (req, res) => {
  const {
    ownerName,
    ownerEmail,
    ownerPhone,
    businessName,
    gstin = '',
    city,
    spaceCategory,
    spaceTitle,
    capacity,
    basePrice,
    pricingUnit = 'daily',
    amenities = '',
    imageUrl = '',
    description = '',
  } = req.body || {};

  if (!ownerName || !ownerEmail || !ownerPhone || !businessName || !city || !spaceCategory || !spaceTitle || !capacity || !basePrice) {
    return res.status(400).json({ error: 'All required partner & space fields must be provided.' });
  }

  const id = `prt_${Date.now()}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO partner_applications (
      id, owner_name, owner_email, owner_phone, business_name, gstin, city,
      space_category, space_title, capacity, base_price, pricing_unit, amenities,
      image_url, description, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
  ).run(
    id,
    ownerName,
    ownerEmail,
    ownerPhone,
    businessName,
    gstin,
    city,
    spaceCategory,
    spaceTitle,
    Number(capacity),
    Number(basePrice),
    pricingUnit,
    amenities,
    imageUrl || null,
    description,
    createdAt
  );

  return res.status(201).json({ id, status: 'Pending', createdAt });
});

router.get('/applications', authenticate, requireRoles(ROLES.PLATFORM_ADMIN), (_req, res) => {
  const rows = db.prepare('SELECT * FROM partner_applications ORDER BY created_at DESC').all();
  return res.json(rows);
});

router.patch('/applications/:id/decision', authenticate, requireRoles(ROLES.PLATFORM_ADMIN), (req, res) => {
  const { status, reviewNotes = '' } = req.body || {};
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Approved or Rejected.' });
  }

  const appRow = db.prepare('SELECT * FROM partner_applications WHERE id = ?').get(req.params.id);
  if (!appRow) {
    return res.status(404).json({ error: 'Application not found.' });
  }

  withTransaction(() => {
    db.prepare('UPDATE partner_applications SET status = ?, review_notes = ? WHERE id = ?').run(
      status,
      reviewNotes,
      appRow.id
    );

    if (status === 'Approved') {
      const spaceId = `spc_prt_${Date.now()}`;
      const propId = `prop_prt_${Date.now()}`;
      const isFH = appRow.space_category === SPACE_CATEGORIES.FUNCTION_HALL;
      const subType = isFH ? 'Wedding Hall' : 'Hot Desk';
      const defaultImg = isFH
        ? 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80'
        : 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80';
      const amenitiesList = (appRow.amenities || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      db.prepare(
        `INSERT INTO spaces (
          id, property_id, property_name, category, sub_type, name, city, address,
          description, capacity, operating_hours, images_json,
          pricing_hourly, pricing_daily, pricing_weekly, pricing_monthly, pricing_currency,
          amenities_json, included_items_json, rules_json, status, rating
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, 'Active', 4.8)`
      ).run(
        spaceId,
        propId,
        appRow.business_name,
        appRow.space_category,
        subType,
        appRow.space_title,
        appRow.city,
        `${appRow.city} · Partner Venue`,
        appRow.description || 'Verified Partner Space on SpaceFlow.',
        appRow.capacity,
        isFH ? '07:00 AM – 11:30 PM' : '24/7 Access',
        JSON.stringify([appRow.image_url || defaultImg]),
        appRow.pricing_unit === 'hourly' ? appRow.base_price : null,
        appRow.pricing_unit === 'daily' ? appRow.base_price : null,
        null,
        appRow.pricing_unit === 'monthly' ? appRow.base_price : null,
        JSON.stringify(amenitiesList.length > 0 ? amenitiesList : ['Wi-Fi', 'Power Backup']),
        JSON.stringify(['Verified Partner Space']),
        JSON.stringify(['Standard SpaceFlow venue rules apply'])
      );
    }
  });

  const updated = db.prepare('SELECT * FROM partner_applications WHERE id = ?').get(appRow.id);
  return res.json(updated);
});

export default router;
