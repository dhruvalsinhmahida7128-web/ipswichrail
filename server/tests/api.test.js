// Integration tests for the IpswichRail API. Each test file gets a fresh
// in-memory database seeded from a fixed date, so results are repeatable.
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');

const DAY = '2026-12-16';
let app;
let customerToken;
let adminToken;

const login = async (email, password) =>
  (await request(app).post('/api/auth/login').send({ email, password })).body.token;

beforeAll(async () => {
  app = createApp({ db: openDb(':memory:'), seedOptions: { startDate: new Date(2026, 11, 14), days: 7 } });
  customerToken = await login('demo@ipswichrail.co.uk', 'Demo123!');
  adminToken = await login('admin@ipswichrail.co.uk', 'Admin123!');
});

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe('Health and reference data', () => {
  it('reports healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('lists stations including Ipswich', async () => {
    const res = await request(app).get('/api/stations');
    expect(res.body.map((s) => s.code)).toContain('IPS');
  });

  it('lists the train fleet', async () => {
    const res = await request(app).get('/api/trains');
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('Accounts (TC-01 to TC-06)', () => {
  it('TC-01 registers a new customer', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Test User', email: 'test.user@example.com', password: 'Password1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('customer');
  });

  it('TC-02 rejects a duplicate email', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Dup', email: 'demo@ipswichrail.co.uk', password: 'Password1' });
    expect(res.status).toBe(409);
  });

  it('TC-03 rejects a short password', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'X', email: 'x@example.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('TC-04 rejects a wrong password at login', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'demo@ipswichrail.co.uk', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('TC-05 returns the profile for a valid token and updates the name', async () => {
    const me = await request(app).get('/api/auth/me').set(auth(customerToken));
    expect(me.body.user.email).toBe('demo@ipswichrail.co.uk');
    const upd = await request(app).put('/api/auth/me').set(auth(customerToken)).send({ name: 'Demo P' });
    expect(upd.body.user.name).toBe('Demo P');
  });

  it('TC-06 blocks protected routes without a token', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.status).toBe(401);
  });
});

