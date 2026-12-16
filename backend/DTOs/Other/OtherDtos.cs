namespace SpaceFlow.Api.DTOs.Other;

public sealed record ShortlistRequest(string? SpaceId);
public sealed record SiteVisitStatusRequest(string? Status);
public sealed record PartnerDecisionRequest(string? Status, string? ReviewNotes);
public sealed record SupportReplyRequest(string? Message);
public sealed record SupportStatusRequest(string? Status);
