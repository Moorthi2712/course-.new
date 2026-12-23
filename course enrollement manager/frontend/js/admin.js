/* LearnSpace — Full Admin Dashboard Controller */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const fmt = (n) => window.LearnSpaceCoursesUI.formatINR(n);

  let activeTab = 'overview';
  let data = { stats: {}, courses: [], students: [], enrollments: [], reviews: [], coupons: [], instructors: [], announcements: [], aiSettings: null, aiModels: [], aiStats: null, aiProviderConfigured: false };
  let selectedLessonCourseId = 'python-programming';
  let courseLessons = [];

  async function refresh() {
    const [ov, c, s, e, r, cp, inst, ann, ais, aist] = await Promise.all([
      window.LearnSpaceAPI.get('/api/admin/overview'),
      window.LearnSpaceAPI.get('/api/courses'),
      window.LearnSpaceAPI.get('/api/admin/students'),
      window.LearnSpaceAPI.get('/api/admin/enrollments'),
      window.LearnSpaceAPI.get('/api/admin/reviews'),
      window.LearnSpaceAPI.get('/api/admin/coupons'),
      window.LearnSpaceAPI.get('/api/instructors'),
      window.LearnSpaceAPI.get('/api/admin/announcements'),
      window.LearnSpaceAPI.get('/api/admin/ai/settings'),
      window.LearnSpaceAPI.get('/api/admin/ai/stats')
    ]);
    data.stats = ov.stats;
    data.courses = c.courses || [];
    data.students = s.students || [];
    data.enrollments = e.enrollments || [];
    data.reviews = r.reviews || [];
    data.coupons = cp.coupons || [];
    data.instructors = inst.instructors || [];
    data.announcements = ann.announcements || [];
    data.aiSettings = ais.settings;
    data.aiModels = ais.models || [];
    data.aiProviderConfigured = Boolean(ais.providerConfigured);
    data.aiStats = aist.stats;
    if (!data.courses.some((x) => x.id === selectedLessonCourseId) && data.courses[0]) {
      selectedLessonCourseId = data.courses[0].id;
    }
    if (selectedLessonCourseId) {
      const l = await window.LearnSpaceAPI.get(`/api/admin/courses/${encodeURIComponent(selectedLessonCourseId)}/lessons`);
      courseLessons = l.lessons || [];
    }
    render();
  }

  function render() {
    const root = document.getElementById('admin-app');
    const st = data.stats;
    const tabs = [
      ['overview', 'Overview'],
      ['courses', `Courses (${data.courses.length})`],
      ['lessons', 'Lessons'],
      ['students', `Students (${data.students.length})`],
      ['enrollments', `Progress (${data.enrollments.length})`],
      ['reviews', `Reviews (${data.reviews.length})`],
      ['coupons', `Coupons (${data.coupons.length})`],
      ['instructors', `Instructors (${data.instructors.length})`],
      ['announcements', 'Announcements'],
      ['ai', 'LearnSpace AI']
    ];

    let panelHtml = '';
    if (activeTab === 'overview') {
      panelHtml = `
        <div class="dash-kpis">
          <div class="kpi-card"><span class="kpi-card__label">Courses</span><strong class="kpi-card__value">${st.courses}</strong><span class="kpi-card__sub">${st.lessons} lessons</span></div>
          <div class="kpi-card"><span class="kpi-card__label">Registered Students</span><strong class="kpi-card__value">${st.students}</strong><span class="kpi-card__sub">${st.enrollments} enrollment${st.enrollments === 1 ? '' : 's'}</span></div>
          <div class="kpi-card"><span class="kpi-card__label">Auto Certificates</span><strong class="kpi-card__value">${st.certificates}</strong><span class="kpi-card__sub">Avg progress ${st.avgProgress}%</span></div>
          <div class="kpi-card kpi-card--accent"><span class="kpi-card__label">Reported Reviews</span><strong class="kpi-card__value">${st.reportedReviews}</strong><span class="kpi-card__sub">${st.coupons} active coupons</span></div>
        </div>
      `;
    } else if (activeTab === 'courses') {
      panelHtml = `
        <form id="admin-course-form" class="editorial-card auth-form" style="margin-bottom:1.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Add New Course</h3>
          <div class="form-grid-3">
            <input class="field__input" name="title" placeholder="Course Title" required />
            <input class="field__input" name="code" placeholder="Code e.g. AI-501" required />
            <input class="field__input" name="category" placeholder="Category" required />
            <select class="field__input" name="tier"><option value="free">Free</option><option value="paid">Paid</option></select>
            <input class="field__input" name="price" type="number" placeholder="Price ₹ (if paid)" value="0" />
            <input class="field__input" name="originalPrice" type="number" placeholder="Original ₹" value="0" />
            <input class="field__input" name="duration" placeholder="Duration e.g. 90 Days / 12 Weeks" value="90 Days / 12 Weeks" required />
            <select class="field__input" name="level"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Certification Prep</option></select>
            <select class="field__input" name="instructorId">${data.instructors.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('')}</select>
          </div>
          <input class="field__input" name="description" placeholder="Short course description" required />
          <div><button type="submit" class="btn btn--primary">Add Course →</button></div>
        </form>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Title</th><th>Category</th><th>Tier / ₹</th><th>Lessons</th><th>Actions</th></tr></thead><tbody>
          ${data.courses
            .map(
              (c) => `<tr><td>${esc(c.code)}</td><td><strong>${esc(c.title)}</strong></td><td>${esc(c.category)}</td><td>${c.tier === 'free' ? 'Free' : fmt(c.price)}</td><td>${c.lessons}</td><td><a class="btn btn--sm" href="./course.html?id=${encodeURIComponent(c.id)}">View</a> <button class="btn btn--sm" data-del-course="${esc(c.id)}">Delete</button></td></tr>`
            )
            .join('')}
        </tbody></table></div>
      `;
    } else if (activeTab === 'lessons') {
      panelHtml = `
        <div class="editorial-card" style="margin-bottom:1.25rem;display:flex;gap:1rem;align-items:center;flex-wrap:wrap;">
          <label for="lesson-course-select" style="font-family:var(--font-mono);font-size:0.78rem;font-weight:700;">Select Course:</label>
          <select id="lesson-course-select" class="field__input" style="max-width:360px;">${data.courses.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedLessonCourseId ? 'selected' : ''}>${esc(c.code)} — ${esc(c.title)}</option>`).join('')}</select>
        </div>
        <form id="admin-lesson-form" class="editorial-card auth-form" style="margin-bottom:1.25rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Add Lesson</h3>
          <div class="form-grid-3">
            <input class="field__input" name="title" placeholder="Lesson Title" required />
            <input class="field__input" name="durationMinutes" type="number" value="20" placeholder="Minutes" />
            <select class="field__input" name="contentType"><option value="reading">Reading</option><option value="video">Video</option></select>
          </div>
          <input class="field__input" name="summary" placeholder="Short summary" required />
          <textarea class="field__input" name="materialBody" style="height:80px;padding:0.65rem;" placeholder="Lesson study material..." required></textarea>
          <div><button type="submit" class="btn btn--primary">Add Lesson</button></div>
        </form>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>Title</th><th>Type</th><th>Duration</th><th>Action</th></tr></thead><tbody>
          ${courseLessons
            .map(
              (l) => `<tr><td>${l.position}</td><td><strong>${esc(l.title)}</strong></td><td>${esc(l.contentType)}</td><td>${l.durationMinutes}m</td><td><button class="btn btn--sm" data-del-lesson="${l.id}">Delete</button></td></tr>`
            )
            .join('')}
        </tbody></table></div>
      `;
    } else if (activeTab === 'students') {
      panelHtml = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Enrolled</th><th>Certs</th><th>Streak</th><th>Joined</th></tr></thead><tbody>
        ${data.students.map((s) => `<tr><td><strong>${esc(s.fullName)}</strong></td><td>${esc(s.email)}</td><td>${esc(s.phone)}</td><td>${s.enrolledCount}</td><td>${s.certificateCount}</td><td>${s.currentStreak}d</td><td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td></tr>`).join('') || '<tr><td colspan="7">No students registered yet.</td></tr>'}
      </tbody></table></div>`;
    } else if (activeTab === 'enrollments') {
      panelHtml = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Course</th><th>Paid</th><th>Coupon</th><th>Progress</th><th>Quiz</th><th>Status</th></tr></thead><tbody>
        ${data.enrollments.map((e) => `<tr><td><strong>${esc(e.studentName)}</strong><br/><small>${esc(e.studentEmail)}</small></td><td>${esc(e.courseTitle)}</td><td>${e.pricePaid ? fmt(e.pricePaid) : 'Free'}</td><td>${esc(e.couponCode)}</td><td><span class="inline-progress"><span style="width:${e.progressPct}%"></span></span>${e.progressPct}%</td><td>${e.bestQuizScore !== null ? e.bestQuizScore + '%' : '—'}</td><td><span class="badge ${e.status === 'completed' ? 'badge--free' : 'badge--cat'}">${esc(e.status)}</span></td></tr>`).join('') || '<tr><td colspan="7">No enrollments yet.</td></tr>'}
      </tbody></table></div>`;
    } else if (activeTab === 'reviews') {
      panelHtml = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Course</th><th>Rating</th><th>Comment</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${data.reviews.map((r) => `<tr><td>${esc(r.studentName)}</td><td>${esc(r.courseTitle)}</td><td>★ ${r.rating}</td><td>${esc(r.comment)}</td><td>${r.reported ? '<span class="badge badge--paid">Reported</span>' : '<span class="badge badge--free">OK</span>'}</td><td>${r.reported ? `<button class="btn btn--sm" data-dismiss-review="${r.id}">Dismiss</button>` : ''} <button class="btn btn--sm" data-del-review="${r.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No reviews submitted yet.</td></tr>'}
      </tbody></table></div>`;
    } else if (activeTab === 'coupons') {
      panelHtml = `
        <form id="admin-coupon-form" class="editorial-card auth-form" style="margin-bottom:1.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Create Coupon</h3>
          <div class="form-grid-3">
            <input class="field__input" name="code" placeholder="CODE (e.g. FEST20)" required />
            <select class="field__input" name="discountType"><option value="percent">Percent (%)</option><option value="fixed">Fixed (₹)</option></select>
            <input class="field__input" name="discountValue" type="number" placeholder="Value" required />
            <input class="field__input" name="minPurchase" type="number" value="4999" placeholder="Min purchase ₹" />
            <input class="field__input" name="usageLimit" type="number" value="100" placeholder="Usage limit" />
            <input class="field__input" name="expiresAt" type="date" value="2027-12-31" required />
          </div>
          <input class="field__input" name="description" placeholder="Coupon description" />
          <label class="checkbox-label"><input type="checkbox" name="notifyStudents" checked /><span>Notify all registered students about this coupon</span></label>
          <div><button type="submit" class="btn btn--primary">Create Coupon →</button></div>
        </form>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Discount</th><th>Min ₹</th><th>Used</th><th>Expires</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${data.coupons.map((cp) => `<tr><td><strong>${esc(cp.code)}</strong></td><td>${cp.discountType === 'percent' ? cp.discountValue + '%' : fmt(cp.discountValue)}</td><td>${fmt(cp.minPurchase)}</td><td>${cp.usedCount}/${cp.usageLimit}</td><td>${esc(cp.expiresAt)}</td><td><span class="badge ${cp.active ? 'badge--free' : 'badge--cat'}">${cp.active ? 'Active' : 'Inactive'}</span></td><td><button class="btn btn--sm" data-toggle-coupon="${cp.id}" data-active="${cp.active ? '0' : '1'}">${cp.active ? 'Deactivate' : 'Activate'}</button></td></tr>`).join('')}
        </tbody></table></div>
      `;
    } else if (activeTab === 'instructors') {
      panelHtml = `
        <form id="admin-inst-form" class="editorial-card auth-form" style="margin-bottom:1.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Add Instructor Profile</h3>
          <div class="form-grid-3">
            <input class="field__input" name="name" placeholder="Full Name" required />
            <input class="field__input" name="title" placeholder="Title" required />
            <input class="field__input" name="experience" placeholder="Experience e.g. 10+ Years" required />
          </div>
          <input class="field__input" name="expertise" placeholder="Expertise tags (dot separated)" required />
          <textarea class="field__input" name="bio" style="height:76px;padding:0.65rem;" placeholder="Biography" required></textarea>
          <div><button type="submit" class="btn btn--primary">Add Instructor</button></div>
        </form>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Title</th><th>Experience</th><th>Courses</th><th>Profile</th></tr></thead><tbody>
          ${data.instructors.map((i) => `<tr><td><strong>${esc(i.name)}</strong></td><td>${esc(i.title)}</td><td>${esc(i.experience)}</td><td>${i.courseCount}</td><td><a class="btn btn--sm" href="./instructor.html?id=${encodeURIComponent(i.id)}">View</a></td></tr>`).join('')}
        </tbody></table></div>
      `;
    } else if (activeTab === 'announcements') {
      panelHtml = `
        <form id="admin-ann-form" class="editorial-card auth-form" style="margin-bottom:1.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">Publish Course Announcement (Notifies All Students)</h3>
          <input class="field__input" name="title" placeholder="Announcement title" required />
          <textarea class="field__input" name="message" style="height:90px;padding:0.65rem;" placeholder="Announcement message..." required></textarea>
          <div><button type="submit" class="btn btn--primary">Publish &amp; Notify Students →</button></div>
        </form>
        <div class="reviews-list">
          ${data.announcements.map((a) => `<article class="review-card"><strong>${esc(a.title)}</strong><p>${esc(a.message)}</p><small style="font-family:var(--font-mono);color:var(--ink-muted);">${new Date(a.createdAt).toLocaleString('en-IN')}</small></article>`).join('') || '<div class="editorial-card">No announcements published yet.</div>'}
        </div>
      `;
    } else if (activeTab === 'ai' && data.aiSettings && data.aiStats) {
      const s = data.aiSettings;
      const stAi = data.aiStats;
      panelHtml = `
        <div class="dash-kpis">
          <div class="kpi-card ${data.aiProviderConfigured ? 'kpi-card--accent' : ''}"><span class="kpi-card__label">Provider Key</span><strong class="kpi-card__value" style="font-size:1.35rem;">${data.aiProviderConfigured ? 'Configured' : 'Missing'}</strong><span class="kpi-card__sub">GEMINI_API_KEY env var</span></div>
          <div class="kpi-card"><span class="kpi-card__label">Total Requests</span><strong class="kpi-card__value">${stAi.totalRequests}</strong><span class="kpi-card__sub">${stAi.successfulRequests} ok · ${stAi.errorRequests} errors</span></div>
          <div class="kpi-card"><span class="kpi-card__label">Active AI Students</span><strong class="kpi-card__value">${stAi.activeStudents}</strong><span class="kpi-card__sub">${stAi.totalConversations} chats</span></div>
          <div class="kpi-card"><span class="kpi-card__label">Tokens Used</span><strong class="kpi-card__value">${stAi.totalTokens}</strong><span class="kpi-card__sub">Across Gemini calls</span></div>
        </div>
        <form id="admin-ai-form" class="editorial-card auth-form" style="margin-bottom:1.5rem;">
          <h3 style="margin:0;font-family:var(--font-display);">LearnSpace AI Configuration</h3>
          <div class="form-grid-3">
            <div class="field"><label for="ai-model-sel">Gemini Model</label><select id="ai-model-sel" class="field__input" name="model">${data.aiModels.map((m) => `<option value="${esc(m)}" ${m === s.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
            <div class="field"><label for="ai-daily-lim">Daily Limit / Student</label><input id="ai-daily-lim" class="field__input" name="dailyLimitPerStudent" type="number" min="1" max="500" value="${s.dailyLimitPerStudent}" required /></div>
            <div class="field"><label for="ai-rpm-lim">Requests / Minute</label><input id="ai-rpm-lim" class="field__input" name="requestsPerMinute" type="number" min="1" max="60" value="${s.requestsPerMinute}" required /></div>
          </div>
          <label class="checkbox-label"><input type="checkbox" name="enabled" ${s.enabled ? 'checked' : ''} /><span>Enable LearnSpace AI for students</span></label>
          <div><button type="submit" class="btn btn--primary">Save AI Settings</button></div>
        </form>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Model</th><th>Status</th><th>Tokens</th><th>Detail</th><th>Time</th></tr></thead><tbody>
          ${stAi.recentLogs.map((l) => `<tr><td>${esc(l.studentName)}</td><td>${esc(l.model)}</td><td><span class="badge ${l.status === 'ok' ? 'badge--free' : 'badge--paid'}">${esc(l.status)}</span></td><td>${l.tokensUsed}</td><td>${esc(l.errorMessage || '—')}</td><td>${new Date(l.createdAt).toLocaleString('en-IN')}</td></tr>`).join('') || '<tr><td colspan="6">No AI usage logs yet.</td></tr>'}
        </tbody></table></div>
      `;
    }

    root.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.5rem;">
        <div>
          <span class="kicker kicker--accent">Admin Control Center</span>
          <h1 style="margin:0.4rem 0 0;font-family:var(--font-display);font-size:2.2rem;">LearnSpace Administration</h1>
        </div>
        <button type="button" id="admin-refresh-btn" class="btn btn--sm">Refresh Data</button>
      </div>
      <div class="dash-tabs">${tabs.map(([k, lbl]) => `<button type="button" class="dash-tab ${activeTab === k ? 'is-active' : ''}" data-admin-tab="${k}">${lbl}</button>`).join('')}</div>
      ${panelHtml}
    `;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll('[data-admin-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-admin-tab');
        render();
      })
    );
    const refBtn = document.getElementById('admin-refresh-btn');
    if (refBtn) refBtn.addEventListener('click', refresh);

    const courseSel = document.getElementById('lesson-course-select');
    if (courseSel) {
      courseSel.addEventListener('change', async () => {
        selectedLessonCourseId = courseSel.value;
        const l = await window.LearnSpaceAPI.get(`/api/admin/courses/${encodeURIComponent(selectedLessonCourseId)}/lessons`);
        courseLessons = l.lessons || [];
        render();
      });
    }

    const bindForm = (id, fn) => {
      const f = document.getElementById(id);
      if (!f) return;
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await fn(new FormData(f));
          await refresh();
        } catch (err) {
          window.LearnSpaceMotion.showToast('Admin Error', err.message);
        }
      });
    };

    bindForm('admin-course-form', (fd) =>
      window.LearnSpaceAPI.post('/api/admin/courses', Object.fromEntries(fd.entries())).then(() =>
        window.LearnSpaceMotion.showToast('Course Created', 'New course added to catalogue.')
      )
    );
    bindForm('admin-lesson-form', (fd) =>
      window.LearnSpaceAPI.post(`/api/admin/courses/${encodeURIComponent(selectedLessonCourseId)}/lessons`, Object.fromEntries(fd.entries())).then(() =>
        window.LearnSpaceMotion.showToast('Lesson Added', 'Lesson appended in sequence.')
      )
    );
    bindForm('admin-coupon-form', (fd) => {
      const payload = Object.fromEntries(fd.entries());
      payload.notifyStudents = fd.has('notifyStudents');
      return window.LearnSpaceAPI.post('/api/admin/coupons', payload).then(() =>
        window.LearnSpaceMotion.showToast('Coupon Created', 'Coupon is now live.')
      );
    });
    bindForm('admin-inst-form', (fd) =>
      window.LearnSpaceAPI.post('/api/admin/instructors', Object.fromEntries(fd.entries())).then(() =>
        window.LearnSpaceMotion.showToast('Instructor Added', 'Instructor profile created.')
      )
    );
    bindForm('admin-ann-form', (fd) =>
      window.LearnSpaceAPI.post('/api/admin/announcements', Object.fromEntries(fd.entries())).then((res) =>
        window.LearnSpaceMotion.showToast('Published', `Notified ${res.notifiedStudents} student(s).`)
      )
    );
    bindForm('admin-ai-form', (fd) => {
      const payload = {
        enabled: fd.has('enabled'),
        model: fd.get('model'),
        dailyLimitPerStudent: Number(fd.get('dailyLimitPerStudent')),
        requestsPerMinute: Number(fd.get('requestsPerMinute'))
      };
      return window.LearnSpaceAPI.put('/api/admin/ai/settings', payload).then(() =>
        window.LearnSpaceMotion.showToast('AI Settings Saved', 'LearnSpace AI limits & status updated.')
      );
    });

    document.querySelectorAll('[data-del-course]').forEach((b) =>
      b.addEventListener('click', async () => {
        if (!confirm('Delete this course permanently?')) return;
        await window.LearnSpaceAPI.del(`/api/admin/courses/${encodeURIComponent(b.getAttribute('data-del-course'))}`);
        await refresh();
      })
    );
    document.querySelectorAll('[data-del-lesson]').forEach((b) =>
      b.addEventListener('click', async () => {
        await window.LearnSpaceAPI.del(`/api/admin/lessons/${b.getAttribute('data-del-lesson')}`);
        await refresh();
      })
    );
    document.querySelectorAll('[data-del-review]').forEach((b) =>
      b.addEventListener('click', async () => {
        await window.LearnSpaceAPI.del(`/api/reviews/${b.getAttribute('data-del-review')}`);
        await refresh();
      })
    );
    document.querySelectorAll('[data-dismiss-review]').forEach((b) =>
      b.addEventListener('click', async () => {
        await window.LearnSpaceAPI.post(`/api/admin/reviews/${b.getAttribute('data-dismiss-review')}/dismiss`, {});
        await refresh();
      })
    );
    document.querySelectorAll('[data-toggle-coupon]').forEach((b) =>
      b.addEventListener('click', async () => {
        await window.LearnSpaceAPI.put(`/api/admin/coupons/${b.getAttribute('data-toggle-coupon')}`, {
          active: b.getAttribute('data-active') === '1'
        });
        await refresh();
      })
    );
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const user = await window.LearnSpaceAuth.whenReady();
    if (!user || user.role !== 'admin') {
      window.location.href = './admin-login.html';
      return;
    }
    await refresh();
  });
})();
