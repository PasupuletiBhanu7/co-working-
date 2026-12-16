using System.Globalization;
using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class SpaceService(
    ApplicationDbContext db,
    ISpaceRepository spaces,
    IBookingRepository bookings,
    IAvailabilityService availability,
    DtoMappers mappers) : ISpaceService
{
    public List<Row> GetSpaces(SpaceFilterQuery query)
    {
        var rows = spaces.FindFiltered(query.Category, query.SubType, query.PropertyId, query.Status, query.City, query.MinCapacity);

        if (!string.IsNullOrWhiteSpace(query.Facilities))
        {
            var req = query.Facilities.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            rows = rows.Where(r =>
            {
                var am = Items(Parse(r.V("amenities_json"))).Select(x => x?.ToString() ?? "").ToList();
                return req.All(f => am.Any(a => a.Contains(f, StringComparison.OrdinalIgnoreCase)));
            }).ToList();
        }

        if (!string.IsNullOrWhiteSpace(query.Date) && DateOnly.TryParseExact(query.Date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
        {
            availability.ExpireHolds();
            var slot = query.TimeSlot ?? "";
            rows = rows.Where(r =>
            {
                var sid = r.S("id");
                var blocked = slot == ""
                    ? db.One("SELECT id FROM blocked_dates WHERE space_id=? AND blocked_date=? AND (time_slot IS NULL OR time_slot='')", sid, query.Date) != null
                    : db.One("SELECT id FROM blocked_dates WHERE space_id=? AND blocked_date=? AND (time_slot IS NULL OR time_slot='' OR time_slot=?)", sid, query.Date, slot) != null;
                if (blocked) return false;
                if (slot != "")
                {
                    var booked = db.One($"SELECT id FROM bookings WHERE space_id=? AND start_date<=? AND end_date>=? AND time_slot=? AND status IN {ActiveStatuses}", sid, query.Date, query.Date, slot) != null;
                    if (booked) return false;
                }
                return true;
            }).ToList();
        }

        return rows.Select(mappers.SpaceDto).ToList();
    }

    public List<Row> GetCities() => spaces.GetCityCounts();

    public object GetFilterMetadata() => new
    {
        categories = new[] { "Co-Working", "Function Hall" },
        subTypes = new
        {
            coworking = new[] { "Hot Desk", "Dedicated Desk", "Private Cabin", "Meeting/Conference Room", "Virtual Office" },
            functionHall = new[] { "Wedding Hall", "Reception Hall", "Birthday/Party Venue", "Corporate Event/Conference Hall" }
        },
        timeSlots = new[] { "Morning (08:00 - 12:00)", "Afternoon (12:00 - 17:00)", "Evening (17:00 - 23:00)", "Full Day" },
        facilities = new[] { "Wi-Fi", "Projector", "Parking", "Catering", "AV", "Whiteboard", "Coffee & Tea" },
        cities = spaces.GetCityCounts()
    };

    public List<Row> CompareSpaces(string? idsCsv)
    {
        if (string.IsNullOrWhiteSpace(idsCsv)) return [];
        var ids = idsCsv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Take(3);
        var list = new List<Row>();
        foreach (var id in ids)
        {
            var r = spaces.FindById(id);
            if (r != null) list.Add(mappers.SpaceDto(r));
        }
        return list;
    }

    public Row GetSpaceById(string id) =>
        mappers.SpaceDto(Found(spaces.FindById(id), "Space"));

    static void ValidateCategory(string cat, string sub)
    {
        string[] allowed = cat switch
        {
            "Co-Working" => ["Hot Desk", "Dedicated Desk", "Private Cabin", "Meeting/Conference Room", "Virtual Office"],
            "Function Hall" => ["Wedding Hall", "Reception Hall", "Birthday/Party Venue", "Corporate Event/Conference Hall"],
            _ => []
        };
        Need(allowed.Contains(sub), 400, "Invalid category or subtype.");
    }

    public Row SaveSpace(Row currentUser, string? spaceId, JsonObject body, bool isEdit, string? forcedCategory = null)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var id = isEdit ? (spaceId ?? "") : S(body, "id", Id("spc"));
        var old = isEdit ? Found(spaces.FindById(id), "Space") : new Row();
        var property = isEdit ? old.S("property_id") : S(body, "propertyId", currentUser.S("property_id"));
        Need(property != "", 400, "propertyId is required.");
        Need(PropertyAccess(currentUser, property), 403, "Forbidden for another property.");

        var r = new Row();
        foreach (var k in new[] { "propertyName", "category", "subType", "name", "city", "address", "description", "capacity", "operatingHours", "status" })
        {
            var col = k switch { "propertyName" => "property_name", "subType" => "sub_type", "operatingHours" => "operating_hours", _ => k };
            if (body.ContainsKey(k)) r[col] = Val(body[k]);
            else if (isEdit) r[col] = old.V(col);
        }
        if (!string.IsNullOrWhiteSpace(forcedCategory) && !isEdit) r["category"] = forcedCategory;
        if (!isEdit)
        {
            r["property_name"] = S(body, "propertyName", currentUser.S("property_name", "UrbanHub Property"));
            r["address"] = S(body, "address", S(body, "city") + " Central");
            r["description"] = S(body, "description");
            r["status"] = S(body, "status", "Active");
            r["id"] = id;
            r["property_id"] = property;
            r["rating"] = N(body, "rating");
            r["created_at"] = Now();
        }

        ValidateCategory(r.S("category"), r.S("sub_type"));
        Need(r.N("capacity") > 0 && r.S("name") != "" && r.S("city") != "" && r.S("operating_hours") != "", 400, "Name, city, positive capacity and operatingHours are required.");
        Need(new[] { "Active", "Inactive", "Maintenance" }.Contains(r.S("status")), 400, "Invalid space status.");

        foreach (var key in new[] { "images", "amenities", "includedItems", "rules", "coworkingDetails", "functionHallDetails" })
        {
            var col = key switch { "includedItems" => "included_items", "coworkingDetails" => "coworking_details", "functionHallDetails" => "function_hall_details", _ => key } + "_json";
            if (body.ContainsKey(key)) r[col] = J(body[key]);
            else if (!isEdit) r[col] = key.EndsWith("Details") ? null : "[]";
        }

        var price = body["pricing"];
        if (price != null || !isEdit)
        {
            foreach (var k in new[] { "hourly", "daily", "weekly", "monthly" })
                r["pricing_" + k] = Val(price?[k]);
            r["currency"] = S(price, "currency", old.S("currency", "INR"));
        }
        r["updated_at"] = Now();

        if (isEdit) spaces.Update(id, r);
        else spaces.Insert(r);

        if (price is JsonObject po && po.ContainsKey("packages"))
        {
            var pkgs = new List<Row>();
            foreach (var p in Items(po["packages"]))
                if (S(p, "name") != "" && p?["price"] != null)
                    pkgs.Add(new Row { ["space_id"] = id, ["name"] = S(p, "name"), ["price"] = N(p, "price"), ["duration_hours"] = Val(p?["durationHours"]), ["description"] = S(p, "description") });
            spaces.ReplacePackages(id, pkgs);
        }

        if (body.ContainsKey("optionalAddOns"))
        {
            var addons = new List<Row>();
            foreach (var p in Items(body["optionalAddOns"]))
                if (S(p, "name") != "" && p?["price"] != null)
                    addons.Add(new Row { ["space_id"] = id, ["name"] = S(p, "name"), ["price"] = N(p, "price"), ["unit"] = S(p, "unit", "event") });
            spaces.ReplaceAddons(id, addons);
        }

        return mappers.SpaceDto(Found(spaces.FindById(id), "Space"));
    }

    public object GetReviews(string spaceId)
    {
        var s = Found(spaces.FindById(spaceId), "Space");
        var rows = spaces.GetReviews(spaceId);
        decimal? Avg(string key)
        {
            var a = rows.Where(x => x.V(key) != null).Select(x => x.N(key)).ToList();
            return a.Count == 0 ? null : Math.Round(a.Average(), 1);
        }
        return new
        {
            spaceId = s.S("id"),
            averageRating = s.N("rating"),
            totalReviews = rows.Count,
            metricsBreakdown = new
            {
                cleanliness = Avg("cleanliness"),
                ambience = Avg("ambience"),
                amenities = Avg("amenities"),
                staffSupport = Avg("staff_support")
            },
            reviews = rows.Select(DtoMappers.ReviewDto)
        };
    }

    public Row AddReview(Row currentUser, string spaceId, CreateReviewRequest request)
    {
        RequireRole(currentUser, Roles.Customer, Roles.PlatformAdmin);
        Found(spaces.FindById(spaceId), "Space");
        var rating = request.Rating ?? 0;
        var comment = (request.Comment ?? "").Trim();
        Need(rating >= 1 && rating <= 5 && comment != "", 400, "rating must be between 1 and 5; comment is required.");

        var bookingId = request.BookingId ?? "";
        if (bookingId != "")
        {
            var b = Found(bookings.FindById(bookingId), "Booking");
            Need(b.S("space_id") == spaceId && BookingAccess(currentUser, b), 403, "Booking does not match review.");
        }

        var metrics = new (string col, decimal? val)[]
        {
            ("cleanliness", request.Cleanliness),
            ("ambience", request.Ambience),
            ("amenities", request.Amenities),
            ("staff_support", request.StaffSupport)
        };

        var rid = Id("rev");
        var r = new Row
        {
            ["id"] = rid,
            ["space_id"] = spaceId,
            ["booking_id"] = bookingId == "" ? null : bookingId,
            ["customer_id"] = currentUser.S("id"),
            ["customer_name"] = currentUser.S("name"),
            ["rating"] = rating,
            ["comment"] = comment,
            ["created_at"] = Now()
        };
        foreach (var (col, val) in metrics)
        {
            var n = val ?? rating;
            Need(n >= 1 && n <= 5, 400, "Rating metrics must be between 1 and 5.");
            r[col] = n;
        }
        spaces.InsertReview(r);
        spaces.RecalculateRating(spaceId, Now());
        return DtoMappers.ReviewDto(r);
    }
}
