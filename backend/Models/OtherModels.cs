namespace SpaceFlow.Api.Models;

public class BlockedDate
{
    public long Id { get; set; }
    public string SpaceId { get; set; } = "";
    public string Date { get; set; } = "";
    public string? TimeSlot { get; set; }
    public string Reason { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}

public class SlotHold
{
    public string Id { get; set; } = "";
    public string SpaceId { get; set; } = "";
    public string CustomerId { get; set; } = "";
    public string StartDate { get; set; } = "";
    public string EndDate { get; set; } = "";
    public string TimeSlot { get; set; } = "";
    public string Status { get; set; } = "Active";
    public string ExpiresAt { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}

public class Review
{
    public string Id { get; set; } = "";
    public string SpaceId { get; set; } = "";
    public string? BookingId { get; set; }
    public string CustomerId { get; set; } = "";
    public string CustomerName { get; set; } = "";
    public decimal Rating { get; set; }
    public string Comment { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}

public class SiteVisit
{
    public string Id { get; set; } = "";
    public string SpaceId { get; set; } = "";
    public string PropertyId { get; set; } = "";
    public string CustomerName { get; set; } = "";
    public string CustomerPhone { get; set; } = "";
    public string Status { get; set; } = "Requested";
}

public class PartnerApplication
{
    public string Id { get; set; } = "";
    public string OwnerName { get; set; } = "";
    public string BusinessName { get; set; } = "";
    public string SpaceCategory { get; set; } = "";
    public string SpaceTitle { get; set; } = "";
    public string Status { get; set; } = "Pending";
}

public class SupportThread
{
    public string Id { get; set; } = "";
    public string CustomerId { get; set; } = "";
    public string CustomerName { get; set; } = "";
    public string Status { get; set; } = "Open";
}
