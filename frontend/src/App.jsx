import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { auth, api } from './api.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Shipments from './pages/Shipments.jsx';
import ShipmentDetail from './pages/ShipmentDetail.jsx';

function Shell({ user, onLogout, children }) {
  const nav = useNavigate();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">◢</span>
          <div>
            <b>FreightTrack</b>
            <small>Logistics OS</small>
          </div>
        </div>
        <nav>
          <button className="navlink active" onClick={() => nav('/')}>▦ Dashboard</button>
          <button className="navlink" onClick={() => nav('/shipments')}>📦 Shipments</button>
          <button className="navlink" onClick={() => nav('/shipments/new')}>＋ New Shipment</button>
        </nav>
        <div className="spacer" />
        <div className="userbox">
          <div className="avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
          <div>
            <b>{user?.name}</b>
            <small>{user?.email}</small>
          </div>
        </div>
        <button className="logout" onClick={() => { auth.clear(); onLogout(); }}>Logout →</button>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.token()) return setLoading(false);
    api.me().then(u => setUser(u.user)).catch(() => auth.clear()).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="boot">FreightTrack <span className="dot">◢</span></div>;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={setUser} />} />
      <Route path="/" element={user ? <Shell user={user} onLogout={() => setUser(null)}><Dashboard /></Shell> : <Navigate to="/login" />} />
      <Route path="/shipments" element={user ? <Shell user={user} onLogout={() => setUser(null)}><Shipments /></Shell> : <Navigate to="/login" />} />
      <Route path="/shipments/new" element={user ? <Shell user={user} onLogout={() => setUser(null)}><Shipments newMode /></Shell> : <Navigate to="/login" />} />
      <Route path="/shipments/:id" element={user ? <Shell user={user} onLogout={() => setUser(null)}><ShipmentDetail /></Shell> : <Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}