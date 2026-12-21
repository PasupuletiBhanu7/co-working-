-- Safe, idempotent upgrade script for an EXISTING `spaceflow` database (MySQL 8.0.16+).
-- Brings the original 13-table schema in line with the current ASP.NET Core backend
-- without dropping or overwriting existing business records.
USE spaceflow;

-- 1) Add missing columns required by SpaceService & OtherService
DROP PROCEDURE IF EXISTS sp_spaceflow_migrate_20261221;
DELIMITER $$
CREATE PROCEDURE sp_spaceflow_migrate_20261221()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reviews' AND COLUMN_NAME = 'title'
  ) THEN
    ALTER TABLE `reviews` ADD COLUMN `title` VARCHAR(255) NULL AFTER `staff_support`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'partner_applications' AND COLUMN_NAME = 'image_url'
  ) THEN
    ALTER TABLE `partner_applications` ADD COLUMN `image_url` LONGTEXT NULL AFTER `amenities`;
  END IF;

  -- 2) Widen integer monetary columns to DECIMAL(16,4)
  --    Temporarily disable SQL_SAFE_UPDATES so MySQL Workbench doesn't throw Error 1175
  SET @prev_sql_safe_updates = @@SQL_SAFE_UPDATES;
  SET SQL_SAFE_UPDATES = 0;
  UPDATE `bookings` SET `security_deposit` = 0 WHERE `security_deposit` IS NULL;
  UPDATE `bookings` SET `deposit_status` = 'Not Applicable' WHERE `deposit_status` IS NULL;
  SET SQL_SAFE_UPDATES = @prev_sql_safe_updates;

  ALTER TABLE `bookings`
    MODIFY COLUMN `security_deposit` DECIMAL(16,4) NOT NULL DEFAULT 0,
    MODIFY COLUMN `deposit_status` VARCHAR(191) NOT NULL DEFAULT 'Not Applicable';

  ALTER TABLE `partner_applications`
    MODIFY COLUMN `base_price` DECIMAL(16,4) NOT NULL;

  -- 3) Add useful indexes if missing
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_visits' AND INDEX_NAME = 'idx_site_visits_property'
  ) THEN
    CREATE INDEX `idx_site_visits_property` ON `site_visits` (`property_id`, `status`);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_threads' AND INDEX_NAME = 'idx_support_threads_customer'
  ) THEN
    CREATE INDEX `idx_support_threads_customer` ON `support_threads` (`customer_id`, `status`, `updated_at`);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_messages' AND INDEX_NAME = 'idx_support_messages_thread'
  ) THEN
    CREATE INDEX `idx_support_messages_thread` ON `support_messages` (`thread_id`, `created_at`);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'partner_applications' AND INDEX_NAME = 'idx_partner_apps_status'
  ) THEN
    CREATE INDEX `idx_partner_apps_status` ON `partner_applications` (`status`, `created_at`);
  END IF;

  -- 4) Add missing foreign keys if missing (note: support_threads.customer_id and space_id
  --    intentionally allow '' for guest/general threads, so no FK is added on those columns).
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'site_visits' AND CONSTRAINT_NAME = 'fk_site_visits_space'
  ) THEN
    ALTER TABLE `site_visits`
      ADD CONSTRAINT `fk_site_visits_space`
      FOREIGN KEY (`space_id`) REFERENCES `spaces` (`id`) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'support_messages' AND CONSTRAINT_NAME = 'fk_msg_thread'
  ) THEN
    ALTER TABLE `support_messages`
      ADD CONSTRAINT `fk_msg_thread`
      FOREIGN KEY (`thread_id`) REFERENCES `support_threads` (`id`) ON DELETE CASCADE;
  END IF;
END$$
DELIMITER ;

CALL sp_spaceflow_migrate_20261221();
DROP PROCEDURE IF EXISTS sp_spaceflow_migrate_20261221;

-- 5) Create the 3 missing tables used by ShortlistController and BookingController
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
