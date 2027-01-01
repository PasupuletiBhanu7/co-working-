using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Payment;

namespace SpaceFlow.Api.Interfaces;

public interface IPaymentService
{
    IEnumerable<Row> GetPayments(Row currentUser, string? bookingId, string? status);
    Row ProcessPayment(Row currentUser, ProcessPaymentRequest request, bool settleBalance);
    Row CreateDemoPayment(Row currentUser, string bookingId);
    Row ProcessDemoResult(Row currentUser, DemoPaymentResultRequest request);
    Row ProcessRefund(Row currentUser, RefundRequest request, bool complete);
    object SettleDeposit(Row currentUser, SettleDepositRequest request);
}
