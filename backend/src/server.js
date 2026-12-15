import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getDatabasePath } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import spaceRoutes from './routes/spaceRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import siteVisitRoutes from './routes/siteVisitRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import partnerRoutes from './routes/partnerRoutes.js';

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no origin (curl, Postman, server-to-server) or whitelisted origins
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS origin not allowed: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'SpaceFlow Backend API',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/spaces', spaceRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/site-visits', siteVisitRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/partners', partnerRoutes);
  app.use('/api/reviews', reviewRoutes);

  // 404 handler for unknown routes
  app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    if (err?.message?.startsWith('CORS origin not allowed')) {
      return res.status(403).json({ error: err.message });
    }
    console.error('[SpaceFlow API Error]', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

// Initialize schema & seed on startup if empty
seedDatabase();

const isDirectRun =
  process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`).href;

if (isDirectRun) {
  const PORT = Number(process.env.PORT || 5000);
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`SpaceFlow Backend API running at http://localhost:${PORT}/api`);
    console.log(`SQLite database: ${getDatabasePath()}`);
  });
}
