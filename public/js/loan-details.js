// Loan Details Page JS
(function () {
  const user = getUser();
  const token = getToken();
  if (!token || !user) { window.location.href = '/auth.html'; return; }

  const params = new URLSearchParams(window.location.search);
  const loanId = params.get('id');
  if (!loanId) { window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html'; return; }

  loadLoanDetails(loanId);

  // Refresh every 8s if still processing
  const refreshInterval = setInterval(async () => {
    const { ok, data } = await api(`/loans/${loanId}`);
    if (ok && data.loan) {
      const s = data.loan.system_suggestion;
      if (s !== 'evaluating' && s !== 'pending' && s !== 'Processing Error') {
        clearInterval(refreshInterval);
        loadLoanDetails(loanId);
      }
    }
  }, 8000);
})();

async function loadLoanDetails(loanId) {
  const endpoint = getUser()?.role === 'admin' ? `/admin/loans/${loanId}` : `/loans/${loanId}`;
  const { ok, data } = await api(endpoint);
  if (!ok || !data.loan) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-error">Loan application not found.</div>`;
    return;
  }
  renderPage(data);
}

function renderPage({ loan, rules, verification, calculation, documents }) {
  const isAdmin = getUser()?.role === 'admin';
  const sgClass = loan.system_suggestion?.includes('Not') ? 'not_eligible'
    : loan.system_suggestion?.includes('Marginal') ? 'marginal' : 'eligible';

  document.getElementById('page-content').innerHTML = `
    <div class="flex-between mb-lg">
      <div>
        <h1 style="font-size:1.6rem;">Loan Application #${loan.id}</h1>
        <p class="text-secondary">${loan.purpose} &nbsp;·&nbsp; Applied ${formatDateTime(loan.created_at)}</p>
      </div>
      <div class="flex-gap">
        ${statusBadge(loan.status)}
        ${isAdmin ? `<a href="/admin-review.html?id=${loan.id}" class="btn btn-primary btn-sm">Review →</a>` : ''}
      </div>
    </div>

    <!-- Admin Decision Banner (if decided) -->
    ${loan.admin_decision ? `
      <div class="admin-decision-box ${loan.admin_decision} mb-xl" style="border-radius:var(--radius-lg);padding:24px;text-align:center;border:2px solid;background:${loan.admin_decision==='approved'?'rgba(16,185,129,0.06)':'rgba(239,68,68,0.06)'};border-color:${loan.admin_decision==='approved'?'var(--accent-green)':'var(--danger)'};">
        <div style="font-size:2.5rem;margin-bottom:8px;">${loan.admin_decision === 'approved' ? '🎉' : '❌'}</div>
        <div style="font-size:0.8rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Admin Final Decision</div>
        <div style="font-size:1.8rem;font-weight:800;color:${loan.admin_decision==='approved'?'var(--accent-green)':'var(--danger)'};">${loan.admin_decision.charAt(0).toUpperCase() + loan.admin_decision.slice(1)}</div>
        ${loan.admin_notes ? `<div style="margin-top:8px;color:var(--text-secondary);font-size:0.9rem;">${loan.admin_notes}</div>` : ''}
      </div>` : ''}

    <!-- System Suggestion -->
    ${loan.system_suggestion && loan.system_suggestion !== 'evaluating' ? `
      <div class="suggestion-banner ${sgClass} mb-xl">
        <div class="suggestion-label">⚡ Rule Engine — System Suggestion</div>
        <div class="suggestion-value">${loan.system_suggestion}</div>
        ${rules.length ? `<div style="margin-top:8px;font-size:0.85rem;color:var(--text-secondary);">${rules.filter(r=>r.passed).length}/${rules.length} rules passed</div>` : ''}
      </div>` : `
      <div class="suggestion-banner marginal mb-xl">
        <div class="suggestion-label">⚡ Rule Engine</div>
        <div class="suggestion-value animate-pulse">Processing…</div>
      </div>`}

    <div class="layout-cols">
      <div>
        <!-- Application Details -->
        <div class="review-section mb-xl">
          <div class="review-section-title">📋 Application Details</div>
          <div class="detail-grid">
            <div class="detail-item"><div class="detail-label">Loan Amount</div><div class="detail-value text-primary">${formatCurrency(loan.amount)}</div></div>
            <div class="detail-item"><div class="detail-label">Purpose</div><div class="detail-value">${loan.purpose}</div></div>
            <div class="detail-item"><div class="detail-label">Tenure</div><div class="detail-value">${loan.tenure} months</div></div>
            <div class="detail-item"><div class="detail-label">Annual Income</div><div class="detail-value">${formatCurrency(loan.annual_income)}</div></div>
            <div class="detail-item"><div class="detail-label">Credit Score</div><div class="detail-value">${loan.credit_score}</div></div>
            <div class="detail-item"><div class="detail-label">Existing Loans</div><div class="detail-value">${loan.existing_loans}</div></div>
            <div class="detail-item"><div class="detail-label">Age</div><div class="detail-value">${loan.age} years</div></div>
            <div class="detail-item"><div class="detail-label">Employment</div><div class="detail-value">${loan.employment_type}</div></div>
            <div class="detail-item"><div class="detail-label">Gov. ID</div><div class="detail-value">${loan.id_number}</div></div>
          </div>
        </div>

        <!-- Rule Engine Results -->
        ${rules.length ? `
        <div class="review-section mb-xl">
          <div class="review-section-title">⚡ Rule Engine Results (All 5 Parallel)</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${rules.map(rule => `
              <div class="rule-card ${rule.passed ? 'pass' : 'fail'}">
                <div class="rule-icon ${rule.passed ? 'pass' : 'fail'}">${rule.passed ? '✅' : '❌'}</div>
                <div style="flex:1;">
                  <div class="rule-name">${rule.rule_name}</div>
                  <div class="rule-details">${rule.details}</div>
                  ${rule.score !== null && rule.threshold !== null ? `<div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;">Score: ${rule.score} / Threshold: ${rule.threshold}</div>` : ''}
                </div>
                <div class="rule-result-badge">
                  <span class="badge ${rule.passed ? 'badge-approved' : 'badge-rejected'}">${rule.passed ? 'Pass' : 'Fail'}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>` : ''}

        <!-- Verification -->
        ${verification ? `
        <div class="review-section mb-xl">
          <div class="review-section-title">🏛️ Government Verification</div>
          <div class="verification-card ${verification.verified ? 'verified' : 'unverified'}">
            <div style="font-size:1.5rem;margin-bottom:8px;">${verification.verified ? '✅' : '❌'}</div>
            <div style="font-weight:800;font-size:1.1rem;color:${verification.verified ? 'var(--accent-green)' : 'var(--danger)'};">${verification.verified ? 'Identity Verified' : 'Not Verified'}</div>
            <div style="font-size:0.85rem;color:var(--text-secondary);margin-top:8px;">${verification.details}</div>
            ${verification.govt_ref_id ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:8px;">Ref: <code style="color:var(--primary-light)">${verification.govt_ref_id}</code></div>` : ''}
            ${verification.citizen_name ? `<div style="font-size:0.8rem;color:var(--text-muted);">Citizen Name: ${verification.citizen_name}</div>` : ''}
          </div>
        </div>` : ''}
      </div>

      <!-- Right Column: Calculation + Docs -->
      <div>
        ${calculation ? `
        <div class="card mb-md">
          <div class="card-header"><div class="card-title">📊 Loan Calculation</div></div>
          <div class="emi-summary" style="grid-template-columns:1fr;">
            <div class="emi-item"><div class="emi-label">Monthly EMI</div><div class="emi-value primary">${formatCurrency(calculation.emi)}</div></div>
            <div class="emi-item"><div class="emi-label">Interest Rate</div><div class="emi-value orange">${calculation.interest_rate}% p.a.</div></div>
            <div class="emi-item"><div class="emi-label">Total Interest</div><div class="emi-value orange">${formatCurrency(calculation.total_interest)}</div></div>
            <div class="emi-item"><div class="emi-label">Total Payment</div><div class="emi-value green">${formatCurrency(calculation.total_payment)}</div></div>
          </div>
        </div>` : ''}

        ${documents && documents.length ? `
        <div class="card mb-md">
          <div class="card-header"><div class="card-title">📄 Uploaded Documents</div></div>
          ${documents.map(doc => `
            <div style="padding:10px 0;border-bottom:1px solid var(--border);font-size:0.88rem;">
              <div style="font-weight:600;color:var(--text-primary);">📎 ${doc.doc_type.replace(/_/g,' ').toUpperCase()}</div>
              <div style="color:var(--text-muted);font-size:0.8rem;margin-top:2px;">${doc.file_name} · ${formatDate(doc.uploaded_at)}</div>
            </div>
          `).join('')}
        </div>` : ''}

        <div class="card">
          <div class="card-title mb-md">📅 Timeline</div>
          <div class="loan-timeline">
            <div class="timeline-item">
              <div class="timeline-line"><div class="timeline-dot"></div><div class="timeline-connector"></div></div>
              <div class="timeline-content"><div class="timeline-title">Application Submitted</div><div class="timeline-desc">${formatDateTime(loan.created_at)}</div></div>
            </div>
            ${verification ? `
            <div class="timeline-item">
              <div class="timeline-line"><div class="timeline-dot" style="background:${verification.verified?'var(--accent-green)':'var(--danger)'}"></div><div class="timeline-connector"></div></div>
              <div class="timeline-content"><div class="timeline-title">Verification ${verification.verified?'Passed':'Failed'}</div><div class="timeline-desc">${formatDateTime(verification.verified_at)}</div></div>
            </div>` : ''}
            ${rules.length ? `
            <div class="timeline-item">
              <div class="timeline-line"><div class="timeline-dot" style="background:var(--accent)"></div><div class="timeline-connector"></div></div>
              <div class="timeline-content"><div class="timeline-title">Rule Engine Evaluated</div><div class="timeline-desc">${rules.filter(r=>r.passed).length}/${rules.length} rules passed</div></div>
            </div>` : ''}
            ${loan.admin_decision ? `
            <div class="timeline-item">
              <div class="timeline-line"><div class="timeline-dot" style="background:${loan.admin_decision==='approved'?'var(--accent-green)':'var(--danger)'}"></div></div>
              <div class="timeline-content"><div class="timeline-title">Admin Decision: ${loan.admin_decision.toUpperCase()}</div><div class="timeline-desc">${formatDateTime(loan.updated_at)}</div></div>
            </div>` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}
