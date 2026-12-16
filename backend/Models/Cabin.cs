namespace SpaceFlow.Api.Models;

public class Cabin : CoworkingSpace
{
    public int Seats { get; set; }
    public bool HasWhiteboard { get; set; }
}
