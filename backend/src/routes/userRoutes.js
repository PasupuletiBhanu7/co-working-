import { Router } from 'express';
import { db } from '../db/database.js';
import { toPublicUser } from '../db/mappers.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { normalizeRole, ROLES } from '../utils/constants.js';

const router = Router();

/**
 * GET /api/users
 * GET /api/users?role={role}
 * Protected: Platform Admin only.
 * Per API_CONTRACT.md:
 * - With ?role=..., returns a single matching User object.
 * - Without ?role, returns User[].
 */
router.get('/', authenticate, requireRoles(ROLES.PLATFORM_ADMIN), (req, res) => {
  const { role } = req.query;

  if (role) {
    const normalized = normalizeRole(role);
    if (!normalized) {
      return res.status(400).json({ error: `Invalid role filter: ${role}` });
    }
    const row = db
      .prepare('SELECT * FROM users WHERE role = ? ORDER BY created_at ASC LIMIT 1')
      .get(normalized);
    if (!row) {
      return res.status(404).json({ error: `No user found for role ${normalized}` });
    }
    return res.json(toPublicUser(row));
  }

  const rows = db.prepare('SELECT * FROM users ORDER BY created_at ASC').all();
  return res.json(rows.map(toPublicUser));
});

export default router;
