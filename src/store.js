const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

let db = { users: [], flights: [], orders: [] };

function load() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    db = JSON.parse(raw);
    if (!db.users) db.users = [];
    if (!db.flights) db.flights = [];
    if (!db.orders) db.orders = [];
  } catch (err) {
    console.error('Failed to load db.json, starting empty:', err.message);
    db = { users: [], flights: [], orders: [] };
  }
}

let saveTimer = null;
function save() {
  // Debounce writes to avoid hammering the disk on bursts of changes.
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), (err) => {
      if (err) console.error('Failed to save db.json:', err.message);
    });
  }, 50);
}

function saveSync() {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function getDb() {
  return db;
}

// Simple id generator: prefix + timestamp + random suffix.
function genId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

load();

module.exports = { getDb, save, saveSync, genId, load };
