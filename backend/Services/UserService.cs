using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.User;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Models;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public sealed class UserService(IUserRepository users) : IUserService
{
    public object GetUsers(Row currentUser, string? role)
    {
        RequireRole(currentUser, Roles.PlatformAdmin);
        if (string.IsNullOrWhiteSpace(role))
            return users.GetAll().Select(DtoMappers.PublicUser).ToList();

        var norm = Roles.Normalize(role);
        Need(norm != "", 400, "Invalid role filter.");
        return DtoMappers.PublicUser(Found(users.FindFirstByRole(norm), "User"));
    }

    public object UpdateProfile(Row currentUser, UpdateProfileRequest request)
    {
        var id = currentUser.S("id");
        var name = request.Name != null ? request.Name.Trim() : currentUser.S("name");
        var email = request.Email != null ? request.Email.Trim().ToLowerInvariant() : currentUser.S("email");
        Need(name != "" && email != "", 400, "name and email cannot be empty.");
        if (!string.Equals(email, currentUser.S("email"), StringComparison.OrdinalIgnoreCase))
            Need(!users.EmailExists(email, id), 409, "An account with this email already exists.");

        var phone = request.Phone != null ? request.Phone.Trim() : currentUser.S("phone");
        var company = request.Company != null ? request.Company.Trim() : currentUser.S("company");
        users.Update(id, new Row
        {
            ["name"] = name,
            ["email"] = email,
            ["phone"] = phone,
            ["company"] = company,
            ["avatar"] = Initials(name)
        });
        var updated = users.FindById(id)!;
        return new { user = DtoMappers.PublicUser(updated), role = updated.S("role") };
    }
}
