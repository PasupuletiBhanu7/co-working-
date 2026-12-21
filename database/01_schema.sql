CREATE DATABASE IF NOT EXISTS spaceflow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE spaceflow;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(254) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(191),
  `role` VARCHAR(80) NOT NULL,
  `company` VARCHAR(191),
  `property_id` VARCHAR(191),
  `property_name` VARCHAR(191),
  `avatar` VARCHAR(191),
  `created_at` VARCHAR(32) NOT NULL,
  CHECK (role IN ('Customer', 'Property Admin', 'Property Staff', 'Platform Admin'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spaces` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `property_id` VARCHAR(191) NOT NULL,
  `property_name` VARCHAR(191) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `sub_type` VARCHAR(80) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `city` VARCHAR(191) NOT NULL,
  `address` VARCHAR(191) NOT NULL,
  `description` LONGTEXT DEFAULT (''),
  `capacity` INT NOT NULL,
  `operating_hours` VARCHAR(191) NOT NULL,
  `images_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  `pricing_hourly` DECIMAL(16,4),
  `pricing_daily` DECIMAL(16,4),
  `pricing_weekly` DECIMAL(16,4),
  `pricing_monthly` DECIMAL(16,4),
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `amenities_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  `included_items_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  `rules_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  `coworking_details_json` LONGTEXT,
  `function_hall_details_json` LONGTEXT,
  `status` VARCHAR(80) NOT NULL DEFAULT 'Active',
  `rating` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(32) NOT NULL,
  `updated_at` VARCHAR(32) NOT NULL,
  CHECK (category IN ('Co-Working', 'Function Hall')),
  CHECK (capacity > 0),
  CHECK (status IN ('Active', 'Inactive', 'Maintenance')),
  KEY `idx_spaces_filters` (`category`, `sub_type`, `city`, `property_id`, `capacity`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `space_packages` (
  `id` INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
  `space_id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `price` DECIMAL(16,4) NOT NULL,
  `duration_hours` INT,
  `description` LONGTEXT,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `space_addons` (
  `id` INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
  `space_id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `price` DECIMAL(16,4) NOT NULL,
  `unit` VARCHAR(191) NOT NULL DEFAULT 'event',
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `blocked_dates` (
  `id` INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
  `space_id` VARCHAR(191) NOT NULL,
  `blocked_date` VARCHAR(10) NOT NULL,
  `time_slot` VARCHAR(100),
  `reason` VARCHAR(191) DEFAULT 'Blocked by property admin',
  `created_by` VARCHAR(191),
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE NO ACTION,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  UNIQUE KEY uq_blocked_slot (space_id, blocked_date, time_slot),
  KEY `idx_blocked_dates_lookup` (`space_id`, `blocked_date`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `slot_holds` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `space_id` VARCHAR(191) NOT NULL,
  `customer_id` VARCHAR(191) NOT NULL,
  `start_date` VARCHAR(10) NOT NULL,
  `end_date` VARCHAR(10) NOT NULL,
  `time_slot` VARCHAR(100) NOT NULL,
  `status` VARCHAR(80) NOT NULL DEFAULT 'Active',
  `expires_at` VARCHAR(32) NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  CHECK (status IN ('Active', 'Converted', 'Expired', 'Released')),
  KEY `idx_slot_holds_lookup` (`space_id`, `start_date`, `time_slot`, `status`, `expires_at`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `bookings` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `customer_id` VARCHAR(191) NOT NULL,
  `customer_name` VARCHAR(191) NOT NULL,
  `space_id` VARCHAR(191) NOT NULL,
  `space_name` VARCHAR(191) NOT NULL,
  `property_id` VARCHAR(191) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `sub_type` VARCHAR(80) NOT NULL,
  `status` VARCHAR(80) NOT NULL,
  `start_date` VARCHAR(10) NOT NULL,
  `end_date` VARCHAR(10) NOT NULL,
  `time_slot` VARCHAR(100) NOT NULL,
  `base_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `addons_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `discount_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `gst_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `total_amount` DECIMAL(16,4) NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `coworking_fields_json` LONGTEXT,
  `function_hall_fields_json` LONGTEXT,
  `hold_id` VARCHAR(191),
  `rejection_reason` LONGTEXT,
  `created_at` VARCHAR(32) NOT NULL,
  `updated_at` VARCHAR(32) NOT NULL,
  `customer_email` VARCHAR(254),
  `customer_phone` VARCHAR(191),
  `organization_event_name` VARCHAR(191),
  `special_requests` LONGTEXT,
  `security_deposit` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `deposit_status` VARCHAR(191) NOT NULL DEFAULT 'Not Applicable',
  `deposit_refund_notes` LONGTEXT,
  FOREIGN KEY (`hold_id`) REFERENCES `slot_holds` (`id`) ON DELETE NO ACTION,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE NO ACTION,
  FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE NO ACTION,
  CHECK (category IN ('Co-Working', 'Function Hall')),
  CHECK (deposit_status IN ('Not Applicable', 'Held', 'Refunded', 'Partially Deducted')),
  CHECK (status IN (
    'Pending',
    'Awaiting payment',
    'Confirmed',
    'Rejected',
    'Cancelled',
    'Completed',
    'Refund pending',
    'Refunded'
  )),
  KEY `idx_bookings_property` (`property_id`),
  KEY `idx_bookings_customer` (`customer_id`),
  KEY `idx_bookings_lookup` (`space_id`, `start_date`, `time_slot`, `status`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `booking_id` VARCHAR(191) NOT NULL,
  `customer_id` VARCHAR(191),
  `base_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `gst_rate` DECIMAL(16,4) NOT NULL DEFAULT 0.18,
  `gst_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `total_booking_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `advance_percent` INT NOT NULL DEFAULT 100,
  `advance_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `remaining_amount` DECIMAL(16,4) NOT NULL DEFAULT 0,
  `amount` DECIMAL(16,4) NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `method` VARCHAR(191) NOT NULL,
  `payment_type` VARCHAR(191) NOT NULL DEFAULT 'Full',
  `status` VARCHAR(80) NOT NULL,
  `paid_at` VARCHAR(32),
  `refund_requested_at` VARCHAR(32),
  `refunded_at` VARCHAR(32),
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE NO ACTION,
  FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CHECK (payment_type IN ('Full', 'Advance', 'Balance')),
  CHECK (status IN ('Unpaid', 'Awaiting payment', 'Paid', 'Refund pending', 'Refunded')),
  KEY `idx_payments_booking` (`booking_id`, `status`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `space_id` VARCHAR(191) NOT NULL,
  `booking_id` VARCHAR(191),
  `customer_id` VARCHAR(191) NOT NULL,
  `customer_name` VARCHAR(191) NOT NULL,
  `rating` DECIMAL(16,4) NOT NULL,
  `cleanliness` DECIMAL(16,4),
  `ambience` DECIMAL(16,4),
  `amenities` DECIMAL(16,4),
  `staff_support` DECIMAL(16,4),
  `title` VARCHAR(255),
  `comment` LONGTEXT NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE NO ACTION,
  FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  CHECK (rating >= 1 AND rating <= 5),
  CHECK (cleanliness IS NULL OR (cleanliness >= 1 AND cleanliness <= 5)),
  CHECK (ambience IS NULL OR (ambience >= 1 AND ambience <= 5)),
  CHECK (amenities IS NULL OR (amenities >= 1 AND amenities <= 5)),
  CHECK (staff_support IS NULL OR (staff_support >= 1 AND staff_support <= 5)),
  KEY `idx_reviews_space` (`space_id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `site_visits` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `space_id` VARCHAR(191) NOT NULL,
  `property_id` VARCHAR(191) NOT NULL,
  `customer_name` VARCHAR(191) NOT NULL,
  `customer_phone` VARCHAR(191) NOT NULL,
  `customer_email` VARCHAR(254),
  `visit_type` VARCHAR(191) NOT NULL,
  `preferred_date` VARCHAR(10) NOT NULL,
  `time_slot` VARCHAR(100) NOT NULL,
  `guest_count` INT DEFAULT 2,
  `notes` LONGTEXT,
  `status` VARCHAR(80) NOT NULL DEFAULT 'Requested',
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE,
  CHECK (status IN ('Requested', 'Confirmed', 'Completed', 'Cancelled')),
  KEY `idx_site_visits_property` (`property_id`, `status`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `support_threads` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `customer_id` VARCHAR(191),
  `customer_name` VARCHAR(191) NOT NULL,
  `customer_email` VARCHAR(254),
  `customer_phone` VARCHAR(191),
  `space_id` VARCHAR(191),
  `space_name` VARCHAR(191),
  `status` VARCHAR(80) NOT NULL DEFAULT 'Open',
  `updated_at` VARCHAR(32) NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  CHECK (status IN ('Open', 'Replied', 'Resolved')),
  KEY `idx_support_threads_customer` (`customer_id`, `status`, `updated_at`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `support_messages` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `thread_id` VARCHAR(191) NOT NULL,
  `sender_role` VARCHAR(191) NOT NULL,
  `sender_name` VARCHAR(191) NOT NULL,
  `message` LONGTEXT NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`thread_id`) REFERENCES `support_threads` (`id`) ON DELETE CASCADE,
  KEY `idx_support_messages_thread` (`thread_id`, `created_at`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `partner_applications` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `owner_name` VARCHAR(191) NOT NULL,
  `owner_email` VARCHAR(254) NOT NULL,
  `owner_phone` VARCHAR(191) NOT NULL,
  `business_name` VARCHAR(191) NOT NULL,
  `gstin` VARCHAR(191),
  `city` VARCHAR(191) NOT NULL,
  `space_category` VARCHAR(191) NOT NULL,
  `space_title` VARCHAR(191) NOT NULL,
  `capacity` INT NOT NULL,
  `base_price` DECIMAL(16,4) NOT NULL,
  `pricing_unit` VARCHAR(191) NOT NULL DEFAULT 'daily',
  `amenities` LONGTEXT,
  `image_url` LONGTEXT,
  `description` LONGTEXT,
  `status` VARCHAR(80) NOT NULL DEFAULT 'Pending',
  `review_notes` LONGTEXT,
  `created_at` VARCHAR(32) NOT NULL,
  CHECK (space_category IN ('Co-Working', 'Function Hall')),
  CHECK (pricing_unit IN ('hourly', 'daily', 'weekly', 'monthly')),
  CHECK (capacity > 0),
  CHECK (base_price > 0),
  CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  KEY `idx_partner_apps_status` (`status`, `created_at`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `shortlists` (
  `id` BIGINT NOT NULL PRIMARY KEY AUTO_INCREMENT,
  `owner_key` VARCHAR(128) NOT NULL,
  `space_id` VARCHAR(191) NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  UNIQUE KEY `uq_shortlist_owner_space` (`owner_key`, `space_id`),
  FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `booking_team_members` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `booking_id` VARCHAR(191) NOT NULL,
  `member_label` VARCHAR(255) NOT NULL,
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  KEY `idx_team_members_booking` (`booking_id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `booking_visitor_passes` (
  `id` VARCHAR(191) NOT NULL PRIMARY KEY,
  `booking_id` VARCHAR(191) NOT NULL,
  `visitor_name` VARCHAR(255) NOT NULL,
  `visitor_phone` VARCHAR(64),
  `visit_time` VARCHAR(64) NOT NULL,
  `visit_date` VARCHAR(32) NOT NULL,
  `host_name` VARCHAR(255),
  `status` VARCHAR(32) NOT NULL DEFAULT 'Issued',
  `created_at` VARCHAR(32) NOT NULL,
  FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  KEY `idx_visitor_passes_booking` (`booking_id`)
) ENGINE=InnoDB;

