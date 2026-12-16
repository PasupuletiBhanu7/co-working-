using System.Globalization;
using System.Text.RegularExpressions;
using MySqlConnector;

namespace SpaceFlow.Api.Data;

public sealed class Row : Dictionary<string, object?>
{
    public Row() : base(StringComparer.OrdinalIgnoreCase) { }
    public object? V(string key) => TryGetValue(key, out var val) ? val : null;
    public string S(string key, string fallback = "") => V(key)?.ToString() is { Length: > 0 } s ? s : fallback;
    public decimal N(string key, decimal fallback = 0) =>
        decimal.TryParse(S(key), NumberStyles.Any, CultureInfo.InvariantCulture, out var n) ? n : fallback;
}

public sealed class ApplicationDbContext : IDisposable
{
    readonly MySqlConnection connection;
    MySqlTransaction? tx;
    bool lockAcquired;

    public ApplicationDbContext(IConfiguration config)
        : this(config.GetConnectionString("DefaultConnection")
            ?? config.GetConnectionString("SpaceFlow")
            ?? throw new InvalidOperationException("Missing ConnectionStrings:DefaultConnection or ConnectionStrings:SpaceFlow."))
    {
    }

    public ApplicationDbContext(string connectionString)
    {
        connection = new MySqlConnection(connectionString);
        connection.Open();
    }

    public void AcquireApiLock(int timeoutSeconds = 15)
    {
        if (lockAcquired) return;
        var res = One($"SELECT GET_LOCK('spaceflow_api_write', {timeoutSeconds}) AS acquired");
        if (res?.N("acquired") != 1)
            throw new Models.ApiError(503, "Database busy; retry.");
        lockAcquired = true;
    }

    public void ReleaseApiLock()
    {
        if (!lockAcquired) return;
        try { One("SELECT RELEASE_LOCK('spaceflow_api_write')"); }
        finally { lockAcquired = false; }
    }

    public void Begin()
    {
        if (tx == null) tx = connection.BeginTransaction();
    }

    public void Commit()
    {
        tx?.Commit();
        tx?.Dispose();
        tx = null;
    }

    public void Rollback()
    {
        if (tx != null)
        {
            try { tx.Rollback(); }
            finally { tx.Dispose(); tx = null; }
        }
    }

    public void Dispose()
    {
        Rollback();
        ReleaseApiLock();
        connection.Dispose();
    }

    MySqlCommand Command(string sql, object?[] args)
    {
        var cmd = connection.CreateCommand();
        cmd.Transaction = tx;
        var i = 0;
        cmd.CommandText = Regex.Replace(sql, @"\?", _ => "@p" + (i++));
        if (i != args.Length) throw new InvalidOperationException("SQL argument count mismatch");
        for (var j = 0; j < args.Length; j++)
            cmd.Parameters.AddWithValue("@p" + j, args[j] ?? DBNull.Value);
        return cmd;
    }

    public List<Row> All(string sql, params object?[] args)
    {
        using var cmd = Command(sql, args);
        using var reader = cmd.ExecuteReader();
        var rows = new List<Row>();
        while (reader.Read())
        {
            var r = new Row();
            for (var i = 0; i < reader.FieldCount; i++)
                r[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i);
            rows.Add(r);
        }
        return rows;
    }

    public Row? One(string sql, params object?[] args) => All(sql, args).FirstOrDefault();

    public int Run(string sql, params object?[] args)
    {
        using var cmd = Command(sql, args);
        return cmd.ExecuteNonQuery();
    }

    public long InsertId(string sql, params object?[] args)
    {
        using var cmd = Command(sql, args);
        cmd.ExecuteNonQuery();
        return cmd.LastInsertedId;
    }

    public void Insert(string table, Row row) =>
        Run(
            $"INSERT INTO `{table}` ({string.Join(",", row.Keys.Select(k => $"`{k}`"))}) VALUES ({string.Join(",", row.Keys.Select(_ => "?"))})",
            row.Values.ToArray());

    public void Update(string table, string id, Row row) =>
        Run(
            $"UPDATE `{table}` SET {string.Join(",", row.Keys.Select(k => $"`{k}`=?"))} WHERE id=?",
            row.Values.Append(id).ToArray());
}
