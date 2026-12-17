import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { money, time, todayIso } from '../format';

export default function Departures() {
  const [stations, setStations] = useState([]);
  const [station, setStation] = useState('IPS');
  const [date, setDate] = useState(todayIso());
  const [rows, setRows] = useState(null);

  useEffect(() => { api('/stations').then(setStations); }, []);
  useEffect(() => {
    setRows(null);
    api(`/departures?station=${station}&date=${date}`).then(setRows).catch(() => setRows([]));
  }, [station, date]);

  return (
    <div className="container page">
      <h1>Departure board</h1>
      <div className="inline-controls">
        <div className="field"><label htmlFor="dstation">Station</label>
          <select id="dstation" value={station} onChange={(e) => setStation(e.target.value)}>
            {stations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="ddate">Date</label>
          <input id="ddate" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div className="board" role="table" aria-label="Departures">
        <div className="board-row head" role="row">
          <span role="columnheader">Time</span><span role="columnheader">Destination</span>
          <span role="columnheader">Plat.</span><span role="columnheader">Train</span>
          <span role="columnheader">Seats</span><span role="columnheader">Fare</span><span />
        </div>
        {rows === null && <p className="muted pad">Loading…</p>}
        {rows?.length === 0 && <p className="muted pad">No departures for this station and date.</p>}
        {rows?.map((s) => (
          <div className="board-row" role="row" key={s.id}>
            <span className="mono">{time(s.departure)}</span>
            <span>{s.destination_name}</span>
            <span className="mono">{s.platform}</span>
            <span>{s.train_number}</span>
            <span>{s.status === 'scheduled' ? s.seats_available : <span className={`badge badge-${s.status}`}>{s.status}</span>}</span>
            <span>{money(s.price_pence)}</span>
            <span><Link to={`/service/${s.id}`} className="link-btn">Book</Link></span>
          </div>
        ))}
      </div>
    </div>
  );
}
