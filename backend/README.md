# SpaceFlow Backend

C# ASP.NET Core 8 Web API organized in a layered architecture:

- `Controllers/` — `AuthController`, `UsersController`, `SpacesController`, `CoworkingController`, `FunctionHallController`, `BookingController`, `PaymentController`, `AvailabilityController`, `ReportsController`, `ReviewsController`, `SiteVisitsController`, `PartnersController`, `ShortlistController`, `SupportController`
- `Models/` — Domain entities (`User`, `Space`, `CoworkingSpace`, `Desk`, `Cabin`, `MeetingRoom`, `FunctionHall`, `Booking`, `Payment`, etc.)
- `DTOs/` — Request/response DTOs grouped by feature (`Auth`, `User`, `Space`, `Coworking`, `FunctionHall`, `Booking`, `Payment`, `Other`)
- `Services/` — Business logic (`AuthService`, `UserService`, `SpaceService`, `BookingService`, `PaymentService`, `AvailabilityService`, `OtherService`, `JwtService`, `DtoMappers`)
- `Repositories/` — Data access (`UserRepository`, `SpaceRepository`, `BookingRepository`, `PaymentRepository`, `OtherRepository`)
- `Interfaces/` — Service and repository contracts
- `Data/` — `ApplicationDbContext` and `DbInitializer` (auto-creates MySQL schema and seeds demo data on startup)

Run `dotnet restore`, `dotnet build`, and `dotnet run` inside `backend/` after configuring `ConnectionStrings:DefaultConnection` (or `ConnectionStrings:SpaceFlow`) and `JwtSettings:SecretKey` (or `Auth:JwtSecret`, minimum 32 characters) in `appsettings.json`.
