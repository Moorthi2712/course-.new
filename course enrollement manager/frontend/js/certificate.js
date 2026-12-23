/* LearnSpace — Automatic Certificate Renderer (Supports 80% Lesson-Quiz & Backend Certificates) */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);

  function renderCertificate(root, cert) {
    const dateStr = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    root.innerHTML = `
      <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;max-width:920px;margin:0 auto 1.5rem;">
        <a href="${cert.courseId ? `./learn.html?course=${encodeURIComponent(cert.courseId)}` : './dashboard.html?tab=certificates'}" class="btn">← Back to Course</a>
        <button type="button" class="btn btn--primary" onclick="window.print()">Download / Print PDF Certificate</button>
      </div>
      <article class="certificate-frame">
        <div class="certificate-inner">
          <span class="kicker kicker--accent">Certificate of Completion · Issued Automatically</span>
          <p style="margin:1.75rem 0 0;font-family:var(--font-mono);font-size:0.82rem;text-transform:uppercase;letter-spacing:0.12em;color:var(--ink-muted);">This certifies that</p>
          <h1 class="certificate-name">${esc(cert.studentName)}</h1>
          <p style="margin:1rem 0 0;font-size:1.05rem;color:var(--ink-muted);">has successfully met the 80%+ completion requirement for</p>
          <p class="certificate-course">${esc(cert.courseTitle)}</p>
          <div class="certificate-meta">
            <div><span>Certificate ID</span><strong>${esc(cert.id)}</strong></div>
            <div><span>Quiz Average / Progress</span><strong>${cert.quizScore}% Avg · ${cert.progressPct || 100}% Done</strong></div>
            <div><span>Completion Date</span><strong>${esc(dateStr)}</strong></div>
          </div>
          <p style="margin:1.5rem 0 0;font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-muted);">Instructor: <strong>${esc(cert.instructorName)}</strong> · Verified by LearnSpace</p>
        </div>
      </article>
    `;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || '';
    const courseId = params.get('course') || '';
    const root = document.getElementById('cert-app');
    const user = await window.LearnSpaceAuth.whenReady();

    // Path 1: Course-based automatic certificate (80%+ lesson quizzes in localStorage)
    if (courseId) {
      const course = (window.LEARNSPACE_COURSES || []).find((c) => c.id === courseId);
      if (!course) {
        root.innerHTML = `<div class="editorial-card"><h2>Course not found.</h2><a href="./courses.html" class="btn btn--primary">Browse Courses</a></div>`;
        return;
      }
      const lq = window.LearnSpaceLessonQuizzes;
      const stats = lq.getCourseStats(courseId, 4);
      if (!stats.certificateUnlocked) {
        root.innerHTML = `
          <div class="editorial-card" style="max-width:680px;margin:2rem auto;text-align:center;">
            <span class="badge badge--paid">Certificate Locked</span>
            <h2 style="font-family:var(--font-display);margin:0.75rem 0 0.5rem;">Complete 80% of the course to unlock your certificate</h2>
            <p style="color:var(--ink-muted);margin:0 0 1.25rem;">Current progress for <strong>${esc(course.title)}</strong>: <strong>${stats.progressPct}%</strong> (${stats.completedCount}/${stats.totalLessons} lessons completed).</p>
            <a href="./learn.html?course=${encodeURIComponent(courseId)}" class="btn btn--primary">Continue Learning →</a>
          </div>
        `;
        return;
      }
      const studentName = (user && user.fullName) || 'LearnSpace Student';
      renderCertificate(root, {
        id: lq.makeCertId(courseId),
        courseId,
        studentName,
        courseTitle: course.title,
        instructorName: course.instructor,
        quizScore: stats.avgQuizScore,
        progressPct: stats.progressPct,
        issuedAt: stats.completedAt || new Date().toISOString()
      });
      return;
    }

    // Path 2: Backend certificate ID lookup
    if (!user) {
      window.location.href = `./login.html?next=${encodeURIComponent(`./certificate.html?id=${id}`)}`;
      return;
    }
    try {
      const data = await window.LearnSpaceAPI.get(`/api/certificates/${encodeURIComponent(id)}`);
      renderCertificate(root, { ...data.certificate, progressPct: 100 });
    } catch (err) {
      root.innerHTML = `<div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./dashboard.html" class="btn btn--primary">Back to Dashboard</a></div>`;
    }
  });
})();
