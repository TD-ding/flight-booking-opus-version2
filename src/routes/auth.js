const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, save, genId } = require('../store');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register - create a regular user account
router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  if (String(username).length < 3 || String(password).length < 6) {
    return res.status(400).json({
      error: 'Username must be >= 3 chars and password >= 6 chars',
    });
  }

  const db = getDb();
  const exists = db.users.find((u) => u.username === username);
  if (exists) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: genId('u'),
    username,
    passwordHash,
    role: 'user',
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  save();

  const token = signToken(user);
  res.status(201).json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

// POST /api/auth/login - authenticate any user (admin or regular)
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = getDb();
  const user = db.users.find((u) => u.username === username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

// GET /api/auth/me - return the current user profile
router.get('/me', authenticate, (req, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ user: { id: user.id, username: user.username, role: user.role } });
});

module.exports = router;
