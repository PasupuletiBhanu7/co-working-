> Original API contract retained for reference. The .NET port requires a password, uses MySQL, corrects route mismatches and restricts support access. See `../MIGRATION_NOTES.md` for changes.

# Space & Venue Booking Management System — Backend API Contract

This document defines the REST API contract expected by the React.js frontend (`src/services/`). All UI pages and components already route data through `src/services/`, so swapping mock JSON for live APIs only requires updating the 5 service files.

---

## 1. Enums & Constants

### User Roles
- `Customer`
- `Property Admin`
- `Property Staff`
- `Platform Admin`

### Space Categories & Sub-Types
- **Co-Working**: `Hot Desk`, `Dedicated Desk`, `Private Cabin`, `Meeting/Conference Room`, `Virtual Office`
- **Banquet Hall** (stored category value: `Function Hall`): `Wedding Hall`, `Reception Hall`, `Birthday/Party Venue`, `Corporate Event/Conference Hall`

### Booking Statuses
- `Pending` (awaiting manual property approval)
- `Awaiting payment` (instant confirmation or approved, awaiting checkout)
- `Confirmed`
- `Rejected`
- `Cancelled`
- `Completed`
- `Refund pending`
- `Refunded`

### Payment Statuses
- `Unpaid`, `Awaiting payment`, `Paid`, `Refund pending`, `Refunded`

---

## 2. Core Data Models

### Space / Venue (`Space`)
```json
{
  "id": "spc_cw_01",
  "propertyId": "prop_01",
  "propertyName": "UrbanHub Bengaluru",
  "category": "Co-Working | Function Hall (display label: Banquet Hall)",
  "subType": "Hot Desk | Wedding Hall | ...",
  "name": "Flexi Zone — Open Hot Desk",
  "city": "Bengaluru",
  "address": "100 Feet Rd, Indiranagar, Bengaluru 560038",
  "description": "string",
  "capacity": 40,
  "operatingHours": "24/7 Access",
  "images": ["https://..."],
  "pricing": {
    "hourly": 150,
    "daily": 650,
    "weekly": 3200,
    "monthly": 8500,
    "packages": [{ "name": "Full-Day Royal Wedding", "price": 185000 }],
    "currency": "INR"
  },
  "amenities": ["Wi-Fi", "Parking", "AV", "Catering"],
  "includedItems": ["1 Gbps Fiber Wi-Fi"],
  "optionalAddOns": [{ "name": "Dedicated Locker", "price": 500, "unit": "month" }],
  "rules": ["Clean desk policy"],
  "coworkingDetails": { "deskCount": 40, "availableDesks": 18, "accessHours": "24/7" },
  "functionHallDetails": { "areaSqFt": 12000, "seatingCapacity": 600, "floatingCapacity": 850, "cateringPolicy": "In-house & Empaneled" },
  "status": "Active"
}
```

### Booking (`Booking`)
```json
{
  "id": "bkg_1001",
  "customerId": "usr_cust_01",
  "customerName": "Aarav Sharma",
  "spaceId": "spc_cw_01",
  "spaceName": "Flexi Zone — Open Hot Desk",
  "propertyId": "prop_01",
  "category": "Co-Working | Function Hall (display label: Banquet Hall)",
  "subType": "Hot Desk",
  "status": "Confirmed",
  "startDate": "2026-12-10",
  "endDate": "2026-12-10",
  "timeSlot": "09:00 - 18:00",
  "totalAmount": 1300,
  "currency": "INR",
  "coworkingFields": { "deskCount": 2, "occupancy": 2, "planType": "Daily", "companyName": "PixelCraft Studios" },
  "functionHallFields": { "eventType": "Wedding", "guestCount": 250, "layout": "Banquet Round Tables", "package": "Full-Day Royal Wedding", "addOns": ["DJ & Sound Setup"] },
  "rejectionReason": "optional string",
  "createdAt": "2026-12-08T10:15:00Z"
}
```

---

## 3. REST Endpoints by Service

### `src/services/authService.js`
| Method | Suggested Endpoint | Query / Body | Response |
| :--- | :--- | :--- | :--- |
| `getAllUsers()` | `GET /api/users` | — | `User[]` |
| `getUserByRole(role)` | `GET /api/users?role={role}` | `role` | `User` |
| `login(email)` | `POST /api/auth/login` | `{ email, password? }` | `{ user, token }` |

### `src/services/spaceService.js`
| Method | Suggested Endpoint | Query / Body | Response |
| :--- | :--- | :--- | :--- |
| `getSpaces(filters)` | `GET /api/spaces` | `?category=&subType=&city=&propertyId=&minCapacity=` | `Space[]` |
| `getSpaceById(id)` | `GET /api/spaces/:id` | — | `Space` |
| `createSpace(newSpace)` | `POST /api/spaces` | `Space` payload | `Space` (201) |
| `updateSpace(id, updates)` | `PUT /api/spaces/:id` | Full or partial `Space` payload (name, capacity, pricing, packages, add-ons, rules) | `Space` (200) |

### `src/services/bookingService.js`
| Method | Suggested Endpoint | Query / Body | Response |
| :--- | :--- | :--- | :--- |
| `getBookings(filters)` | `GET /api/bookings` | `?status=&category=&customerId=&propertyId=` | `Booking[]` |
| `getBookingById(id)` | `GET /api/bookings/:id` | — | `Booking` |
| `createBooking(payload)` | `POST /api/bookings` | `Booking` payload | `Booking` (201) |
| `updateBookingStatus(id, status, extra)` | `PATCH /api/bookings/:id/status` | `{ status, rejectionReason? }` | `Booking` |

> **Availability & Slot Hold**: Backend should enforce duplicate-booking prevention on `(spaceId, startDate, timeSlot)` for active statuses (`Pending`, `Awaiting payment`, `Confirmed`), respect blocked dates, and optionally support a 5-minute temporary slot hold (`POST /api/bookings/hold`).

### `src/services/paymentService.js`
| Method | Suggested Endpoint | Query / Body | Response |
| :--- | :--- | :--- | :--- |
| `getPayments(filters)` | `GET /api/payments` | `?bookingId=&status=` | `Payment[]` |
| `processPayment(bookingId, amount, method)` | `POST /api/payments` | `{ bookingId, amount, method }` | `Payment` |
| `requestRefund(bookingId)` | `POST /api/payments/refund-request` | `{ bookingId }` | `Payment` |
| `completeRefund(bookingId)` | `POST /api/payments/refund-complete` | `{ bookingId }` | `Payment` |

### `src/services/adminService.js`
| Method | Suggested Endpoint | Query / Body | Response |
| :--- | :--- | :--- | :--- |
| `getPlatformStats()` | `GET /api/admin/stats` | — | `{ totalSpaces, coworkingSpaces, functionHalls, totalBookings, pendingApprovals, totalRevenue }` |
| `getPropertyStats(propertyId)` | `GET /api/admin/properties/:propertyId/stats` | — | `{ propertyId, spacesCount, bookingsCount, pendingCount, confirmedCount }` |

---

## 4. Frontend Integration Checklist
When the backend APIs are ready, replace the mock JSON imports in these 5 files with `fetch` / `axios` calls to `VITE_API_BASE_URL`:
- [ ] `src/services/authService.js`
- [ ] `src/services/spaceService.js`
- [ ] `src/services/bookingService.js`
- [ ] `src/services/paymentService.js`
- [ ] `src/services/adminService.js`
