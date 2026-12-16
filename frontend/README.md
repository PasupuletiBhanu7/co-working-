# SpaceFlow React frontend

This folder retains the original React/Vite pages and components. Start the MySQL and .NET services first (see root README). Run `npm ci`, copy `.env.example` to `.env`, then `npm run dev`. Build via `npm run build`. `VITE_API_BASE_URL` defaults to `http://localhost:5000/api`. Demo role switching is development-only. All backend HTTP services are located in `src/services/`. The original `API_CONTRACT.md` is reference material; see root `MIGRATION_NOTES.md` for migration differences.
