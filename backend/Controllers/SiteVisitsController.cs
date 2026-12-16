using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Other;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/site-visits")]
public sealed class SiteVisitsController(IOtherService other) : ApiControllerBase
{
    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, other.CreateSiteVisit(body));

    [HttpGet]
    public IActionResult GetAll() =>
        Ok(other.GetSiteVisits(RequireUser()));

    [HttpPatch("{id}/status")]
    public IActionResult UpdateStatus(string id, [FromBody] SiteVisitStatusRequest request) =>
        Ok(other.UpdateSiteVisitStatus(RequireUser(), id, request));
}
