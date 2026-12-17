import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { money, time, longDate, duration } from '../format';
import SeatMap, { MAX_SEATS } from '../components/SeatMap';

export default function Service() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [svc, setSvc] = useState(null);
  const [selected, setSelected] = useState([]);
  const [passenger, setPassenger] = useState(user?.name || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/schedules/${id}`).then(setSvc).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const book = async (e) => {
    e.preventDefault();
    if (!selected.length) { setError('Please choose at least one seat.'); return; }
    setBusy(true);
    setError('');
    try {
      const b = await api('/bookings', { method: 'POST', body: { scheduleId: svc.id, seats: selected, passengerName: passenger } });
      navigate(`/confirmation/${b.reference}`);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) { setSelected([]); load(); }
    } finally {
      setBusy(false);
    }
  };

  if (!svc) return <div className="container page">{error ? <p className="form-error">{error}</p> : <p className="muted">Loading service…</p>}</div>;

  return (
    <div className="container page">
      <Link to={`/results?from=${svc.origin}&to=${svc.destination}&date=${svc.departure.slice(0, 10)}`} className="back">← Back to results</Link>
      <h1>{svc.origin_name} → {svc.destination_name}</h1>
      <p className="muted">
        {longDate(svc.departure)} · {time(svc.departure)}–{time(svc.arrival)} ({duration(svc.departure, svc.arrival)}) ·
        {' '}{svc.train_number} {svc.train_name} · Platform {svc.platform || 'TBC'}
      </p>

      <div className="booking-layout">
        <section className="panel">
          <h2>Choose your seats</h2>
          <p className="muted">Select up to {MAX_SEATS} seats. {svc.seats_available} available.</p>
          <SeatMap capacity={svc.capacity} taken={svc.taken_seats} selected={selected} onChange={setSelected} />
        </section>

        <form className="panel summary" onSubmit={book}>
          <h2>Booking summary</h2>
          <div className="field">
            <label htmlFor="passenger">Lead passenger name</label>
            <input id="passenger" value={passenger} onChange={(e) => setPassenger(e.target.value)} required />
          </div>
          <dl className="sum-list">
            <dt>Seats</dt><dd>{selected.length ? selected.join(', ') : 'None selected'}</dd>
            <dt>Fare per seat</dt><dd>{money(svc.price_pence)}</dd>
            <dt className="total">Total</dt><dd className="total">{money(svc.price_pence * selected.length)}</dd>
          </dl>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-accent btn-lg btn-block" disabled={busy || !selected.length}>
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
          <p className="muted small">Prototype: no payment is taken.</p>
        </form>
      </div>
    </div>
  );
}
