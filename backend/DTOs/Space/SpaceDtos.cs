namespace SpaceFlow.Api.DTOs.Space;

public sealed record SpaceFilterQuery(
    string? Category,
    string? SubType,
    string? City,
    string? PropertyId,
    string? Status,
    decimal? MinCapacity,
    string? Facilities,
    string? Date,
    string? TimeSlot);

public sealed record BlockDateRequest(string? Date, string? BlockedDate, string? TimeSlot, string? Reason);
public sealed record CreateReviewRequest(decimal? Rating, string? Comment, string? Title, string? BookingId, string? SpaceId, decimal? Cleanliness, decimal? Ambience, decimal? Amenities, decimal? StaffSupport);
