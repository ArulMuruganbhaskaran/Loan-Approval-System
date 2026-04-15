const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/init');
const { authenticateToken } = require('../middleware/auth');
const { evaluateRules } = require('../engine/rule-engine');
const { verifyApplicant } = require('../engine/verification');
const { calculateLoan } = require('../engine/calculator');

// Multer setup
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    ['.jpg', '.jpeg', '.png', '.pdf'].includes(ext) ? cb(null, true) : cb(new Error('Only JPG, PNG and PDF files allowed.'));
  }
});

// POST /api/loans — Submit application
router.post('/', authenticateToken, upload.fields([
  { name: 'id_proof', maxCount: 1 },
  { name: 'income_proof', maxCount: 1 },
  { name: 'address_proof', maxCount: 1 }
]), async (req, res) => {
  try {
    const { amount, purpose, tenure, annual_income, employment_type,
            credit_score, existing_loans, age, id_number, address } = req.body;

    if (!amount || !purpose || !tenure || !annual_income || !employment_type || !credit_score || !age || !id_number)
      return res.status(400).json({ success: false, message: 'All required fields must be filled.' });

    const numAmount = parseFloat(amount);
    const numTenure = parseInt(tenure);
    const numIncome = parseFloat(annual_income);
    const numCredit = parseInt(credit_score);
    const numExisting = parseInt(existing_loans || 0);
    const numAge = parseInt(age);
    const monthlyIncome = numIncome / 12;

    if (numAmount < 10000 || numAmount > 10000000)
      return res.status(400).json({ success: false, message: 'Loan amount must be between ₹10,000 and ₹1 Crore.' });
    if (numTenure < 6 || numTenure > 360)
      return res.status(400).json({ success: false, message: 'Tenure must be between 6 and 360 months.' });

    const result = await db.runAsync(`
      INSERT INTO loan_applications
      (user_id, amount, purpose, tenure, annual_income, monthly_income, employment_type,
       credit_score, existing_loans, age, id_number, address, status, system_suggestion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'evaluating')
    `, [req.user.id, numAmount, purpose, numTenure, numIncome, monthlyIncome,
        employment_type, numCredit, numExisting, numAge, id_number.toUpperCase(), address || '']);

    const loanId = result.lastID;

    // Save documents
    if (req.files) {
      for (const [fieldName, files] of Object.entries(req.files)) {
        for (const file of files) {
          await db.runAsync(
            'INSERT INTO documents (loan_id, doc_type, file_name, file_path) VALUES (?, ?, ?, ?)',
            [loanId, fieldName, file.originalname, file.filename]
          );
        }
      }
    }

    // Respond immediately, process async
    res.json({ success: true, message: 'Application submitted. Processing in progress...', loan_id: loanId });

    // Async background processing
    processApplication(loanId, {
      amount: numAmount, tenure: numTenure, monthly_income: monthlyIncome,
      annual_income: numIncome, credit_score: numCredit,
      existing_loans: numExisting, age: numAge, id_number
    }, req.user).catch(console.error);

  } catch (err) {
    console.error('Loan submit error:', err);
    if (!res.headersSent)
      res.status(500).json({ success: false, message: 'Server error submitting application.' });
  }
});

async function processApplication(loanId, data, user) {
  try {
    // Step 1: Government Verification
    const verification = await verifyApplicant(data.id_number, user.name);
    await db.runAsync(`
      INSERT INTO verification_results (loan_id, id_number, verified, govt_ref_id, citizen_name, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [loanId, data.id_number.toUpperCase(), verification.verified ? 1 : 0,
        verification.govt_ref_id || null, verification.citizen_name || null, verification.details]);

    // Step 2: Parallel Rule Engine
    const { results, system_suggestion, passed_count } = await evaluateRules(data, verification.verified);
    for (const rule of results) {
      await db.runAsync(
        'INSERT INTO rule_results (loan_id, rule_name, passed, score, threshold, details) VALUES (?, ?, ?, ?, ?, ?)',
        [loanId, rule.rule_name, rule.passed ? 1 : 0, rule.score ?? null, rule.threshold ?? null, rule.details]
      );
    }

    // Step 3: Loan Calculation
    const calc = calculateLoan(data.amount, data.credit_score, data.tenure);
    await db.runAsync(`
      INSERT INTO loan_calculations (loan_id, principal, interest_rate, tenure_months, emi, total_payment, total_interest)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [loanId, calc.principal, calc.interest_rate, calc.tenure_months,
        calc.emi, calc.total_payment, calc.total_interest]);

    // Step 4: Update suggestion & status
    await db.runAsync(
      `UPDATE loan_applications SET system_suggestion = ?, status = 'under_review', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [system_suggestion, loanId]
    );

    // Step 5: Notify user
    const loan = await db.getAsync('SELECT user_id FROM loan_applications WHERE id = ?', [loanId]);
    const notifType = system_suggestion.includes('Not') ? 'warning' : 'success';
    await db.runAsync(
      'INSERT INTO notifications (user_id, loan_id, message, type) VALUES (?, ?, ?, ?)',
      [loan.user_id, loanId,
       `Your loan application #${loanId} has been processed. System suggests: "${system_suggestion}". Awaiting admin review.`,
       notifType]
    );

    console.log(`✅ Loan #${loanId} processed — Suggestion: ${system_suggestion} (${passed_count}/5 rules passed)`);
  } catch (err) {
    console.error(`❌ Processing error for loan #${loanId}:`, err);
    await db.runAsync(
      `UPDATE loan_applications SET system_suggestion = 'Processing Error', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [loanId]
    ).catch(() => {});
  }
}

// GET /api/loans — User's loans
router.get('/', authenticateToken, async (req, res) => {
  try {
    const loans = await db.allAsync(`
      SELECT la.*,
        (SELECT COUNT(*) FROM documents WHERE loan_id = la.id) as doc_count
      FROM loan_applications la
      WHERE la.user_id = ?
      ORDER BY la.created_at DESC
    `, [req.user.id]);
    res.json({ success: true, loans });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/loans/:id — Single loan with all details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const loan = await db.getAsync(`
      SELECT la.*, u.name as applicant_name, u.email as applicant_email
      FROM loan_applications la
      JOIN users u ON la.user_id = u.id
      WHERE la.id = ? AND (la.user_id = ? OR ? = 'admin')
    `, [req.params.id, req.user.id, req.user.role]);

    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });

    const [rules, verification, calculation, documents] = await Promise.all([
      db.allAsync('SELECT * FROM rule_results WHERE loan_id = ? ORDER BY id', [req.params.id]),
      db.getAsync('SELECT * FROM verification_results WHERE loan_id = ?', [req.params.id]),
      db.getAsync('SELECT * FROM loan_calculations WHERE loan_id = ?', [req.params.id]),
      db.allAsync('SELECT id, doc_type, file_name, uploaded_at FROM documents WHERE loan_id = ?', [req.params.id])
    ]);

    res.json({ success: true, loan, rules, verification, calculation, documents });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
