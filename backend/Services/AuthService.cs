using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Auth;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class AuthService(IUserRepository users, JwtService jwt) : IAuthService
{
    public object Login(LoginRequest request)
    {
        var identifier = (request.Email ?? request.Username ?? "").Trim();
        var pass = request.Password ?? "";
        Need(identifier != "", 400, "Email is required.");
        var r = users.FindByEmailOrName(identifier);
        Need(r != null && pass != "" && BCrypt.Net.BCrypt.Verify(pass, r.S("password_hash")), 401, "Invalid email or password.");
        return new { user = DtoMappers.PublicUser(r!), token = jwt.GenerateToken(r!) };
    }

    public object DemoLogin(DemoLoginRequest request)
    {
        var norm = Roles.Normalize(request.Role ?? Roles.Customer);
        Need(norm != "", 400, "Invalid demo role.");
        var r = Found(users.FindFirstByRole(norm), "Demo user");
        return new { user = DtoMappers.PublicUser(r), token = jwt.GenerateToken(r) };
    }

    public object Register(RegisterRequest request)
    {
        var name = (request.Name ?? "").Trim();
        var email = (request.Email ?? "").Trim().ToLowerInvariant();
        var pass = request.Password ?? "";
        Need(name != "" && email != "" && pass.Length >= 6, 400, "name, email and password (at least 6 characters) are required.");
        Need(!users.EmailExists(email), 409, "An account with this email already exists.");

        var id = Id("usr");
        users.Insert(new Row
        {
            ["id"] = id,
            ["name"] = name,
            ["email"] = email,
            ["password_hash"] = BCrypt.Net.BCrypt.HashPassword(pass, 10),
            ["phone"] = request.Phone ?? "",
            ["company"] = request.Company ?? "",
            ["role"] = Roles.Customer,
            ["avatar"] = Initials(name),
            ["created_at"] = Now()
        });
        var r = users.FindById(id)!;
        return new { user = DtoMappers.PublicUser(r), token = jwt.GenerateToken(r) };
    }

    public object GetCurrentProfile(Row currentUser) =>
        new { user = DtoMappers.PublicUser(currentUser), role = currentUser.S("role") };
}
