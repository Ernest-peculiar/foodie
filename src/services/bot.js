// src/services/bot.js — Core conversation state machine
const wati = require('./twilio');
const claudeAI = require('./claude');
const db = require('../database');

// ── Flow steps ───────────────────────────────────────────────────────────────
const STEPS = {
  IDLE: 'IDLE',
  ASK_LAST_MEAL: 'ASK_LAST_MEAL',
  ASK_MOOD: 'ASK_MOOD',
  ASK_WEIGHT: 'ASK_WEIGHT',
  ASK_GOAL: 'ASK_GOAL',
  ASK_SPICE: 'ASK_SPICE',
  SHOWING_RECS: 'SHOWING_RECS',
  SHOWING_VENDORS: 'SHOWING_VENDORS',
  MEAL_PLAN_UPSELL: 'MEAL_PLAN_UPSELL',
};

// ── Main handler ─────────────────────────────────────────────────────────────
async function handleMessage(phone, messageText, waName) {
  const text = (messageText || '').trim().toLowerCase();
  const session = db.getSession(phone);
  db.logMessage(phone, 'inbound', messageText);

  // Save name from WhatsApp profile on first contact
  if (waName && !session.name) db.setUserName(phone, waName);

  // Global commands (work from any state)
  if (['hi', 'hello', 'start', 'hey', 'menu', 'restart'].includes(text)) {
    return sendWelcome(phone, session.name || waName);
  }
  if (text === 'plan' || text === '5' || text.includes('meal plan')) {
    return handleMealPlan(phone, session);
  }
  if (text === 'vendors' || text === '4') {
    return sendVendors(phone, session.data);
  }

  // Route by step
  switch (session.step) {
    case STEPS.IDLE:
      if (isHungryTrigger(text)) return startFlow(phone, session);
      return sendWelcome(phone, session.name);

    case STEPS.ASK_LAST_MEAL:
      return handleLastMeal(phone, session, messageText);

    case STEPS.ASK_MOOD:
      return handleMood(phone, session, text);

    case STEPS.ASK_WEIGHT:
      return handleWeight(phone, session, text);

    case STEPS.ASK_GOAL:
      return handleGoal(phone, session, text);

    case STEPS.ASK_SPICE:
      return handleSpice(phone, session, text);

    case STEPS.SHOWING_RECS:
    case STEPS.SHOWING_VENDORS:
      return handlePostRec(phone, session, text);

    default:
      if (isHungryTrigger(text)) return startFlow(phone, session);
      return sendWelcome(phone, session.name);
  }
}

// ── Trigger detection ────────────────────────────────────────────────────────
function isHungryTrigger(text) {
  const triggers = ['hungry', 'eat', 'food', 'hunger', 'what should i eat', 'what to eat', 'meal', '1'];
  return triggers.some(t => text.includes(t));
}

// ── Flow functions ────────────────────────────────────────────────────────────
async function sendWelcome(phone, name) {
  const firstName = (name || 'friend').split(' ')[0];
  const msg = `👋 Hey ${firstName}! I'm *Foodie* 🍛

I help you decide what to eat, discover new Nigerian meals, and find great food vendors near you.

Reply with one of these:
1️⃣  *I'm hungry* — get personalized meal picks
2️⃣  *Meal plan* — get a 5-day plan (Premium)
3️⃣  *Vendors* — see food vendors near you
4️⃣  *Help* — see all commands`;

  await wati.sendText(phone, msg);
  db.updateSession(phone, STEPS.IDLE, {});
}

async function startFlow(phone, session) {
  db.logEvent('new_flow', phone);
  const firstName = (session.name || 'friend').split(' ')[0];
  await wati.sendText(phone, `Nice one ${firstName}! Let me help you decide 🤔\n\n*What did you last eat?*\n_(Just type it, e.g. rice, bread, nothing yet, etc.)_`);
  db.updateSession(phone, STEPS.ASK_LAST_MEAL, {});
}

