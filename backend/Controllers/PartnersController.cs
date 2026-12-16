using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Other;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/partners")]
public sealed class PartnersController(IOtherService other) : ApiControllerBase
{
    [HttpPost("apply")]
    public IActionResult Apply([FromBody] JsonObject body) =>
        StatusCode(201, other.ApplyPartner(body));

    [HttpGet("applications")]
    public IActionResult GetApplications() =>
        Ok(other.GetPartnerApplications(RequireUser()));

    [HttpPatch("applications/{id}/decision")]
    public IActionResult Decide(string id, [FromBody] PartnerDecisionRequest request) =>
        Ok(other.DecidePartnerApplication(RequireUser(), id, request));
}
