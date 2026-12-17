import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { money, time, longDate, todayIso } from '../format';
import SeatMap from '../components/SeatMap';

function EditBooking({ booking, onClose, onSaved }) {
  const [svc, setSvc] = useState(null);
  const [seats, setSeats] = useState(booking.seats);
  const [name, setName] = useState(booking.passenger_name);
  const [error, setError] = useState('');

  useEffect(() => { api(`/schedules/${booking.schedule_id}`).then(setSvc); }, [booking.schedule_id]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(`/bookings/${booking.reference}`, { method: 'PATCH', body: { seats, passengerName: name } });
      onSaved();
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-title">
      <form className="modal" onSubmit={save}>
        <h2 id="edit-title">Change booking {booking.reference}</h2>
        <div className="field">
          <label htmlFor="pname">Passenger name</label>
          <input id="pname" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        {svc ? (
          <SeatMap capacity={svc.capacity} taken={svc.taken_seats} mine={booking.seats} selected={seats} onChange={setSeats} />
        ) : <p className="muted">Loading seat map…</p>}
        <p>New total: <strong>{money(booking.price_pence * seats.length)}</strong></p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn btn-primary" disabled={!seats.length}>Save changes</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </form>
    </div>
  );
}

export default function MyBookings() {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('upcoming');

  const load = () => api('/bookings').then(setRows);
  useEffect(() => { load(); }, []);

  const cancel = async (b) => {
    // Inline confirmation instead of window.confirm keeps the flow accessible and testable.
    if (b._confirm !== true) { setRows(rows.map((r) => (r.id === b.id ? { ...r, _confirm: true } : r))); return; }
    await api(`/bookings/${b.reference}`, { method: 'DELETE' });
    setMessage(`Booking ${b.reference} cancelled. Seats released.`);
    load();
  };

  if (!rows) return <div className="container page"><p className="muted">Loading bookings…</p></div>;

  const d = new Date();
  const now = `${todayIso()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const shown = rows.filter((b) =>
    filter === 'all' ? true
      : filter === 'cancelled' ? b.status === 'cancelled'
        : b.status === 'confirmed' && b.departure >= now);

  return (
    <div className="container page">
      <h1>My bookings</h1>
      <div className="tabs" role="tablist">
        {['upcoming', 'cancelled', 'all'].map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      {message && <p className="notice" role="status">{message}</p>}
      {shown.length === 0 && <div className="empty">No bookings here yet. <Link to="/">Search for a train</Link>.</div>}
      <div className="booking-list">
        {shown.map((b) => (
          <article key={b.id} className={`booking-row ${b.status}`}>
            <div>
              <span className="ref">{b.reference}</span>
              <h3>{b.origin_name} → {b.destination_name}</h3>
              <p className="muted">{longDate(b.departure)} · {time(b.departure)}–{time(b.arrival)} · {b.train_number}</p>
              <p>{b.passenger_name} · Seat{b.seats.length !== 1 ? 's' : ''} {b.seats.join(', ') || '—'} · {money(b.total_pence)}</p>
            </div>
            <div className="row-actions">
              {b.status === 'confirmed' ? (
                <>
                  <button className="btn btn-ghost" onClick={() => setEditing(b)}>Change</button>
                  <button className="btn btn-danger" onClick={() => cancel(b)}>{b._confirm ? 'Confirm cancel' : 'Cancel'}</button>
                </>
              ) : <span className="badge badge-cancelled">Cancelled</span>}
            </div>
          </article>
        ))}
      </div>
      {editing && (
        <EditBooking booking={editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setMessage(`Booking ${editing.reference} updated.`); load(); }} />
      )}
    </div>
  );
}
