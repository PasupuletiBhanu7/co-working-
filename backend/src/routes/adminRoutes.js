import { Router } from 'express';
import { db } from '../db/database.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { ROLES, SPACE_CATEGORIES } from '../utils/constants.js';

const router = Router();

/**
 * GET /api/admin/stats
 * Protected: Platform Admin only
 * Response: { totalSpaces, coworkingSpaces, functionHalls, totalBookings, pendingApprovals, totalRevenue }
 */
router.get('/stats', authenticate, requireRoles(ROLES.PLATFORM_ADMIN), (_req, res) => {
  const spaceStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalSpaces,
        COALESCE(SUM(CASE WHEN category = ? THEN 1 ELSE 0 END), 0) AS coworkingSpaces,
        COALESCE(SUM(CASE WHEN category = ? THEN 1 ELSE 0 END), 0) AS functionHalls
       FROM spaces`
    )
    .get(SPACE_CATEGORIES.COWORKING, SPACE_CATEGORIES.FUNCTION_HALL);

  const bookingStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalBookings,
        COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pendingApprovals
       FROM bookings`
    )
    .get();

  const revenueStats = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS totalRevenue FROM payments WHERE status = 'Paid'")
    .get();

  return res.json({
    totalSpaces: spaceStats.totalSpaces,
    coworkingSpaces: spaceStats.coworkingSpaces,
    functionHalls: spaceStats.functionHalls,
    totalBookings: bookingStats.totalBookings,
    pendingApprovals: bookingStats.pendingApprovals,
    totalRevenue: revenueStats.totalRevenue,
  });
});

/**
 * GET /api/admin/properties/:propertyId/stats
 * Protected: Property Admin (own property), Property Staff (own property), Platform Admin
 * Response: { propertyId, spacesCount, bookingsCount, pendingCount, confirmedCount }
 */
router.get(
  '/properties/:propertyId/stats',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { propertyId } = req.params;
    if (
      [ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF].includes(req.user.role) &&
      req.user.propertyId !== propertyId
    ) {
      return res.status(403).json({
        error: 'Forbidden: cannot access stats for another property.',
      });
    }

    const spacesCount = db
      .prepare('SELECT COUNT(*) AS count FROM spaces WHERE property_id = ?')
      .get(propertyId).count;

    const bookingCounts = db
      .prepare(
        `SELECT
          COUNT(*) AS bookingsCount,
          COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pendingCount,
          COALESCE(SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END), 0) AS confirmedCount
         FROM bookings
         WHERE property_id = ?`
      )
      .get(propertyId);

    return res.json({
      propertyId,
      spacesCount,
      bookingsCount: bookingCounts.bookingsCount,
      pendingCount: bookingCounts.pendingCount,
      confirmedCount: bookingCounts.confirmedCount,
    });
  }
);

export default router;
