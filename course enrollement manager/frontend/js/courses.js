/* LearnSpace — Full 50-Course Catalogue Page (Hydrated from SQLite API) */

(function () {
  let courses = [];
  const state = {
    query: '',
    category: 'all',
    tier: 'all',
    priceRange: 'all',
    level: 'all',
    onlyNew: false
  };

  function getUniqueSorted(values) {
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }

  function populateFilters() {
    const catSelect = document.getElementById('filter-category');
    const lvlSelect = document.getElementById('filter-level');
    if (catSelect) {
      catSelect.innerHTML = '<option value="all">All Categories</option>';
      getUniqueSorted(courses.map((c) => c.category)).forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        catSelect.appendChild(opt);
      });
    }
    if (lvlSelect) {
      lvlSelect.innerHTML = '<option value="all">All Levels</option>';
      ['Beginner', 'Intermediate', 'Advanced', 'Certification Prep'].forEach((lvl) => {
        if (courses.some((c) => c.level === lvl)) {
          const opt = document.createElement('option');
          opt.value = lvl;
          opt.textContent = lvl;
          lvlSelect.appendChild(opt);
        }
      });
    }
  }

  function updateStats() {
    const freeCnt = courses.filter((c) => c.tier === 'free').length;
    const paidCnt = courses.filter((c) => c.tier === 'paid').length;
    const t = document.getElementById('stat-total');
    const f = document.getElementById('stat-free');
    const p = document.getElementById('stat-paid');
    if (t) t.textContent = String(courses.length);
    if (f) f.textContent = String(freeCnt);
    if (p) p.textContent = String(paidCnt);
  }

  function matchesPriceRange(course, range) {
    if (range === 'all') return true;
    if (range === 'free') return course.tier === 'free';
    if (range === 'paid') return course.tier === 'paid';
    if (course.tier === 'free') return false;
    if (range === '4999-6999') return course.price >= 4999 && course.price <= 6999;
    if (range === '7999-10999') return course.price >= 7999 && course.price <= 10999;
    if (range === '11999-14999') return course.price >= 11999 && course.price <= 14999;
    if (range === '14999-19999') return course.price >= 14999 && course.price <= 19999;
    return true;
  }

  function renderCatalog() {
    const grid = document.getElementById('catalog-courses-grid');
    const summary = document.getElementById('results-summary');
    const empty = document.getElementById('catalog-empty');
    if (!grid) return;

    const q = state.query.trim().toLowerCase();
    const list = courses.filter((c) => {
      if (state.tier !== 'all' && c.tier !== state.tier) return false;
      if (state.onlyNew && !c.isNew) return false;
      if (state.category !== 'all' && c.category !== state.category) return false;
      if (state.level !== 'all' && c.level !== state.level) return false;
      if (!matchesPriceRange(c, state.priceRange)) return false;
      if (q) {
        const hay = `${c.title} ${c.category} ${c.instructor} ${c.code} ${c.level} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    grid.innerHTML = '';
    if (summary) summary.textContent = `Showing ${list.length} of ${courses.length} courses`;
    if (!list.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    list.forEach((course, idx) => grid.appendChild(window.LearnSpaceCoursesUI.createCourseCard(course, idx, true)));
    window.LearnSpaceMotion.initTilt(grid);
  }

  function syncTierButtons() {
    document.querySelectorAll('[data-quick-filter]').forEach((btn) => {
      const k = btn.getAttribute('data-quick-filter');
      const active =
        (k === 'all' && state.tier === 'all' && !state.onlyNew) ||
        (k === 'free' && state.tier === 'free') ||
        (k === 'paid' && state.tier === 'paid') ||
        (k === 'new' && state.onlyNew);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function resetAll() {
    state.query = '';
    state.category = 'all';
    state.tier = 'all';
    state.priceRange = 'all';
    state.level = 'all';
    state.onlyNew = false;
    document.getElementById('search-courses').value = '';
    document.getElementById('filter-category').value = 'all';
    document.getElementById('filter-price').value = 'all';
    document.getElementById('filter-level').value = 'all';
    syncTierButtons();
    renderCatalog();
  }

  function bindControls() {
    document.getElementById('search-courses').addEventListener('input', (e) => {
      state.query = e.target.value;
      renderCatalog();
    });
    document.getElementById('filter-category').addEventListener('change', (e) => {
      state.category = e.target.value;
      renderCatalog();
    });
    document.getElementById('filter-price').addEventListener('change', (e) => {
      state.priceRange = e.target.value;
      state.tier = state.priceRange === 'free' ? 'free' : state.priceRange === 'paid' ? 'paid' : 'all';
      syncTierButtons();
      renderCatalog();
    });
    document.getElementById('filter-level').addEventListener('change', (e) => {
      state.level = e.target.value;
      renderCatalog();
    });
    document.querySelectorAll('[data-quick-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-quick-filter');
        const ps = document.getElementById('filter-price');
        if (k === 'new') {
          state.onlyNew = !state.onlyNew;
          if (state.onlyNew) state.tier = 'all';
        } else {
          state.onlyNew = false;
          state.tier = k;
          state.priceRange = k === 'all' ? 'all' : k;
          ps.value = state.priceRange;
        }
        syncTierButtons();
        renderCatalog();
      });
    });
    document.getElementById('reset-filters').addEventListener('click', resetAll);
    document.getElementById('empty-reset-btn').addEventListener('click', resetAll);
  }

  function applyParams() {
    const params = new URLSearchParams(window.location.search);
    const tier = params.get('tier');
    const q = params.get('q');
    if (tier === 'free' || tier === 'paid') {
      state.tier = tier;
      state.priceRange = tier;
      document.getElementById('filter-price').value = tier;
    }
    if (params.get('filter') === 'new') state.onlyNew = true;
    if (q) {
      state.query = q;
      document.getElementById('search-courses').value = q;
    }
    syncTierButtons();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    const toggle = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (toggle && drawer) {
      toggle.addEventListener('click', () => {
        const exp = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!exp));
        drawer.classList.toggle('is-open', !exp);
      });
    }
    window.LearnSpaceCoursesUI.bindCourseModalTriggers();
    window.LearnSpaceMotion.initHeaderScroll();
    await window.LearnSpaceAuth.whenReady();
    try {
      const data = await window.LearnSpaceAPI.get('/api/courses');
      courses = data.courses || [];
    } catch {
      courses = window.LEARNSPACE_COURSES || [];
    }
    populateFilters();
    updateStats();
    applyParams();
    bindControls();
    renderCatalog();
  });
})();
