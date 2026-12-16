using System.Text.Json;
using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Other;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class OtherService(
    IOtherRepository other,
    ISpaceRepository spaces,
    DtoMappers mappers) : IOtherService
{
    public Row GetAdminStats(Row currentUser)
    {
        RequireRole(currentUser, Roles.PlatformAdmin);
        var s = other.GetPlatformSpaceStats();
        var b = other.GetPlatformBookingStats();
        foreach (var k in b) s[k.Key] = k.Value;
        s["totalRevenue"] = other.GetTotalPaidRevenue();
        return s;
    }

    public Row GetPropertyStats(Row currentUser, string propertyId)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PropertyStaff, Roles.PlatformAdmin);
        Need(PropertyAccess(currentUser, propertyId), 403, "Forbidden for another property.");
        var d = other.GetPropertyBookingStats(propertyId);
        d["propertyId"] = propertyId;
        d["spacesCount"] = other.GetPropertySpaceCount(propertyId);
        return d;
    }

    public IEnumerable<Row> GetReviews(string? spaceId) =>
        spaces.GetReviews(spaceId).Select(DtoMappers.ReviewDto);

    public Row CreateSiteVisit(JsonObject body)
    {
        var id = S(body, "spaceId");
        Need(id != "" && S(body, "customerName") != "" && S(body, "customerPhone") != "" && S(body, "preferredDate") != "" && S(body, "timeSlot") != "",
            400, "spaceId, customerName, customerPhone, preferredDate and timeSlot are required.");
        var s = Found(spaces.FindById(id), "Space");
        var r = new Row
        {
            ["id"] = Id("vst"), ["space_id"] = id, ["property_id"] = s.V("property_id"),
            ["customer_name"] = S(body, "customerName"), ["customer_phone"] = S(body, "customerPhone"),
            ["customer_email"] = S(body, "customerEmail"), ["visit_type"] = S(body, "visitType", "Site Visit"),
            ["preferred_date"] = S(body, "preferredDate"), ["time_slot"] = S(body, "timeSlot"),
            ["guest_count"] = N(body, "guestCount", 2), ["notes"] = S(body, "notes"),
            ["status"] = "Requested", ["created_at"] = Now()
        };
        other.InsertSiteVisit(r);
        r["space_name"] = s.V("name");
        return CamelRow(r);
    }

    public IEnumerable<Row> GetSiteVisits(Row currentUser)
    {
        var rows = Is(currentUser, Roles.PlatformAdmin)
            ? other.GetSiteVisits(null)
            : Is(currentUser, Roles.Customer)
                ? []
                : other.GetSiteVisits(currentUser.S("property_id"));
        return rows.Select(r => CamelRow(r));
    }

    public object UpdateSiteVisitStatus(Row currentUser, string id, SiteVisitStatusRequest request)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var status = request.Status ?? "";
        Need(new[] { "Requested", "Confirmed", "Completed", "Cancelled" }.Contains(status), 400, "Invalid site visit status.");
        var r = Found(other.FindSiteVisit(id), "Site visit");
        Need(PropertyAccess(currentUser, r.S("property_id")), 403, "Forbidden for another property.");
        other.UpdateSiteVisit(id, new Row { ["status"] = status });
        return new { id, status };
    }

    public object ApplyPartner(JsonObject body)
    {
        var r = new Row();
        foreach (var k in new[] { "ownerName", "ownerEmail", "ownerPhone", "businessName", "city", "spaceCategory", "spaceTitle" })
            Need(S(body, k) != "", 400, "All required partner and space fields must be provided.");
        Need(N(body, "capacity") > 0 && N(body, "basePrice") > 0 && new[] { "Co-Working", "Function Hall" }.Contains(S(body, "spaceCategory")),
            400, "Invalid capacity, price or category.");
        foreach (var k in new[] { "ownerName", "ownerEmail", "ownerPhone", "businessName", "gstin", "city", "spaceCategory", "spaceTitle", "pricingUnit", "amenities", "imageUrl", "description" })
        {
            var col = string.Concat(k.Select(c => char.IsUpper(c) ? "_" + char.ToLowerInvariant(c) : c.ToString()));
            r[col] = S(body, k, k == "pricingUnit" ? "daily" : "");
        }
        Need(new[] { "hourly", "daily", "weekly", "monthly" }.Contains(r.S("pricing_unit")), 400, "Invalid pricing unit.");
        var id = Id("prt");
        var createdAt = Now();
        r["id"] = id; r["capacity"] = N(body, "capacity"); r["base_price"] = N(body, "basePrice");
        r["status"] = "Pending"; r["created_at"] = createdAt;
        other.InsertPartnerApplication(r);
        return new { id, status = "Pending", createdAt };
    }

    public List<Row> GetPartnerApplications(Row currentUser)
    {
        RequireRole(currentUser, Roles.PlatformAdmin);
        return other.GetPartnerApplications();
    }

    public Row DecidePartnerApplication(Row currentUser, string id, PartnerDecisionRequest request)
    {
        RequireRole(currentUser, Roles.PlatformAdmin);
        var status = request.Status ?? "";
        Need(new[] { "Approved", "Rejected" }.Contains(status), 400, "Status must be Approved or Rejected.");
        var r = Found(other.FindPartnerApplication(id), "Application");
        Need(r.S("status") == "Pending" || r.S("status") == status, 409, "Application already decided.");
        if (r.S("status") != status && status == "Approved")
        {
            var cat = r.S("space_category");
            var fh = cat == "Function Hall";
            var img = r.S("image_url", fh ? "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80" : "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80");
            var amenities = r.S("amenities").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
            var s = new Row
            {
                ["id"] = Id("spc_prt"), ["property_id"] = Id("prop_prt"), ["property_name"] = r.V("business_name"),
                ["category"] = cat, ["sub_type"] = fh ? "Wedding Hall" : "Hot Desk", ["name"] = r.V("space_title"),
                ["city"] = r.V("city"), ["address"] = r.S("city") + " · Partner Venue",
                ["description"] = r.S("description", "Verified Partner Space on SpaceFlow."),
                ["capacity"] = r.V("capacity"), ["operating_hours"] = fh ? "07:00 AM – 11:30 PM" : "24/7 Access",
                ["images_json"] = JsonSerializer.Serialize(new[] { img }), ["currency"] = "INR",
                ["amenities_json"] = JsonSerializer.Serialize(amenities.Length > 0 ? amenities : new[] { "Wi-Fi", "Power Backup" }),
                ["included_items_json"] = "[\"Verified Partner Space\"]",
                ["rules_json"] = "[\"Standard SpaceFlow venue rules apply\"]",
                ["status"] = "Active", ["rating"] = 4.8m, ["created_at"] = Now(), ["updated_at"] = Now()
            };
            foreach (var k in new[] { "hourly", "daily", "weekly", "monthly" })
                s["pricing_" + k] = r.S("pricing_unit") == k ? r.V("base_price") : null;
            spaces.Insert(s);
        }
        other.UpdatePartnerApplication(id, new Row { ["status"] = status, ["review_notes"] = request.ReviewNotes ?? "" });
        return other.FindPartnerApplication(id)!;
    }

    public List<Row> GetShortlist(string ownerKey) =>
        other.GetShortlistSpaces(ownerKey).Select(mappers.SpaceDto).ToList();

    public List<Row> AddToShortlist(string ownerKey, ShortlistRequest request)
    {
        var sid = (request.SpaceId ?? "").Trim();
        Need(sid != "", 400, "spaceId is required.");
        Found(spaces.FindById(sid), "Space");
        other.AddShortlist(ownerKey, sid, Now());
        return other.GetShortlistSpaces(ownerKey).Select(mappers.SpaceDto).ToList();
    }

    public object RemoveFromShortlist(string ownerKey, string spaceId)
    {
        other.RemoveShortlist(ownerKey, spaceId);
        return new { removed = true, spaceId };
    }

    public object GetSupportFaqs() => new[]
    {
        new { q = "How does the 5-min slot hold work?", a = "When you click \"Recheck Availability & Hold Slot\" on the booking page, SpaceFlow locks that date & time slot for 5 minutes so no one else can book it while you complete checkout." },
        new { q = "Veg & Non-Veg catering per-plate pricing?", a = "Pure Veg menus start at ₹350/plate + selected dishes, and Non-Veg feasts start at ₹500/plate. You can also split Veg & Non-Veg plate counts separately in our Catering Menu Builder!" },
        new { q = "Advance payment & GST invoice details?", a = "Co-Working bookings require 100% payment upfront, while Banquet Halls require a 50% advance to lock the date (50% due at venue). A 1-page formal GST Tax Invoice (18% GST) is generated immediately after payment." },
        new { q = "How to schedule a Free Site Visit?", a = "Open any Function Hall detail page and click \"Schedule Free Site Visit / Food Tasting\" to pick a date, time slot, and family guest count (1–6)." }
    };

    bool SupportAccess(Row u, Row t)
    {
        if (Is(u, Roles.PlatformAdmin)) return true;
        if (Is(u, Roles.Customer)) return t.S("customer_id") == u.S("id");
        var propId = other.GetSpacePropertyId(t.S("space_id"));
        return propId != null && PropertyAccess(u, propId);
    }

    object ThreadPayload(Row? t) =>
        new { thread = t, messages = t == null ? new List<Row>() : other.GetThreadMessages(t.S("id")) };

    public object GetMyThread(Row? currentUser, string? guestThreadHeader)
    {
        if (currentUser == null)
        {
            var id = guestThreadHeader ?? "";
            return ThreadPayload(id == "" ? null : other.FindGuestThread(id));
        }
        return ThreadPayload(other.FindLatestCustomerThread(currentUser.S("id")));
    }

    public object SendSupportMessage(Row? currentUser, string? guestThreadHeader, JsonObject body)
    {
        var message = S(body, "message").Trim();
        Need(message != "", 400, "Message text is required.");
        var id = S(body, "threadId");
        Row? t = null;
        if (id != "")
        {
            t = Found(other.FindThread(id), "Thread");
            Need(currentUser != null ? SupportAccess(currentUser, t) : t.S("customer_id") == "" && (guestThreadHeader ?? "") == id, 403, "Cannot access another user's thread.");
        }
        else if (currentUser != null)
            t = other.FindLatestCustomerThread(currentUser.S("id"), openOnly: true);

        if (t == null)
        {
            id = Id("thr");
            other.InsertThread(new Row
            {
                ["id"] = id, ["customer_id"] = currentUser?.S("id") ?? "",
                ["customer_name"] = currentUser?.S("name") ?? S(body, "customerName", "Guest"),
                ["customer_email"] = currentUser?.S("email") ?? S(body, "customerEmail"),
                ["customer_phone"] = currentUser?.S("phone") ?? S(body, "customerPhone"),
                ["space_id"] = S(body, "spaceId"), ["space_name"] = S(body, "spaceName"),
                ["status"] = "Open", ["updated_at"] = Now(), ["created_at"] = Now()
            });
        }
        else id = t.S("id");

        other.InsertMessage(new Row
        {
            ["id"] = Id("msg"), ["thread_id"] = id, ["sender_role"] = Roles.Customer,
            ["sender_name"] = currentUser?.S("name") ?? S(body, "customerName", "Guest"),
            ["message"] = message, ["created_at"] = Now()
        });
        other.UpdateThread(id, new Row { ["status"] = "Open", ["updated_at"] = Now() });
        return ThreadPayload(Found(other.FindThread(id), "Thread"));
    }

    public List<Row> GetSupportThreads(Row currentUser)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PropertyStaff, Roles.PlatformAdmin);
        return other.GetAllThreads().Where(t => SupportAccess(currentUser, t)).ToList();
    }

    public object GetSupportThreadDetails(Row currentUser, string threadId)
    {
        var t = Found(other.FindThread(threadId), "Thread");
        Need(SupportAccess(currentUser, t), 403, "Forbidden for this thread.");
        return ThreadPayload(t);
    }

    public object ReplyToSupportThread(Row currentUser, string threadId, SupportReplyRequest request)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PropertyStaff, Roles.PlatformAdmin);
        var t = Found(other.FindThread(threadId), "Thread");
        Need(SupportAccess(currentUser, t), 403, "Forbidden for this thread.");
        var message = (request.Message ?? "").Trim();
        Need(message != "", 400, "Reply message is required.");
        other.InsertMessage(new Row
        {
            ["id"] = Id("msg"), ["thread_id"] = threadId, ["sender_role"] = "Admin",
            ["sender_name"] = currentUser.S("name"), ["message"] = message, ["created_at"] = Now()
        });
        other.UpdateThread(threadId, new Row { ["status"] = "Replied", ["updated_at"] = Now() });
        return ThreadPayload(Found(other.FindThread(threadId), "Thread"));
    }

    public Row UpdateSupportThreadStatus(Row currentUser, string threadId, SupportStatusRequest request)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PropertyStaff, Roles.PlatformAdmin);
        var t = Found(other.FindThread(threadId), "Thread");
        Need(SupportAccess(currentUser, t), 403, "Forbidden for this thread.");
        var status = request.Status ?? "";
        Need(new[] { "Open", "Replied", "Resolved" }.Contains(status), 400, "Invalid status.");
        other.UpdateThread(threadId, new Row { ["status"] = status, ["updated_at"] = Now() });
        return Found(other.FindThread(threadId), "Thread");
    }
}
