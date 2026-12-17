// Express application factory. Kept separate from index.js so tests can
// create an isolated app with an in-memory database.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const { openDb } = require('./db');
const { seed } = require('./seed');
const { HttpError } = require('./validate');

function createApp({ db = openDb(), seedOptions } = {}) {
  seed(db, seedOptions);

  const app = express();
  app.locals.db = db;
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.use(
    '/api/auth',
    rateLimit({ windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 1000 : 50 }),
    require('./routes/auth'),
  );
  app.use('/api', require('./routes/trains').router);
  app.use('/api/bookings', require('./routes/bookings').router);
  app.use('/api/admin', require('./routes/admin'));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'ipswichrail-api' }));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'API route not found.')));

  // In production the API also serves the built React app (single deployment).
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  // Central error handler: known errors return their message, anything else is logged.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}

module.exports = { createApp };
