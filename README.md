# SpaceFlow — Co-Working & Banquet Hall Marketplace

A full-stack marketplace for discovering and booking **Co-Working Spaces** and **Banquet Halls / Wedding Venues**, built with React + Vite (`frontend/`), .NET 8 Web API (`backend/SpaceFlow.Api/`), and MySQL (`database/`).

---

## 1. Frontend (`frontend/`)

- **Install dependencies:**
  ```bash
  cd frontend
  npm install
  ```
- **Environment setup:**
  ```bash
  cp .env.example .env
  # Ensure VITE_API_BASE_URL=http://localhost:5000/api
  ```
- **Run development server (`http://localhost:5173`):**
  ```bash
  npm run dev
  ```
- **Production build (outputs to `frontend/dist`):**
  ```bash
  npm run build
  ```

---

## 2. Backend (`backend/SpaceFlow.Api/`)

- **.NET 8 Web API** running on `http://localhost:5000` with `/api` route prefix.
- **Run API:**
  ```bash
  cd backend/SpaceFlow.Api
  dotnet build
  dotnet run
  ```
- **Health check:**
  - `GET http://localhost:5000/api/health`
  - The frontend `Navbar` automatically pings `/api/health` on load and displays **API Live** (green) or **Demo Mode** (amber).

---

## 3. Database (`database/`)

Execute the SQL scripts in order against your MySQL instance:

1. `database/01_schema.sql` — Core tables (`spaces`, `bookings`, `payments`, `partner_applications`, `blocked_dates`, `slot_holds`, `reviews`, `support_threads`, etc.)
2. `database/02_demo_data.sql` — Seeded Co-Working & Banquet Hall listings and demo records
3. `database/03_app_user.example.sql` — Application DB user & least-privilege grants
4. `database/04_verify.sql` — Post-seed verification queries

---

## 4. QA & AWS Deployment Notes

- **Offline / Demo Mode Fallback:**
  - All API calls in `frontend/src/services/apiClient.js` use a `1500ms` `AbortController` timeout.
  - If the backend is unreachable, `spaceService.js` falls back to `frontend/src/mockData/spaces.json` (including availability calendar generation), `AuthContext.jsx` signs users in locally in Demo Mode (`Customer`, `PropertyAdmin`, or `PlatformAdmin`), and verified reviews persist in `localStorage`.
  - All venue images include `onError` fallbacks to `/images/default-space.svg`.
- **Production Build Outputs:**
  - Frontend static bundle: `frontend/dist/` (ready for S3 + CloudFront or Nginx).
  - Backend publish: `dotnet publish -c Release` in `backend/SpaceFlow.Api/`.

## Local development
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

For another API URL set `SPACEFLOW_TEST_API`. The tests cover health/CORS, all four logins, role access, listings and space CRUD, blocked dates, holds, conflict handling, Banquet Hall advance payment, refunds, reviews and stats. New regression tests for other routes are included. See `MIGRATION_NOTES.md` for validation limitations and production caveats.
