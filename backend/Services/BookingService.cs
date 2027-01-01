using System.Globalization;
using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Booking;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class BookingService(
    ApplicationDbContext db,
    IBookingRepository bookings,
    IPaymentRepository payments,
    ISpaceRepository spaces,
    IUserRepository users,
    IAvailabilityService availability,
    IConfiguration config) : IBookingService
{
    int HoldMinutes => config.GetValue("Booking:HoldMinutes", 5);
    decimal GstRate => config.GetValue("Booking:GstRate", 0.18m);

    public IEnumerable<Row> GetBookings(Row currentUser, string? customerId, string? propertyId, string? status, string? category)
    {
        string? effectiveCust = customerId;
        string? effectiveProp = propertyId;
        if (Is(currentUser, Roles.Customer))
        {
            Need(string.IsNullOrWhiteSpace(customerId) || customerId == currentUser.S("id"), 403, "Forbidden: own bookings only.");
            effectiveCust = currentUser.S("id");
            effectiveProp = null;
        }
        else if (!Is(currentUser, Roles.PlatformAdmin))
        {
            Need(string.IsNullOrWhiteSpace(propertyId) || propertyId == currentUser.S("property_id"), 403, "Forbidden for another property.");
            Need(currentUser.S("property_id") != "", 403, "No property assigned.");
            effectiveProp = currentUser.S("property_id");
        }
        return bookings.FindFiltered(effectiveCust, effectiveProp, status, category).Select(DtoMappers.BookingDto);
    }

    static (string id, string start, string end, string slot) ValidateSlotInput(string? spaceId, string? startDate, string? endDate, string? timeSlot)
    {
        var id = spaceId ?? "";
        var start = startDate ?? "";
        var end = string.IsNullOrWhiteSpace(endDate) ? start : endDate!;
        var slot = timeSlot ?? "";
        Need(id != "" && slot != "" &&
             DateOnly.TryParseExact(start, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _) &&
             DateOnly.TryParseExact(end, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _) &&
             string.CompareOrdinal(start, end) <= 0,
            400, "spaceId, valid startDate/endDate and timeSlot are required.");
        Need(DateOnly.ParseExact(start, "yyyy-MM-dd", CultureInfo.InvariantCulture) >= DateOnly.FromDateTime(DateTime.Now),
            400, "Past dates are not allowed. Please select today or a future date.");
        return (id, start, end, slot);
    }

    public Row HoldSlot(Row currentUser, HoldSlotRequest request)
    {
        var (id, start, end, slot) = ValidateSlotInput(request.SpaceId, request.StartDate, request.EndDate, request.TimeSlot);
        var h = availability.CheckSlot(id, start, end, slot, currentUser.S("id"));
        var expires = DateTime.UtcNow.AddMinutes(HoldMinutes).ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture);
        var holdId = h?.S("id") ?? Id("hold");
        if (h != null) db.Update("slot_holds", holdId, new Row { ["expires_at"] = expires });
        else db.Insert("slot_holds", new Row
        {
            ["id"] = holdId, ["space_id"] = id, ["customer_id"] = currentUser.S("id"),
            ["start_date"] = start, ["end_date"] = end, ["time_slot"] = slot,
            ["status"] = "Active", ["expires_at"] = expires, ["created_at"] = Now()
        });
        var r = CamelRow(db.One("SELECT * FROM slot_holds WHERE id=?", holdId)!);
        r["holdSeconds"] = HoldMinutes * 60;
        return r;
    }

    public object ReleaseHold(Row currentUser, string holdId)
    {
        availability.ExpireHolds();
        var h = Found(db.One("SELECT * FROM slot_holds WHERE id=?", holdId), "Slot hold");
        Need(h.S("customer_id") == currentUser.S("id") || Is(currentUser, Roles.PlatformAdmin), 403, "Cannot release another user’s hold.");
        db.Run("UPDATE slot_holds SET status='Released' WHERE id=? AND status='Active'", holdId);
        return new { released = true, id = holdId };
    }

    public Row GetBookingById(Row currentUser, string id)
    {
        var b = Found(bookings.FindById(id), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        return DtoMappers.BookingDto(b);
    }

    (decimal ba, decimal ad, decimal dis, decimal seats) ComputeSpaceQuoteParts(Row s, JsonObject body)
    {
        var id = s.S("id");
        var cw = body["coworkingFields"];
        var fh = body["functionHallFields"];
        decimal ba = 0, ad = 0, dis = 0, seats = 1;
        if (s.S("category") == "Function Hall")
        {
            var pkgName = S(fh, "package", S(body, "package"));
            var singleDay = db.One("SELECT price FROM space_packages WHERE space_id=? AND name=?", id, pkgName)?.N("price") ?? s.N("pricing_daily");
            var combo = S(fh, "comboType", S(body, "comboType", "1-Day"));
            var days = combo == "3-Day" ? 3m : combo == "2-Day" ? 2m : 1m;
            ba = singleDay * days;
            if (combo == "3-Day") dis = Round(ba * 0.15m);
            else if (combo == "2-Day") dis = Round(ba * 0.10m);

            var addons = spaces.GetAddons(id);
            foreach (var item in Items(fh?["addOns"] ?? body["addOns"]))
                ad += addons.FirstOrDefault(x => x.S("name") == item?.ToString())?.N("price") ?? 0;

            var cateringNode = fh?["cateringDetails"] ?? body["cateringDetails"];
            var cateringCost = N(cateringNode, "totalCateringCost");
            if (cateringCost <= 0 && cateringNode != null)
                cateringCost = PricingCatalog.CalculateCatering(cateringNode).totalCateringCost;
            ad += cateringCost;
            seats = N(fh, "guestCount", N(body, "guestCount", 1));
        }
        else
        {
            var plan = S(cw, "planType", S(body, "planType", "Daily")).ToLowerInvariant();
            var deskCount = Math.Max(1, N(cw, "deskCount", N(body, "quantity", 1)));
            var passPreset = S(cw, "passPreset", S(body, "passPreset"));
            var unit = s.N("pricing_" + plan, s.N("pricing_daily", s.N("pricing_monthly")));
            if (passPreset == "5-Day Pass") { ba = unit * 5m * deskCount; dis = Round(ba * 0.10m); }
            else if (passPreset == "Monthly 22d") { ba = unit * 22m * deskCount; dis = Round(ba * 0.20m); }
            else ba = unit * deskCount;
            foreach (var item in Items(cw?["addOns"] ?? body["addOns"]))
                ad += spaces.GetAddons(id).FirstOrDefault(x => x.S("name") == item?.ToString())?.N("price") ?? 0;
            seats = deskCount;
        }
        return (ba, ad, dis, seats);
    }

    public object CalculateQuote(JsonObject body)
    {
        var spaceId = S(body, "spaceId");
        Need(spaceId != "", 400, "spaceId is required.");
        var s = Found(spaces.FindById(spaceId), "Space");
        var (ba, ad, dis, seats) = ComputeSpaceQuoteParts(s, body);

        var promoCode = S(body, "promoCode");
        decimal promoDiscount = 0;
        object? promoResult = null;
        if (promoCode != "")
        {
            var res = PricingCatalog.EvaluateCoupon(promoCode, ba, s.S("category"), seats);
            promoDiscount = res.valid ? res.discount : 0;
            promoResult = new { res.valid, res.code, res.discount, res.message };
        }

        var f = CalculateFinancials(s.S("category"), GstRate, N(body, "baseAmount", ba), N(body, "addOnsAmount", ad), N(body, "discountAmount", dis + promoDiscount), N(body, "totalAmount"));
        var cgst = Round(f.gst / 2m);
        var sgst = f.gst - cgst;
        return new
        {
            spaceId,
            category = s.S("category"),
            baseAmount = f.baseAmount,
            addOnsAmount = f.addons,
            discountAmount = f.discount,
            promoDiscount,
            promoResult,
            cgst,
            sgst,
            gstAmount = f.gst,
            totalAmount = f.total,
            advancePercent = f.percent,
            advanceAmount = f.advance,
            remainingAmount = f.total - f.advance,
            securityDeposit = s.S("category") == "Function Hall" ? 25000 : 0,
            currency = s.S("currency", "INR")
        };
    }

    public Row CreateBooking(Row currentUser, JsonObject body)
    {
        RequireRole(currentUser, Roles.Customer, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var (id, start, end, slot) = ValidateSlotInput(S(body, "spaceId"), S(body, "startDate"), S(body, "endDate"), S(body, "timeSlot"));
        var s = Found(spaces.FindById(id), "Space");
        Need(Is(currentUser, Roles.Customer) || PropertyAccess(currentUser, s.S("property_id")), 403, "Forbidden for another property.");

        var cid = Is(currentUser, Roles.Customer) ? currentUser.S("id") : S(body, "customerId", currentUser.S("id"));
        var requestKey = S(body, "requestKey").Trim();
        if (requestKey != "")
        {
            var existing = bookings.FindByRequestKey(requestKey);
            if (existing != null)
            {
                Need(existing.S("customer_id") == cid, 403, "Booking request key belongs to another customer.");
                return DtoMappers.BookingDto(existing);
            }
        }
        var cust = Found(users.FindById(cid), "Customer");
        var cw = body["coworkingFields"];
        var fh = body["functionHallFields"];
        var guests = N(fh, "guestCount", N(cw, "occupancy"));
        Need(guests <= s.N("capacity"), 400, "Requested count exceeds space maximum capacity.");

        var h = availability.CheckSlot(id, start, end, slot, cid);
        var hold = S(body, "holdId");
        if (hold != "")
        {
            h = Found(db.One("SELECT * FROM slot_holds WHERE id=?", hold), "Slot hold");
            Need(h.S("status") == "Active" && string.CompareOrdinal(h.S("expires_at"), Now()) > 0, 409, "Slot hold is invalid or expired.");
            Need(h.S("customer_id") == cid && h.S("space_id") == id && h.S("start_date") == start && h.S("end_date") == end && h.S("time_slot") == slot, 403, "Hold does not match this user or slot.");
        }

        var status = S(body, "status", "Pending");
        Need(BookingStatuses.Contains(status), 400, "Invalid booking status.");
        Need(!Is(currentUser, Roles.Customer) || new[] { "Pending", "Awaiting payment" }.Contains(status), 403, "Customers can only create pending or awaiting payment bookings.");

        var (ba, ad, dis, seats) = ComputeSpaceQuoteParts(s, body);
        var promoCode = S(body, "promoCode");
        if (promoCode != "")
        {
            var promo = PricingCatalog.EvaluateCoupon(promoCode, ba, s.S("category"), seats);
            if (promo.valid) dis += promo.discount;
        }

        // Keep original UI quotation contract, including its explicit base/add-on and total fields.
        var total = N(body, "totalAmount");
        var f = CalculateFinancials(s.S("category"), GstRate, N(body, "baseAmount", total > 0 ? 0 : ba), N(body, "addOnsAmount", total > 0 ? 0 : ad), N(body, "discountAmount", total > 0 ? 0 : dis), total);
        var bid = Id("bkg");
        var now = Now();
        bookings.Insert(new Row
        {
            ["id"] = bid, ["customer_id"] = cid,
            ["customer_name"] = S(body, "customerName", cust.S("name")),
            ["customer_email"] = S(body, "customerEmail", cust.S("email")),
            ["customer_phone"] = S(body, "customerPhone", cust.S("phone")),
            ["organization_event_name"] = S(body, "organizationOrEventName", S(cw, "companyName", S(fh, "eventType"))),
            ["special_requests"] = S(body, "specialRequests"),
            ["space_id"] = id, ["space_name"] = s.S("name"), ["property_id"] = s.S("property_id"),
            ["category"] = s.S("category"), ["sub_type"] = s.S("sub_type"), ["status"] = status,
            ["start_date"] = start, ["end_date"] = end, ["time_slot"] = slot,
            ["base_amount"] = f.baseAmount, ["addons_amount"] = f.addons, ["discount_amount"] = f.discount,
            ["gst_amount"] = f.gst, ["total_amount"] = f.total, ["currency"] = s.S("currency", "INR"),
            ["coworking_fields_json"] = J(cw), ["function_hall_fields_json"] = J(fh),
            ["hold_id"] = h?.V("id"), ["booking_request_key"] = requestKey == "" ? null : requestKey,
            ["rejection_reason"] = S(body, "rejectionReason"),
            ["security_deposit"] = s.S("category") == "Function Hall" ? 25000 : 0,
            ["deposit_status"] = s.S("category") == "Function Hall" ? "Held" : "Not Applicable",
            ["created_at"] = now, ["updated_at"] = now
        });
        if (h != null) db.Update("slot_holds", h.S("id"), new Row { ["status"] = "Converted" });
        var paymentId = Id("pay");
        var nowForPayment = Now();
        payments.Insert(new Row
        {
            ["id"] = paymentId, ["booking_id"] = bid, ["customer_id"] = cid,
            ["base_amount"] = f.baseAmount, ["gst_rate"] = GstRate, ["gst_amount"] = f.gst,
            ["total_booking_amount"] = f.total, ["advance_percent"] = f.percent,
            ["advance_amount"] = f.advance, ["remaining_amount"] = f.total - f.advance,
            ["amount"] = f.advance, ["currency"] = s.S("currency", "INR"),
            ["method"] = "Demo", ["payment_type"] = f.percent < 100 ? "Advance" : "Full",
            ["status"] = "Payment Pending", ["created_at"] = nowForPayment
        });
        return DtoMappers.BookingDto(bookings.FindById(bid)!);
    }

    public Row UpdateBookingStatus(Row currentUser, string id, BookingStatusRequest request)
    {
        var b = Found(bookings.FindById(id), "Booking");
        var status = request.Status ?? "";
        Need(BookingStatuses.Contains(status), 400, "Invalid booking status.");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        if (Is(currentUser, Roles.Customer))
        {
            if (status == "Confirmed" && b.S("status") == status) return DtoMappers.BookingDto(b);
            Need(new[] { "Cancelled", "Refund pending" }.Contains(status), 403, "Customers can only cancel or request a refund.");
        }
        if (Is(currentUser, Roles.PropertyStaff))
            Need(status == "Completed", 403, "Staff can only mark bookings completed.");

        bookings.Update(id, new Row
        {
            ["status"] = status,
            ["rejection_reason"] = status == "Rejected" ? (!string.IsNullOrWhiteSpace(request.RejectionReason) ? request.RejectionReason : b.S("rejection_reason", "Declined by Property Admin")) : b.V("rejection_reason"),
            ["updated_at"] = Now()
        });
        return DtoMappers.BookingDto(bookings.FindById(id)!);
    }

    public List<Row> GetTeamMembers(Row currentUser, string bookingId)
    {
        var b = Found(bookings.FindById(bookingId), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        return bookings.GetTeamMembers(bookingId);
    }

    public Row AddTeamMember(Row currentUser, string bookingId, TeamMemberRequest request)
    {
        var b = Found(bookings.FindById(bookingId), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        var member = (request.Member ?? request.Label ?? "").Trim();
        Need(member != "", 400, "member is required.");
        var mid = Id("tm");
        bookings.InsertTeamMember(new Row { ["id"] = mid, ["booking_id"] = bookingId, ["member_label"] = member, ["created_at"] = Now() });
        return bookings.FindTeamMember(mid)!;
    }

    public object RemoveTeamMember(Row currentUser, string bookingId, string memberId)
    {
        var b = Found(bookings.FindById(bookingId), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        Need(bookings.DeleteTeamMember(memberId, bookingId) > 0, 404, "Team member not found.");
        return new { deleted = true, id = memberId };
    }

    public List<Row> GetVisitorPasses(Row currentUser, string bookingId)
    {
        var b = Found(bookings.FindById(bookingId), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        return bookings.GetVisitorPasses(bookingId);
    }

    public Row IssueVisitorPass(Row currentUser, string bookingId, VisitorPassRequest request)
    {
        var b = Found(bookings.FindById(bookingId), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        var name = (request.Name ?? request.VisitorName ?? "").Trim();
        Need(name != "", 400, "Visitor name is required.");
        var pid = Id("vps");
        bookings.InsertVisitorPass(new Row
        {
            ["id"] = pid, ["booking_id"] = bookingId, ["visitor_name"] = name,
            ["visitor_phone"] = request.Phone ?? request.VisitorPhone ?? "",
            ["visit_time"] = request.Time ?? request.VisitTime ?? "11:00 AM",
            ["visit_date"] = string.IsNullOrWhiteSpace(request.Date) ? b.S("start_date") : request.Date,
            ["host_name"] = string.IsNullOrWhiteSpace(request.Host) ? b.S("customer_name") : request.Host,
            ["status"] = "Issued", ["created_at"] = Now()
        });
        return bookings.FindVisitorPass(pid)!;
    }
}
