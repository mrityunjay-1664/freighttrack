// Shipments — CRUD + search/filter (REST API)
import { Router } from 'express';
import db from '../../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const COLS = 's.id, s.tracking_no, s.customer, s.origin, s.destination, s.mode, s.weight_kg, s.status, s.eta, s.created_at';

// GET /api/shipments?search=&status=&mode=&sort=
router.get('/', (req, res) => {
  const { search = '', status = '', mode = '', sort = 'created_at' } = req.query;
  const w = [];
  const p = [];
  if (search) { w.push('(s.tracking_no LIKE ? OR s.customer LIKE ? OR s.origin LIKE ? OR s.destination LIKE ?)'); p.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`); }
  if (status) { w.push('s.status = ?'); p.push(status); }
  if (mode) { w.push('s.mode = ?'); p.push(mode); }
  const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const rows = db.prepare(`SELECT ${COLS} FROM shipments s ${where} ORDER BY s.${['tracking_no','status','eta'].includes(sort) ? sort : 'created_at'} DESC`).all(...p);
  res.json({ shipments: rows });
});

// GET /api/shipments/:id — shipment + tracking timeline (JOIN). Accepts numeric id OR tracking_no.
router.get('/:id', (req, res) => {
  const s = db.prepare(`SELECT ${COLS} FROM shipments s WHERE s.id = ? OR s.tracking_no = ?`).get(req.params.id, req.params.id);
  if (!s) return res.status(404).json({ error: 'Shipment not found' });
  const events = db.prepare('SELECT status, location, note, created_at FROM tracking_events WHERE shipment_id = ? ORDER BY id ASC').all(s.id);
  res.json({ ...s, events });
});

// POST /api/shipments
router.post('/', (req, res) => {
  const { tracking_no, customer, origin, destination, mode = 'air', weight_kg = 0, status = 'booked', eta } = req.body || {};
  if (!tracking_no || !customer || !origin || !destination) return res.status(400).json({ error: 'tracking_no, customer, origin, destination required' });
  const dup = db.prepare('SELECT id FROM shipments WHERE tracking_no = ?').get(tracking_no);
  if (dup) return res.status(409).json({ error: 'tracking_no already exists' });
  const r = db.prepare('INSERT INTO shipments (tracking_no, customer, origin, destination, mode, weight_kg, status, eta) VALUES (?,?,?,?,?,?,?,?)')
    .run(tracking_no, customer, origin, destination, mode, Number(weight_kg) || 0, status, eta || null);
  db.prepare('INSERT INTO tracking_events (shipment_id, status, location, note) VALUES (?,?,?,?)')
    .run(r.lastInsertRowid, status, origin, 'Shipment created');
  const created = db.prepare(`SELECT ${COLS} FROM shipments s WHERE s.id = ?`).get(r.lastInsertRowid);
  res.status(201).json({ shipment: created });
});

// PUT /api/shipments/:id — update (status change auto-appends tracking event)
router.put('/:id', (req, res) => {
  const s = db.prepare('SELECT * FROM shipments WHERE id = ?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Shipment not found' });
  const { customer = s.customer, origin = s.origin, destination = s.destination, mode = s.mode, weight_kg = s.weight_kg, status = s.status, eta = s.eta } = req.body || {};
  db.prepare('UPDATE shipments SET customer=?, origin=?, destination=?, mode=?, weight_kg=?, status=?, eta=? WHERE id=?')
    .run(customer, origin, destination, mode, Number(weight_kg) || 0, status, eta, s.id);
  if (status !== s.status) {
    const loc = status === 'delivered' ? destination : destination;
    db.prepare('INSERT INTO tracking_events (shipment_id, status, location, note) VALUES (?,?,?,?)')
      .run(s.id, status, loc, 'Status updated to ' + status);
  }
  const updated = db.prepare(`SELECT ${COLS} FROM shipments s WHERE s.id = ?`).get(s.id);
  res.json({ shipment: updated });
});

// DELETE /api/shipments/:id
router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM shipments WHERE id = ?').run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Shipment not found' });
  res.json({ ok: true });
});

export default router;
