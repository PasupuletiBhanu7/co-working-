namespace SpaceFlow.Api;
public partial class Api {
    static Row PublicUser(Row r)=>Pick(r,"id","name","email","phone","role","avatar","company","propertyId:property_id","propertyName:property_name");
    static string NormalizeRole(string role)=>role.Trim().ToUpperInvariant().Replace('_',' ') switch {"CUSTOMER"=>Customer,"PROPERTY ADMIN"=>PropertyAdmin,"PROPERTY STAFF"=>Staff,"PLATFORM ADMIN"=>Platform,_=>""};
    static void MapAuth(WebApplication app){
        Route(app,"POST","/auth/login",a=>a.Login());Route(app,"POST","/auth/register",a=>a.Register());Route(app,"GET","/auth/me",a=>Ok(new{user=PublicUser(a.User())}));Route(app,"GET","/users",a=>a.Users());
    }
    IResult Login(){var email=B("email").Trim();var pass=B("password");Need(email!="",400,"Email is required.");var r=db.One("SELECT * FROM users WHERE LOWER(email)=LOWER(?)",email);Need(r!=null&&pass!=""&&BCrypt.Net.BCrypt.Verify(pass,r.S("password_hash")),401,"Invalid email or password.");return Ok(new{user=PublicUser(r!),token=Token(r!)});}
    IResult Register(){var name=B("name").Trim();var email=B("email").Trim().ToLowerInvariant();var pass=B("password");Need(name!=""&&email!=""&&pass.Length>=6,400,"name, email and password (at least 6 characters) are required.");Need(db.One("SELECT id FROM users WHERE email=?",email)==null,409,"An account with this email already exists.");var id=Id("usr");db.Insert("users",new Row{["id"]=id,["name"]=name,["email"]=email,["password_hash"]=BCrypt.Net.BCrypt.HashPassword(pass,10),["phone"]=B("phone"),["company"]=B("company"),["role"]=Customer,["avatar"]=string.Concat(name.Split(' ',StringSplitOptions.RemoveEmptyEntries).Take(2).Select(x=>char.ToUpperInvariant(x[0]))),["created_at"]=Now()});var r=db.One("SELECT * FROM users WHERE id=?",id)!;return Ok(new{user=PublicUser(r),token=Token(r)},201);}
    IResult Users(){User(Platform);var role=Q("role");if(role=="")return Ok(db.All("SELECT * FROM users ORDER BY created_at").Select(PublicUser));var norm=NormalizeRole(role);Need(norm!="",400,"Invalid role filter.");return Ok(PublicUser(Found(db.One("SELECT * FROM users WHERE role=? ORDER BY created_at LIMIT 1",norm),"User")));}
}
