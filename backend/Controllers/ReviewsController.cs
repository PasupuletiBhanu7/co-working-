using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Services;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/reviews")]
public sealed class ReviewsController(IOtherService other, ISpaceService spaces) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll([FromQuery] string? spaceId) =>
        Ok(other.GetReviews(spaceId));

    [HttpPost]
    public IActionResult Create([FromBody] CreateReviewRequest request)
    {
        var spaceId = (request.SpaceId ?? "").Trim();
        ApiHelpers.Need(spaceId != "", 400, "spaceId is required.");
        return StatusCode(201, spaces.AddReview(RequireUser(), spaceId, request));
    }
}
