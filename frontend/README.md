# SpaceFlow React frontend

This folder is the complete frontend workflow. Copy `.env.example` to `.env`, set `VITE_API_BASE_URL` to the backend team's shared API URL ending in `/api`, then run `npm ci` and `npm run dev`. Vite starts only the React frontend; it does not start a backend server. API functions for authentication, spaces, bookings, and payments remain in `src/services/`. If the shared API is unavailable or the URL is missing, requests return a clear connection error and booking pages offer retry. Demo role switching remains development-only.
