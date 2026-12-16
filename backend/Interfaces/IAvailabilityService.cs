using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Space;

namespace SpaceFlow.Api.Interfaces;

public interface IAvailabilityService
{
    void ExpireHolds();
    Row? CheckSlot(string spaceId, string startDate, string endDate, string timeSlot, string? customerId);
    Row GetAvailability(string spaceId, string? startDate, string? endDate, string? date, string? timeSlot, string? currentUserId);
    object GetCalendar(string spaceId, string? month);
    List<Row> GetBlockedDates(string spaceId);
    Row AddBlockedDate(Row currentUser, string spaceId, BlockDateRequest request);
    object RemoveBlockedDate(Row currentUser, string spaceId, string? routeDate, string? queryDate, string? bodyDate, string? timeSlot);
}