async function handleLastMeal(phone, session, text) {
  const data = { ...session.data, lastMeal: text };
  await wati.sendText(phone, `Got it! You had *${text}* 👍\n\n*What are you in the mood for?*\n\n1️⃣  Something light & healthy\n2️⃣  Heavy and filling\n3️⃣  Something quick and affordable\n4️⃣  Surprise me!`);
  db.updateSession(phone, STEPS.ASK_MOOD, data);
}

async function handleMood(phone, session, text) {
  const moods = { '1': 'light and healthy', '2': 'heavy and filling', '3': 'quick and affordable', '4': 'surprise me' };
  const mood = moods[text] || text;
  const data = { ...session.data, mood };

  await wati.sendText(phone, `${getMoodEmoji(text)} *${mood}* — good choice!\n\n*Any health goals I should factor in?*\n\n1️⃣  I'm trying to lose weight\n2️⃣  I'm building muscle / gaining weight\n3️⃣  I just want to eat better\n4️⃣  No goals — I'm just hungry! 😄`);
  db.updateSession(phone, STEPS.ASK_GOAL, data);
}

async function handleWeight(phone, session, text) {
  const weights = { '1': 'light', '2': 'heavy', '3': 'moderate' };
  const data = { ...session.data, weight: weights[text] || text };
  await wati.sendText(phone, `*Spice preference?*\n\n1️⃣  Mild (no pepper wahala 😅)\n2️⃣  Medium (a little heat)\n3️⃣  Spicy (pepper lover! 🌶️)`);
  db.updateSession(phone, STEPS.ASK_SPICE, data);
}

async function handleGoal(phone, session, text) {
  const goals = { '1': 'weight_loss', '2': 'muscle_gain', '3': 'balanced', '4': 'none' };
  const goal = goals[text] || 'balanced';
  const data = { ...session.data, goal };

  await wati.sendText(phone, `Noted! *Spice level?*\n\n1️⃣  Mild — easy on the pepper\n2️⃣  Medium — a bit of heat\n3️⃣  Spicy — I love pepper! 🌶️`);
  db.updateSession(phone, STEPS.ASK_SPICE, data);
}

async function handleSpice(phone, session, text) {
  const spices = { '1': 'mild', '2': 'medium', '3': 'spicy' };
  const spice = spices[text] || 'medium';
  const data = { ...session.data, spice, name: session.name };

  await wati.sendText(phone, `⏳ One sec, let me find the perfect meals for you...`);

  try {
    const allMeals = db.getAllMeals();
    const result = await claudeAI.getRecommendations(data, allMeals);
    const meals = db.getMealsByIds(result.meal_ids);

    // Format meal cards
    let mealsText = `${result.greeting}\n\n*Here are your picks:*\n\n`;
    meals.forEach((m, i) => {
      mealsText += `${['🥘','🍲','🥗'][i] || '🍽️'} *${m.name}*\n`;
      mealsText += `   ${m.description}\n`;
      mealsText += `   📊 ${m.calories_approx} kcal · ${m.protein_g}g protein\n`;
      mealsText += `   🏷️ ${m.tags.slice(0,3).join(' · ')}\n\n`;
    });

    if (result.reasoning) mealsText += `💡 _${result.reasoning}_\n\n`;
    if (result.tip) mealsText += `🌟 *Tip:* ${result.tip}\n\n`;

    await wati.sendText(phone, mealsText.trim());

    // Find vendors
    const vendors = db.getVendorsForMeals(result.meal_ids, 'Enugu');
    if (vendors.length) {
      let vendorText = `🏪 *Food vendors near you selling these meals:*\n\n`;
      vendors.forEach((v, i) => {
        const tier = v.subscription_tier === 'sponsored' ? '⭐ Sponsored · ' : '';
        vendorText += `${i + 1}. *${v.name}*\n`;
        vendorText += `   📍 ${v.address}\n`;
        vendorText += `   ⭐ ${v.rating}/5 (${v.review_count} reviews)\n`;
        vendorText += `   🕐 ${v.opening_time} – ${v.closing_time}\n`;
        if (v.delivery_available) vendorText += `   🛵 Delivery available\n`;
        if (v.whatsapp) vendorText += `   📲 wa.me/${v.whatsapp.replace('+', '')}\n`;
        vendorText += '\n';
      });
      await wati.sendText(phone, vendorText.trim());
    }

    await wati.sendText(phone, `What would you like to do next?\n\n1️⃣  Get different meal suggestions\n2️⃣  See more vendors\n3️⃣  Get a 5-day meal plan (Premium)\n4️⃣  Start over`);

    db.logEvent('recommendation', phone, { meal_ids: result.meal_ids, goal: data.goal });
    db.updateSession(phone, STEPS.SHOWING_RECS, { ...data, lastMealIds: result.meal_ids });

  } catch (err) {
    console.error('AI recommendation error:', err);
    await wati.sendText(phone, `Sorry, I had a small issue getting your recommendations 😅\nPlease reply *hungry* to try again!`);
    db.updateSession(phone, STEPS.IDLE, {});
  }
}

