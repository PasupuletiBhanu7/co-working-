using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.User;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api")]
public sealed class UsersController(IUserService users) : ApiControllerBase
{
    [HttpGet("users")]
    [HttpGet("admin/users")]
    public IActionResult GetUsers([FromQuery] string? role) =>
        Ok(users.GetUsers(RequireUser(), role));

    [HttpPut("users/me")]
    [HttpPatch("users/me")]
    public IActionResult UpdateCurrentUser([FromBody] UpdateProfileRequest request) =>
        Ok(users.UpdateProfile(RequireUser(), request));
}
