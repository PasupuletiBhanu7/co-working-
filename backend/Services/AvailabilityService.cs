using System.Globalization;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class AvailabilityService(ApplicationDbContext db, ISpaceRepository spaces, IConfiguration config) : IAvailabilityService
{
    int HoldMinutes => config.GetValue("Booking:HoldMinutes", 5);

    public void ExpireHolds() =>
        db.Run("UPDATE slot_holds SET status='Expired' WHERE status='Active' AND expires_at<=?", Now());

    public Row? CheckSlot(string spaceId, string startDate, string endDate, string timeSlot, string? customerId)
    {
        ExpireHolds();
        var s = Found(spaces.FindById(spaceId), "Space");
        Need(s.S("status") == "Active", 409, "Space is currently " + s.S("status"));
        Need(db.One("SELECT id FROM blocked_dates WHERE space_id=? AND blocked_date BETWEEN ? AND ? AND (time_slot IS NULL OR time_slot='' OR time_slot=?)", spaceId, startDate, endDate, timeSlot) == null, 409, "Date or slot is blocked.");
        Need(db.One($"SELECT id FROM bookings WHERE space_id=? AND start_date<=? AND end_date>=? AND time_slot=? AND status IN {ActiveStatuses}", spaceId, endDate, startDate, timeSlot) == null, 409, "Duplicate booking conflict: slot already occupied.");
        var holds = db.All("SELECT * FROM slot_holds WHERE space_id=? AND start_date<=? AND end_date>=? AND time_slot=? AND status='Active' AND expires_at>?", spaceId, endDate, startDate, timeSlot, Now());
        Need(holds.All(h => h.S("customer_id") == customerId), 409, "Slot is temporarily held by another user.");
        return holds.FirstOrDefault(h => h.S("start_date") == startDate && h.S("end_date") == endDate);
    }

    public Row GetAvailability(string spaceId, string? startDate, string? endDate, string? date, string? timeSlot, string? currentUserId)
    {
        var s = Found(spaces.FindById(spaceId), "Space");
        ExpireHolds();
        var d = new Row
        {
            ["spaceId"] = spaceId,
            ["operatingHours"] = s.V("operating_hours"),
            ["blockedDates"] = spaces.GetBlockedDates(spaceId),
            ["activeBookings"] = db.All($"SELECT id,start_date AS startDate,end_date AS endDate,time_slot AS timeSlot,status FROM bookings WHERE space_id=? AND status IN {ActiveStatuses} ORDER BY start_date", spaceId),
            ["activeHolds"] = db.All("SELECT id,start_date AS startDate,time_slot AS timeSlot,expires_at AS expiresAt FROM slot_holds WHERE space_id=? AND status='Active' AND expires_at>?", spaceId, Now())
        };

        var start = !string.IsNullOrWhiteSpace(startDate) ? startDate : (date ?? "");
        var end = !string.IsNullOrWhiteSpace(endDate) ? endDate : start;
        var slot = timeSlot ?? "";
        if (start != "")
        {
            try
            {
                if (slot != "") CheckSlot(spaceId, start, end, slot, currentUserId);
                else Need(db.One("SELECT id FROM blocked_dates WHERE space_id=? AND blocked_date BETWEEN ? AND ? AND (time_slot IS NULL OR time_slot='')", spaceId, start, end) == null, 409, "Date is blocked.");
                d["available"] = true;
                d["reason"] = null;
            }
            catch (ApiError e)
            {
                d["available"] = false;
                d["reason"] = e.Message;
            }
        }
        return d;
    }

    public object GetCalendar(string spaceId, string? month)
    {
        var s = Found(spaces.FindById(spaceId), "Space");
        ExpireHolds();
        var m = string.IsNullOrWhiteSpace(month) ? DateTime.UtcNow.ToString("yyyy-MM") : month;
        Need(DateTime.TryParseExact(m + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var first), 400, "Invalid month format. Expected YYYY-MM.");
        var days = DateTime.DaysInMonth(first.Year, first.Month);
        var last = first.AddDays(days - 1).ToString("yyyy-MM-dd");
        var blocks = spaces.GetBlockedDates(spaceId);
        var bookings = db.All($"SELECT * FROM bookings WHERE space_id=? AND status IN {ActiveStatuses} AND start_date<=? AND end_date>=?", spaceId, last, m + "-01");
        var holds = db.All("SELECT * FROM slot_holds WHERE space_id=? AND status='Active' AND expires_at>? AND start_date<=? AND end_date>=?", spaceId, Now(), last, m + "-01");
        var dates = new Row();
        for (int i = 1; i <= days; i++)
        {
            var day = $"{m}-{i:00}";
            var b = blocks.Where(x => x.S("date") == day).ToList();
            var active = bookings.Where(x => string.CompareOrdinal(x.S("start_date"), day) <= 0 && string.CompareOrdinal(x.S("end_date"), day) >= 0).ToList();
            var h = holds.Where(x => string.CompareOrdinal(x.S("start_date"), day) <= 0 && string.CompareOrdinal(x.S("end_date"), day) >= 0).ToList();
            var slots = new List<object>();
            var zones = new List<string>();
            foreach (var v in b) slots.Add(new { timeSlot = v.S("timeSlot", "Full Day"), status = "Blocked", reason = v.S("reason", "Unavailable") });
            foreach (var v in active)
            {
                var f = Parse(v.V("function_hall_fields_json"));
                var c = Parse(v.V("coworking_fields_json"));
                slots.Add(new { timeSlot = v.S("time_slot", "Full Day"), status = v.S("status"), eventType = S(f, "eventType") });
                var zone = S(f, "layout", S(c, "layout"));
                if (zone != "") zones.Add(zone);
            }
            foreach (var v in h) slots.Add(new { timeSlot = v.S("time_slot", "Slot Hold"), status = "Held" });
            var peak = s.S("category") == "Function Hall" && new[] { 4, 8, 11, 15, 18, 22, 25, 29 }.Contains(i);
            dates[day] = new
            {
                status = b.Any(x => x.S("timeSlot") == "") || active.Count >= 2 ? "Booked" : b.Count + active.Count + h.Count > 0 ? "Partially Booked" : peak ? "Muhurtham Peak" : "Available",
                isMuhurtham = peak,
                occupiedSlots = slots,
                occupiedZones = zones.Distinct()
            };
        }
        return new { spaceId, month = m, category = s.V("category"), capacity = s.V("capacity"), dates };
    }

    public List<Row> GetBlockedDates(string spaceId)
    {
        Found(spaces.FindById(spaceId), "Space");
        return spaces.GetBlockedDates(spaceId);
    }

    public Row AddBlockedDate(Row currentUser, string spaceId, BlockDateRequest request)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var space = Found(spaces.FindById(spaceId), "Space");
        Need(PropertyAccess(currentUser, space.S("property_id")), 403, "Forbidden for another property.");
        var date = !string.IsNullOrWhiteSpace(request.Date) ? request.Date : (request.BlockedDate ?? "");
        Need(DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _), 400, "A valid date in YYYY-MM-DD format is required.");
        var slot = request.TimeSlot ?? "";
        Need(db.One("SELECT id FROM blocked_dates WHERE space_id=? AND blocked_date=? AND time_slot <=> ?", spaceId, date, slot == "" ? null : slot) == null, 409, "Date is already blocked.");
        var reason = string.IsNullOrWhiteSpace(request.Reason) ? "Blocked by property admin" : request.Reason;
        var key = db.InsertId("INSERT INTO blocked_dates(space_id,blocked_date,time_slot,reason,created_by,created_at) VALUES(?,?,?,?,?,?)", spaceId, date, slot == "" ? null : slot, reason, currentUser.S("id"), Now());
        return db.One("SELECT id,space_id AS spaceId,blocked_date AS date,time_slot AS timeSlot,reason,created_at AS createdAt FROM blocked_dates WHERE id=?", key)!;
    }

    public object RemoveBlockedDate(Row currentUser, string spaceId, string? routeDate, string? queryDate, string? bodyDate, string? timeSlot)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var space = Found(spaces.FindById(spaceId), "Space");
        Need(PropertyAccess(currentUser, space.S("property_id")), 403, "Forbidden for another property.");
        var date = !string.IsNullOrWhiteSpace(routeDate) ? routeDate : (!string.IsNullOrWhiteSpace(queryDate) ? queryDate : (bodyDate ?? ""));
        Need(DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _), 400, "A valid date in YYYY-MM-DD format is required.");
        var slot = timeSlot ?? "";
        var n = slot == ""
            ? db.Run("DELETE FROM blocked_dates WHERE space_id=? AND blocked_date=?", spaceId, date)
            : db.Run("DELETE FROM blocked_dates WHERE space_id=? AND blocked_date=? AND time_slot=?", spaceId, date, slot);
        Need(n > 0, 404, "Blocked date entry not found.");
        return new { deleted = true, spaceId, date };
    }
}
