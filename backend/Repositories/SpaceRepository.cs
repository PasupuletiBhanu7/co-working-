using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Repositories;

public sealed class SpaceRepository(ApplicationDbContext db) : ISpaceRepository
{
    public Row? FindById(string id) =>
        db.One("SELECT * FROM spaces WHERE id=?", id);

    public List<Row> FindFiltered(string? category, string? subType, string? propertyId, string? status, string? city, decimal? minCapacity)
    {
        var where = new List<string>();
        var args = new List<object?>();
        void Eq(string col, string? val)
        {
            if (!string.IsNullOrWhiteSpace(val))
            {
                where.Add(col + "=?");
                args.Add(val);
            }
        }
        Eq("category", category);
        Eq("sub_type", subType);
        Eq("property_id", propertyId);
        Eq("status", status);
        if (!string.IsNullOrWhiteSpace(city))
        {
            where.Add("LOWER(city) LIKE LOWER(?)");
            args.Add("%" + city.Trim() + "%");
        }
        if (minCapacity.HasValue)
        {
            where.Add("capacity>=?");
            args.Add(minCapacity.Value);
        }
        var sql = "SELECT * FROM spaces" + (where.Count > 0 ? " WHERE " + string.Join(" AND ", where) : "") + " ORDER BY created_at DESC,id";
        return db.All(sql, args.ToArray());
    }

    public List<Row> GetCityCounts() =>
        db.All("SELECT city, COUNT(*) AS count FROM spaces WHERE status='Active' GROUP BY city ORDER BY count DESC, city ASC");

    public List<Row> GetPackages(string spaceId) =>
        db.All("SELECT name,price,duration_hours AS durationHours,description FROM space_packages WHERE space_id=? ORDER BY id", spaceId);

    public List<Row> GetAddons(string spaceId) =>
        db.All("SELECT name,price,unit FROM space_addons WHERE space_id=? ORDER BY id", spaceId);

    public List<Row> GetBlockedDates(string spaceId) =>
        db.All("SELECT id,space_id AS spaceId,blocked_date AS date,time_slot AS timeSlot,reason,created_at AS createdAt FROM blocked_dates WHERE space_id=? ORDER BY blocked_date", spaceId);

    public void Insert(Row row) => db.Insert("spaces", row);

    public void Update(string id, Row row) => db.Update("spaces", id, row);

    public void ReplacePackages(string spaceId, IEnumerable<Row> packages)
    {
        db.Run("DELETE FROM space_packages WHERE space_id=?", spaceId);
        foreach (var pkg in packages) db.Insert("space_packages", pkg);
    }

    public void ReplaceAddons(string spaceId, IEnumerable<Row> addons)
    {
        db.Run("DELETE FROM space_addons WHERE space_id=?", spaceId);
        foreach (var addon in addons) db.Insert("space_addons", addon);
    }

    public List<Row> GetReviews(string? spaceId) =>
        string.IsNullOrWhiteSpace(spaceId)
            ? db.All("SELECT * FROM reviews ORDER BY created_at DESC")
            : db.All("SELECT * FROM reviews WHERE space_id=? ORDER BY created_at DESC", spaceId);

    public void InsertReview(Row row) => db.Insert("reviews", row);

    public void RecalculateRating(string spaceId, string updatedAt) =>
        db.Run("UPDATE spaces SET rating=(SELECT ROUND(AVG(rating),1) FROM reviews WHERE space_id=?),updated_at=? WHERE id=?", spaceId, updatedAt, spaceId);
}
