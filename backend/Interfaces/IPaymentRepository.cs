using SpaceFlow.Api.Data;

namespace SpaceFlow.Api.Interfaces;

public interface IPaymentRepository
{
    List<Row> FindFiltered(string? customerId, string? propertyId, string? bookingId, string? status);
    Row? FindById(string id);
    Row? FindLatestByBookingId(string bookingId);
    Row? FindAwaitingPlaceholder(string bookingId);
    decimal GetPaidAmount(string bookingId);
    void Insert(Row row);
    void Update(string id, Row row);
    void MarkRefundRequested(string bookingId, string timestamp);
    void MarkRefunded(string bookingId, string timestamp);
}
