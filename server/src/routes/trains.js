const express = require('express');
const { HttpError, DATE_RE } = require('../validate');

const router = express.Router();

// Shared SELECT that returns a schedule with its train and live seat availability.
const SCHEDULE_SELECT = `
  SELECT s.id, s.origin, o.name AS origin_name, s.destination, d.name AS destination_name,
         s.departure, s.arrival, s.platform, s.price_pence, s.status,
         t.id AS train_id, t.train_number, t.name AS train_name, t.capacity,
         t.capacity - (SELECT COUNT(*) FROM booking_seats bs WHERE bs.schedule_id = s.id) AS seats_available
  FROM schedules s
  JOIN trains t   ON t.id = s.train_id
  JOIN stations o ON o.code = s.origin
  JOIN stations d ON d.code = s.destination`;

// GET /api/stations
router.get('/stations', (req, res) => {
  res.json(req.app.locals.db.prepare('SELECT code, name FROM stations ORDER BY name').all());
});

// GET /api/trains — all trains in the fleet (public display of available trains)
router.get('/trains', (req, res) => {
  res.json(req.app.locals.db.prepare('SELECT * FROM trains ORDER BY train_number').all());
});

// GET /api/trains/search?from=IPS&to=LST&date=2026-12-16
router.get('/trains/search', (req, res) => {
  const { from, to, date } = req.query;
  if (!from || !to || !date) throw new HttpError(400, 'Choose a departure station, destination and date.');
  if (from === to) throw new HttpError(400, 'Departure and destination must be different.');
  if (!DATE_RE.test(date)) throw new HttpError(400, 'Date must be in YYYY-MM-DD format.');
  const rows = req.app.locals.db
    .prepare(`${SCHEDULE_SELECT} WHERE s.origin = ? AND s.destination = ? AND substr(s.departure,1,10) = ?
              ORDER BY s.departure`)
    .all(from, to, date);
  res.json(rows);
});

// GET /api/departures?station=IPS&date=... — departure board for a station
router.get('/departures', (req, res) => {
  const { station, date } = req.query;
  if (!station || !date || !DATE_RE.test(date)) throw new HttpError(400, 'Station and date are required.');
  const rows = req.app.locals.db
    .prepare(`${SCHEDULE_SELECT} WHERE s.origin = ? AND substr(s.departure,1,10) = ? ORDER BY s.departure`)
    .all(station, date);
  res.json(rows);
});

// GET /api/schedules/:id — one service plus the list of taken seats (for the seat map)
router.get('/schedules/:id', (req, res) => {
  const db = req.app.locals.db;
  const row = db.prepare(`${SCHEDULE_SELECT} WHERE s.id = ?`).get(req.params.id);
  if (!row) throw new HttpError(404, 'Service not found.');
  const taken = db
    .prepare('SELECT seat_no FROM booking_seats WHERE schedule_id = ? ORDER BY seat_no')
    .all(row.id)
    .map((r) => r.seat_no);
  res.json({ ...row, taken_seats: taken });
});

module.exports = { router, SCHEDULE_SELECT };
