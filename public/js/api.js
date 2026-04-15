// Shared API client & auth utilities
const API_BASE = '/api';
const TOKEN_KEY = 'loan_token';
const USER_KEY = 'loan_user';

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function getUser() { const u = localStorage.getItem(USER_KEY); return u ? JSON.parse(u) : null; }
function setAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
function clearAuth() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }

function requireAuth(adminOnly = false) {
  const token = getToken();
  const user = getUser();
  if (!token || !user) { window.location.href = '/auth.html'; return null; }
  if (adminOnly && user.role !== 'admin') { window.location.href = '/dashboard.html'; return null; }
  if (!adminOnly && user.role === 'admin') { window.location.href = '/admin.html'; return null; }
  return user;
}

function requireAdminAuth() {
  const token = getToken();
  const user = getUser();
  if (!token || !user) { window.location.href = '/auth.html'; return null; }
  if (user.role !== 'admin') { window.location.href = '/dashboard.html'; return null; }
  return user;
}

async function api(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_BASE + endpoint, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 || res.status === 403) {
    if (endpoint !== '/auth/login' && endpoint !== '/auth/register') {
      clearAuth(); window.location.href = '/auth.html'; return;
    }
  }
  return { ok: res.ok, status: res.status, data };
}

async function apiForm(endpoint, formData, options = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(API_BASE + endpoint, { method: 'POST', headers, body: formData, ...options });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// ─────────────────────────────── TOAST ────────────────────────────────
let toastContainer = null;
function showToast(message, type = 'info', duration = 3500) {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '🔔'}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(30px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
}

// ─────────────────────── FORMATTING HELPERS ───────────────────────────
function formatCurrency(num) {
  if (!num && num !== 0) return '—';
  return '₹' + Number(num).toLocaleString('en-IN');
}
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return Math.floor(h / 24) + 'd ago';
}

function statusBadge(status) {
  const map = {
    pending: '<span class="badge badge-pending badge-dot">Pending</span>',
    under_review: '<span class="badge badge-under_review badge-dot">Under Review</span>',
    approved: '<span class="badge badge-approved badge-dot">Approved</span>',
    rejected: '<span class="badge badge-rejected badge-dot">Rejected</span>',
  };
  return map[status] || `<span class="badge badge-primary">${status}</span>`;
}

function suggestionBadge(s) {
  if (!s || s === 'evaluating' || s === 'pending') return '<span class="badge badge-primary animate-pulse">Evaluating…</span>';
  if (s.includes('Not')) return '<span class="badge badge-not_eligible">Not Eligible</span>';
  if (s.includes('Strongly')) return '<span class="badge badge-approved">Strongly Eligible</span>';
  if (s.includes('Marginal')) return '<span class="badge badge-marginal">Marginally Eligible</span>';
  if (s.includes('Eligible')) return '<span class="badge badge-eligible">Eligible</span>';
  return `<span class="badge badge-primary">${s}</span>`;
}

// ─────────────────── NOTIFICATION COUNT IN NAVBAR ─────────────────────
async function loadNotifBadge(badgeEl) {
  if (!getToken() || !badgeEl) return;
  try {
    const { ok, data } = await api('/notifications');
    if (ok && data.unread_count > 0) {
      badgeEl.textContent = data.unread_count > 9 ? '9+' : data.unread_count;
      badgeEl.style.display = 'flex';
    } else {
      badgeEl.style.display = 'none';
    }
  } catch { /* ignore */ }
}

window.api = api;
window.apiForm = apiForm;
window.getToken = getToken;
window.getUser = getUser;
window.setAuth = setAuth;
window.clearAuth = clearAuth;
window.requireAuth = requireAuth;
window.requireAdminAuth = requireAdminAuth;
window.showToast = showToast;
window.formatCurrency = formatCurrency;
window.formatDate = formatDate;
window.formatDateTime = formatDateTime;
window.timeAgo = timeAgo;
window.statusBadge = statusBadge;
window.suggestionBadge = suggestionBadge;
window.loadNotifBadge = loadNotifBadge;
