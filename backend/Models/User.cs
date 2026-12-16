namespace SpaceFlow.Api.Models;

public class User
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? Phone { get; set; }
    public string Role { get; set; } = Roles.Customer;
    public string? Company { get; set; }
    public string? PropertyId { get; set; }
    public string? PropertyName { get; set; }
    public string? Avatar { get; set; }
    public string CreatedAt { get; set; } = "";
}

public static class Roles
{
    public const string Customer = "Customer";
    public const string PropertyAdmin = "Property Admin";
    public const string PropertyStaff = "Property Staff";
    public const string PlatformAdmin = "Platform Admin";

    public static string Normalize(string? role) =>
        (role ?? "").Trim().ToUpperInvariant().Replace('_', ' ') switch
        {
            "CUSTOMER" => Customer,
            "PROPERTY ADMIN" => PropertyAdmin,
            "PROPERTY STAFF" => PropertyStaff,
            "PLATFORM ADMIN" => PlatformAdmin,
            _ => ""
        };
}
