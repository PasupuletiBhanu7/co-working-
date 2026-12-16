using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.Services;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/catering")]
public sealed class CateringController : ApiControllerBase
{
    [HttpGet("menu")]
    public IActionResult GetMenu() =>
        Ok(new
        {
            baseRates = new { pureVegPerPlate = 350, nonVegBasePerPlate = 500 },
            menuTypes = new[] { "Pure Veg", "Non-Veg + Veg Feast", "Split Plates" },
            courses = PricingCatalog.CateringCourses
        });

    [HttpPost("estimate")]
    public IActionResult Estimate([FromBody] JsonObject body)
    {
        var (vegPerPlate, nonVegPerPlate, total) = PricingCatalog.CalculateCatering(body);
        return Ok(new
        {
            vegPerPlateCost = vegPerPlate,
            nonVegPerPlateCost = nonVegPerPlate,
            totalCateringCost = total
        });
    }
}
