/* LearnSpace — Shared Course Artwork, Card Renderer & Live Wishlist Toggle */

window.LearnSpaceCoursesUI = (function () {
  const ARTWORK_MAP = {
    python: `<svg viewBox="0 0 400 180" role="img" aria-label="Python course illustration"><rect width="400" height="180" fill="#111111"/><circle cx="320" cy="40" r="66" fill="#FFD600"/><path d="M40 130 H210" stroke="#FFD600" stroke-width="4"/><rect x="44" y="48" width="128" height="58" rx="8" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><text x="62" y="85" font-family="ui-monospace, monospace" font-size="24" font-weight="800" fill="#111111">&gt;_ py()</text><rect x="200" y="102" width="150" height="44" rx="22" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><circle cx="226" cy="124" r="10" fill="#111111"/><rect x="248" y="117" width="80" height="14" rx="7" fill="#FFD600"/></svg>`,
    java: `<svg viewBox="0 0 400 180" role="img" aria-label="Java course illustration"><rect width="400" height="180" fill="#FFD600"/><rect x="235" y="-20" width="190" height="220" transform="rotate(14 235 -20)" fill="#111111"/><rect x="46" y="44" width="136" height="92" rx="10" fill="#FFFFFF" stroke="#111111" stroke-width="3.5"/><text x="66" y="100" font-family="ui-monospace, monospace" font-size="26" font-weight="800" fill="#111111">OOP{}</text><circle cx="310" cy="90" r="42" fill="#FFFFFF" stroke="#FFD600" stroke-width="5"/><circle cx="310" cy="90" r="16" fill="#FFD600"/></svg>`,
    web: `<svg viewBox="0 0 400 180" role="img" aria-label="Web development illustration"><rect width="400" height="180" fill="#EFEDE6"/><rect x="38" y="34" width="324" height="114" rx="10" fill="#FFFFFF" stroke="#111111" stroke-width="3.5"/><rect x="38" y="34" width="324" height="28" rx="8" fill="#111111"/><circle cx="58" cy="48" r="5" fill="#FFD600"/><circle cx="75" cy="48" r="5" fill="#FFFFFF"/><circle cx="92" cy="48" r="5" fill="#FFFFFF" opacity="0.5"/><rect x="60" y="78" width="122" height="52" rx="6" fill="#FFD600" stroke="#111111" stroke-width="2.5"/><rect x="198" y="78" width="140" height="18" rx="4" fill="#111111"/><rect x="198" y="106" width="96" height="24" rx="4" fill="#EFEDE6" stroke="#111111" stroke-width="2"/></svg>`,
    frontend: `<svg viewBox="0 0 400 180" role="img" aria-label="Frontend engineering illustration"><rect width="400" height="180" fill="#FFD600"/><rect x="44" y="30" width="198" height="120" rx="10" fill="#111111"/><rect x="64" y="54" width="76" height="72" rx="6" fill="#FFFFFF"/><rect x="152" y="54" width="70" height="30" rx="6" fill="#FFD600"/><rect x="152" y="96" width="70" height="30" rx="6" fill="#EFEDE6"/><circle cx="312" cy="90" r="46" fill="#FFFFFF" stroke="#111111" stroke-width="4"/><text x="285" y="98" font-family="ui-monospace, monospace" font-size="22" font-weight="800" fill="#111111">&lt;/&gt;</text></svg>`,
    fullstack: `<svg viewBox="0 0 400 180" role="img" aria-label="Full stack architecture illustration"><rect width="400" height="180" fill="#111111"/><g transform="translate(88 26)"><rect x="0" y="88" width="224" height="32" rx="6" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><rect x="14" y="48" width="224" height="32" rx="6" fill="#FFD600" stroke="#111111" stroke-width="3"/><rect x="-14" y="8" width="224" height="32" rx="6" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><text x="10" y="29" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="#111111">UI / FRONTEND</text><text x="38" y="69" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="#111111">API / BACKEND</text><text x="24" y="109" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="#111111">SQL / DATABASE</text></g></svg>`,
    backend: `<svg viewBox="0 0 400 180" role="img" aria-label="Backend API illustration"><rect width="400" height="180" fill="#111111"/><rect x="44" y="42" width="312" height="28" rx="6" fill="#FFFFFF"/><rect x="44" y="80" width="312" height="28" rx="6" fill="#FFD600"/><rect x="44" y="118" width="224" height="28" rx="6" fill="#FFFFFF"/><circle cx="64" cy="56" r="6" fill="#111111"/><circle cx="64" cy="94" r="6" fill="#111111"/><circle cx="64" cy="132" r="6" fill="#111111"/><text x="86" y="61" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">GET  /api/courses</text><text x="86" y="99" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">POST /api/enroll</text><text x="86" y="137" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">200 OK · JSON</text></svg>`,
    database: `<svg viewBox="0 0 400 180" role="img" aria-label="Database management illustration"><rect width="400" height="180" fill="#FFD600"/><g transform="translate(115 26)"><ellipse cx="85" cy="24" rx="76" ry="18" fill="#FFFFFF" stroke="#111111" stroke-width="3.5"/><path d="M9 24 V104 C9 114 43 122 85 122 C127 122 161 114 161 104 V24" fill="#111111" stroke="#111111" stroke-width="3.5"/><path d="M9 64 C9 74 43 82 85 82 C127 82 161 74 161 64" fill="none" stroke="#FFD600" stroke-width="4"/><ellipse cx="85" cy="24" rx="50" ry="8" fill="#FFD600"/></g><circle cx="52" cy="52" r="14" fill="#111111"/><circle cx="348" cy="128" r="22" fill="#FFFFFF" stroke="#111111" stroke-width="3"/></svg>`,
    cloud: `<svg viewBox="0 0 400 180" role="img" aria-label="Cloud computing illustration"><rect width="400" height="180" fill="#EFEDE6"/><polygon points="0,180 400,108 400,180" fill="#111111"/><path d="M108 118 H292 C314 118 330 103 330 84 C330 66 316 52 298 50 C291 29 271 16 247 16 C220 16 198 34 192 59 C185 56 177 54 168 54 C146 54 128 70 125 90 C108 92 94 103 94 118 Z" fill="#FFD600" stroke="#111111" stroke-width="3.5" stroke-linejoin="round"/><rect x="172" y="88" width="56" height="12" rx="6" fill="#111111"/><circle cx="290" cy="150" r="10" fill="#FFD600"/><circle cx="322" cy="150" r="10" fill="#FFFFFF"/><circle cx="354" cy="150" r="10" fill="#FFD600"/></svg>`,
    code: `<svg viewBox="0 0 400 180" role="img" aria-label="Programming course illustration"><rect width="400" height="180" fill="#EFEDE6"/><rect x="44" y="28" width="312" height="124" rx="10" fill="#111111"/><rect x="64" y="50" width="90" height="12" rx="4" fill="#FFD600"/><rect x="64" y="76" width="196" height="12" rx="4" fill="#FFFFFF"/><rect x="92" y="102" width="144" height="12" rx="4" fill="#FFD600"/><rect x="64" y="128" width="68" height="10" rx="4" fill="#FFFFFF" opacity="0.6"/><circle cx="316" cy="96" r="24" fill="#FFD600"/><text x="303" y="103" font-family="ui-monospace, monospace" font-size="18" font-weight="800" fill="#111111">{}</text></svg>`,
    dsa: `<svg viewBox="0 0 400 180" role="img" aria-label="Algorithms and graph illustration"><rect width="400" height="180" fill="#111111"/><line x1="90" y1="90" x2="180" y2="48" stroke="#FFD600" stroke-width="4"/><line x1="90" y1="90" x2="180" y2="132" stroke="#FFFFFF" stroke-width="3"/><line x1="180" y1="48" x2="290" y2="90" stroke="#FFD600" stroke-width="4"/><line x1="180" y1="132" x2="290" y2="90" stroke="#FFFFFF" stroke-width="3"/><line x1="180" y1="48" x2="180" y2="132" stroke="#FFD600" stroke-width="3" stroke-dasharray="6 4"/><circle cx="90" cy="90" r="22" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><circle cx="180" cy="48" r="22" fill="#FFD600" stroke="#111111" stroke-width="3"/><circle cx="180" cy="132" r="20" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><circle cx="290" cy="90" r="26" fill="#FFD600" stroke="#111111" stroke-width="3"/><text x="276" y="96" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">O(n)</text></svg>`,
    mobile: `<svg viewBox="0 0 400 180" role="img" aria-label="Mobile app development illustration"><rect width="400" height="180" fill="#FFD600"/><circle cx="76" cy="148" r="56" fill="#111111"/><rect x="148" y="20" width="104" height="140" rx="16" fill="#111111"/><rect x="158" y="34" width="84" height="106" rx="8" fill="#FFFFFF"/><rect x="168" y="46" width="64" height="24" rx="5" fill="#FFD600"/><rect x="168" y="78" width="64" height="12" rx="4" fill="#111111"/><rect x="168" y="98" width="44" height="12" rx="4" fill="#EFEDE6"/><circle cx="200" cy="149" r="4" fill="#FFD600"/><rect x="282" y="54" width="76" height="44" rx="8" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><text x="294" y="82" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="#111111">APP</text></svg>`,
    ai: `<svg viewBox="0 0 400 180" role="img" aria-label="AI and machine learning illustration"><rect width="400" height="180" fill="#111111"/><circle cx="200" cy="90" r="64" fill="none" stroke="#FFD600" stroke-width="3" stroke-dasharray="10 6"/><circle cx="200" cy="90" r="38" fill="#FFD600"/><text x="180" y="98" font-family="ui-monospace, monospace" font-size="24" font-weight="800" fill="#111111">AI</text><circle cx="110" cy="52" r="14" fill="#FFFFFF"/><circle cx="290" cy="52" r="14" fill="#FFFFFF"/><circle cx="110" cy="128" r="14" fill="#FFFFFF"/><circle cx="290" cy="128" r="14" fill="#FFFFFF"/><line x1="124" y1="59" x2="168" y2="78" stroke="#FFD600" stroke-width="2.5"/><line x1="276" y1="59" x2="232" y2="78" stroke="#FFD600" stroke-width="2.5"/><line x1="124" y1="121" x2="168" y2="102" stroke="#FFD600" stroke-width="2.5"/><line x1="276" y1="121" x2="232" y2="102" stroke="#FFD600" stroke-width="2.5"/></svg>`,
    bi: `<svg viewBox="0 0 400 180" role="img" aria-label="Data visualization and BI illustration"><rect width="400" height="180" fill="#EFEDE6"/><rect x="44" y="28" width="312" height="124" rx="10" fill="#FFFFFF" stroke="#111111" stroke-width="3.5"/><rect x="82" y="96" width="36" height="40" fill="#111111"/><rect x="136" y="70" width="36" height="66" fill="#FFD600" stroke="#111111" stroke-width="2.5"/><rect x="190" y="84" width="36" height="52" fill="#111111"/><rect x="244" y="48" width="36" height="88" fill="#FFD600" stroke="#111111" stroke-width="2.5"/><polyline points="82,82 154,58 208,74 262,40 318,46" fill="none" stroke="#111111" stroke-width="3.5"/><circle cx="318" cy="46" r="7" fill="#FFD600" stroke="#111111" stroke-width="2.5"/></svg>`,
    devops: `<svg viewBox="0 0 400 180" role="img" aria-label="DevOps container pipeline illustration"><rect width="400" height="180" fill="#111111"/><rect x="44" y="64" width="84" height="52" rx="8" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><rect x="158" y="64" width="84" height="52" rx="8" fill="#FFD600" stroke="#111111" stroke-width="3"/><rect x="272" y="64" width="84" height="52" rx="8" fill="#FFFFFF" stroke="#111111" stroke-width="3"/><text x="64" y="95" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">BUILD</text><text x="176" y="95" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">SHIP</text><text x="295" y="95" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="#111111">RUN</text><path d="M128 90 H158 M242 90 H272" stroke="#FFD600" stroke-width="4"/></svg>`,
    security: `<svg viewBox="0 0 400 180" role="img" aria-label="Cybersecurity shield illustration"><rect width="400" height="180" fill="#FFD600"/><rect x="0" y="132" width="400" height="48" fill="#111111"/><path d="M200 22 L274 52 V100 C274 132 242 152 200 164 C158 152 126 132 126 100 V52 Z" fill="#111111" stroke="#FFFFFF" stroke-width="4"/><path d="M200 48 L244 66 V98 C244 118 226 132 200 140 C174 132 156 118 156 98 V66 Z" fill="#FFD600"/><rect x="188" y="84" width="24" height="26" rx="4" fill="#111111"/><path d="M192 84 V76 A8 8 0 0 1 208 76 V84" fill="none" stroke="#111111" stroke-width="4"/></svg>`
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(amount) {
    return amount ? `₹${Number(amount).toLocaleString('en-IN')}` : 'Free';
  }

  function getDiscountPct(course) {
    if (course.tier === 'free' || !course.originalPrice || course.originalPrice <= course.price) {
      return 0;
    }
    return Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100);
  }

  function bookmarkIconSvg(saved) {
    return `
      <svg width="17" height="17" viewBox="0 0 24 24" fill="${saved ? '#111111' : 'none'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    `;
  }

  const WISHLIST_PREFIX = 'learnspace_wishlist_v1_';

  function getWishlistStudentId() {
    const u = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return u && u.id ? String(u.id) : 'guest';
  }

  function getLocalWishlist(studentId = getWishlistStudentId()) {
    try {
      const raw = localStorage.getItem(`${WISHLIST_PREFIX}${studentId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? Array.from(new Set(parsed.map(String))) : [];
    } catch {
      return [];
    }
  }

  function saveLocalWishlist(ids, studentId = getWishlistStudentId()) {
    const unique = Array.from(new Set((ids || []).map(String)));
    try {
      localStorage.setItem(`${WISHLIST_PREFIX}${studentId}`, JSON.stringify(unique));
    } catch {
      // Ignore quota errors
    }
    return unique;
  }

  function isWishlistedLocal(courseId, studentId = getWishlistStudentId()) {
    return getLocalWishlist(studentId).includes(String(courseId));
  }

  function toggleLocalWishlist(courseId, studentId = getWishlistStudentId()) {
    const id = String(courseId);
    const list = getLocalWishlist(studentId);
    const exists = list.includes(id);
    const next = exists ? list.filter((x) => x !== id) : [id, ...list];
    saveLocalWishlist(next, studentId);
    return { saved: !exists, count: next.length, items: next };
  }

  function syncWishlistButtons(courseId, saved) {
    document.querySelectorAll(`[data-wishlist-toggle="${courseId}"]`).forEach((btn) => {
      btn.classList.toggle('is-saved', saved);
      btn.setAttribute('aria-pressed', String(saved));
      btn.setAttribute('aria-label', saved ? 'Remove from wishlist' : 'Save to wishlist');
      btn.setAttribute('title', saved ? 'Saved in Wishlist' : 'Save to Wishlist');
      if (btn.classList.contains('wishlist-btn')) {
        btn.innerHTML = bookmarkIconSvg(saved);
      } else {
        btn.classList.toggle('btn--primary', saved);
        btn.textContent = saved ? 'Saved in Wishlist ✓' : 'Save to Wishlist';
      }
    });
  }

  function renderPriceBlock(course) {
    if (course.tier === 'free') {
      return `<div class="course-card__price-group"><span class="course-card__price course-card__price--free">Free</span></div>`;
    }
    const pct = getDiscountPct(course);
    return `
      <div class="course-card__price-group">
        <span class="course-card__price">${formatINR(course.price)}</span>
        ${pct > 0 ? `<span class="course-card__price-orig">${formatINR(course.originalPrice)}</span>` : ''}
      </div>
    `;
  }

  function createCourseCard(course, index, immediateReveal = false) {
    const article = document.createElement('article');
    article.className = 'course-card';
    article.setAttribute('data-reveal', '');
    article.setAttribute('data-tilt', '5');
    article.style.setProperty('--reveal-delay', `${Math.min((index % 6) * 55, 275)}ms`);
    if (immediateReveal) article.classList.add('is-visible');

    const badgeClass = course.tier === 'free' ? 'badge--free' : 'badge--paid';
    const badgeLabel = course.tier === 'free' ? 'Free' : 'Paid';
    const newBadge = course.isNew ? '<span class="badge badge--new">New</span>' : '';
    const saved = Boolean(course.isWishlisted || isWishlistedLocal(course.id));
    const enrolled = Boolean(course.enrollment);
    const reviewLabel =
      course.reviewCount > 0 ? `★ ${course.rating} (${course.reviewCount})` : `★ ${course.rating}`;
    const derivedInstId = course.instructorId || String(course.instructor || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const instHref = derivedInstId ? `./instructor.html?id=${encodeURIComponent(derivedInstId)}` : '#';
    const actionHref = enrolled
      ? `./learn.html?course=${encodeURIComponent(course.id)}`
      : `./course.html?id=${encodeURIComponent(course.id)}`;
    const actionText = enrolled ? (course.enrollment.status === 'completed' ? 'Completed' : 'Continue') : 'View Course';

    const enrolledSchedule =
      enrolled && window.LearnSpaceStudyPlan
        ? window.LearnSpaceStudyPlan.getSchedule(course.enrollment.enrolledAt)
        : null;
    const durationLabel = course.duration || '90 Days / 12 Weeks';

    article.innerHTML = `
      <div class="course-card__media">
        ${ARTWORK_MAP[course.artwork] || ARTWORK_MAP.web}
        <div class="course-card__badges">
          <div class="course-card__badge-cluster">
            <span class="badge ${badgeClass}">${badgeLabel}</span>
            <span class="badge badge--cat">90-Day Track</span>
            ${newBadge}
            ${enrolled ? '<span class="badge badge--cat">Enrolled</span>' : ''}
          </div>
          <span class="badge badge--cat">${escapeHtml(course.category)}</span>
        </div>
        <button
          type="button"
          class="wishlist-btn ${saved ? 'is-saved' : ''}"
          data-wishlist-toggle="${escapeHtml(course.id)}"
          aria-pressed="${String(saved)}"
          aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"
          title="${saved ? 'Saved in Wishlist' : 'Save to Wishlist'}"
        >
          ${bookmarkIconSvg(saved)}
        </button>
      </div>
      <div class="course-card__body">
        <div class="course-card__meta-top">
          <span>${escapeHtml(course.code)} · ${escapeHtml(course.level)}</span>
          <span aria-label="Course rating ${escapeHtml(reviewLabel)}">${escapeHtml(reviewLabel)}</span>
        </div>
        <h3 class="course-card__title">
          <a href="./course.html?id=${encodeURIComponent(course.id)}">${escapeHtml(course.title)}</a>
        </h3>
        <p class="course-card__desc">${escapeHtml(course.description)}</p>
        <div class="course-card__instructor">
          <span class="course-card__instructor-label">Instructor</span>
          <a href="${instHref}"><strong>${escapeHtml(course.instructor)}</strong></a>
        </div>
        <div class="course-card__stats">
          <span>${escapeHtml(durationLabel)}</span>
          <span>•</span>
          <span>${Number(course.lessons)} Lessons</span>
          ${getDiscountPct(course) > 0 ? `<span class="course-card__save">${getDiscountPct(course)}% OFF</span>` : ''}
        </div>
        ${enrolledSchedule ? `
          <div class="plan-dates-row" style="margin-bottom:0.85rem;">
            <div><span>Start Date</span><strong>${escapeHtml(enrolledSchedule.startLabel)}</strong></div>
            <div><span>90-Day Target</span><strong>${escapeHtml(enrolledSchedule.targetLabel)}</strong></div>
          </div>
        ` : ''}
        <div class="course-card__footer">
          ${renderPriceBlock(course)}
          <a href="${actionHref}" class="btn btn--sm btn--dark">
            ${actionText} <span class="btn__arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    `;
    return article;
  }

  let bound = false;

  function bindCourseModalTriggers() {
    if (bound) return;
    bound = true;

    document.addEventListener('click', async (event) => {
      const wishBtn = event.target.closest('[data-wishlist-toggle]');
      if (!wishBtn) return;
      event.preventDefault();
      event.stopPropagation();

      const courseId = wishBtn.getAttribute('data-wishlist-toggle');
      const session = window.LearnSpaceAuth && window.LearnSpaceAuth.getSession();
      if (!session) {
        window.LearnSpaceMotion.showToast(
          'Sign In Required',
          'Please log in with your student account to save courses to your wishlist.'
        );
        return;
      }

      const applyResult = (saved, count) => {
        syncWishlistButtons(courseId, saved);
        window.LearnSpaceMotion.showToast(
          saved ? 'Saved to Wishlist' : 'Removed from Wishlist',
          saved ? 'Course saved to your personal wishlist.' : 'Course removed from your wishlist.'
        );
        document.dispatchEvent(
          new CustomEvent('learnspace:wishlist-changed', {
            detail: { courseId, saved, count }
          })
        );
      };

      // Local / Social / OTP sessions save directly in per-student localStorage
      if (session.authMode === 'local') {
        const res = toggleLocalWishlist(courseId, String(session.id));
        applyResult(res.saved, res.count);
        return;
      }

      try {
        const res = await window.LearnSpaceAPI.post('/api/wishlist/toggle', { courseId });
        // Keep localStorage mirror in sync so offline reloads match
        const list = getLocalWishlist(String(session.id));
        const next = res.saved
          ? Array.from(new Set([String(courseId), ...list]))
          : list.filter((x) => x !== String(courseId));
        saveLocalWishlist(next, String(session.id));
        applyResult(res.saved, res.count);
      } catch (err) {
        const fallback =
          !err ||
          err.status === 401 ||
          err.status === 404 ||
          err.status === 405 ||
          err.status === 502 ||
          err.status === 503 ||
          err instanceof TypeError;
        if (fallback) {
          const res = toggleLocalWishlist(courseId, String(session.id));
          applyResult(res.saved, res.count);
          return;
        }
        window.LearnSpaceMotion.showToast('Wishlist Error', err.message || 'Could not update wishlist.');
      }
    });
  }

  return {
    ARTWORK_MAP,
    escapeHtml,
    formatINR,
    getDiscountPct,
    getLocalWishlist,
    isWishlistedLocal,
    toggleLocalWishlist,
    createCourseCard,
    syncWishlistButtons,
    bindCourseModalTriggers
  };
})();
