using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Services;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api")]
public sealed class AvailabilityController(IAvailabilityService availability) : ApiControllerBase
{
    [HttpGet("spaces/{id}/availability")]
    [HttpGet("availability/{id}")]
    public IActionResult GetAvailability(
        string id,
        [FromQuery] string? startDate,
        [FromQuery] string? endDate,
        [FromQuery] string? date,
        [FromQuery] string? timeSlot) =>
        Ok(availability.GetAvailability(id, startDate, endDate, date, timeSlot, OptionalUser()?.S("id")));

    [HttpGet("spaces/{id}/availability-calendar")]
    [HttpGet("availability/{id}/calendar")]
    public IActionResult GetCalendar(string id, [FromQuery] string? month) =>
        Ok(availability.GetCalendar(id, month));

    [HttpGet("spaces/{id}/blocked-dates")]
    [HttpGet("availability/{id}/blocked-dates")]
    public IActionResult GetBlockedDates(string id) =>
        Ok(availability.GetBlockedDates(id));

    [HttpPost("spaces/{id}/blocked-dates")]
    [HttpPost("availability/{id}/blocked-dates")]
    public IActionResult AddBlockedDate(string id, [FromBody] BlockDateRequest request) =>
        StatusCode(201, availability.AddBlockedDate(RequireUser(), id, request));

    [HttpDelete("spaces/{id}/blocked-dates")]
    [HttpDelete("spaces/{id}/blocked-dates/{date}")]
    [HttpDelete("availability/{id}/blocked-dates")]
    [HttpDelete("availability/{id}/blocked-dates/{date}")]
    public async Task<IActionResult> RemoveBlockedDate(string id, string? date, [FromQuery(Name = "date")] string? queryDate, [FromQuery] string? timeSlot)
    {
        JsonObject? body = null;
        if (Request.ContentLength > 0)
            body = await JsonNode.ParseAsync(Request.Body) as JsonObject;
        return Ok(availability.RemoveBlockedDate(
            RequireUser(),
            id,
            date,
            queryDate,
            ApiHelpers.S(body, "date"),
            !string.IsNullOrWhiteSpace(timeSlot) ? timeSlot : ApiHelpers.S(body, "timeSlot")));
    }
}
