import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { todayIso } from '../format';

export default function SearchForm({ initial = {}, compact = false, stations: given }) {
  const navigate = useNavigate();
  const [stations, setStations] = useState(given || []);
  const [from, setFrom] = useState(initial.from || 'IPS');
  const [to, setTo] = useState(initial.to || 'LST');
  const [date, setDate] = useState(initial.date || todayIso(1));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!given) api('/stations').then(setStations).catch(() => setError('Could not load stations.'));
  }, [given]);

  const swap = () => { setFrom(to); setTo(from); };

  const submit = (e) => {
    e.preventDefault();
    if (from === to) { setError('Departure and destination must be different.'); return; }
    setError('');
    navigate(`/results?from=${from}&to=${to}&date=${date}`);
  };

  return (
    <form className={`search-form ${compact ? 'compact' : ''}`} onSubmit={submit} aria-label="Search trains">
      <div className="field">
        <label htmlFor="from">From</label>
        <select id="from" value={from} onChange={(e) => setFrom(e.target.value)}>
          {stations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </div>
      <button type="button" className="swap" onClick={swap} aria-label="Swap stations" title="Swap stations">⇄</button>
      <div className="field">
        <label htmlFor="to">To</label>
        <select id="to" value={to} onChange={(e) => setTo(e.target.value)}>
          {stations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="date">Date</label>
        <input id="date" type="date" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <button className="btn btn-accent btn-lg" type="submit">Find trains</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
