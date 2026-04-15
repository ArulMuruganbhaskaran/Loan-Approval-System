const express = require('express');
const router = express.Router();
const db = require('../database/init');
const { requireAdmin } = require('../middleware/auth');

// GET /api/admin/stats
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const [total, pending, under_review, approved, rejected, totalUsers, totalAmountRow] = await Promise.all([
      db.getAsync("SELECT COUNT(*) as count FROM loan_applications"),
      db.getAsync("SELECT COUNT(*) as count FROM loan_applications WHERE status='pending'"),
      db.getAsync("SELECT COUNT(*) as count FROM loan_applications WHERE status='under_review'"),
      db.getAsync("SELECT COUNT(*) as count FROM loan_applications WHERE status='approved'"),
      db.getAsync("SELECT COUNT(*) as count FROM loan_applications WHERE status='rejected'"),
      db.getAsync("SELECT COUNT(*) as count FROM users WHERE role='user'"),
      db.getAsync("SELECT SUM(amount) as sum FROM loan_applications WHERE status='approved'")
    ]);

    res.json({
      success: true,
      stats: {
        total: total.count, pending: pending.count, under_review: under_review.count,
        approved: approved.count, rejected: rejected.count,
        totalUsers: totalUsers.count, totalAmount: totalAmountRow.sum || 0
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/admin/loans — All applications
router.get('/loans', requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    let sql = `
      SELECT la.*, u.name as applicant_name, u.email as applicant_email,
        (SELECT COUNT(*) FROM rule_results WHERE loan_id = la.id AND passed = 1) as rules_passed,
        (SELECT verified FROM verification_results WHERE loan_id = la.id) as is_verified
      FROM loan_applications la
      JOIN users u ON la.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') { sql += ' AND la.status = ?'; params.push(status); }
    if (search) {
      sql += ' AND (u.name LIKE ? OR u.email LIKE ? OR la.purpose LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY la.created_at DESC';

    const loans = await db.allAsync(sql, params);
    res.json({ success: true, loans });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/admin/loans/:id
router.get('/loans/:id', requireAdmin, async (req, res) => {
  try {
    const loan = await db.getAsync(`
      SELECT la.*, u.name as applicant_name, u.email as applicant_email, u.phone as applicant_phone
      FROM loan_applications la JOIN users u ON la.user_id = u.id
      WHERE la.id = ?
    `, [req.params.id]);

    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });

    const [rules, verification, calculation, documents] = await Promise.all([
      db.allAsync('SELECT * FROM rule_results WHERE loan_id = ? ORDER BY id', [req.params.id]),
      db.getAsync('SELECT * FROM verification_results WHERE loan_id = ?', [req.params.id]),
      db.getAsync('SELECT * FROM loan_calculations WHERE loan_id = ?', [req.params.id]),
      db.allAsync('SELECT id, doc_type, file_name, uploaded_at FROM documents WHERE loan_id = ?', [req.params.id])
    ]);

    res.json({ success: true, loan, rules, verification, calculation, documents });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// POST /api/admin/loans/:id/decide — Final decision
router.post('/loans/:id/decide', requireAdmin, async (req, res) => {
  try {
    const { decision, notes } = req.body;
    if (!decision || !['approved', 'rejected'].includes(decision))
      return res.status(400).json({ success: false, message: 'Decision must be "approved" or "rejected".' });

    const loan = await db.getAsync('SELECT * FROM loan_applications WHERE id = ?', [req.params.id]);
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });
    if (loan.admin_decision)
      return res.status(409).json({ success: false, message: 'Decision already made for this application.' });

    await db.runAsync(`
      UPDATE loan_applications
      SET status=?, admin_decision=?, admin_notes=?, admin_reviewed_by=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `, [decision, decision, notes || '', req.user.id, req.params.id]);

    const isApproved = decision === 'approved';
    const message = isApproved
      ? `🎉 Congratulations! Your loan application #${req.params.id} has been APPROVED by admin. Please check your loan details.`
      : `❌ Your loan application #${req.params.id} has been REJECTED by admin.${notes ? ' Reason: ' + notes : ''}`;

    await db.runAsync(
      'INSERT INTO notifications (user_id, loan_id, message, type) VALUES (?, ?, ?, ?)',
      [loan.user_id, req.params.id, message, isApproved ? 'success' : 'error']
    );

    res.json({ success: true, message: `Loan #${req.params.id} has been ${decision} successfully.` });
  } catch (err) {
    console.error('Decision error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
