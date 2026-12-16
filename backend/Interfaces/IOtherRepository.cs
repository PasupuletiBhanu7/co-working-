using SpaceFlow.Api.Data;

namespace SpaceFlow.Api.Interfaces;

public interface IOtherRepository
{
    Row GetPlatformSpaceStats();
    Row GetPlatformBookingStats();
    decimal GetTotalPaidRevenue();
    Row GetPropertyBookingStats(string propertyId);
    object? GetPropertySpaceCount(string propertyId);
    void InsertSiteVisit(Row row);
    List<Row> GetSiteVisits(string? propertyId);
    Row? FindSiteVisit(string id);
    void UpdateSiteVisit(string id, Row row);
    void InsertPartnerApplication(Row row);
    List<Row> GetPartnerApplications();
    Row? FindPartnerApplication(string id);
    void UpdatePartnerApplication(string id, Row row);
    List<Row> GetShortlistSpaces(string ownerKey);
    void AddShortlist(string ownerKey, string spaceId, string createdAt);
    void RemoveShortlist(string ownerKey, string spaceId);
    Row? FindThread(string id);
    Row? FindLatestCustomerThread(string customerId, bool openOnly = false);
    Row? FindGuestThread(string threadId);
    List<Row> GetAllThreads();
    List<Row> GetThreadMessages(string threadId);
    void InsertThread(Row row);
    void UpdateThread(string id, Row row);
    void InsertMessage(Row row);
    string? GetSpacePropertyId(string spaceId);
}
