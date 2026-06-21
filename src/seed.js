// One-time seed: ensures an admin account exists with a known password.
// Run with: node src/seed.js
const bcrypt = require('bcryptjs');
const { getDb, saveSync, genId } = require('./store');

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const db = getDb();
const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);

let admin = db.users.find((u) => u.username === ADMIN_USERNAME);
if (admin) {
  admin.passwordHash = hash;
  admin.role = 'admin';
  console.log(`Updated admin password for "${ADMIN_USERNAME}".`);
} else {
  admin = {
    id: genId('u'),
    username: ADMIN_USERNAME,
    passwordHash: hash,
    role: 'admin',
    createdAt: new Date().toISOString(),
  };
  db.users.push(admin);
  console.log(`Created admin user "${ADMIN_USERNAME}".`);
}

saveSync();
console.log(`Admin login -> username: ${ADMIN_USERNAME}, password: ${ADMIN_PASSWORD}`);
