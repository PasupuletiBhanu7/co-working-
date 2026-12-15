import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
import { toPublicUser } from '../db/mappers.js';
import { normalizeRole } from '../utils/constants.js';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required.');
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      propertyId: user.propertyId || null,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Require a valid Bearer JWT and attach req.user (fresh from SQLite).
 */
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Provide Authorization: Bearer <token>.' });
  }

  const token = header.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }
    req.user = toPublicUser(row);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired JWT token.' });
  }
}

/**
 * Optional auth: attaches req.user if a valid Bearer token is present, otherwise continues.
 */
export function optionalAuthenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next();
  }
  const token = header.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (row) {
      req.user = toPublicUser(row);
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

/**
 * Role-based access control middleware.
 * Accepts either friendly names ('Property Admin') or enum keys ('PROPERTY_ADMIN').
 */
export function requireRoles(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r)).filter(Boolean);
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const userRole = normalizeRole(req.user.role);
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        error: `Forbidden: requires role [${normalizedAllowed.join(', ')}], got "${req.user.role}".`,
      });
    }
    return next();
  };
}
