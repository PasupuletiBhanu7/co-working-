using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Booking;

namespace SpaceFlow.Api.Interfaces;

public interface IBookingService
{
    IEnumerable<Row> GetBookings(Row currentUser, string? customerId, string? propertyId, string? status, string? category);
    Row HoldSlot(Row currentUser, HoldSlotRequest request);
    object ReleaseHold(Row currentUser, string holdId);
    Row GetBookingById(Row currentUser, string id);
    object CalculateQuote(JsonObject body);
    Row CreateBooking(Row currentUser, JsonObject body);
    Row UpdateBookingStatus(Row currentUser, string id, BookingStatusRequest request);
    List<Row> GetTeamMembers(Row currentUser, string bookingId);
    Row AddTeamMember(Row currentUser, string bookingId, TeamMemberRequest request);
    object RemoveTeamMember(Row currentUser, string bookingId, string memberId);
    List<Row> GetVisitorPasses(Row currentUser, string bookingId);
    Row IssueVisitorPass(Row currentUser, string bookingId, VisitorPassRequest request);
}
