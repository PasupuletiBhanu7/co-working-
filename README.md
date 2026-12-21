# SpaceFlow — Co-Working & Function Hall Marketplace

A full-stack marketplace for discovering and booking **Co-Working Spaces** and **Function Halls / Wedding Venues**, built with React + Vite (`frontend/`), .NET 8 Web API (`backend/SpaceFlow.Api/`), and MySQL (`database/`).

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
2. `database/02_demo_data.sql` — Seeded Co-Working & Function Hall listings and demo records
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
