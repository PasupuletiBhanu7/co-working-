# SpaceFlow Frontend

SpaceFlow is a React + Vite frontend for discovering and booking Co-Working Spaces and Banquet Halls. The backend team independently operates the shared API; this repository's frontend workflow does not start a backend process.

## Frontend setup

```powershell
cd frontend
Copy-Item .env.example .env
```

Set `VITE_API_BASE_URL` in `frontend/.env` to the shared API base URL provided by the backend team, including its `/api` path. Then run:

```powershell
npm ci
npm run dev
```

`npm run dev` starts only Vite and React. Run `npm run build` to create the production frontend bundle in `frontend/dist`.

The existing frontend API services continue to call the shared API for authentication, spaces, bookings and payments. Missing configuration, request timeouts and connection failures are reported by the app; booking pages provide retry controls. Development demo role switching remains enabled by default and can be disabled with `VITE_DEMO_MODE=false`.

The `frontend/src/mockData/` files remain as existing demo/reference fixtures. They do not replace the API service functions.
