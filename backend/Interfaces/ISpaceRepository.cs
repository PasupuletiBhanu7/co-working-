using SpaceFlow.Api.Data;

namespace SpaceFlow.Api.Interfaces;

public interface ISpaceRepository
{
    Row? FindById(string id);
    List<Row> FindFiltered(string? category, string? subType, string? propertyId, string? status, string? city, decimal? minCapacity);
    List<Row> GetCityCounts();
    List<Row> GetPackages(string spaceId);
    List<Row> GetAddons(string spaceId);
    List<Row> GetBlockedDates(string spaceId);
    void Insert(Row row);
    void Update(string id, Row row);
    void ReplacePackages(string spaceId, IEnumerable<Row> packages);
    void ReplaceAddons(string spaceId, IEnumerable<Row> addons);
    List<Row> GetReviews(string? spaceId);
    void InsertReview(Row row);
    void RecalculateRating(string spaceId, string updatedAt);
}
