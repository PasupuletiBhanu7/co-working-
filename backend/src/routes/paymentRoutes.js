import { Router } from 'express';
import { db, withTransaction } from '../db/database.js';
import { toPaymentDto } from '../db/mappers.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { PAYMENT_METHODS, ROLES } from '../utils/constants.js';
import { calculateBookingFinancials } from '../utils/pricing.js';

const router = Router();

function canAccessBookingForPayment(user, bookingRow) {
  if (user.role === ROLES.PLATFORM_ADMIN) return true;
  if (user.role === ROLES.CUSTOMER) return bookingRow.customer_id === user.id;
  if ([ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF].includes(user.role)) {
    return bookingRow.property_id === user.propertyId;
  }
  return false;
}

/**
 * GET /api/payments
 * Query: ?bookingId=&status=
 */
router.get('/', authenticate, (req, res) => {
  const { bookingId, status } = req.query;
  const conditions = [];
  const params = [];

  if (req.user.role === ROLES.CUSTOMER) {
    conditions.push('b.customer_id = ?');
    params.push(req.user.id);
  } else if ([ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF].includes(req.user.role)) {
    conditions.push('b.property_id = ?');
    params.push(req.user.propertyId);
  }

  if (bookingId) {
    conditions.push('p.booking_id = ?');
    params.push(bookingId);
  }
  if (status) {
    conditions.push('p.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       ${whereClause}
       ORDER BY p.created_at DESC`
    )
    .all(...params);

  return res.json(rows.map(toPaymentDto));
});

/**
 * POST /api/payments
 * Body: { bookingId, amount?, method? }
 * Calculates 18% GST and advance/full split (50% Function Hall, 100% Co-Working).
 */
router.post('/', authenticate, (req, res) => {
  const { bookingId, amount, method = 'UPI' } = req.body || {};
  if (!bookingId) {
    return res.status(400).json({ error: 'bookingId is required.' });
  }
  if (method && !PAYMENT_METHODS.includes(method)) {
    return res.status(400).json({
      error: `Invalid payment method "${method}". Allowed: ${PAYMENT_METHODS.join(', ')}`,
    });
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  if (!canAccessBookingForPayment(req.user, booking)) {
    return res.status(403).json({ error: 'Forbidden: cannot pay for another user’s booking.' });
  }
  if (['Rejected', 'Cancelled', 'Refunded'].includes(booking.status)) {
    return res.status(409).json({ error: `Cannot process payment for booking in "${booking.status}" status.` });
  }

  const financials = calculateBookingFinancials({
    category: booking.category,
    baseAmount: booking.base_amount,
    addOnsAmount: booking.addons_amount,
    discountAmount: booking.discount_amount,
    totalAmountOverride: booking.total_amount,
  });

  const existingPaidSum = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE booking_id = ? AND status = 'Paid'")
    .get(bookingId).paid;

  const defaultDue = existingPaidSum > 0
    ? Math.max(0, financials.totalAmount - existingPaidSum)
    : financials.advanceAmount;

  const payAmount = amount !== undefined && amount !== null ? Number(amount) : defaultDue;
  if (!Number.isFinite(payAmount) || payAmount <= 0) {
    return res.status(400).json({ error: 'Payment amount must be a positive number.' });
  }
  if (existingPaidSum + payAmount > financials.totalAmount) {
    return res.status(400).json({
      error: `Payment amount (${payAmount}) exceeds remaining balance (${financials.totalAmount - existingPaidSum}).`,
    });
  }

  let paymentType = 'Full';
  if (existingPaidSum > 0) {
    paymentType = 'Balance';
  } else if (financials.advancePercent < 100 && payAmount < financials.totalAmount) {
    paymentType = 'Advance';
  }

  const remainingAfter = Math.max(0, financials.totalAmount - (existingPaidSum + payAmount));
  const nowIso = new Date().toISOString();
  const paymentId = `pay_${Date.now()}`;

  withTransaction(() => {
    // Update any existing 'Awaiting payment' placeholder or insert new Paid transaction
    const pendingPlaceholder = db
      .prepare("SELECT id FROM payments WHERE booking_id = ? AND status = 'Awaiting payment'")
      .get(bookingId);

    if (pendingPlaceholder) {
      db.prepare(
        `UPDATE payments SET
          amount = ?, method = ?, payment_type = ?, status = 'Paid',
          base_amount = ?, gst_rate = ?, gst_amount = ?, total_booking_amount = ?,
          advance_percent = ?, advance_amount = ?, remaining_amount = ?,
          paid_at = ?
         WHERE id = ?`
      ).run(
        payAmount,
        method,
        paymentType,
        financials.baseAmount,
        financials.gstRate,
        financials.gstAmount,
        financials.totalAmount,
        financials.advancePercent,
        financials.advanceAmount,
        remainingAfter,
        nowIso,
        pendingPlaceholder.id
      );
    } else {
      db.prepare(
        `INSERT INTO payments (
          id, booking_id, customer_id, base_amount, gst_rate, gst_amount,
          total_booking_amount, advance_percent, advance_amount, remaining_amount,
          amount, currency, method, payment_type, status, paid_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Paid', ?, ?)`
      ).run(
        paymentId,
        bookingId,
        booking.customer_id,
        financials.baseAmount,
        financials.gstRate,
        financials.gstAmount,
        financials.totalAmount,
        financials.advancePercent,
        financials.advanceAmount,
        remainingAfter,
        payAmount,
        booking.currency || 'INR',
        method,
        paymentType,
        nowIso,
        nowIso
      );
    }

    if (booking.status === 'Awaiting payment') {
      db.prepare("UPDATE bookings SET status = 'Confirmed', updated_at = ? WHERE id = ?").run(
        nowIso,
        bookingId
      );
    }
  });

  const saved = db
    .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(bookingId);

  return res.status(201).json(toPaymentDto(saved));
});

