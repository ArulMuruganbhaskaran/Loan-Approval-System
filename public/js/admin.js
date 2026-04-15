// Admin Dashboard JS
(function () {
  const user = requireAdminAuth();
  if (!user) return;
  document.getElementById('admin-name').textContent = user.name;
  document.getElementById('admin-avatar').textContent = user.name.charAt(0).toUpperCase();
  window._allLoans = [];
  window._currentFilter = 'all';
  loadStats();
  loadLoans();
})();

let statusChartInstance = null;
let purposeChartInstance = null;

async function loadStats() {
  try {
    const { ok, data } = await api('/admin/stats');
    if (!ok) return;
    const s = data.stats;
    document.getElementById('st-total').textContent = s.total;
    const reviewCount = (s.pending || 0) + (s.under_review || 0);
    document.getElementById('st-review').textContent = reviewCount;
    document.getElementById('st-approved').textContent = s.approved;
    document.getElementById('st-rejected').textContent = s.rejected;
    
    // Render Chart
    renderChart(s.approved, s.rejected, reviewCount);
  } catch {}
}

function renderChart(approved, rejected, pending) {
  const ctx = document.getElementById('statusChart').getContext('2d');
  
  // Clean up old instance if reloading
  if (statusChartInstance) {
    statusChartInstance.destroy();
  }

  // Determine colors based on current theme, defaulting to Emerald/Slate palette
  const emerald = '#10B981';
  const red = '#EF4444';
  const orange = '#F59E0B';
  const slateUi = '#1E293B';

  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = 'Inter, sans-serif';

  statusChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Approved', 'Rejected', 'Under Review'],
      datasets: [{
        data: [approved || 0, rejected || 0, pending || 0],
        backgroundColor: [emerald, red, orange],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '75%',
      plugins: {
        legend: {
          position: 'right',
          labels: { padding: 20, usePointStyle: true, pointStyle: 'circle' }
        }
      }
    }
  });
}

async function loadLoans() {
  try {
    const { ok, data } = await api('/admin/loans');
    if (!ok) { document.getElementById('table-wrapper').innerHTML = '<div class="alert alert-error" style="margin:24px;">Failed to load applications.</div>'; return; }
    window._allLoans = data.loans || [];
    renderTable(window._allLoans);
    renderPurposeChart(window._allLoans);
  } catch (err) {
    console.error(err);
  }
}

function renderPurposeChart(loans) {
  const ctx = document.getElementById('purposeChart').getContext('2d');
  
  if (purposeChartInstance) {
    purposeChartInstance.destroy();
  }

  // Aggregate loans by purpose
  const purposeCounts = {};
  loans.forEach(loan => {
    const p = loan.purpose || 'Other';
    purposeCounts[p] = (purposeCounts[p] || 0) + 1;
  });

  const labels = Object.keys(purposeCounts);
  const data = Object.values(purposeCounts);
  const primaryColor = '#818CF8'; // Indigo tone
  
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = 'Inter, sans-serif';

  purposeChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Applications',
        data: data,
        backgroundColor: primaryColor,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 }
        },
        x: {
          grid: { display: false }
        }
      }
    }
  });
}

function setFilter(btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  window._currentFilter = btn.dataset.status;
  filterLoans();
}

function filterLoans() {
  const query = (document.getElementById('search-input')?.value || '').toLowerCase();
  const status = window._currentFilter;

  let filtered = window._allLoans;
  if (status !== 'all') filtered = filtered.filter(l => l.status === status);
  if (query) {
    filtered = filtered.filter(l =>
      l.applicant_name?.toLowerCase().includes(query) ||
      l.applicant_email?.toLowerCase().includes(query) ||
      l.purpose?.toLowerCase().includes(query) ||
      String(l.id).includes(query)
    );
  }
  renderTable(filtered);
}

function renderTable(loans) {
  const wrapper = document.getElementById('table-wrapper');
  const empty = document.getElementById('empty-state');

  if (loans.length === 0) {
    wrapper.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  wrapper.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>#ID</th>
          <th>Applicant</th>
          <th>Loan Details</th>
          <th>Rules</th>
          <th>Verification</th>
          <th>Suggestion</th>
          <th>Status</th>
          <th>Applied</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${loans.map(loan => {
          const passed = loan.rules_passed || 0;
          const ruleDots = Array.from({length: 5}, (_, i) =>
            `<div class="rule-dot ${i < passed ? 'pass' : 'fail'}" title="${i < passed ? 'Pass' : 'Fail'}"></div>`
          ).join('');

          const sg = loan.system_suggestion || 'Pending';
          const sgColor = sg.includes('Not') ? 'var(--danger)' : sg.includes('Strongly') ? 'var(--accent-green)' : sg.includes('Marginal') ? 'var(--accent-orange)' : sg === 'Pending' || sg === 'evaluating' ? 'var(--text-muted)' : 'var(--accent-green)';

          return `
          <tr>
            <td style="font-weight:700;color:var(--text-primary);">#${loan.id}</td>
            <td>
              <div class="name">${loan.applicant_name}</div>
              <div class="text-xs text-muted">${loan.applicant_email}</div>
            </td>
            <td>
              <div class="amount">${formatCurrency(loan.amount)}</div>
              <div class="text-xs text-muted">${loan.purpose} · ${loan.tenure}m</div>
            </td>
            <td>
              <div class="rules-mini">${ruleDots}</div>
              <div class="text-xs text-muted" style="margin-top:4px;">${passed}/5 passed</div>
            </td>
            <td>
              ${loan.is_verified === 1 ? '<span style="color:var(--accent-green);font-weight:700;font-size:0.85rem;">✅ Verified</span>' :
                loan.is_verified === 0 ? '<span style="color:var(--danger);font-weight:700;font-size:0.85rem;">❌ Failed</span>' :
                '<span style="color:var(--text-muted);font-size:0.85rem;">⏳ Pending</span>'}
            </td>
            <td><span style="color:${sgColor};font-weight:700;font-size:0.82rem;">${sg}</span></td>
            <td>${statusBadge(loan.status)}</td>
            <td class="text-xs text-muted">${formatDate(loan.created_at)}</td>
            <td>
              <a href="admin-review.html?id=${loan.id}" class="action-btn action-review">Review →</a>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}
