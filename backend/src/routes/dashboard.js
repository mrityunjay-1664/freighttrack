// Dashboard — SQL analytics (GROUP BY, aggregates, JOIN)
import { Router } from 'express';
import db from '../../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) c FROM shipments').get().c;
  const delivered = db.prepare("SELECT COUNT(*) c FROM shipments WHERE status = 'delivered'").get().c;
  const inTransit = db.prepare("SELECT COUNT(*) c FROM shipments WHERE status IN ('in_transit','out_for_delivery')").get().c;

  // GROUP BY mode → count + avg weight
  const byMode = db.prepare(
    'SELECT mode, COUNT(*) AS count, ROUND(AVG(weight_kg),1) AS avg_weight FROM shipments GROUP BY mode ORDER BY count DESC'
  ).all();

  // GROUP BY status
  const byStatus = db.prepare('SELECT status, COUNT(*) AS count FROM shipments GROUP BY status ORDER BY count DESC').all();

  // top customers by shipment count (GROUP BY + HAVING-style)
  const topCustomers = db.prepare(
    'SELECT customer, COUNT(*) AS shipments, ROUND(SUM(weight_kg),0) AS total_kg FROM shipments GROUP BY customer ORDER BY shipments DESC LIMIT 5'
  ).all();

  // on-time % for delivered: delivered rows where eta IS NULL count as on-time (no deadline) — simple demo logic
  const onTime = db.prepare(
    "SELECT COUNT(*) c FROM shipments WHERE status='delivered' AND (eta IS NULL OR date(created_at) <= date(eta))"
  ).get().c;
  const onTimePct = delivered ? Math.round((onTime / delivered) * 100) : 100;

  // recent shipments with latest event (subquery = latest event per shipment)
  const recent = db.prepare(
    `SELECT s.tracking_no, s.customer, s.destination, s.status,
            (SELECT location FROM tracking_events e WHERE e.shipment_id = s.id ORDER BY e.id DESC LIMIT 1) AS last_location
     FROM shipments s ORDER BY s.created_at DESC LIMIT 8`
  ).all();

  res.json({ total, delivered, inTransit, onTimePct, byMode, byStatus, topCustomers, recent });
});

export default router;
