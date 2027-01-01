using SpaceFlow.Api.Data;

namespace SpaceFlow.Api.Interfaces;

public interface IBookingRepository
{
    Row? FindById(string id);
    Row? FindByRequestKey(string requestKey);
    List<Row> FindFiltered(string? customerId, string? propertyId, string? status, string? category);
    void Insert(Row row);
    void Update(string id, Row row);
    List<Row> GetTeamMembers(string bookingId);
    Row? FindTeamMember(string memberId);
    void InsertTeamMember(Row row);
    int DeleteTeamMember(string memberId, string bookingId);
    List<Row> GetVisitorPasses(string bookingId);
    Row? FindVisitorPass(string passId);
    void InsertVisitorPass(Row row);
}
