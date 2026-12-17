import { Routes, Route, NavLink, Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Home from './pages/Home';
import Results from './pages/Results';
import Service from './pages/Service';
import Confirmation from './pages/Confirmation';
import MyBookings from './pages/MyBookings';
import { Login, Register } from './pages/AuthPages';
import Account from './pages/Account';
import Departures from './pages/Departures';
import Admin from './pages/Admin';

function RequireAuth({ children, admin = false }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="container muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Header() {
  const { user, logout } = useAuth();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="IpswichRail home">
          <img src="/favicon.svg" alt="" width="34" height="34" />
          <span>Ipswich<strong>Rail</strong></span>
        </Link>
        <nav className="main-nav" aria-label="Main">
          <NavLink to="/" end>Book</NavLink>
          <NavLink to="/departures">Departures</NavLink>
          {user && <NavLink to="/bookings">My bookings</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <Link to="/account" className="user-chip" title="My account">{user.name.split(' ')[0]}</Link>
              <button className="btn btn-ghost" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-accent">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/results" element={<Results />} />
          <Route path="/departures" element={<Departures />} />
          <Route path="/service/:id" element={<RequireAuth><Service /></RequireAuth>} />
          <Route path="/confirmation/:ref" element={<RequireAuth><Confirmation /></RequireAuth>} />
          <Route path="/bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
          <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<div className="container page"><h1>Page not found</h1><Link to="/">Back to search</Link></div>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container">
          <span>© 2026 IpswichRail (fictitious). Prototype by Team XYZ (Dhruval, Aayan, Gurwinder), University of Suffolk.</span>
        </div>
      </footer>
    </>
  );
}
