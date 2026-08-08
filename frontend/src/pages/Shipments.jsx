import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fmtDate, STATUS_COLORS, STATUS_LABELS } from '../api.js';

const STATUSES = ['booked', 'in_transit', 'out_for_delivery', 'delivered', 'delayed'];
const MODES = ['road', 'rail', 'air', 'sea'];

export default function Shipments({ newMode }) {
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', mode: '' });
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ tracking_no: '', customer: '', origin: '', destination: '', mode: 'road', weight_kg: '', eta: '' });

  const load = () => {
    api.shipments(filters).then(d => setList(d.shipments)).catch(e => setErr(e.message));
  };
  useEffect(load, [filters.search, filters.status, filters.mode]);

  const create = async (e) => {
    e.preventDefault();
    try {
      const r = await api.createShipment({ ...form, weight_kg: Number(form.weight_kg) || 0 });
      nav(`/shipments/${r.shipment.tracking_no}`);
    } catch (x) { setErr(x.message); }
  };

  if (newMode) {
    return (
      <div className="page">
        <div className="pagehead"><div><h1>New Shipment</h1><p className="muted">Register a freight consignment.</p></div></div>
        {err && <div className="err">{err}</div>}
        <form className="card form" onSubmit={create}>
          <div className="formrow"><label>Tracking No *</label><input value={form.tracking_no} onChange={e => setForm({ ...form, tracking_no: e.target.value })} required placeholder="FT1009" /></div>
          <div className="formrow"><label>Customer *</label><input value={form.customer} onChange={e => setForm({ ...form, customer: e.target.value })} required placeholder="Company name" /></div>
          <div className="formgrid">
            <div className="formrow"><label>Origin *</label><input value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} required placeholder="Mumbai" /></div>
            <div className="formrow"><label>Destination *</label><input value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} required placeholder="Noida" /></div>
          </div>
          <div className="formgrid">
            <div className="formrow"><label>Mode</label><select value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value })}>{MODES.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
            <div className="formrow"><label>Weight (kg)</label><input type="number" value={form.weight_kg} onChange={e => setForm({ ...form, weight_kg: e.target.value })} placeholder="0" /></div>
          </div>
          <div className="formrow"><label>ETA</label><input type="date" value={form.eta} onChange={e => setForm({ ...form, eta: e.target.value })} /></div>
          <button className="primary">Create shipment</button>
        </form>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="pagehead">
        <div><h1>Shipments</h1><p className="muted">{list.length} consignment(s) found.</p></div>
        <button className="primary" onClick={() => nav('/shipments/new')}>＋ New</button>
      </div>

      {err && <div className="err">{err}</div>}

      <div className="filters">
        <input className="search" placeholder="Search tracking / customer / city…" value={filters.search}
          onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <select value={filters.mode} onChange={e => setFilters({ ...filters, mode: e.target.value })}>
          <option value="">All modes</option>
          {MODES.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
        </select>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>Tracking</th><th>Customer</th><th>Route</th><th>Mode</th><th>Weight</th><th>Status</th><th>ETA</th></tr></thead>
          <tbody>
            {list.map(s => (
              <tr key={s.id} className="clickable" onClick={() => nav(`/shipments/${s.tracking_no}`)}>
                <td><b>{s.tracking_no}</b></td>
                <td>{s.customer}</td>
                <td>{s.origin} → {s.destination}</td>
                <td><span className="mode">{s.mode.toUpperCase()}</span></td>
                <td>{s.weight_kg} kg</td>
                <td><span className="pill" style={{ background: STATUS_COLORS[s.status] }}>{STATUS_LABELS[s.status] || s.status}</span></td>
                <td>{fmtDate(s.eta)}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan="7" className="empty">No shipments match your filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}