// src/services/wati.js — WATI WhatsApp API wrapper
const axios = require('axios');

function getHeaders() {
  return {
    'Authorization': `Bearer ${process.env.WATI_ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

function getBaseUrl() {
  return process.env.WATI_API_ENDPOINT;
}

// Send a plain text message
async function sendText(phone, message) {
  const url = `${getBaseUrl()}/api/v1/sendSessionMessage/${phone}`;
  const resp = await axios.post(url, { messageText: message }, { headers: getHeaders() });
  return resp.data;
}

// Send interactive list message (for menus with options)
async function sendInteractiveList(phone, body, buttonText, sections) {
  const url = `${getBaseUrl()}/api/v1/sendInteractiveListMessage`;
  const payload = {
    whatsappNumber: phone,
    header: '',
    body,
    footer: 'Powered by Foodie 🍛',
    buttonText,
    sections,
  };
  const resp = await axios.post(url, payload, { headers: getHeaders() });
  return resp.data;
}

// Send interactive button message (for simple choices up to 3 buttons)
async function sendButtons(phone, body, buttons) {
  const url = `${getBaseUrl()}/api/v1/sendInteractiveButtonsMessage`;
  const payload = {
    whatsappNumber: phone,
    body,
    footer: 'Powered by Foodie 🍛',
    buttons: buttons.map((b, i) => ({ id: `btn_${i}`, title: b })),
  };
  const resp = await axios.post(url, payload, { headers: getHeaders() });
  return resp.data;
}

module.exports = { sendText, sendInteractiveList, sendButtons };
