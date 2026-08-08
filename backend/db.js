// FreightTrack — SQLite via built-in node:sqlite (no native npm deps).
// Real SQL: joins, GROUP BY, aggregates for analytics.
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, URL } from 'url';

const db = new DatabaseSync(new URL('./freight.db', import.meta.url).pathname);

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_no TEXT UNIQUE NOT NULL,
  customer TEXT NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'air',        -- air | sea | road | rail
  weight_kg REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'booked',  -- booked | in_transit | out_for_delivery | delivered
  eta TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tracking_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shipment_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  location TEXT NOT NULL,
  note TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
);
`);

// ── seed (only when empty) ──
const count = db.prepare('SELECT COUNT(*) AS c FROM shipments').get().c;
if (count === 0) {
  const ins = db.prepare(`INSERT INTO shipments (tracking_no, customer, origin, destination, mode, weight_kg, status, eta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const insE = db.prepare(`INSERT INTO tracking_events (shipment_id, status, location, note) VALUES (?, ?, ?, ?)`);
  const seed = [
    ['FT1001', 'Tata Motors', 'Mumbai', 'Noida', 'road', 1200, 'in_transit', '2026-08-12'],
    ['FT1002', 'Reliance Retail', 'Chennai', 'Delhi', 'sea', 8400, 'booked', '2026-08-20'],
    ['FT1003', 'Flipkart', 'Bengaluru', 'Jaipur', 'air', 340, 'delivered', '2026-08-04'],
    ['FT1004', 'Tata Motors', 'Pune', 'Gurugram', 'road', 2100, 'in_transit', '2026-08-14'],
    ['FT1005', 'Myntra', 'Ahmedabad', 'Noida', 'road', 900, 'out_for_delivery', '2026-08-10'],
  ];
  db.exec('BEGIN');
  try {
    for (const s of seed) {
      const r = ins.run(...s);
      const id = Number(r.lastInsertRowid);
      insE.run(id, 'booked', s[2], 'Shipment booked');
      if (s[6] !== 'booked') insE.run(id, 'in_transit', s[2], 'Picked up from origin');
      if (s[6] === 'delivered') insE.run(id, 'delivered', s[3], 'Delivered to consignee');
      if (s[6] === 'out_for_delivery') insE.run(id, 'out_for_delivery', s[3], 'Out for final delivery');
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export default db;