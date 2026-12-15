PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('Customer', 'Property Admin', 'Property Staff', 'Platform Admin')),
  company TEXT,
  property_id TEXT,
  property_name TEXT,
  avatar TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS spaces (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL,
  property_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Co-Working', 'Function Hall')),
  sub_type TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  description TEXT DEFAULT '',
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  operating_hours TEXT NOT NULL,
  images_json TEXT NOT NULL DEFAULT '[]',
  pricing_hourly REAL,
  pricing_daily REAL,
  pricing_weekly REAL,
  pricing_monthly REAL,
  currency TEXT NOT NULL DEFAULT 'INR',
  amenities_json TEXT NOT NULL DEFAULT '[]',
  included_items_json TEXT NOT NULL DEFAULT '[]',
  rules_json TEXT NOT NULL DEFAULT '[]',
  coworking_details_json TEXT,
  function_hall_details_json TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Maintenance')),
  rating REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS space_packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  duration_hours INTEGER,
  description TEXT
);

CREATE TABLE IF NOT EXISTS space_addons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  unit TEXT NOT NULL DEFAULT 'event'
);

CREATE TABLE IF NOT EXISTS blocked_dates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  blocked_date TEXT NOT NULL,
  time_slot TEXT,
  reason TEXT DEFAULT 'Blocked by property admin',
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE (space_id, blocked_date, time_slot)
);

CREATE TABLE IF NOT EXISTS slot_holds (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Converted', 'Expired', 'Released')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id),
  customer_name TEXT NOT NULL,
  space_id TEXT NOT NULL REFERENCES spaces(id),
  space_name TEXT NOT NULL,
  property_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Co-Working', 'Function Hall')),
  sub_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'Pending',
    'Awaiting payment',
    'Confirmed',
    'Rejected',
    'Cancelled',
    'Completed',
    'Refund pending',
    'Refunded'
  )),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  base_amount REAL NOT NULL DEFAULT 0,
  addons_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  gst_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  coworking_fields_json TEXT,
  function_hall_fields_json TEXT,
  hold_id TEXT REFERENCES slot_holds(id),
  rejection_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES users(id),
  base_amount REAL NOT NULL DEFAULT 0,
  gst_rate REAL NOT NULL DEFAULT 0.18,
  gst_amount REAL NOT NULL DEFAULT 0,
  total_booking_amount REAL NOT NULL DEFAULT 0,
  advance_percent INTEGER NOT NULL DEFAULT 100,
  advance_amount REAL NOT NULL DEFAULT 0,
  remaining_amount REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT NOT NULL,
  payment_type TEXT NOT NULL DEFAULT 'Full' CHECK (payment_type IN ('Full', 'Advance', 'Balance')),
  status TEXT NOT NULL CHECK (status IN ('Unpaid', 'Awaiting payment', 'Paid', 'Refund pending', 'Refunded')),
  paid_at TEXT,
  refund_requested_at TEXT,
  refunded_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES bookings(id) ON DELETE SET NULL,
  customer_id TEXT NOT NULL REFERENCES users(id),
  customer_name TEXT NOT NULL,
  rating REAL NOT NULL CHECK (rating >= 1 AND rating <= 5),
  cleanliness REAL CHECK (cleanliness IS NULL OR (cleanliness >= 1 AND cleanliness <= 5)),
  ambience REAL CHECK (ambience IS NULL OR (ambience >= 1 AND ambience <= 5)),
  amenities REAL CHECK (amenities IS NULL OR (amenities >= 1 AND amenities <= 5)),
  staff_support REAL CHECK (staff_support IS NULL OR (staff_support >= 1 AND staff_support <= 5)),
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_spaces_filters ON spaces(category, sub_type, city, property_id, capacity);
CREATE INDEX IF NOT EXISTS idx_bookings_lookup ON bookings(space_id, start_date, time_slot, status);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_property ON bookings(property_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id, status);
CREATE INDEX IF NOT EXISTS idx_slot_holds_lookup ON slot_holds(space_id, start_date, time_slot, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_blocked_dates_lookup ON blocked_dates(space_id, blocked_date);
CREATE INDEX IF NOT EXISTS idx_reviews_space ON reviews(space_id);
