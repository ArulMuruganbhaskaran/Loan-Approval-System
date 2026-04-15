// Dashboard JS
(function () {
  const user = requireAuth(false);
  if (!user) return;

  // Populate nav
  document.getElementById('user-name-nav').textContent = user.name;
  document.getElementById('user-name-title').textContent = user.name;
  document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();

  // Load notification badge
  loadNotifBadge(document.getElementById('notif-badge'));

  loadData();
  loadNotifications();

  // Auto-refresh every 15 seconds to get processing updates
  setInterval(() => {
    loadData();
    loadNotifBadge(document.getElementById('notif-badge'));
  }, 15000);
})();

async function loadData() {
  try {
    const { ok, data } = await api('/loans');
    if (!ok) return;
    const loans = data.loans || [];

    // Stats
    const total = loans.length;
    const review = loans.filter(l => l.status === 'under_review' || l.status === 'pending').length;
    const approved = loans.filter(l => l.status === 'approved').length;
    const rejected = loans.filter(l => l.status === 'rejected').length;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-review').textContent = review;
    document.getElementById('stat-approved').textContent = approved;
    document.getElementById('stat-rejected').textContent = rejected;

    renderLoans(loans);
  } catch (err) {
    console.error(err);
  }
}

function renderLoans(loans) {
  const container = document.getElementById('loans-container');
  if (loans.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h3 style="margin-bottom:8px;">No Applications Yet</h3>
        <p class="text-secondary" style="margin-bottom:20px;">Start your loan journey by applying today.</p>
        <a href="apply.html" class="btn btn-primary">Apply Now</a>
      </div>`;
    return;
  }

  container.innerHTML = loans.map(loan => `
    <div class="loan-status-card mb-md animate-fade-up" onclick="window.location.href='loan-details.html?id=${loan.id}'">
      <div class="loan-left">
        <div class="loan-id">Application #${loan.id}</div>
        <div class="loan-purpose">${loan.purpose}</div>
        <div class="loan-amount">${formatCurrency(loan.amount)}</div>
        <div class="loan-meta">
          ${loan.tenure} months &nbsp;·&nbsp; Applied ${formatDate(loan.created_at)}
          &nbsp;·&nbsp; ${suggestionBadge(loan.system_suggestion)}
        </div>
      </div>
      <div class="loan-right">
        ${statusBadge(loan.status)}
        <div style="margin-top:8px;color:var(--text-muted);font-size:0.8rem;">→ View</div>
      </div>
    </div>
  `).join('');
}

async function loadNotifications() {
  const body = document.getElementById('notif-body');
  try {
    const { ok, data } = await api('/notifications');
    if (!ok) { body.innerHTML = '<div class="text-muted text-center" style="padding:24px;">Failed to load.</div>'; return; }

    const notifs = data.notifications || [];
    if (notifs.length === 0) {
      body.innerHTML = '<div class="empty-state" style="padding:32px;"><div class="empty-icon">🔔</div><p>No notifications yet.</p></div>';
      return;
    }

    body.innerHTML = notifs.map(n => `
      <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markRead(${n.id}, this)">
        <div class="notification-dot ${n.type}"></div>
        <div>
          <div class="notification-message">${n.message}</div>
          <div class="notification-time">${timeAgo(n.created_at)}</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    body.innerHTML = '<div class="text-muted text-center" style="padding:24px;">Error loading notifications.</div>';
  }
}

async function markRead(id, el) {
  await api(`/notifications/${id}/read`, { method: 'PUT' });
  el.classList.remove('unread');
  loadNotifBadge(document.getElementById('notif-badge'));
}

async function markAllRead() {
  await api('/notifications/read-all', { method: 'PUT' });
  document.querySelectorAll('.notification-item.unread').forEach(el => el.classList.remove('unread'));
  const badge = document.getElementById('notif-badge');
  if (badge) badge.style.display = 'none';
  showToast('All notifications marked as read.', 'info');
}

function toggleNotifPanel() {
  // scroll to notifications section
  document.getElementById('notifications').scrollIntoView({ behavior: 'smooth' });
}

function logout() {
  clearAuth();
  window.location.href = '/auth.html';
}
