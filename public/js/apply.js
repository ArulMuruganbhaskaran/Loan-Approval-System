// Apply page JS — Multi-step form
(function () {
  const user = requireAuth(false);
  if (!user) return;

  window._user = user;
  window._currentStep = 1;
  window._totalSteps = 5;

  renderSteps();
  loadTestIds();

  // Prefill name from logged-in user
  const nameField = document.getElementById('s1-name');
  if (nameField && user.name) nameField.value = user.name;

  // Restore Draft if exists
  restoreDraft();

  // Attach change listeners for Auto-Save
  document.querySelectorAll('.form-input, .form-select, .form-textarea').forEach(el => {
    el.addEventListener('input', saveDraft);
    el.addEventListener('change', saveDraft);
  });

  // Inject Voice Dictation Inputs
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(SpeechRecognition) {
    document.querySelectorAll('.form-input[type="text"], .form-input[type="number"]').forEach(input => {
      const wrapper = document.createElement('div');
      wrapper.className = 'input-with-mic';
      input.parentNode.insertBefore(wrapper, input);
      wrapper.appendChild(input);

      const micBtn = document.createElement('button');
      micBtn.type = 'button';
      micBtn.className = 'form-mic-btn';
      micBtn.title = 'Dictate Input';
      micBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/><line x1="8" x2="16" y1="22" y2="22"/></svg>';
      wrapper.appendChild(micBtn);

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => { micBtn.classList.add('listening'); input.placeholder = "Listening..."; };
      recognition.onend = () => { micBtn.classList.remove('listening'); input.placeholder = ""; };
      recognition.onresult = (e) => {
        let val = e.results[0][0].transcript;
        if(input.type === 'number') val = val.replace(/[^0-9.]/g, '');
        input.value = val;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('change'));
      };

      micBtn.addEventListener('click', () => {
        if(micBtn.classList.contains('listening')) recognition.stop();
        else recognition.start();
      });
    });
  }

  // EMI preview & Recommendation listener
  ['s3-amount', 's3-tenure', 's2-income'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateEMIPreview);
    document.getElementById(id)?.addEventListener('change', updateEMIPreview);
  });

  // Monthly income hint
  document.getElementById('s2-income')?.addEventListener('input', function () {
    const monthly = parseFloat(this.value) / 12;
    const hint = document.getElementById('monthly-income-hint');
    if (hint && monthly > 0) hint.textContent = `Monthly: ${formatCurrency(Math.round(monthly))}`;
  });

  // Credit score hint
  document.getElementById('s2-credit')?.addEventListener('input', function () {
    const score = parseInt(this.value);
    const hint = document.getElementById('credit-hint');
    if (!hint) return;
    if (score >= 750) hint.textContent = '✅ Excellent — Best interest rates';
    else if (score >= 650) hint.textContent = '✅ Good — Meets minimum requirement';
    else if (score >= 500) hint.textContent = '⚠️ Poor — May not qualify';
    else if (score >= 300) hint.textContent = '❌ Very poor — High risk';
    else hint.textContent = '';
  });
})();

function saveDraft() {
  if (!window._user) return;
  const data = getFormData();
  localStorage.setItem('loan_draft_' + window._user.id, JSON.stringify(data));
}

function restoreDraft() {
  if (!window._user) return;
  const payload = localStorage.getItem('loan_draft_' + window._user.id);
  if (!payload) return;
  
  try {
    const data = JSON.parse(payload);
    let restored = false;
    
    const mapping = {
      's1-name': data.name,
      's1-age': data.age,
      's1-phone': data.phone,
      's1-id': data.id_number,
      's1-address': data.address,
      's2-income': data.annual_income,
      's2-employment': data.employment_type,
      's2-credit': data.credit_score,
      's2-existing': data.existing_loans,
      's3-amount': data.amount,
      's3-tenure': data.tenure,
      's3-purpose': data.purpose
    };

    for (const [id, val] of Object.entries(mapping)) {
      if (val !== undefined && val !== null && val !== '' && !Number.isNaN(val)) {
        const el = document.getElementById(id);
        if (el) { el.value = val; restored = true; }
      }
    }

    if (restored) {
      showToast('Draft restored automatically 📝', 'info');
      // Trigger update hooks
      document.getElementById('s2-income')?.dispatchEvent(new Event('input'));
      document.getElementById('s3-amount')?.dispatchEvent(new Event('input'));
    }
  } catch(e) {}
}

