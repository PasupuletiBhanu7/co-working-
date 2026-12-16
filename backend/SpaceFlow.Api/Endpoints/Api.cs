using System.Text.Json.Nodes;
using System.Text.Json;
using System.Text;
using System.Security.Cryptography;
using System.Globalization;
using MySqlConnector;
namespace SpaceFlow.Api;
public sealed class ApiError(int status,string message):Exception(message) { public int Status=>status; }
public partial class Api {
    readonly Database db; readonly HttpContext ctx; readonly IConfiguration config; readonly JsonObject body;
    Row? current; bool resolved;
    const string Customer="Customer", PropertyAdmin="Property Admin", Staff="Property Staff", Platform="Platform Admin";
    static readonly string[] BookingStatuses=["Pending","Awaiting payment","Confirmed","Rejected","Cancelled","Completed","Refund pending","Refunded"];
    const string ActiveStatuses="('Pending','Awaiting payment','Confirmed')";
    Api(Database db,HttpContext ctx,IConfiguration config,JsonObject body){this.db=db;this.ctx=ctx;this.config=config;this.body=body;}
    static string Now()=>DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ",CultureInfo.InvariantCulture);
    static string Id(string prefix)=>prefix+"_"+Guid.NewGuid().ToString("N");
    static void Need(bool valid,int status,string error){if(!valid)throw new ApiError(status,error);}
    static Row Found(Row? row,string name){return row??throw new ApiError(404,name+" not found.");}
    string P(string key)=>ctx.Request.RouteValues[key]?.ToString()??"";
    string Q(string key,string fallback="")=>ctx.Request.Query[key].FirstOrDefault()??fallback;
    static string S(JsonNode? n,string key,string fallback="")=>n is JsonObject o && o[key]?.ToString() is { Length:>0 } s?s:fallback;
    string B(string key,string fallback="")=>S(body,key,fallback);
    static decimal N(JsonNode? n,string key,decimal fallback=0)=>decimal.TryParse(S(n,key),NumberStyles.Any,CultureInfo.InvariantCulture,out var d)?d:fallback;
    static object? Val(JsonNode? n)=>n is null?null:n is JsonValue v && v.TryGetValue<decimal>(out var d)?d:n is JsonValue b && b.TryGetValue<bool>(out var flag)?flag:n.ToString();
    static string? J(JsonNode? n)=>n?.ToJsonString();
    static JsonNode? Parse(object? v){try{return v==null?null:JsonNode.Parse(v.ToString()!);}catch(JsonException){return null;}}
    static IEnumerable<JsonNode?> Items(JsonNode? n)=>n is JsonArray a?a:Enumerable.Empty<JsonNode?>();
    static Row Pick(Row r,params string[] keys){var x=new Row();foreach(var k in keys){var pair=k.Split(':');x[pair[0]]=r.V(pair.Length==2?pair[1]:pair[0]);}return x;}
    static string Camel(string s){var p=s.Split('_');return p[0]+string.Concat(p.Skip(1).Select(x=>char.ToUpperInvariant(x[0])+x[1..]));}
    static Row CamelRow(Row r,params string[] exclude){var x=new Row();foreach(var k in r.Keys.Where(k=>!exclude.Contains(k)))x[Camel(k)]=r[k];return x;}
    static bool Is(Row user,string role)=>user.S("role")==role;
    static bool PropertyAccess(Row user,string property)=>Is(user,Platform)||(Is(user,PropertyAdmin)||Is(user,Staff))&&property!=""&&user.S("property_id")==property;
    static bool BookingAccess(Row user,Row b)=>PropertyAccess(user,b.S("property_id"))||Is(user,Customer)&&b.S("customer_id")==user.S("id");
    Row User(params string[] roles){var u=OptionalUser();Need(u!=null,401,"Authentication required or invalid token.");Need(roles.Length==0||roles.Contains(u!.S("role")),403,"Forbidden for this role.");return u!;}
    string Secret=>config["Auth:JwtSecret"]!;
    static string Enc(byte[] bytes)=>Convert.ToBase64String(bytes).TrimEnd('=').Replace('+','-').Replace('/','_');
    static byte[] Dec(string s)=>Convert.FromBase64String(s.Replace('-','+').Replace('_','/').PadRight((s.Length+3)/4*4,'='));
    string Signature(string s)=>Enc(HMACSHA256.HashData(Encoding.UTF8.GetBytes(Secret),Encoding.UTF8.GetBytes(s)));
    string Token(Row u){var head=Enc(Encoding.UTF8.GetBytes("{\"alg\":\"HS256\",\"typ\":\"JWT\"}"));var payload=Enc(JsonSerializer.SerializeToUtf8Bytes(new {sub=u.S("id"),email=u.S("email"),role=u.S("role"),propertyId=u.V("property_id"),exp=DateTimeOffset.UtcNow.AddDays(config.GetValue("Auth:TokenDays",7)).ToUnixTimeSeconds()}));return head+"."+payload+"."+Signature(head+"."+payload);}
    Row? OptionalUser(){if(resolved)return current;resolved=true;var h=ctx.Request.Headers.Authorization.ToString();if(!h.StartsWith("Bearer "))return null;try{var p=h[7..].Split('.');if(p.Length!=3||!CryptographicOperations.FixedTimeEquals(Dec(p[2]),Dec(Signature(p[0]+"."+p[1]))))return null;var data=JsonNode.Parse(Dec(p[1]));if(N(data,"exp")<=DateTimeOffset.UtcNow.ToUnixTimeSeconds())return null;current=db.One("SELECT * FROM users WHERE id=?",S(data,"sub"));}catch(FormatException){}catch(JsonException){}return current;}
    static IResult Ok(object? o,int status=200)=>Results.Json(o,statusCode:status);
    static void Route(WebApplication app,string method,string path,Func<Api,IResult> action){app.MapMethods("/api"+path,[method],async (HttpContext ctx,IConfiguration config,ILogger<Api> log)=>{
        try{JsonObject b=new();if(ctx.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpRequestBodyDetectionFeature>()?.CanHaveBody==true){b=await JsonNode.ParseAsync(ctx.Request.Body) as JsonObject??throw new ApiError(400,"JSON object required.");}
        using var db=new Database(config.GetConnectionString("SpaceFlow")!);
        // Serialize API transactions across instances; release explicitly before pooling connection.
        var locked=db.One("SELECT GET_LOCK('spaceflow_api_write', 15) AS acquired");Need(locked?.N("acquired")==1,503,"Database busy; retry.");
        try{db.Begin();var result=action(new Api(db,ctx,config,b));db.Commit();return result;}finally{try{db.Rollback();}finally{db.One("SELECT RELEASE_LOCK('spaceflow_api_write')");}}
        }catch(ApiError e){return Ok(new {error=e.Message},e.Status);}catch(JsonException){return Ok(new {error="Invalid JSON."},400);}catch(MySqlException e){log.LogError(e,"Database operation failed");return Ok(new {error=e.Number==1062?"Duplicate record.":"Database operation failed."},e.Number==1062?409:500);}catch(Exception e){log.LogError(e,"API operation failed");return Ok(new {error="Internal server error."},500);}
    });}
    public static void MapRoutes(WebApplication app){MapAuth(app);MapSpaces(app);MapBookings(app);MapPayments(app);MapOther(app);}
}
