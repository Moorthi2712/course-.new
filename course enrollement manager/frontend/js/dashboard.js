/* LearnSpace — Full SQLite-Backed Student Dashboard */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const fmt = (n) => window.LearnSpaceCoursesUI.formatINR(n);

  let state = {
    enrollments: [],
    wishlist: [],
    reviews: [],
    streak: null,
    notifications: [],
    unreadCount: 0,
    certificates: [],
    enrollFilter: 'all'
  };

  function activateTab(tab) {
    document.querySelectorAll('[data-dash-tab]').forEach((b) =>
      b.classList.toggle('is-active', b.getAttribute('data-dash-tab') === tab)
    );
    document.querySelectorAll('.dash-panel').forEach((p) => {
      p.hidden = p.id !== `panel-${tab}`;
    });
  }

  function renderKPIs() {
    const enrolled = state.enrollments.length;
    const completed = state.enrollments.filter((c) => c.enrollment && c.enrollment.status === 'completed').length;
    const avgProg = enrolled
      ? Math.round(state.enrollments.reduce((acc, c) => acc + ((c.enrollment && c.enrollment.progressPct) || 0), 0) / enrolled)
      : 0;
    const curStreak = state.streak ? state.streak.currentStreak : 0;

    document.getElementById('kpi-enrolled').textContent = String(enrolled);
    document.getElementById('kpi-completed').textContent = String(completed);
    document.getElementById('kpi-streak').textContent = String(curStreak);
    document.getElementById('kpi-wishlist').textContent = String(state.wishlist.length);
    document.getElementById('tab-count-enrolled').textContent = String(enrolled);
    document.getElementById('tab-count-wishlist').textContent = String(state.wishlist.length);
    document.getElementById('tab-count-reviews').textContent = String(state.reviews.length);
    document.getElementById('tab-count-notif').textContent = String(state.unreadCount);
    document.getElementById('tab-count-certs').textContent = String(state.certificates.length);
    document.getElementById('prof-enrolled').textContent = `${enrolled} course${enrolled === 1 ? '' : 's'}`;
    document.getElementById('prof-certs').textContent = String(state.certificates.length);

    document.getElementById('overall-progress-pct').textContent = `${avgProg}%`;
    document.getElementById('overall-progress-bar').setAttribute('aria-valuenow', String(avgProg));
    document.getElementById('overall-progress-fill').style.width = `${avgProg}%`;

    const nextBox = document.getElementById('dash-next-course');
    if (nextBox && window.LearnSpaceRoadmap && window.LearnSpaceRoadmap.renderNextCourseCard) {
      const latestId = state.enrollments.length ? state.enrollments[0].id : '';
      window.LearnSpaceRoadmap.renderNextCourseCard(nextBox, latestId);
    }
  }

  function renderEnrollments() {
    const root = document.getElementById('enrolled-content');
    const list = state.enrollments.filter((c) => {
      if (state.enrollFilter === 'all') return true;
      return c.enrollment && c.enrollment.status === state.enrollFilter;
    });
    if (!list.length) {
      root.innerHTML = `<div class="dash-empty"><h3>No ${state.enrollFilter === 'all' ? '' : state.enrollFilter + ' '}enrolled courses yet</h3><p>Explore all 50 courses and enroll in free or premium tracks.</p><div class="dash-empty__actions"><a href="./courses.html" class="btn btn--primary">Browse 50 Courses →</a></div></div>`;
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'courses-grid';
    list.forEach((course, idx) => {
      const card = window.LearnSpaceCoursesUI.createCourseCard(course, idx, true);
      const body = card.querySelector('.course-card__body');
      const e = course.enrollment || {};
      const planProg = window.LearnSpaceStudyPlan
        ? window.LearnSpaceStudyPlan.getProgress(course.id, e.enrolledAt)
        : null;
      const payReceipt = window.LearnSpacePayments
        ? window.LearnSpacePayments.getReceiptForCourse(course.id)
        : null;
      const lqStats = window.LearnSpaceLessonQuizzes
        ? window.LearnSpaceLessonQuizzes.getCourseStats(course.id, e.totalLessons || 4)
        : null;
      const doneLessons = lqStats ? Math.max(e.completedLessons || 0, lqStats.completedCount) : (e.completedLessons || 0);
      const totalLessons = e.totalLessons || 4;
      const progPct = lqStats ? Math.max(e.progressPct || 0, lqStats.progressPct) : (e.progressPct || 0);
      const certUnlocked = Boolean(e.certificateId || (lqStats && lqStats.certificateUnlocked));
      const certHref = e.certificateId
        ? `./certificate.html?id=${encodeURIComponent(e.certificateId)}`
        : `./certificate.html?course=${encodeURIComponent(course.id)}`;
      const bar = document.createElement('div');
      bar.style.cssText = 'margin-top:0.75rem;padding-top:0.75rem;border-top:1px dashed rgba(17,17,17,0.2);display:grid;gap:0.5rem;';
      bar.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.74rem;font-weight:700;">
          <span>${doneLessons}/${totalLessons} lesson quizzes</span>
          <span>${progPct}%</span>
        </div>
        <div class="progress-bar" style="height:8px;"><div class="progress-bar__fill" style="width:${progPct}%"></div></div>
        ${planProg ? `
          <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.7rem;color:var(--ink-muted);">
            <span>90-Day Plan: <strong>${planProg.completedCount}/90 days</strong></span>
            <span>${planProg.progressPct}%</span>
          </div>
          <div class="progress-bar" style="height:6px;"><div class="progress-bar__fill" style="width:${planProg.progressPct}%;background:#111111;"></div></div>
        ` : ''}
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <a href="./learn.html?course=${encodeURIComponent(course.id)}" class="btn btn--sm btn--primary">${progPct >= 100 || e.status === 'completed' ? 'Review' : 'Continue'}</a>
          <a href="./course.html?id=${encodeURIComponent(course.id)}" class="btn btn--sm">Lessons</a>
          <a href="./quiz.html?course=${encodeURIComponent(course.id)}" class="btn btn--sm">Quiz</a>
          ${payReceipt ? `<button type="button" class="btn btn--sm" data-view-receipt="${esc(course.id)}">Receipt</button>` : ''}
          ${certUnlocked ? `<a href="${certHref}" class="btn btn--sm btn--dark">Certificate</a>` : ''}
        </div>
      `;
      const rBtn = bar.querySelector('[data-view-receipt]');
      if (rBtn && payReceipt) {
        rBtn.addEventListener('click', () => window.LearnSpacePayments.openReceiptModal(payReceipt));
      }
      body.appendChild(bar);
      grid.appendChild(card);
    });
    root.innerHTML = '';
    root.appendChild(grid);
  }

  function renderWishlist() {
    const root = document.getElementById('wishlist-content');
    if (!state.wishlist.length) {
      root.innerHTML = `<div class="dash-empty"><h3>Your wishlist is empty</h3><p>Bookmark any course card to save it privately to your account.</p><a href="./courses.html" class="btn btn--primary">Browse Courses →</a></div>`;
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'courses-grid';
    state.wishlist.forEach((course, idx) => {
      const card = window.LearnSpaceCoursesUI.createCourseCard(course, idx, true);
      const body = card.querySelector('.course-card__body');
      const bar = document.createElement('div');
      bar.className = 'wishlist-card-actions';
      bar.innerHTML = `
        <a href="./course.html?id=${encodeURIComponent(course.id)}" class="btn btn--sm btn--primary">Enroll (${course.tier === 'free' ? 'Free' : fmt(course.price)}) →</a>
        <button type="button" class="btn btn--sm" data-remove-wish="${esc(course.id)}">Remove</button>
      `;
      body.appendChild(bar);
      grid.appendChild(card);
    });
    root.innerHTML = '';
    root.appendChild(grid);
    root.querySelectorAll('[data-remove-wish]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cid = btn.getAttribute('data-remove-wish');
        const user = window.LearnSpaceAuth.getSession();
        if (user && window.LearnSpaceCoursesUI && window.LearnSpaceCoursesUI.toggleLocalWishlist) {
          if (window.LearnSpaceCoursesUI.isWishlistedLocal(cid, String(user.id))) {
            window.LearnSpaceCoursesUI.toggleLocalWishlist(cid, String(user.id));
          }
        }
        if (!user || user.authMode !== 'local') {
          try {
            await window.LearnSpaceAPI.del(`/api/wishlist/${encodeURIComponent(cid)}`);
          } catch {
            // Keep local removal clean when backend is unavailable
          }
        }
        window.LearnSpaceMotion.showToast('Removed from Wishlist', 'Course removed from your saved list.');
        await loadAll();
      });
    });
  }

  function renderReviews() {
    const root = document.getElementById('reviews-content');
    if (!state.reviews.length) {
      root.innerHTML = `<div class="dash-empty"><h3>No reviews submitted yet</h3><p>Open any enrolled course details page to rate it 1–5 stars and write a review.</p></div>`;
      return;
    }
    root.innerHTML = `<div class="reviews-list">${state.reviews
      .map(
        (r) => `
      <article class="review-card">
        <div class="review-card__top">
          <div><a href="./course.html?id=${encodeURIComponent(r.courseId)}" style="font-family:var(--font-display);font-weight:700;text-decoration:underline;">${esc(r.courseTitle)}</a> <span class="review-stars" style="margin-left:0.45rem;">★ ${r.rating}.0</span></div>
          <span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--ink-muted);">${new Date(r.updatedAt).toLocaleDateString('en-IN')}</span>
        </div>
        <p>${esc(r.comment)}</p>
        <div class="review-card__actions">
          <a href="./course.html?id=${encodeURIComponent(r.courseId)}" class="btn btn--sm">Edit on Course Page</a>
          <button type="button" class="btn btn--sm" data-del-review="${r.id}">Delete</button>
        </div>
      </article>
    `
      )
      .join('')}</div>`;
    root.querySelectorAll('[data-del-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await window.LearnSpaceAPI.del(`/api/reviews/${btn.getAttribute('data-del-review')}`);
        await loadAll();
      });
    });
  }

  function renderStreak() {
    const root = document.getElementById('streak-content');
    const s = state.streak;
    if (!s) return;
    root.innerHTML = `
      <div class="streak-card">
        <div class="streak-stats">
          <div class="streak-stat streak-stat--accent"><strong>${s.currentStreak}</strong><span>Current Streak (days)</span></div>
          <div class="streak-stat"><strong>${s.longestStreak}</strong><span>Longest Streak (days)</span></div>
          <div class="streak-stat"><strong>${s.totalActiveDays}</strong><span>Total Active Days</span></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;flex-wrap:wrap;gap:0.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Last 7 Days Activity</h3>
          <span class="kicker">${esc(s.timezone)}</span>
        </div>
        <div class="streak-calendar">
          ${s.weeklyCalendar
            .map(
              (d) => `
            <div class="streak-day ${d.active ? 'is-active' : ''} ${d.isToday ? 'is-today' : ''}">
              <span class="streak-day__label">${esc(d.label)}</span>
              <span class="streak-day__num">${d.dayNum}</span>
              <span style="font-size:0.68rem;">${d.active ? 'Active' : '—'}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderNotifications() {
    const root = document.getElementById('notifications-content');
    if (!state.notifications.length) {
      root.innerHTML = `<div class="dash-empty"><h3>All caught up!</h3><p>You have no notifications yet.</p></div>`;
      return;
    }
    root.innerHTML = `<div class="reviews-list">${state.notifications
      .map(
        (n) => `
      <div class="notif-item ${n.isRead ? '' : 'is-unread'}" style="border:2px solid var(--ink);border-radius:10px;">
        <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:center;">
          <span class="notif-item__title">${esc(n.title)}</span>
          <span class="badge badge--cat">${esc(n.category)}</span>
        </div>
        <span class="notif-item__msg">${esc(n.message)}</span>
        <div class="notif-item__meta">
          <span>${new Date(n.createdAt).toLocaleString('en-IN')}</span>
          <span class="notif-item__actions">
            ${n.link ? `<a href="${esc(n.link)}">Open →</a>` : ''}
            ${n.isRead ? '' : `<button type="button" data-mark-read="${n.id}">Mark read</button>`}
          </span>
        </div>
      </div>
    `
      )
      .join('')}</div>`;
    root.querySelectorAll('[data-mark-read]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await window.LearnSpaceAPI.post(`/api/notifications/${btn.getAttribute('data-mark-read')}/read`, {});
        await window.LearnSpaceAuth.refreshSession();
        await loadAll();
      });
    });
  }

  function renderCertificates() {
    const root = document.getElementById('certificates-content');
    if (!state.certificates.length) {
      root.innerHTML = `<div class="dash-empty"><h3>No certificates issued yet</h3><p>Complete all required lessons and pass a course final quiz with 70% or higher to receive your certificate automatically.</p></div>`;
      return;
    }
    root.innerHTML = `<div class="reviews-list">${state.certificates
      .map(
        (c) => `
      <article class="review-card" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
        <div>
          <span class="badge badge--free">Issued Automatically</span>
          <h3 style="margin:0.4rem 0 0.2rem;font-family:var(--font-display);">${esc(c.courseTitle)}</h3>
          <p style="margin:0;font-family:var(--font-mono);font-size:0.78rem;color:var(--ink-muted);">ID: ${esc(c.id)} · Quiz Score: ${c.quizScore}% · ${new Date(c.issuedAt).toLocaleDateString('en-IN')}</p>
        </div>
        <a href="./certificate.html?id=${encodeURIComponent(c.id)}" class="btn btn--primary">View / Print Certificate →</a>
      </article>
    `
      )
      .join('')}</div>`;
  }

  async function loadAll() {
    const user = window.LearnSpaceAuth.getSession();
    if (user && user.authMode === 'local') {
      const localEnr = window.LearnSpaceStudyPlan
        ? window.LearnSpaceStudyPlan.getLocalEnrollments(user.id)
        : [];
      const catalog = window.LEARNSPACE_COURSES || [];
      state.enrollments = localEnr
        .map((enr) => {
          const base = catalog.find((c) => c.id === enr.courseId);
          if (!base) return null;
          return {
            ...base,
            instructorId: String(base.instructor || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            reviewCount: 0,
            isWishlisted: false,
            enrollment: enr
          };
        })
        .filter(Boolean);
      const localWishIds = window.LearnSpaceCoursesUI
        ? window.LearnSpaceCoursesUI.getLocalWishlist(String(user.id))
        : [];
      state.wishlist = localWishIds
        .map((cid) => {
          const base = catalog.find((c) => c.id === cid);
          if (!base) return null;
          return {
            ...base,
            instructorId: String(base.instructor || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            reviewCount: 0,
            isWishlisted: true,
            enrollment: localEnr.find((e) => e.courseId === cid) || null
          };
        })
        .filter(Boolean);
      state.reviews = [];
      state.streak = {
        currentStreak: 0,
        longestStreak: 0,
        totalActiveDays: 0,
        timezone: 'Asia/Kolkata (IST)',
        weeklyCalendar: Array.from({ length: 7 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          return {
            label: d.toLocaleDateString('en-US', { weekday: 'short' }),
            dayNum: d.getDate(),
            active: false,
            isToday: i === 6
          };
        })
      };
      state.notifications = [];
      state.unreadCount = 0;
      state.certificates = [];
      renderKPIs();
      renderEnrollments();
      renderWishlist();
      renderReviews();
      renderStreak();
      renderNotifications();
      renderCertificates();
      return;
    }

    const safeGet = (url, fallback) => window.LearnSpaceAPI.get(url).catch(() => fallback);
    const [enr, wish, rev, strk, notif, certs] = await Promise.all([
      safeGet('/api/enrollments', { items: [] }),
      safeGet('/api/wishlist', { items: [] }),
      safeGet('/api/reviews/mine', { reviews: [] }),
      safeGet('/api/streak', { streak: null }),
      safeGet('/api/notifications', { notifications: [], unreadCount: 0 }),
      safeGet('/api/certificates', { certificates: [] })
    ]);
    state.enrollments = enr.items || [];
    state.wishlist = wish.items || [];
    state.reviews = rev.reviews || [];
    state.streak = strk.streak;
    state.notifications = notif.notifications || [];
    state.unreadCount = notif.unreadCount || 0;
    state.certificates = certs.certificates || [];
    renderKPIs();
    renderEnrollments();
    renderWishlist();
    renderReviews();
    renderStreak();
    renderNotifications();
    renderCertificates();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    window.LearnSpaceMotion.initHeaderScroll();
    window.LearnSpaceCoursesUI.bindCourseModalTriggers();

    const user = await window.LearnSpaceAuth.whenReady();
    if (!user || user.role !== 'student') {
      document.getElementById('dash-guard').hidden = false;
      document.getElementById('dash-app').hidden = true;
      return;
    }

    document.getElementById('dash-guard').hidden = true;
    document.getElementById('dash-app').hidden = false;

    const firstName = user.fullName.split(/\s+/)[0] || 'Student';
    document.getElementById('dash-avatar').textContent = window.LearnSpaceAuth.getInitials(user.fullName);
    document.getElementById('dash-greeting').textContent = `Welcome back, ${firstName}`;
    document.getElementById('dash-email').textContent = user.authProvider
      ? `${user.email} · Signed in with ${user.authProvider}`
      : `${user.email} · Student Account`;
    document.getElementById('prof-name').value = user.fullName;
    document.getElementById('prof-email').value = user.email;
    document.getElementById('prof-phone').value = user.phone || '';
    document.getElementById('prof-joined').textContent = new Date(user.createdAt).toLocaleDateString('en-IN');

    document.querySelectorAll('[data-dash-tab]').forEach((btn) =>
      btn.addEventListener('click', () => activateTab(btn.getAttribute('data-dash-tab')))
    );
    document.querySelectorAll('[data-enroll-filter]').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.enrollFilter = btn.getAttribute('data-enroll-filter');
        document.querySelectorAll('[data-enroll-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderEnrollments();
      })
    );
    document.getElementById('dash-mark-all-read').addEventListener('click', async () => {
      await window.LearnSpaceAPI.post('/api/notifications/read-all', {});
      await window.LearnSpaceAuth.refreshSession();
      await loadAll();
    });
    document.getElementById('dash-logout-btn').addEventListener('click', async () => {
      await window.LearnSpaceAuth.logout();
      window.location.href = './login.html';
    });
    document.getElementById('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const box = document.getElementById('profile-alert');
      try {
        const updated = await window.LearnSpaceAuth.updateProfile({
          fullName: document.getElementById('prof-name').value,
          phone: document.getElementById('prof-phone').value
        });
        document.getElementById('dash-greeting').textContent = `Welcome back, ${updated.fullName.split(/\s+/)[0]}`;
        document.getElementById('dash-avatar').textContent = window.LearnSpaceAuth.getInitials(updated.fullName);
        box.className = 'auth-alert auth-alert--success';
        box.textContent = 'Profile updated successfully.';
        box.hidden = false;
      } catch (err) {
        box.className = 'auth-alert auth-alert--error';
        box.textContent = err.message;
        box.hidden = false;
      }
    });

    document.addEventListener('learnspace:wishlist-changed', loadAll);
    document.addEventListener('learnspace:notifications-updated', loadAll);

    const reqTab = new URLSearchParams(window.location.search).get('tab');
    if (reqTab) activateTab(reqTab);
    await loadAll();
  });
})();
