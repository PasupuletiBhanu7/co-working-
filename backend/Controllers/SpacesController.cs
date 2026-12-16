using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/spaces")]
public sealed class SpacesController(ISpaceService spaces) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetSpaces(
        [FromQuery] string? category,
        [FromQuery] string? subType,
        [FromQuery] string? city,
        [FromQuery] string? propertyId,
        [FromQuery] string? status,
        [FromQuery] decimal? minCapacity,
        [FromQuery] string? facilities,
        [FromQuery] string? amenities,
        [FromQuery] string? date,
        [FromQuery] string? timeSlot) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery(
            category, subType, city, propertyId, status, minCapacity,
            !string.IsNullOrWhiteSpace(facilities) ? facilities : amenities,
            date, timeSlot)));

    [HttpGet("cities")]
    public IActionResult GetCities() => Ok(spaces.GetCities());

    [HttpGet("filters")]
    public IActionResult GetFilters() => Ok(spaces.GetFilterMetadata());

    [HttpGet("compare")]
    public IActionResult Compare([FromQuery] string? ids) => Ok(spaces.CompareSpaces(ids));

    [HttpGet("{id}")]
    public IActionResult GetById(string id) => Ok(spaces.GetSpaceById(id));

    [HttpGet("{id}/zones")]
    [HttpGet("{id}/floor-layout")]
    public IActionResult GetZones(string id, [FromQuery] string? date) => Ok(spaces.GetSpaceZones(id, date));

    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, spaces.SaveSpace(RequireUser(), null, body, false));

    [HttpPut("{id}")]
    public IActionResult Update(string id, [FromBody] JsonObject body) =>
        Ok(spaces.SaveSpace(RequireUser(), id, body, true));

    [HttpGet("{id}/reviews")]
    public IActionResult GetReviews(string id) => Ok(spaces.GetReviews(id));

    [HttpPost("{id}/reviews")]
    public IActionResult AddReview(string id, [FromBody] CreateReviewRequest request) =>
        StatusCode(201, spaces.AddReview(RequireUser(), id, request));
}
