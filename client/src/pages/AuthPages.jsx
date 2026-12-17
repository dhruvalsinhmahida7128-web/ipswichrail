import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

function useAfterAuth() {
  const navigate = useNavigate();
  const location = useLocation();
  return (user) => navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
}

export function Login() {
  const { login } = useAuth();
  const done = useAfterAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try { done(await login(email, password)); } catch (err) { setError(err.message); }
  };

  return (
    <div className="container page auth">
      <form className="panel" onSubmit={submit}>
        <h1>Log in</h1>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block btn-lg">Log in</button>
        <p className="muted">New to IpswichRail? <Link to="/register">Create an account</Link></p>
        <details className="demo-creds">
          <summary>Demo accounts</summary>
          <p>Passenger: demo@ipswichrail.co.uk / Demo123!<br />Admin: admin@ipswichrail.co.uk / Admin123!</p>
        </details>
      </form>
    </div>
  );
}

export function Register() {
  const { register } = useAuth();
  const done = useAfterAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    try { done(await register(form.name, form.email, form.password)); } catch (err) { setError(err.message); }
  };

  return (
    <div className="container page auth">
      <form className="panel" onSubmit={submit}>
        <h1>Create your account</h1>
        <div className="field"><label htmlFor="name">Full name</label>
          <input id="name" autoComplete="name" value={form.name} onChange={set('name')} required /></div>
        <div className="field"><label htmlFor="remail">Email</label>
          <input id="remail" type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></div>
        <div className="field"><label htmlFor="rpass">Password</label>
          <input id="rpass" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
          <small className="muted">At least 8 characters.</small></div>
        <div className="field"><label htmlFor="rconfirm">Confirm password</label>
          <input id="rconfirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required /></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-accent btn-block btn-lg">Create account</button>
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
