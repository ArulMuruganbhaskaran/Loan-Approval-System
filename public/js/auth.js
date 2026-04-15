// Auth page logic — supports 2-step OTP login
(function () {
  // Redirect if already logged in
  const user = getUser();
  if (user) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return;
  }

  // Check URL param for mode
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'register') switchTab('register');

  // Setup form listeners
  document.getElementById('form-login').addEventListener('submit', handleLogin);
  document.getElementById('form-register').addEventListener('submit', handleRegister);

  const forgotLink = document.getElementById('forgot-password-link');
  if (forgotLink) {
    forgotLink.addEventListener('click', handleForgotPassword);
  }
})();

/* ─────────────────────── TAB / PANEL SWITCHING ──────────────────────── */
function switchTab(tab) {
  const legacyTab = document.getElementById('tab-' + tab);
  if (legacyTab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.form-panel').forEach(p => p.classList.remove('active'));
    legacyTab.classList.add('active');
    document.getElementById('panel-' + tab).classList.add('active');
  } else {
    const container = document.getElementById('auth-container');
    if (container) {
      if (tab === 'register') container.classList.add('sign-up-mode');
      else container.classList.remove('sign-up-mode');
    }
  }
}

/* ─────────────────────── ALERT HELPERS ──────────────────────────────── */
function showMsg(id, message, type = 'error') {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `alert alert-${type}`;
  el.textContent = message;
  el.style.display = 'flex';
}
function hideMsg(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

/* ─────────────────────── LOGIN ──────────────────────────────── */
async function handleLogin(e) {
  e.preventDefault();
  hideMsg('msg-login');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) { showMsg('msg-login', 'Please enter both email and password.'); return; }

  const btn = document.getElementById('btn-login');
  const text = document.getElementById('btn-login-text');
  const spin = document.getElementById('btn-login-spin');
  btn.disabled = true; text.textContent = 'Verifying…'; spin.classList.remove('hidden');

  try {
    const { ok, data } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (ok && data.success && data.token) {
      showMsg('msg-login', data.message || 'Login successful!', 'success');
      setAuth(data.token, data.user);
      setTimeout(() => {
        window.location.href = data.user.role === 'admin' ? '/admin.html' : '/dashboard.html';
      }, 500);
    } else {
      showMsg('msg-login', data.message || 'Login failed. Please check your credentials.');
    }
  } catch (err) {
    showMsg('msg-login', 'Network error. Please try again.');
  } finally {
    btn.disabled = false; text.textContent = 'Sign In'; spin.classList.add('hidden');
  }
}
/* ─────────────────────── REGISTER ───────────────────────────────────── */
async function handleRegister(e) {
  e.preventDefault();
  hideMsg('msg-register');
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const phone = document.getElementById('reg-phone').value.trim();
  const password = document.getElementById('reg-password').value;
  const confirm = document.getElementById('reg-confirm').value;

  if (!name || !email || !password) { showMsg('msg-register', 'Please fill all required fields.'); return; }
  if (password.length < 6) { showMsg('msg-register', 'Password must be at least 6 characters.'); return; }
  if (password !== confirm) { showMsg('msg-register', 'Passwords do not match.'); return; }

  const btn = document.getElementById('btn-register');
  const text = document.getElementById('btn-register-text');
  const spin = document.getElementById('btn-register-spin');
  btn.disabled = true; text.textContent = 'Creating account…'; spin.classList.remove('hidden');

  try {
    const { ok, data } = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, phone })
    });

    if (ok && data.success) {
      setAuth(data.token, data.user);
      showMsg('msg-register', 'Account created! Redirecting to dashboard…', 'success');
      setTimeout(() => { window.location.href = '/dashboard.html'; }, 600);
    } else {
      showMsg('msg-register', data.message || 'Registration failed. Please try again.');
    }
  } catch (err) {
    showMsg('msg-register', 'Network error. Please try again.');
  } finally {
    btn.disabled = false; text.textContent = 'Create Account'; spin.classList.add('hidden');
  }
}

/* ─────────────────────── FORGOT PASSWORD ────────────────────────────── */
async function handleForgotPassword(e) {
  e.preventDefault();
  hideMsg('msg-login');
  const email = document.getElementById('login-email').value.trim();

  if (!email) {
    showMsg('msg-login', 'Please enter your email address first.', 'warning');
    return;
  }

  const text = document.getElementById('btn-login-text');
  const originalText = text.textContent;
  text.textContent = 'Sending…';

  try {
    const { ok, data } = await api('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });

    if (ok && data.success) {
      showMsg('msg-login', data.message, 'success');
    } else {
      showMsg('msg-login', data.message || 'Error processing request.');
    }
  } catch (err) {
    showMsg('msg-login', 'Network error. Please try again.');
  } finally {
    text.textContent = originalText;
  }
}
