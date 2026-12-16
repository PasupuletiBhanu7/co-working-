namespace SpaceFlow.Api.Models;

public class Booking
{
    public string Id { get; set; } = "";
    public string CustomerId { get; set; } = "";
    public string CustomerName { get; set; } = "";
    public string? CustomerEmail { get; set; }
    public string? CustomerPhone { get; set; }
    public string? OrganizationOrEventName { get; set; }
    public string? SpecialRequests { get; set; }
    public string SpaceId { get; set; } = "";
    public string SpaceName { get; set; } = "";
    public string PropertyId { get; set; } = "";
    public string Category { get; set; } = "";
    public string SubType { get; set; } = "";
    public string Status { get; set; } = "Pending";
    public string StartDate { get; set; } = "";
    public string EndDate { get; set; } = "";
    public string TimeSlot { get; set; } = "";
    public decimal BaseAmount { get; set; }
    public decimal AddOnsAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal GstAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Currency { get; set; } = "INR";
    public string? HoldId { get; set; }
    public string? RejectionReason { get; set; }
    public decimal SecurityDeposit { get; set; }
    public string DepositStatus { get; set; } = "Not Applicable";
    public string? DepositRefundNotes { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}
