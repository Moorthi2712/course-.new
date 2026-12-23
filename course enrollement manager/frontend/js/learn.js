/* LearnSpace — Sequential Lesson Learning + Mandatory Lesson Quizzes + 80% Certificate Gate */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const courseId = new URLSearchParams(window.location.search).get('course') || '';
  let state = null;
  let activeLessonId = null;
  let quizOpenForLessonId = null;
  let quizFeedbackMap = {};
  let isStaticFallback = false;

  function buildStaticLearnState(id) {
    const raw = (window.LEARNSPACE_COURSES || []).find((c) => c.id === id);
    if (!raw) return null;
    const lessons = [
      { id: 1, position: 1, title: `Course Orientation & ${raw.title} Foundations`, durationMinutes: 18, contentType: 'video', videoLabel: `Module 01 · ${raw.code} Walkthrough`, summary: `Get oriented with the ${raw.title} roadmap and workspace setup.`, materialBody: `Welcome to ${raw.title}. Review the outcomes, set up your environment, and complete the short quiz below to unlock Lesson 2.` },
      { id: 2, position: 2, title: `Core Concepts & Architecture of ${raw.title}`, durationMinutes: 26, contentType: 'reading', videoLabel: '', summary: `Essential building blocks and modular patterns used in ${raw.title}.`, materialBody: `Explore the core primitives, separation of concerns, and clean structure that power ${raw.title}. Complete the lesson quiz below once finished.` },
      { id: 3, position: 3, title: 'Hands-On Implementation Workshop', durationMinutes: 34, contentType: 'video', videoLabel: 'Module 03 · Guided Build Lab', summary: `Build a guided ${raw.title} mini project with best practices.`, materialBody: `Scaffold readable source files, validate inputs, and test edge cases. Finish the quiz below to mark this lesson complete.` },
      { id: 4, position: 4, title: 'Production Best Practices & Final Review', durationMinutes: 22, contentType: 'reading', videoLabel: '', summary: `Consolidate skills and finish ${raw.title}.`, materialBody: `Prioritize maintainability, security hygiene, and clear documentation. Complete the quiz below to reach 100% and unlock your certificate.` }
    ];
    return {
      course: { id: raw.id, code: raw.code, title: raw.title, instructor: raw.instructor },
      lessons,
      continueLessonId: 1,
      progress: { totalLessons: 4, completedLessons: 0, progressPct: 0, allLessonsDone: false, certificateId: null },
      streak: { currentStreak: 0 }
    };
  }

  function getCombinedLessons() {
    const lq = window.LearnSpaceLessonQuizzes;
    const total = state.lessons.length;
    const stats = lq ? lq.getCourseStats(courseId, total) : { completedIds: [], completedCount: 0, progressPct: 0, avgQuizScore: 0, certificateUnlocked: false, threshold: 80, quizzes: {} };
    const passedSet = new Set(stats.completedIds);

    let prevDone = true;
    const merged = state.lessons.map((l) => {
      const quizRec = stats.quizzes[String(l.id)] || null;
      const done = Boolean(passedSet.has(Number(l.id)) || (l.completed && quizRec && quizRec.passed));
      const unlocked = Boolean(prevDone || l.unlocked || done);
      prevDone = done;
      return { ...l, completed: done, unlocked, quizRec };
    });

    const completedCount = merged.filter((l) => l.completed).length;
    const progressPct = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;
    const unlockedCert = progressPct >= 80;

    return {
      lessons: merged,
      completedCount,
      total,
      progressPct,
      avgQuizScore: stats.avgQuizScore,
      certificateUnlocked: unlockedCert,
      unlockedNotified: stats.unlockedNotified
    };
  }

  function renderQuizPanel(active, feedback) {
    const lq = window.LearnSpaceLessonQuizzes;
    const questions = lq.getQuestionsForLesson(state.course, active);
    const saved = active.quizRec;

    if (feedback) {
      const passed = feedback.passedNow;
      return `
        <section class="lesson-quiz-panel" id="lesson-quiz-panel">
          <div class="lesson-quiz-panel__head">
            <div>
              <span class="badge ${passed ? 'badge--free' : 'badge--paid'}">${passed ? 'Lesson Completed ✓' : 'Try Again'}</span>
              <h3 style="margin-top:0.35rem;">Quiz Score: ${feedback.scorePct}% (${feedback.correctCount}/${feedback.totalCount})</h3>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <button type="button" class="btn btn--sm" id="retry-lesson-quiz-btn">Retry Quiz</button>
            </div>
          </div>
          <p style="margin:0 0 1rem;font-size:0.9rem;color:var(--ink-muted);">
            ${passed ? `Great work! Minimum ${lq.LESSON_QUIZ_PASS}% met — Lesson ${active.position} is now marked fully completed and saved to localStorage.` : `Score at least ${lq.LESSON_QUIZ_PASS}% to mark Lesson ${active.position} completed. Review the highlighted feedback below and click Retry Quiz.`}
          </p>
          ${feedback.breakdown
            .map(
              (b) => `
            <div class="quiz-feedback-item ${b.isCorrect ? 'is-correct' : 'is-wrong'}">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-bottom:0.3rem;">
                <strong>Q${b.index + 1}. ${esc(b.question)}</strong>
                <span class="badge ${b.isCorrect ? 'badge--free' : 'badge--paid'}">${b.isCorrect ? 'Correct' : 'Wrong'}</span>
              </div>
              <p style="margin:0.2rem 0;font-size:0.86rem;">Your answer: <strong>${esc(b.options[b.selectedIndex])}</strong></p>
              ${b.isCorrect ? '' : `<p style="margin:0.2rem 0;font-size:0.86rem;">Correct answer: <strong>${esc(b.options[b.correctIndex])}</strong></p>`}
              <p style="margin:0.3rem 0 0;font-size:0.8rem;color:var(--ink-muted);">${esc(b.explanation)}</p>
            </div>
          `
            )
            .join('')}
        </section>
      `;
    }

    return `
      <section class="lesson-quiz-panel" id="lesson-quiz-panel">
        <div class="lesson-quiz-panel__head">
          <div>
            <span class="badge badge--paid">Mandatory Lesson Quiz</span>
            <h3 style="margin-top:0.35rem;">Lesson ${active.position} Quick Check (${questions.length} MCQs)</h3>
          </div>
          ${saved ? `<span class="badge badge--free">Best Score: ${saved.bestScore}%</span>` : ''}
        </div>
        <p style="margin:0 0 1rem;font-size:0.9rem;color:var(--ink-muted);">Score at least <strong>${lq.LESSON_QUIZ_PASS}%</strong> to mark Lesson ${active.position} as fully completed and unlock your next step.</p>
        <form id="lesson-quiz-form">
          ${questions
            .map(
              (q, qi) => `
            <div class="quiz-question" style="margin-bottom:0.85rem;">
              <h3 style="font-size:1rem;margin-bottom:0.65rem;">Q${qi + 1}. ${esc(q.question)}</h3>
              <div class="quiz-options">
                ${q.options
                  .map(
                    (opt, oi) => `
                  <label class="quiz-option">
                    <input type="radio" name="lq_${qi}" value="${oi}" required />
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
          <button type="submit" class="btn btn--primary btn--lg">Submit Lesson Quiz →</button>
        </form>
      </section>
    `;
  }

  function render() {
    const root = document.getElementById('learn-app');
    const summary = getCombinedLessons();
    const active = summary.lessons.find((l) => l.id === activeLessonId) || summary.lessons[0];
    if (!active) {
      root.innerHTML = `<div class="editorial-card"><h2>No lessons yet in this course.</h2></div>`;
      return;
    }

    const nextLesson = summary.lessons.find((l) => l.position === active.position + 1);
    const shouldShowQuiz = quizOpenForLessonId === active.id || Boolean(quizFeedbackMap[active.id]) || Boolean(active.quizRec);
    const certHref = `./certificate.html?course=${encodeURIComponent(state.course.id)}`;

    // Notify once when 80% certificate threshold is newly crossed
    if (summary.certificateUnlocked && !summary.unlockedNotified && window.LearnSpaceLessonQuizzes) {
      window.LearnSpaceLessonQuizzes.markCertificateNotified(courseId);
      window.LearnSpaceMotion.showToast(
        'Certificate Unlocked!',
        `Congratulations! You hit ${summary.progressPct}% completion in ${state.course.title}. Your certificate is ready!`
      );
    }

    const navHtml = summary.lessons
      .map(
        (l) => `
      <button type="button" class="lesson-nav-item ${l.id === active.id ? 'is-active' : ''}" data-select-lesson="${l.id}" ${l.unlocked ? '' : 'disabled'}>
        <span style="font-family:var(--font-mono);font-size:0.78rem;font-weight:800;">${String(l.position).padStart(2, '0')}</span>
        <span>${esc(l.title)}${l.quizRec ? `<br/><small style="font-family:var(--font-mono);font-size:0.68rem;">Quiz best: ${l.quizRec.bestScore}%</small>` : ''}</span>
        <span style="font-family:var(--font-mono);font-size:0.74rem;">${l.completed ? '✓' : l.unlocked ? '→' : 'Locked'}</span>
      </button>
    `
      )
      .join('');

    root.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.5rem;">
        <div>
          <nav class="breadcrumb" style="margin-bottom:0.35rem;"><a href="./dashboard.html">Dashboard</a> <span>/</span> <a href="./course.html?id=${encodeURIComponent(state.course.id)}">${esc(state.course.title)}</a> <span>/</span> <span>Learning</span></nav>
          <h1 style="margin:0;font-family:var(--font-display);font-size:clamp(1.6rem,3vw,2.3rem);">${esc(state.course.title)}</h1>
        </div>
        <div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">
          <span class="badge badge--cat">90-Day Track</span>
          <span class="kicker kicker--accent">Streak: ${state.streak.currentStreak} day${state.streak.currentStreak === 1 ? '' : 's'}</span>
          <a href="./quiz.html?course=${encodeURIComponent(state.course.id)}" class="btn btn--dark btn--sm">Final Quiz →</a>
        </div>
      </div>

      <div class="learn-layout">
        <aside class="lesson-sidebar">
          <div class="lesson-sidebar__head">
            <h2>${summary.completedCount}/${summary.total} Lessons Done (${summary.progressPct}%)</h2>
            <div class="dash-progress-bar" style="height:10px;border-color:#FFD600;"><div class="dash-progress-bar__fill" style="width:${summary.progressPct}%;"></div></div>
          </div>
          <div class="lesson-nav-list">${navHtml}</div>
        </aside>

        <div>
          <article class="editorial-card">
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-bottom:0.75rem;">
              <span class="badge badge--paid">Lesson ${active.position}</span>
              <span class="badge badge--cat">${esc(active.contentType)} · ${active.durationMinutes} min</span>
              ${active.completed ? '<span class="badge badge--free">Completed ✓</span>' : '<span class="badge badge--cat">Quiz Required</span>'}
            </div>
            <h2 style="margin:0 0 0.5rem;font-family:var(--font-display);font-size:1.8rem;">${esc(active.title)}</h2>
            <p style="margin:0 0 1.25rem;color:var(--ink-muted);">${esc(active.summary)}</p>

            ${(() => {
              const rich = window.LearnSpaceLessonContent
                ? window.LearnSpaceLessonContent.getLessonContent(state.course, active)
                : null;
              if (rich && window.LearnSpaceLessonContent.renderContentHtml) {
                return window.LearnSpaceLessonContent.renderContentHtml(rich, esc);
              }
              return `<div class="material-content">${esc(active.materialBody)}</div>`;
            })()}

            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;justify-content:space-between;align-items:center;padding-top:1.25rem;border-top:2px solid var(--ink);">
              ${active.completed
                ? `<span style="font-family:var(--font-mono);font-weight:800;color:#16a34a;">✓ Lesson &amp; Quiz Completed (${active.quizRec ? active.quizRec.bestScore + '%' : 'Done'})</span>`
                : `<button type="button" id="complete-lesson-btn" class="btn btn--primary btn--lg">${shouldShowQuiz ? 'Jump to Lesson Quiz ↓' : 'Complete Lesson & Unlock Quiz →'}</button>`}
              <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
                ${nextLesson && nextLesson.unlocked ? `<button type="button" class="btn" id="next-lesson-btn">Next Lesson →</button>` : ''}
              </div>
            </div>

            ${shouldShowQuiz ? renderQuizPanel(active, quizFeedbackMap[active.id] || null) : ''}
          </article>

          <!-- 80% Certificate Eligibility Gate -->
          <section class="cert-gate-card ${summary.certificateUnlocked ? 'is-unlocked' : ''}" id="cert-gate-section" aria-label="Certificate eligibility">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;">
              <div>
                <span class="badge ${summary.certificateUnlocked ? 'badge--paid' : 'badge--cat'}">${summary.certificateUnlocked ? 'Certificate Unlocked' : 'Certificate Locked'}</span>
                <h3 style="margin:0.4rem 0 0.2rem;font-family:var(--font-display);font-size:1.35rem;">
                  ${summary.certificateUnlocked
                    ? `Congratulations! You reached ${summary.progressPct}% completion`
                    : `Complete 80% of the course to unlock your certificate — Current progress: ${summary.progressPct}%`}
                </h3>
                <p style="margin:0;font-size:0.88rem;color:${summary.certificateUnlocked ? 'var(--ink)' : 'var(--ink-muted)'};">
                  Average Lesson Quiz Score: <strong>${summary.avgQuizScore}%</strong> · Completed: <strong>${summary.completedCount}/${summary.total} lessons</strong>
                </p>
              </div>
              ${summary.certificateUnlocked
                ? `<a href="${certHref}" class="btn btn--dark btn--lg">Download / View Certificate →</a>`
                : `<button type="button" class="btn btn--lg btn--locked" disabled aria-disabled="true">🔒 View Certificate (Requires 80%)</button>`}
            </div>
            <div class="cert-gate-bar" style="margin-top:0.75rem;" role="progressbar" aria-valuenow="${summary.progressPct}" aria-valuemin="0" aria-valuemax="100">
              <div class="cert-gate-bar__fill" style="width:${summary.progressPct}%;"></div>
              <div class="cert-gate-marker" aria-hidden="true"></div>
            </div>
          </section>
        </div>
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const completeBtn = document.getElementById('complete-lesson-btn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        quizOpenForLessonId = active.id;
        delete quizFeedbackMap[active.id];
        render();
        const qp = document.getElementById('lesson-quiz-panel');
        if (qp) qp.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const retryBtn = document.getElementById('retry-lesson-quiz-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        delete quizFeedbackMap[active.id];
        quizOpenForLessonId = active.id;
        render();
      });
    }

    const qForm = document.getElementById('lesson-quiz-form');
    if (qForm) {
      qForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const lq = window.LearnSpaceLessonQuizzes;
        const questions = lq.getQuestionsForLesson(state.course, active);
        const answers = {};
        let correctCount = 0;
        const breakdown = [];

        for (let i = 0; i < questions.length; i++) {
          const checked = qForm.querySelector(`input[name="lq_${i}"]:checked`);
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
        const saved = lq.saveQuizResult(courseId, active.id, {
          scorePct,
          correctCount,
          totalCount: questions.length,
          answers
        });

        quizFeedbackMap[active.id] = {
          scorePct,
          correctCount,
          totalCount: questions.length,
          passedNow: saved.passedNow,
          breakdown
        };

        // Sync lesson completion to backend API when online & passed
        if (saved.passedNow && !isStaticFallback) {
          try {
            const res = await window.LearnSpaceAPI.post(`/api/learn/${encodeURIComponent(courseId)}/complete`, {
              lessonId: active.id
            });
            state.streak = res.streak || state.streak;
          } catch {
            // Keep localStorage state intact cleanly even if offline
          }
        }

        render();
        const qp = document.getElementById('lesson-quiz-panel');
        if (qp) qp.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  async function load() {
    const root = document.getElementById('learn-app');
    if (!courseId) {
      root.innerHTML = `<div class="editorial-card"><h2>Course not selected.</h2><a href="./dashboard.html" class="btn btn--primary">Go to Dashboard</a></div>`;
      return;
    }
    try {
      state = await window.LearnSpaceAPI.get(`/api/learn/${encodeURIComponent(courseId)}`);
      isStaticFallback = false;
    } catch {
      const fallback = buildStaticLearnState(courseId);
      if (!fallback) {
        root.innerHTML = `<div class="editorial-card"><h2>Course not found.</h2><a href="./courses.html" class="btn btn--primary">Browse 50 Courses</a></div>`;
        return;
      }
      const raw = (window.LEARNSPACE_COURSES || []).find((c) => c.id === courseId);
      const isPaid = raw && raw.tier === 'paid';
      const unlockedByPayment = window.LearnSpacePayments && window.LearnSpacePayments.isCourseUnlocked(courseId);
      const enrolledLocal = window.LearnSpaceStudyPlan && window.LearnSpaceStudyPlan.isEnrolledLocal(courseId);
      if (isPaid && !unlockedByPayment && !enrolledLocal) {
        root.innerHTML = `
          <div class="editorial-card" style="max-width:680px;margin:2rem auto;text-align:center;">
            <span class="badge badge--paid">Course Locked</span>
            <h2 style="font-family:var(--font-display);margin:0.75rem 0 0.5rem;">Unlock ${esc(raw.title)} to Start Learning</h2>
            <p style="color:var(--ink-muted);margin:0 0 1.25rem;">This paid 90-Day Track (${window.LearnSpaceCoursesUI.formatINR(raw.price)}) stays locked until you complete the safe Demo UPI checkout.</p>
            <a href="./course.html?id=${encodeURIComponent(courseId)}" class="btn btn--primary btn--lg">Unlock Course (${window.LearnSpaceCoursesUI.formatINR(raw.price)}) →</a>
          </div>
        `;
        return;
      }
      state = fallback;
      isStaticFallback = true;
    }
    document.title = `Learn ${state.course.title} — LearnSpace`;
    const reqLessonPos = Number(new URLSearchParams(window.location.search).get('lesson') || 0);
    const byParam = reqLessonPos ? state.lessons.find((l) => Number(l.position) === reqLessonPos) : null;
    activeLessonId = (byParam && byParam.id) || state.continueLessonId || (state.lessons[0] && state.lessons[0].id);
    render();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    window.LearnSpaceMotion.initHeaderScroll();
    await window.LearnSpaceAuth.whenReady();
    await load();
  });
})();
