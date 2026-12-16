using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Auth;
using SpaceFlow.Api.DTOs.User;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService auth, IUserService users) : ApiControllerBase
{
    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request) =>
        Ok(auth.Login(request));

    [HttpPost("demo-login")]
    public IActionResult DemoLogin([FromBody] DemoLoginRequest request) =>
        Ok(auth.DemoLogin(request));

    [HttpPost("register")]
    public IActionResult Register([FromBody] RegisterRequest request) =>
        StatusCode(201, auth.Register(request));

    [HttpGet("me")]
    public IActionResult Me() =>
        Ok(auth.GetCurrentProfile(RequireUser()));

    [HttpPut("me")]
    [HttpPatch("me")]
    public IActionResult UpdateMe([FromBody] UpdateProfileRequest request) =>
        Ok(users.UpdateProfile(RequireUser(), request));
}