/**
 * POST /api/payments/refund-request
 * Body: { bookingId }
 */
router.post('/refund-request', authenticate, (req, res) => {
  const { bookingId } = req.body || {};
  if (!bookingId) {
    return res.status(400).json({ error: 'bookingId is required.' });
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  if (!canAccessBookingForPayment(req.user, booking)) {
    return res.status(403).json({ error: 'Forbidden: cannot request refund for this booking.' });
  }

  const payment = db
    .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(bookingId);
  if (!payment) {
    return res.status(404).json({ error: 'No payment record found for this booking.' });
  }
  if (payment.status !== 'Paid') {
    return res.status(409).json({
      error: `Cannot request refund when payment status is "${payment.status}".`,
    });
  }

  const nowIso = new Date().toISOString();
  withTransaction(() => {
    db.prepare(
      "UPDATE payments SET status = 'Refund pending', refund_requested_at = ? WHERE booking_id = ? AND status = 'Paid'"
    ).run(nowIso, bookingId);
    db.prepare("UPDATE bookings SET status = 'Refund pending', updated_at = ? WHERE id = ?").run(
      nowIso,
      bookingId
    );
  });

  const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id);
  return res.json(toPaymentDto(updated));
});

/**
 * POST /api/payments/refund-complete
 * Body: { bookingId }
 * Protected: Property Admin (own property), Platform Admin
 */
router.post(
  '/refund-complete',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { bookingId } = req.body || {};
    if (!bookingId) {
      return res.status(400).json({ error: 'bookingId is required.' });
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (req.user.role === ROLES.PROPERTY_ADMIN && booking.property_id !== req.user.propertyId) {
      return res.status(403).json({ error: 'Forbidden: cannot complete refunds for another property.' });
    }

    const payment = db
      .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(bookingId);
    if (!payment) {
      return res.status(404).json({ error: 'No payment record found for this booking.' });
    }
    if (!['Paid', 'Refund pending'].includes(payment.status)) {
      return res.status(409).json({
        error: `Cannot complete refund when payment status is "${payment.status}".`,
      });
    }

    const nowIso = new Date().toISOString();
    withTransaction(() => {
      db.prepare(
        "UPDATE payments SET status = 'Refunded', refunded_at = ? WHERE booking_id = ? AND status IN ('Paid', 'Refund pending')"
      ).run(nowIso, bookingId);
      db.prepare("UPDATE bookings SET status = 'Refunded', updated_at = ? WHERE id = ?").run(
        nowIso,
        bookingId
      );
    });

    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id);
    return res.json(toPaymentDto(updated));
  }
);

router.post(
  '/settle-balance',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { bookingId, amount, method = 'UPI' } = req.body || {};
    if (!bookingId || !amount) {
      return res.status(400).json({ error: 'bookingId and amount are required.' });
    }
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const paymentId = `pay_${Date.now()}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO payments (
        id, booking_id, amount, currency, method, payment_type, status,
        total_booking_amount, remaining_amount, paid_at
      ) VALUES (?, ?, ?, 'INR', ?, 'Balance', 'Paid', ?, 0, ?)`
    ).run(paymentId, bookingId, Number(amount), method, booking.total_amount, nowIso);

    const created = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
    return res.status(201).json(toPaymentDto(created));
  }
);

router.post(
  '/settle-deposit',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { bookingId, status, notes = '' } = req.body || {};
    if (!bookingId || !['Refunded', 'Partially Deducted'].includes(status)) {
      return res.status(400).json({ error: 'bookingId and valid deposit status (Refunded | Partially Deducted) are required.' });
    }
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const nowIso = new Date().toISOString();
    db.prepare('UPDATE bookings SET deposit_status = ?, deposit_refund_notes = ?, updated_at = ? WHERE id = ?').run(
      status,
      notes,
      nowIso,
      bookingId
    );
    return res.json({ bookingId, depositStatus: status, depositRefundNotes: notes });
  }
);

export default router;
