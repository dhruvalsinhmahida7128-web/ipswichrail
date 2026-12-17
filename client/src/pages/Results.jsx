import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { money, time, duration, longDate } from '../format';
import SearchForm from '../components/SearchForm';

export function TrainCard({ s }) {
  const few = s.seats_available > 0 && s.seats_available <= 8;
  const full = s.seats_available <= 0 || s.status === 'cancelled';
  return (
    <article className="train-card" aria-label={`${time(s.departure)} ${s.train_name}`}>
      <div className="tc-times">
        <div><span className="big">{time(s.departure)}</span><span className="muted">{s.origin_name}</span></div>
        <div className="tc-line"><span>{duration(s.departure, s.arrival)}</span></div>
        <div><span className="big">{time(s.arrival)}</span><span className="muted">{s.destination_name}</span></div>
      </div>
      <div className="tc-meta">
        <span>{s.train_number} · {s.train_name}</span>
        <span>Platform {s.platform || 'TBC'}</span>
        {s.status !== 'scheduled' && <span className={`badge badge-${s.status}`}>{s.status}</span>}
        <span className={`avail ${few ? 'few' : ''} ${full ? 'none' : ''}`}>
          {full ? 'Not available' : `${s.seats_available} of ${s.capacity} seats left`}
        </span>
      </div>
      <div className="tc-buy">
        <span className="price">{money(s.price_pence)}</span>
        {full ? <button className="btn" disabled>Unavailable</button>
          : <Link className="btn btn-primary" to={`/service/${s.id}`}>Select seats</Link>}
      </div>
    </article>
  );
}

export default function Results() {
  const [params] = useSearchParams();
  const from = params.get('from');
  const to = params.get('to');
  const date = params.get('date');
  const [state, setState] = useState({ loading: true, rows: [], error: '' });

  useEffect(() => {
    setState({ loading: true, rows: [], error: '' });
    api(`/trains/search?from=${from}&to=${to}&date=${date}`)
      .then((rows) => setState({ loading: false, rows, error: '' }))
      .catch((e) => setState({ loading: false, rows: [], error: e.message }));
  }, [from, to, date]);

  const title = state.rows[0] ? `${state.rows[0].origin_name} to ${state.rows[0].destination_name}` : 'Available trains';

  return (
    <div className="container page">
      <SearchForm compact initial={{ from, to, date }} key={`${from}${to}${date}`} />
      <h1 className="results-title">{title}</h1>
      {date && <p className="muted">{longDate(date)}</p>}
      {state.loading && <p className="muted">Searching timetables…</p>}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {!state.loading && !state.error && state.rows.length === 0 && (
        <div className="empty">No direct IpswichRail services on this route for the selected date. Try another date or route.</div>
      )}
      <div className="train-list">{state.rows.map((s) => <TrainCard key={s.id} s={s} />)}</div>
    </div>
  );
}
