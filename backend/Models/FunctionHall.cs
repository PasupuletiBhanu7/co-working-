namespace SpaceFlow.Api.Models;

public class FunctionHall : Space
{
    public int? AreaSqFt { get; set; }
    public int? SeatingCapacity { get; set; }
    public int? FloatingCapacity { get; set; }
    public string? CateringPolicy { get; set; }
    public string? DecorPolicy { get; set; }
    public bool AlcoholPermitted { get; set; }
}
