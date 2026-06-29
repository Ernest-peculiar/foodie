// scripts/seed.js — Populate the database with initial Nigerian meals & sample vendors
require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || './data/foodie.db';
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS meals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    weight TEXT,
    health_profile TEXT,
    spice_level TEXT,
    calories_approx INTEGER,
    protein_g INTEGER,
    carbs_g INTEGER,
    good_for TEXT,
    region TEXT,
    tags TEXT,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    address TEXT,
    city TEXT DEFAULT 'Enugu',
    state TEXT DEFAULT 'Enugu',
    phone TEXT,
    whatsapp TEXT,
    latitude REAL,
    longitude REAL,
    opening_time TEXT DEFAULT '07:00',
    closing_time TEXT DEFAULT '21:00',
    rating REAL DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    meals_served TEXT,
    delivery_available INTEGER DEFAULT 0,
    subscription_tier TEXT DEFAULT 'basic',
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL UNIQUE,
    name TEXT,
    step TEXT DEFAULT 'IDLE',
    data TEXT DEFAULT '{}',
    last_active TEXT DEFAULT (datetime('now')),
    message_count INTEGER DEFAULT 0,
    is_premium INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    direction TEXT,
    message TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event TEXT,
    phone TEXT,
    metadata TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

const meals = [
  { name: 'Akara & Ogi', description: 'Crispy bean fritters with smooth fermented corn porridge', category: 'breakfast', weight: 'light', health_profile: 'healthy', spice_level: 'mild', calories_approx: 310, protein_g: 14, carbs_g: 45, good_for: ['weight_loss','balanced'], region: 'pan-nigerian', tags: ['street food','classic','affordable'] },
  { name: 'Moi Moi & Pap', description: 'Steamed bean pudding with corn porridge — high protein, low fat', category: 'breakfast', weight: 'light', health_profile: 'healthy', spice_level: 'mild', calories_approx: 280, protein_g: 18, carbs_g: 38, good_for: ['weight_loss','muscle_gain','balanced'], region: 'pan-nigerian', tags: ['high-protein','affordable','filling'] },
  { name: 'Bread & Egg Sauce', description: 'Sliced bread with spiced tomato-egg sauce', category: 'breakfast', weight: 'light', health_profile: 'balanced', spice_level: 'mild', calories_approx: 350, protein_g: 12, carbs_g: 48, good_for: ['balanced'], region: 'pan-nigerian', tags: ['quick','affordable'] },
  { name: 'Yam & Egg Sauce', description: 'Boiled or fried yam with tomato egg sauce', category: 'breakfast', weight: 'heavy', health_profile: 'balanced', spice_level: 'medium', calories_approx: 480, protein_g: 15, carbs_g: 72, good_for: ['muscle_gain','balanced'], region: 'pan-nigerian', tags: ['filling','classic'] },
  { name: 'Oats & Plantain', description: 'Oatmeal cooked with diced ripe plantain and cinnamon', category: 'breakfast', weight: 'light', health_profile: 'healthy', spice_level: 'mild', calories_approx: 290, protein_g: 8, carbs_g: 54, good_for: ['weight_loss','balanced'], region: 'pan-nigerian', tags: ['healthy','modern','filling'] },
  { name: 'Egusi Soup & Pounded Yam', description: 'Rich melon seed soup with smooth pounded yam', category: 'lunch', weight: 'heavy', health_profile: 'indulgent', spice_level: 'medium', calories_approx: 620, protein_g: 22, carbs_g: 68, good_for: ['muscle_gain','balanced'], region: 'pan-nigerian', tags: ['classic','filling','swallow'] },
  { name: 'Ofe Onugbu & Fufu', description: 'Bitter leaf soup with smooth fufu', category: 'lunch', weight: 'heavy', health_profile: 'balanced', spice_level: 'spicy', calories_approx: 580, protein_g: 20, carbs_g: 62, good_for: ['muscle_gain'], region: 'igbo', tags: ['igbo','traditional','swallow'] },
  { name: 'Afang Soup & Eba', description: 'Wild herb soup with stockfish and assorted meat, served with eba', category: 'lunch', weight: 'heavy', health_profile: 'balanced', spice_level: 'spicy', calories_approx: 540, protein_g: 25, carbs_g: 55, good_for: ['muscle_gain','balanced'], region: 'igbo', tags: ['igbo','traditional','swallow'] },
  { name: 'Jollof Rice & Chicken', description: 'Smoky Nigerian jollof with grilled chicken', category: 'lunch', weight: 'heavy', health_profile: 'indulgent', spice_level: 'medium', calories_approx: 610, protein_g: 28, carbs_g: 72, good_for: ['muscle_gain'], region: 'pan-nigerian', tags: ['party food','classic','rice'] },
  { name: 'Yam Porridge (Asaro)', description: 'Creamy one-pot yam with palm oil, pepper, and crayfish', category: 'lunch', weight: 'heavy', health_profile: 'balanced', spice_level: 'medium', calories_approx: 420, protein_g: 8, carbs_g: 70, good_for: ['balanced','weight_loss'], region: 'pan-nigerian', tags: ['comfort food','one-pot','filling'] },
  { name: 'Vegetable Soup & Yam', description: 'Light mixed vegetable soup with boiled yam', category: 'lunch', weight: 'light', health_profile: 'healthy', spice_level: 'medium', calories_approx: 350, protein_g: 10, carbs_g: 52, good_for: ['weight_loss','balanced'], region: 'pan-nigerian', tags: ['healthy','light','clean eating'] },
  { name: 'Banga Soup & Starch', description: 'Palm nut soup with Niger Delta spices and starch', category: 'lunch', weight: 'heavy', health_profile: 'indulgent', spice_level: 'spicy', calories_approx: 590, protein_g: 18, carbs_g: 60, good_for: ['muscle_gain'], region: 'igbo', tags: ['delta','traditional','swallow'] },
  { name: 'Pepper Soup', description: 'Light fiery broth with catfish or goat meat and aromatic spices', category: 'dinner', weight: 'light', health_profile: 'healthy', spice_level: 'spicy', calories_approx: 220, protein_g: 24, carbs_g: 6, good_for: ['weight_loss','balanced'], region: 'pan-nigerian', tags: ['light','spicy','high-protein','soup'] },
  { name: 'Ofe Akwu & Rice', description: 'Palm nut stew served over plain rice', category: 'dinner', weight: 'heavy', health_profile: 'balanced', spice_level: 'medium', calories_approx: 520, protein_g: 16, carbs_g: 65, good_for: ['balanced'], region: 'igbo', tags: ['igbo','classic','rice'] },
  { name: 'Oha Soup & Fufu', description: 'Ora leaf soup with cocoyam thickener', category: 'dinner', weight: 'heavy', health_profile: 'balanced', spice_level: 'medium', calories_approx: 560, protein_g: 21, carbs_g: 58, good_for: ['balanced','muscle_gain'], region: 'igbo', tags: ['igbo','traditional','swallow'] },
  { name: 'Fried Rice & Coleslaw', description: 'Nigerian fried rice with mixed vegetables and liver', category: 'dinner', weight: 'heavy', health_profile: 'indulgent', spice_level: 'mild', calories_approx: 580, protein_g: 18, carbs_g: 76, good_for: ['balanced'], region: 'pan-nigerian', tags: ['party food','rice','occasion'] },
  { name: 'Roasted Plantain & Fish', description: 'Boli with grilled catfish — the ultimate street combo', category: 'snack', weight: 'light', health_profile: 'healthy', spice_level: 'medium', calories_approx: 390, protein_g: 20, carbs_g: 50, good_for: ['weight_loss','balanced'], region: 'pan-nigerian', tags: ['street food','affordable','quick'] },
  { name: 'Suya', description: 'Spiced grilled beef skewers with onion and tomato', category: 'snack', weight: 'light', health_profile: 'healthy', spice_level: 'spicy', calories_approx: 310, protein_g: 28, carbs_g: 8, good_for: ['muscle_gain','weight_loss'], region: 'hausa', tags: ['street food','high-protein','spicy'] },
  { name: 'Nkwobi', description: 'Cow foot in spiced palm oil sauce', category: 'snack', weight: 'light', health_profile: 'indulgent', spice_level: 'spicy', calories_approx: 460, protein_g: 22, carbs_g: 10, good_for: ['muscle_gain'], region: 'igbo', tags: ['igbo','evening snack','bold'] },
  { name: 'Chin Chin', description: 'Crunchy fried dough snack, lightly sweetened', category: 'snack', weight: 'light', health_profile: 'indulgent', spice_level: 'mild', calories_approx: 280, protein_g: 4, carbs_g: 42, good_for: ['balanced'], region: 'pan-nigerian', tags: ['snack','sweet','quick'] },
];

