using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Repositories;

public sealed class PaymentRepository(ApplicationDbContext db) : IPaymentRepository
{
    public List<Row> FindFiltered(string? customerId, string? propertyId, string? bookingId, string? status)
    {
        var w = new List<string>();
        var args = new List<object?>();
        void Add(string col, string? v)
        {
            if (!string.IsNullOrWhiteSpace(v))
            {
                w.Add(col + "=?");
                args.Add(v);
            }
        }
        Add("b.customer_id", customerId);
        Add("b.property_id", propertyId);
        Add("p.booking_id", bookingId);
        Add("p.status", status);
        return db.All("SELECT p.* FROM payments p JOIN bookings b ON b.id=p.booking_id" + (w.Count > 0 ? " WHERE " + string.Join(" AND ", w) : "") + " ORDER BY p.created_at DESC", args.ToArray());
    }

    public Row? FindById(string id) => db.One("SELECT * FROM payments WHERE id=?", id);

    public Row? FindLatestByBookingId(string bookingId) =>
        db.One("SELECT * FROM payments WHERE booking_id=? ORDER BY created_at DESC LIMIT 1", bookingId);

    public Row? FindAwaitingPlaceholder(string bookingId) =>
        db.One("SELECT id FROM payments WHERE booking_id=? AND status IN ('Awaiting payment','Payment Pending') LIMIT 1", bookingId);

    public decimal GetPaidAmount(string bookingId) =>
        db.One("SELECT COALESCE(SUM(amount),0) AS paid FROM payments WHERE booking_id=? AND status='Paid'", bookingId)!.N("paid");

    public void Insert(Row row) => db.Insert("payments", row);

    public void Update(string id, Row row) => db.Update("payments", id, row);

    public void MarkRefundRequested(string bookingId, string timestamp) =>
        db.Run("UPDATE payments SET status='Refund pending',refund_requested_at=? WHERE booking_id=? AND status IN ('Paid','Payment Successful')", timestamp, bookingId);

    public void MarkRefunded(string bookingId, string timestamp) =>
        db.Run("UPDATE payments SET status='Refunded',refunded_at=? WHERE booking_id=? AND status IN ('Paid','Payment Successful','Refund pending')", timestamp, bookingId);
}
