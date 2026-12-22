/* LearnSpace — Automatic Certificate Renderer (No manual approval) */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);

  document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(window.location.search).get('id') || '';
    const root = document.getElementById('cert-app');
    const user = await window.LearnSpaceAuth.whenReady();
    if (!user) {
      window.location.href = `./login.html?next=${encodeURIComponent(`./certificate.html?id=${id}`)}`;
      return;
    }
    try {
      const data = await window.LearnSpaceAPI.get(`/api/certificates/${encodeURIComponent(id)}`);
      const cert = data.certificate;
      const dateStr = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      root.innerHTML = `
        <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;max-width:920px;margin:0 auto 1.5rem;">
          <a href="./dashboard.html?tab=certificates" class="btn">← Back to Dashboard</a>
          <button type="button" class="btn btn--primary" onclick="window.print()">Print / Save as PDF</button>
        </div>
        <article class="certificate-frame">
          <div class="certificate-inner">
            <span class="kicker kicker--accent">Certificate of Completion · Issued Automatically</span>
            <p style="margin:1.75rem 0 0;font-family:var(--font-mono);font-size:0.82rem;text-transform:uppercase;letter-spacing:0.12em;color:var(--ink-muted);">This certifies that</p>
            <h1 class="certificate-name">${esc(cert.studentName)}</h1>
            <p style="margin:1rem 0 0;font-size:1.05rem;color:var(--ink-muted);">has completed all required lessons and passed the final assessment for</p>
            <p class="certificate-course">${esc(cert.courseTitle)}</p>
            <div class="certificate-meta">
              <div><span>Certificate ID</span><strong>${esc(cert.id)}</strong></div>
              <div><span>Final Quiz Score</span><strong>${cert.quizScore}% (Pass ≥ 70%)</strong></div>
              <div><span>Issued On</span><strong>${esc(dateStr)}</strong></div>
            </div>
            <p style="margin:1.5rem 0 0;font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-muted);">Instructor: <strong>${esc(cert.instructorName)}</strong> · Verified by LearnSpace</p>
          </div>
        </article>
      `;
    } catch (err) {
      root.innerHTML = `<div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./dashboard.html" class="btn btn--primary">Back to Dashboard</a></div>`;
    }
  });
})();
