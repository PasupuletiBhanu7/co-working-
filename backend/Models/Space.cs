namespace SpaceFlow.Api.Models;

public class Space
{
    public string Id { get; set; } = "";
    public string PropertyId { get; set; } = "";
    public string PropertyName { get; set; } = "";
    public string Category { get; set; } = "";
    public string SubType { get; set; } = "";
    public string Name { get; set; } = "";
    public string City { get; set; } = "";
    public string Address { get; set; } = "";
    public string Description { get; set; } = "";
    public int Capacity { get; set; }
    public string OperatingHours { get; set; } = "";
    public decimal? PricingHourly { get; set; }
    public decimal? PricingDaily { get; set; }
    public decimal? PricingWeekly { get; set; }
    public decimal? PricingMonthly { get; set; }
    public string Currency { get; set; } = "INR";
    public string Status { get; set; } = "Active";
    public decimal Rating { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}
