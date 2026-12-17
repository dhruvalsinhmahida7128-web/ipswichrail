const express = require('express');
const bcrypt = require('bcryptjs');
const { signToken, requireAuth } = require('../middleware/auth');
const { HttpError, EMAIL_RE, requireFields } = require('../validate');

const router = express.Router();
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// POST /api/auth/register — create a customer account
router.post('/register', (req, res) => {
  const db = req.app.locals.db;
  requireFields(req.body, ['name', 'email', 'password']);
  const { name, email, password } = req.body;
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (String(password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new HttpError(409, 'An account with this email already exists.');
  }
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name.trim(), email.trim().toLowerCase(), bcrypt.hashSync(password, 10));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const db = req.app.locals.db;
  requireFields(req.body, ['email', 'password']);
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email.trim());
  if (!user || !bcrypt.compareSync(req.body.password, user.password_hash)) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/logout — tokens are stateless; the client discards its token.
router.post('/logout', (_req, res) => res.json({ message: 'Logged out.' }));

// GET /api/auth/me — current user profile
router.get('/me', requireAuth, (req, res) => {
  const user = req.app.locals.db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) throw new HttpError(404, 'Account not found.');
  res.json({ user: publicUser(user) });
});

// PUT /api/auth/me — update own name (the "U" in account CRUD)
router.put('/me', requireAuth, (req, res) => {
  requireFields(req.body, ['name']);
  const db = req.app.locals.db;
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(req.body.name.trim(), req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
});

// DELETE /api/auth/me — close own account (the "D" in account CRUD)
router.delete('/me', requireAuth, (req, res) => {
  req.app.locals.db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  res.status(204).end();
});

module.exports = router;
