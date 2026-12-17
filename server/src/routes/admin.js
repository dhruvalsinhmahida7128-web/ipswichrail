const express = require('express');
const { isConstraintError } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { HttpError, DATE_RE, DATETIME_RE, requireFields } = require('../validate');
const { SCHEDULE_SELECT } = require('./trains');
const { BOOKING_SELECT, withSeats } = require('./bookings');

const router = express.Router();
router.use(requireAuth, requireAdmin);

// GET /api/admin/stats — dashboard figures
router.get('/stats', (req, res) => {
  const db = req.app.locals.db;
  const one = (sql) => db.prepare(sql).get().n;
  res.json({
    users: one("SELECT COUNT(*) n FROM users WHERE role = 'customer'"),
    trains: one('SELECT COUNT(*) n FROM trains'),
    schedules: one('SELECT COUNT(*) n FROM schedules'),
    bookings: one("SELECT COUNT(*) n FROM bookings WHERE status = 'confirmed'"),
    cancelled: one("SELECT COUNT(*) n FROM bookings WHERE status = 'cancelled'"),
    revenue_pence: one("SELECT COALESCE(SUM(total_pence),0) n FROM bookings WHERE status = 'confirmed'"),
    seats_sold: one('SELECT COUNT(*) n FROM booking_seats'),
  });
});

// ---- Trains (fleet) CRUD ----
router.get('/trains', (req, res) => {
  res.json(req.app.locals.db.prepare('SELECT * FROM trains ORDER BY train_number').all());
});

function checkTrain(body) {
  requireFields(body, ['train_number', 'name', 'capacity']);
  const cap = Number(body.capacity);
  if (!Number.isInteger(cap) || cap < 1 || cap > 200) throw new HttpError(400, 'Capacity must be 1–200.');
  return [String(body.train_number).trim().toUpperCase(), String(body.name).trim(), cap];
}

router.post('/trains', (req, res) => {
  const db = req.app.locals.db;
  const vals = checkTrain(req.body);
  try {
    const info = db.prepare('INSERT INTO trains (train_number, name, capacity) VALUES (?, ?, ?)').run(...vals);
    res.status(201).json(db.prepare('SELECT * FROM trains WHERE id = ?').get(info.lastInsertRowid));
  } catch (e) {
    if (isConstraintError(e)) throw new HttpError(409, 'Train number already exists.');
    throw e;
  }
});

router.put('/trains/:id', (req, res) => {
  const db = req.app.locals.db;
  const vals = checkTrain(req.body);
  const info = db.prepare('UPDATE trains SET train_number = ?, name = ?, capacity = ? WHERE id = ?').run(...vals, req.params.id);
  if (!info.changes) throw new HttpError(404, 'Train not found.');
  res.json(db.prepare('SELECT * FROM trains WHERE id = ?').get(req.params.id));
});

router.delete('/trains/:id', (req, res) => {
  const info = req.app.locals.db.prepare('DELETE FROM trains WHERE id = ?').run(req.params.id);
  if (!info.changes) throw new HttpError(404, 'Train not found.');
  res.status(204).end();
});

// ---- Schedules (timetable) CRUD ----
router.get('/schedules', (req, res) => {
  const { date, from } = req.query;
  const where = [];
  const args = [];
  if (date && DATE_RE.test(date)) { where.push('substr(s.departure,1,10) = ?'); args.push(date); }
  if (from) { where.push('s.origin = ?'); args.push(from); }
  const sql = `${SCHEDULE_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY s.departure LIMIT 300`;
  res.json(req.app.locals.db.prepare(sql).all(...args));
});

function checkSchedule(db, body) {
  requireFields(body, ['train_id', 'origin', 'destination', 'departure', 'arrival', 'price_pence']);
  if (body.origin === body.destination) throw new HttpError(400, 'Origin and destination must differ.');
  if (!DATETIME_RE.test(body.departure) || !DATETIME_RE.test(body.arrival)) {
    throw new HttpError(400, 'Times must be YYYY-MM-DDTHH:MM.');
  }
  if (body.arrival <= body.departure) throw new HttpError(400, 'Arrival must be after departure.');
  if (!db.prepare('SELECT 1 FROM trains WHERE id = ?').get(body.train_id)) throw new HttpError(400, 'Unknown train.');
  const status = body.status || 'scheduled';
  if (!['scheduled', 'delayed', 'cancelled'].includes(status)) throw new HttpError(400, 'Invalid status.');
  return [body.train_id, body.origin, body.destination, body.departure, body.arrival,
    body.platform || null, Math.round(Number(body.price_pence)), status];
}

router.post('/schedules', (req, res) => {
  const db = req.app.locals.db;
  const vals = checkSchedule(db, req.body);
  const info = db.prepare(`INSERT INTO schedules
    (train_id, origin, destination, departure, arrival, platform, price_pence, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(...vals);
  res.status(201).json(db.prepare(`${SCHEDULE_SELECT} WHERE s.id = ?`).get(info.lastInsertRowid));
});

router.put('/schedules/:id', (req, res) => {
  const db = req.app.locals.db;
  const vals = checkSchedule(db, req.body);
  const info = db.prepare(`UPDATE schedules SET train_id = ?, origin = ?, destination = ?, departure = ?,
    arrival = ?, platform = ?, price_pence = ?, status = ? WHERE id = ?`).run(...vals, req.params.id);
  if (!info.changes) throw new HttpError(404, 'Service not found.');
  res.json(db.prepare(`${SCHEDULE_SELECT} WHERE s.id = ?`).get(req.params.id));
});

router.delete('/schedules/:id', (req, res) => {
  const info = req.app.locals.db.prepare('DELETE FROM schedules WHERE id = ?').run(req.params.id);
  if (!info.changes) throw new HttpError(404, 'Service not found.');
  res.status(204).end();
});

// ---- Bookings and users (read-only oversight) ----
router.get('/bookings', (req, res) => {
  const db = req.app.locals.db;
  const rows = db.prepare(`SELECT x.*, u.email AS user_email FROM (${BOOKING_SELECT}) x
                           JOIN users u ON u.id = x.user_id ORDER BY x.created_at DESC LIMIT 300`).all();
  res.json(rows.map((b) => withSeats(db, b)));
});

router.get('/users', (req, res) => {
  res.json(req.app.locals.db.prepare(`SELECT u.id, u.name, u.email, u.role, u.created_at,
    (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS booking_count
    FROM users u ORDER BY u.created_at DESC`).all());
});

module.exports = router;
