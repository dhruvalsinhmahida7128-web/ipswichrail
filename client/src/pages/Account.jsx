import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, tokenStore } from '../api';
import { useAuth } from '../AuthContext';

export default function Account() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const d = await api('/auth/me', { method: 'PUT', body: { name } });
    setUser(d.user);
    setMsg('Your details have been saved.');
  };

  const remove = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await api('/auth/me', { method: 'DELETE' });
    tokenStore.set(null);
    setUser(null);
    navigate('/');
  };

  return (
    <div className="container page auth">
      <form className="panel" onSubmit={save}>
        <h1>My account</h1>
        <div className="field"><label htmlFor="aname">Full name</label>
          <input id="aname" value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="field"><label>Email</label><input value={user.email} disabled /></div>
        {msg && <p className="notice" role="status">{msg}</p>}
        <button className="btn btn-primary">Save changes</button>
        <hr />
        <h2>Close account</h2>
        <p className="muted">This permanently deletes your account and all bookings.</p>
        <button type="button" className="btn btn-danger" onClick={remove}>
          {confirmDelete ? 'Yes, delete my account' : 'Delete account'}
        </button>
      </form>
    </div>
  );
}
