/* LearnSpace — Backend-Connected Authentication, Profile & Notification Bell */

window.LearnSpaceAuth = (function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;

  let currentUser = null;
  let authReadyPromise = null;

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'LS';
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }

  function getPasswordScore(password) {
    let score = 0;
    if (!password) return 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
    return Math.min(score, 4);
  }

  async function refreshSession() {
    try {
      const data = await window.LearnSpaceAPI.get('/api/auth/me');
      currentUser = data && data.user ? data.user : null;
    } catch {
      currentUser = null;
    }
    syncNavAuth();
    return currentUser;
  }

  function whenReady() {
    if (!authReadyPromise) {
      authReadyPromise = refreshSession();
    }
    return authReadyPromise;
  }

  function getSession() {
    return currentUser && currentUser.role === 'student' ? currentUser : null;
  }

  function getAdminSession() {
    return currentUser && currentUser.role === 'admin' ? currentUser : null;
  }

  function getAnyUser() {
    return currentUser;
  }

  async function registerStudent({ fullName, email, phone, password, remember = true }) {
    const data = await window.LearnSpaceAPI.post('/api/auth/register', {
      fullName: String(fullName || '').trim(),
      email: String(email || '').trim().toLowerCase(),
      phone: String(phone || '').trim(),
      password,
      remember
    });
    currentUser = data.user;
    syncNavAuth();
    return currentUser;
  }

  async function loginStudent({ email, password, remember = true }) {
    const data = await window.LearnSpaceAPI.post('/api/auth/login', {
      email: String(email || '').trim().toLowerCase(),
      password,
      remember
    });
    currentUser = data.user;
    syncNavAuth();
    return currentUser;
  }

  async function loginAdmin({ email, password }) {
    const data = await window.LearnSpaceAPI.post('/api/admin/login', {
      email: String(email || '').trim().toLowerCase(),
      password,
      remember: true
    });
    currentUser = data.user;
    syncNavAuth();
    return currentUser;
  }

  async function updateProfile({ fullName, phone }) {
    const data = await window.LearnSpaceAPI.put('/api/auth/profile', {
      fullName: String(fullName || '').trim(),
      phone: String(phone || '').trim()
    });
    currentUser = { ...currentUser, ...data.user };
    syncNavAuth();
    return currentUser;
  }

  async function logout() {
    try {
      await window.LearnSpaceAPI.post('/api/auth/logout', {});
    } catch {
      // Ignore network error on signout cleanup
    }
    currentUser = null;
    syncNavAuth();
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildNotifBell() {
    const wrap = document.createElement('div');
    wrap.className = 'notif-wrap';

    const unread = Number((currentUser && currentUser.unreadNotifications) || 0);
    wrap.innerHTML = `
      <button type="button" class="notif-bell" aria-label="Notifications" aria-expanded="false" id="nav-notif-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <span class="notif-badge" id="nav-notif-badge" ${unread > 0 ? '' : 'hidden'}>${unread}</span>
      </button>
      <div class="notif-dropdown" id="nav-notif-dropdown" hidden>
        <div class="notif-dropdown__head">
          <span>Notifications</span>
          <button type="button" id="notif-mark-all-btn">Mark all read</button>
        </div>
        <div class="notif-dropdown__list" id="notif-dropdown-list">
          <div class="notif-item"><span class="notif-item__msg">Loading...</span></div>
        </div>
      </div>
    `;

    const btn = wrap.querySelector('#nav-notif-btn');
    const dropdown = wrap.querySelector('#nav-notif-dropdown');
    const listEl = wrap.querySelector('#notif-dropdown-list');
    const badgeEl = wrap.querySelector('#nav-notif-badge');
    const markAllBtn = wrap.querySelector('#notif-mark-all-btn');

    function updateBadge(count) {
      if (currentUser) currentUser.unreadNotifications = count;
      if (count > 0) {
        badgeEl.textContent = String(count);
        badgeEl.hidden = false;
      } else {
        badgeEl.hidden = true;
      }
      document.dispatchEvent(new CustomEvent('learnspace:notifications-updated', { detail: { unreadCount: count } }));
    }

    async function loadNotifications() {
      try {
        const data = await window.LearnSpaceAPI.get('/api/notifications');
        updateBadge(data.unreadCount);
        const items = data.notifications || [];
        if (!items.length) {
          listEl.innerHTML = `<div class="notif-item"><span class="notif-item__msg">No notifications yet.</span></div>`;
          return;
        }
        listEl.innerHTML = items
          .slice(0, 12)
          .map(
            (n) => `
          <div class="notif-item ${n.isRead ? '' : 'is-unread'}">
            <span class="notif-item__title">${escapeHtml(n.title)}</span>
            <span class="notif-item__msg">${escapeHtml(n.message)}</span>
            <div class="notif-item__meta">
              <span>${escapeHtml(n.category.toUpperCase())}</span>
              <span class="notif-item__actions">
                ${n.link ? `<a href="${escapeHtml(n.link)}">Open</a>` : ''}
                ${n.isRead ? '' : `<button type="button" data-read-notif="${n.id}">Mark read</button>`}
              </span>
            </div>
          </div>
        `
          )
          .join('');
      } catch (err) {
        listEl.innerHTML = `<div class="notif-item"><span class="notif-item__msg">${escapeHtml(err.message)}</span></div>`;
      }
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dropdown.hidden;
      dropdown.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) loadNotifications();
    });

    markAllBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await window.LearnSpaceAPI.post('/api/notifications/read-all', {});
      await loadNotifications();
    });

    listEl.addEventListener('click', async (e) => {
      const readBtn = e.target.closest('[data-read-notif]');
      if (!readBtn) return;
      e.stopPropagation();
      const id = readBtn.getAttribute('data-read-notif');
      await window.LearnSpaceAPI.post(`/api/notifications/${id}/read`, {});
      await loadNotifications();
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) {
        dropdown.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });

    return wrap;
  }

  function syncNavAuth() {
    const desktopActions = document.querySelector('.nav-actions');
    const mobileActions = document.querySelector('.mobile-drawer__actions');
    const page = document.body.dataset.page || '';

    if (currentUser && currentUser.role === 'student') {
      const firstName = currentUser.fullName.split(/\s+/)[0] || 'Student';
      const initials = getInitials(currentUser.fullName);

      if (desktopActions) {
        desktopActions.innerHTML = '';
        desktopActions.appendChild(buildNotifBell());

        const chip = document.createElement('span');
        chip.className = 'nav-user';
        chip.innerHTML = `<span class="nav-user__avatar" aria-hidden="true">${escapeHtml(initials)}</span><span>${escapeHtml(firstName)}</span>`;
        desktopActions.appendChild(chip);

        if (page !== 'dashboard') {
          const dashBtn = document.createElement('a');
          dashBtn.href = './dashboard.html';
          dashBtn.className = 'btn btn--primary btn--sm';
          dashBtn.textContent = 'Dashboard';
          desktopActions.appendChild(dashBtn);
        }

        const outBtn = document.createElement('button');
        outBtn.type = 'button';
        outBtn.className = 'btn btn--sm';
        outBtn.textContent = 'Logout';
        outBtn.addEventListener('click', async () => {
          await logout();
          if (document.body.dataset.authPage || page === 'dashboard' || page === 'learn' || page === 'quiz') {
            window.location.href = './login.html';
          } else if (window.LearnSpaceMotion) {
            window.LearnSpaceMotion.showToast('Signed Out', 'You have been logged out safely.');
          }
        });
        desktopActions.appendChild(outBtn);
      }

      if (mobileActions) {
        mobileActions.innerHTML = `
          <a href="./dashboard.html" class="btn btn--primary">${escapeHtml(firstName)}'s Dashboard</a>
          <button type="button" class="btn" id="mobile-logout-btn">Logout</button>
        `;
        const mb = mobileActions.querySelector('#mobile-logout-btn');
        if (mb) mb.addEventListener('click', async () => {
          await logout();
          window.location.href = './index.html';
        });
      }
      return;
    }

    if (currentUser && currentUser.role === 'admin') {
      if (desktopActions) {
        desktopActions.innerHTML = `
          <span class="nav-user"><span class="nav-user__avatar">AD</span><span>Admin</span></span>
          ${page === 'admin' ? '' : '<a href="./admin.html" class="btn btn--primary btn--sm">Admin Panel</a>'}
          <button type="button" class="btn btn--sm" id="admin-nav-logout">Logout</button>
        `;
        const lo = desktopActions.querySelector('#admin-nav-logout');
        if (lo) lo.addEventListener('click', async () => {
          await logout();
          window.location.href = './admin-login.html';
        });
      }
      return;
    }

    if (desktopActions) {
      desktopActions.innerHTML = `
        <a href="./login.html" class="btn btn--ghost btn--sm">Login</a>
        <a href="./register.html" class="btn btn--primary btn--sm">Sign Up <span class="btn__arrow" aria-hidden="true">→</span></a>
      `;
    }
    if (mobileActions) {
      mobileActions.innerHTML = `
        <a href="./login.html" class="btn">Login</a>
        <a href="./register.html" class="btn btn--primary">Sign Up</a>
      `;
    }
  }

  function showAlert(el, type, message) {
    if (!el) return;
    el.className = `auth-alert auth-alert--${type}`;
    el.textContent = message;
    el.hidden = false;
  }

  function hideAlert(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  function setFieldError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    const err = field.querySelector('.field__error');
    if (message) {
      field.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      if (err) err.textContent = message;
    } else {
      field.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      if (err) err.textContent = '';
    }
  }

  function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.getAttribute('data-toggle-password'));
        if (!input) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.textContent = showing ? 'Show' : 'Hide';
        btn.setAttribute('aria-pressed', String(!showing));
      });
    });
  }

  function initMobileDrawer() {
    const toggle = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;
    const close = () => {
      toggle.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
    };
    toggle.addEventListener('click', () => {
      const exp = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!exp));
      drawer.classList.toggle('is-open', !exp);
    });
    drawer.querySelectorAll('a, button').forEach((el) => el.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  function initRegisterPage() {
    const form = document.getElementById('register-form');
    if (!form) return;

    const nameInput = document.getElementById('reg-name');
    const emailInput = document.getElementById('reg-email');
    const phoneInput = document.getElementById('reg-phone');
    const pwInput = document.getElementById('reg-password');
    const confirmInput = document.getElementById('reg-confirm');
    const termsInput = document.getElementById('reg-terms');
    const alertBox = document.getElementById('auth-alert');
    const strengthEl = document.getElementById('pw-strength');
    const strengthLabel = document.getElementById('pw-strength-label');
    const submitBtn = document.getElementById('register-submit');

    const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
    pwInput.addEventListener('input', () => {
      const score = getPasswordScore(pwInput.value);
      strengthEl.setAttribute('data-score', String(score));
      strengthLabel.textContent = pwInput.value ? labels[score] : '8+ chars';
      setFieldError(pwInput, '');
    });
    [nameInput, emailInput, phoneInput, confirmInput].forEach((i) =>
      i.addEventListener('input', () => setFieldError(i, ''))
    );

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);

      let valid = true;
      if (nameInput.value.trim().length < 2) {
        setFieldError(nameInput, 'Enter your full name (at least 2 characters).');
        valid = false;
      }
      if (!EMAIL_RE.test(emailInput.value.trim().toLowerCase())) {
        setFieldError(emailInput, 'Enter a valid email address.');
        valid = false;
      }
      if (phoneInput.value.trim() && !PHONE_RE.test(phoneInput.value.trim())) {
        setFieldError(phoneInput, 'Enter a valid 10-digit Indian mobile number.');
        valid = false;
      }
      if (pwInput.value.length < 8) {
        setFieldError(pwInput, 'Password must be at least 8 characters long.');
        valid = false;
      }
      if (confirmInput.value !== pwInput.value) {
        setFieldError(confirmInput, 'Passwords do not match.');
        valid = false;
      }
      if (!termsInput.checked) {
        showAlert(alertBox, 'error', 'Please accept the student learning terms.');
        valid = false;
      }
      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
      try {
        await registerStudent({
          fullName: nameInput.value,
          email: emailInput.value,
          phone: phoneInput.value,
          password: pwInput.value,
          remember: true
        });
        window.location.href = './dashboard.html';
      } catch (err) {
        showAlert(alertBox, 'error', err.message || 'Could not create account.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Student Account →';
      }
    });
  }

  function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;
    const emailInput = document.getElementById('login-email');
    const pwInput = document.getElementById('login-password');
    const rememberInput = document.getElementById('login-remember');
    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('login-submit');

    [emailInput, pwInput].forEach((i) => i.addEventListener('input', () => setFieldError(i, '')));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);

      if (!EMAIL_RE.test(emailInput.value.trim().toLowerCase())) {
        setFieldError(emailInput, 'Enter a valid email address.');
        return;
      }
      if (!pwInput.value) {
        setFieldError(pwInput, 'Enter your password.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
      try {
        await loginStudent({
          email: emailInput.value,
          password: pwInput.value,
          remember: rememberInput.checked
        });
        const next = new URLSearchParams(window.location.search).get('next');
        window.location.href = next && next.startsWith('./') ? next : './dashboard.html';
      } catch (err) {
        showAlert(alertBox, 'error', err.message || 'Invalid email or password.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to LearnSpace →';
      }
    });
  }

  function initAdminLoginPage() {
    const form = document.getElementById('admin-login-form');
    if (!form) return;
    const emailInput = document.getElementById('admin-email');
    const pwInput = document.getElementById('admin-password');
    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('admin-login-submit');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hideAlert(alertBox);
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verifying admin...';
      try {
        await loginAdmin({ email: emailInput.value, password: pwInput.value });
        window.location.href = './admin.html';
      } catch (err) {
        showAlert(alertBox, 'error', err.message || 'Invalid admin credentials.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to Admin Panel →';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initPasswordToggles();
    await whenReady();
    if (document.body.dataset.authPage) {
      initMobileDrawer();
      const yr = document.getElementById('footer-year');
      if (yr) yr.textContent = String(new Date().getFullYear());
      if (window.LearnSpaceMotion && window.LearnSpaceMotion.initHeaderScroll) {
        window.LearnSpaceMotion.initHeaderScroll();
      }
    }
    initRegisterPage();
    initLoginPage();
    initAdminLoginPage();
  });

  return {
    whenReady,
    refreshSession,
    getSession,
    getAdminSession,
    getAnyUser,
    getPublicProfile: () => currentUser,
    updateProfile,
    registerStudent,
    loginStudent,
    loginAdmin,
    logout,
    syncNavAuth,
    getInitials
  };
})();
