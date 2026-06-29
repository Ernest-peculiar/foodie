// src/routes/admin.js — REST API for the admin panel
const express = require('express');
const router = express.Router();
const dbModule = require('../database');

function getDb() { return dbModule.getDb(); }

// ── Auth middleware ───────────────────────────────────────────────────────────
function auth(req, res, next) {
  const b64 = (req.headers.authorization || '').replace('Basic ', '');
  if (!b64) return res.status(401).json({ error: 'Unauthorized' });
  const [user, pass] = Buffer.from(b64, 'base64').toString().split(':');
  if (user === process.env.ADMIN_USERNAME && pass === process.env.ADMIN_PASSWORD) return next();
  return res.status(401).json({ error: 'Invalid credentials' });
}

// ── Dashboard stats ──────────────────────────────────────────────────────────
router.get('/stats', auth, (req, res) => {
  res.json(dbModule.getStats());
});

// ── Vendors CRUD ─────────────────────────────────────────────────────────────
router.get('/vendors', auth, (req, res) => {
  const vendors = getDb().prepare('SELECT * FROM vendors ORDER BY subscription_tier DESC, rating DESC').all();
  res.json(vendors.map(v => ({ ...v, meals_served: JSON.parse(v.meals_served || '[]') })));
});

router.get('/vendors/:id', auth, (req, res) => {
  const v = getDb().prepare('SELECT * FROM vendors WHERE id = ?').get(req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found' });
  res.json({ ...v, meals_served: JSON.parse(v.meals_served || '[]') });
});

router.post('/vendors', auth, (req, res) => {
  const { name, description, address, city, phone, whatsapp, latitude, longitude, opening_time, closing_time, subscription_tier, delivery_available } = req.body;
  if (!name || !address) return res.status(400).json({ error: 'name and address required' });
  const result = getDb().prepare(`
    INSERT INTO vendors (name, description, address, city, phone, whatsapp, latitude, longitude, opening_time, closing_time, subscription_tier, delivery_available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description, address, city || 'Enugu', phone, whatsapp, latitude, longitude, opening_time || '07:00', closing_time || '21:00', subscription_tier || 'basic', delivery_available ? 1 : 0);
  res.json({ id: result.lastInsertRowid, message: 'Vendor created' });
});

router.put('/vendors/:id', auth, (req, res) => {
  const { name, description, address, city, phone, whatsapp, opening_time, closing_time, subscription_tier, delivery_available, active, rating } = req.body;
  getDb().prepare(`
    UPDATE vendors SET name=?, description=?, address=?, city=?, phone=?, whatsapp=?, opening_time=?, closing_time=?, subscription_tier=?, delivery_available=?, active=?, rating=?
    WHERE id=?
  `).run(name, description, address, city, phone, whatsapp, opening_time, closing_time, subscription_tier, delivery_available ? 1 : 0, active ? 1 : 0, rating, req.params.id);
  res.json({ message: 'Vendor updated' });
});

router.delete('/vendors/:id', auth, (req, res) => {
  getDb().prepare('UPDATE vendors SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Vendor deactivated' });
});

// ── Meals ─────────────────────────────────────────────────────────────────────
router.get('/meals', auth, (req, res) => {
  const meals = getDb().prepare('SELECT * FROM meals WHERE active = 1 ORDER BY category, name').all();
  res.json(meals.map(m => ({ ...m, good_for: JSON.parse(m.good_for || '[]'), tags: JSON.parse(m.tags || '[]') })));
});

router.post('/meals', auth, (req, res) => {
  const { name, description, category, weight, health_profile, spice_level, calories_approx, protein_g, carbs_g, good_for, region, tags } = req.body;
  const result = getDb().prepare(`
    INSERT INTO meals (name, description, category, weight, health_profile, spice_level, calories_approx, protein_g, carbs_g, good_for, region, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description, category, weight, health_profile, spice_level, calories_approx, protein_g, carbs_g, JSON.stringify(good_for || []), region, JSON.stringify(tags || []));
  res.json({ id: result.lastInsertRowid, message: 'Meal added' });
});

router.delete('/meals/:id', auth, (req, res) => {
  getDb().prepare('UPDATE meals SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Meal deactivated' });
});

// ── Users / Sessions ─────────────────────────────────────────────────────────
router.get('/users', auth, (req, res) => {
  const users = getDb().prepare('SELECT phone, name, step, last_active, message_count, is_premium FROM sessions ORDER BY last_active DESC LIMIT 100').all();
  res.json(users);
});

router.put('/users/:phone/premium', auth, (req, res) => {
  const { is_premium } = req.body;
  getDb().prepare('UPDATE sessions SET is_premium = ? WHERE phone = ?').run(is_premium ? 1 : 0, req.params.phone);
  res.json({ message: 'Updated' });
});

// ── Conversations ─────────────────────────────────────────────────────────────
router.get('/conversations/:phone', auth, (req, res) => {
  const convs = getDb().prepare('SELECT * FROM conversations WHERE phone = ? ORDER BY created_at DESC LIMIT 50').all(req.params.phone);
  res.json(convs);
});

// ── Analytics ─────────────────────────────────────────────────────────────────
router.get('/analytics', auth, (req, res) => {
  const db = getDb();
  const events = db.prepare('SELECT event, COUNT(*) as count FROM analytics GROUP BY event').all();
  const daily = db.prepare("SELECT date(created_at) as day, COUNT(*) as count FROM analytics WHERE event='recommendation' GROUP BY day ORDER BY day DESC LIMIT 14").all();
  res.json({ events, daily });
});

module.exports = router;
