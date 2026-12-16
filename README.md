# SpaceFlow — React + ASP.NET Core + MySQL

Migration of the supplied co-working-2 application. The original frontend was already React/Vite, so its seven pages, role dashboards, components and styling have been retained instead of rewritten. The Express/Node backend and SQLite database have been replaced by C# ASP.NET Core 8 and MySQL 8.0.16+ (MySQL Workbench is the GUI used to create and manage the database; install MySQL Server as well).

## Folder ownership

```text
SpaceFlow-FullStack/
  frontend/                     React/Vite source and API client
    src/pages/                  7 page components
    src/components/             Booking forms, dashboards, dialogs, support
    src/context/                Auth, shortlist, toast state
    src/services/               HTTP API integration
    src/mockData/               Original reference fixtures
  backend/SpaceFlow.Api/        ASP.NET Core Web API
    Endpoints/                  C# endpoints organized by domain
    Data/Database.cs            MySQL connection, parameterized queries, transactions
    Services/Mappers.cs         API response mapping
    Program.cs                 Hosting and CORS
    appsettings.json            Non-secret configuration template
  database/                     MySQL Workbench scripts (schema/data/account/checks)
  tests/                        API regression checks against a running .NET server
```

## 1. Database developer — MySQL Workbench

Install MySQL Server 8.0.16 or later and MySQL Workbench. Connect as a database administrator. Open and execute `database/01_schema.sql` in Workbench. This creates the `spaceflow` schema and 13 InnoDB tables, keys and constraints. If you want the supplied local demo dataset, execute `02_demo_data.sql` ONCE on a fresh empty schema. It contains the original SQLite snapshot, including demo user password hashes and sample records; do not import it into production. Run `04_verify.sql` to compare row counts. Use `03_app_user.example.sql` optionally to create a restricted local app account; replace the example password before executing. Do not use root credentials in a deployed application.

Expected snapshot counts: users 4, spaces 9, space_packages 7, space_addons 22, blocked_dates 2, slot_holds 0, bookings 9, payments 6, reviews 4, site_visits 0, support_threads 0, support_messages 0, partner_applications 0.

## 2. Backend developer — ASP.NET Core

Install .NET 8 SDK and restore NuGet packages. From the extracted project root, in Windows PowerShell:

```powershell
cd backend/SpaceFlow.Api
dotnet restore
$env:ConnectionStrings__SpaceFlow = 'Server=localhost;Port=3306;Database=spaceflow;User ID=spaceflow_app;Password=YOUR_MYSQL_PASSWORD;'
$secretBytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$env:Auth__JwtSecret = [Convert]::ToBase64String($secretBytes)
$rng.Dispose()
dotnet build
dotnet run
```

Use a securely generated persistent secret in actual deployments. Environment variables override `appsettings.json`; set both every time a new terminal is opened, or configure them via .NET user-secrets. The backend listens at `http://localhost:5000/api`. Open `http://localhost:5000/api/health` (process health) and `http://localhost:5000/api/spaces` (database connectivity plus seed). The C# API uses MySqlConnector and BCrypt.Net-Next. No Express or SQLite runtime is required. The API transaction wrapper serializes operations using a MySQL advisory lock; this favors correctness in the local prototype, not high throughput. Release of the lock and rollback are in finally blocks.

For a separately managed backend, run `dotnet build` and `dotnet run --project backend/SpaceFlow.Api` from the root. The backend can serve other clients directly via HTTP JSON.

## 3. Frontend developer — React

Install Node.js 22.12+ and npm. In a separate terminal, from the extracted project root:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`. If the port is occupied, configure the additional origin in the backend's `CorsOrigins`. For a production build use `npm run build`. API URL is `VITE_API_BASE_URL` in the frontend `.env`. Local demo mode is enabled by default in Vite development; set `VITE_DEMO_MODE=false` to require sign-in instead. Demo switching is hidden in production builds. The sample dataset's original demo accounts use the documented shared password `SpaceFlow@123` (development only):

| Role | Email |
| --- | --- |
| Customer | aarav.sharma@example.com |
| Property Admin | priya.nair@urbanhub.in |
| Property Staff | rohan.verma@urbanhub.in |
| Platform Admin | meera.k@spaceflow.io |

Do not deploy the demo data or demo credentials. Use provisioned users and proper deployment secrets. The `frontend/src/mockData/` files remain as source reference fixtures; the application services call the .NET API, not a Node server.

## 4. API testing

The supplied source's API test suite has been adapted in `tests/api.test.mjs` to call the .NET API, using a live MySQL database. Run only against a disposable database with the original demo seed, because tests create/modify records. To rerun, reset that disposable schema and reimport the scripts. From the project root:

```powershell
node --test tests/api.test.mjs
```

For another API URL set `SPACEFLOW_TEST_API`. The tests cover health/CORS, all four logins, role access, listings and space CRUD, blocked dates, holds, conflict handling, Function Hall advance payment, refunds, reviews and stats. New regression tests for other routes are included. See `MIGRATION_NOTES.md` for validation limitations and production caveats.
