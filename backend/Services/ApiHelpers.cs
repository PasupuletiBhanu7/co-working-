using System.Globalization;
using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.Models;

namespace SpaceFlow.Api.Services;

public static class ApiHelpers
{
    public static readonly string[] BookingStatuses =
        ["Pending", "Awaiting payment", "Confirmed", "Rejected", "Cancelled", "Completed", "Refund pending", "Refunded"];

    public const string ActiveStatuses = "('Pending','Awaiting payment','Confirmed')";

    public static string Now() =>
        DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture);

    public static string Id(string prefix) =>
        prefix + "_" + Guid.NewGuid().ToString("N");

    public static void Need(bool valid, int status, string error)
    {
        if (!valid) throw new ApiError(status, error);
    }

    public static Row Found(Row? row, string name) =>
        row ?? throw new ApiError(404, name + " not found.");

    public static string S(JsonNode? n, string key, string fallback = "") =>
        n is JsonObject o && o[key]?.ToString() is { Length: > 0 } s ? s : fallback;

    public static decimal N(JsonNode? n, string key, decimal fallback = 0) =>
        decimal.TryParse(S(n, key), NumberStyles.Any, CultureInfo.InvariantCulture, out var d) ? d : fallback;

    public static object? Val(JsonNode? n) =>
        n is null ? null : n is JsonValue v && v.TryGetValue<decimal>(out var d) ? d : n is JsonValue b && b.TryGetValue<bool>(out var flag) ? flag : n.ToString();

    public static string? J(JsonNode? n) => n?.ToJsonString();

    public static JsonNode? Parse(object? v)
    {
        try { return v == null ? null : JsonNode.Parse(v.ToString()!); }
        catch (System.Text.Json.JsonException) { return null; }
    }

    public static IEnumerable<JsonNode?> Items(JsonNode? n) =>
        n is JsonArray a ? a : Enumerable.Empty<JsonNode?>();

    public static Row Pick(Row r, params string[] keys)
    {
        var x = new Row();
        foreach (var k in keys)
        {
            var pair = k.Split(':');
            x[pair[0]] = r.V(pair.Length == 2 ? pair[1] : pair[0]);
        }
        return x;
    }

    public static string Camel(string s)
    {
        var p = s.Split('_');
        return p[0] + string.Concat(p.Skip(1).Select(x => char.ToUpperInvariant(x[0]) + x[1..]));
    }

    public static Row CamelRow(Row r, params string[] exclude)
    {
        var x = new Row();
        foreach (var k in r.Keys.Where(k => !exclude.Contains(k)))
            x[Camel(k)] = r[k];
        return x;
    }

    public static bool Is(Row user, string role) => user.S("role") == role;

    public static bool PropertyAccess(Row user, string property) =>
        Is(user, Roles.PlatformAdmin) ||
        ((Is(user, Roles.PropertyAdmin) || Is(user, Roles.PropertyStaff)) && property != "" && user.S("property_id") == property);

    public static bool BookingAccess(Row user, Row b) =>
        PropertyAccess(user, b.S("property_id")) ||
        (Is(user, Roles.Customer) && b.S("customer_id") == user.S("id"));

    public static void RequireRole(Row? user, params string[] roles)
    {
        Need(user != null, 401, "Authentication required or invalid token.");
        Need(roles.Length == 0 || roles.Contains(user!.S("role")), 403, "Forbidden for this role.");
    }

    public static string Initials(string name) =>
        string.Concat(name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(x => char.ToUpperInvariant(x[0])));

    public static decimal Round(decimal n) =>
        Math.Round(n, 0, MidpointRounding.AwayFromZero);

    public static (decimal baseAmount, decimal addons, decimal discount, decimal gst, decimal total, int percent, decimal advance)
        CalculateFinancials(string cat, decimal gstRate, decimal ba, decimal ad, decimal dis, decimal totalOverride = 0)
    {
        ba = Math.Max(0, ba);
        ad = Math.Max(0, ad);
        dis = Math.Max(0, dis);
        var subtotal = Math.Max(0, ba + ad - dis);
        var gst = Round(subtotal * gstRate);
        var total = subtotal + gst;
        if (totalOverride > 0 && ba == 0 && ad == 0)
        {
            total = Round(totalOverride);
            subtotal = Round(total / (1 + gstRate));
            gst = total - subtotal;
        }
        var percent = cat == "Function Hall" ? 50 : 100;
        return (ba == 0 ? subtotal : ba, ad, dis, gst, total, percent, Round(total * percent / 100));
    }
}
