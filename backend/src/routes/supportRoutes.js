import { Router } from 'express';
import { db } from '../db/database.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/my-thread', (req, res) => {
  const customerEmail = req.query.email || '';
  const customerId = req.query.customerId || '';
  let thread = null;

  if (customerId) {
    thread = db
      .prepare('SELECT * FROM support_threads WHERE customer_id = ? ORDER BY updated_at DESC LIMIT 1')
      .get(customerId);
  } else if (customerEmail) {
    thread = db
      .prepare('SELECT * FROM support_threads WHERE customer_email = ? ORDER BY updated_at DESC LIMIT 1')
      .get(customerEmail);
  }

  if (!thread) {
    return res.json({ thread: null, messages: [] });
  }

  const messages = db
    .prepare('SELECT * FROM support_messages WHERE thread_id = ? ORDER BY created_at ASC')
    .all(thread.id);

  return res.json({ thread, messages });
});

router.post('/messages', (req, res) => {
  const {
    threadId,
    customerId = '',
    customerName = 'Guest',
    customerEmail = '',
    customerPhone = '',
    spaceId = '',
    spaceName = '',
    message,
  } = req.body || {};

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message text is required.' });
  }

  const now = new Date().toISOString();
  let activeThreadId = threadId;

  if (!activeThreadId) {
    const existing = customerId
      ? db.prepare("SELECT id FROM support_threads WHERE customer_id = ? AND status != 'Resolved' ORDER BY updated_at DESC LIMIT 1").get(customerId)
      : null;
    if (existing) {
      activeThreadId = existing.id;
    } else {
      activeThreadId = `thr_${Date.now()}`;
      db.prepare(
        `INSERT INTO support_threads (
          id, customer_id, customer_name, customer_email, customer_phone, space_id, space_name, status, updated_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Open', ?, ?)`
      ).run(activeThreadId, customerId, customerName, customerEmail, customerPhone, spaceId, spaceName, now, now);
    }
  }

  const msgId = `msg_${Date.now()}`;
  db.prepare(
    `INSERT INTO support_messages (id, thread_id, sender_role, sender_name, message, created_at)
     VALUES (?, ?, 'Customer', ?, ?, ?)`
  ).run(msgId, activeThreadId, customerName, message.trim(), now);

  db.prepare("UPDATE support_threads SET status = 'Open', updated_at = ? WHERE id = ?").run(now, activeThreadId);

  const thread = db.prepare('SELECT * FROM support_threads WHERE id = ?').get(activeThreadId);
  const messages = db.prepare('SELECT * FROM support_messages WHERE thread_id = ? ORDER BY created_at ASC').all(activeThreadId);

  return res.status(201).json({ thread, messages });
});

router.get(
  '/threads',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF, ROLES.PLATFORM_ADMIN),
  (_req, res) => {
    const threads = db.prepare('SELECT * FROM support_threads ORDER BY updated_at DESC').all();
    return res.json(threads);
  }
);

router.get('/threads/:threadId', authenticate, (req, res) => {
  const thread = db.prepare('SELECT * FROM support_threads WHERE id = ?').get(req.params.threadId);
  if (!thread) return res.status(404).json({ error: 'Thread not found.' });
  const messages = db
    .prepare('SELECT * FROM support_messages WHERE thread_id = ? ORDER BY created_at ASC')
    .all(thread.id);
  return res.json({ thread, messages });
});

router.post(
  '/threads/:threadId/reply',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { message } = req.body || {};
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Reply message is required.' });
    }
    const thread = db.prepare('SELECT * FROM support_threads WHERE id = ?').get(req.params.threadId);
    if (!thread) return res.status(404).json({ error: 'Thread not found.' });

    const now = new Date().toISOString();
    const msgId = `msg_${Date.now()}`;
    db.prepare(
      `INSERT INTO support_messages (id, thread_id, sender_role, sender_name, message, created_at)
       VALUES (?, ?, 'Admin', ?, ?, ?)`
    ).run(msgId, thread.id, req.user.name || 'SpaceFlow Admin', message.trim(), now);

    db.prepare("UPDATE support_threads SET status = 'Replied', updated_at = ? WHERE id = ?").run(now, thread.id);

    const updatedThread = db.prepare('SELECT * FROM support_threads WHERE id = ?').get(thread.id);
    const messages = db.prepare('SELECT * FROM support_messages WHERE thread_id = ? ORDER BY created_at ASC').all(thread.id);
    return res.status(201).json({ thread: updatedThread, messages });
  }
);

router.patch(
  '/threads/:threadId/status',
  authenticate,
  requireRoles(ROLES.PROPERTY_ADMIN, ROLES.PROPERTY_STAFF, ROLES.PLATFORM_ADMIN),
  (req, res) => {
    const { status } = req.body || {};
    if (!['Open', 'Replied', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE support_threads SET status = ?, updated_at = ? WHERE id = ?').run(status, now, req.params.threadId);
    const thread = db.prepare('SELECT * FROM support_threads WHERE id = ?').get(req.params.threadId);
    return res.json(thread);
  }
);

export default router;
