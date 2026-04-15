const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const db = require('../database/init');
const { JWT_SECRET } = require('../middleware/auth');

// ─────────────────────────── REGISTER ─────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });

    const existing = await db.getAsync('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing)
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });

    const hash = bcrypt.hashSync(password, 10);
    const result = await db.runAsync(
      'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hash, phone || null, 'user']
    );

    const user = await db.getAsync(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [result.lastID]
    );
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET, { expiresIn: '7d' }
    );

    // Welcome notification
    await db.runAsync(
      'INSERT INTO notifications (user_id, message, type) VALUES (?, ?, ?)',
      [user.id, `Welcome to LoanApp, ${user.name}! You can now apply for a loan.`, 'info']
    );

    res.status(201).json({ success: true, message: 'Account created successfully.', token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// ─────────────────────────── LOGIN ────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const user = await db.getAsync('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user)
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid)
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET, { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// ─────────────────────────── GET ME ───────────────────────────────────────
router.get('/me', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const user = await db.getAsync(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────── FORGOT PASSWORD ──────────────────────────────
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await db.getAsync('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    // Always return success to prevent email enumeration
    res.json({ success: true, message: 'If that email exists, a password reset link has been sent to it.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error processing request.' });
  }
});

module.exports = router;
