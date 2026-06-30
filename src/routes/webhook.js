// src/routes/webhook.js — Twilio webhook receiver
const express = require('express');
const router = express.Router();
const bot = require('../services/bot');

router.get('/', (req, res) => {
  res.send('Foodie Bot webhook active 🍛');
});

router.post('/', async (req, res) => {
  // Respond to Twilio immediately with empty TwiML
  // (we send replies via the API, not TwiML response)
  res.set('Content-Type', 'text/xml');
  res.send('<Response></Response>');

  try {
    const body = req.body;
    // Twilio payload fields
    const phone = body.From;           // e.g. "whatsapp:+2348012345678"
    const messageText = body.Body || '';
    const waName = body.ProfileName || '';

    if (!phone || !messageText) return;

    console.log(`📩 [${phone}] ${waName}: ${messageText}`);
    await bot.handleMessage(phone, messageText, waName);
  } catch (err) {
    console.error('Webhook error:', err);
  }
});

module.exports = router;