describe('Search (TC-07 to TC-09)', () => {
  it('TC-07 finds Ipswich to London services on a date, in time order', async () => {
    const res = await request(app).get(`/api/trains/search?from=IPS&to=LST&date=${DAY}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(5);
    expect(res.body[0].departure < res.body[1].departure).toBe(true);
    expect(res.body[0].seats_available).toBe(res.body[0].capacity);
  });

  it('TC-08 rejects identical origin and destination', async () => {
    const res = await request(app).get(`/api/trains/search?from=IPS&to=IPS&date=${DAY}`);
    expect(res.status).toBe(400);
  });

  it('TC-09 returns an empty list for a route with no services', async () => {
    const res = await request(app).get(`/api/trains/search?from=FLX&to=CBG&date=${DAY}`);
    expect(res.body).toEqual([]);
  });
});

describe('Bookings (TC-10 to TC-16)', () => {
  let scheduleId;
  let ref;

  beforeAll(async () => {
    const res = await request(app).get(`/api/trains/search?from=IPS&to=NRW&date=${DAY}`);
    scheduleId = res.body[0].id;
  });

  it('TC-10 books two seats and charges the correct total', async () => {
    const res = await request(app).post('/api/bookings').set(auth(customerToken))
      .send({ scheduleId, seats: [3, 4], passengerName: 'Demo Passenger' });
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^IR-[0-9A-F]{6}$/);
    expect(res.body.seats).toEqual([3, 4]);
    expect(res.body.total_pence).toBe(res.body.price_pence * 2);
    ref = res.body.reference;
  });

  it('TC-11 prevents double-booking the same seat', async () => {
    const res = await request(app).post('/api/bookings').set(auth(adminToken))
      .send({ scheduleId, seats: [4], passengerName: 'Someone Else' });
    expect(res.status).toBe(409);
  });

  it('TC-12 reduces availability after booking', async () => {
    const res = await request(app).get(`/api/schedules/${scheduleId}`);
    expect(res.body.taken_seats).toEqual([3, 4]);
    expect(res.body.seats_available).toBe(res.body.capacity - 2);
  });

  it('TC-13 lists the booking under My Bookings', async () => {
    const res = await request(app).get('/api/bookings').set(auth(customerToken));
    expect(res.body.some((b) => b.reference === ref)).toBe(true);
  });

  it('TC-14 amends seats and recalculates the price', async () => {
    const res = await request(app).patch(`/api/bookings/${ref}`).set(auth(customerToken))
      .send({ seats: [10], passengerName: 'Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.seats).toEqual([10]);
    expect(res.body.passenger_name).toBe('Renamed');
    expect(res.body.total_pence).toBe(res.body.price_pence);
  });

  it('TC-15 hides other users’ bookings', async () => {
    const other = (await request(app).post('/api/auth/register')
      .send({ name: 'Other', email: 'other@example.com', password: 'Password1' })).body.token;
    const res = await request(app).get(`/api/bookings/${ref}`).set(auth(other));
    expect(res.status).toBe(404);
  });

  it('TC-16 cancels a booking and releases its seats', async () => {
    const res = await request(app).delete(`/api/bookings/${ref}`).set(auth(customerToken));
    expect(res.body.status).toBe('cancelled');
    expect(res.body.seats).toEqual([]);
    const sched = await request(app).get(`/api/schedules/${scheduleId}`);
    expect(sched.body.taken_seats).toEqual([]);
  });

  it('rejects more than six seats in one booking', async () => {
    const res = await request(app).post('/api/bookings').set(auth(customerToken))
      .send({ scheduleId, seats: [1, 2, 5, 6, 7, 8, 9], passengerName: 'Group' });
    expect(res.status).toBe(400);
  });
});

describe('Admin panel (TC-17 to TC-20)', () => {
  it('TC-17 forbids customers from admin routes', async () => {
    const res = await request(app).get('/api/admin/stats').set(auth(customerToken));
    expect(res.status).toBe(403);
  });

  it('TC-18 creates, updates and deletes a train', async () => {
    const created = await request(app).post('/api/admin/trains').set(auth(adminToken))
      .send({ train_number: 'ir999', name: 'Test Unit', capacity: 20 });
    expect(created.status).toBe(201);
    expect(created.body.train_number).toBe('IR999');
    const updated = await request(app).put(`/api/admin/trains/${created.body.id}`).set(auth(adminToken))
      .send({ train_number: 'IR999', name: 'Renamed Unit', capacity: 24 });
    expect(updated.body.capacity).toBe(24);
    const del = await request(app).delete(`/api/admin/trains/${created.body.id}`).set(auth(adminToken));
    expect(del.status).toBe(204);
  });

  it('TC-19 adds a timetabled service that then appears in search', async () => {
    const trains = (await request(app).get('/api/admin/trains').set(auth(adminToken))).body;
    const res = await request(app).post('/api/admin/schedules').set(auth(adminToken)).send({
      train_id: trains[0].id, origin: 'FLX', destination: 'CBG',
      departure: `${DAY}T11:00`, arrival: `${DAY}T12:45`, platform: '2', price_pence: 2500,
    });
    expect(res.status).toBe(201);
    const search = await request(app).get(`/api/trains/search?from=FLX&to=CBG&date=${DAY}`);
    expect(search.body.length).toBe(1);
  });

  it('TC-20 rejects a service whose arrival is before departure', async () => {
    const trains = (await request(app).get('/api/admin/trains').set(auth(adminToken))).body;
    const res = await request(app).post('/api/admin/schedules').set(auth(adminToken)).send({
      train_id: trains[0].id, origin: 'IPS', destination: 'LST',
      departure: `${DAY}T11:00`, arrival: `${DAY}T10:00`, price_pence: 100,
    });
    expect(res.status).toBe(400);
  });

  it('returns dashboard statistics', async () => {
    const res = await request(app).get('/api/admin/stats').set(auth(adminToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('revenue_pence');
  });
});

describe('Rolling timetable (TC-21)', () => {
  it('TC-21 adds services for new dates only and never duplicates existing ones', async () => {
    const { topUpTimetable } = require('../src/seed');
    const db = app.locals.db;
    const before = db.prepare('SELECT COUNT(*) n FROM schedules').get().n;
    expect(topUpTimetable(db, { startDate: new Date(2026, 11, 14), days: 7 })).toBe(0);
    const added = topUpTimetable(db, { startDate: new Date(2026, 11, 14), days: 8 });
    expect(added).toBeGreaterThan(0);
    expect(db.prepare('SELECT COUNT(*) n FROM schedules').get().n).toBe(before + added);
  });
});
