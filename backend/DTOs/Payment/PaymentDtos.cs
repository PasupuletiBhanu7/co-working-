namespace SpaceFlow.Api.DTOs.Payment;

public sealed record ProcessPaymentRequest(string? BookingId, decimal? Amount, string? Method);
public sealed record RefundRequest(string? BookingId);
public sealed record SettleDepositRequest(string? BookingId, string? Status, string? Notes);
public sealed record DemoPaymentResultRequest(string? BookingId, string? Result, string? Method);
