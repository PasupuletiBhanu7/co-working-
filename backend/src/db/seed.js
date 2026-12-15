import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { db, initSchema, withTransaction } from './database.js';
import { calculateBookingFinancials } from '../utils/pricing.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mockDataDir = path.resolve(__dirname, '../../../src/mockData');

function loadMockJson(filename) {
  const filePath = path.join(mockDataDir, filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function seedDatabase({ force = false } = {}) {
  initSchema();

  const existingUsersCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existingUsersCount > 0 && !force) {
    return { seeded: false, message: 'Database already populated' };
  }

  const demoPassword = process.env.DEFAULT_DEMO_PASSWORD || 'SpaceFlow@123';
  const passwordHash = bcrypt.hashSync(demoPassword, 10);
  const nowIso = new Date().toISOString();

  const users = loadMockJson('users.json');
  const spaces = loadMockJson('spaces.json');
  const bookings = loadMockJson('bookings.json');
  const payments = loadMockJson('payments.json');

  withTransaction(() => {
    if (force) {
      db.exec(`
        DELETE FROM reviews;
        DELETE FROM payments;
        DELETE FROM bookings;
        DELETE FROM slot_holds;
        DELETE FROM blocked_dates;
        DELETE FROM space_addons;
        DELETE FROM space_packages;
        DELETE FROM spaces;
        DELETE FROM users;
      `);
    }

    // 1. Seed Users
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, phone, role, company, property_id, property_name, avatar, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of users) {
      insertUser.run(
        u.id,
        u.name,
        u.email.toLowerCase(),
        passwordHash,
        u.phone || null,
        u.role,
        u.company || null,
        u.propertyId || null,
        u.propertyName || null,
        u.avatar || null,
        nowIso
      );
    }

    // 2. Seed Spaces, Packages, Add-ons
    const insertSpace = db.prepare(`
      INSERT INTO spaces (
        id, property_id, property_name, category, sub_type, name, city, address,
        description, capacity, operating_hours, images_json,
        pricing_hourly, pricing_daily, pricing_weekly, pricing_monthly, currency,
        amenities_json, included_items_json, rules_json,
        coworking_details_json, function_hall_details_json, status, rating,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPkg = db.prepare(
      'INSERT INTO space_packages (space_id, name, price, duration_hours, description) VALUES (?, ?, ?, ?, ?)'
    );
    const insertAddon = db.prepare(
      'INSERT INTO space_addons (space_id, name, price, unit) VALUES (?, ?, ?, ?)'
    );

    for (const s of spaces) {
      insertSpace.run(
        s.id,
        s.propertyId,
        s.propertyName,
        s.category,
        s.subType,
        s.name,
        s.city,
        s.address,
        s.description || '',
        s.capacity,
        s.operatingHours,
        JSON.stringify(s.images || []),
        s.pricing?.hourly ?? null,
        s.pricing?.daily ?? null,
        s.pricing?.weekly ?? null,
        s.pricing?.monthly ?? null,
        s.pricing?.currency || 'INR',
        JSON.stringify(s.amenities || []),
        JSON.stringify(s.includedItems || []),
        JSON.stringify(s.rules || []),
        s.coworkingDetails ? JSON.stringify(s.coworkingDetails) : null,
        s.functionHallDetails ? JSON.stringify(s.functionHallDetails) : null,
        s.status || 'Active',
        s.rating ?? 0,
        nowIso,
        nowIso
      );

      for (const pkg of s.pricing?.packages || []) {
        insertPkg.run(s.id, pkg.name, pkg.price, pkg.durationHours ?? null, pkg.description ?? null);
      }

      for (const addon of s.optionalAddOns || []) {
        insertAddon.run(s.id, addon.name, addon.price, addon.unit || 'event');
      }
    }

    // 3. Seed sample blocked dates
    const insertBlocked = db.prepare(
      'INSERT INTO blocked_dates (space_id, blocked_date, time_slot, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertBlocked.run('spc_fh_01', '2027-01-26', null, 'Republic Day Maintenance & Private Hold', 'usr_padm_01', nowIso);
    insertBlocked.run('spc_cw_04', '2026-12-25', null, 'Christmas Holiday', 'usr_padm_01', nowIso);

    // 4. Seed Bookings
    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        id, customer_id, customer_name, space_id, space_name, property_id,
        category, sub_type, status, start_date, end_date, time_slot,
        base_amount, addons_amount, discount_amount, gst_amount, total_amount, currency,
        coworking_fields_json, function_hall_fields_json, hold_id, rejection_reason,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const bookingMap = new Map();
    for (const b of bookings) {
      const financials = calculateBookingFinancials({
        category: b.category,
        totalAmountOverride: b.totalAmount,
      });
      bookingMap.set(b.id, { ...b, financials });

      insertBooking.run(
        b.id,
        b.customerId,
        b.customerName,
        b.spaceId,
        b.spaceName,
        b.propertyId,
        b.category,
        b.subType,
        b.status,
        b.startDate,
        b.endDate || b.startDate,
        b.timeSlot,
        financials.baseAmount,
        financials.addOnsAmount,
        financials.discountAmount,
        financials.gstAmount,
        b.totalAmount,
        b.currency || 'INR',
        b.coworkingFields ? JSON.stringify(b.coworkingFields) : null,
        b.functionHallFields ? JSON.stringify(b.functionHallFields) : null,
        null,
        b.rejectionReason || null,
        b.createdAt || nowIso,
        b.createdAt || nowIso
      );
    }

    // 5. Seed Payments
    const insertPayment = db.prepare(`
      INSERT INTO payments (
        id, booking_id, customer_id, base_amount, gst_rate, gst_amount,
        total_booking_amount, advance_percent, advance_amount, remaining_amount,
        amount, currency, method, payment_type, status,
        paid_at, refund_requested_at, refunded_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of payments) {
      const bkg = bookingMap.get(p.bookingId);
      const fin = bkg?.financials || calculateBookingFinancials({
        category: 'Co-Working',
        totalAmountOverride: p.amount,
      });
      const paymentType = fin.advancePercent < 100 && p.amount < fin.totalAmount ? 'Advance' : 'Full';

      insertPayment.run(
        p.id,
        p.bookingId,
        bkg?.customerId || 'usr_cust_01',
        fin.baseAmount,
        fin.gstRate,
        fin.gstAmount,
        fin.totalAmount,
        fin.advancePercent,
        fin.advanceAmount,
        Math.max(0, fin.totalAmount - p.amount),
        p.amount,
        p.currency || 'INR',
        p.method,
        paymentType,
        p.status,
        p.paidAt || null,
        p.refundRequestedAt || null,
        p.refundedAt || null,
        p.paidAt || nowIso
      );
    }

    // 6. Seed Reviews (aligned with SpaceDetailPage verified reviews)
    const insertReview = db.prepare(`
      INSERT INTO reviews (
        id, space_id, booking_id, customer_id, customer_name,
        rating, cleanliness, ambience, amenities, staff_support, comment, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const sampleReviews = [
      ['rev_1001', 'spc_cw_01', 'bkg_1001', 'usr_cust_01', 'Aarav Sharma', 4.7, 4.9, 4.7, 4.6, 4.8, 'Spotless setup, transparent pricing, and super helpful staff.', '2026-12-09T10:00:00Z'],
      ['rev_1002', 'spc_fh_04', 'bkg_1006', 'usr_cust_01', 'Aarav Sharma', 4.8, 4.9, 4.8, 4.8, 4.9, 'Seamless booking experience and zero hidden charges for our Annual Tech Summit.', '2026-11-29T16:30:00Z'],
      ['rev_1003', 'spc_fh_01', null, 'usr_cust_01', 'Ananya R.', 4.9, 5.0, 4.9, 4.8, 4.9, 'Opulent banquet hall with effortless valet and bridal suite hospitality.', '2026-11-20T12:15:00Z'],
      ['rev_1004', 'spc_cw_03', null, 'usr_cust_01', 'Vikram M.', 4.9, 4.9, 4.9, 4.8, 5.0, 'Soundproof glass cabin was perfect for our sprint team.', '2026-11-18T14:00:00Z'],
    ];
    for (const r of sampleReviews) {
      insertReview.run(...r);
    }
  });

  return { seeded: true, message: 'Database seeded with SpaceFlow mock data' };
}

// Allow running directly via `node src/db/seed.js [--force]`
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  const force = process.argv.includes('--force');
  const result = seedDatabase({ force });
  console.log(result.message);
}
