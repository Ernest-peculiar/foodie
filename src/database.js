// src/database.js — singleton DB connection + helper queries
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../data/foodie.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

let db;
function getDb() {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

// ── Session helpers ──────────────────────────────────────────────────────────
function getSession(phone) {
  const db = getDb();
  let session = db.prepare('SELECT * FROM sessions WHERE phone = ?').get(phone);
  if (!session) {
    db.prepare('INSERT INTO sessions (phone) VALUES (?)').run(phone);
    session = db.prepare('SELECT * FROM sessions WHERE phone = ?').get(phone);
  }
  session.data = JSON.parse(session.data || '{}');
  return session;
}

function updateSession(phone, step, data = {}) {
  const db = getDb();
  db.prepare(`
    UPDATE sessions SET step = ?, data = ?, last_active = datetime('now'),
    message_count = message_count + 1 WHERE phone = ?
  `).run(step, JSON.stringify(data), phone);
}

function setUserName(phone, name) {
  getDb().prepare('UPDATE sessions SET name = ? WHERE phone = ?').run(name, phone);
}

// ── Meal helpers ─────────────────────────────────────────────────────────────
function getAllMeals() {
  const rows = getDb().prepare('SELECT * FROM meals WHERE active = 1').all();
  return rows.map(r => ({ ...r, good_for: JSON.parse(r.good_for || '[]'), tags: JSON.parse(r.tags || '[]') }));
}

function getMealsByIds(ids) {
  if (!ids || !ids.length) return [];
  const placeholders = ids.map(() => '?').join(',');
  const rows = getDb().prepare(`SELECT * FROM meals WHERE id IN (${placeholders}) AND active = 1`).all(...ids);
  return rows.map(r => ({ ...r, good_for: JSON.parse(r.good_for || '[]'), tags: JSON.parse(r.tags || '[]') }));
}

// ── Vendor helpers ───────────────────────────────────────────────────────────
function getVendorsForMeals(mealIds, city) {
  const db = getDb();
  const vendors = db.prepare('SELECT * FROM vendors WHERE active = 1 AND city = ?').all(city || 'Enugu');
  const filtered = vendors.filter(v => {
    const served = JSON.parse(v.meals_served || '[]');
    return mealIds.some(id => served.includes(id));
  });
  // Sort: sponsored first, then premium, then by rating
  return filtered.sort((a, b) => {
    const tier = { sponsored: 2, premium: 1, basic: 0 };
    const diff = (tier[b.subscription_tier] || 0) - (tier[a.subscription_tier] || 0);
    return diff !== 0 ? diff : b.rating - a.rating;
  }).slice(0, 3);
}

// ── Conversation logging ─────────────────────────────────────────────────────
function logMessage(phone, direction, message) {
  getDb().prepare('INSERT INTO conversations (phone, direction, message) VALUES (?, ?, ?)').run(phone, direction, message);
}

// ── Analytics ────────────────────────────────────────────────────────────────
function logEvent(event, phone, metadata = {}) {
  getDb().prepare('INSERT INTO analytics (event, phone, metadata) VALUES (?, ?, ?)').run(event, phone, JSON.stringify(metadata));
}

// ── Admin queries ────────────────────────────────────────────────────────────
function getStats() {
  const db = getDb();
  return {
    totalUsers: db.prepare('SELECT COUNT(*) as c FROM sessions').get().c,
    activeToday: db.prepare("SELECT COUNT(*) as c FROM sessions WHERE last_active >= date('now')").get().c,
    totalConversations: db.prepare('SELECT COUNT(*) as c FROM conversations').get().c,
    totalVendors: db.prepare('SELECT COUNT(*) as c FROM vendors WHERE active = 1').get().c,
    premiumUsers: db.prepare('SELECT COUNT(*) as c FROM sessions WHERE is_premium = 1').get().c,
    recommendations: db.prepare("SELECT COUNT(*) as c FROM analytics WHERE event = 'recommendation'").get().c,
  };
}

module.exports = { getDb, getSession, updateSession, setUserName, getAllMeals, getMealsByIds, getVendorsForMeals, logMessage, logEvent, getStats };
