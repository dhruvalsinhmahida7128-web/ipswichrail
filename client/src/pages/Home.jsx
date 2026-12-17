import { Link } from 'react-router-dom';
import SearchForm from '../components/SearchForm';
import { todayIso } from '../format';

const POPULAR = [
  ['IPS', 'LST', 'Ipswich → London Liverpool Street', 'from £39.50 · 1h 10m'],
  ['IPS', 'NRW', 'Ipswich → Norwich', 'from £18.20 · 40m'],
  ['IPS', 'CBG', 'Ipswich → Cambridge', 'from £22.60 · 1h 20m'],
  ['IPS', 'FLX', 'Ipswich → Felixstowe', 'from £5.40 · 26m'],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Your journey across Suffolk, <span>booked in minutes.</span></h1>
          <p className="lead">Search live timetables, pick your seat and manage every booking in one place.</p>
          <SearchForm />
        </div>
      </section>

      <section className="container page">
        <h2>Popular routes</h2>
        <div className="route-grid">
          {POPULAR.map(([f, t, label, meta]) => (
            <Link key={label} className="route-card" to={`/results?from=${f}&to=${t}&date=${todayIso(1)}`}>
              <strong>{label}</strong>
              <span className="muted">{meta}</span>
            </Link>
          ))}
        </div>

        <div className="features">
          <div><h3>Choose your seat</h3><p>See exactly which seats are free and reserve up to six at once.</p></div>
          <div><h3>Change of plans?</h3><p>Change seats, update the passenger name or cancel from My bookings.</p></div>
          <div><h3>Live departures</h3><p>Check today’s departure board for any IpswichRail station.</p></div>
        </div>
      </section>
    </>
  );
}
