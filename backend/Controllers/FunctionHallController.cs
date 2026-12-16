using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/function-halls")]
public sealed class FunctionHallController(ISpaceService spaces) : ApiControllerBase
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
        Ok(spaces.GetSpaces(new SpaceFilterQuery("Function Hall", subType, city, propertyId, status, minCapacity, facilities, date, timeSlot)));

    [HttpGet("{id}")]
    public IActionResult GetById(string id) => Ok(spaces.GetSpaceById(id));

    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, spaces.SaveSpace(RequireUser(), null, body, false, "Function Hall"));

    [HttpPut("{id}")]
    public IActionResult Update(string id, [FromBody] JsonObject body) =>
        Ok(spaces.SaveSpace(RequireUser(), id, body, true, "Function Hall"));
}
