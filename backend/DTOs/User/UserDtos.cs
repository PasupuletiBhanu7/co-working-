namespace SpaceFlow.Api.DTOs.User;

public sealed record UpdateProfileRequest(string? Name, string? Email, string? Phone, string? Company);
public sealed record UserDto(
    string Id,
    string Name,
    string Email,
    string? Phone,
    string Role,
    string? Avatar,
    string? Company,
    string? PropertyId,
    string? PropertyName);
