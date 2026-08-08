import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, fmtDate, STATUS_COLORS, STATUS_LABELS } from '../api.js';

const STATUSES = ['booked', 'in_transit', 'out_for_delivery', 'delivered', 'delayed'];

export default function ShipmentDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [scan, setScan] = useState({ status: '', location: '', note: '' });

  const load = () => api.shipment(id).then(setS).catch(e => setErr(e.message));
  useEffect(load, [id]);

  const addScan = async (e) => {
    e.preventDefault();
    try { await api.addTracking(s.id, scan); setScan({ status: '', location: '', note: '' }); load(); }
    catch (x) { setErr(x.message); }
  };

  const updateStatus = async (status) => {
    try { await api.updateShipment(s.id, { status }); load(); }
    catch (x) { setErr(x.message); }
  };

  if (err) return <div className="page"><div className="err">{err}</div><button className="link" onClick={() => nav('/shipments')}>← Back</button></div>;
  if (!s) return <div className="page"><div className="skeleton">Loading shipment…</div></div>;

  return (
    <div className="page">
      <button className="link" onClick={() => nav('/shipments')}>← All shipments</button>

      <div className="pagehead">
        <div>
          <h1>{s.tracking_no} <span className="pill" style={{ background: STATUS_COLORS[s.status] }}>{STATUS_LABELS[s.status] || s.status}</span></h1>
          <p className="muted">{s.customer} · {s.origin} → {s.destination}</p>
        </div>
      </div>

      <div className="infocards">
        <div className="card"><span className="statlabel">Mode</span><b>{s.mode.toUpperCase()}</b></div>
        <div className="card"><span className="statlabel">Weight</span><b>{s.weight_kg} kg</b></div>
        <div className="card"><span className="statlabel">ETA</span><b>{fmtDate(s.eta)}</b></div>
        <div className="card"><span className="statlabel">Booked</span><b>{fmtDate(s.created_at)}</b></div>
      </div>

      <div className="card">
        <h3>Update status</h3>
        <div className="btnrow">
          {STATUSES.map(st => (
            <button key={st} className={s.status === st ? 'pill active' : 'pill'} style={{ background: STATUS_COLORS[st] }}
              onClick={() => updateStatus(st)}>{STATUS_LABELS[st]}</button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Add scan / event</h3>
        <form className="form formgrid" onSubmit={addScan}>
          <select value={scan.status} onChange={e => setScan({ ...scan, status: e.target.value })} required>
            <option value="">Select status</option>
            {STATUSES.map(st => <option key={st} value={st}>{STATUS_LABELS[st]}</option>)}
          </select>
          <input placeholder="Location (e.g. Gurugram)" value={scan.location}
            onChange={e => setScan({ ...scan, location: e.target.value })} required />
          <input placeholder="Note (optional)" value={scan.note}
            onChange={e => setScan({ ...scan, note: e.target.value })} />
          <button className="primary">Log scan</button>
        </form>
      </div>

      <div className="card">
        <h3>Tracking timeline</h3>
        <div className="timeline">
          {[...s.events].reverse().map((ev, i) => (
            <div className="tlitem" key={i}>
              <div className="tldot" style={{ background: STATUS_COLORS[ev.status] }} />
              <div className="tlcontent">
                <div className="tlhead"><b>{STATUS_LABELS[ev.status] || ev.status}</b>
                  <span className="datetime">{fmtDate(ev.created_at)}</span></div>
                <div className="tlmeta">{ev.location}{ev.note ? ` — ${ev.note}` : ''}</div>
              </div>
            </div>
          ))}
          {!s.events.length && <p className="muted">No events yet.</p>}
        </div>
      </div>
    </div>
  );
}