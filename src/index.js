// src/index.js — Express server entry point
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const webhookRouter = require('./routes/webhook');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Routes ────────────────────────────────────────────────────────────────────
// WATI webhook — this URL goes in your WATI dashboard
app.use('/webhook', webhookRouter);

// Admin REST API
app.use('/api/admin', adminRouter);

// Admin Panel (static files)
app.use('/admin', express.static(path.join(__dirname, '../admin/public')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Foodie Bot', time: new Date().toISOString() });
});

// Root
app.get('/', (req, res) => {
  res.json({ message: 'Foodie Bot is running 🍛', docs: '/admin', webhook: '/webhook', health: '/health' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🍛 Foodie Bot running on port ${PORT}`);
    console.log(`   Webhook:   http://localhost:${PORT}/webhook`);
    console.log(`   Admin:     http://localhost:${PORT}/admin`);
    console.log(`   Health:    http://localhost:${PORT}/health\n`);
  });
}

module.exports = app;
