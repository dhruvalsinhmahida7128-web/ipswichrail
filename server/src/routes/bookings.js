const express = require('express');
const { isConstraintError } = require('../db');
const crypto = require('crypto');
const { requireAuth } = require('../middleware/auth');
const { HttpError, requireFields, parseSeats } = require('../validate');

const router = express.Router();
router.use(requireAuth);

const newReference = () => 'IR-' + crypto.randomBytes(3).toString('hex').toUpperCase();

const BOOKING_SELECT = `
  SELECT b.id, b.reference, b.passenger_name, b.total_pence, b.status, b.created_at, b.user_id,
         s.id AS schedule_id, s.origin, o.name AS origin_name, s.destination, d.name AS destination_name,
         s.departure, s.arrival, s.platform, s.price_pence,
         t.train_number, t.name AS train_name, t.capacity
  FROM bookings b
  JOIN schedules s ON s.id = b.schedule_id
  JOIN trains t    ON t.id = s.train_id
  JOIN stations o  ON o.code = s.origin
  JOIN stations d  ON d.code = s.destination`;

function withSeats(db, booking) {
  if (!booking) return booking;
  const seats = db
    .prepare('SELECT seat_no FROM booking_seats WHERE booking_id = ? ORDER BY seat_no')
    .all(booking.id)
    .map((r) => r.seat_no);
  return { ...booking, seats };
}

function loadOwnBooking(req) {
  const db = req.app.locals.db;
  const b = db.prepare(`${BOOKING_SELECT} WHERE b.reference = ?`).get(req.params.ref);
  if (!b) throw new HttpError(404, 'Booking not found.');
  if (b.user_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(404, 'Booking not found.');
  return b;
}

function reserveSeats(db, bookingId, scheduleId, seats) {
  const ins = db.prepare('INSERT INTO booking_seats (booking_id, schedule_id, seat_no) VALUES (?, ?, ?)');
  try {
    seats.forEach((n) => ins.run(bookingId, scheduleId, n));
  } catch (e) {
    if (isConstraintError(e)) {
      throw new HttpError(409, 'One or more of those seats has just been taken. Please choose again.');
    }
    throw e;
  }
}

// POST /api/bookings — book seats on a service
router.post('/', (req, res) => {
  const db = req.app.locals.db;
  requireFields(req.body, ['scheduleId', 'passengerName']);
  const sched = db
    .prepare('SELECT s.*, t.capacity FROM schedules s JOIN trains t ON t.id = s.train_id WHERE s.id = ?')
    .get(req.body.scheduleId);
  if (!sched) throw new HttpError(404, 'Service not found.');
  if (sched.status === 'cancelled') throw new HttpError(409, 'This service has been cancelled.');
  const seats = parseSeats(req.body.seats, sched.capacity);

  const create = db.transaction(() => {
    const info = db
      .prepare(`INSERT INTO bookings (reference, user_id, schedule_id, passenger_name, total_pence)
                VALUES (?, ?, ?, ?, ?)`)
      .run(newReference(), req.user.id, sched.id, req.body.passengerName.trim(), sched.price_pence * seats.length);
    reserveSeats(db, info.lastInsertRowid, sched.id, seats);
    return info.lastInsertRowid;
  });
  const id = create();
  res.status(201).json(withSeats(db, db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id)));
});

// GET /api/bookings — the logged-in user's bookings
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const rows = db.prepare(`${BOOKING_SELECT} WHERE b.user_id = ? ORDER BY s.departure DESC`).all(req.user.id);
  res.json(rows.map((b) => withSeats(db, b)));
});

// GET /api/bookings/:ref
router.get('/:ref', (req, res) => {
  res.json(withSeats(req.app.locals.db, loadOwnBooking(req)));
});

// PATCH /api/bookings/:ref — amend passenger name and/or seats
router.patch('/:ref', (req, res) => {
  const db = req.app.locals.db;
  const b = loadOwnBooking(req);
  if (b.status !== 'confirmed') throw new HttpError(409, 'Cancelled bookings cannot be changed.');

  db.transaction(() => {
    if (req.body.passengerName) {
      db.prepare('UPDATE bookings SET passenger_name = ? WHERE id = ?').run(req.body.passengerName.trim(), b.id);
    }
    if (req.body.seats) {
      const seats = parseSeats(req.body.seats, b.capacity);
      db.prepare('DELETE FROM booking_seats WHERE booking_id = ?').run(b.id);
      reserveSeats(db, b.id, b.schedule_id, seats);
      db.prepare('UPDATE bookings SET total_pence = ? WHERE id = ?').run(b.price_pence * seats.length, b.id);
    }
  })();
  res.json(withSeats(db, db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(b.id)));
});

// DELETE /api/bookings/:ref — cancel (keeps the record, releases the seats)
router.delete('/:ref', (req, res) => {
  const db = req.app.locals.db;
  const b = loadOwnBooking(req);
  db.transaction(() => {
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(b.id);
    db.prepare('DELETE FROM booking_seats WHERE booking_id = ?').run(b.id);
  })();
  res.json(withSeats(db, db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(b.id)));
});

module.exports = { router, BOOKING_SELECT, withSeats };
