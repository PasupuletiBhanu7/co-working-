namespace SpaceFlow.Api.Models;

public class Payment
{
    public string Id { get; set; } = "";
    public string BookingId { get; set; } = "";
    public string? CustomerId { get; set; }
    public decimal BaseAmount { get; set; }
    public decimal GstRate { get; set; } = 0.18m;
    public decimal GstAmount { get; set; }
    public decimal TotalBookingAmount { get; set; }
    public int AdvancePercent { get; set; } = 100;
    public decimal AdvanceAmount { get; set; }
    public decimal RemainingAmount { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public string Method { get; set; } = "UPI";
    public string PaymentType { get; set; } = "Full";
    public string Status { get; set; } = "Payment Pending";
    public string? PaidAt { get; set; }
    public string? RefundRequestedAt { get; set; }
    public string? RefundedAt { get; set; }
    public string CreatedAt { get; set; } = "";
}
