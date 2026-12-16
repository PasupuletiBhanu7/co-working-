using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Other;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/shortlist")]
public sealed class ShortlistController(IOtherService other) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll() =>
        Ok(other.GetShortlist(ShortlistOwner()));

    [HttpPost]
    public IActionResult Add([FromBody] ShortlistRequest request) =>
        StatusCode(201, other.AddToShortlist(ShortlistOwner(), request));

    [HttpDelete("{spaceId}")]
    public IActionResult Remove(string spaceId) =>
        Ok(other.RemoveFromShortlist(ShortlistOwner(), spaceId));
}
