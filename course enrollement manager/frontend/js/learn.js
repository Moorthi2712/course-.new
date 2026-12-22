/* LearnSpace — Sequential Lesson Learning Module */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const courseId = new URLSearchParams(window.location.search).get('course') || '';
  let state = null;
  let activeLessonId = null;

  function render() {
    const root = document.getElementById('learn-app');
    const prog = state.progress;
    const active = state.lessons.find((l) => l.id === activeLessonId) || state.lessons[0];
    if (!active) {
      root.innerHTML = `<div class="editorial-card"><h2>No lessons yet in this course.</h2></div>`;
      return;
    }

    const navHtml = state.lessons
      .map(
        (l) => `
      <button type="button" class="lesson-nav-item ${l.id === active.id ? 'is-active' : ''}" data-select-lesson="${l.id}" ${l.unlocked ? '' : 'disabled'}>
        <span style="font-family:var(--font-mono);font-size:0.78rem;font-weight:800;">${String(l.position).padStart(2, '0')}</span>
        <span>${esc(l.title)}</span>
        <span style="font-family:var(--font-mono);font-size:0.74rem;">${l.completed ? '✓' : l.unlocked ? '→' : 'Locked'}</span>
      </button>
    `
      )
      .join('');

    const nextLesson = state.lessons.find((l) => l.position === active.position + 1);

    root.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.5rem;">
        <div>
          <nav class="breadcrumb" style="margin-bottom:0.35rem;"><a href="./dashboard.html">Dashboard</a> <span>/</span> <a href="./course.html?id=${encodeURIComponent(state.course.id)}">${esc(state.course.title)}</a> <span>/</span> <span>Learning</span></nav>
          <h1 style="margin:0;font-family:var(--font-display);font-size:clamp(1.6rem,3vw,2.3rem);">${esc(state.course.title)}</h1>
        </div>
        <div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">
          <span class="kicker kicker--accent">Streak: ${state.streak.currentStreak} day${state.streak.currentStreak === 1 ? '' : 's'}</span>
          <a href="./quiz.html?course=${encodeURIComponent(state.course.id)}" class="btn btn--dark btn--sm">Final Quiz →</a>
          ${prog.certificateId ? `<a href="./certificate.html?id=${encodeURIComponent(prog.certificateId)}" class="btn btn--primary btn--sm">View Certificate</a>` : ''}
        </div>
      </div>

      <div class="learn-layout">
        <aside class="lesson-sidebar">
          <div class="lesson-sidebar__head">
            <h2>${prog.completedLessons}/${prog.totalLessons} Lessons Done (${prog.progressPct}%)</h2>
            <div class="dash-progress-bar" style="height:10px;border-color:#FFD600;"><div class="dash-progress-bar__fill" style="width:${prog.progressPct}%;"></div></div>
          </div>
          <div class="lesson-nav-list">${navHtml}</div>
        </aside>

        <article class="editorial-card">
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.75rem;">
            <span class="badge badge--paid">Lesson ${active.position}</span>
            <span class="badge badge--cat">${esc(active.contentType)} · ${active.durationMinutes} min</span>
            ${active.completed ? '<span class="badge badge--free">Completed</span>' : ''}
          </div>
          <h2 style="margin:0 0 0.5rem;font-family:var(--font-display);font-size:1.8rem;">${esc(active.title)}</h2>
          <p style="margin:0 0 1.25rem;color:var(--ink-muted);">${esc(active.summary)}</p>

          ${active.contentType === 'video' ? `
            <div class="lesson-player-box">
              <div class="lesson-play-icon" aria-hidden="true">▶</div>
              <strong style="font-family:var(--font-display);font-size:1.15rem;">${esc(active.videoLabel || active.title)}</strong>
              <span style="font-family:var(--font-mono);font-size:0.75rem;color:rgba(255,255,255,0.72);">Video lesson module · Read the companion guide below</span>
            </div>
          ` : ''}

          <div class="material-content">${esc(active.materialBody)}</div>

          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;justify-content:space-between;align-items:center;padding-top:1.25rem;border-top:2px solid var(--ink);">
            ${active.completed
              ? `<span style="font-family:var(--font-mono);font-weight:800;color:#16a34a;">✓ Lesson Completed</span>`
              : `<button type="button" id="mark-complete-btn" class="btn btn--primary btn--lg">Mark Lesson as Completed →</button>`}
            <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
              ${nextLesson && nextLesson.unlocked ? `<button type="button" class="btn" id="next-lesson-btn">Next Lesson →</button>` : ''}
              ${prog.allLessonsDone ? `<a href="./quiz.html?course=${encodeURIComponent(state.course.id)}" class="btn btn--dark">Proceed to Final Quiz →</a>` : ''}
            </div>
          </div>
        </article>
      </div>
    `;

    root.querySelectorAll('[data-select-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLessonId = Number(btn.getAttribute('data-select-lesson'));
        render();
      });
    });

    const nextBtn = document.getElementById('next-lesson-btn');
    if (nextBtn && nextLesson) {
      nextBtn.addEventListener('click', () => {
        activeLessonId = nextLesson.id;
        render();
      });
    }

    const markBtn = document.getElementById('mark-complete-btn');
    if (markBtn) {
      markBtn.addEventListener('click', async () => {
        markBtn.disabled = true;
        markBtn.textContent = 'Saving progress...';
        try {
          const res = await window.LearnSpaceAPI.post(`/api/learn/${encodeURIComponent(courseId)}/complete`, {
            lessonId: active.id
          });
          if (res.certificateIssued) {
            window.LearnSpaceMotion.showToast('Certificate Issued!', 'All lessons & quiz done — your certificate is ready.');
          } else {
            window.LearnSpaceMotion.showToast('Lesson Completed', `Progress updated to ${res.progress.progressPct}%. Streak: ${res.streak.currentStreak} day(s).`);
          }
          await load(true);
        } catch (err) {
          window.LearnSpaceMotion.showToast('Error', err.message);
          markBtn.disabled = false;
          markBtn.textContent = 'Mark Lesson as Completed →';
        }
      });
    }
  }

  async function load(advanceToNext = false) {
    const root = document.getElementById('learn-app');
    if (!courseId) {
      root.innerHTML = `<div class="editorial-card"><h2>Course not selected.</h2><a href="./dashboard.html" class="btn btn--primary">Go to Dashboard</a></div>`;
      return;
    }
    try {
      state = await window.LearnSpaceAPI.get(`/api/learn/${encodeURIComponent(courseId)}`);
      document.title = `Learn ${state.course.title} — LearnSpace`;
      if (advanceToNext || !activeLessonId) {
        activeLessonId = state.continueLessonId || (state.lessons[0] && state.lessons[0].id);
      }
      render();
    } catch (err) {
      root.innerHTML = `<div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./course.html?id=${encodeURIComponent(courseId)}" class="btn btn--primary">View Course</a></div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    window.LearnSpaceMotion.initHeaderScroll();
    const user = await window.LearnSpaceAuth.whenReady();
    if (!user || user.role !== 'student') {
      window.location.href = `./login.html?next=${encodeURIComponent(`./learn.html?course=${courseId}`)}`;
      return;
    }
    await load(false);
  });
})();
