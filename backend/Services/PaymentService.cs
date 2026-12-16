using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Payment;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class PaymentService(
    IPaymentRepository payments,
    IBookingRepository bookings,
    IConfiguration config) : IPaymentService
{
    decimal GstRate => config.GetValue("Booking:GstRate", 0.18m);

    public IEnumerable<Row> GetPayments(Row currentUser, string? bookingId, string? status)
    {
        string? cust = null, prop = null;
        if (Is(currentUser, Roles.Customer)) cust = currentUser.S("id");
        else if (!Is(currentUser, Roles.PlatformAdmin))
        {
            Need(currentUser.S("property_id") != "", 403, "No property assigned.");
            prop = currentUser.S("property_id");
        }
        return payments.FindFiltered(cust, prop, bookingId, status).Select(DtoMappers.PaymentDto);
    }

    public Row ProcessPayment(Row currentUser, ProcessPaymentRequest request, bool settleBalance)
    {
        if (settleBalance) RequireRole(currentUser, Roles.PropertyAdmin, Roles.PropertyStaff, Roles.PlatformAdmin);
        var id = (request.BookingId ?? "").Trim();
        Need(id != "", 400, "bookingId is required.");
        var b = Found(bookings.FindById(id), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        Need(!new[] { "Rejected", "Cancelled", "Refunded", "Refund pending" }.Contains(b.S("status")), 409, "Cannot process payment for this booking status.");

        var method = string.IsNullOrWhiteSpace(request.Method) ? "UPI" : request.Method!;
        Need(new[] { "UPI", "Card", "Net Banking", "Bank Transfer", "Bank Transfer / Advance" }.Contains(method), 400, "Invalid payment method.");

        var paid = payments.GetPaidAmount(id);
        var f = CalculateFinancials(b.S("category"), GstRate, b.N("base_amount"), b.N("addons_amount"), b.N("discount_amount"), b.N("total_amount"));
        var total = b.N("total_amount", f.total);
        var advance = Round(total * f.percent / 100);
        var amount = request.Amount ?? (settleBalance ? 0 : paid > 0 ? total - paid : advance);
        Need(amount > 0 && amount + paid <= total, 400, "Payment amount must be positive and cannot exceed remaining balance.");

        var type = paid > 0 || settleBalance ? "Balance" : f.percent < 100 && amount < total ? "Advance" : "Full";
        var placeholder = payments.FindAwaitingPlaceholder(id);
        var pid = placeholder?.S("id") ?? Id("pay");
        var r = new Row
        {
            ["amount"] = amount, ["method"] = method, ["payment_type"] = type, ["status"] = "Paid",
            ["base_amount"] = b.N("base_amount"), ["gst_rate"] = GstRate, ["gst_amount"] = b.N("gst_amount"),
            ["total_booking_amount"] = total, ["advance_percent"] = f.percent, ["advance_amount"] = advance,
            ["remaining_amount"] = total - paid - amount, ["paid_at"] = Now()
        };
        if (placeholder != null) payments.Update(pid, r);
        else
        {
            r["id"] = pid; r["booking_id"] = id; r["customer_id"] = b.V("customer_id");
            r["currency"] = b.S("currency", "INR"); r["created_at"] = Now();
            payments.Insert(r);
        }
        if (b.S("status") == "Awaiting payment" && paid + amount >= advance)
            bookings.Update(id, new Row { ["status"] = "Confirmed", ["updated_at"] = Now() });

        return DtoMappers.PaymentDto(payments.FindById(pid)!);
    }

    public Row ProcessRefund(Row currentUser, RefundRequest request, bool complete)
    {
        if (complete) RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var id = (request.BookingId ?? "").Trim();
        Need(id != "", 400, "bookingId is required.");
        var b = Found(bookings.FindById(id), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        var p = Found(payments.FindLatestByBookingId(id), "Payment");
        Need(complete ? new[] { "Paid", "Refund pending" }.Contains(p.S("status")) : p.S("status") == "Paid", 409, "Cannot refund payment in current status.");

        var status = complete ? "Refunded" : "Refund pending";
        if (complete) payments.MarkRefunded(id, Now());
        else payments.MarkRefundRequested(id, Now());
        bookings.Update(id, new Row { ["status"] = status, ["updated_at"] = Now() });
        return DtoMappers.PaymentDto(payments.FindById(p.S("id"))!);
    }

    public object SettleDeposit(Row currentUser, SettleDepositRequest request)
    {
        RequireRole(currentUser, Roles.PropertyAdmin, Roles.PlatformAdmin);
        var id = (request.BookingId ?? "").Trim();
        var status = request.Status ?? "";
        Need(id != "" && new[] { "Refunded", "Partially Deducted" }.Contains(status), 400, "Invalid deposit status.");
        var b = Found(bookings.FindById(id), "Booking");
        Need(BookingAccess(currentUser, b), 403, "Forbidden for this booking.");
        var notes = request.Notes ?? "";
        bookings.Update(id, new Row { ["deposit_status"] = status, ["deposit_refund_notes"] = notes, ["updated_at"] = Now() });
        return new { bookingId = id, depositStatus = status, depositRefundNotes = notes };
    }
}
