namespace SpaceFlow.Api.DTOs.Auth;

public sealed record LoginRequest(string? Email, string? Username, string? Password);
public sealed record DemoLoginRequest(string? Role);
public sealed record RegisterRequest(string? Name, string? Email, string? Password, string? Phone, string? Company);
public sealed record AuthResponse(object User, string Token);
