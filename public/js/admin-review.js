// Admin Review Page JS
(function () {
  const user = requireAdminAuth();
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const loanId = params.get('id');
  if (!loanId) { window.location.href = '/admin.html'; return; }

  loadReview(loanId);
})();

async function loadReview(loanId) {
  const { ok, data } = await api(`/admin/loans/${loanId}`);
  if (!ok || !data.loan) {
    document.getElementById('review-page').innerHTML = `<div class="alert alert-error">Application not found.</div>`;
    return;
  }
  renderReview(data);
}

function renderReview({ loan, rules, verification, calculation, documents }) {
  const sgClass = loan.system_suggestion?.includes('Not') ? 'not_eligible'
    : loan.system_suggestion?.includes('Marginal') ? 'marginal' : 'eligible';

  const alreadyDecided = !!loan.admin_decision;

  document.getElementById('review-page').innerHTML = `
    <div class="flex-between mb-lg">
      <div>
        <h1 style="font-size:1.5rem;">Review Application #${loan.id}</h1>
        <p class="text-secondary">${loan.applicant_name} · ${loan.purpose} · Applied ${formatDateTime(loan.created_at)}</p>
      </div>
      <div>${statusBadge(loan.status)}</div>
    </div>

    <div class="review-layout">
      <!-- Left: Full Details -->
      <div>
        <!-- Applicant Info -->
        <div class="review-section mb-xl">
          <div class="review-section-title">👤 Applicant Information</div>
          <div class="detail-grid">
            <div class="detail-item"><div class="detail-label">Full Name</div><div class="detail-value">${loan.applicant_name}</div></div>
            <div class="detail-item"><div class="detail-label">Email</div><div class="detail-value">${loan.applicant_email}</div></div>
            <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-value">${loan.applicant_phone || '—'}</div></div>
            <div class="detail-item"><div class="detail-label">Age</div><div class="detail-value">${loan.age} years</div></div>
            <div class="detail-item"><div class="detail-label">Gov. ID</div><div class="detail-value">${loan.id_number}</div></div>
            <div class="detail-item"><div class="detail-label">Employment</div><div class="detail-value">${loan.employment_type}</div></div>
          </div>
        </div>

        <!-- Financial Info -->
        <div class="review-section mb-xl">
          <div class="review-section-title">💼 Financial Details</div>
          <div class="detail-grid">
            <div class="detail-item"><div class="detail-label">Annual Income</div><div class="detail-value">${formatCurrency(loan.annual_income)}</div></div>
            <div class="detail-item"><div class="detail-label">Monthly Income</div><div class="detail-value">${formatCurrency(loan.monthly_income)}</div></div>
            <div class="detail-item"><div class="detail-label">Credit Score</div><div class="detail-value">${loan.credit_score}</div></div>
            <div class="detail-item"><div class="detail-label">Existing Loans</div><div class="detail-value">${loan.existing_loans}</div></div>
          </div>
        </div>

        <!-- Loan Info -->
        <div class="review-section mb-xl">
          <div class="review-section-title">🏦 Loan Information</div>
          <div class="detail-grid">
            <div class="detail-item"><div class="detail-label">Amount</div><div class="detail-value text-primary">${formatCurrency(loan.amount)}</div></div>
            <div class="detail-item"><div class="detail-label">Purpose</div><div class="detail-value">${loan.purpose}</div></div>
            <div class="detail-item"><div class="detail-label">Tenure</div><div class="detail-value">${loan.tenure} months</div></div>
            ${calculation ? `
            <div class="detail-item"><div class="detail-label">Monthly EMI</div><div class="detail-value" style="color:var(--primary-light)">${formatCurrency(calculation.emi)}</div></div>
            <div class="detail-item"><div class="detail-label">Interest Rate</div><div class="detail-value">${calculation.interest_rate}% p.a.</div></div>
            <div class="detail-item"><div class="detail-label">Total Payment</div><div class="detail-value">${formatCurrency(calculation.total_payment)}</div></div>
            ` : ''}
          </div>
        </div>

        <!-- System Suggestion -->
        ${loan.system_suggestion && loan.system_suggestion !== 'evaluating' ? `
        <div class="suggestion-banner ${sgClass} mb-xl">
          <div class="suggestion-label">⚡ System Suggestion — Based on Rule Engine</div>
          <div class="suggestion-value">${loan.system_suggestion}</div>
          ${rules.length ? `<div style="margin-top:8px;font-size:0.85rem;color:var(--text-secondary);">${rules.filter(r=>r.passed).length}/${rules.length} eligibility rules passed</div>` : ''}
        </div>` : `
        <div class="suggestion-banner marginal mb-xl">
          <div class="suggestion-label">⚡ System Suggestion</div>
          <div class="suggestion-value animate-pulse">Still Processing…</div>
        </div>`}

        <!-- Rule Engine Results -->
        ${rules.length ? `
        <div class="review-section mb-xl">
          <div class="review-section-title">⚡ Rule Engine Results (All evaluated in parallel)</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${rules.map(rule => `
              <div class="rule-card ${rule.passed ? 'pass' : 'fail'}">
                <div class="rule-icon ${rule.passed ? 'pass' : 'fail'}">${rule.passed ? '✅' : '❌'}</div>
                <div style="flex:1;">
                  <div class="rule-name">${rule.rule_name}</div>
                  <div class="rule-details">${rule.details}</div>
                  ${rule.score !== null && rule.threshold !== null ? `<div class="text-xs text-muted mt-sm">Score: ${rule.score} / Threshold: ${rule.threshold}</div>` : ''}
                </div>
                <div class="rule-result-badge">
                  <span class="badge ${rule.passed ? 'badge-approved' : 'badge-rejected'}">${rule.passed ? 'PASS' : 'FAIL'}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>` : ''}

        <!-- Verification -->
        ${verification ? `
        <div class="review-section mb-xl">
          <div class="review-section-title">🏛️ Government Verification Status</div>
          <div class="verification-card ${verification.verified ? 'verified' : 'unverified'}" style="border-radius:var(--radius-md);padding:20px;border:1px solid;">
            <div style="font-size:2rem;margin-bottom:10px;">${verification.verified ? '✅' : '❌'}</div>
            <div style="font-weight:800;font-size:1.2rem;color:${verification.verified?'var(--accent-green)':'var(--danger)'};">${verification.verified ? 'Identity Verified' : 'Not Verified'}</div>
            <p style="color:var(--text-secondary);font-size:0.9rem;margin-top:8px;">${verification.details}</p>
            ${verification.govt_ref_id ? `<div class="text-xs text-muted" style="margin-top:8px;">Ref. ID: <code style="color:var(--primary-light)">${verification.govt_ref_id}</code></div>` : ''}
            ${verification.citizen_name ? `<div class="text-xs text-muted">Citizen Name in DB: <strong>${verification.citizen_name}</strong></div>` : ''}
          </div>
        </div>` : ''}

        <!-- Documents -->
        ${documents && documents.length ? `
        <div class="review-section mb-xl">
          <div class="review-section-title">📄 Uploaded Documents</div>
          ${documents.map(doc => `
            <div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);align-items:center;">
              <span style="font-size:1.5rem;">📎</span>
              <div>
                <div style="font-weight:600;font-size:0.9rem;">${doc.doc_type.replace(/_/g,' ').toUpperCase()}</div>
                <div class="text-xs text-muted">${doc.file_name} · Uploaded ${formatDate(doc.uploaded_at)}</div>
              </div>
            </div>
          `).join('')}
        </div>` : ''}
      </div>

      <!-- Right: Decision Panel -->
      <div>
        ${alreadyDecided ? `
          <div class="already-decided">
            <div style="font-size:2.5rem;margin-bottom:12px;">${loan.admin_decision === 'approved' ? '🎉' : '❌'}</div>
            <div style="font-size:0.8rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;">Decision Made</div>
            <div style="font-size:1.6rem;font-weight:800;color:${loan.admin_decision==='approved'?'var(--accent-green)':'var(--danger)'};">${loan.admin_decision.toUpperCase()}</div>
            ${loan.admin_notes ? `<div style="margin-top:12px;color:var(--text-secondary);font-size:0.9rem;">"${loan.admin_notes}"</div>` : ''}
            <div class="text-xs text-muted" style="margin-top:12px;">Decided: ${formatDateTime(loan.updated_at)}</div>
            <a href="admin.html" class="btn btn-ghost btn-full mt-md">← Back to Dashboard</a>
          </div>
        ` : `
          <div class="decision-panel">
            <div class="decision-title">🎯 Final Decision</div>
            <p class="text-secondary text-sm text-center mb-md">You have reviewed all data. Make your final decision below.</p>

            <div class="card mb-md" style="padding:14px;background:var(--bg-elevated);">
              <div class="text-xs text-muted mb-sm">SUGGESTION</div>
              <div style="font-weight:800;font-size:1rem;color:${sgClass==='eligible'?'var(--accent-green)':sgClass==='not_eligible'?'var(--danger)':'var(--accent-orange)'};">${loan.system_suggestion || 'Pending…'}</div>
            </div>

            <div class="form-group">
              <label class="form-label" for="admin-notes">Notes / Reason (optional)</label>
              <textarea id="admin-notes" class="form-textarea" placeholder="Add reason for your decision, any conditions, or remarks…" rows="4"></textarea>
            </div>

            <div class="decision-buttons">
              <button class="btn btn-success decision-btn" id="btn-approve" onclick="submitDecision('approved', ${loan.id})">
                <span id="approve-text">✅ Approve</span>
                <span id="approve-spin" class="spinner hidden"></span>
              </button>
              <button class="btn btn-danger decision-btn" id="btn-reject" onclick="submitDecision('rejected', ${loan.id})">
                <span id="reject-text">❌ Reject</span>
                <span id="reject-spin" class="spinner hidden"></span>
              </button>
            </div>

            <div class="alert alert-info mt-md" style="font-size:0.8rem;">
              ⚠️ This decision is final and will immediately notify the applicant via their dashboard.
            </div>
          </div>
        `}
      </div>
    </div>
  `;
}

async function submitDecision(decision, loanId) {
  const notes = document.getElementById('admin-notes')?.value.trim();
  const isApprove = decision === 'approved';

  const btnId = isApprove ? 'btn-approve' : 'btn-reject';
  const textId = isApprove ? 'approve-text' : 'reject-text';
  const spinId = isApprove ? 'approve-spin' : 'reject-spin';

  const btn = document.getElementById(btnId);
  const text = document.getElementById(textId);
  const spin = document.getElementById(spinId);

  btn.disabled = true;
  document.getElementById(isApprove ? 'btn-reject' : 'btn-approve').disabled = true;
  text.textContent = isApprove ? 'Approving…' : 'Rejecting…';
  spin.classList.remove('hidden');

  try {
    const { ok, data } = await api(`/admin/loans/${loanId}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes })
    });

    if (ok && data.success) {
      showToast(`Application ${decision} successfully!`, 'success', 4000);
      setTimeout(() => { window.location.href = '/admin.html'; }, 1500);
    } else {
      showToast(data.message || 'Decision failed. Please try again.', 'error');
      btn.disabled = false;
      document.getElementById(isApprove ? 'btn-reject' : 'btn-approve').disabled = false;
      text.textContent = isApprove ? '✅ Approve' : '❌ Reject';
      spin.classList.add('hidden');
    }
  } catch (err) {
    showToast('Network error. Please try again.', 'error');
    btn.disabled = false;
    text.textContent = isApprove ? '✅ Approve' : '❌ Reject';
    spin.classList.add('hidden');
  }
}
