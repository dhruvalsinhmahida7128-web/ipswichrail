// Database connection and schema for the IpswichRail prototype.
// SQLite keeps the prototype self-contained: no external database server is
// needed for local development, CI, or the free Render deployment.
// We use Node's built-in SQLite module (Node 22.13+), so there is no native
// package to compile on team laptops or on the server.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stations (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trains (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  train_number TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  capacity     INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 200)
);

CREATE TABLE IF NOT EXISTS schedules (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  train_id    INTEGER NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
  origin      TEXT NOT NULL REFERENCES stations(code),
  destination TEXT NOT NULL REFERENCES stations(code),
  departure   TEXT NOT NULL,   -- ISO local datetime, e.g. 2026-12-16T08:15
  arrival     TEXT NOT NULL,
  platform    TEXT,
  price_pence INTEGER NOT NULL CHECK (price_pence >= 0),
  status      TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','delayed','cancelled')),
  CHECK (origin <> destination)
);
CREATE INDEX IF NOT EXISTS idx_sched_route ON schedules(origin, destination, departure);

CREATE TABLE IF NOT EXISTS bookings (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reference      TEXT NOT NULL UNIQUE,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  schedule_id    INTEGER NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  passenger_name TEXT NOT NULL,
  total_pence    INTEGER NOT NULL,
  status         TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per reserved seat. The UNIQUE constraint makes double-booking
-- impossible at the database level, even under concurrent requests.
CREATE TABLE IF NOT EXISTS booking_seats (
  booking_id  INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  schedule_id INTEGER NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  seat_no     INTEGER NOT NULL,
  UNIQUE (schedule_id, seat_no)
);
`;

function openDb(file = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'ipswichrail.db')) {
  if (file !== ':memory:') {
    require('fs').mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);

  // db.transaction(fn) returns a function that runs fn atomically:
  // everything commits together, or everything is rolled back on error.
  db.transaction = (fn) => (...args) => {
    db.exec('BEGIN');
    try {
      const result = fn(...args);
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  return db;
}

// True when SQLite rejected a write because of a UNIQUE/CHECK/FK constraint.
const isConstraintError = (e) => /constraint failed/i.test(e?.message || '');

module.exports = { openDb, isConstraintError };
