# IpswichRail: Train Booking Prototype

A working prototype of a train booking application for **IpswichRail**, a fictitious regional rail operator. Built by **Team XYZ** for the University of Suffolk MSc Computer Science module *Managing Project and Teams* (2026–27).

| | |
|---|---|
| **Live demo** | `https://<your-service>.onrender.com` *(add after deployment)* |
| **Team** | Dhruval (S331855), Project Manager / Scrum Master · Aayan (S340700), Technical Lead / Back-end · Gurwinder (S341364), Front-end / UI-UX |
| **Method** | Scrum (3 × 1-week sprints) with a Kanban board |
| **Stack** | React 19 (Vite) · Node.js 22 / Express 4 · SQLite · JWT auth |

## Features

**Passengers**
- Create an account, log in and log out; update or delete their own account
- Search trains by origin, destination and date, with live seat availability
- Departure board for any station
- Choose seats on an interactive seat map (up to 6 per booking)
- Booking confirmation with a unique reference (e.g. `IR-3F9A1C`)
- My bookings: view, change seats or passenger name, and cancel (seats are released)

**Admin panel** (`/admin`)
- Dashboard: bookings, seats sold, revenue, customers, fleet size
- Timetable CRUD: add, edit (including *delayed* / *cancelled* status) and delete services
- Fleet CRUD: add, edit and delete trains
- View all bookings (searchable) and all users

**Quality**
- 26 API integration tests and 6 UI component tests (Vitest, Supertest, Testing Library)
- GitHub Actions CI on every push and pull request
- Seat double-booking prevented by a database `UNIQUE` constraint plus transactions
- Passwords hashed with bcrypt; role-based access; rate-limited login; Helmet security headers
- Keyboard-accessible, labelled forms and a responsive layout down to 360 px

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Passenger | `demo@ipswichrail.co.uk` | `Demo123!` |
| Admin | `admin@ipswichrail.co.uk` | `Admin123!` |

## Run locally

Requires Node.js 22.13 or later (uses the built-in `node:sqlite` module, so nothing needs compiling).

```bash
npm run install:all      # install server and client dependencies
npm run dev:server       # API on http://localhost:4000
npm run dev:client       # React app on http://localhost:5173 (proxies /api)
```

Production-style run (one process serves the app and the API):

```bash
npm run build
npm start                # http://localhost:4000
```

Run all tests: `npm test`

The SQLite database is created at `server/data/ipswichrail.db` and seeded automatically with 8 stations, 6 trains, a rolling 14-day timetable (about 600 services) and the demo accounts. Delete the `server/data` folder to reset.

## Deploy (Render, free tier)

1. Push this repository to GitHub.
2. On [render.com](https://render.com) choose **New → Blueprint** and select the repo. `render.yaml` configures everything, including a generated `JWT_SECRET`.
3. When the build finishes, copy the `.onrender.com` URL into the table at the top of this README.

The free tier sleeps after 15 minutes idle, so open the site a minute before the presentation. Its disk is temporary, so bookings reset on each redeploy; the seed data always comes back.

## Project structure

```
ipswichrail/
├── client/                 React front end (Vite)
│   └── src/
│       ├── pages/          Home, Results, Service (seat map), Confirmation,
│       │                   MyBookings, Login/Register, Account, Departures, Admin
│       ├── components/     SearchForm, SeatMap
│       ├── test/           UI tests
│       ├── api.js          fetch wrapper (JWT)
│       └── AuthContext.jsx session state
├── server/                 Express REST API
│   ├── src/
│   │   ├── routes/         auth, trains, bookings, admin
│   │   ├── middleware/     JWT auth and admin guard
│   │   ├── db.js           schema
│   │   └── seed.js         reference data and rolling timetable
│   └── tests/              API integration tests
├── docs/                   API reference, commit plan
├── .github/                CI workflow, PR and issue templates
└── render.yaml             deployment blueprint
```

## Documentation

- [API reference](docs/API.md)
- [Contributing and Git workflow](CONTRIBUTING.md)

## Licence

Academic prototype. Not for commercial use. IpswichRail is a fictitious company.
