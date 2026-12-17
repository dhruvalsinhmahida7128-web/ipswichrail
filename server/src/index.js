const { createApp } = require('./app');
const { topUpTimetable } = require('./seed');

const port = Number(process.env.PORT) || 4000;
const app = createApp();
app.listen(port, () => {
  console.log(`IpswichRail API listening on http://localhost:${port}`);
});

// Keep the next 14 days of services available on long-running deployments.
setInterval(() => topUpTimetable(app.locals.db), 6 * 60 * 60 * 1000).unref();
