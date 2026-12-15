import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { toPublicUser } from '../db/mappers.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

/**
 * POST /api/auth/login
 * Body: { email, password? }
 * Returns: { user, token }
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const row = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
    .get(email.trim());

  if (!row) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Verify password when supplied; allows passwordless demo login per API_CONTRACT.md ({ email, password? })
  if (password !== undefined && password !== null && password !== '') {
    const valid = bcrypt.compareSync(String(password), row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
  }

  const user = toPublicUser(row);
  const token = signToken(user);
  return res.json({ user, token });
});

/**
 * POST /api/auth/register
 * Body: { name, email, password, phone?, company? }
 * Always registers as Customer to prevent privilege escalation.
 */
router.post('/register', (req, res) => {
  const { name, email, password, phone, company } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const id = `usr_${Date.now()}`;
  const passwordHash = bcrypt.hashSync(String(password), 10);
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, phone, role, company, avatar, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    String(name).trim(),
    normalizedEmail,
    passwordHash,
    phone || null,
    ROLES.CUSTOMER,
    company || null,
    initials,
    nowIso
  );

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const user = toPublicUser(created);
  const token = signToken(user);
  return res.status(201).json({ user, token });
});

/**
 * GET /api/auth/me
 * Returns current authenticated user profile.
 */
router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
