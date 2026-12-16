using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Repositories;

public sealed class UserRepository(ApplicationDbContext db) : IUserRepository
{
    public Row? FindById(string id) =>
        db.One("SELECT * FROM users WHERE id=?", id);

    public Row? FindByEmailOrName(string identifier) =>
        db.One("SELECT * FROM users WHERE LOWER(email)=LOWER(?)", identifier)
        ?? (!identifier.Contains('@')
            ? db.One("SELECT * FROM users WHERE LOWER(name)=LOWER(?) LIMIT 1", identifier)
            : null);

    public Row? FindFirstByRole(string role) =>
        db.One("SELECT * FROM users WHERE role=? ORDER BY created_at LIMIT 1", role);

    public bool EmailExists(string email, string? excludeUserId = null) =>
        excludeUserId == null
            ? db.One("SELECT id FROM users WHERE LOWER(email)=LOWER(?)", email) != null
            : db.One("SELECT id FROM users WHERE LOWER(email)=LOWER(?) AND id<>?", email, excludeUserId) != null;

    public List<Row> GetAll() =>
        db.All("SELECT * FROM users ORDER BY created_at");

    public void Insert(Row row) => db.Insert("users", row);

    public void Update(string id, Row row) => db.Update("users", id, row);
}
