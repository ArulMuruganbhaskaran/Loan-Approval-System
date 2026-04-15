require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static frontend files (HTML, CSS, JS, images, etc.)
app.use(express.static(path.join(__dirname, 'public')));

// Serve uploads (documents)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/chat', require('./routes/chat'));

// Mock govt test IDs endpoint (for demo)
app.get('/api/demo/test-ids', (req, res) => {
  const { getTestIds } = require('./database/govt-mock');
  res.json({ success: true, test_ids: getTestIds() });
});

// Fallback: for non-API routes that don't match a static file, serve index.html
// NOTE: static files (.html pages like apply.html, dashboard.html, auth.html)
// are already served directly by express.static above — this only fires
// for routes that have no matching file in /public.
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API route not found.' });
  }

  // If the path has a file extension (e.g. .html, .css, .js), don't override it —
  // let express.static handle it (or return 404 if genuinely missing).
  const ext = path.extname(req.path);
  if (ext && ext !== '') {
    return res.status(404).send('File not found.');
  }

  // For clean URL routes (no extension), serve the landing page
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║   🏦 Loan Approval System Running         ║
║   URL: http://localhost:${PORT}              ║
║   Admin: admin@loanapp.com / admin123     ║
╚═══════════════════════════════════════════╝
  `);
});

module.exports = app;
