namespace SpaceFlow.Api.Models;

public class CoworkingSpace : Space
{
    public int? DeskCount { get; set; }
    public int? AvailableDesks { get; set; }
    public string? AccessHours { get; set; }
    public bool LockerAvailable { get; set; }
    public bool Soundproofed { get; set; }
}
