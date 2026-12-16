using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/coworking")]
public sealed class CoworkingController(ISpaceService spaces) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll(
        [FromQuery] string? subType,
        [FromQuery] string? city,
        [FromQuery] string? propertyId,
        [FromQuery] string? status,
        [FromQuery] decimal? minCapacity,
        [FromQuery] string? facilities,
        [FromQuery] string? date,
        [FromQuery] string? timeSlot) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery("Co-Working", subType, city, propertyId, status, minCapacity, facilities, date, timeSlot)));

    [HttpGet("desks")]
    public IActionResult GetDesks([FromQuery] string? city, [FromQuery] decimal? minCapacity) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery("Co-Working", null, city, null, null, minCapacity, null, null, null))
            .Where(s => new[] { "Hot Desk", "Dedicated Desk" }.Contains(s.S("subType"))));

    [HttpGet("cabins")]
    public IActionResult GetCabins([FromQuery] string? city, [FromQuery] decimal? minCapacity) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery("Co-Working", "Private Cabin", city, null, null, minCapacity, null, null, null)));

    [HttpGet("meeting-rooms")]
    public IActionResult GetMeetingRooms([FromQuery] string? city, [FromQuery] decimal? minCapacity) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery("Co-Working", "Meeting/Conference Room", city, null, null, minCapacity, null, null, null)));

    [HttpGet("{id}")]
    public IActionResult GetById(string id) => Ok(spaces.GetSpaceById(id));

    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, spaces.SaveSpace(RequireUser(), null, body, false, "Co-Working"));

    [HttpPut("{id}")]
    public IActionResult Update(string id, [FromBody] JsonObject body) =>
        Ok(spaces.SaveSpace(RequireUser(), id, body, true, "Co-Working"));
}