function renderSteps() {
  const labels = ['Personal', 'Financial', 'Loan', 'Documents', 'Review'];
  const container = document.getElementById('steps-indicator');
  container.innerHTML = labels.map((label, i) => {
    const stepNum = i + 1;
    const status = stepNum < window._currentStep ? 'completed' : stepNum === window._currentStep ? 'active' : '';
    const icon = stepNum < window._currentStep ? '✓' : stepNum;
    const lineHtml = stepNum < labels.length ? `<div class="step-line"></div>` : '';
    return `
      <div class="step ${status}">
        <div class="step-circle">${icon}</div>
        <span class="step-label">${label}</span>
      </div>
      ${lineHtml}
    `;
  }).join('');
}

async function loadTestIds() {
  try {
    const res = await fetch('/api/demo/test-ids');
    const data = await res.json();
    if (data.success && data.test_ids.length) {
      const container = document.getElementById('test-ids-container');
      const list = document.getElementById('test-ids-list');
      if (container && list) {
        list.innerHTML = data.test_ids.map(id =>
          `<span style="cursor:pointer;color:var(--primary-light);margin-right:8px;" onclick="document.getElementById('s1-id').value='${id}';saveDraft();showToast('ID filled: ${id}','info')">${id}</span>`
        ).join('');
        container.style.display = 'block';
      }
    }
  } catch {}
}

