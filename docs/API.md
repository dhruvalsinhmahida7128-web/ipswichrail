# IpswichRail REST API reference

Base URL: `/api`. Requests and responses use JSON. Protected routes need the header `Authorization: Bearer <token>`, where the token comes from register or login and lasts 8 hours.

Errors always use this shape: `{ "error": "Human-readable message" }`.

| Status | Meaning |
|---|---|
| 200 / 201 / 204 | OK / Created / No content |
| 400 | Validation failed |
| 401 | Not logged in or token expired |
| 403 | Logged in but not an admin |
| 404 | Not found (also returned for other users' bookings) |
| 409 | Conflict: email already used, seat already taken, service cancelled |

## Authentication and account

| Method | Path | Auth | Body | Returns |
|---|---|---|---|---|
| POST | `/auth/register` | – | `{ name, email, password }` (password ≥ 8 chars) | `201 { token, user }` |
| POST | `/auth/login` | – | `{ email, password }` | `{ token, user }` |
| POST | `/auth/logout` | – | – | `{ message }` (the client discards its token) |
| GET | `/auth/me` | User | – | `{ user }` |
| PUT | `/auth/me` | User | `{ name }` | `{ user }` |
| DELETE | `/auth/me` | User | – | `204` (deletes the account and its bookings) |

## Stations, trains and search (public)

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/stations` | – | `[{ code, name }]` |
| GET | `/trains` | – | Fleet list `[{ id, train_number, name, capacity }]` |
| GET | `/trains/search` | `from`, `to`, `date=YYYY-MM-DD` | Services on that route and date, in time order |
| GET | `/departures` | `station`, `date` | All departures from a station on a date |
| GET | `/schedules/:id` | – | One service plus `taken_seats: [3, 4, ...]` |

A service object looks like this:

```json
{
  "id": 42, "origin": "IPS", "origin_name": "Ipswich",
  "destination": "LST", "destination_name": "London Liverpool Street",
  "departure": "2026-12-16T08:00", "arrival": "2026-12-16T09:10",
  "platform": "2", "price_pence": 3950, "status": "scheduled",
  "train_id": 1, "train_number": "IR101", "train_name": "Orwell Express",
  "capacity": 48, "seats_available": 46
}
```

## Bookings (logged-in user)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/bookings` | `{ scheduleId, seats: [3, 4], passengerName }` (1–6 seats) | `201` booking |
| GET | `/bookings` | – | The current user's bookings |
| GET | `/bookings/:ref` | – | One booking (owner or admin only) |
| PATCH | `/bookings/:ref` | `{ seats?, passengerName? }` | Updated booking (total is recalculated) |
| DELETE | `/bookings/:ref` | – | Booking with `status: "cancelled"`; its seats are released |

A booking object looks like this:

```json
{
  "reference": "IR-3F9A1C", "status": "confirmed", "passenger_name": "Demo Passenger",
  "seats": [3, 4], "total_pence": 7900, "schedule_id": 42,
  "origin_name": "Ipswich", "destination_name": "London Liverpool Street",
  "departure": "2026-12-16T08:00", "arrival": "2026-12-16T09:10", "train_number": "IR101"
}
```

## Admin (role `admin`)

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/stats` | Counts of users, trains, services, bookings, cancellations, seats sold and revenue |
| GET / POST | `/admin/trains` | POST body `{ train_number, name, capacity }` (capacity 1–200) |
| PUT / DELETE | `/admin/trains/:id` | Deleting a train also deletes its services |
| GET | `/admin/schedules?date=&from=` | Up to 300 services |
| POST | `/admin/schedules` | `{ train_id, origin, destination, departure, arrival, platform?, price_pence, status? }` |
| PUT / DELETE | `/admin/schedules/:id` | `status` is `scheduled`, `delayed` or `cancelled` |
| GET | `/admin/bookings` | All bookings with the account email |
| GET | `/admin/users` | All users with their booking counts |

## Health

`GET /api/health` returns `{ "status": "ok" }`. Render uses it as the health check.
