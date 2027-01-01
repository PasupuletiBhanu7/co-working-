using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class DtoMappers(ISpaceRepository spaces)
{
    public static Row PublicUser(Row r) =>
        Pick(r, "id", "name", "email", "phone", "role", "avatar", "company", "propertyId:property_id", "propertyName:property_name");

    public Row SpaceDto(Row r)
    {
        var id = r.S("id");
        var d = Pick(r, "id", "propertyId:property_id", "propertyName:property_name", "category", "subType:sub_type", "name", "city", "address", "description", "capacity", "operatingHours:operating_hours", "status", "rating");
        var pricing = new Row { ["currency"] = r.S("currency", "INR") };
        foreach (var k in new[] { "hourly", "daily", "weekly", "monthly" })
            if (r.V("pricing_" + k) != null) pricing[k] = r.V("pricing_" + k);
        var pkgs = spaces.GetPackages(id);
        if (pkgs.Count > 0) pricing["packages"] = pkgs;
        d["pricing"] = pricing;
        d["optionalAddOns"] = spaces.GetAddons(id);
        d["blockedDates"] = spaces.GetBlockedDates(id);
        foreach (var k in new[] { "images", "amenities", "included_items", "rules" })
            d[Camel(k)] = Parse(r.V(k + "_json")) ?? new JsonArray();
        foreach (var k in new[] { "coworking_details", "function_hall_details" })
            if (Parse(r.V(k + "_json")) is { } j) d[Camel(k)] = j;
        return d;
    }

    public static Row BookingDto(Row r)
    {
        var d = Pick(r, "id", "customerId:customer_id", "spaceId:space_id", "propertyId:property_id", "category", "subType:sub_type", "status", "startDate:start_date", "endDate:end_date", "timeSlot:time_slot", "baseAmount:base_amount", "addOnsAmount:addons_amount", "discountAmount:discount_amount", "gstAmount:gst_amount", "totalAmount:total_amount", "currency", "createdAt:created_at", "holdId:hold_id", "rejectionReason:rejection_reason");
        d["customerName"] = r.S("customer_name", r.S("user_name"));
        d["customerEmail"] = r.S("customer_email", r.S("user_email"));
        d["customerPhone"] = r.S("customer_phone", r.S("user_phone"));
        d["spaceName"] = r.S("space_name", r.S("joined_space_name"));
        d["propertyName"] = r.S("joined_property_name");
        d["organizationOrEventName"] = r.S("organization_event_name");
        d["specialRequests"] = r.S("special_requests");
        d["securityDeposit"] = r.N("security_deposit", r.S("category") == "Function Hall" ? 25000 : 0);
        d["depositStatus"] = r.S("deposit_status", "Not Applicable");
        d["depositRefundNotes"] = r.S("deposit_refund_notes");
        foreach (var k in new[] { "coworking_fields", "function_hall_fields" })
            if (Parse(r.V(k + "_json")) is { } j) d[Camel(k)] = j;
        return d;
    }

    public static Row PaymentDto(Row r)
    {
        var d = Pick(r, "id", "bookingId:booking_id", "amount", "currency", "method", "paymentType:payment_type", "status", "paidAt:paid_at", "refundRequestedAt:refund_requested_at", "refundedAt:refunded_at");
        d["breakdown"] = Pick(r, "baseAmount:base_amount", "gstRate:gst_rate", "gstAmount:gst_amount", "totalBookingAmount:total_booking_amount", "advancePercent:advance_percent", "advanceAmount:advance_amount", "remainingAmount:remaining_amount");
        d["isDemo"] = r.S("method") == "Demo";
        return d;
    }

    public static Row ReviewDto(Row r)
    {
        var d = Pick(r, "id", "spaceId:space_id", "bookingId:booking_id", "customerId:customer_id", "customerName:customer_name", "rating", "title", "comment", "createdAt:created_at");
        d["metrics"] = Pick(r, "cleanliness", "ambience", "amenities", "staffSupport:staff_support");
        return d;
    }
}
