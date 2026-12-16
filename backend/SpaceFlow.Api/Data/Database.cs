using MySqlConnector;
using System.Text.RegularExpressions;
namespace SpaceFlow.Api;
public sealed class Row : Dictionary<string, object?> {
    public Row() : base(StringComparer.OrdinalIgnoreCase) {} 
    public object? V(string key) => TryGetValue(key, out var val) ? val : null;
    public string S(string key, string fallback = "") => V(key)?.ToString() is { Length: > 0 } s ? s : fallback;
    public decimal N(string key, decimal fallback=0) => decimal.TryParse(S(key), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : fallback;
}
public sealed class Database : IDisposable {
    readonly MySqlConnection connection;
    MySqlTransaction? tx;
    public Database(string cs) { connection = new(cs); connection.Open(); }
    public void Begin() { tx = connection.BeginTransaction(); }
    public void Commit() { tx?.Commit(); tx?.Dispose(); tx=null; }
    public void Rollback() { if(tx!=null){try{tx.Rollback();}finally{tx.Dispose();tx=null;}} }
    public void Dispose() { tx?.Dispose(); connection.Dispose(); }
    MySqlCommand Command(string sql, object?[] args) {
        var cmd=connection.CreateCommand(); cmd.Transaction=tx;
        var i=0; cmd.CommandText=Regex.Replace(sql, @"\?", _=>"@p"+(i++));
        if(i!=args.Length) throw new InvalidOperationException("SQL argument count mismatch");
        for (var j=0;j<args.Length;j++) cmd.Parameters.AddWithValue("@p"+j,args[j]??DBNull.Value);
        return cmd;
    }
    public List<Row> All(string sql, params object?[] args) { using var cmd=Command(sql,args); using var reader=cmd.ExecuteReader(); var rows=new List<Row>(); while(reader.Read()){var r=new Row(); for(var i=0;i<reader.FieldCount;i++)r[reader.GetName(i)]=reader.IsDBNull(i)?null:reader.GetValue(i);rows.Add(r);}return rows; }
    public Row? One(string sql, params object?[] args)=>All(sql,args).FirstOrDefault();
    public int Run(string sql, params object?[] args) { using var cmd=Command(sql,args); return cmd.ExecuteNonQuery(); }
    public long InsertId(string sql, params object?[] args) { using var cmd=Command(sql,args); cmd.ExecuteNonQuery();return cmd.LastInsertedId; }
    public void Insert(string table, Row row) => Run($"INSERT INTO `{table}` ({string.Join(",",row.Keys.Select(k=>$"`{k}`"))}) VALUES ({string.Join(",",row.Keys.Select(_=>"?"))})",row.Values.ToArray());
    public void Update(string table, string id, Row row) => Run($"UPDATE `{table}` SET {string.Join(",",row.Keys.Select(k=>$"`{k}`=?"))} WHERE id=?",row.Values.Append(id).ToArray());
}
