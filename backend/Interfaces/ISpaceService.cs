using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Space;

namespace SpaceFlow.Api.Interfaces;

public interface ISpaceService
{
    List<Row> GetSpaces(SpaceFilterQuery query);
    List<Row> GetCities();
    object GetFilterMetadata();
    List<Row> CompareSpaces(string? idsCsv);
    Row GetSpaceById(string id);
    object GetSpaceZones(string spaceId, string? date);
    Row SaveSpace(Row currentUser, string? spaceId, JsonObject body, bool isEdit, string? forcedCategory = null);
    object GetReviews(string spaceId);
    Row AddReview(Row currentUser, string spaceId, CreateReviewRequest request);
}
