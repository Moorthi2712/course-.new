/* LearnSpace — Instructor Profile Page Controller */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    window.LearnSpaceCoursesUI.bindCourseModalTriggers();
    await window.LearnSpaceAuth.whenReady();

    const id = new URLSearchParams(window.location.search).get('id') || '';
    const root = document.getElementById('instructor-app');
    if (!id) {
      root.innerHTML = `<div class="page-main"><div class="container"><div class="editorial-card"><h2>Instructor not specified.</h2><a href="./courses.html" class="btn btn--primary">Browse Courses</a></div></div></div>`;
      return;
    }

    try {
      const data = await window.LearnSpaceAPI.get(`/api/instructors/${encodeURIComponent(id)}`);
      const inst = data.instructor;
      const courses = data.courses || [];
      document.title = `${inst.name} — Instructor — LearnSpace`;
      const ratingLabel =
        inst.avgRating !== null ? `★ ${inst.avgRating.toFixed(1)} (${inst.reviewCount} review${inst.reviewCount === 1 ? '' : 's'})` : 'Verified Instructor';

      root.innerHTML = `
        <section class="page-hero">
          <div class="container" style="display:flex;flex-wrap:wrap;gap:2rem;align-items:center;">
            <div class="instructor-avatar instructor-avatar--lg ${inst.accentTheme === 'dark' ? 'instructor-avatar--dark' : ''}">${esc(inst.initials)}</div>
            <div style="flex:1;min-width:260px;">
              <span class="kicker kicker--dark">LearnSpace Faculty</span>
              <h1 style="margin:0.65rem 0 0.35rem;font-family:var(--font-display);font-size:clamp(2rem,4vw,3rem);">${esc(inst.name)}</h1>
              <p style="margin:0 0 0.75rem;font-size:1.08rem;color:var(--accent);font-weight:700;">${esc(inst.title)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:1rem;font-family:var(--font-mono);font-size:0.8rem;color:rgba(255,255,255,0.82);">
                <span>${esc(inst.experience)}</span>
                <span>•</span>
                <span>${esc(ratingLabel)}</span>
                <span>•</span>
                <span>${courses.length} Course${courses.length === 1 ? '' : 's'}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="page-main">
          <div class="container" style="display:grid;gap:2.5rem;">
            <div class="editorial-card" style="display:grid;gap:0.85rem;max-width:860px;">
              <h2 style="margin:0;font-family:var(--font-display);">About &amp; Expertise</h2>
              <p style="margin:0;color:var(--ink-soft);line-height:1.7;">${esc(inst.bio)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
                ${inst.expertise.split('·').map((tag) => `<span class="badge badge--free">${esc(tag.trim())}</span>`).join('')}
              </div>
            </div>

            <div>
              <h2 style="margin:0 0 1.25rem;font-family:var(--font-display);font-size:1.75rem;">Courses Taught by ${esc(inst.name)}</h2>
              <div id="inst-courses-grid" class="courses-grid"></div>
            </div>
          </div>
        </section>
      `;

      const grid = document.getElementById('inst-courses-grid');
      courses.forEach((c, idx) => grid.appendChild(window.LearnSpaceCoursesUI.createCourseCard(c, idx, true)));
      window.LearnSpaceMotion.initTilt(grid);
    } catch (err) {
      root.innerHTML = `<div class="page-main"><div class="container"><div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./courses.html" class="btn btn--primary">Back to Courses</a></div></div></div>`;
    }
  });
})();
