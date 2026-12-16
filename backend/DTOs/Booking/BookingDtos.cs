namespace SpaceFlow.Api.DTOs.Booking;

public sealed record HoldSlotRequest(string? SpaceId, string? StartDate, string? EndDate, string? TimeSlot);
public sealed record BookingStatusRequest(string? Status, string? RejectionReason);
public sealed record TeamMemberRequest(string? Member, string? Label);
public sealed record VisitorPassRequest(string? Name, string? VisitorName, string? Phone, string? VisitorPhone, string? Time, string? VisitTime, string? Date, string? Host);
