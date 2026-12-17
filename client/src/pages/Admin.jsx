import { useEffect, useState } from 'react';
import { api } from '../api';
import { money, time, todayIso } from '../format';

const TABS = ['Dashboard', 'Timetable', 'Fleet', 'Bookings', 'Users'];

function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS); }, []);
  if (!s) return <p className="muted">Loading…</p>;
  const tiles = [
    ['Confirmed bookings', s.bookings], ['Seats sold', s.seats_sold], ['Revenue', money(s.revenue_pence)],
    ['Customers', s.users], ['Trains in fleet', s.trains], ['Timetabled services', s.schedules], ['Cancellations', s.cancelled],
  ];
  return <div className="stat-grid">{tiles.map(([k, v]) => <div className="stat" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>;
}

const EMPTY_SVC = { train_id: '', origin: 'IPS', destination: 'LST', departure: '', arrival: '', platform: '', price: '', status: 'scheduled' };

function Timetable() {
  const [date, setDate] = useState(todayIso(1));
  const [rows, setRows] = useState([]);
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState(null); // null = closed; {id?} = editing
  const [error, setError] = useState('');

  const load = () => api(`/admin/schedules?date=${date}`).then(setRows);
  useEffect(() => { load(); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api('/admin/trains').then(setTrains); api('/stations').then(setStations); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const openNew = () => setForm({ ...EMPTY_SVC, train_id: trains[0]?.id || '', departure: `${date}T09:00`, arrival: `${date}T10:00` });
  const openEdit = (r) => setForm({ id: r.id, train_id: r.train_id, origin: r.origin, destination: r.destination,
    departure: r.departure, arrival: r.arrival, platform: r.platform || '', price: (r.price_pence / 100).toFixed(2), status: r.status });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = { ...form, train_id: Number(form.train_id), price_pence: Math.round(Number(form.price) * 100) };
    try {
      await api(form.id ? `/admin/schedules/${form.id}` : '/admin/schedules', { method: form.id ? 'PUT' : 'POST', body });
      setForm(null);
      load();
    } catch (err) { setError(err.message); }
  };

  const remove = async (r) => {
    if (!r._confirm) { setRows(rows.map((x) => (x.id === r.id ? { ...x, _confirm: true } : x))); return; }
    await api(`/admin/schedules/${r.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <>
      <div className="toolbar">
        <div className="field"><label htmlFor="tdate">Date</label>
          <input id="tdate" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <button className="btn btn-accent" onClick={openNew}>+ Add service</button>
      </div>
      {form && (
        <form className="panel admin-form" onSubmit={save}>
          <h3>{form.id ? 'Edit service' : 'New service'}</h3>
          <div className="grid-4">
            <div className="field"><label htmlFor="f-train">Train</label>
              <select id="f-train" value={form.train_id} onChange={set('train_id')}>
                {trains.map((t) => <option key={t.id} value={t.id}>{t.train_number} {t.name}</option>)}</select></div>
            <div className="field"><label htmlFor="f-from">From</label>
              <select id="f-from" value={form.origin} onChange={set('origin')}>
                {stations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select></div>
            <div className="field"><label htmlFor="f-to">To</label>
              <select id="f-to" value={form.destination} onChange={set('destination')}>
                {stations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select></div>
            <div className="field"><label htmlFor="f-status">Status</label>
              <select id="f-status" value={form.status} onChange={set('status')}>
                <option>scheduled</option><option>delayed</option><option>cancelled</option></select></div>
            <div className="field"><label htmlFor="f-dep">Departs</label>
              <input id="f-dep" type="datetime-local" value={form.departure} onChange={set('departure')} required /></div>
            <div className="field"><label htmlFor="f-arr">Arrives</label>
              <input id="f-arr" type="datetime-local" value={form.arrival} onChange={set('arrival')} required /></div>
            <div className="field"><label htmlFor="f-plat">Platform</label>
              <input id="f-plat" value={form.platform} onChange={set('platform')} /></div>
            <div className="field"><label htmlFor="f-price">Fare (£)</label>
              <input id="f-price" type="number" step="0.01" min="0" value={form.price} onChange={set('price')} required /></div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="actions">
            <button className="btn btn-primary">Save service</button>
            <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Dep</th><th>Arr</th><th>Route</th><th>Train</th><th>Plat</th><th>Fare</th><th>Seats left</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="mono">{time(r.departure)}</td><td className="mono">{time(r.arrival)}</td>
                <td>{r.origin} → {r.destination}</td><td>{r.train_number}</td><td>{r.platform}</td>
                <td>{money(r.price_pence)}</td><td>{r.seats_available}/{r.capacity}</td>
                <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                <td className="nowrap">
                  <button className="link-btn" onClick={() => openEdit(r)}>Edit</button>
                  <button className="link-btn danger" onClick={() => remove(r)}>{r._confirm ? 'Confirm' : 'Delete'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="muted pad">No services on this date.</p>}
      </div>
    </>
  );
}

function Fleet() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ train_number: '', name: '', capacity: 40 });
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/admin/trains').then(setRows);
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api(editId ? `/admin/trains/${editId}` : '/admin/trains', { method: editId ? 'PUT' : 'POST', body: form });
      setForm({ train_number: '', name: '', capacity: 40 }); setEditId(null); load();
    } catch (err) { setError(err.message); }
  };
  const remove = async (t) => {
    if (!t._confirm) { setRows(rows.map((x) => (x.id === t.id ? { ...x, _confirm: true } : x))); return; }
    await api(`/admin/trains/${t.id}`, { method: 'DELETE' }); load();
  };

  return (
    <>
      <form className="panel admin-form inline" onSubmit={save}>
        <div className="field"><label htmlFor="tn">Train no.</label>
          <input id="tn" value={form.train_number} onChange={(e) => setForm({ ...form, train_number: e.target.value })} required /></div>
        <div className="field"><label htmlFor="tname">Name</label>
          <input id="tname" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
        <div className="field"><label htmlFor="tcap">Seats</label>
          <input id="tcap" type="number" min="1" max="200" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} required /></div>
        <button className="btn btn-accent">{editId ? 'Update train' : '+ Add train'}</button>
        {editId && <button type="button" className="btn btn-ghost" onClick={() => { setEditId(null); setForm({ train_number: '', name: '', capacity: 40 }); }}>Cancel</button>}
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Train no.</th><th>Name</th><th>Seats</th><th /></tr></thead>
          <tbody>{rows.map((t) => (
            <tr key={t.id}><td className="mono">{t.train_number}</td><td>{t.name}</td><td>{t.capacity}</td>
              <td className="nowrap">
                <button className="link-btn" onClick={() => { setEditId(t.id); setForm({ train_number: t.train_number, name: t.name, capacity: t.capacity }); }}>Edit</button>
                <button className="link-btn danger" onClick={() => remove(t)}>{t._confirm ? 'Confirm (removes its services)' : 'Delete'}</button>
              </td></tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

function Bookings() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  useEffect(() => { api('/admin/bookings').then(setRows); }, []);
  const shown = rows.filter((b) => `${b.reference} ${b.passenger_name} ${b.user_email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="toolbar"><div className="field"><label htmlFor="bq">Search</label>
        <input id="bq" placeholder="Reference, passenger or email" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Passenger</th><th>Account</th><th>Journey</th><th>Seats</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{shown.map((b) => (
            <tr key={b.id}><td className="mono">{b.reference}</td><td>{b.passenger_name}</td><td>{b.user_email}</td>
              <td>{b.origin} → {b.destination}, {b.departure.replace('T', ' ')}</td><td>{b.seats.join(', ') || '—'}</td>
              <td>{money(b.total_pence)}</td><td><span className={`badge badge-${b.status}`}>{b.status}</span></td></tr>
          ))}</tbody>
        </table>
        {shown.length === 0 && <p className="muted pad">No bookings found.</p>}
      </div>
    </>
  );
}

function Users() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/admin/users').then(setRows); }, []);
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Bookings</th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><span className="badge">{u.role}</span></td>
            <td>{u.created_at.slice(0, 10)}</td><td>{u.booking_count}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('Dashboard');
  const Panel = { Dashboard, Timetable, Fleet, Bookings, Users }[tab];
  return (
    <div className="container page">
      <h1>Admin panel</h1>
      <div className="tabs" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <Panel />
    </div>
  );
}
