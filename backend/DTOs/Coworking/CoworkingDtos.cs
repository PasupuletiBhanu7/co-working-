namespace SpaceFlow.Api.DTOs.Coworking;

public sealed record CoworkingFilterDto(string? City, string? SubType, int? MinCapacity, string? Facilities, string? Date, string? TimeSlot);
