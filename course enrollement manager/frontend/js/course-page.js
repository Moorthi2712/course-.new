/* LearnSpace — Course Details, Demo Checkout + Coupons, & Reviews */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const fmt = (n) => window.LearnSpaceCoursesUI.formatINR(n);

  let state = {
    course: null,
    instructor: null,
    lessons: [],
    reviews: [],
    canReview: false,
    appliedCoupon: null,
    selectedRating: 5,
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

    const enrolled = Boolean(c.enrollment);
    const pct = window.LearnSpaceCoursesUI.getDiscountPct(c);
    const basePrice = c.tier === 'free' ? 0 : c.price;
    const discountAmt = state.appliedCoupon ? state.appliedCoupon.discountAmount : 0;
    const finalPrice = Math.max(0, basePrice - discountAmt);
    const avgLabel = c.reviewCount > 0 ? `★ ${c.rating} (${c.reviewCount} review${c.reviewCount === 1 ? '' : 's'})` : `★ ${c.rating} (No student reviews yet)`;
    const myReview = state.reviews.find((r) => r.isOwner);

    const checkoutHtml = enrolled
      ? `
        <div class="price-breakdown">
          <div class="price-row"><span>Status</span><strong>${c.enrollment.status === 'completed' ? 'Completed' : 'Enrolled · Ongoing'}</strong></div>
          <div class="price-row"><span>Progress</span><strong>${c.enrollment.progressPct}% (${c.enrollment.completedLessons}/${c.enrollment.totalLessons} lessons)</strong></div>
          ${c.enrollment.bestQuizScore !== null ? `<div class="price-row"><span>Best Quiz Score</span><strong>${c.enrollment.bestQuizScore}%</strong></div>` : ''}
        </div>
        <a href="./learn.html?course=${encodeURIComponent(c.id)}" class="btn btn--primary btn--lg">${c.enrollment.status === 'completed' ? 'Review Lessons →' : 'Continue Learning →'}</a>
        <a href="./quiz.html?course=${encodeURIComponent(c.id)}" class="btn btn--dark">Take / View Final Quiz</a>
        ${c.enrollment.certificateId ? `<a href="./certificate.html?id=${encodeURIComponent(c.enrollment.certificateId)}" class="btn">View Automatic Certificate</a>` : ''}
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
        <button type="button" id="enroll-now-btn" class="btn btn--primary btn--lg">${c.tier === 'free' ? 'Enroll for Free →' : `Complete Demo Enrollment (${fmt(finalPrice)}) →`}</button>
        <button type="button" class="btn" data-wishlist-toggle="${esc(c.id)}" aria-pressed="${String(Boolean(c.isWishlisted))}">${c.isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</button>
      `;

    const reviewFormHtml = !state.canReview
      ? `<div class="editorial-card"><p style="margin:0;color:var(--ink-muted);">Only enrolled students can submit ratings and reviews for this course.</p></div>`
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
            <p>${esc(r.comment)}</p>
            <div class="review-card__actions">
              ${r.isOwner
                ? `<button type="button" class="btn btn--sm" data-edit-review="${r.id}">Edit</button><button type="button" class="btn btn--sm" data-delete-review="${r.id}">Delete</button>`
                : `<button type="button" class="btn btn--sm btn--ghost" data-report-review="${r.id}">Report</button>`}
            </div>
          </article>
        `
          )
          .join('')
      : `<div class="editorial-card"><p style="margin:0;color:var(--ink-muted);">No genuine student reviews submitted yet. Be the first enrolled student to review ${esc(c.title)}.</p></div>`;

    app.innerHTML = `
      <section class="page-hero">
        <div class="container course-detail-grid">
          <div>
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <a href="./index.html">Home</a> <span>/</span> <a href="./courses.html">Courses</a> <span>/</span> <span>${esc(c.code)}</span>
            </nav>
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
              <span class="badge ${c.tier === 'free' ? 'badge--free' : 'badge--paid'}">${c.tier === 'free' ? 'Free Course' : 'Paid Course'}</span>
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
        <div class="container" style="display:grid;gap:2.5rem;max-width:920px;margin-left:0;">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.75rem;margin:0 0 1rem;">Course Syllabus (${state.lessons.length} Ordered Lessons)</h2>
            <div class="syllabus-list">
              ${state.lessons
                .map(
                  (l) => `
                <article class="syllabus-item">
                  <span class="syllabus-num">${String(l.position).padStart(2, '0')}</span>
                  <div>
                    <h4>${esc(l.title)}</h4>
                    <p>${esc(l.summary)}</p>
                  </div>
                  <span class="badge badge--cat">${esc(l.contentType)} · ${l.durationMinutes}m</span>
                </article>
              `
                )
                .join('')}
            </div>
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

    const enrollBtn = document.getElementById('enroll-now-btn');
    if (enrollBtn) {
      enrollBtn.addEventListener('click', async () => {
        if (!window.LearnSpaceAuth.getSession()) {
          window.location.href = `./login.html?next=${encodeURIComponent(`./course.html?id=${state.course.id}`)}`;
          return;
        }
        enrollBtn.disabled = true;
        enrollBtn.textContent = 'Enrolling...';
        try {
          await window.LearnSpaceAPI.post('/api/enroll', {
            courseId: state.course.id,
            couponCode: state.appliedCoupon ? state.appliedCoupon.code : ''
          });
          await window.LearnSpaceAuth.refreshSession();
          window.LearnSpaceMotion.showToast('Enrollment Complete!', `You are now enrolled in ${state.course.title}.`);
          await loadCourse();
        } catch (err) {
          window.LearnSpaceMotion.showToast('Enrollment Error', err.message);
          enrollBtn.disabled = false;
          enrollBtn.textContent = 'Enroll Now →';
        }
      });
    }

    document.querySelectorAll('[data-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedRating = Number(btn.getAttribute('data-star'));
        document.querySelectorAll('[data-star]').forEach((s) =>
          s.classList.toggle('is-active', Number(s.getAttribute('data-star')) <= state.selectedRating)
        );
      });
    });

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const comment = document.getElementById('review-comment').value.trim();
        try {
          if (state.editingReviewId) {
            await window.LearnSpaceAPI.put(`/api/reviews/${state.editingReviewId}`, {
              rating: state.selectedRating,
              comment
            });
            state.editingReviewId = null;
            window.LearnSpaceMotion.showToast('Review Updated', 'Your review has been saved.');
          } else {
            await window.LearnSpaceAPI.post(`/api/courses/${state.course.id}/reviews`, {
              rating: state.selectedRating,
              comment
            });
            window.LearnSpaceMotion.showToast('Review Published', 'Thanks for reviewing this course!');
          }
          await loadCourse();
        } catch (err) {
          window.LearnSpaceMotion.showToast('Review Error', err.message);
        }
      });
    }

    const cancelEdit = document.getElementById('cancel-edit-review');
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editingReviewId = null;
        render();
      });
    }

    document.querySelectorAll('[data-edit-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = Number(btn.getAttribute('data-edit-review'));
        const rev = state.reviews.find((r) => r.id === rid);
        if (!rev) return;
        state.editingReviewId = rid;
        state.selectedRating = rev.rating;
        render();
      });
    });

    document.querySelectorAll('[data-delete-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rid = btn.getAttribute('data-delete-review');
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

  async function loadCourse() {
    const id = getCourseId();
    if (!id) {
      document.getElementById('course-loading').innerHTML = `<div class="container"><div class="editorial-card"><h2>Course not specified</h2><a class="btn btn--primary" href="./courses.html">Browse 50 Courses</a></div></div>`;
      return;
    }
    try {
      const data = await window.LearnSpaceAPI.get(`/api/courses/${encodeURIComponent(id)}`);
      state.course = data.course;
      state.instructor = data.instructor;
      state.lessons = data.lessons || [];
      state.reviews = data.reviews || [];
      state.canReview = Boolean(data.canReview);
      document.title = `${state.course.title} — LearnSpace`;
      render();
    } catch (err) {
      document.getElementById('course-loading').innerHTML = `<div class="container"><div class="editorial-card"><h2>${esc(err.message)}</h2><a class="btn btn--primary" href="./courses.html">Back to Catalogue</a></div></div>`;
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
