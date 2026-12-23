/* LearnSpace — Backend-Connected Authentication, Profile & Notification Bell */

window.LearnSpaceAuth = (function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;
  const LOCAL_USERS_KEY = 'learnspace_students_v1';
  const LOCAL_SESSION_KEY = 'learnspace_session_v1';
  const FLASH_TOAST_KEY = 'learnspace_flash_toast_v1';

  /* Pluggable OAuth provider metadata (swap in Firebase Auth / Supabase via registerOAuthAdapter) */
  const OAUTH_PROVIDERS = {
    google: {
      key: 'google',
      label: 'Google',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>',
      demoAccounts: [
        { fullName: 'Aarav Nair', email: 'aarav.nair@gmail.com' },
        { fullName: 'Priya Menon', email: 'priya.menon@gmail.com' }
      ]
    },
    linkedin: {
      key: 'linkedin',
      label: 'LinkedIn',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#0A66C2" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z"/></svg>',
      demoAccounts: [
        { fullName: 'Karthik Rajan', email: 'karthik.rajan@outlook.com' },
        { fullName: 'Divya Krishnan', email: 'divya.krishnan@company.in' }
      ]
    },
    github: {
      key: 'github',
      label: 'GitHub',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#111111" d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.98 10.98 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>',
      demoAccounts: [
        { fullName: 'Moorthi Dev', email: 'moorthi.dev@users.noreply.github.com' },
        { fullName: 'Ananya Code', email: 'ananya.code@users.noreply.github.com' }
      ]
    }
  };

  /* Register custom real OAuth adapters here (e.g. Firebase Auth signInWithPopup or Supabase signInWithOAuth) */
  const oauthAdapters = {};

  function registerOAuthAdapter(providerKey, handler) {
    const key = String(providerKey || '').toLowerCase();
    if (key && typeof handler === 'function') {
      oauthAdapters[key] = handler;
    }
  }

  function setFlashToast(title, message) {
    try {
      sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ title, message }));
    } catch {
      // Ignore storage errors
    }
  }

  function consumeFlashToast() {
    try {
      const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
      if (!raw) return;
      sessionStorage.removeItem(FLASH_TOAST_KEY);
      const data = JSON.parse(raw);
      if (data && data.title && window.LearnSpaceMotion && window.LearnSpaceMotion.showToast) {
        window.LearnSpaceMotion.showToast(data.title, data.message || '');
      }
    } catch {
      // Ignore parse/storage errors
    }
  }

  let currentUser = null;
  let authReadyPromise = null;
  let usingLocalAuth = false;

  function isBackendUnavailable(err) {
    return Boolean(
      !err ||
        err.status === 404 ||
        err.status === 405 ||
        err.status === 502 ||
        err.status === 503 ||
        err instanceof TypeError
    );
  }

  function loadLocalUsers() {
    try {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalUsers(users) {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }

  function getLocalSession() {
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY) || sessionStorage.getItem(LOCAL_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.email ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveLocalSession(user, remember = true) {
    const publicUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || '',
      role: 'student',
      authProvider: user.authProvider || 'Email',
      createdAt: user.createdAt || new Date().toISOString(),
      unreadNotifications: 0,
      authMode: 'local'
    };
    localStorage.removeItem(LOCAL_SESSION_KEY);
    sessionStorage.removeItem(LOCAL_SESSION_KEY);
    if (remember) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(publicUser));
    } else {
      sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(publicUser));
    }
    return publicUser;
  }

  function clearLocalSession() {
    localStorage.removeItem(LOCAL_SESSION_KEY);
    sessionStorage.removeItem(LOCAL_SESSION_KEY);
  }

  function generateSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
  }

  async function hashPasswordLocal(password, salt) {
    const payload = `${salt}:${password}`;
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback for non-secure contexts (e.g. file://) where SubtleCrypto is unavailable
    let h1 = 0xdeadbeef ^ payload.length;
    let h2 = 0x41c6ce57 ^ payload.length;
    for (let i = 0; i < payload.length; i++) {
      const ch = payload.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  }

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
      if (data && data.user) {
        currentUser = data.user;
        usingLocalAuth = false;
      } else {
        // Keep active localStorage / simulated social login session unless user explicitly logged out
        const local = getLocalSession();
        if (local && local.authMode === 'local') {
          currentUser = local;
          usingLocalAuth = true;
        } else {
          currentUser = null;
        }
      }
    } catch (err) {
      if (isBackendUnavailable(err)) {
        const local = getLocalSession();
        if (local) {
          currentUser = local;
          usingLocalAuth = true;
        } else {
          currentUser = null;
        }
      } else {
        currentUser = null;
      }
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
    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();

    try {
      const data = await window.LearnSpaceAPI.post('/api/auth/register', {
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password,
        remember
      });
      usingLocalAuth = false;
      clearLocalSession();
      currentUser = data.user;
      syncNavAuth();
      return currentUser;
    } catch (err) {
      if (!isBackendUnavailable(err)) {
        throw err;
      }
      // Static-host fallback (e.g. Netlify without backend proxy / file://)
      const users = loadLocalUsers();
      if (users.some((u) => String(u.email || '').toLowerCase() === cleanEmail)) {
        throw new Error('An account with this email already exists. Please log in instead.');
      }
      const salt = generateSalt();
      const passwordHash = await hashPasswordLocal(password, salt);
      const newUser = {
        id: `stu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'student',
        salt,
        passwordHash,
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      saveLocalUsers(users);
      usingLocalAuth = true;
      currentUser = saveLocalSession(newUser, remember);
      syncNavAuth();
      return currentUser;
    }
  }

  async function loginStudent({ email, password, remember = true }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      const data = await window.LearnSpaceAPI.post('/api/auth/login', {
        email: cleanEmail,
        password,
        remember
      });
      usingLocalAuth = false;
      clearLocalSession();
      currentUser = data.user;
      syncNavAuth();
      return currentUser;
    } catch (err) {
      if (!isBackendUnavailable(err)) {
        throw err;
      }
      const users = loadLocalUsers();
      const user = users.find(
        (u) => String(u.email || '').toLowerCase() === cleanEmail && u.role === 'student'
      );
      if (!user) {
        throw new Error('Invalid email or password.');
      }
      const candidateHash = await hashPasswordLocal(password, user.salt);
      if (candidateHash !== user.passwordHash) {
        throw new Error('Invalid email or password.');
      }
      usingLocalAuth = true;
      currentUser = saveLocalSession(user, remember);
      syncNavAuth();
      return currentUser;
    }
  }

  async function signInWithSocialProvider(providerKey, profile = null, remember = true) {
    const key = String(providerKey || '').toLowerCase();
    const provider = OAUTH_PROVIDERS[key];
    if (!provider) {
      throw new Error('Unsupported social login provider.');
    }

    // If a real OAuth adapter (Firebase / Supabase) has been registered, delegate directly to it
    let resolvedProfile = profile;
    if (!resolvedProfile && oauthAdapters[key]) {
      resolvedProfile = await oauthAdapters[key](provider);
    }
    if (!resolvedProfile) {
      throw new Error(`No profile returned from ${provider.label}.`);
    }

    const cleanName = String(resolvedProfile.fullName || '').trim();
    const cleanEmail = String(resolvedProfile.email || '').trim().toLowerCase();
    if (cleanName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters).');
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }

    const users = loadLocalUsers();
    const existingIdx = users.findIndex((u) => String(u.email || '').toLowerCase() === cleanEmail);
    let userRecord;

    if (existingIdx !== -1) {
      // Preserve existing email/password credentials (salt/passwordHash) if present
      const existing = users[existingIdx];
      userRecord = {
        ...existing,
        fullName: cleanName || existing.fullName,
        authProvider: provider.label,
        linkedProviders: Array.from(
          new Set([...(Array.isArray(existing.linkedProviders) ? existing.linkedProviders : []), provider.label])
        ),
        lastLoginAt: new Date().toISOString()
      };
      users[existingIdx] = userRecord;
    } else {
      userRecord = {
        id: `stu_${key}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        fullName: cleanName,
        email: cleanEmail,
        phone: '',
        role: 'student',
        authProvider: provider.label,
        linkedProviders: [provider.label],
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };
      users.push(userRecord);
    }

    saveLocalUsers(users);
    usingLocalAuth = true;
    currentUser = saveLocalSession(userRecord, remember);
    syncNavAuth();
    return currentUser;
  }

  function getPostAuthRedirect() {
    const next = new URLSearchParams(window.location.search).get('next');
    return next && next.startsWith('./') ? next : './dashboard.html';
  }

  function openSocialAuthModal(providerKey) {
    const key = String(providerKey || '').toLowerCase();
    const provider = OAUTH_PROVIDERS[key];
    if (!provider) return;

    // If a real OAuth adapter is plugged in, bypass the simulated popup immediately
    if (oauthAdapters[key]) {
      signInWithSocialProvider(key, null, true)
        .then((user) => {
          setFlashToast(`Signed in with ${provider.label}!`, `Welcome, ${user.fullName}.`);
          window.location.href = getPostAuthRedirect();
        })
        .catch((err) => {
          const alertBox = document.getElementById('auth-alert');
          showAlert(alertBox, 'error', err.message || `${provider.label} sign-in failed.`);
        });
      return;
    }

    const existing = document.getElementById('social-auth-modal-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'social-auth-modal-backdrop';
    backdrop.className = 'social-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'social-modal-title');

    const presetsHtml = provider.demoAccounts
      .map(
        (acct, idx) => `
        <button type="button" class="social-preset-btn" data-preset-idx="${idx}">
          <span class="social-preset-btn__avatar" aria-hidden="true">${escapeHtml(getInitials(acct.fullName))}</span>
          <span class="social-preset-btn__meta">
            <strong>${escapeHtml(acct.fullName)}</strong>
            <span>${escapeHtml(acct.email)}</span>
          </span>
        </button>
      `
      )
      .join('');

    backdrop.innerHTML = `
      <div class="social-modal">
        <div class="social-modal__head">
          <div class="social-modal__brand">
            <span class="social-modal__icon">${provider.iconSvg}</span>
            <div>
              <h3 id="social-modal-title" class="social-modal__title">Continue with ${escapeHtml(provider.label)}</h3>
              <p class="social-modal__sub">Simulated OAuth · localStorage Session</p>
            </div>
          </div>
          <button type="button" class="social-modal__close" data-close-social aria-label="Close modal">×</button>
        </div>

        <div class="social-modal__presets">
          <span class="social-modal__label">Quick Demo Accounts</span>
          ${presetsHtml}
        </div>

        <div class="auth-divider" style="margin:0.15rem 0;"><span>Or enter your details</span></div>

        <form id="social-modal-form" class="auth-form" style="gap:0.85rem;" novalidate>
          <div class="field">
            <label for="social-full-name">Full Name</label>
            <input id="social-full-name" class="field__input" type="text" placeholder="e.g. Aarav Nair" required />
            <p class="field__error" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="social-email">${escapeHtml(provider.label)} Email</label>
            <input id="social-email" class="field__input" type="email" placeholder="you@example.com" required />
            <p class="field__error" aria-live="polite"></p>
          </div>
          <div id="social-modal-error" class="auth-alert auth-alert--error" role="alert" hidden></div>
          <div class="social-modal__actions">
            <button type="button" class="btn btn--sm" data-close-social>Cancel</button>
            <button type="submit" id="social-modal-submit" class="btn btn--primary">Continue with ${escapeHtml(provider.label)} →</button>
          </div>
        </form>

        <p class="social-modal__note">
          This demo popup simulates ${escapeHtml(provider.label)} sign-in locally in your browser without modifying existing email/password accounts. Real OAuth (Firebase / Supabase) can be connected via <code>LearnSpaceAuth.registerOAuthAdapter()</code>.
        </p>
      </div>
    `;

    document.body.appendChild(backdrop);

    const nameInput = backdrop.querySelector('#social-full-name');
    const emailInput = backdrop.querySelector('#social-email');
    const errBox = backdrop.querySelector('#social-modal-error');
    const submitBtn = backdrop.querySelector('#social-modal-submit');
    const closeModal = () => {
      document.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };

    document.addEventListener('keydown', onKeyDown);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    backdrop.querySelectorAll('[data-close-social]').forEach((btn) => btn.addEventListener('click', closeModal));

    async function complete(fullName, email) {
      hideAlert(errBox);
      setFieldError(nameInput, '');
      setFieldError(emailInput, '');

      let ok = true;
      if (String(fullName || '').trim().length < 2) {
        setFieldError(nameInput, 'Enter your full name (at least 2 characters).');
        ok = false;
      }
      if (!EMAIL_RE.test(String(email || '').trim().toLowerCase())) {
        setFieldError(emailInput, 'Enter a valid email address.');
        ok = false;
      }
      if (!ok) return;

      submitBtn.disabled = true;
      submitBtn.textContent = `Connecting ${provider.label}...`;
      try {
        const user = await signInWithSocialProvider(key, { fullName, email }, true);
        if (window.LearnSpaceMotion && window.LearnSpaceMotion.showToast) {
          window.LearnSpaceMotion.showToast(`Signed in with ${provider.label}!`, `Welcome, ${user.fullName}.`);
        }
        setFlashToast(`Signed in with ${provider.label}!`, `Welcome, ${user.fullName}.`);
        closeModal();
        window.location.href = getPostAuthRedirect();
      } catch (err) {
        showAlert(errBox, 'error', err.message || `Could not sign in with ${provider.label}.`);
        submitBtn.disabled = false;
        submitBtn.textContent = `Continue with ${provider.label} →`;
      }
    }

    backdrop.querySelectorAll('[data-preset-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acct = provider.demoAccounts[Number(btn.getAttribute('data-preset-idx'))];
        if (!acct) return;
        nameInput.value = acct.fullName;
        emailInput.value = acct.email;
        complete(acct.fullName, acct.email);
      });
    });

    backdrop.querySelector('#social-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      complete(nameInput.value, emailInput.value);
    });

    nameInput.focus();
  }

  function initSocialAuthButtons() {
    document.querySelectorAll('[data-social-provider]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSocialAuthModal(btn.getAttribute('data-social-provider'));
      });
    });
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
    const cleanName = String(fullName || '').trim();
    const cleanPhone = String(phone || '').trim();
    if (cleanName.length < 2) {
      throw new Error('Full name must be at least 2 characters long.');
    }
    if (cleanPhone && !PHONE_RE.test(cleanPhone)) {
      throw new Error('Enter a valid 10-digit Indian mobile number.');
    }
    if (usingLocalAuth || (currentUser && currentUser.authMode === 'local')) {
      const users = loadLocalUsers();
      const idx = users.findIndex((u) => u.id === currentUser.id);
      if (idx === -1) throw new Error('Student account not found.');
      users[idx].fullName = cleanName;
      users[idx].phone = cleanPhone;
      saveLocalUsers(users);
      const remember = Boolean(localStorage.getItem(LOCAL_SESSION_KEY));
      currentUser = saveLocalSession(users[idx], remember);
      syncNavAuth();
      return currentUser;
    }
    const data = await window.LearnSpaceAPI.put('/api/auth/profile', {
      fullName: cleanName,
      phone: cleanPhone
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
    clearLocalSession();
    usingLocalAuth = false;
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
        if (!usingLocalAuth && (!currentUser || currentUser.authMode !== 'local')) {
          desktopActions.appendChild(buildNotifBell());
        }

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
    if (!toggle || !drawer || toggle.dataset.drawerBound === '1') return;
    toggle.dataset.drawerBound = '1';

    const close = () => {
      toggle.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
    };
    const open = () => {
      toggle.setAttribute('aria-expanded', 'true');
      drawer.classList.add('is-open');
    };

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const exp = toggle.getAttribute('aria-expanded') === 'true';
      if (exp) close();
      else open();
    });

    // Close when clicking any link or button inside the drawer (handles dynamically populated auth buttons)
    drawer.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) {
        close();
      }
    });

    // Close when clicking outside the drawer and toggle button
    document.addEventListener('click', (e) => {
      if (!drawer.classList.contains('is-open')) return;
      if (!drawer.contains(e.target) && !toggle.contains(e.target)) {
        close();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        close();
      }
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

  function generateCaptchaCode(length = 5) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < length; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function drawCaptcha(canvas, code) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#EFEDE6';
    ctx.fillRect(0, 0, w, h);

    // Subtle editorial distraction lines
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(17,17,17,0.22)' : 'rgba(255,214,0,0.9)';
      ctx.lineWidth = i % 2 === 0 ? 1.5 : 3;
      ctx.beginPath();
      ctx.moveTo(Math.random() * 20, Math.random() * h);
      ctx.lineTo(w - Math.random() * 20, Math.random() * h);
      ctx.stroke();
    }

    // Subtle dots
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = 'rgba(17,17,17,0.18)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp spaced characters
    const step = (w - 28) / code.length;
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      ctx.save();
      const x = 18 + i * step + step * 0.35;
      const y = h / 2 + (Math.random() * 6 - 3);
      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.35);
      ctx.font = '800 22px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = '#111111';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }

  function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;
    const otpForm = document.getElementById('otp-login-form');
    const modeTabs = document.querySelectorAll('[data-login-mode]');
    const emailInput = document.getElementById('login-email');
    const pwInput = document.getElementById('login-password');
    const rememberInput = document.getElementById('login-remember');
    const alertBox = document.getElementById('auth-alert');
    const submitBtn = document.getElementById('login-submit');
    const captchaCanvas = document.getElementById('login-captcha-canvas');
    const captchaRefresh = document.getElementById('login-captcha-refresh');
    const captchaInput = document.getElementById('login-captcha-input');

    let currentCaptcha = generateCaptchaCode(5);
    const refreshCaptcha = () => {
      currentCaptcha = generateCaptchaCode(5);
      drawCaptcha(captchaCanvas, currentCaptcha);
      if (captchaInput) {
        captchaInput.value = '';
        setFieldError(captchaInput, '');
      }
    };
    drawCaptcha(captchaCanvas, currentCaptcha);
    if (captchaRefresh) captchaRefresh.addEventListener('click', refreshCaptcha);

    // Toggle between Password + Captcha and Email OTP (Demo)
    modeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-login-mode');
        hideAlert(alertBox);
        modeTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        form.hidden = mode !== 'password';
        if (otpForm) otpForm.hidden = mode !== 'otp';
      });
    });

    [emailInput, pwInput, captchaInput].filter(Boolean).forEach((i) =>
      i.addEventListener('input', () => setFieldError(i, ''))
    );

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
      if (captchaInput) {
        const entered = captchaInput.value.trim().toUpperCase();
        if (!entered) {
          setFieldError(captchaInput, 'Please enter the security code shown above.');
          return;
        }
        if (entered !== currentCaptcha) {
          setFieldError(captchaInput, 'Incorrect captcha code. Please try the new code.');
          refreshCaptcha();
          captchaInput.focus();
          return;
        }
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
      try {
        await loginStudent({
          email: emailInput.value,
          password: pwInput.value,
          remember: rememberInput.checked
        });
        window.location.href = getPostAuthRedirect();
      } catch (err) {
        showAlert(alertBox, 'error', err.message || 'Invalid email or password.');
        refreshCaptcha();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to LearnSpace →';
      }
    });

    // Email OTP (Demo) flow
    if (otpForm) {
      const otpEmail = document.getElementById('otp-email');
      const otpSendBtn = document.getElementById('otp-send-btn');
      const otpBanner = document.getElementById('otp-demo-banner');
      const otpCodeInput = document.getElementById('otp-code-input');
      const otpTimerLabel = document.getElementById('otp-timer-label');
      const otpVerifyBtn = document.getElementById('otp-verify-submit');

      let generatedOtp = '';
      let otpExpiresAt = 0;
      let otpEmailTarget = '';
      let countdownId = null;

      [otpEmail, otpCodeInput].filter(Boolean).forEach((i) =>
        i.addEventListener('input', () => setFieldError(i, ''))
      );

      const startCountdown = () => {
        if (countdownId) clearInterval(countdownId);
        let secs = 60;
        otpSendBtn.disabled = true;
        otpSendBtn.textContent = `Resend (${secs}s)`;
        otpTimerLabel.textContent = `Expires in ${secs}s`;
        countdownId = setInterval(() => {
          secs -= 1;
          if (secs <= 0) {
            clearInterval(countdownId);
            countdownId = null;
            otpSendBtn.disabled = false;
            otpSendBtn.textContent = 'Resend OTP';
            otpTimerLabel.textContent = 'Code expired — resend';
            return;
          }
          otpSendBtn.textContent = `Resend (${secs}s)`;
          otpTimerLabel.textContent = `Expires in ${secs}s`;
        }, 1000);
      };

      otpSendBtn.addEventListener('click', () => {
        hideAlert(alertBox);
        const cleanEmail = otpEmail.value.trim().toLowerCase();
        if (!EMAIL_RE.test(cleanEmail)) {
          setFieldError(otpEmail, 'Enter a valid email address first.');
          otpEmail.focus();
          return;
        }
        generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
        otpEmailTarget = cleanEmail;
        otpExpiresAt = Date.now() + 60000;
        otpBanner.innerHTML = `<span>Demo OTP (Testing Only):</span><strong style="font-size:1.05rem;letter-spacing:0.18em;">${generatedOtp}</strong>`;
        otpBanner.hidden = false;
        otpCodeInput.value = '';
        otpCodeInput.focus();
        startCountdown();
        if (window.LearnSpaceMotion && window.LearnSpaceMotion.showToast) {
          window.LearnSpaceMotion.showToast('Demo OTP Generated', `Enter ${generatedOtp} to verify ${cleanEmail}.`);
        }
      });

      otpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideAlert(alertBox);
        const cleanEmail = otpEmail.value.trim().toLowerCase();
        const code = otpCodeInput.value.trim();

        if (!generatedOtp || cleanEmail !== otpEmailTarget) {
          setFieldError(otpEmail, 'Click "Send OTP" for this email address first.');
          return;
        }
        if (Date.now() > otpExpiresAt) {
          setFieldError(otpCodeInput, 'OTP expired. Click "Resend OTP" for a fresh code.');
          return;
        }
        if (code !== generatedOtp) {
          setFieldError(otpCodeInput, 'Invalid 6-digit OTP code. Please double-check.');
          return;
        }

        otpVerifyBtn.disabled = true;
        otpVerifyBtn.textContent = 'Verifying OTP...';

        // Match existing student record (preserving password hash & enrollments) or create demo OTP student
        const users = loadLocalUsers();
        let idx = users.findIndex((u) => String(u.email || '').toLowerCase() === cleanEmail);
        let record;
        if (idx !== -1) {
          record = { ...users[idx], authProvider: 'Email OTP', lastLoginAt: new Date().toISOString() };
          users[idx] = record;
        } else {
          const guessedName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          record = {
            id: `stu_otp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            fullName: guessedName.length >= 2 ? guessedName : 'LearnSpace Student',
            email: cleanEmail,
            phone: '',
            role: 'student',
            authProvider: 'Email OTP',
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString()
          };
          users.push(record);
        }
        saveLocalUsers(users);
        usingLocalAuth = true;
        currentUser = saveLocalSession(record, true);
        syncNavAuth();
        setFlashToast('Signed in with Email OTP!', `Welcome back, ${currentUser.fullName}.`);
        window.location.href = getPostAuthRedirect();
      });
    }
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
    // Attach form submit handlers and mobile hamburger drawer on EVERY page immediately
    initMobileDrawer();
    initRegisterPage();
    initLoginPage();
    initSocialAuthButtons();
    initAdminLoginPage();
    if (document.body.dataset.authPage) {
      const yr = document.getElementById('footer-year');
      if (yr) yr.textContent = String(new Date().getFullYear());
      if (window.LearnSpaceMotion && window.LearnSpaceMotion.initHeaderScroll) {
        window.LearnSpaceMotion.initHeaderScroll();
      }
    }
    await whenReady();
    consumeFlashToast();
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
    signInWithSocialProvider,
    registerOAuthAdapter,
    openSocialAuthModal,
    loginAdmin,
    logout,
    syncNavAuth,
    getInitials
  };
})();
