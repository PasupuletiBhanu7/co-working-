using System.Globalization;
using System.Text.Json;
using MySqlConnector;

namespace SpaceFlow.Api.Data;

public static class DbInitializer
{
    public static void EnsureInitialized(string connectionString, ILogger logger)
    {
        try
        {
            var csb = new MySqlConnectionStringBuilder(connectionString);
            if (!string.IsNullOrWhiteSpace(csb.Database))
            {
                var dbName = csb.Database;
                csb.Database = "";
                using var rootConn = new MySqlConnection(csb.ConnectionString);
                rootConn.Open();
                using var cmd = rootConn.CreateCommand();
                cmd.CommandText = $"CREATE DATABASE IF NOT EXISTS `{dbName.Replace("`", "")}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;";
                cmd.ExecuteNonQuery();
            }

            using var db = new ApplicationDbContext(connectionString);
            EnsureTables(db);
            SeedIfEmpty(db);
        }
        catch (MySqlException ex)
        {
            logger.LogWarning(ex, "Could not auto-initialize MySQL schema/seed on startup. Ensure MySQL is running and connection string is valid.");
        }
    }

    static void EnsureTables(ApplicationDbContext db)
    {
        string[] ddl =
        [
            """
            CREATE TABLE IF NOT EXISTS users (
              id VARCHAR(64) PRIMARY KEY,
              name VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL UNIQUE,
              password_hash VARCHAR(255) NOT NULL,
              phone VARCHAR(64) NULL,
              role VARCHAR(64) NOT NULL,
              company VARCHAR(255) NULL,
              property_id VARCHAR(64) NULL,
              property_name VARCHAR(255) NULL,
              avatar VARCHAR(32) NULL,
              created_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS spaces (
              id VARCHAR(64) PRIMARY KEY,
              property_id VARCHAR(64) NOT NULL,
              property_name VARCHAR(255) NOT NULL,
              category VARCHAR(64) NOT NULL,
              sub_type VARCHAR(128) NOT NULL,
              name VARCHAR(255) NOT NULL,
              city VARCHAR(128) NOT NULL,
              address VARCHAR(512) NOT NULL,
              description TEXT NULL,
              capacity INT NOT NULL,
              operating_hours VARCHAR(255) NOT NULL,
              images_json LONGTEXT NOT NULL,
              pricing_hourly DECIMAL(12,2) NULL,
              pricing_daily DECIMAL(12,2) NULL,
              pricing_weekly DECIMAL(12,2) NULL,
              pricing_monthly DECIMAL(12,2) NULL,
              currency VARCHAR(16) NOT NULL DEFAULT 'INR',
              amenities_json LONGTEXT NOT NULL,
              included_items_json LONGTEXT NOT NULL,
              rules_json LONGTEXT NOT NULL,
              coworking_details_json LONGTEXT NULL,
              function_hall_details_json LONGTEXT NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Active',
              rating DECIMAL(3,1) NOT NULL DEFAULT 0,
              created_at VARCHAR(64) NOT NULL,
              updated_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS space_packages (
              id BIGINT AUTO_INCREMENT PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              name VARCHAR(255) NOT NULL,
              price DECIMAL(12,2) NOT NULL,
              duration_hours INT NULL,
              description TEXT NULL,
              CONSTRAINT fk_pkg_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS space_addons (
              id BIGINT AUTO_INCREMENT PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              name VARCHAR(255) NOT NULL,
              price DECIMAL(12,2) NOT NULL,
              unit VARCHAR(64) NOT NULL DEFAULT 'event',
              CONSTRAINT fk_addon_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS blocked_dates (
              id BIGINT AUTO_INCREMENT PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              blocked_date VARCHAR(32) NOT NULL,
              time_slot VARCHAR(128) NULL,
              reason VARCHAR(512) NULL,
              created_by VARCHAR(64) NULL,
              created_at VARCHAR(64) NOT NULL,
              UNIQUE KEY uq_blocked_space_date_slot (space_id, blocked_date, time_slot),
              CONSTRAINT fk_blocked_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS slot_holds (
              id VARCHAR(64) PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              customer_id VARCHAR(64) NOT NULL,
              start_date VARCHAR(32) NOT NULL,
              end_date VARCHAR(32) NOT NULL,
              time_slot VARCHAR(128) NOT NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Active',
              expires_at VARCHAR(64) NOT NULL,
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_hold_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS bookings (
              id VARCHAR(64) PRIMARY KEY,
              customer_id VARCHAR(64) NOT NULL,
              customer_name VARCHAR(255) NOT NULL,
              customer_email VARCHAR(255) NULL,
              customer_phone VARCHAR(64) NULL,
              organization_event_name VARCHAR(255) NULL,
              special_requests TEXT NULL,
              space_id VARCHAR(64) NOT NULL,
              space_name VARCHAR(255) NOT NULL,
              property_id VARCHAR(64) NOT NULL,
              category VARCHAR(64) NOT NULL,
              sub_type VARCHAR(128) NOT NULL,
              status VARCHAR(64) NOT NULL,
              start_date VARCHAR(32) NOT NULL,
              end_date VARCHAR(32) NOT NULL,
              time_slot VARCHAR(128) NOT NULL,
              base_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              addons_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              total_amount DECIMAL(12,2) NOT NULL,
              currency VARCHAR(16) NOT NULL DEFAULT 'INR',
              coworking_fields_json LONGTEXT NULL,
              function_hall_fields_json LONGTEXT NULL,
              hold_id VARCHAR(64) NULL,
              booking_request_key VARCHAR(64) NULL,
              rejection_reason TEXT NULL,
              security_deposit DECIMAL(12,2) NOT NULL DEFAULT 0,
              deposit_status VARCHAR(64) NOT NULL DEFAULT 'Not Applicable',
              deposit_refund_notes TEXT NULL,
              created_at VARCHAR(64) NOT NULL,
              updated_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS payments (
              id VARCHAR(64) PRIMARY KEY,
              booking_id VARCHAR(64) NOT NULL,
              customer_id VARCHAR(64) NULL,
              base_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.18,
              gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              total_booking_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              advance_percent INT NOT NULL DEFAULT 100,
              advance_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              remaining_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
              amount DECIMAL(12,2) NOT NULL,
              currency VARCHAR(16) NOT NULL DEFAULT 'INR',
              method VARCHAR(64) NOT NULL,
              payment_type VARCHAR(32) NOT NULL DEFAULT 'Full',
              status VARCHAR(64) NOT NULL,
              paid_at VARCHAR(64) NULL,
              refund_requested_at VARCHAR(64) NULL,
              refunded_at VARCHAR(64) NULL,
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_pay_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS reviews (
              id VARCHAR(64) PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              booking_id VARCHAR(64) NULL,
              customer_id VARCHAR(64) NOT NULL,
              customer_name VARCHAR(255) NOT NULL,
              rating DECIMAL(3,1) NOT NULL,
              cleanliness DECIMAL(3,1) NULL,
              ambience DECIMAL(3,1) NULL,
              amenities DECIMAL(3,1) NULL,
              staff_support DECIMAL(3,1) NULL,
              title VARCHAR(255) NULL,
              comment TEXT NOT NULL,
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_rev_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS site_visits (
              id VARCHAR(64) PRIMARY KEY,
              space_id VARCHAR(64) NOT NULL,
              property_id VARCHAR(64) NOT NULL,
              customer_name VARCHAR(255) NOT NULL,
              customer_phone VARCHAR(64) NOT NULL,
              customer_email VARCHAR(255) NULL,
              visit_type VARCHAR(64) NOT NULL DEFAULT 'Site Visit',
              preferred_date VARCHAR(32) NOT NULL,
              time_slot VARCHAR(128) NOT NULL,
              guest_count INT NOT NULL DEFAULT 2,
              notes TEXT NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Requested',
              created_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS partner_applications (
              id VARCHAR(64) PRIMARY KEY,
              owner_name VARCHAR(255) NOT NULL,
              owner_email VARCHAR(255) NOT NULL,
              owner_phone VARCHAR(64) NOT NULL,
              business_name VARCHAR(255) NOT NULL,
              gstin VARCHAR(64) NULL,
              city VARCHAR(128) NOT NULL,
              space_category VARCHAR(64) NOT NULL,
              space_title VARCHAR(255) NOT NULL,
              capacity INT NOT NULL,
              base_price DECIMAL(12,2) NOT NULL,
              pricing_unit VARCHAR(32) NOT NULL DEFAULT 'daily',
              amenities TEXT NULL,
              image_url TEXT NULL,
              description TEXT NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Pending',
              review_notes TEXT NULL,
              created_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS support_threads (
              id VARCHAR(64) PRIMARY KEY,
              customer_id VARCHAR(64) NULL,
              customer_name VARCHAR(255) NOT NULL,
              customer_email VARCHAR(255) NULL,
              customer_phone VARCHAR(64) NULL,
              space_id VARCHAR(64) NULL,
              space_name VARCHAR(255) NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Open',
              updated_at VARCHAR(64) NOT NULL,
              created_at VARCHAR(64) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS support_messages (
              id VARCHAR(64) PRIMARY KEY,
              thread_id VARCHAR(64) NOT NULL,
              sender_role VARCHAR(64) NOT NULL,
              sender_name VARCHAR(255) NOT NULL,
              message TEXT NOT NULL,
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_msg_thread FOREIGN KEY (thread_id) REFERENCES support_threads(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS shortlists (
              id BIGINT AUTO_INCREMENT PRIMARY KEY,
              owner_key VARCHAR(128) NOT NULL,
              space_id VARCHAR(64) NOT NULL,
              created_at VARCHAR(64) NOT NULL,
              UNIQUE KEY uq_shortlist_owner_space (owner_key, space_id),
              CONSTRAINT fk_shortlist_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS booking_team_members (
              id VARCHAR(64) PRIMARY KEY,
              booking_id VARCHAR(64) NOT NULL,
              member_label VARCHAR(255) NOT NULL,
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_team_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """,
            """
            CREATE TABLE IF NOT EXISTS booking_visitor_passes (
              id VARCHAR(64) PRIMARY KEY,
              booking_id VARCHAR(64) NOT NULL,
              visitor_name VARCHAR(255) NOT NULL,
              visitor_phone VARCHAR(64) NULL,
              visit_time VARCHAR(64) NOT NULL,
              visit_date VARCHAR(32) NOT NULL,
              host_name VARCHAR(255) NULL,
              status VARCHAR(32) NOT NULL DEFAULT 'Issued',
              created_at VARCHAR(64) NOT NULL,
              CONSTRAINT fk_pass_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """
        ];

        foreach (var sql in ddl)
            db.Run(sql);

        var hasTitle = db.One("SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='reviews' AND COLUMN_NAME='title'")?.N("cnt") ?? 0;
        if (hasTitle == 0)
            db.Run("ALTER TABLE reviews ADD COLUMN title VARCHAR(255) NULL AFTER staff_support");

        var hasRequestKey = db.One("SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='bookings' AND COLUMN_NAME='booking_request_key'")?.N("cnt") ?? 0;
        if (hasRequestKey == 0)
            db.Run("ALTER TABLE bookings ADD COLUMN booking_request_key VARCHAR(64) NULL AFTER hold_id");
        var hasRequestKeyIndex = db.One("SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='bookings' AND INDEX_NAME='uq_booking_request_key'")?.N("cnt") ?? 0;
        if (hasRequestKeyIndex == 0)
            db.Run("CREATE UNIQUE INDEX uq_booking_request_key ON bookings(booking_request_key)");

        var paymentStatusConstraint = db.One("SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='payments' AND CONSTRAINT_NAME='payments_chk_2'")?.N("cnt") ?? 0;
        if (paymentStatusConstraint > 0)
        {
            db.Run("ALTER TABLE payments DROP CONSTRAINT payments_chk_2");
            db.Run("ALTER TABLE payments ADD CONSTRAINT payments_chk_2 CHECK(status IN ('Unpaid','Awaiting payment','Paid','Refund pending','Refunded','Payment Pending','Payment Successful','Payment Failed','Payment Cancelled'))");
        }
    }

    static void SeedIfEmpty(ApplicationDbContext db)
    {
        var userCount = db.One("SELECT COUNT(*) AS count FROM users")?.N("count") ?? 0;
        var spaceCount = db.One("SELECT COUNT(*) AS count FROM spaces")?.N("count") ?? 0;
        if (userCount > 0 && spaceCount > 0) return;

        var now = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture);
        var passwordHash = BCrypt.Net.BCrypt.HashPassword("SpaceFlow@123", 10);

        db.Begin();
        try
        {
            if (userCount == 0)
            {
                (string id, string name, string email, string phone, string role, string? company, string? propId, string? propName, string avatar)[] users =
                [
                    ("usr_cust_01", "Aarav Sharma", "aarav.sharma@example.com", "+91 98765 43210", "Customer", "PixelCraft Studios", null, null, "AS"),
                    ("usr_padm_01", "Priya Nair", "priya.nair@urbanhub.in", "+91 98201 11223", "Property Admin", null, "prop_01", "UrbanHub Bengaluru", "PN"),
                    ("usr_pstf_01", "Rohan Verma", "rohan.verma@urbanhub.in", "+91 98111 44556", "Property Staff", null, "prop_01", "UrbanHub Bengaluru", "RV"),
                    ("usr_plat_01", "Meera Krishnan", "meera.k@spaceflow.io", "+91 99000 77889", "Platform Admin", null, null, null, "MK")
                ];
                foreach (var u in users)
                {
                    db.Insert("users", new Row
                    {
                        ["id"] = u.id,
                        ["name"] = u.name,
                        ["email"] = u.email,
                        ["password_hash"] = passwordHash,
                        ["phone"] = u.phone,
                        ["role"] = u.role,
                        ["company"] = u.company,
                        ["property_id"] = u.propId,
                        ["property_name"] = u.propName,
                        ["avatar"] = u.avatar,
                        ["created_at"] = now
                    });
                }
            }

            if (spaceCount == 0)
            {
                SeedSpacesAndCatalog(db, now);
                SeedBookingsPaymentsReviews(db, now);
            }

            db.Commit();
        }
        catch
        {
            db.Rollback();
            throw;
        }
    }

    static void SeedSpacesAndCatalog(ApplicationDbContext db, string now)
    {
        void AddSpace(
            string id, string propId, string propName, string cat, string sub, string name, string city, string addr,
            string desc, int cap, string hours, string[] imgs, decimal? hourly, decimal? daily, decimal? weekly, decimal? monthly,
            string[] amenities, string[] included, string[] rules, object? cwDetails, object? fhDetails, decimal rating,
            (string name, decimal price)[] packages, (string name, decimal price, string unit)[] addons)
        {
            db.Insert("spaces", new Row
            {
                ["id"] = id,
                ["property_id"] = propId,
                ["property_name"] = propName,
                ["category"] = cat,
                ["sub_type"] = sub,
                ["name"] = name,
                ["city"] = city,
                ["address"] = addr,
                ["description"] = desc,
                ["capacity"] = cap,
                ["operating_hours"] = hours,
                ["images_json"] = JsonSerializer.Serialize(imgs),
                ["pricing_hourly"] = hourly,
                ["pricing_daily"] = daily,
                ["pricing_weekly"] = weekly,
                ["pricing_monthly"] = monthly,
                ["currency"] = "INR",
                ["amenities_json"] = JsonSerializer.Serialize(amenities),
                ["included_items_json"] = JsonSerializer.Serialize(included),
                ["rules_json"] = JsonSerializer.Serialize(rules),
                ["coworking_details_json"] = cwDetails == null ? null : JsonSerializer.Serialize(cwDetails),
                ["function_hall_details_json"] = fhDetails == null ? null : JsonSerializer.Serialize(fhDetails),
                ["status"] = "Active",
                ["rating"] = rating,
                ["created_at"] = now,
                ["updated_at"] = now
            });
            foreach (var p in packages)
                db.Insert("space_packages", new Row { ["space_id"] = id, ["name"] = p.name, ["price"] = p.price });
            foreach (var a in addons)
                db.Insert("space_addons", new Row { ["space_id"] = id, ["name"] = a.name, ["price"] = a.price, ["unit"] = a.unit });
        }

        AddSpace(
            "spc_cw_01", "prop_01", "UrbanHub Bengaluru", "Co-Working", "Hot Desk", "Flexi Zone — Open Hot Desk",
            "Bengaluru", "100 Feet Rd, Indiranagar, Bengaluru 560038",
            "Sunlit open-plan workspace designed for solo creators, remote engineers, and freelancers seeking quiet focus.",
            40, "24/7 Access (Staffed 08:00 AM – 08:00 PM)",
            ["https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1527192491265-7e15c55b1ed2?auto=format&fit=crop&w=900&q=80"],
            150, 650, 3200, 8500,
            ["Wi-Fi", "Power Backup", "Coffee & Tea", "Printing", "Ergonomic Chair"],
            ["1 Gbps Fiber Wi-Fi", "Unlimited filter coffee & tea", "Power & USB-C outlets", "Common lounge access"],
            ["Keep phone calls in designated phone booths", "Clean desk policy at the end of each day", "No outside food at shared desks (pantry available)"],
            new { deskCount = 40, availableDesks = 18, accessHours = "24/7", lockerAvailable = true }, null, 4.7m,
            [], [("Dedicated Locker", 500, "month"), ("24-inch External Monitor", 250, "day"), ("Color Printing Pack (50 pages)", 300, "pack")]
        );

        AddSpace(
            "spc_cw_02", "prop_01", "UrbanHub Bengaluru", "Co-Working", "Dedicated Desk", "Studio Bay — Dedicated Desk",
            "Bengaluru", "100 Feet Rd, Indiranagar, Bengaluru 560038",
            "Your own permanent desk in a calm, curated bay with lockable storage and meeting room credits.",
            20, "24/7 Keycard Access",
            ["https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=900&q=80"],
            null, null, 4000, 12000,
            ["Wi-Fi", "Locker", "24/7 Access", "Meeting Credits", "Monitor Stand"],
            ["Permanent desk & lockable pedestal", "1 Gbps Fiber Wi-Fi", "4 hrs/mo Meeting Room credits", "Mail & courier handling"],
            ["Minimum 1-month commitment for monthly plan", "Guest visitors must sign in at reception", "Quiet hours after 08:00 PM"],
            new { deskCount = 20, availableDesks = 6, accessHours = "24/7", lockerAvailable = true }, null, 4.8m,
            [], [("Reserved Basement Parking", 1800, "month"), ("Extra Meeting Room Credits (5 hrs)", 2000, "pack")]
        );

        AddSpace(
            "spc_cw_03", "prop_01", "UrbanHub Bengaluru", "Co-Working", "Private Cabin", "Executive 6-Seater Private Cabin",
            "Bengaluru", "100 Feet Rd, Indiranagar, Bengaluru 560038",
            "Sound-insulated glass-front private office suite tailored for startups and project teams.",
            6, "24/7 Biometric Access",
            ["https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=900&q=80"],
            null, 4500, 18000, 58000,
            ["Wi-Fi", "Whiteboard", "24/7 Access", "Reception Support", "Parking"],
            ["6 ergonomic workstations", "Dedicated VLAN Wi-Fi", "Glass whiteboard & markers", "10 hrs/mo Conference Room credits"],
            ["No structural modifications to walls", "Maximum occupancy 6 persons", "30-day notice for monthly cancellation"],
            new { deskCount = 6, availableDesks = 6, accessHours = "24/7", soundproofed = true }, null, 4.9m,
            [], [("4K Smart TV on Wall", 1500, "month"), ("Dedicated IP & Firewall", 2500, "month")]
        );

        AddSpace(
            "spc_cw_04", "prop_02", "WorkNest Mumbai", "Co-Working", "Meeting/Conference Room", "Summit Boardroom (12-Seater)",
            "Mumbai", "Bandra Kurla Complex, Mumbai 400051",
            "Executive boardroom with 4K video conferencing, acoustic paneling, and hospitality service.",
            12, "08:00 AM – 09:00 PM (Mon–Sat)",
            ["https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=900&q=80"],
            1800, 12000, null, null,
            ["Wi-Fi", "Projector", "AV", "Whiteboard", "Coffee & Tea"],
            ["75-inch 4K Display & Logitech Rally Bar", "High-speed Wi-Fi", "Whiteboard & flipchart", "Tea, coffee & infused water"],
            ["15-minute buffer between bookings", "Vacate promptly at end of slot", "Cancellation free up to 24 hours prior"],
            new { avEquipment = new[] { "75-inch Display", "Logitech Rally Bar" }, accessHours = "08:00 - 21:00" }, null, 4.6m,
            [], [("Working Lunch Platter (per person)", 450, "person"), ("Dedicated IT Support", 1000, "session")]
        );

        AddSpace(
            "spc_cw_05", "prop_02", "WorkNest Mumbai", "Co-Working", "Virtual Office", "BKC Business Address & Mail Plan",
            "Mumbai", "Bandra Kurla Complex, Mumbai 400051",
            "Establish a prestigious BKC commercial address with GST registration support and mail forwarding.",
            1, "09:00 AM – 06:00 PM (Mail Desk)",
            ["https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"],
            null, null, null, 3500,
            ["Wi-Fi", "Mail Handling", "GST Support", "Reception"],
            ["Prime BKC business address", "NOC & Rent Agreement for GST", "Mail & parcel receiving", "2 hrs/mo Meeting Room access"],
            ["KYC & company incorporation docs required", "Minimum 3-month billing cycle"],
            new { mailForwarding = true, gstCompliant = true }, null, 4.5m,
            [], [("Weekly Courier Forwarding", 600, "month"), ("Dedicated Landline Number", 900, "month")]
        );

        AddSpace(
            "spc_fh_01", "prop_03", "Royal Orchid Venues", "Function Hall", "Wedding Hall", "Grand Maharaja Banquet & Mandap",
            "Hyderabad", "Jubilee Hills Road No. 36, Hyderabad 500033",
            "Opulent pillarless banquet hall with crystal chandeliers, royal mandap stage, and dedicated bridal suites.",
            600, "07:00 AM – 11:30 PM",
            ["https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80"],
            null, 185000, null, null,
            ["Parking", "Catering", "AV", "Central AC", "Bridal Suite"],
            ["12,000 sq.ft. AC Banquet Hall", "2 Luxury Bridal Suites", "Valet Parking for 150 cars", "Basic Stage & Ambient Lighting", "100% Generator Backup"],
            ["Loud music must stop by 10:30 PM", "No firecrackers inside the premises", "50% advance required to lock the date"],
            null, new { areaSqFt = 12000, seatingCapacity = 600, floatingCapacity = 850, cateringPolicy = "In-house & Empaneled", decorPolicy = "In-house or Approved Vendor", alcoholPermitted = false }, 4.9m,
            [("Half-Day Muhurtham", 115000), ("Full-Day Royal Wedding", 185000)],
            [("Royal Floral Mandap Decor", 45000, "event"), ("Veg/Non-Veg Buffet (per plate)", 950, "guest"), ("Live Shehnai & DJ Setup", 22000, "event")]
        );

        AddSpace(
            "spc_fh_02", "prop_03", "Royal Orchid Venues", "Function Hall", "Reception Hall", "Crystal Lawn & Reception Pavilion",
            "Hyderabad", "Jubilee Hills Road No. 36, Hyderabad 500033",
            "Lush manicured evening lawn paired with a covered glass pavilion for unforgettable receptions and sangeets.",
            350, "04:00 PM – 11:30 PM",
            ["https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=900&q=80"],
            null, 115000, null, null,
            ["Parking", "Catering", "AV", "Outdoor Lawn", "Green Rooms"],
            ["8,500 sq.ft. Lawn + Covered Dining", "2 Green Rooms", "Valet Parking", "Standard Lawn Lighting"],
            ["In-house catering mandatory", "Alcohol permitted with valid excise permit", "Decor setup starts 4 hours before event"],
            null, new { areaSqFt = 8500, seatingCapacity = 350, floatingCapacity = 500, cateringPolicy = "In-house Only", decorPolicy = "Flexible", alcoholPermitted = true }, 4.7m,
            [("Evening Reception (6 hrs)", 115000)],
            [("Fairy Light Canopy & Stage", 28000, "event"), ("DJ & Dance Floor", 18000, "event"), ("Gourmet Dinner Buffet (per plate)", 1100, "guest")]
        );

        AddSpace(
            "spc_fh_03", "prop_01", "UrbanHub Bengaluru", "Function Hall", "Birthday/Party Venue", "Skyline Rooftop Lounge",
            "Bengaluru", "100 Feet Rd, Indiranagar, Bengaluru 560038",
            "Vibrant open-air rooftop lounge overlooking Indiranagar, ideal for milestone birthdays, mixers, and cocktail nights.",
            120, "11:00 AM – 11:30 PM",
            ["https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80"],
            8500, 48000, null, null,
            ["Wi-Fi", "AV", "Parking", "Catering", "Rooftop Bar"],
            ["3,200 sq.ft. Rooftop Deck", "In-house Sound System & Mics", "Bar Counter & Lounge Seating", "Elevator Access"],
            ["Maximum 120 guests", "No glass bottles near parapet", "Music volume capped after 10:30 PM"],
            null, new { areaSqFt = 3200, seatingCapacity = 90, floatingCapacity = 120, cateringPolicy = "Flexible", decorPolicy = "In-house or External", alcoholPermitted = true }, 4.6m,
            [("4-Hour Party Slot", 32000), ("Full Evening Bash", 48000)],
            [("Balloon & Neon Theme Decor", 12000, "event"), ("Live Bartender & Mocktail Bar", 9000, "event"), ("Finger Food & Starters (per guest)", 650, "guest")]
        );

        AddSpace(
            "spc_fh_04", "prop_02", "WorkNest Mumbai", "Function Hall", "Corporate Event/Conference Hall", "Horizon Auditorium (250-Seater)",
            "Mumbai", "Bandra Kurla Complex, Mumbai 400051",
            "Tiered corporate auditorium with dual laser projectors, breakout foyer, and broadcast-grade AV.",
            250, "08:00 AM – 09:00 PM",
            ["https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80"],
            null, 95000, null, null,
            ["Wi-Fi", "Projector", "AV", "Parking", "Catering"],
            ["250-seat Tiered Auditorium", "Dual HD Projectors & Stage Podium", "4 Wireless Mics & Sound Technician", "Registration & Breakout Foyer"],
            ["Branding banners allowed in foyer only", "No food or beverages inside tiered seating", "Tech rehearsal slot included (1 hr prior)"],
            null, new { areaSqFt = 5500, seatingCapacity = 250, floatingCapacity = 300, cateringPolicy = "In-house Corporate Menu", decorPolicy = "Branding Allowed", alcoholPermitted = false }, 4.8m,
            [("Half-Day Townhall (4 hrs)", 55000), ("Full-Day Conference", 95000)],
            [("Full-Day Tea/Coffee & Lunch (per person)", 750, "guest"), ("Livestream & Recording Crew", 18000, "event")]
        );

        db.Insert("blocked_dates", new Row { ["space_id"] = "spc_fh_01", ["blocked_date"] = "2027-01-26", ["time_slot"] = null, ["reason"] = "Republic Day Maintenance & Private Hold", ["created_by"] = "usr_padm_01", ["created_at"] = now });
        db.Insert("blocked_dates", new Row { ["space_id"] = "spc_cw_04", ["blocked_date"] = "2026-12-25", ["time_slot"] = null, ["reason"] = "Christmas Holiday", ["created_by"] = "usr_padm_01", ["created_at"] = now });
    }

    static void SeedBookingsPaymentsReviews(ApplicationDbContext db, string now)
    {
        var bookings = new (string id, string spaceId, string spaceName, string propId, string cat, string sub, string status, string start, string end, string slot, decimal total, object? cw, object? fh, string? rejection, string created)[]
        {
            ("bkg_1001", "spc_cw_01", "Flexi Zone — Open Hot Desk", "prop_01", "Co-Working", "Hot Desk", "Confirmed", "2026-12-10", "2026-12-10", "09:00 - 18:00", 1300, new { deskCount = 2, planType = "Daily" }, null, null, "2026-12-08T10:15:00Z"),
            ("bkg_1002", "spc_fh_01", "Grand Maharaja Banquet & Mandap", "prop_03", "Function Hall", "Wedding Hall", "Pending", "2027-01-22", "2027-01-22", "07:00 - 23:00", 245000, null, new { eventType = "Wedding Ceremony", guestCount = 520, cateringIncluded = true, decorPackage = "Royal Floral" }, null, "2026-12-09T08:30:00Z"),
            ("bkg_1003", "spc_cw_04", "Summit Boardroom (12-Seater)", "prop_02", "Co-Working", "Meeting/Conference Room", "Awaiting payment", "2026-12-12", "2026-12-12", "14:00 - 17:00", 5400, new { deskCount = 1, planType = "Hourly" }, null, null, "2026-12-09T09:00:00Z"),
            ("bkg_1004", "spc_fh_03", "Skyline Rooftop Lounge", "prop_01", "Function Hall", "Birthday/Party Venue", "Rejected", "2026-12-20", "2026-12-20", "19:00 - 23:30", 48000, null, new { eventType = "30th Birthday Bash", guestCount = 140, cateringIncluded = false, decorPackage = "Neon Party" }, "Guest count exceeds venue maximum capacity of 120.", "2026-12-07T16:20:00Z"),
            ("bkg_1005", "spc_cw_03", "Executive 6-Seater Private Cabin", "prop_01", "Co-Working", "Private Cabin", "Cancelled", "2026-12-15", "2026-12-15", "09:00 - 19:00", 4500, new { deskCount = 6, planType = "Daily" }, null, null, "2026-12-05T11:00:00Z"),
            ("bkg_1006", "spc_fh_04", "Horizon Auditorium (250-Seater)", "prop_02", "Function Hall", "Corporate Event/Conference Hall", "Completed", "2026-11-28", "2026-11-28", "09:00 - 18:00", 125000, null, new { eventType = "Annual Tech Summit", guestCount = 210, cateringIncluded = true, decorPackage = "Corporate Branding" }, null, "2026-11-15T12:00:00Z"),
            ("bkg_1007", "spc_fh_02", "Crystal Lawn & Reception Pavilion", "prop_03", "Function Hall", "Reception Hall", "Refund pending", "2026-12-28", "2026-12-28", "18:00 - 23:00", 115000, null, new { eventType = "Engagement Reception", guestCount = 280, cateringIncluded = true, decorPackage = "Classic Gold" }, null, "2026-12-01T14:45:00Z"),
            ("bkg_1008", "spc_cw_02", "Studio Bay — Dedicated Desk", "prop_01", "Co-Working", "Dedicated Desk", "Refunded", "2026-11-01", "2026-11-30", "24/7", 12000, new { deskCount = 1, planType = "Monthly" }, null, null, "2026-10-28T09:10:00Z")
        };

        var bookingMeta = new Dictionary<string, (string cat, decimal total, decimal baseAmt, decimal gst)>();
        foreach (var b in bookings)
        {
            var baseAmt = Math.Round(b.total / 1.18m, 0, MidpointRounding.AwayFromZero);
            var gst = b.total - baseAmt;
            bookingMeta[b.id] = (b.cat, b.total, baseAmt, gst);
            db.Insert("bookings", new Row
            {
                ["id"] = b.id,
                ["customer_id"] = "usr_cust_01",
                ["customer_name"] = "Aarav Sharma",
                ["customer_email"] = "aarav.sharma@example.com",
                ["customer_phone"] = "+91 98765 43210",
                ["organization_event_name"] = "PixelCraft Studios",
                ["space_id"] = b.spaceId,
                ["space_name"] = b.spaceName,
                ["property_id"] = b.propId,
                ["category"] = b.cat,
                ["sub_type"] = b.sub,
                ["status"] = b.status,
                ["start_date"] = b.start,
                ["end_date"] = b.end,
                ["time_slot"] = b.slot,
                ["base_amount"] = baseAmt,
                ["addons_amount"] = 0,
                ["discount_amount"] = 0,
                ["gst_amount"] = gst,
                ["total_amount"] = b.total,
                ["currency"] = "INR",
                ["coworking_fields_json"] = b.cw == null ? null : JsonSerializer.Serialize(b.cw),
                ["function_hall_fields_json"] = b.fh == null ? null : JsonSerializer.Serialize(b.fh),
                ["rejection_reason"] = b.rejection,
                ["security_deposit"] = b.cat == "Function Hall" ? 25000 : 0,
                ["deposit_status"] = b.cat == "Function Hall" ? "Held" : "Not Applicable",
                ["created_at"] = b.created,
                ["updated_at"] = b.created
            });
        }

        var payments = new (string id, string bookingId, decimal amount, string method, string status, string? paidAt, string? reqAt, string? refAt)[]
        {
            ("pay_5001", "bkg_1001", 1300, "UPI", "Paid", "2026-12-08T10:18:00Z", null, null),
            ("pay_5002", "bkg_1003", 5400, "Card", "Awaiting payment", null, null, null),
            ("pay_5003", "bkg_1006", 125000, "Bank Transfer", "Paid", "2026-11-16T11:30:00Z", null, null),
            ("pay_5004", "bkg_1007", 115000, "Card", "Refund pending", "2026-12-01T14:50:00Z", "2026-12-06T09:00:00Z", null),
            ("pay_5005", "bkg_1008", 12000, "UPI", "Refunded", "2026-10-28T09:15:00Z", null, "2026-10-30T16:40:00Z")
        };
        foreach (var p in payments)
        {
            var meta = bookingMeta[p.bookingId];
            var advPct = meta.cat == "Function Hall" ? 50 : 100;
            var advAmt = Math.Round(meta.total * advPct / 100m, 0, MidpointRounding.AwayFromZero);
            db.Insert("payments", new Row
            {
                ["id"] = p.id,
                ["booking_id"] = p.bookingId,
                ["customer_id"] = "usr_cust_01",
                ["base_amount"] = meta.baseAmt,
                ["gst_rate"] = 0.18m,
                ["gst_amount"] = meta.gst,
                ["total_booking_amount"] = meta.total,
                ["advance_percent"] = advPct,
                ["advance_amount"] = advAmt,
                ["remaining_amount"] = Math.Max(0, meta.total - p.amount),
                ["amount"] = p.amount,
                ["currency"] = "INR",
                ["method"] = p.method,
                ["payment_type"] = advPct < 100 && p.amount < meta.total ? "Advance" : "Full",
                ["status"] = p.status,
                ["paid_at"] = p.paidAt,
                ["refund_requested_at"] = p.reqAt,
                ["refunded_at"] = p.refAt,
                ["created_at"] = p.paidAt ?? now
            });
        }

        var reviews = new (string id, string spaceId, string? bookingId, string name, decimal r, decimal c, decimal a, decimal am, decimal ss, string comment, string created)[]
        {
            ("rev_1001", "spc_cw_01", "bkg_1001", "Aarav Sharma", 4.7m, 4.9m, 4.7m, 4.6m, 4.8m, "Spotless setup, transparent pricing, and super helpful staff.", "2026-12-09T10:00:00Z"),
            ("rev_1002", "spc_fh_04", "bkg_1006", "Aarav Sharma", 4.8m, 4.9m, 4.8m, 4.8m, 4.9m, "Seamless booking experience and zero hidden charges for our Annual Tech Summit.", "2026-11-29T16:30:00Z"),
            ("rev_1003", "spc_fh_01", null, "Ananya R.", 4.9m, 5.0m, 4.9m, 4.8m, 4.9m, "Opulent banquet hall with effortless valet and bridal suite hospitality.", "2026-11-20T12:15:00Z"),
            ("rev_1004", "spc_cw_03", null, "Vikram M.", 4.9m, 4.9m, 4.9m, 4.8m, 5.0m, "Soundproof glass cabin was perfect for our sprint team.", "2026-11-18T14:00:00Z")
        };
        foreach (var r in reviews)
        {
            db.Insert("reviews", new Row
            {
                ["id"] = r.id,
                ["space_id"] = r.spaceId,
                ["booking_id"] = r.bookingId,
                ["customer_id"] = "usr_cust_01",
                ["customer_name"] = r.name,
                ["rating"] = r.r,
                ["cleanliness"] = r.c,
                ["ambience"] = r.a,
                ["amenities"] = r.am,
                ["staff_support"] = r.ss,
                ["comment"] = r.comment,
                ["created_at"] = r.created
            });
        }
    }
}
