using SpaceFlow.Api.Data;

namespace SpaceFlow.Api.Interfaces;

public interface IUserRepository
{
    Row? FindById(string id);
    Row? FindByEmailOrName(string identifier);
    Row? FindFirstByRole(string role);
    bool EmailExists(string email, string? excludeUserId = null);
    List<Row> GetAll();
    void Insert(Row row);
    void Update(string id, Row row);
}
