using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Other;

namespace SpaceFlow.Api.Interfaces;

public interface IOtherService
{
    Row GetAdminStats(Row currentUser);
    Row GetPropertyStats(Row currentUser, string propertyId);
    IEnumerable<Row> GetReviews(string? spaceId);
    Row CreateSiteVisit(JsonObject body);
    IEnumerable<Row> GetSiteVisits(Row currentUser);
    object UpdateSiteVisitStatus(Row currentUser, string id, SiteVisitStatusRequest request);
    object ApplyPartner(JsonObject body);
    List<Row> GetPartnerApplications(Row currentUser);
    Row DecidePartnerApplication(Row currentUser, string id, PartnerDecisionRequest request);
    List<Row> GetShortlist(string ownerKey);
    List<Row> AddToShortlist(string ownerKey, ShortlistRequest request);
    object RemoveFromShortlist(string ownerKey, string spaceId);
    object GetSupportFaqs();
    object GetMyThread(Row? currentUser, string? guestThreadHeader);
    object SendSupportMessage(Row? currentUser, string? guestThreadHeader, JsonObject body);
    List<Row> GetSupportThreads(Row currentUser);
    object GetSupportThreadDetails(Row currentUser, string threadId);
    object ReplyToSupportThread(Row currentUser, string threadId, SupportReplyRequest request);
    Row UpdateSupportThreadStatus(Row currentUser, string threadId, SupportStatusRequest request);
}
