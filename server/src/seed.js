// Seeds stations, trains, a rolling 14-day timetable and two demo accounts.
// Runs automatically on start-up when the database is empty, so every fresh
// deployment has realistic data to demonstrate.
const bcrypt = require('bcryptjs');

const STATIONS = [
  ['IPS', 'Ipswich'],
  ['LST', 'London Liverpool Street'],
  ['NRW', 'Norwich'],
  ['CBG', 'Cambridge'],
  ['COL', 'Colchester'],
  ['FLX', 'Felixstowe'],
  ['SMK', 'Stowmarket'],
  ['BSE', 'Bury St Edmunds'],
];

const TRAINS = [
  ['IR101', 'Orwell Express', 48],
  ['IR102', 'Gipping Flyer', 48],
  ['IR201', 'Broadland Sprinter', 40],
  ['IR301', 'Fenland Link', 40],
  ['IR401', 'Felixstowe Shuttle', 32],
  ['IR501', 'Suffolk Coast Rider', 32],
];

// [origin, destination, minutes, price £, train number, departure times]
const ROUTES = [
  ['IPS', 'LST', 70, 39.5, 'IR101', ['06:30', '08:00', '10:00', '13:00', '17:30']],
  ['LST', 'IPS', 70, 39.5, 'IR102', ['07:30', '09:30', '12:30', '16:30', '19:00']],
  ['IPS', 'NRW', 40, 18.2, 'IR201', ['07:15', '11:15', '15:15', '18:45']],
  ['NRW', 'IPS', 40, 18.2, 'IR201', ['08:30', '12:30', '16:30', '20:00']],
  ['IPS', 'CBG', 80, 22.6, 'IR301', ['07:00', '12:00', '17:00']],
  ['CBG', 'IPS', 80, 22.6, 'IR301', ['09:00', '14:00', '19:00']],
  ['IPS', 'COL', 18, 9.8, 'IR102', ['06:45', '09:00', '14:15']],
  ['IPS', 'FLX', 26, 5.4, 'IR401', ['07:05', '09:05', '12:05', '15:05', '18:05']],
  ['FLX', 'IPS', 26, 5.4, 'IR401', ['07:45', '10:00', '13:00', '16:00', '19:00']],
  ['IPS', 'BSE', 35, 11.3, 'IR501', ['08:20', '13:20', '17:50']],
  ['BSE', 'IPS', 35, 11.3, 'IR501', ['09:30', '14:30', '19:10']],
  ['IPS', 'SMK', 12, 6.1, 'IR201', ['10:40', '16:40']],
];

const pad = (n) => String(n).padStart(2, '0');
const localIso = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Adds timetabled services for any date in the window that has none yet.
// Called on start-up and periodically, so a long-running deployment always
// has the next fortnight of trains available to book.
function topUpTimetable(db, { days = 14, startDate = new Date() } = {}) {
  const trainId = db.prepare('SELECT id FROM trains WHERE train_number = ?');
  const hasDay = db.prepare('SELECT 1 FROM schedules WHERE substr(departure,1,10) = ? LIMIT 1');
  const sc = db.prepare(`INSERT INTO schedules
    (train_id, origin, destination, departure, arrival, platform, price_pence)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const base = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  let added = 0;
  db.transaction(() => {
    for (let day = 0; day < days; day++) {
      const d = new Date(base);
      d.setDate(base.getDate() + day);
      if (hasDay.get(localIso(d).slice(0, 10))) continue;
      for (const [from, to, mins, price, num, times] of ROUTES) {
        const t = trainId.get(num);
        if (!t) continue; // train removed by an admin
        times.forEach((hhmm, i) => {
          const [h, m] = hhmm.split(':').map(Number);
          const dep = new Date(d);
          dep.setHours(h, m, 0, 0);
          const arr = new Date(dep.getTime() + mins * 60000);
          sc.run(t.id, from, to, localIso(dep), localIso(arr), String(1 + (i % 4)), Math.round(price * 100));
          added++;
        });
      }
    }
  })();
  return added;
}

function seed(db, options = {}) {
  const fresh = db.prepare('SELECT COUNT(*) AS n FROM stations').get().n === 0;
  if (fresh) {
    db.transaction(() => {
      const st = db.prepare('INSERT INTO stations (code, name) VALUES (?, ?)');
      STATIONS.forEach((s) => st.run(...s));
      const tr = db.prepare('INSERT INTO trains (train_number, name, capacity) VALUES (?, ?, ?)');
      TRAINS.forEach((t) => tr.run(...t));
      const u = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
      u.run('IpswichRail Admin', 'admin@ipswichrail.co.uk', bcrypt.hashSync('Admin123!', 10), 'admin');
      u.run('Demo Passenger', 'demo@ipswichrail.co.uk', bcrypt.hashSync('Demo123!', 10), 'customer');
    })();
  }
  topUpTimetable(db, options);
  return fresh;
}

module.exports = { seed, topUpTimetable, localIso, STATIONS };
