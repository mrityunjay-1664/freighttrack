import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fmtDate, STATUS_COLORS, STATUS_LABELS } from '../api.js';

function Stat({ label, value, sub, color }) {
  return (
    <div className="card stat">
      <span className="statlabel">{label}</span>
      <span className="statvalue" style={color ? { color } : undefined}>{value}</span>
      {sub && <span className="statsub">{sub}</span>}
    </div>
  );
}

function Donut({ data, colors }) {
  const total = data.reduce((a, d) => a + d.count, 0) || 1;
  let acc = 0;
  const segs = data.map(d => {
    const pct = (d.count / total) * 100;
    const seg = `${acc}% ${acc + pct}%`;
    acc += pct;
    return <div key={d.status} style={{ background: colors[d.status] || '#64748b', flexBasis: `${pct}%` }} title={`${d.status}: ${d.count}`} />;
  });
  return (
    <div className="donut">
      <div className="donutbar">{segs}</div>
      <div className="donutlegend">
        {data.map(d => (
          <span key={d.status}><i style={{ background: colors[d.status] || '#64748b' }} />{STATUS_LABELS[d.status] || d.status} · {d.count}</span>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    api.dashboard().then(setD).catch(e => setErr(e.message));
  }, []);

  if (err) return <div className="page"><div className="err">{err}</div></div>;
  if (!d) return <div className="page"><div className="skeleton">Loading analytics…</div></div>;

  const maxMode = Math.max(...d.byMode.map(m => m.count), 1);
  const statusColors = { booked: '#f59e0b', in_transit: '#3b82f6', out_for_delivery: '#8b5cf6', delivered: '#10b981', delayed: '#ef4444' };

  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <h1>Operations Overview</h1>
          <p className="muted">Live freight analytics from the REST API.</p>
        </div>
        <button className="primary" onClick={() => nav('/shipments/new')}>＋ New Shipment</button>
      </div>

      <div className="stats">
        <Stat label="Total Shipments" value={d.total} />
        <Stat label="In Transit" value={d.inTransit} color="#3b82f6" />
        <Stat label="Delivered" value={d.delivered} color="#10b981" />
        <Stat label="On-Time Delivery" value={`${d.onTimePct}%`} color="#f59e0b" />
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Shipments by Mode</h3>
          {d.byMode.map(m => (
            <div className="barline" key={m.mode}>
              <span className="bartitle">{m.mode.toUpperCase()}</span>
              <div className="bar"><div className="barfill" style={{ width: `${(m.count / maxMode) * 100}%` }} /></div>
              <span className="barval">{m.count} · {m.avg_weight} kg avg</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3>Status Breakdown</h3>
          <Donut data={d.byStatus} colors={statusColors} />
        </div>
      </div>

      <div className="card">
        <h3>Top Customers <small>by shipment volume</small></h3>
        <table className="table">
          <thead><tr><th>Customer</th><th>Shipments</th><th>Total Weight</th></tr></thead>
          <tbody>
            {d.topCustomers.map(c => (
              <tr key={c.customer}><td>{c.customer}</td><td>{c.shipments}</td><td>{c.total_kg.toLocaleString()} kg</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Recent Shipments</h3>
        <table className="table">
          <thead><tr><th>Tracking No</th><th>Customer</th><th>Destination</th><th>Status</th><th>Last Location</th></tr></thead>
          <tbody>
            {d.recent.map(s => (
              <tr key={s.tracking_no} onClick={() => nav(`/shipments/${s.tracking_no}`)} className="clickable">
                <td><b>{s.tracking_no}</b></td>
                <td>{s.customer}</td>
                <td>{s.destination}</td>
                <td><span className="pill" style={{ background: STATUS_COLORS[s.status] }}>{STATUS_LABELS[s.status] || s.status}</span></td>
                <td>{s.last_location || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}