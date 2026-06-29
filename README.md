# 🍛 Foodie Bot — Nigerian Meal Recommendation WhatsApp Bot

A full-stack WhatsApp bot that helps Nigerians decide what to eat, powered by Claude AI and deployed via WATI.

---

## What's included

```
foodie-bot/
├── src/
│   ├── index.js              # Express server
│   ├── database.js           # SQLite helpers
│   ├── routes/
│   │   ├── webhook.js        # WATI webhook receiver
│   │   └── admin.js          # REST API for admin panel
│   └── services/
│       ├── bot.js            # Conversation state machine
│       ├── claude.js         # Claude AI meal recommendations
│       └── wati.js           # WATI WhatsApp API wrapper
├── admin/
│   └── public/
│       └── index.html        # Admin panel (vendors, meals, users, analytics)
├── scripts/
│   └── seed.js               # Database seeder (20 meals + 5 Enugu vendors)
├── data/                     # SQLite DB lives here (auto-created)
├── .env.example              # Copy to .env and fill in your keys
└── package.json
```

---

## Quick start

### 1. Install
```bash
cd foodie-bot
npm install
```

### 2. Configure
```bash
cp .env.example .env
# Edit .env and fill in:
# - ANTHROPIC_API_KEY
# - WATI_API_ENDPOINT
# - WATI_ACCESS_TOKEN
# - ADMIN_USERNAME / ADMIN_PASSWORD
```

### 3. Seed database
```bash
npm run seed
```

### 4. Start server
```bash
npm start          # production
npm run dev        # development (auto-reload)
```

Server starts on http://localhost:3000

### 5. Expose to internet (for WATI)

WATI needs a public HTTPS URL. Use ngrok for testing:
```bash
npx ngrok http 3000
# Copy the https URL, e.g. https://abc123.ngrok.io
```

### 6. Connect WATI
1. Log in to app.wati.io
2. Go to **Settings → Webhooks**
3. Set webhook URL to: `https://YOUR_URL/webhook`
4. Save and test

---

## Conversation flow

```
User: "I'm hungry"
Bot:  "What did you last eat?"
User: "Rice"
Bot:  "What are you in the mood for?" [1-4 options]
User: "1" (light & healthy)
Bot:  "Any health goals?" [1-4 options]
User: "1" (lose weight)
Bot:  "Spice level?" [1-3 options]
User: "2" (medium)
Bot:  → Claude AI picks best 2-3 meals → sends meal cards
Bot:  → Finds nearby vendors selling those meals → sends vendor cards
Bot:  "What next?" [suggest different/vendor/meal plan/restart]
```

---

## Admin Panel

Visit `http://localhost:3000/admin` and log in with your ADMIN_USERNAME/ADMIN_PASSWORD.

Features:
- **Dashboard** — live stats, recommendations chart, recent users
- **Vendors** — add/remove/manage food vendors; set subscription tiers
- **Meals** — manage the meal database; add new dishes
- **Users** — see all users; enable/disable premium
- **Analytics** — event breakdown and daily recommendation trends

---

## Revenue features

### Vendor tiers (set in admin panel)
| Tier | Placement | What to charge |
|------|-----------|----------------|
| Basic | Standard listing | Free or ₦2,000/month |
| Premium | Higher in results | ₦5,000/month |
| Sponsored | Always shown first | ₦15,000/month |

### Premium users (meal plans)
- Enable `is_premium` for a user in the admin panel
- They can then access the 5-day AI meal plan via "Meal plan" command
- Manual activation for now — add payment via Paystack/Flutterwave later

---

## Deploying to production

### Option 1: Railway (easiest)
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

### Option 2: Render
- Create new Web Service
- Connect GitHub repo
- Build command: `npm install && npm run seed`
- Start command: `npm start`
- Add environment variables from .env

### Option 3: VPS (DigitalOcean/Contabo)
```bash
# On server
git clone <your-repo>
cd foodie-bot
npm install
npm run seed
npm install -g pm2
pm2 start npm --name foodie-bot -- start
pm2 save
```

---

## Expanding beyond Enugu

1. Add vendors in new cities via admin panel
2. Update `DEFAULT_CITY` in .env or pass city per user
3. Consider adding a "What city are you in?" question to the bot flow

---

## Adding Paystack payments (future)

For premium subscriptions:
1. Create a Paystack payment link for ₦1,500/month
2. Use Paystack webhooks to call: `PUT /api/admin/users/:phone/premium` with `{is_premium: true}`
3. Users auto-upgrade after payment

