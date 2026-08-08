// Tracking events — append a manual scan/event to a shipment
import { Router } from 'express';
import db from '../../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

// POST /api/tracking/:shipmentId { status, location, note }
router.post('/:shipmentId', (req, res) => {
  const { status, location, note } = req.body || {};
  if (!status || !location) return res.status(400).json({ error: 'status and location required' });
  const s = db.prepare('SELECT id FROM shipments WHERE id = ?').get(req.params.shipmentId);
  if (!s) return res.status(404).json({ error: 'Shipment not found' });
  db.prepare('INSERT INTO tracking_events (shipment_id, status, location, note) VALUES (?,?,?,?)')
    .run(s.id, status, location, note || '');
  db.prepare('UPDATE shipments SET status = ? WHERE id = ?').run(status, s.id);
  const events = db.prepare('SELECT status, location, note, created_at FROM tracking_events WHERE shipment_id = ? ORDER BY id DESC').all(s.id);
  res.status(201).json({ events });
});

export default router;
