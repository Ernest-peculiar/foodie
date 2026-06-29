// src/services/claude.js — Claude AI integration for smart meal recommendations
const Anthropic = require('@anthropic-ai/sdk');

let client;
function getClient() {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

const SYSTEM_PROMPT = `You are Foodie, a friendly Nigerian food advisor who helps people decide what to eat.
You know deeply about Nigerian cuisine — Igbo, Yoruba, Hausa, Niger Delta, and pan-Nigerian dishes.
Your personality: warm, relatable, slightly playful — like a knowledgeable older sibling who loves food.
You receive user food preferences and return ONLY valid JSON. No prose, no markdown fences, just the JSON object.

JSON format:
{
  "greeting": "Short warm personalized response, max 2 sentences, WhatsApp-friendly with 1-2 emojis",
  "meal_ids": [2-3 integer IDs from the meals list],
  "reasoning": "One sentence explaining the picks",
  "tip": "One practical food or health tip relevant to their goal"
}

Rules:
- Never recommend what they just ate
- weight_loss goal: prefer meals under 400 kcal
- muscle_gain goal: prefer meals with protein_g above 18
- Match their light/heavy preference
- Be culturally authentic — real Nigerian meals only`;

async function getRecommendations(userProfile, allMeals) {
  const mealsContext = allMeals.map(m =>
    `ID:${m.id} | ${m.name} | ${m.category} | ${m.weight} | ${m.health_profile} | ${m.calories_approx}kcal | ${m.protein_g}g protein | good_for:${m.good_for.join(',')} | region:${m.region}`
  ).join('\n');

  const userMessage = `User profile:
- Name: ${userProfile.name || 'friend'}
- Last meal: ${userProfile.lastMeal || 'not specified'}
- Mood: ${userProfile.mood || 'not specified'}
- Weight preference: ${userProfile.weight || 'not specified'}
- Health goal: ${userProfile.goal || 'balanced'}
- Spice preference: ${userProfile.spice || 'medium'}

Available meals:
${mealsContext}

Return best 2-3 meal recommendations as JSON only.`;

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0].text.trim().replace(/```json|```/g, '').trim();
  return JSON.parse(text);
}

async function getMealPlan(userProfile, allMeals) {
  const mealsContext = allMeals.map(m =>
    `ID:${m.id} | ${m.name} | ${m.category} | ${m.calories_approx}kcal | good_for:${m.good_for.join(',')}`
  ).join('\n');

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [{
      role: 'user',
      content: `Create a 5-day Nigerian meal plan for goal: ${userProfile.goal || 'balanced eating'}.
Only use meals from the list below. Return ONLY valid JSON:
{
  "intro": "Short warm intro, 1 sentence",
  "days": [
    { "day": "Monday", "breakfast": {"meal_id": 1, "name": "..."}, "lunch": {"meal_id": 6, "name": "..."}, "dinner": {"meal_id": 13, "name": "..."} }
  ],
  "tip": "One overall health tip"
}

Available meals:\n${mealsContext}`
    }],
  });

  const text = response.content[0].text.trim().replace(/```json|```/g, '').trim();
  return JSON.parse(text);
}

module.exports = { getRecommendations, getMealPlan };
