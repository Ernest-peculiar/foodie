// src/services/twilio.js — Twilio WhatsApp API wrapper
const twilio = require('twilio');

function getClient() {
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

const FROM = process.env.TWILIO_WHATSAPP_NUMBER; // whatsapp:+14155238886

// Send a plain text message
async function sendText(phone, message) {
  const to = phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`;
  return getClient().messages.create({ from: FROM, to, body: message });
}

// Twilio WhatsApp doesn't support interactive lists like WATI,
// so we format options as numbered text (works just as well)
async function sendInteractiveList(phone, body, buttonText, sections) {
  let text = body + '\n\n';
  let i = 1;
  for (const section of sections) {
    for (const row of section.rows || []) {
      text += `${i}️⃣  ${row.title}\n`;
      i++;
    }
  }
  return sendText(phone, text.trim());
}

async function sendButtons(phone, body, buttons) {
  let text = body + '\n\n';
  buttons.forEach((b, i) => { text += `${i + 1}️⃣  ${b}\n`; });
  return sendText(phone, text.trim());
}

module.exports = { sendText, sendInteractiveList, sendButtons };