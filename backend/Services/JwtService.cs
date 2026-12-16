using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Services;

public sealed class JwtService(IConfiguration config, IUserRepository users)
{
    string Secret => config["Auth:JwtSecret"] ?? config["JwtSettings:SecretKey"]!;

    static string Enc(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    static byte[] Dec(string s) =>
        Convert.FromBase64String(s.Replace('-', '+').Replace('_', '/').PadRight((s.Length + 3) / 4 * 4, '='));

    string Signature(string s) =>
        Enc(HMACSHA256.HashData(Encoding.UTF8.GetBytes(Secret), Encoding.UTF8.GetBytes(s)));

    public string GenerateToken(Row u)
    {
        var exp = config["Auth:TokenDays"] != null
            ? DateTimeOffset.UtcNow.AddDays(config.GetValue("Auth:TokenDays", 7))
            : DateTimeOffset.UtcNow.AddMinutes(config.GetValue("JwtSettings:ExpiryInMinutes", 60));
        var head = Enc(Encoding.UTF8.GetBytes("{\"alg\":\"HS256\",\"typ\":\"JWT\"}"));
        var payload = Enc(JsonSerializer.SerializeToUtf8Bytes(new
        {
            sub = u.S("id"),
            email = u.S("email"),
            role = u.S("role"),
            propertyId = u.V("property_id"),
            exp = exp.ToUnixTimeSeconds()
        }));
        return head + "." + payload + "." + Signature(head + "." + payload);
    }

    public Row? ResolveUser(HttpContext ctx)
    {
        var h = ctx.Request.Headers.Authorization.ToString();
        if (!h.StartsWith("Bearer ")) return null;
        try
        {
            var p = h[7..].Split('.');
            if (p.Length != 3 || !CryptographicOperations.FixedTimeEquals(Dec(p[2]), Dec(Signature(p[0] + "." + p[1]))))
                return null;
            var data = JsonNode.Parse(Dec(p[1]));
            if (ApiHelpers.N(data, "exp") <= DateTimeOffset.UtcNow.ToUnixTimeSeconds())
                return null;
            return users.FindById(ApiHelpers.S(data, "sub"));
        }
        catch (FormatException) { return null; }
        catch (JsonException) { return null; }
    }
}
