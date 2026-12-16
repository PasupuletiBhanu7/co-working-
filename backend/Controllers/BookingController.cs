using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Booking;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/bookings")]
public sealed class BookingController(IBookingService bookings) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll(
        [FromQuery] string? customerId,
        [FromQuery] string? propertyId,
        [FromQuery] string? status,
        [FromQuery] string? category) =>
        Ok(bookings.GetBookings(RequireUser(), customerId, propertyId, status, category));

    [HttpPost("hold")]
    public IActionResult Hold([FromBody] HoldSlotRequest request) =>
        StatusCode(201, bookings.HoldSlot(RequireUser(), request));

    [HttpDelete("hold/{holdId}")]
    public IActionResult Release(string holdId) =>
        Ok(bookings.ReleaseHold(RequireUser(), holdId));

    [HttpGet("{id}")]
    public IActionResult GetById(string id) =>
        Ok(bookings.GetBookingById(RequireUser(), id));

    [HttpPost("quote")]
    public IActionResult Quote([FromBody] JsonObject body) =>
        Ok(bookings.CalculateQuote(body));

    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, bookings.CreateBooking(RequireUser(), body));

    [HttpPatch("{id}/status")]
    public IActionResult UpdateStatus(string id, [FromBody] BookingStatusRequest request) =>
        Ok(bookings.UpdateBookingStatus(RequireUser(), id, request));

    [HttpGet("{id}/team-members")]
    public IActionResult GetTeamMembers(string id) =>
        Ok(bookings.GetTeamMembers(RequireUser(), id));

    [HttpPost("{id}/team-members")]
    public IActionResult AddTeamMember(string id, [FromBody] TeamMemberRequest request) =>
        StatusCode(201, bookings.AddTeamMember(RequireUser(), id, request));

    [HttpDelete("{id}/team-members/{memberId}")]
    public IActionResult RemoveTeamMember(string id, string memberId) =>
        Ok(bookings.RemoveTeamMember(RequireUser(), id, memberId));

    [HttpGet("{id}/visitor-passes")]
    public IActionResult GetVisitorPasses(string id) =>
        Ok(bookings.GetVisitorPasses(RequireUser(), id));

    [HttpPost("{id}/visitor-passes")]
    public IActionResult IssueVisitorPass(string id, [FromBody] VisitorPassRequest request) =>
        StatusCode(201, bookings.IssueVisitorPass(RequireUser(), id, request));
}
