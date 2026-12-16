namespace SpaceFlow.Api.DTOs.FunctionHall;

public sealed record FunctionHallFilterDto(string? City, string? SubType, int? MinCapacity, string? Facilities, string? Date, string? TimeSlot);
