/* LearnSpace — Home Page Controller (Hydrated from SQLite API) */

(function () {
  let cachedFeatured = [];

  function renderFeaturedCourses(filter = 'all', immediateReveal = false) {
    const grid = document.getElementById('featured-courses-grid');
    if (!grid || !window.LearnSpaceCoursesUI) return;
    const list = filter === 'all' ? cachedFeatured : cachedFeatured.filter((c) => c.tier === filter);
    grid.innerHTML = '';
    list.forEach((course, index) => {
      grid.appendChild(window.LearnSpaceCoursesUI.createCourseCard(course, index, immediateReveal));
    });
    if (!immediateReveal) window.LearnSpaceMotion.initReveal(grid);
    window.LearnSpaceMotion.initTilt(grid);
  }

  async function loadFeatured() {
    try {
      const data = await window.LearnSpaceAPI.get('/api/courses?featured=true');
      cachedFeatured = data.courses || [];
    } catch {
      cachedFeatured = (window.LEARNSPACE_COURSES || []).filter((c) => c.featured);
    }
    renderFeaturedCourses('all');
  }

  function initCourseFilters() {
    const buttons = document.querySelectorAll('[data-course-filter]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-course-filter') || 'all';
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderFeaturedCourses(filter, true);
      });
    });
  }

  function initActiveNavSpy() {
    const links = Array.from(document.querySelectorAll('.nav-links .nav-link[href^="#"]'));
    if (!links.length) return;
    const pairs = links
      .map((l) => {
        const id = l.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        return target ? { link: l, id, target } : null;
      })
      .filter(Boolean);
    const setActive = (id) => links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${id}`));
    const update = () => {
      const y = window.scrollY + 140;
      let cur = 'top';
      pairs.forEach(({ id, target }) => {
        if (id !== 'top' && target.offsetTop <= y) cur = id;
      });
      setActive(cur);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initMobileDrawer() {
    const toggle = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;
    const close = () => {
      toggle.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
    };
    toggle.addEventListener('click', () => {
      const exp = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!exp));
      drawer.classList.toggle('is-open', !exp);
    });
    drawer.querySelectorAll('a, button').forEach((el) => el.addEventListener('click', close));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    initCourseFilters();
    initActiveNavSpy();
    initMobileDrawer();
    window.LearnSpaceCoursesUI.bindCourseModalTriggers();
    window.LearnSpaceMotion.initHeaderScroll();
    window.LearnSpaceMotion.initReveal(document);
    window.LearnSpaceMotion.initTilt(document);
    window.LearnSpaceMotion.initProgressBars();
    await window.LearnSpaceAuth.whenReady();
    await loadFeatured();
  });
})();
