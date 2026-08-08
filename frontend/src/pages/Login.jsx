import { useState } from 'react';
import { api, auth } from '../api.js';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const res = mode === 'login'
        ? await api.login(form.email, form.password)
        : await api.signup(form.name, form.email, form.password);
      auth.setToken(res.token);
      onLogin(res.user);
    } catch (x) {
      setErr(x.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="loginwrap">
      <div className="loginpanel">
        <div className="loginbrand"><span className="logo lg">◢</span><b>FreightTrack</b></div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your workspace'}</h1>
        <p className="muted">Logistics & shipment tracking platform.</p>
        <form onSubmit={submit} className="loginform">
          {mode === 'signup' && (
            <input placeholder="Full name" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required />
          )}
          <input type="email" placeholder="Email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} required />
          <input type="password" placeholder="Password (min 6 chars)" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })} required />
          {err && <div className="err">{err}</div>}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <button className="link" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}