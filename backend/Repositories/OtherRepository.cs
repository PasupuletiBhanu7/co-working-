using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Repositories;

public sealed class OtherRepository(ApplicationDbContext db) : IOtherRepository
{
    public Row GetPlatformSpaceStats() =>
        db.One("SELECT COUNT(*) AS totalSpaces,COALESCE(SUM(category='Co-Working'),0) AS coworkingSpaces,COALESCE(SUM(category='Function Hall'),0) AS functionHalls FROM spaces")!;

    public Row GetPlatformBookingStats() =>
        db.One("SELECT COUNT(*) AS totalBookings,COALESCE(SUM(status='Pending'),0) AS pendingApprovals FROM bookings")!;

    public decimal GetTotalPaidRevenue() =>
        db.One("SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE status='Paid'")!.N("total");

    public Row GetPropertyBookingStats(string propertyId) =>
        db.One("SELECT COUNT(*) AS bookingsCount,COALESCE(SUM(status='Pending'),0) AS pendingCount,COALESCE(SUM(status='Confirmed'),0) AS confirmedCount FROM bookings WHERE property_id=?", propertyId)!;

    public object? GetPropertySpaceCount(string propertyId) =>
        db.One("SELECT COUNT(*) AS count FROM spaces WHERE property_id=?", propertyId)!.V("count");

    public void InsertSiteVisit(Row row) => db.Insert("site_visits", row);

    public List<Row> GetSiteVisits(string? propertyId)
    {
        const string sql = "SELECT v.*,s.name AS space_name FROM site_visits v LEFT JOIN spaces s ON v.space_id=s.id";
        return propertyId == null
            ? db.All(sql + " ORDER BY v.created_at DESC")
            : db.All(sql + " WHERE v.property_id=? ORDER BY v.created_at DESC", propertyId);
    }

    public Row? FindSiteVisit(string id) => db.One("SELECT * FROM site_visits WHERE id=?", id);

    public void UpdateSiteVisit(string id, Row row) => db.Update("site_visits", id, row);

    public void InsertPartnerApplication(Row row) => db.Insert("partner_applications", row);

    public List<Row> GetPartnerApplications() =>
        db.All("SELECT * FROM partner_applications ORDER BY created_at DESC");

    public Row? FindPartnerApplication(string id) =>
        db.One("SELECT * FROM partner_applications WHERE id=?", id);

    public void UpdatePartnerApplication(string id, Row row) => db.Update("partner_applications", id, row);

    public List<Row> GetShortlistSpaces(string ownerKey) =>
        db.All("SELECT s.* FROM shortlists sh JOIN spaces s ON s.id=sh.space_id WHERE sh.owner_key=? ORDER BY sh.created_at DESC", ownerKey);

    public void AddShortlist(string ownerKey, string spaceId, string createdAt) =>
        db.Run("INSERT IGNORE INTO shortlists(owner_key,space_id,created_at) VALUES(?,?,?)", ownerKey, spaceId, createdAt);

    public void RemoveShortlist(string ownerKey, string spaceId) =>
        db.Run("DELETE FROM shortlists WHERE owner_key=? AND space_id=?", ownerKey, spaceId);

    public Row? FindThread(string id) => db.One("SELECT * FROM support_threads WHERE id=?", id);

    public Row? FindLatestCustomerThread(string customerId, bool openOnly = false) =>
        openOnly
            ? db.One("SELECT * FROM support_threads WHERE customer_id=? AND status!='Resolved' ORDER BY updated_at DESC LIMIT 1", customerId)
            : db.One("SELECT * FROM support_threads WHERE customer_id=? ORDER BY updated_at DESC LIMIT 1", customerId);

    public Row? FindGuestThread(string threadId) =>
        db.One("SELECT * FROM support_threads WHERE id=? AND (customer_id IS NULL OR customer_id='')", threadId);

    public List<Row> GetAllThreads() =>
        db.All("SELECT * FROM support_threads ORDER BY updated_at DESC");

    public List<Row> GetThreadMessages(string threadId) =>
        db.All("SELECT * FROM support_messages WHERE thread_id=? ORDER BY created_at ASC", threadId);

    public void InsertThread(Row row) => db.Insert("support_threads", row);

    public void UpdateThread(string id, Row row) => db.Update("support_threads", id, row);

    public void InsertMessage(Row row) => db.Insert("support_messages", row);

    public string? GetSpacePropertyId(string spaceId) =>
        db.One("SELECT property_id FROM spaces WHERE id=?", spaceId)?.S("property_id");
}
