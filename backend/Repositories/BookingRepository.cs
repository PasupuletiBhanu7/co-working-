using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Repositories;

public sealed class BookingRepository(ApplicationDbContext db) : IBookingRepository
{
    const string BookingJoin =
        "SELECT b.*,u.name AS user_name,u.email AS user_email,u.phone AS user_phone,s.name AS joined_space_name,s.property_name AS joined_property_name " +
        "FROM bookings b LEFT JOIN users u ON b.customer_id=u.id LEFT JOIN spaces s ON b.space_id=s.id";

    public Row? FindById(string id) =>
        db.One(BookingJoin + " WHERE b.id=?", id);

    public Row? FindByRequestKey(string requestKey) =>
        db.One(BookingJoin + " WHERE b.booking_request_key=?", requestKey);

    public List<Row> FindFiltered(string? customerId, string? propertyId, string? status, string? category)
    {
        var where = new List<string>();
        var args = new List<object?>();
        void Add(string col, string? val)
        {
            if (!string.IsNullOrWhiteSpace(val))
            {
                where.Add("b." + col + "=?");
                args.Add(val);
            }
        }
        Add("property_id", propertyId);
        Add("customer_id", customerId);
        Add("status", status);
        Add("category", category);
        return db.All(BookingJoin + (where.Count > 0 ? " WHERE " + string.Join(" AND ", where) : "") + " ORDER BY b.created_at DESC", args.ToArray());
    }

    public void Insert(Row row) => db.Insert("bookings", row);

    public void Update(string id, Row row) => db.Update("bookings", id, row);

    public List<Row> GetTeamMembers(string bookingId) =>
        db.All("SELECT id,booking_id AS bookingId,member_label AS member,created_at AS createdAt FROM booking_team_members WHERE booking_id=? ORDER BY created_at ASC", bookingId);

    public Row? FindTeamMember(string memberId) =>
        db.One("SELECT id,booking_id AS bookingId,member_label AS member,created_at AS createdAt FROM booking_team_members WHERE id=?", memberId);

    public void InsertTeamMember(Row row) => db.Insert("booking_team_members", row);

    public int DeleteTeamMember(string memberId, string bookingId) =>
        db.Run("DELETE FROM booking_team_members WHERE id=? AND booking_id=?", memberId, bookingId);

    public List<Row> GetVisitorPasses(string bookingId) =>
        db.All("SELECT id,booking_id AS bookingId,visitor_name AS name,visitor_phone AS phone,visit_time AS time,visit_date AS date,host_name AS host,status,created_at AS createdAt FROM booking_visitor_passes WHERE booking_id=? ORDER BY created_at DESC", bookingId);

    public Row? FindVisitorPass(string passId) =>
        db.One("SELECT id,booking_id AS bookingId,visitor_name AS name,visitor_phone AS phone,visit_time AS time,visit_date AS date,host_name AS host,status,created_at AS createdAt FROM booking_visitor_passes WHERE id=?", passId);

    public void InsertVisitorPass(Row row) => db.Insert("booking_visitor_passes", row);
}
