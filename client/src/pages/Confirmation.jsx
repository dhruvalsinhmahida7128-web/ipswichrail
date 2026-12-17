import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { money, time, longDate } from '../format';

export default function Confirmation() {
  const { ref } = useParams();
  const [b, setB] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/bookings/${ref}`).then(setB).catch((e) => setError(e.message)); }, [ref]);

  if (error) return <div className="container page"><p className="form-error">{error}</p></div>;
  if (!b) return <div className="container page"><p className="muted">Loading…</p></div>;

  return (
    <div className="container page narrow">
      <div className="ticket">
        <div className="ticket-head">
          <span className="tick" aria-hidden="true">✓</span>
          <div>
            <h1>Booking confirmed</h1>
            <p>Reference <strong className="ref">{b.reference}</strong></p>
          </div>
        </div>
        <div className="ticket-body">
          <div className="tc-times">
            <div><span className="big">{time(b.departure)}</span><span className="muted">{b.origin_name}</span></div>
            <div className="tc-line"><span>{b.train_number}</span></div>
            <div><span className="big">{time(b.arrival)}</span><span className="muted">{b.destination_name}</span></div>
          </div>
          <dl className="sum-list">
            <dt>Date</dt><dd>{longDate(b.departure)}</dd>
            <dt>Passenger</dt><dd>{b.passenger_name}</dd>
            <dt>Seats</dt><dd>{b.seats.join(', ')}</dd>
            <dt>Platform</dt><dd>{b.platform || 'TBC'}</dd>
            <dt className="total">Total paid</dt><dd className="total">{money(b.total_pence)}</dd>
          </dl>
        </div>
      </div>
      <div className="actions">
        <Link to="/bookings" className="btn btn-primary">Manage my bookings</Link>
        <Link to="/" className="btn btn-ghost">Book another journey</Link>
      </div>
    </div>
  );
}
