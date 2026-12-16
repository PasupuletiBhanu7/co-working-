# Migration and verification report

## Source inventory and coverage

The supplied ZIP has a React/Vite frontend, Express/JavaScript backend, SQLite (sql.js) storage, seven page components, four user roles and 43 business endpoints plus the health route. The port retains the React pages and all 43 original route/method combinations, plus the health route and a compatibility alias for `/api/admin/users`. No original JavaScript backend is included in the deliverable. Database export includes the original 13 SQLite tables and all rows in the supplied `spaceflow.db` (not `test-spaceflow.db`).

| Domain | C# source | Original routes |
| --- | --- | ---: |
| Authentication and users | Endpoints/Auth.cs | 4 |
| Spaces, calendars, blocked dates and space reviews | Endpoints/Spaces.cs | 11 |
| Booking, holds and status | Endpoints/Bookings.cs | 6 |
| Payments and deposits | Endpoints/Payments.cs | 6 |
| Admin stats, reviews, visits, partners and support | Endpoints/Other.cs | 16 |
| Health | Program.cs | 1 |

Route names and API DTO shapes have been ported, not proven identical through live testing. The original `frontend/API_CONTRACT.md` remains for reference. All frontend files remain React JSX or supporting JS/CSS; React is JavaScript, not a different programming language.

## Changes beyond mechanical port

- Removed passwordless login. BCrypt hashes from the original demo database are compatible with the .NET implementation. Explicit password verification is required. JWT secret must be configured. Demo role switching is development-only, and login/session restoration no longer auto-overwrites a real user with the role demo account.
- Corrected `/admin/users` vs `/users` and the blocked-date DELETE URL mismatch; the compatibility admin users alias remains.
- Availability calendar derives event and layout fields from booking JSON instead of querying nonexistent columns. Date-range overlap checks cover matching time-slot labels; arbitrary partially overlapping time strings are not normalized, matching the source's slot-label model.
- Blocked-date creation returns the actual inserted ID, partner approval uses the correct currency/timestamp columns, and settle-balance supplies required timestamps/financial breakdown. Partner approval is idempotent for a repeated decision.
- Booking and payment transactions and cross-property checks protect against some source authorization and concurrency flaws. Booking hold validation includes the slot and end date. Support no longer exposes messages by unauthenticated email/customer ID; guest sessions use an opaque thread capability saved in session storage. General support threads with no assigned venue are handled by platform admins; property staff/admin only see venue-associated threads in their property. The existing support widget is now mounted.
- Original UI quote fields are still accepted by the API, as catering/complex booking price calculation currently lives partly in the frontend. The source uses simulated payment records, not a real gateway. Before production, implement trusted server-side price calculation for all quote items, explicit payment confirmation/webhook verification, stricter booking state transitions, rate limiting, secret management, provisioning for new partner admin accounts, and operational security/observability. The advisory lock intentionally serializes API transactions; it is not a production scaling strategy. The original calendar's auspicious-day marker is a demo day-of-month heuristic, not a verified religious calendar. External image URLs remain as supplied.

## Validation performed in the conversion environment

- PASS: original ZIP extracted, original SQLite integrity_check returned `ok`, foreign_key_check returned no violations.
- PASS: all 13 table definitions exported; original data inspected for VARCHAR length compatibility; all source rows exported; original four demo BCrypt password hashes verified against the documented demo password using system crypt.
- PASS: static HTTP method/path comparison found 43 of 43 original business routes; health and admin users alias also present. Seven original React page files preserved.
- PASS: `node --check` on frontend API service JS files and regression test script.
- NOT RUN: .NET restore/build, MySQL Workbench import, live API regression tests, frontend JSX bundling and browser end-to-end tests. .NET SDK/MySQL are not installed in the conversion environment. `npm ci --offline` failed because the dependency cache lacked yallist; online dependency restoration was not verified. The original package-lock versions are retained.

This is a source migration ready for local setup and developer verification, not a certified working production release. Follow the root README and run the tests on a disposable MySQL database. Fix any compilation/runtime issues identified in your local stack before delivery to a client.
