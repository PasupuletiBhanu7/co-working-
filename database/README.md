# MySQL database

Execute scripts in MySQL Workbench against MySQL Server 8.0.16+:

- **Fresh database:** `01_schema.sql`, optionally `02_demo_data.sql` (one time into a fresh schema), optionally `03_app_user.example.sql` after changing the password, then `04_verify.sql`.
- **Existing database (created from the older 13-table schema):** run `05_migrate_existing_db.sql` once, then `04_verify.sql`. It safely adds the missing columns (`reviews.title`, `partner_applications.image_url`), widens `bookings.security_deposit` and `partner_applications.base_price` to `DECIMAL(16,4)`, creates the 3 new tables (`shortlists`, `booking_team_members`, `booking_visitor_passes`), and adds missing foreign keys/indexes without dropping existing data.

The seed is based on the original lossless SQLite export (text represented in UTF-8 hex to avoid SQL escaping problems) plus sample records for the new tables. Dates/timestamps retain the source's ISO string format; monetary fields use `DECIMAL(16,4)`.

Expected table counts after fresh `01_schema.sql` + `02_demo_data.sql`: `users` 4, `spaces` 9, `space_packages` 7, `space_addons` 22, `blocked_dates` 2, `slot_holds` 0, `bookings` 9, `payments` 6, `reviews` 4, `site_visits` 0, `support_threads` 0, `support_messages` 0, `partner_applications` 0, `shortlists` 2, `booking_team_members` 2, `booking_visitor_passes` 1.

Use a fresh non-demo database and provision accounts securely for production. Do not run demo seed repeatedly or on existing business data.
