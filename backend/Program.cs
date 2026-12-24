using Microsoft.Extensions.FileProviders;
using Microsoft.OpenApi.Models;
using SpaceFlow.Api.Controllers;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.Interfaces;
using SpaceFlow.Api.Repositories;
using SpaceFlow.Api.Services;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls(
    builder.Configuration["ASPNETCORE_URLS"]
    ?? builder.Configuration["Urls"]
    ?? "http://0.0.0.0:5000");

var secret = builder.Configuration["Auth:JwtSecret"] ?? builder.Configuration["JwtSettings:SecretKey"];
if (string.IsNullOrWhiteSpace(secret) || secret.Length < 32)
    throw new InvalidOperationException("Set Auth:JwtSecret or JwtSettings:SecretKey to a secret of at least 32 characters.");

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration.GetConnectionString("SpaceFlow")
    ?? throw new InvalidOperationException("Set ConnectionStrings:DefaultConnection or ConnectionStrings:SpaceFlow.");

var corsOrigins = builder.Configuration.GetSection("CorsOrigins").Get<string[]>();
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    if (corsOrigins is { Length: > 0 })
        p.WithOrigins(corsOrigins).AllowAnyHeader().AllowAnyMethod();
    else
        p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
}));

builder.Services
    .AddControllers(o => o.Filters.Add<DbTransactionFilter>())
    .ConfigureApiBehaviorOptions(o => o.SuppressModelStateInvalidFilter = true);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new OpenApiInfo { Title = "SpaceFlow API", Version = "v1" });
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste your JWT token here."
    });
    o.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddScoped<ApplicationDbContext>();

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<ISpaceRepository, SpaceRepository>();
builder.Services.AddScoped<IBookingRepository, BookingRepository>();
builder.Services.AddScoped<IPaymentRepository, PaymentRepository>();
builder.Services.AddScoped<IOtherRepository, OtherRepository>();

builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<DtoMappers>();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IAvailabilityService, AvailabilityService>();
builder.Services.AddScoped<ISpaceService, SpaceService>();
builder.Services.AddScoped<IBookingService, BookingService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IOtherService, OtherService>();

var app = builder.Build();
DbInitializer.EnsureInitialized(connectionString, app.Logger);
var webRootPath = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(webRootPath);

app.UseCors();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(webRootPath)
});
app.Use(async (ctx, next) =>
{
    await next();
    app.Logger.LogInformation("{Method} {Path}{Query} -> {Status}", ctx.Request.Method, ctx.Request.Path, ctx.Request.QueryString, ctx.Response.StatusCode);
});
app.UseSwagger();
app.UseSwaggerUI(o =>
{
    o.SwaggerEndpoint("/swagger/v1/swagger.json", "SpaceFlow API v1");
    o.RoutePrefix = "swagger";
});
app.UseMiddleware<ApiExceptionMiddleware>();

app.MapMethods("/", new[] { "GET", "HEAD" }, () =>
    Results.Json(new { status = "ok", service = "SpaceFlow Backend API (.NET)", health = "/api/health", swagger = "/swagger", timestamp = DateTime.UtcNow }));

app.MapGet("/api/health", () =>
    Results.Json(new { status = "ok", service = "SpaceFlow Backend API (.NET)", timestamp = DateTime.UtcNow }));

app.MapControllers();
app.Run();
