using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api")]
public sealed class ReportsController(IOtherService other) : ApiControllerBase
{
    [HttpGet("admin/stats")]
    [HttpGet("reports/platform")]
    public IActionResult GetPlatformStats() =>
        Ok(other.GetAdminStats(RequireUser()));

    [HttpGet("admin/properties/{propertyId}/stats")]
    [HttpGet("reports/properties/{propertyId}")]
    public IActionResult GetPropertyStats(string propertyId) =>
        Ok(other.GetPropertyStats(RequireUser(), propertyId));
}
