/* LearnSpace — Course Details, Demo Checkout + Coupons, & Reviews */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const fmt = (n) => window.LearnSpaceCoursesUI.formatINR(n);

  const LOCAL_REVIEWS_PREFIX = 'learnspace_reviews_v1_';
  const LOCAL_HELPFUL_PREFIX = 'learnspace_helpful_v1_';
  const REVIEW_TAGS = [
    'Beginner Friendly',
    'Clear Explanations',
    'Great Projects',
    'Helpful Quizzes',
    'Practical Notes',
    'Worth It'
  ];

  function getActiveUserId() {
    const u = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return u && u.id ? String(u.id) : 'guest';
  }

  function readLocalReviews(courseId) {
    try {
      const raw = localStorage.getItem(`${LOCAL_REVIEWS_PREFIX}${courseId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeLocalReviews(courseId, list) {
    try {
      localStorage.setItem(`${LOCAL_REVIEWS_PREFIX}${courseId}`, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  function readHelpfulMap() {
    try {
      const raw = localStorage.getItem(`${LOCAL_HELPFUL_PREFIX}${getActiveUserId()}`);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function toggleHelpful(reviewId) {
    const key = String(reviewId);
    const map = readHelpfulMap();
    map[key] = !map[key];
    try {
      localStorage.setItem(`${LOCAL_HELPFUL_PREFIX}${getActiveUserId()}`, JSON.stringify(map));
    } catch {
      // Ignore quota errors
    }
    return Boolean(map[key]);
  }

  function mergeReviews(apiReviews, courseId) {
    const uid = getActiveUserId();
    const local = readLocalReviews(courseId);
    const helpfulMap = readHelpfulMap();
    const byKey = new Map();
    (apiReviews || []).forEach((r) => {
      const key = String(r.id);
      byKey.set(key, {
        ...r,
        tags: Array.isArray(r.tags) ? r.tags : [],
        helpfulCount: Number(r.helpfulCount || 0) + (helpfulMap[key] ? 1 : 0),
        isHelpful: Boolean(helpfulMap[key])
      });
    });
    local.forEach((r) => {
      const key = String(r.id);
      byKey.set(key, {
        ...r,
        isOwner: String(r.studentId || '') === uid,
        tags: Array.isArray(r.tags) ? r.tags : [],
        helpfulCount: Number(r.helpfulBase || 0) + (helpfulMap[key] ? 1 : 0),
        isHelpful: Boolean(helpfulMap[key])
      });
    });
    return Array.from(byKey.values()).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  function computeAverageRating(reviews, fallbackRating) {
    if (!reviews.length) return { avg: fallbackRating, count: 0 };
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return { avg: (sum / reviews.length).toFixed(1), count: reviews.length };
  }

  let state = {
    course: null,
    instructor: null,
    lessons: [],
    reviews: [],
    canReview: false,
    isStaticMode: false,
    appliedCoupon: null,
    selectedRating: 5,
    selectedTags: [],
    editingReviewId: null
  };

  function getCourseId() {
    return new URLSearchParams(window.location.search).get('id') || '';
  }

  function render() {
    const c = state.course;
    const inst = state.instructor;
    const app = document.getElementById('course-app');
    const loader = document.getElementById('course-loading');
    loader.hidden = true;
    app.hidden = false;

    const existingReceipt =
      window.LearnSpacePayments ? window.LearnSpacePayments.getReceiptForCourse(c.id) : null;
    const enrolled = Boolean(c.enrollment || (c.tier === 'paid' && existingReceipt));
    const pct = window.LearnSpaceCoursesUI.getDiscountPct(c);
    const basePrice = c.tier === 'free' ? 0 : c.price;
    const discountAmt = state.appliedCoupon ? state.appliedCoupon.discountAmount : 0;
    const finalPrice = Math.max(0, basePrice - discountAmt);
    const avgStats = computeAverageRating(state.reviews, c.rating);
    const avgLabel = avgStats.count > 0 ? `★ ${avgStats.avg} (${avgStats.count} review${avgStats.count === 1 ? '' : 's'})` : `★ ${c.rating} (No student reviews yet)`;
    const myReview = state.reviews.find((r) => r.isOwner);
    const activeUser = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    const effectiveCanReview = Boolean(state.canReview || (activeUser && activeUser.role === 'student'));
    const planPhases = window.LearnSpaceStudyPlan ? window.LearnSpaceStudyPlan.buildPhases(c) : [];
    const planProgress = window.LearnSpaceStudyPlan
      ? window.LearnSpaceStudyPlan.getProgress(c.id, c.enrollment ? c.enrollment.enrolledAt : (existingReceipt ? existingReceipt.paidAt : null))
      : null;

    const enrObj = c.enrollment || (existingReceipt ? {
      enrolledAt: existingReceipt.paidAt,
      status: 'ongoing',
      progressPct: 0,
      completedLessons: 0,
      totalLessons: 4,
      bestQuizScore: null,
      certificateId: null
    } : null);

    const checkoutHtml = enrolled
      ? `
        <div class="price-breakdown">
          <div class="price-row"><span>Status</span><strong>${enrObj.status === 'completed' ? 'Completed' : 'Enrolled · Ongoing'}</strong></div>
          <div class="price-row"><span>Duration</span><strong>90 Days / 12 Weeks</strong></div>
          <div class="price-row"><span>Lesson Progress</span><strong>${enrObj.progressPct}% (${enrObj.completedLessons}/${enrObj.totalLessons} lessons)</strong></div>
          ${planProgress ? `<div class="price-row"><span>90-Day Plan</span><strong>${planProgress.completedCount}/90 days (${planProgress.progressPct}%)</strong></div>` : ''}
          ${enrObj.bestQuizScore !== null ? `<div class="price-row"><span>Best Quiz Score</span><strong>${enrObj.bestQuizScore}%</strong></div>` : ''}
        </div>
        ${planProgress ? `
          <div class="plan-dates-row">
            <div><span>Start Date</span><strong>${esc(planProgress.schedule.startLabel)}</strong></div>
            <div><span>90-Day Target</span><strong>${esc(planProgress.schedule.targetLabel)}</strong></div>
          </div>
        ` : ''}
        <a href="./learn.html?course=${encodeURIComponent(c.id)}" class="btn btn--primary btn--lg">${enrObj.status === 'completed' ? 'Review Lessons →' : 'Continue Learning →'}</a>
        <a href="./quiz.html?course=${encodeURIComponent(c.id)}" class="btn btn--dark">Take / View Final Quiz</a>
        ${existingReceipt ? `<button type="button" id="view-receipt-btn" class="btn">View Receipt (${esc(existingReceipt.transactionId)})</button>` : ''}
        ${enrObj.certificateId ? `<a href="./certificate.html?id=${encodeURIComponent(enrObj.certificateId)}" class="btn">View Automatic Certificate</a>` : ''}
      `
      : `
        <div class="price-breakdown">
          ${c.tier === 'free'
            ? `<div class="price-row price-row--total"><span>Price</span><span>Free</span></div>`
            : `
              <div class="price-row"><span>Original Price</span><span style="text-decoration:line-through;color:var(--ink-muted)">${fmt(c.originalPrice)}</span></div>
              <div class="price-row"><span>Course Price</span><strong>${fmt(basePrice)}${pct > 0 ? ` (${pct}% off)` : ''}</strong></div>
              ${discountAmt > 0 ? `<div class="price-row"><span>Coupon (${esc(state.appliedCoupon.code)})</span><strong style="color:#16a34a">− ${fmt(discountAmt)}</strong></div>` : ''}
              <div class="price-row price-row--total"><span>Final Price</span><span>${fmt(finalPrice)}</span></div>
            `}
        </div>
        ${c.tier === 'paid' ? `
          <div>
            <label for="coupon-input" style="display:block;font-family:var(--font-mono);font-size:0.72rem;font-weight:700;text-transform:uppercase;margin-bottom:0.35rem;">Have a coupon code?</label>
            <div class="coupon-row">
              <input id="coupon-input" class="field__input" type="text" placeholder="e.g. WELCOME10" value="${esc(state.appliedCoupon ? state.appliedCoupon.code : '')}" />
              <button type="button" id="apply-coupon-btn" class="btn btn--sm">Apply</button>
            </div>
            <p id="coupon-msg" style="margin:0.4rem 0 0;font-size:0.8rem;font-weight:600;"></p>
            <p style="margin:0.3rem 0 0;font-family:var(--font-mono);font-size:0.68rem;color:var(--ink-muted);">Demo checkout only — no real payment is processed.</p>
          </div>
        ` : ''}
        <button type="button" id="enroll-now-btn" class="btn btn--primary btn--lg">${c.tier === 'free' ? 'Enroll for Free →' : `Unlock Course (${fmt(finalPrice)}) →`}</button>
        <button type="button" class="btn ${c.isWishlisted ? 'btn--primary is-saved' : ''}" data-wishlist-toggle="${esc(c.id)}" aria-pressed="${String(Boolean(c.isWishlisted))}">${c.isWishlisted ? 'Saved in Wishlist ✓' : 'Save to Wishlist'}</button>
      `;

    const tagChipsHtml = REVIEW_TAGS.map((tag) => {
      const active = state.selectedTags.includes(tag);
      return `<button type="button" class="review-tag-chip ${active ? 'is-active' : ''}" data-review-tag="${esc(tag)}" aria-pressed="${String(active)}">${esc(tag)}</button>`;
    }).join('');

    const reviewFormHtml = !effectiveCanReview
      ? `<div class="editorial-card"><p style="margin:0;color:var(--ink-muted);">Please <a href="./login.html?next=${encodeURIComponent(`./course.html?id=${c.id}`)}" style="text-decoration:underline;font-weight:700;">sign in</a> to rate and review ${esc(c.title)}.</p></div>`
      : myReview && !state.editingReviewId
      ? `<div class="editorial-card"><p style="margin:0 0 0.65rem;">You have already reviewed this course (<strong>${myReview.rating}/5</strong>). Use Edit or Delete below on your review.</p></div>`
      : `
        <form id="review-form" class="editorial-card auth-form">
          <h3 style="margin:0;font-family:var(--font-display);">${state.editingReviewId ? 'Edit Your Review' : 'Write a Genuine Review'}</h3>
          <div>
            <span style="display:block;font-family:var(--font-mono);font-size:0.72rem;font-weight:700;text-transform:uppercase;margin-bottom:0.4rem;">Your Rating</span>
            <div class="star-picker" id="star-picker">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= state.selectedRating ? 'is-active' : ''}" data-star="${n}" aria-label="Rate ${n} star${n === 1 ? '' : 's'}">★</button>`).join('')}
            </div>
          </div>
          <div>
            <span style="display:block;font-family:var(--font-mono);font-size:0.72rem;font-weight:700;text-transform:uppercase;margin-bottom:0.4rem;">Highlights (Optional Tags)</span>
            <div class="review-tag-picker">${tagChipsHtml}</div>
          </div>
          <div class="field">
            <label for="review-comment">Your Review</label>
            <textarea id="review-comment" class="field__input" style="height:96px;padding:0.75rem;" placeholder="Share what stood out in this course..." required>${esc(state.editingReviewId && myReview ? myReview.comment : '')}</textarea>
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button type="submit" class="btn btn--primary">${state.editingReviewId ? 'Update Review' : 'Submit Review'}</button>
            ${state.editingReviewId ? `<button type="button" id="cancel-edit-review" class="btn">Cancel</button>` : ''}
          </div>
        </form>
      `;

    const reviewsHtml = state.reviews.length
      ? state.reviews
          .map(
            (r) => `
          <article class="review-card">
            <div class="review-card__top">
              <div>
                <strong>${esc(r.studentName)}</strong>
                <span class="review-stars" style="margin-left:0.5rem;">★ ${r.rating}.0</span>
                ${r.reported ? '<span class="badge badge--cat" style="margin-left:0.4rem;">Flagged</span>' : ''}
              </div>
              <span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--ink-muted);">${new Date(r.updatedAt).toLocaleDateString('en-IN')}</span>
            </div>
            ${Array.isArray(r.tags) && r.tags.length ? `<div class="review-card__tags">${r.tags.map((t) => `<span class="badge badge--cat">${esc(t)}</span>`).join('')}</div>` : ''}
            <p>${esc(r.comment)}</p>
            <div class="review-card__actions">
              <button type="button" class="btn btn--sm ${r.isHelpful ? 'btn--primary' : ''}" data-helpful-review="${esc(String(r.id))}" aria-pressed="${String(Boolean(r.isHelpful))}">
                Helpful (${Number(r.helpfulCount || 0)})
              </button>
              ${r.isOwner
                ? `<button type="button" class="btn btn--sm" data-edit-review="${esc(String(r.id))}">Edit</button><button type="button" class="btn btn--sm" data-delete-review="${esc(String(r.id))}">Delete</button>`
                : `<button type="button" class="btn btn--sm btn--ghost" data-report-review="${esc(String(r.id))}">Report</button>`}
            </div>
          </article>
        `
          )
          .join('')
      : `<div class="editorial-card"><p style="margin:0;color:var(--ink-muted);">No genuine student reviews submitted yet. Be the first student to review ${esc(c.title)}.</p></div>`;

    app.innerHTML = `
      <section class="page-hero">
        <div class="container course-detail-grid">
          <div>
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <a href="./index.html">Home</a> <span>/</span> <a href="./courses.html">Courses</a> <span>/</span> <span>${esc(c.code)}</span>
            </nav>
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
              <span class="badge ${c.tier === 'free' ? 'badge--free' : 'badge--paid'}">${c.tier === 'free' ? 'Free Course' : 'Paid Course'}</span>
              <span class="badge badge--cat">90-Day Track</span>
              <span class="badge badge--cat">${esc(c.category)}</span>
              ${c.isNew ? '<span class="badge badge--new">New</span>' : ''}
            </div>
            <h1 class="course-hero-title">${esc(c.title)}</h1>
            <p style="margin:0;font-size:1.08rem;color:rgba(255,255,255,0.82);max-width:56ch;">${esc(c.description)}</p>
            <div class="course-hero-meta">
              <span>${esc(avgLabel)}</span>
              <span>Level: <strong>${esc(c.level)}</strong></span>
              <span>Duration: <strong>${esc(c.duration)}</strong></span>
              <span>${c.lessons} Lessons</span>
              ${inst ? `<span>Instructor: <a href="./instructor.html?id=${encodeURIComponent(inst.id)}">${esc(inst.name)}</a></span>` : ''}
            </div>
          </div>

          <aside class="checkout-card" aria-label="Enrollment and pricing">
            <div class="checkout-card__media">${window.LearnSpaceCoursesUI.ARTWORK_MAP[c.artwork] || window.LearnSpaceCoursesUI.ARTWORK_MAP.web}</div>
            <div class="checkout-card__body">${checkoutHtml}</div>
          </aside>
        </div>
      </section>

      <section class="page-main">
        <div class="container" style="display:grid;gap:2.5rem;">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:0 0 1rem;">90-Day Study Plan Roadmap (12 Weeks)</h2>
            ${planProgress ? `
              <div class="plan-summary-bar">
                <div>
                  <h3>${planProgress.completedCount} / 90 Days Completed (${planProgress.progressPct}%)</h3>
                  <p>${enrolled ? `Start: ${esc(planProgress.schedule.startLabel)} · Target Completion: ${esc(planProgress.schedule.targetLabel)}` : `Estimated completion: 90 days from enrollment (e.g., ${esc(planProgress.schedule.targetLabel)})`}</p>
                </div>
                <div style="min-width:180px;flex:1;max-width:260px;">
                  <div class="progress-bar" style="height:12px;background:#FFFFFF;"><div class="progress-bar__fill" style="width:${planProgress.progressPct}%;background:#111111;"></div></div>
                </div>
              </div>
              <div class="plan-phases">
                ${planPhases
                  .map((phase) => {
                    const ps = planProgress.phases.find((x) => x.number === phase.number);
                    const doneSet = new Set(planProgress.completedDays);
                    const weeksHtml = phase.weeks
                      .map((wk) => {
                        let wkDone = 0;
                        const wkTotal = wk.endDay - wk.startDay + 1;
                        for (let d = wk.startDay; d <= wk.endDay; d++) if (doneSet.has(d)) wkDone++;
                        const isDone = wkDone === wkTotal;
                        return `
                          <button type="button" class="plan-week-btn ${isDone ? 'is-done' : ''}" data-plan-range="${wk.startDay}-${wk.endDay}">
                            <span class="plan-week-btn__top"><span>Week ${wk.week} · ${esc(wk.days)}</span><span>${isDone ? '✓ Done' : `${wkDone}/${wkTotal}d`}</span></span>
                            <span class="plan-week-btn__title">${esc(wk.title)}</span>
                          </button>
                        `;
                      })
                      .join('');
                    const daysHtml = Array.from({ length: phase.endDay - phase.startDay + 1 }, (_, i) => {
                      const d = phase.startDay + i;
                      return `<button type="button" class="day-pill ${doneSet.has(d) ? 'is-done' : ''}" data-plan-day="${d}" aria-pressed="${String(doneSet.has(d))}" title="Toggle Day ${d}">D${d}</button>`;
                    }).join('');
                    const phaseContent = window.LearnSpaceLessonContent
                      ? window.LearnSpaceLessonContent.getPhaseContent(c, phase.number)
                      : null;
                    const phaseHtml = phaseContent && window.LearnSpaceLessonContent
                      ? window.LearnSpaceLessonContent.renderContentHtml(phaseContent, esc, { compact: true })
                      : '';
                    const linkedLesson = phaseContent ? phaseContent.linkedLessonPos : phase.number;
                    const lqStatsForPhase = window.LearnSpaceLessonQuizzes
                      ? window.LearnSpaceLessonQuizzes.getCourseStats(c.id, state.lessons.length || 4)
                      : null;
                    const quizDoneSet = new Set(lqStatsForPhase ? lqStatsForPhase.completedIds.map(Number) : []);
                    const phasePositions = phase.number === 1 ? [1] : phase.number === 2 ? [2] : [3, 4];
                    const phaseLessonsDone = phasePositions.filter((pos) => {
                      const match = state.lessons.find((l) => Number(l.position) === pos);
                      return quizDoneSet.has(pos) || (match && quizDoneSet.has(Number(match.id)));
                    }).length;
                    const phaseDone = phaseLessonsDone === phasePositions.length;
                    const phaseStarted = phaseLessonsDone > 0 && !phaseDone;
                    const phaseLessonIds = phasePositions;
                    const statusBadge = phaseDone
                      ? '<span class="phase-status-badge is-done">✓ Completed</span>'
                      : phaseStarted
                      ? '<span class="phase-status-badge is-progress">In Progress</span>'
                      : '<span class="phase-status-badge">Not Started</span>';
                    return `
                      <article class="plan-phase-card ${phaseDone ? 'is-phase-complete' : ''}" id="phase-card-${phase.number}" data-phase-id="phase-${phase.number}">
                        <div class="plan-phase-head">
                          <div>
                            <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--accent);text-transform:uppercase;letter-spacing:0.08em;">${esc(phase.range)} · ${esc(phase.weeksLabel)}</span>
                            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;margin-top:0.15rem;">
                              <h3>${esc(phase.label)}</h3>
                              ${statusBadge}
                            </div>
                          </div>
                          <div class="plan-phase-meta">
                            <span>${phaseLessonsDone}/${phaseLessonIds.length} lesson quiz${phaseLessonIds.length === 1 ? '' : 'zes'} done</span>
                            <button type="button" class="btn btn--sm btn--primary" data-open-lesson="${linkedLesson}">Open Lesson →</button>
                          </div>
                        </div>
                        <div class="plan-phase-body">
                          <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">${esc(phase.focus)}</p>
                          <div class="plan-weeks-grid">${weeksHtml}</div>
                          ${phaseHtml ? `
                            <details class="phase-content-details">
                              <summary>Reading Material, Code Example &amp; Video Tutorial — Phase ${phase.number}</summary>
                              <div class="phase-content-inner">
                                ${phaseHtml}
                                <div style="margin-top:0.85rem;display:flex;flex-wrap:wrap;gap:0.6rem;justify-content:space-between;align-items:center;">
                                  <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--ink-muted);">Complete the quiz inside Lesson ${linkedLesson} to mark it Completed ✓ automatically.</span>
                                  <button type="button" class="btn btn--primary btn--sm" data-open-lesson="${linkedLesson}">Open Lesson ${linkedLesson} &amp; Quiz →</button>
                                </div>
                              </div>
                            </details>
                          ` : ''}
                          <details class="day-grid-details">
                            <summary>Day-by-Day Tracker (${esc(phase.range)}) — Click any day to mark complete</summary>
                            <div class="day-grid">${daysHtml}</div>
                          </details>
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>
            ` : ''}
          </div>

          <div id="course-next-card"></div>

          <div>
            ${(() => {
              const lqStats = window.LearnSpaceLessonQuizzes
                ? window.LearnSpaceLessonQuizzes.getCourseStats(c.id, state.lessons.length || 4)
                : { completedIds: [], completedCount: 0, progressPct: 0, quizzes: {} };
              const doneSet = new Set(lqStats.completedIds.map(Number));
              const cardsHtml = state.lessons
                .map((l) => {
                  const pos = Number(l.position);
                  const lessonIdNum = Number(l.id || pos);
                  const lessonKey = `lesson-${String(pos).padStart(2, '0')}`;
                  const isDone = doneSet.has(lessonIdNum) || doneSet.has(pos);
                  const quizRec = lqStats.quizzes[String(lessonIdNum)] || lqStats.quizzes[String(pos)] || null;
                  const typeLabel = String(l.contentType || 'reading').toUpperCase();
                  return `
                    <button
                      type="button"
                      class="syllabus-item is-clickable ${isDone ? 'is-completed' : ''}"
                      data-open-lesson="${pos}"
                      data-lesson-id="${lessonKey}"
                    >
                      <span class="syllabus-num">${isDone ? '✓' : String(pos).padStart(2, '0')}</span>
                      <span class="syllabus-copy">
                        <span class="syllabus-title">${esc(l.title)}</span>
                        <span class="syllabus-desc">${esc(l.summary)}</span>
                      </span>
                      <span class="syllabus-right">
                        <span class="badge ${isDone ? 'badge--free' : 'badge--cat'}">${isDone ? `Completed ✓${quizRec ? ` (${quizRec.bestScore}%)` : ''}` : `${esc(typeLabel)} • ${l.durationMinutes}M`}</span>
                        <span class="syllabus-open-cta">${isDone ? 'Review Lesson →' : 'Open Lesson →'}</span>
                      </span>
                    </button>
                  `;
                })
                .join('');
              return `
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;margin-bottom:0.85rem;">
                  <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:0;">Course Syllabus (${state.lessons.length} Interactive Lessons)</h2>
                  <span class="badge ${lqStats.progressPct >= 80 ? 'badge--free' : 'badge--paid'}">${lqStats.completedCount}/${state.lessons.length} Quizzes Completed (${lqStats.progressPct}%)</span>
                </div>
                <p style="margin:0 0 1rem;font-size:0.9rem;color:var(--ink-muted);">Click any lesson card below to open its video/reading content and complete its quiz. Each lesson is tracked individually in your browser.</p>
                <div class="syllabus-list">${cardsHtml}</div>
              `;
            })()}
          </div>

          ${inst ? `
            <div>
              <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:0 0 1rem;">Your Instructor</h2>
              <div class="instructor-chip-card">
                <div class="instructor-avatar ${inst.accentTheme === 'dark' ? 'instructor-avatar--dark' : ''}">${esc(inst.initials)}</div>
                <div style="flex:1;">
                  <h3 style="margin:0 0 0.2rem;font-family:var(--font-display);">${esc(inst.name)}</h3>
                  <p style="margin:0 0 0.45rem;font-size:0.88rem;color:var(--ink-muted);">${esc(inst.title)} · ${esc(inst.experience)}</p>
                  <a href="./instructor.html?id=${encodeURIComponent(inst.id)}" class="btn btn--sm">View Instructor Profile →</a>
                </div>
              </div>
            </div>
          ` : ''}

          <div>
            <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:0 0 1rem;">Student Ratings &amp; Reviews (${state.reviews.length})</h2>
            <div style="display:grid;gap:1.1rem;">
              ${reviewFormHtml}
              <div class="reviews-list">${reviewsHtml}</div>
            </div>
          </div>
        </div>
      </section>
    `;

    bindEvents();
    if (window.LearnSpaceRoadmap && window.LearnSpaceRoadmap.renderNextCourseCard) {
      window.LearnSpaceRoadmap.renderNextCourseCard(
        document.getElementById('course-next-card'),
        state.course.id
      );
    }
  }

  function bindEvents() {
    const applyBtn = document.getElementById('apply-coupon-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', async () => {
        const input = document.getElementById('coupon-input');
        const msg = document.getElementById('coupon-msg');
        try {
          const data = await window.LearnSpaceAPI.post('/api/coupons/validate', {
            code: input.value.trim(),
            courseId: state.course.id
          });
          state.appliedCoupon = data.discount;
          render();
          const m = document.getElementById('coupon-msg');
          if (m) {
            m.style.color = '#16a34a';
            m.textContent = data.message;
          }
        } catch (err) {
          state.appliedCoupon = null;
          msg.style.color = '#b42318';
          msg.textContent = err.message;
        }
      });
    }

    const viewReceiptBtn = document.getElementById('view-receipt-btn');
    if (viewReceiptBtn && window.LearnSpacePayments) {
      viewReceiptBtn.addEventListener('click', () => {
        const rec = window.LearnSpacePayments.getReceiptForCourse(state.course.id);
        if (rec) window.LearnSpacePayments.openReceiptModal(rec);
      });
    }

    async function completeEnrollment(receipt = null) {
      try {
        await window.LearnSpaceAPI.post('/api/enroll', {
          courseId: state.course.id,
          couponCode: state.appliedCoupon ? state.appliedCoupon.code : ''
        });
        if (window.LearnSpaceStudyPlan) {
          window.LearnSpaceStudyPlan.ensureStartDate(state.course.id, (receipt && receipt.paidAt) || new Date().toISOString());
          window.LearnSpaceStudyPlan.enrollLocal(state.course.id);
        }
        await window.LearnSpaceAuth.refreshSession();
        if (!receipt) {
          window.LearnSpaceMotion.showToast('Enrollment Complete!', `You are now enrolled in ${state.course.title}.`);
        }
        await loadCourse();
      } catch (err) {
        const isOffline =
          !err || err.status === 404 || err.status === 405 || err.status === 502 || err.status === 503 || err instanceof TypeError;
        if ((isOffline || receipt) && window.LearnSpaceStudyPlan) {
          const prog = window.LearnSpaceStudyPlan.enrollLocal(state.course.id);
          state.course.enrollment = {
            enrolledAt: (receipt && receipt.paidAt) || prog.schedule.startIso,
            status: prog.progressPct >= 100 ? 'completed' : 'ongoing',
            progressPct: prog.progressPct,
            completedLessons: 0,
            totalLessons: 4,
            bestQuizScore: null,
            certificateId: null
          };
          if (!receipt) {
            window.LearnSpaceMotion.showToast(
              'Enrolled (90-Day Plan Saved)!',
              `Target completion: ${prog.schedule.targetLabel}.`
            );
          }
          render();
          return;
        }
        throw err;
      }
    }

    const enrollBtn = document.getElementById('enroll-now-btn');
    if (enrollBtn) {
      enrollBtn.addEventListener('click', async () => {
        if (!window.LearnSpaceAuth.getSession()) {
          window.location.href = `./login.html?next=${encodeURIComponent(`./course.html?id=${state.course.id}`)}`;
          return;
        }

        // Paid courses MUST go through the simulated Demo UPI Checkout modal
        if (state.course.tier === 'paid' && window.LearnSpacePayments) {
          const basePrice = state.course.price;
          const discountAmt = state.appliedCoupon ? state.appliedCoupon.discountAmount : 0;
          const finalAmount = Math.max(0, basePrice - discountAmt);
          window.LearnSpacePayments.openCheckoutModal({
            course: state.course,
            finalAmount,
            onSuccess: async (receipt) => {
              await completeEnrollment(receipt);
            }
          });
          return;
        }

        // Free courses enroll immediately without any payment popup
        enrollBtn.disabled = true;
        enrollBtn.textContent = 'Enrolling...';
        try {
          await completeEnrollment(null);
        } catch (err) {
          window.LearnSpaceMotion.showToast('Enrollment Error', err.message);
          enrollBtn.disabled = false;
          enrollBtn.textContent = 'Enroll for Free →';
        }
      });
    }

    document.querySelectorAll('[data-plan-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.LearnSpaceStudyPlan) return;
        const day = Number(btn.getAttribute('data-plan-day'));
        const startIso = state.course.enrollment ? state.course.enrollment.enrolledAt : null;
        window.LearnSpaceStudyPlan.toggleDay(state.course.id, day, startIso);
        render();
      });
    });

    document.querySelectorAll('[data-open-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pos = Number(btn.getAttribute('data-open-lesson'));
        const lesson = state.lessons.find((l) => Number(l.position) === pos);
        if (lesson) openLessonModal(lesson);
      });
    });

    document.querySelectorAll('[data-plan-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.LearnSpaceStudyPlan) return;
        const [s, e] = btn.getAttribute('data-plan-range').split('-').map(Number);
        const startIso = state.course.enrollment ? state.course.enrollment.enrolledAt : null;
        window.LearnSpaceStudyPlan.toggleRange(state.course.id, s, e, startIso);
        render();
      });
    });

    document.querySelectorAll('[data-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedRating = Number(btn.getAttribute('data-star'));
        document.querySelectorAll('[data-star]').forEach((s) =>
          s.classList.toggle('is-active', Number(s.getAttribute('data-star')) <= state.selectedRating)
        );
      });
    });

    document.querySelectorAll('[data-review-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-review-tag');
        if (state.selectedTags.includes(tag)) {
          state.selectedTags = state.selectedTags.filter((t) => t !== tag);
        } else {
          state.selectedTags = [...state.selectedTags, tag];
        }
        const active = state.selectedTags.includes(tag);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    });

    document.querySelectorAll('[data-helpful-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-helpful-review');
        toggleHelpful(rid);
        state.reviews = mergeReviews(
          state.reviews.map((r) => ({ ...r, helpfulCount: r.isHelpful ? Math.max(0, Number(r.helpfulCount || 1) - 1) : Number(r.helpfulCount || 0) })),
          state.course.id
        );
        render();
      });
    });

    const saveLocalReview = (comment) => {
      const user = window.LearnSpaceAuth.getAnyUser();
      const list = readLocalReviews(state.course.id);
      const now = new Date().toISOString();
      if (state.editingReviewId && String(state.editingReviewId).startsWith('local_')) {
        const idx = list.findIndex((r) => String(r.id) === String(state.editingReviewId));
        if (idx !== -1) {
          list[idx] = {
            ...list[idx],
            rating: state.selectedRating,
            tags: [...state.selectedTags],
            comment,
            updatedAt: now
          };
        }
        window.LearnSpaceMotion.showToast('Review Updated', 'Your review has been saved locally.');
      } else {
        list.unshift({
          id: `local_${Date.now().toString(36)}`,
          studentId: user ? String(user.id) : 'guest',
          studentName: (user && user.fullName) || 'LearnSpace Student',
          rating: state.selectedRating,
          tags: [...state.selectedTags],
          comment,
          helpfulBase: 0,
          updatedAt: now
        });
        window.LearnSpaceMotion.showToast('Review Published', 'Thanks for reviewing this course!');
      }
      writeLocalReviews(state.course.id, list);
      state.editingReviewId = null;
      state.selectedTags = [];
      state.reviews = mergeReviews([], state.course.id);
      render();
    };

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const comment = document.getElementById('review-comment').value.trim();
        if (!comment) return;

        if (state.isStaticMode || (state.editingReviewId && String(state.editingReviewId).startsWith('local_'))) {
          saveLocalReview(comment);
          return;
        }
        try {
          if (state.editingReviewId) {
            await window.LearnSpaceAPI.put(`/api/reviews/${state.editingReviewId}`, {
              rating: state.selectedRating,
              comment
            });
            state.editingReviewId = null;
            state.selectedTags = [];
            window.LearnSpaceMotion.showToast('Review Updated', 'Your review has been saved.');
          } else {
            await window.LearnSpaceAPI.post(`/api/courses/${state.course.id}/reviews`, {
              rating: state.selectedRating,
              comment
            });
            state.selectedTags = [];
            window.LearnSpaceMotion.showToast('Review Published', 'Thanks for reviewing this course!');
          }
          await loadCourse();
        } catch (err) {
          const isOffline =
            !err || err.status === 401 || err.status === 403 || err.status === 404 || err.status === 405 || err.status === 502 || err.status === 503 || err instanceof TypeError;
          if (isOffline) {
            saveLocalReview(comment);
            return;
          }
          window.LearnSpaceMotion.showToast('Review Error', err.message);
        }
      });
    }

    const cancelEdit = document.getElementById('cancel-edit-review');
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editingReviewId = null;
        state.selectedTags = [];
        render();
      });
    }

    document.querySelectorAll('[data-edit-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-edit-review');
        const rev = state.reviews.find((r) => String(r.id) === String(rid));
        if (!rev) return;
        state.editingReviewId = rev.id;
        state.selectedRating = rev.rating;
        state.selectedTags = Array.isArray(rev.tags) ? [...rev.tags] : [];
        render();
      });
    });

    document.querySelectorAll('[data-delete-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rid = btn.getAttribute('data-delete-review');
        if (String(rid).startsWith('local_')) {
          const next = readLocalReviews(state.course.id).filter((r) => String(r.id) !== String(rid));
          writeLocalReviews(state.course.id, next);
          state.reviews = mergeReviews([], state.course.id);
          window.LearnSpaceMotion.showToast('Review Deleted', 'Your review was removed.');
          render();
          return;
        }
        try {
          await window.LearnSpaceAPI.del(`/api/reviews/${rid}`);
          window.LearnSpaceMotion.showToast('Review Deleted', 'Your review was removed.');
          await loadCourse();
        } catch (err) {
          window.LearnSpaceMotion.showToast('Error', err.message);
        }
      });
    });

    document.querySelectorAll('[data-report-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.LearnSpaceAuth.getAnyUser()) {
          window.LearnSpaceMotion.showToast('Sign In Required', 'Please log in to report a review.');
          return;
        }
        const rid = btn.getAttribute('data-report-review');
        try {
          await window.LearnSpaceAPI.post(`/api/reviews/${rid}/report`, { reason: 'Flagged as inappropriate' });
          window.LearnSpaceMotion.showToast('Review Reported', 'An admin will moderate this review.');
          await loadCourse();
        } catch (err) {
          window.LearnSpaceMotion.showToast('Error', err.message);
        }
      });
    });
  }

  function openLessonModal(lesson) {
    const prev = document.getElementById('lesson-modal-backdrop');
    if (prev) prev.remove();

    const c = state.course;
    const pos = Number(lesson.position || 1);
    const lessonIdNum = Number(lesson.id || pos);
    const lessonKey = `lesson-${String(pos).padStart(2, '0')}`;
    const isVideo = String(lesson.contentType || '').toLowerCase() === 'video';
    const rich = window.LearnSpaceLessonContent
      ? window.LearnSpaceLessonContent.getLessonContent(c, lesson)
      : null;
    const lq = window.LearnSpaceLessonQuizzes;
    const questions = lq ? lq.getQuestionsForLesson(c, lesson) : [];

    const backdrop = document.createElement('div');
    backdrop.id = 'lesson-modal-backdrop';
    backdrop.className = 'lesson-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'lesson-modal-title');

    let contentBodyHtml = '';
    if (rich) {
      if (isVideo) {
        // VIDEO lesson modal: embedded video, overview, objectives, takeaways
        const objHtml = (rich.objectives || []).length
          ? `<div class="ls-objectives-box"><h5>Learning Objectives</h5><ul>${rich.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></div>`
          : '';
        const takeHtml = (rich.takeaways || []).length
          ? `<div class="ls-takeaways"><h5>Key Takeaways</h5><ul>${rich.takeaways.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
          : '';
        contentBodyHtml = `
          <div class="ls-lesson-rich">
            <p class="ls-lesson-overview">${esc(rich.overview)}</p>
            ${window.LearnSpaceLessonContent.renderVideoHtml(rich.video, esc)}
            ${objHtml}
            ${takeHtml}
          </div>
        `;
      } else {
        // READING lesson modal: full structured reading notes, bullets, code examples & takeaways
        const sectionsHtml = (rich.sections || [])
          .map(
            (sec) => `
            <div class="ls-lesson-sec">
              <h4>${esc(sec.heading)}</h4>
              <p>${esc(sec.body)}</p>
              ${Array.isArray(sec.bullets) && sec.bullets.length ? `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
            </div>
          `
          )
          .join('');
        const codeHtml = rich.code && rich.code.snippet
          ? `<div class="ls-code-wrap"><div class="ls-code-head">${esc(rich.code.label || 'example')}</div><pre class="ls-code-block"><code>${esc(rich.code.snippet)}</code></pre></div>`
          : '';
        const takeHtml = (rich.takeaways || []).length
          ? `<div class="ls-takeaways"><h5>Key Takeaways</h5><ul>${rich.takeaways.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
          : '';
        contentBodyHtml = `
          <div class="ls-lesson-rich">
            <p class="ls-lesson-overview">${esc(rich.overview)}</p>
            <div class="ls-reading-notes">${sectionsHtml}</div>
            ${codeHtml}
            ${takeHtml}
          </div>
        `;
      }
    } else {
      contentBodyHtml = `<p>${esc(lesson.summary || 'Lesson content loaded.')}</p>`;
    }

    backdrop.innerHTML = `
      <div class="lesson-modal" data-lesson-id="${lessonKey}">
        <div class="lesson-modal__head">
          <div>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.35rem;">
              <span class="badge badge--paid">Lesson ${String(pos).padStart(2, '0')}</span>
              <span class="badge badge--cat">${esc(String(lesson.contentType || 'reading').toUpperCase())} • ${lesson.durationMinutes}M</span>
              <span class="badge badge--cat">${esc(lessonKey)}</span>
            </div>
            <h3 id="lesson-modal-title" class="lesson-modal__title">${esc(lesson.title)}</h3>
          </div>
          <button type="button" class="pay-modal__close" data-close-lesson aria-label="Close lesson">×</button>
        </div>

        <div id="lesson-modal-content">
          ${contentBodyHtml}
          <div class="lesson-modal__actions">
            <button type="button" class="btn btn--sm" data-close-lesson>Close</button>
            <a href="./learn.html?course=${encodeURIComponent(c.id)}&lesson=${pos}" class="btn btn--sm">Full Classroom →</a>
            <button type="button" id="modal-start-quiz-btn" class="btn btn--primary">Take Lesson Quiz (${questions.length} MCQs) →</button>
          </div>
        </div>

        <div id="lesson-modal-quiz" hidden></div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => {
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelectorAll('[data-close-lesson]').forEach((b) => b.addEventListener('click', close));

    const contentView = backdrop.querySelector('#lesson-modal-content');
    const quizView = backdrop.querySelector('#lesson-modal-quiz');
    const startQuizBtn = backdrop.querySelector('#modal-start-quiz-btn');

    function showQuizForm() {
      contentView.hidden = true;
      quizView.hidden = false;
      quizView.innerHTML = `
        <div class="lesson-quiz-panel" style="margin-top:0;">
          <div class="lesson-quiz-panel__head">
            <div>
              <span class="badge badge--paid">Lesson ${String(pos).padStart(2, '0')} Quiz</span>
              <h4 style="margin:0.35rem 0 0;font-family:var(--font-display);">Quick Check (${questions.length} MCQs · Pass: ${lq.LESSON_QUIZ_PASS}%)</h4>
            </div>
            <button type="button" class="btn btn--sm" id="modal-back-to-lesson">← Back to Lesson</button>
          </div>
          <form id="modal-quiz-form">
            ${questions
              .map(
                (q, qi) => `
              <div class="quiz-question" style="margin-bottom:0.85rem;">
                <h3 style="font-size:0.98rem;margin-bottom:0.55rem;">Q${qi + 1}. ${esc(q.question)}</h3>
                <div class="quiz-options">
                  ${q.options
                    .map(
                      (opt, oi) => `
                    <label class="quiz-option">
                      <input type="radio" name="mq_${qi}" value="${oi}" required />
                      <span>${esc(opt)}</span>
                    </label>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
              )
              .join('')}
            <div class="lesson-modal__actions">
              <button type="button" class="btn btn--sm" data-close-lesson>Cancel</button>
              <button type="submit" class="btn btn--primary">Submit Lesson Quiz →</button>
            </div>
          </form>
        </div>
      `;
      quizView.querySelectorAll('[data-close-lesson]').forEach((b) => b.addEventListener('click', close));
      quizView.querySelector('#modal-back-to-lesson').addEventListener('click', () => {
        quizView.hidden = true;
        contentView.hidden = false;
      });
      quizView.querySelector('#modal-quiz-form').addEventListener('submit', (e) => {
        e.preventDefault();
        let correctCount = 0;
        const answers = {};
        const breakdown = [];
        for (let i = 0; i < questions.length; i++) {
          const checked = e.target.querySelector(`input[name="mq_${i}"]:checked`);
          if (!checked) {
            window.LearnSpaceMotion.showToast('Incomplete Quiz', `Please answer question ${i + 1}.`);
            return;
          }
          const sel = Number(checked.value);
          answers[String(i)] = sel;
          const ok = sel === questions[i].correctIndex;
          if (ok) correctCount++;
          breakdown.push({
            index: i,
            question: questions[i].question,
            options: questions[i].options,
            selectedIndex: sel,
            correctIndex: questions[i].correctIndex,
            isCorrect: ok,
            explanation: questions[i].explanation
          });
        }
        const scorePct = Math.round((correctCount / questions.length) * 100);
        const saved = lq.saveQuizResult(c.id, lessonIdNum, {
          scorePct,
          correctCount,
          totalCount: questions.length,
          answers
        });
        const stats = lq.getCourseStats(c.id, state.lessons.length || 4);
        if (saved.passedNow) {
          if (window.LearnSpaceMotion && window.LearnSpaceMotion.showToast) {
            window.LearnSpaceMotion.showToast(
              `Lesson ${String(pos).padStart(2, '0')} Completed ✓`,
              `Score: ${scorePct}% · Course progress: ${stats.progressPct}%`
            );
          }
          if (stats.certificateUnlocked && !stats.unlockedNotified) {
            lq.markCertificateNotified(c.id);
            window.LearnSpaceMotion.showToast(
              'Certificate Unlocked!',
              `Congratulations! You reached ${stats.progressPct}% in ${c.title}.`
            );
          }
          render();
        }
        quizView.innerHTML = `
          <div class="lesson-quiz-panel" style="margin-top:0;">
            <div class="lesson-quiz-panel__head">
              <div>
                <span class="badge ${saved.passedNow ? 'badge--free' : 'badge--paid'}">${saved.passedNow ? 'Lesson Completed ✓' : 'Try Again'}</span>
                <h4 style="margin:0.35rem 0 0;font-family:var(--font-display);">Score: ${scorePct}% (${correctCount}/${questions.length})</h4>
              </div>
              <button type="button" class="btn btn--sm" id="modal-retry-quiz">Retry Quiz</button>
            </div>
            <p style="margin:0 0 0.9rem;font-size:0.88rem;color:var(--ink-muted);">
              ${saved.passedNow ? `Saved individually as ${lessonKey}. Overall progress: ${stats.completedCount}/${state.lessons.length} (${stats.progressPct}%).` : `Score at least ${lq.LESSON_QUIZ_PASS}% to mark Lesson ${String(pos).padStart(2, '0')} completed.`}
            </p>
            ${breakdown
              .map(
                (b) => `
              <div class="quiz-feedback-item ${b.isCorrect ? 'is-correct' : 'is-wrong'}">
                <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-bottom:0.25rem;">
                  <strong>Q${b.index + 1}. ${esc(b.question)}</strong>
                  <span class="badge ${b.isCorrect ? 'badge--free' : 'badge--paid'}">${b.isCorrect ? 'Correct' : 'Wrong'}</span>
                </div>
                <p style="margin:0.15rem 0;font-size:0.84rem;">Your answer: <strong>${esc(b.options[b.selectedIndex])}</strong></p>
                ${b.isCorrect ? '' : `<p style="margin:0.15rem 0;font-size:0.84rem;">Correct answer: <strong>${esc(b.options[b.correctIndex])}</strong></p>`}
                <p style="margin:0.25rem 0 0;font-size:0.78rem;color:var(--ink-muted);">${esc(b.explanation)}</p>
              </div>
            `
              )
              .join('')}
            <div class="lesson-modal__actions" style="margin-top:0.85rem;">
              ${stats.certificateUnlocked ? `<a href="./certificate.html?course=${encodeURIComponent(c.id)}" class="btn btn--dark btn--sm">View Certificate →</a>` : ''}
              <button type="button" class="btn btn--primary btn--sm" data-close-lesson>${saved.passedNow ? 'Done' : 'Close'}</button>
            </div>
          </div>
        `;
        quizView.querySelector('#modal-retry-quiz').addEventListener('click', showQuizForm);
        quizView.querySelectorAll('[data-close-lesson]').forEach((b) => b.addEventListener('click', close));
      });
    }

    if (startQuizBtn && lq) {
      startQuizBtn.addEventListener('click', showQuizForm);
    }
  }

  function slugify(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function buildStaticFallback(id) {
    const norm = String(id || '').trim().toLowerCase();
    const raw = (window.LEARNSPACE_COURSES || []).find(
      (c) => String(c.id || '').trim().toLowerCase() === norm || String(c.code || '').trim().toLowerCase() === norm
    );
    if (!raw) return null;
    const resolvedId = raw.id;
    const instName = raw.instructor || 'LearnSpace Faculty';
    const instId = raw.instructorId || slugify(instName);
    const initials = instName.replace(/Dr\./g, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'IN';
    const localEnr =
      window.LearnSpaceStudyPlan && window.LearnSpaceStudyPlan.isEnrolledLocal(resolvedId)
        ? window.LearnSpaceStudyPlan.getLocalEnrollments().find((e) => e.courseId === resolvedId) || null
        : null;
    return {
      isStaticMode: true,
      course: {
        ...raw,
        instructorId: instId,
        reviewCount: 0,
        isWishlisted: window.LearnSpaceCoursesUI ? window.LearnSpaceCoursesUI.isWishlistedLocal(resolvedId) : false,
        enrollment: localEnr
      },
      instructor: {
        id: instId,
        name: instName,
        title: `Senior ${raw.category} Educator`,
        experience: '8+ Years Experience',
        initials,
        accentTheme: 'yellow'
      },
      lessons: [
        { position: 1, title: `Course Orientation & ${raw.title} Foundations`, durationMinutes: 18, contentType: 'video', summary: `Review the ${raw.title} roadmap, setup checklist, and core mental models.` },
        { position: 2, title: `Core Concepts & Architecture of ${raw.title}`, durationMinutes: 26, contentType: 'reading', summary: `Master the essential building blocks and patterns used in ${raw.title}.` },
        { position: 3, title: 'Hands-On Implementation Workshop', durationMinutes: 34, contentType: 'video', summary: `Apply ${raw.title} concepts in a guided step-by-step mini project.` },
        { position: 4, title: 'Production Best Practices & Final Review', durationMinutes: 22, contentType: 'reading', summary: `Consolidate skills and prepare for the final graded quiz (70% pass mark).` }
      ],
      reviews: [],
      canReview: false
    };
  }

  async function loadCourse() {
    const id = getCourseId();
    if (!id) {
      document.getElementById('course-loading').innerHTML = `<div class="container"><div class="editorial-card"><h2>Course not specified</h2><a class="btn btn--primary" href="./courses.html">Browse 50 Courses</a></div></div>`;
      return;
    }
    try {
      const data = await window.LearnSpaceAPI.get(`/api/courses/${encodeURIComponent(id)}`);
      state.course = {
        ...data.course,
        isWishlisted: Boolean(
          data.course.isWishlisted ||
            (window.LearnSpaceCoursesUI && window.LearnSpaceCoursesUI.isWishlistedLocal(data.course.id))
        )
      };
      state.instructor = data.instructor;
      state.lessons = data.lessons || [];
      state.reviews = mergeReviews(data.reviews || [], data.course.id);
      state.canReview = Boolean(data.canReview);
      state.isStaticMode = false;
      document.title = `${state.course.title} — LearnSpace`;
      render();
    } catch (err) {
      const fallback = buildStaticFallback(id);
      if (fallback) {
        state.course = fallback.course;
        state.instructor = fallback.instructor;
        state.lessons = fallback.lessons;
        state.reviews = mergeReviews(fallback.reviews, fallback.course.id);
        state.canReview = false;
        state.isStaticMode = true;
        document.title = `${state.course.title} — LearnSpace`;
        render();
        const notice = document.createElement('div');
        notice.className = 'auth-alert auth-alert--success';
        notice.style.margin = '1rem auto 0';
        notice.style.maxWidth = '1280px';
        notice.textContent = 'Viewing catalogue preview mode (live backend API is not connected on this host yet). Connect Render backend to enable enrollment, coupons, progress, and reviews.';
        const app = document.getElementById('course-app');
        if (app) app.prepend(notice);
        return;
      }
      const msg =
        err && err.status === 404
          ? 'This course could not be found in the catalogue. Please browse our 50 available courses below.'
          : (err && err.message) || 'Unable to load this course right now.';
      document.getElementById('course-loading').innerHTML = `<div class="container"><div class="editorial-card"><h2>${esc(msg)}</h2><a class="btn btn--primary" href="./courses.html">Back to Catalogue</a></div></div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    window.LearnSpaceCoursesUI.bindCourseModalTriggers();
    window.LearnSpaceMotion.initHeaderScroll();
    await window.LearnSpaceAuth.whenReady();
    await loadCourse();
  });
})();
