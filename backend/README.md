# SpaceFlow Backend REST API

Node.js + Express + SQLite (`node:sqlite`) backend for the SpaceFlow Co-Working & Function Hall Booking Management System, implementing the contract defined in `../API_CONTRACT.md`.

## Features
- **SQLite Relational Schema** (`src/db/schema.sql`): `users`, `spaces`, `space_packages`, `space_addons`, `blocked_dates`, `slot_holds`, `bookings`, `payments`, and `reviews`.
- **JWT Authentication & RBAC**: Supports `Customer`, `Property Admin`, `Property Staff`, and `Platform Admin` roles.
- **Availability & 5-Minute Slot Hold**: Prevents duplicate active bookings on `(spaceId, startDate, timeSlot)`, respects property blocked dates, and supports temporary 5-minute checkout slot holds (`POST /api/bookings/hold`).
- **Pricing, GST & Advance/Full Split**: Calculates 18% GST and splits Co-Working (100% full payment) vs Function Hall (50% advance, 50% balance due at venue).
- **CORS Enabled**: Configured for `http://localhost:5173` and `http://localhost:4173`.
- **Automatic Seed Data**: Seeds all users, spaces, bookings, payments, blocked dates, and reviews matching `../src/mockData/`.

## Running the Backend

```bash
cd backend
npm install
npm start
```

Server starts on **`http://localhost:5000/api`** by default (configurable via `.env`).

Copy `.env.example` to `.env` and set a unique, strong `JWT_SECRET` before starting the server. Do not commit `.env`.

### Useful Scripts
- `npm start` — Start API server (`node src/server.js`)
- `npm run dev` — Start with file watch mode (`node --watch src/server.js`)
- `npm run seed` — Force re-seed the SQLite database from `../src/mockData/`
- `npm test` — Run end-to-end API integration tests

## Demo Accounts (Seeded Password: `SpaceFlow@123`)
| Role | Email | Property |
| :--- | :--- | :--- |
| `Customer` | `aarav.sharma@example.com` | — |
| `Property Admin` | `priya.nair@urbanhub.in` | `prop_01` (`UrbanHub Bengaluru`) |
| `Property Staff` | `rohan.verma@urbanhub.in` | `prop_01` (`UrbanHub Bengaluru`) |
| `Platform Admin` | `meera.k@spaceflow.io` | — |