async function handlePostRec(phone, session, text) {
  if (text === '1' || text.includes('different') || text.includes('another')) {
    return startFlow(phone, session);
  }
  if (text === '2' || text.includes('vendor')) {
    return sendVendors(phone, session.data);
  }
  if (text === '3' || text.includes('plan')) {
    return handleMealPlan(phone, session);
  }
  if (text === '4' || text.includes('start over') || text.includes('restart')) {
    return sendWelcome(phone, session.name);
  }
  // Default: re-prompt
  await wati.sendText(phone, `Reply:\n1 - Different suggestions\n2 - See vendors\n3 - Meal plan\n4 - Start over`);
}

async function sendVendors(phone, data) {
  const mealIds = data?.lastMealIds || [1, 6, 9];
  const vendors = db.getVendorsForMeals(mealIds, 'Enugu');
  if (!vendors.length) {
    await wati.sendText(phone, `No vendors found in your area yet. We're expanding soon! 🚀`);
    return;
  }
  let text = `🏪 *Top Food Vendors Near You*\n\n`;
  vendors.forEach((v, i) => {
    text += `${i+1}. *${v.name}*\n   📍 ${v.address}\n   ⭐ ${v.rating}/5 · ${v.opening_time}–${v.closing_time}\n`;
    if (v.delivery_available) text += `   🛵 Delivery available\n`;
    text += '\n';
  });
  await wati.sendText(phone, text.trim());
  db.logEvent('vendor_view', phone);
}

async function handleMealPlan(phone, session) {
  const isPremium = session.is_premium;

  if (!isPremium) {
    await wati.sendText(phone, `🌟 *Foodie Premium — 5-Day Meal Plan*\n\nGet a personalized weekly meal plan based on your health goals!\n\n✅ Tailored to your goal (weight loss, muscle gain, balanced)\n✅ All Nigerian meals you love\n✅ New plan every week\n✅ Nutrition breakdown included\n\n💰 *₦1,500/month* — Cancel anytime\n\nTo subscribe, contact us:\n📲 wa.me/${process.env.ADMIN_WHATSAPP || '2348000000000'}\n\nOr reply *DEMO PLAN* to see a sample plan!`);
    db.logEvent('meal_plan_upsell', phone);
    return;
  }

  await wati.sendText(phone, `⏳ Building your personalized 5-day plan...`);
  try {
    const allMeals = db.getAllMeals();
    const plan = await claudeAI.getMealPlan(session.data || {}, allMeals);
    let text = `📋 *Your 5-Day Meal Plan*\n\n${plan.intro}\n\n`;
    plan.days.forEach(d => {
      text += `*${d.day}*\n`;
      text += `   🌅 Breakfast: ${d.breakfast.name}\n`;
      text += `   ☀️ Lunch: ${d.lunch.name}\n`;
      text += `   🌙 Dinner: ${d.dinner.name}\n\n`;
    });
    if (plan.tip) text += `💡 *Tip:* ${plan.tip}`;
    await wati.sendText(phone, text);
    db.logEvent('meal_plan_generated', phone);
  } catch (err) {
    console.error('Meal plan error:', err);
    await wati.sendText(phone, `Sorry, couldn't generate your plan right now. Please try again in a moment!`);
  }
}

function getMoodEmoji(key) {
  return { '1': '🥗', '2': '🍖', '3': '⚡', '4': '✨' }[key] || '👍';
}

module.exports = { handleMessage };
