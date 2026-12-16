namespace SpaceFlow.Api.Models;

public class MeetingRoom : CoworkingSpace
{
    public List<string> AvEquipment { get; set; } = [];
    public bool HasVideoConferencing { get; set; }
}
