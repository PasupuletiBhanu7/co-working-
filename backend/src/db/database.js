import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDbPath = path.resolve(__dirname, '../../data/spaceflow.db');
const resolvedDbPath = process.env.DB_PATH
  ? path.resolve(path.resolve(__dirname, '../..'), process.env.DB_PATH)
  : defaultDbPath;

fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });

const SQL = await initSqlJs();
const initialBuffer = fs.existsSync(resolvedDbPath) ? fs.readFileSync(resolvedDbPath) : null;
const rawDb = initialBuffer ? new SQL.Database(initialBuffer) : new SQL.Database();

let inTransaction = false;

function persist() {
  if (inTransaction) return;
  const data = rawDb.export();
  fs.writeFileSync(resolvedDbPath, Buffer.from(data));
}

function normalizeParams(params) {
  if (params.length === 0) return undefined;
  if (params.length === 1 && (Array.isArray(params[0]) || (params[0] && typeof params[0] === 'object'))) {
    return params[0];
  }
  return params;
}

export const db = {
  exec(sql) {
    rawDb.run(sql);
    persist();
  },
  prepare(sql) {
    return {
      run(...params) {
        const bound = normalizeParams(params);
        rawDb.run(sql, bound);
        persist();
        return { changes: rawDb.getRowsModified() };
      },
      get(...params) {
        const stmt = rawDb.prepare(sql);
        try {
          const bound = normalizeParams(params);
          if (bound !== undefined) stmt.bind(bound);
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally {
          stmt.free();
        }
      },
      all(...params) {
        const stmt = rawDb.prepare(sql);
        const rows = [];
        try {
          const bound = normalizeParams(params);
          if (bound !== undefined) stmt.bind(bound);
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          return rows;
        } finally {
          stmt.free();
        }
      },
    };
  },
};

db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  ensureBookingColumns();
  ensureSiteVisitsTable();
  ensureSupportTables();
  ensurePartnerApplicationsTable();
}

export function ensurePartnerApplicationsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS partner_applications (
      id TEXT PRIMARY KEY,
      owner_name TEXT NOT NULL,
      owner_email TEXT NOT NULL,
      owner_phone TEXT NOT NULL,
      business_name TEXT NOT NULL,
      gstin TEXT,
      city TEXT NOT NULL,
      space_category TEXT NOT NULL,
      space_title TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      base_price INTEGER NOT NULL,
      pricing_unit TEXT NOT NULL DEFAULT 'daily',
      amenities TEXT,
      image_url TEXT,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'Pending',
      review_notes TEXT,
      created_at TEXT NOT NULL
    );
  `);
  try {
    db.exec('ALTER TABLE partner_applications ADD COLUMN image_url TEXT;');
  } catch {
    // Column already exists
  }
}

export function ensureSupportTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS support_threads (
      id TEXT PRIMARY KEY,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      customer_phone TEXT,
      space_id TEXT,
      space_name TEXT,
      status TEXT NOT NULL DEFAULT 'Open',
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function ensureSiteVisitsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_visits (
      id TEXT PRIMARY KEY,
      space_id TEXT NOT NULL,
      property_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT,
      visit_type TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      guest_count INTEGER DEFAULT 2,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'Requested',
      created_at TEXT NOT NULL
    );
  `);
}

export function ensureBookingColumns() {
  const cols = db.prepare('PRAGMA table_info(bookings)').all().map((c) => c.name);
  const missing = [
    ['customer_email', 'TEXT'],
    ['customer_phone', 'TEXT'],
    ['organization_event_name', 'TEXT'],
    ['special_requests', 'TEXT'],
    ['security_deposit', 'INTEGER DEFAULT 0'],
    ['deposit_status', "TEXT DEFAULT 'Not Applicable'"],
    ['deposit_refund_notes', 'TEXT'],
  ];
  for (const [col, type] of missing) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE bookings ADD COLUMN ${col} ${type};`);
    }
  }
}

export function withTransaction(fn) {
  inTransaction = true;
  rawDb.run('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    rawDb.run('COMMIT;');
    inTransaction = false;
    persist();
    return result;
  } catch (err) {
    rawDb.run('ROLLBACK;');
    inTransaction = false;
    throw err;
  }
}

export function getDatabasePath() {
  return resolvedDbPath;
}
