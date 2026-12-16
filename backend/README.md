# SpaceFlow backend

C# ASP.NET Core 8 minimal API. Run `dotnet restore`, `dotnet build`, and `dotnet run` inside `SpaceFlow.Api` after setting the MySQL connection string and JWT secret environment variables (see root README). The backend exposes the original `/api` routes, with domain-specific source files in `Endpoints/`. Authentication uses BCrypt password verification and HMAC-signed JWT tokens. It does not depend on the frontend source tree. No Node.js backend runtime is needed.
