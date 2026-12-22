/* LearnSpace — MCQ Quiz System (70% Pass Mark, Retakes & Auto Certificate) */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);
  const courseId = new URLSearchParams(window.location.search).get('course') || '';
  let data = null;
  let lastResult = null;

  function renderQuiz() {
    const root = document.getElementById('quiz-app');
    const prog = data.progress;

    const historyHtml = data.attempts.length
      ? `<div class="editorial-card" style="margin-top:1.5rem;"><h3 style="margin:0 0 0.75rem;font-family:var(--font-display);">Previous Attempts</h3><div class="table-wrap"><table class="data-table" style="min-width:420px;"><thead><tr><th>Score</th><th>Result</th><th>Correct</th><th>Date</th></tr></thead><tbody>${data.attempts
          .map(
            (a) =>
              `<tr><td><strong>${a.scorePct}%</strong></td><td><span class="badge ${a.passed ? 'badge--free' : 'badge--paid'}">${a.passed ? 'PASS' : 'FAIL'}</span></td><td>${a.correctCount}/${a.totalCount}</td><td>${new Date(a.attemptedAt).toLocaleString('en-IN')}</td></tr>`
          )
          .join('')}</tbody></table></div></div>`
      : '';

    if (lastResult) {
      root.innerHTML = `
        <div class="quiz-result-banner ${lastResult.passed ? 'quiz-result-banner--pass' : 'quiz-result-banner--fail'}">
          <div>
            <span class="kicker">${lastResult.passed ? 'Passed' : 'Did Not Pass'}</span>
            <h1 style="margin:0.5rem 0 0.25rem;font-family:var(--font-display);font-size:2.4rem;">${lastResult.scorePct}% (${lastResult.correctCount}/${lastResult.totalCount})</h1>
            <p style="margin:0;font-weight:600;">Minimum passing mark: ${lastResult.passMark}% · ${lastResult.passed ? 'Great job!' : 'Review your answers below and retake anytime.'}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
            ${lastResult.certificateIssued ? `<a href="./certificate.html?id=${encodeURIComponent(lastResult.certificateIssued)}" class="btn btn--dark btn--lg">View Automatic Certificate →</a>` : ''}
            ${!lastResult.passed ? `<button type="button" id="retake-quiz-btn" class="btn btn--dark">Retake Quiz</button>` : `<button type="button" id="retake-quiz-btn" class="btn">Retake for Higher Score</button>`}
            <a href="./learn.html?course=${encodeURIComponent(courseId)}" class="btn">Back to Lessons</a>
          </div>
        </div>
        ${!lastResult.progress.allLessonsDone && lastResult.passed ? `<div class="editorial-card" style="margin-bottom:1.25rem;background:var(--accent-soft);"><strong>Almost done!</strong> Complete all remaining lessons in <a href="./learn.html?course=${encodeURIComponent(courseId)}" style="text-decoration:underline;font-weight:700;">${esc(data.course.title)}</a> to trigger automatic certificate generation.</div>` : ''}
        <h2 style="font-family:var(--font-display);">Answer Breakdown</h2>
        ${lastResult.breakdown
          .map(
            (b) => `
          <div class="breakdown-card ${b.isCorrect ? 'breakdown-card--ok' : 'breakdown-card--bad'}">
            <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-bottom:0.4rem;">
              <strong>Q${b.position}. ${esc(b.question)}</strong>
              <span class="badge ${b.isCorrect ? 'badge--free' : 'badge--paid'}">${b.isCorrect ? 'Correct' : 'Incorrect'}</span>
            </div>
            <p style="margin:0.2rem 0;font-size:0.9rem;">Your answer: <strong>${esc(b.options[b.selectedIndex])}</strong></p>
            ${b.isCorrect ? '' : `<p style="margin:0.2rem 0;font-size:0.9rem;">Correct answer: <strong>${esc(b.options[b.correctIndex])}</strong></p>`}
            <p style="margin:0.35rem 0 0;font-size:0.84rem;color:var(--ink-muted);">${esc(b.explanation)}</p>
          </div>
        `
          )
          .join('')}
        ${historyHtml}
      `;
      document.getElementById('retake-quiz-btn').addEventListener('click', () => {
        lastResult = null;
        renderQuiz();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      return;
    }

    root.innerHTML = `
      <nav class="breadcrumb"><a href="./dashboard.html">Dashboard</a> <span>/</span> <a href="./learn.html?course=${encodeURIComponent(courseId)}">${esc(data.course.title)}</a> <span>/</span> <span>Final Quiz</span></nav>
      <div class="editorial-card" style="margin-bottom:1.5rem;background:var(--accent);">
        <h1 style="margin:0 0 0.35rem;font-family:var(--font-display);font-size:2rem;">${esc(data.course.title)} — Final Quiz</h1>
        <p style="margin:0;font-weight:600;">${data.questions.length} multiple-choice questions · Passing mark: <strong>${data.passMark}%</strong> · Unlimited retakes</p>
        ${prog.certificateId ? `<div style="margin-top:0.85rem;"><a href="./certificate.html?id=${encodeURIComponent(prog.certificateId)}" class="btn btn--dark btn--sm">View Issued Certificate →</a></div>` : ''}
      </div>

      <form id="quiz-form">
        ${data.questions
          .map(
            (q) => `
          <div class="quiz-question">
            <h3>Q${q.position}. ${esc(q.question)}</h3>
            <div class="quiz-options">
              ${q.options
                .map(
                  (opt, idx) => `
                <label class="quiz-option">
                  <input type="radio" name="q_${q.id}" value="${idx}" required />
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
        <button type="submit" id="submit-quiz-btn" class="btn btn--primary btn--lg">Submit Quiz &amp; Calculate Score →</button>
      </form>
      ${historyHtml}
    `;

    document.getElementById('quiz-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const answers = {};
      for (const q of data.questions) {
        const checked = e.target.querySelector(`input[name="q_${q.id}"]:checked`);
        if (!checked) {
          window.LearnSpaceMotion.showToast('Incomplete Quiz', `Please answer question ${q.position}.`);
          return;
        }
        answers[String(q.id)] = Number(checked.value);
      }
      const btn = document.getElementById('submit-quiz-btn');
      btn.disabled = true;
      btn.textContent = 'Grading quiz...';
      try {
        lastResult = await window.LearnSpaceAPI.post(`/api/quiz/${encodeURIComponent(courseId)}/submit`, { answers });
        await window.LearnSpaceAuth.refreshSession();
        data = await window.LearnSpaceAPI.get(`/api/quiz/${encodeURIComponent(courseId)}`);
        renderQuiz();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        window.LearnSpaceMotion.showToast('Quiz Error', err.message);
        btn.disabled = false;
        btn.textContent = 'Submit Quiz & Calculate Score →';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    const user = await window.LearnSpaceAuth.whenReady();
    if (!user || user.role !== 'student') {
      window.location.href = `./login.html?next=${encodeURIComponent(`./quiz.html?course=${courseId}`)}`;
      return;
    }
    try {
      data = await window.LearnSpaceAPI.get(`/api/quiz/${encodeURIComponent(courseId)}`);
      document.title = `Quiz: ${data.course.title} — LearnSpace`;
      renderQuiz();
    } catch (err) {
      document.getElementById('quiz-app').innerHTML = `<div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./dashboard.html" class="btn btn--primary">Back to Dashboard</a></div>`;
    }
  });
})();
