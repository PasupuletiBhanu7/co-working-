USE spaceflow;
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'spaces', COUNT(*) FROM spaces
UNION ALL SELECT 'space_packages', COUNT(*) FROM space_packages
UNION ALL SELECT 'space_addons', COUNT(*) FROM space_addons
UNION ALL SELECT 'blocked_dates', COUNT(*) FROM blocked_dates
UNION ALL SELECT 'slot_holds', COUNT(*) FROM slot_holds
UNION ALL SELECT 'bookings', COUNT(*) FROM bookings
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'site_visits', COUNT(*) FROM site_visits
UNION ALL SELECT 'support_threads', COUNT(*) FROM support_threads
UNION ALL SELECT 'support_messages', COUNT(*) FROM support_messages
UNION ALL SELECT 'partner_applications', COUNT(*) FROM partner_applications
UNION ALL SELECT 'shortlists', COUNT(*) FROM shortlists
UNION ALL SELECT 'booking_team_members', COUNT(*) FROM booking_team_members
UNION ALL SELECT 'booking_visitor_passes', COUNT(*) FROM booking_visitor_passes;
