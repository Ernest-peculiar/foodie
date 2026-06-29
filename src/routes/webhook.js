// src/routes/webhook.js — WATI webhook receiver
const express = require('express');
const router = express.Router();
const bot = require('../services/bot');

// WATI sends a GET to verify the webhook
router.get('/', (req, res) => {
  res.json({ status: 'Foodie Bot webhook active 🍛' });
});

// All incoming WhatsApp messages come here
router.post('/', async (req, res) => {
  // Acknowledge WATI immediately (they expect a fast 200)
  res.sendStatus(200);

  try {
    const body = req.body;
    // WATI payload structure
    const phone = body?.waId || body?.from;
    const messageText = body?.text?.body || body?.listReply?.title || body?.buttonReply?.title || '';
    const waName = body?.senderName || body?.pushname || '';

    if (!phone || !messageText) return;

    console.log(`📩 [${phone}] ${waName}: ${messageText}`);
    await bot.handleMessage(phone, messageText, waName);
  } catch (err) {
    console.error('Webhook handler error:', err);
  }
});

module.exports = router;
