const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'loan_system.db');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) { console.error('DB open error:', err); process.exit(1); }
  console.log('✅ Connected to SQLite database');
});

// Promisify helpers
db.runAsync = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.run(sql, params, function (err) { err ? reject(err) : resolve(this); })
  );

db.getAsync = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.get(sql, params, (err, row) => { err ? reject(err) : resolve(row); })
  );

db.allAsync = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.all(sql, params, (err, rows) => { err ? reject(err) : resolve(rows); })
  );

// --------------- SCHEMA ---------------
const SCHEMA = `
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT,
  role TEXT DEFAULT 'user' CHECK(role IN ('user','admin')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS loan_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  purpose TEXT NOT NULL,
  tenure INTEGER NOT NULL,
  annual_income REAL NOT NULL,
  monthly_income REAL NOT NULL,
  employment_type TEXT NOT NULL,
  credit_score INTEGER NOT NULL,
  existing_loans INTEGER DEFAULT 0,
  age INTEGER NOT NULL,
  id_number TEXT NOT NULL,
  address TEXT,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending','under_review','approved','rejected')),
  system_suggestion TEXT DEFAULT 'evaluating',
  admin_decision TEXT,
  admin_notes TEXT,
  admin_reviewed_by INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL,
  doc_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loan_id) REFERENCES loan_applications(id)
);

CREATE TABLE IF NOT EXISTS rule_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL,
  rule_name TEXT NOT NULL,
  passed INTEGER NOT NULL,
  score REAL,
  threshold REAL,
  details TEXT,
  evaluated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loan_id) REFERENCES loan_applications(id)
);

CREATE TABLE IF NOT EXISTS verification_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL,
  id_number TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  govt_ref_id TEXT,
  citizen_name TEXT,
  details TEXT,
  verified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loan_id) REFERENCES loan_applications(id)
);

CREATE TABLE IF NOT EXISTS loan_calculations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL UNIQUE,
  principal REAL NOT NULL,
  interest_rate REAL NOT NULL,
  tenure_months INTEGER NOT NULL,
  emi REAL NOT NULL,
  total_payment REAL NOT NULL,
  total_interest REAL NOT NULL,
  calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loan_id) REFERENCES loan_applications(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  loan_id INTEGER,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info' CHECK(type IN ('info','success','warning','error')),
  read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`;

async function initializeDatabase() {
  // Run schema statements one by one (sqlite3 doesn't support multiple in exec reliably)
  const statements = SCHEMA.split(';').map(s => s.trim()).filter(s => s.length > 0);
  for (const stmt of statements) {
    await db.runAsync(stmt);
  }

  // Seed default admin
  const admin = await db.getAsync('SELECT id FROM users WHERE email = ?', ['admin@loanapp.com']);
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    await db.runAsync(
      'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      ['System Admin', 'admin@loanapp.com', hash, '9000000000', 'admin']
    );
    console.log('✅ Default admin seeded: admin@loanapp.com / admin123');
  }

  console.log('✅ Database initialized successfully');
}

// Initialize and export
initializeDatabase().catch(err => {
  console.error('❌ DB init failed:', err);
  process.exit(1);
});

module.exports = db;