const insertMeal = db.prepare(`INSERT OR IGNORE INTO meals (name,description,category,weight,health_profile,spice_level,calories_approx,protein_g,carbs_g,good_for,region,tags) VALUES (@name,@description,@category,@weight,@health_profile,@spice_level,@calories_approx,@protein_g,@carbs_g,@good_for,@region,@tags)`);
db.transaction(() => { for (const m of meals) insertMeal.run({ ...m, good_for: JSON.stringify(m.good_for), tags: JSON.stringify(m.tags) }); })();

const vendors = [
  { name: "Mama Ngozi's Kitchen", description: 'Home-style Igbo cooking, the real deal', address: '12 Ogui Road, Enugu', city: 'Enugu', phone: '+2348012345678', whatsapp: '+2348012345678', latitude: 6.4510, longitude: 7.5248, opening_time: '07:00', closing_time: '21:00', rating: 4.8, review_count: 124, meals_served: JSON.stringify([1,2,6,7,14,15]), delivery_available: 1, subscription_tier: 'premium' },
  { name: 'Taste of Enugu', description: 'Wide variety of Nigerian classics', address: '5 Independence Layout, Enugu', city: 'Enugu', phone: '+2348023456789', whatsapp: '+2348023456789', latitude: 6.4621, longitude: 7.5108, opening_time: '08:00', closing_time: '20:00', rating: 4.5, review_count: 89, meals_served: JSON.stringify([5,9,10,12,14]), delivery_available: 0, subscription_tier: 'basic' },
  { name: 'Nka Food Hub', description: 'Fast service, fresh meals daily', address: 'Trans-Ekulu Market Road, Enugu', city: 'Enugu', phone: '+2348034567890', whatsapp: '+2348034567890', latitude: 6.4388, longitude: 7.5362, opening_time: '06:30', closing_time: '22:00', rating: 4.7, review_count: 203, meals_served: JSON.stringify([1,2,3,6,9,11,17]), delivery_available: 1, subscription_tier: 'sponsored' },
  { name: 'Nnenna Canteen', description: 'Traditional soups and swallows since 2005', address: 'New Haven, Enugu', city: 'Enugu', phone: '+2348045678901', whatsapp: '+2348045678901', latitude: 6.4700, longitude: 7.5190, opening_time: '09:00', closing_time: '20:00', rating: 4.4, review_count: 67, meals_served: JSON.stringify([6,7,8,13,14,15]), delivery_available: 0, subscription_tier: 'basic' },
  { name: 'Street Bites Enugu', description: 'Best boli, suya and street food in the state', address: 'Coal Camp Area, Enugu', city: 'Enugu', phone: '+2348056789012', whatsapp: '+2348056789012', latitude: 6.4455, longitude: 7.5022, opening_time: '15:00', closing_time: '23:00', rating: 4.9, review_count: 312, meals_served: JSON.stringify([17,18,19]), delivery_available: 0, subscription_tier: 'sponsored' },
];

const insertVendor = db.prepare(`INSERT OR IGNORE INTO vendors (name,description,address,city,phone,whatsapp,latitude,longitude,opening_time,closing_time,rating,review_count,meals_served,delivery_available,subscription_tier) VALUES (@name,@description,@address,@city,@phone,@whatsapp,@latitude,@longitude,@opening_time,@closing_time,@rating,@review_count,@meals_served,@delivery_available,@subscription_tier)`);
db.transaction(() => { for (const v of vendors) insertVendor.run(v); })();

console.log('✅ Database seeded!');
console.log(`   Meals: ${db.prepare('SELECT COUNT(*) as c FROM meals').get().c}`);
console.log(`   Vendors: ${db.prepare('SELECT COUNT(*) as c FROM vendors').get().c}`);
db.close();
