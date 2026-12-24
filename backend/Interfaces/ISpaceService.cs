using System.Text.Json.Nodes;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Space;

namespace SpaceFlow.Api.Interfaces;

public interface ISpaceService
{
    List<Row> GetSpaces(SpaceFilterQuery query);
    List<Row> GetCities();
    object GetFilterMetadata();
    Row GetSpaceById(string id);
    string? SaveVirtualTourArea(Row currentUser, string spaceId, string areaName, string panoramaPath);
    string RemoveVirtualTourArea(Row currentUser, string spaceId, string areaName);
    object GetSpaceZones(string spaceId, string? date);
    Row SaveSpace(Row currentUser, string? spaceId, JsonObject body, bool isEdit, string? forcedCategory = null);
    object GetReviews(string spaceId);
    Row AddReview(Row currentUser, string spaceId, CreateReviewRequest request);
}