function goToStep(n) {
  document.querySelectorAll('.step-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('step-' + n).classList.add('active');
  window._currentStep = n;
  renderSteps();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function prevStep(current) { goToStep(current - 1); }

function nextStep(current) {
  if (!validateStep(current)) return;
  if (current === 4) buildReview();
  goToStep(current + 1);
}

function validateStep(step) {
  const required = {
    1: [
      { id: 's1-name', msg: 'Full name is required.' },
      { id: 's1-age', msg: 'Age is required.', num: true, min: 18, max: 80 },
      { id: 's1-phone', msg: 'Phone number is required.' },
      { id: 's1-id', msg: 'Government ID number is required.' },
    ],
    2: [
      { id: 's2-income', msg: 'Annual income is required.', num: true, min: 1 },
      { id: 's2-employment', msg: 'Employment type is required.' },
      { id: 's2-credit', msg: 'Credit score is required.', num: true, min: 300, max: 900 },
    ],
    3: [
      { id: 's3-amount', msg: 'Loan amount is required.', num: true, min: 10000, max: 10000000 },
      { id: 's3-tenure', msg: 'Loan tenure is required.' },
      { id: 's3-purpose', msg: 'Loan purpose is required.' },
    ],
    4: [
      { id: 'doc-id-proof', msg: 'ID proof document is required.', isFile: true },
      { id: 'doc-income-proof', msg: 'Income proof document is required.', isFile: true },
    ]
  };

  const rules = required[step] || [];
  for (const rule of rules) {
    const el = document.getElementById(rule.id);
    if (!el) continue;

    if (rule.isFile) {
      if (!el.files || el.files.length === 0) { showToast(rule.msg, 'error'); el.closest('label').style.borderColor = 'var(--danger)'; return false; }
      continue;
    }

    const val = el.value.trim();
    if (!val) { showToast(rule.msg, 'error'); el.style.borderColor = 'var(--danger)'; el.focus(); return false; }
    el.style.borderColor = '';

    if (rule.num) {
      const num = parseFloat(val);
      if (isNaN(num) || (rule.min !== undefined && num < rule.min) || (rule.max !== undefined && num > rule.max)) {
        showToast(`${rule.msg} (Valid range: ${rule.min}–${rule.max})`, 'error');
        el.style.borderColor = 'var(--danger)'; el.focus(); return false;
      }
    }
  }
  return true;
}

function handleFile(input, labelId, nameId) {
  const label = document.getElementById(labelId);
  const nameEl = document.getElementById(nameId);
  if (input.files && input.files[0]) {
    const file = input.files[0];
    if (nameEl) nameEl.textContent = `✅ ${file.name} (${(file.size/1024).toFixed(0)} KB)`;
    if (label) label.style.borderColor = 'var(--accent-green)';
  }
}

function updateEMIPreview() {
  const amount = parseFloat(document.getElementById('s3-amount').value);
  const tenure = parseInt(document.getElementById('s3-tenure').value);
  const income = parseFloat(document.getElementById('s2-income').value);
  const preview = document.getElementById('emi-preview');

  if (!amount || !tenure || amount < 10000) { if (preview) preview.style.display = 'none'; return; }

  const r = 10 / 12 / 100;
  const emi = (amount * r * Math.pow(1 + r, tenure)) / (Math.pow(1 + r, tenure) - 1);
  const totalPayment = emi * tenure;
  const totalInterest = totalPayment - amount;

  document.getElementById('prev-emi').textContent = formatCurrency(Math.round(emi));
  document.getElementById('prev-interest').textContent = formatCurrency(Math.round(totalInterest));
  document.getElementById('prev-total').textContent = formatCurrency(Math.round(totalPayment));
  
  // Recommendation Engine System
  let recHtml = '<div class="text-xs text-muted text-center mt-sm">*Estimated at ~10% p.a. Actual rate based on credit score.</div>';
  if (income > 0) {
    const monthlyIncome = income / 12;
    const requirement = monthlyIncome / 3;
    
    if (emi > requirement) {
      // Calculate suggestions algebraically
      // To get emi <= requirement, we can either reduce Amount or increase Tenure
      // Max amount = requirement * (Math.pow(1+r, tenure) - 1) / (r * Math.pow(1+r, tenure))
      const maxAmount = requirement * (Math.pow(1 + r, tenure) - 1) / (r * Math.pow(1 + r, tenure));
      // Min tenure = log(emi / (emi - amount*r)) / log(1 + r), holding emi = requirement
      let minTenure = null;
      if (requirement > amount * r) {
        minTenure = Math.ceil(Math.log(requirement / (requirement - (amount * r))) / Math.log(1 + r));
      }
      
      recHtml += `
        <div style="margin-top:16px; padding:12px; background:rgba(239,68,68,0.1); border-left:3px solid var(--danger); border-radius:4px;">
          <div style="color:var(--danger); font-weight:700; font-size:0.85rem; margin-bottom:4px;">🤖 AI Recommendation: High Rejection Risk</div>
          <div style="font-size:0.8rem; color:var(--text-secondary);">Your calculated EMI (${formatCurrency(Math.round(emi))}) exceeds the 33% monthly income threshold (${formatCurrency(Math.round(requirement))}).</div>
          <ul style="margin: 8px 0 0 20px; font-size:0.8rem; color:var(--text-primary); font-weight:600;">
            <li>Reduce loan amount to ${formatCurrency(Math.round(maxAmount / 100000) * 100000)} or less.</li>
            ${minTenure && minTenure <= 360 ? `<li>Increase tenure to ${minTenure} months.</li>` : ''}
          </ul>
        </div>
      `;
    } else {
      recHtml += `
        <div style="margin-top:16px; padding:12px; background:rgba(16,185,129,0.1); border-left:3px solid var(--accent-green); border-radius:4px;">
          <div style="color:var(--accent-green); font-weight:700; font-size:0.85rem;">🤖 AI Recommendation: Optimal Eligibility</div>
          <div style="font-size:0.8rem; color:var(--text-secondary);">This EMI represents a safe proportion of your income.</div>
        </div>
      `;
    }
  }

  // Inject into DOM below the original preview summary
  let extContainer = document.getElementById('emi-extension');
  if (!extContainer) {
    extContainer = document.createElement('div');
    extContainer.id = 'emi-extension';
    preview.appendChild(extContainer);
  }
  
  // Strip old warning
  Array.from(preview.childNodes).forEach(c => {
    if (c.className && c.className.includes('text-xs text-muted text-center') && c.id !== 'emi-extension') {
      c.remove();
    }
  });

  extContainer.innerHTML = recHtml;
  preview.style.display = 'block';
}

function buildReview() {
  const data = getFormData();
  const container = document.getElementById('review-content');
  container.innerHTML = `
    <div class="review-section">
      <div class="review-section-head">👤 Personal Information</div>
      <table class="review-table">
        <tr><td>Full Name</td><td>${data.name}</td></tr>
        <tr><td>Age</td><td>${data.age} years</td></tr>
        <tr><td>Phone</td><td>${data.phone}</td></tr>
        <tr><td>Government ID</td><td>${data.id_number}</td></tr>
        <tr><td>Address</td><td>${data.address || '—'}</td></tr>
      </table>
    </div>
    <div class="review-section">
      <div class="review-section-head">💼 Financial Information</div>
      <table class="review-table">
        <tr><td>Annual Income</td><td>${formatCurrency(data.annual_income)}</td></tr>
        <tr><td>Monthly Income</td><td>${formatCurrency(Math.round(data.annual_income / 12))}</td></tr>
        <tr><td>Employment Type</td><td>${data.employment_type}</td></tr>
        <tr><td>Credit Score</td><td>${data.credit_score}</td></tr>
        <tr><td>Existing Loans</td><td>${data.existing_loans}</td></tr>
      </table>
    </div>
    <div class="review-section">
      <div class="review-section-head">🏦 Loan Details</div>
      <table class="review-table">
        <tr><td>Loan Amount</td><td>${formatCurrency(data.amount)}</td></tr>
        <tr><td>Purpose</td><td>${data.purpose}</td></tr>
        <tr><td>Tenure</td><td>${data.tenure} months</td></tr>
      </table>
    </div>
    <div class="review-section">
      <div class="review-section-head">📄 Documents</div>
      <table class="review-table">
        <tr><td>ID Proof</td><td>${getFileName('doc-id-proof')}</td></tr>
        <tr><td>Income Proof</td><td>${getFileName('doc-income-proof')}</td></tr>
        <tr><td>Address Proof</td><td>${getFileName('doc-address-proof')}</td></tr>
      </table>
    </div>
    <div class="alert alert-info mt-md">
      ℹ️ Upon submission, our rule engine will evaluate all 5 eligibility criteria simultaneously and your identity will be verified against the government database.
    </div>
  `;
}

function getFileName(id) {
  const el = document.getElementById(id);
  return (el && el.files && el.files[0]) ? `✅ ${el.files[0].name}` : '—';
}

function getFormData() {
  return {
    name: document.getElementById('s1-name')?.value.trim(),
    age: parseInt(document.getElementById('s1-age')?.value),
    phone: document.getElementById('s1-phone')?.value.trim(),
    id_number: document.getElementById('s1-id')?.value.trim().toUpperCase(),
    address: document.getElementById('s1-address')?.value.trim(),
    annual_income: parseFloat(document.getElementById('s2-income')?.value),
    employment_type: document.getElementById('s2-employment')?.value,
    credit_score: parseInt(document.getElementById('s2-credit')?.value),
    existing_loans: parseInt(document.getElementById('s2-existing')?.value || 0),
    amount: parseFloat(document.getElementById('s3-amount')?.value),
    tenure: parseInt(document.getElementById('s3-tenure')?.value),
    purpose: document.getElementById('s3-purpose')?.value,
  };
}

async function submitApplication() {
  const btn = document.getElementById('submit-btn');
  const text = document.getElementById('submit-text');
  const spin = document.getElementById('submit-spin');
  btn.disabled = true; text.textContent = 'Submitting…'; spin.classList.remove('hidden');

  try {
    const data = getFormData();
    const formData = new FormData();

    // Append all fields
    Object.entries(data).forEach(([k, v]) => formData.append(k, v));

    // Append files
    const idProof = document.getElementById('doc-id-proof');
    const incomeProof = document.getElementById('doc-income-proof');
    const addressProof = document.getElementById('doc-address-proof');
    if (idProof?.files[0]) formData.append('id_proof', idProof.files[0]);
    if (incomeProof?.files[0]) formData.append('income_proof', incomeProof.files[0]);
    if (addressProof?.files[0]) formData.append('address_proof', addressProof.files[0]);

    const { ok, data: res } = await apiForm('/loans', formData);

    if (ok && res.success) {
      showToast('Application submitted successfully! Processing in background…', 'success', 4000);
      setTimeout(() => {
        window.location.href = `/loan-details.html?id=${res.loan_id}`;
      }, 1500);
    } else {
      showToast(res.message || 'Submission failed. Please try again.', 'error');
      btn.disabled = false; text.textContent = '🚀 Submit Application'; spin.classList.add('hidden');
    }
  } catch (err) {
    showToast('Network error. Please try again.', 'error');
    btn.disabled = false; text.textContent = '🚀 Submit Application'; spin.classList.add('hidden');
  }
}
