using System.Text.Json.Nodes;
using static SpaceFlow.Api.Services.ApiHelpers;

namespace SpaceFlow.Api.Services;

public static class PricingCatalog
{
    public sealed record CateringItem(string Name, decimal Price, string Type);
    public sealed record CateringCourse(string Course, CateringItem[] Items);

    public static readonly CateringCourse[] CateringCourses =
    [
        new("Welcome Drinks & Soups", [
            new("Fresh Lime Soda", 40, "veg"),
            new("Badam Milk", 65, "veg"),
            new("Sweet Corn Soup", 55, "veg"),
            new("Hot & Sour Chicken Soup", 75, "nonveg")
        ]),
        new("Starters", [
            new("Paneer Tikka", 95, "veg"),
            new("Crispy Corn", 75, "veg"),
            new("Veg Manchurian", 80, "veg"),
            new("Chicken 65", 120, "nonveg"),
            new("Apollo Fish", 150, "nonveg"),
            new("Mutton Seekh Kebab", 180, "nonveg")
        ]),
        new("Main Course & Curries", [
            new("Paneer Butter Masala", 110, "veg"),
            new("Dal Makhani", 85, "veg"),
            new("Gutti Vankaya", 90, "veg"),
            new("Butter Chicken", 145, "nonveg"),
            new("Gongura Mutton Curry", 195, "nonveg")
        ]),
        new("Biryani, Rice & Breads", [
            new("Veg Dum Biryani", 110, "veg"),
            new("Jeera Rice & Rumali Roti", 70, "veg"),
            new("Hyderabadi Chicken Dum Biryani", 155, "nonveg"),
            new("Mutton Dum Biryani", 210, "nonveg")
        ]),
        new("Desserts & Live Counters", [
            new("Gulab Jamun with Ice Cream", 75, "veg"),
            new("Double Ka Meetha", 70, "veg"),
            new("Qubani Ka Meetha", 85, "veg"),
            new("Live Jalebi & Rabri Counter", 110, "veg")
        ])
    ];

    public static object[] PromoCoupons =>
    [
        new { code = "WELCOME10", label = "WELCOME10 · 10% off (up to ₹2,000)", description = "10% off base space rental, up to ₹2,000" },
        new { code = "FESTIVE500", label = "FESTIVE500 · Flat ₹500 off", description = "Flat ₹500 off Function Hall bookings above ₹10,000" },
        new { code = "CORP15", label = "CORP15 · 15% off (5+ seats)", description = "15% off Co-Working team bookings for 5+ seats" }
    ];

    public static (bool valid, string code, decimal discount, string message) EvaluateCoupon(
        string? rawCode, decimal baseAmount, string category, decimal seats)
    {
        var code = (rawCode ?? "").Trim().ToUpperInvariant();
        if (code == "") return (false, "", 0, "Please enter a promo code.");

        if (code == "WELCOME10")
        {
            var discount = Math.Min(2000m, Round(baseAmount * 0.10m));
            return (true, code, discount, $"WELCOME10 applied! You saved ₹{discount:N0}.");
        }
        if (code == "FESTIVE500")
        {
            if (category != "Function Hall")
                return (false, code, 0, "FESTIVE500 is valid only for Function Hall bookings.");
            if (baseAmount <= 10000m)
                return (false, code, 0, "FESTIVE500 requires a Function Hall booking above ₹10,000.");
            return (true, code, 500m, "FESTIVE500 applied! Flat ₹500 off your Function Hall booking.");
        }
        if (code == "CORP15")
        {
            if (category != "Co-Working")
                return (false, code, 0, "CORP15 is valid only for Co-Working team bookings.");
            if (seats < 5m)
                return (false, code, 0, "CORP15 requires a Co-Working booking with 5 or more seats.");
            var discount = Round(baseAmount * 0.15m);
            return (true, code, discount, $"CORP15 applied! 15% team discount (₹{discount:N0}) applied.");
        }
        return (false, code, 0, $"Invalid promo code \"{code}\". Try WELCOME10, FESTIVE500, or CORP15.");
    }

    public static (decimal vegPerPlateCost, decimal nonVegPerPlateCost, decimal totalCateringCost) CalculateCatering(JsonNode? catering)
    {
        if (catering is not JsonObject obj) return (0, 0, 0);
        if (obj["enabled"]?.GetValue<bool>() == false) return (0, 0, 0);

        var selected = Items(obj["selectedDishes"]).Select(x => x?.ToString() ?? "").ToHashSet(StringComparer.OrdinalIgnoreCase);
        var all = CateringCourses.SelectMany(c => c.Items).ToList();
        var vegItemsCost = all.Where(i => i.Type == "veg" && selected.Contains(i.Name)).Sum(i => i.Price);
        var nonVegItemsCost = all.Where(i => i.Type == "nonveg" && selected.Contains(i.Name)).Sum(i => i.Price);

        var menuType = S(obj, "menuType", "Pure Veg");
        var vegPerPlate = 350m + vegItemsCost;
        var nonVegPerPlate = menuType == "Pure Veg" ? 0m : 500m + vegItemsCost + nonVegItemsCost;
        var vegPlates = N(obj, "vegPlates");
        var nonVegPlates = N(obj, "nonVegPlates");

        var total = menuType switch
        {
            "Pure Veg" => vegPlates * vegPerPlate,
            "Non-Veg + Veg Feast" => nonVegPlates * nonVegPerPlate,
            _ => vegPlates * vegPerPlate + nonVegPlates * nonVegPerPlate
        };
        return (vegPerPlate, nonVegPerPlate, total);
    }
}
