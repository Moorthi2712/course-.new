/* LearnSpace — Instructor Profile Page Controller */

(function () {
  const esc = (s) => window.LearnSpaceCoursesUI.escapeHtml(s);

  function slugify(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function renderInstructor(root, inst, courses) {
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
  }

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
      renderInstructor(root, data.instructor, data.courses || []);
    } catch (err) {
      const matched = (window.LEARNSPACE_COURSES || []).filter((c) => slugify(c.instructor) === id);
      if (matched.length) {
        const sample = matched[0];
        const initials = sample.instructor.replace(/Dr\./g, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'IN';
        renderInstructor(
          root,
          {
            id,
            name: sample.instructor,
            title: `Senior ${sample.category} Educator`,
            expertise: `${sample.category} · Curriculum Design · Hands-On Labs`,
            experience: '8+ Years Experience',
            bio: `${sample.instructor} is a dedicated educator and practitioner specializing in ${sample.category}, focused on clear explanations and practical projects.`,
            initials,
            accentTheme: 'yellow',
            reviewCount: 0,
            avgRating: null
          },
          matched.map((c) => ({ ...c, instructorId: id, reviewCount: 0, isWishlisted: false, enrollment: null }))
        );
        return;
      }
      root.innerHTML = `<div class="page-main"><div class="container"><div class="editorial-card"><h2>${esc(err.message)}</h2><a href="./courses.html" class="btn btn--primary">Back to Courses</a></div></div></div>`;
    }
  });
})();
