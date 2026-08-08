// Auth routes — signup / login
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../../db.js';
import { signToken, requireAuth } from '../auth.js';

const router = Router();

router.post('/signup', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password || !name) return res.status(400).json({ error: 'email, password, name required' });
  if (String(password).length < 6) return res.status(400).json({ error: 'password min 6 chars' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Account already exists' });
  const hash = bcrypt.hashSync(String(password), 10);
  const r = db.prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)').run(email, name, hash);
  const user = { id: r.lastInsertRowid, email, name };
  res.json({ token: signToken(user), user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email || '');
  if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  res.json({ token: signToken(u), user: { id: u.id, email: u.email, name: u.name, role: u.role } });
});

router.get('/me', requireAuth, (req, res) => {
  const u = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(req.user.sub);
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ user: u });
});

export default router;
