using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.Services;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/coupons")]
public sealed class CouponsController : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll() => Ok(PricingCatalog.PromoCoupons);

    [HttpPost("validate")]
    public IActionResult Validate([FromBody] JsonObject body)
    {
        var res = PricingCatalog.EvaluateCoupon(
            ApiHelpers.S(body, "code"),
            ApiHelpers.N(body, "baseAmount"),
            ApiHelpers.S(body, "category"),
            ApiHelpers.N(body, "seats", 1));
        return Ok(new
        {
            valid = res.valid,
            code = res.code,
            discount = res.discount,
            message = res.valid ? res.message : null,
            error = res.valid ? null : res.message
        });
    }
}
