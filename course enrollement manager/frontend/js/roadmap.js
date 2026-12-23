/* LearnSpace — Visual 50-Course Learning Roadmap & "Recommended Next Course" Helper
 * Organizes all 50 courses in logical Beginner → Core → Intermediate → Advanced/Specialization order
 * with live status synced from localStorage (lesson quizzes & 90-day study plan).
 */

window.LearnSpaceRoadmap = (function () {
  const STAGES = [
    {
      id: 1,
      code: 'STEP 01',
      title: 'Fundamentals & Starting Courses',
      subtitle: 'Zero prior experience required — pick your launchpad here and build core fluency.'
    },
    {
      id: 2,
      code: 'STEP 02',
      title: 'Core Skills & Essential Tools',
      subtitle: 'Master version control, SQL, Linux, UI/UX, and foundational engineering habits.'
    },
    {
      id: 3,
      code: 'STEP 03',
      title: 'Intermediate Engineering',
      subtitle: 'Build real APIs, modern frontend frameworks, mobile apps, and ML pipelines.'
    },
    {
      id: 4,
      code: 'STEP 04',
      title: 'Advanced & Specialization',
      subtitle: 'Architect production systems, deep AI models, big data, and cloud certifications.'
    }
  ];

  // Exact logical sequence across ALL 50 existing courses
  const SEQUENCE = [
    // STEP 01 — Fundamentals & Starting Courses
    { id: 'python-programming', stage: 1, tracks: ['core', 'ai'], note: 'Recommended starting point — clearest syntax for first-time coders.' },
    { id: 'web-development', stage: 1, tracks: ['fullstack'], note: 'Build your first interactive web page from scratch.' },
    { id: 'html-css-responsive-design', stage: 1, tracks: ['fullstack'], note: 'Deepen responsive layouts, Flexbox, and CSS Grid mastery.' },
    { id: 'javascript-essentials', stage: 1, tracks: ['fullstack', 'mobile'], note: 'Core programming language of modern web and mobile apps.' },
    { id: 'c-programming-fundamentals', stage: 1, tracks: ['core'], note: 'Understand memory, pointers, and how software runs close to hardware.' },
    { id: 'statistics-for-data-science', stage: 1, tracks: ['ai'], note: 'Essential probability and stats foundation for AI and analytics.' },
    { id: 'database-management', stage: 1, tracks: ['fullstack', 'ai'], note: 'Learn how relational tables, keys, and normalization store app data.' },
    { id: 'sql-for-analytics', stage: 1, tracks: ['ai', 'fullstack'], note: 'Query, filter, join, and aggregate real datasets confidently.' },

    // STEP 02 — Core Skills & Essential Tools
    { id: 'git-github-workflow', stage: 2, tracks: ['core', 'fullstack', 'cloud'], note: 'Collaborate safely with branches, pull requests, and version history.' },
    { id: 'linux-system-essentials', stage: 2, tracks: ['cloud', 'core'], note: 'Command-line mastery used on virtually every cloud server.' },
    { id: 'computer-networks-core', stage: 2, tracks: ['cloud'], note: 'Understand HTTP, DNS, TCP/IP, and how services communicate.' },
    { id: 'cybersecurity-basics', stage: 2, tracks: ['cloud'], note: 'Build security-first instincts against common web & network threats.' },
    { id: 'ui-ux-design-systems', stage: 2, tracks: ['fullstack'], note: 'Design accessible, clean interfaces and reusable component tokens.' },
    { id: 'software-testing-qa', stage: 2, tracks: ['fullstack', 'core'], note: 'Ship reliable apps with unit tests, integration checks, and QA flows.' },
    { id: 'power-bi-analytics', stage: 2, tracks: ['ai'], note: 'Turn clean datasets into executive-ready visual dashboards.' },
    { id: 'agile-scrum-management', stage: 2, tracks: ['core'], note: 'Run structured sprints, backlogs, and team delivery smoothly.' },

    // STEP 03 — Intermediate Engineering
    { id: 'cpp-object-oriented', stage: 3, tracks: ['core'], note: 'Apply OOP, classes, STL, and high-performance software design.' },
    { id: 'java-development', stage: 3, tracks: ['core'], note: 'Enterprise-grade OOP, collections, and backend foundations.' },
    { id: 'react-frontend-development', stage: 3, tracks: ['fullstack'], note: 'Build dynamic component-driven single-page web applications.' },
    { id: 'typescript-masterclass', stage: 3, tracks: ['fullstack'], note: 'Add static type safety to scale large JavaScript codebases.' },
    { id: 'angular-development', stage: 3, tracks: ['fullstack'], note: 'Enterprise TypeScript SPA framework with RxJS and structured modules.' },
    { id: 'nodejs-express-apis', stage: 3, tracks: ['fullstack'], note: 'Create fast REST APIs, middleware, and auth backends in JS.' },
    { id: 'django-web-backend', stage: 3, tracks: ['fullstack', 'ai'], note: 'Ship secure database-backed web backends quickly with Python.' },
    { id: 'mongodb-nosql-mastery', stage: 3, tracks: ['fullstack'], note: 'Model flexible document data for high-growth web backends.' },
    { id: 'rest-graphql-api-design', stage: 3, tracks: ['fullstack'], note: 'Design clean, versioned, predictable API contracts for clients.' },
    { id: 'android-app-development-kotlin', stage: 3, tracks: ['mobile'], note: 'Build native Android apps using modern Kotlin and Jetpack patterns.' },
    { id: 'flutter-mobile-app-development', stage: 3, tracks: ['mobile'], note: 'Ship iOS & Android apps from one expressive Dart codebase.' },
    { id: 'react-native-development', stage: 3, tracks: ['mobile', 'fullstack'], note: 'Reuse React skills to build cross-platform native mobile apps.' },
    { id: 'python-data-science', stage: 3, tracks: ['ai'], note: 'Analyze and visualize real datasets using NumPy, Pandas, and Matplotlib.' },
    { id: 'machine-learning-foundations', stage: 3, tracks: ['ai'], note: 'Train, evaluate, and tune supervised & unsupervised ML models.' },
    { id: 'generative-ai-prompt-engineering', stage: 3, tracks: ['ai'], note: 'Build reliable LLM workflows, RAG patterns, and structured prompts.' },
    { id: 'advanced-excel-with-vba', stage: 3, tracks: ['ai'], note: 'Automate complex business models and reporting spreadsheets.' },
    { id: 'tableau-data-visualization', stage: 3, tracks: ['ai'], note: 'Tell compelling data stories with interactive BI dashboards.' },
    { id: 'cloud-computing', stage: 3, tracks: ['cloud'], note: 'Deploy compute, storage, IAM, and managed services in the cloud.' },

    // STEP 04 — Advanced & Specialization
    { id: 'data-structures-algorithms', stage: 4, tracks: ['core'], note: 'Crack technical interviews and write optimal O(log n) / O(n) code.' },
    { id: 'full-stack-development', stage: 4, tracks: ['fullstack'], note: 'Unite frontend, APIs, auth, databases, and cloud deployment.' },
    { id: 'nextjs-production-apps', stage: 4, tracks: ['fullstack'], note: 'Production SSR, routing, caching, and full-stack React delivery.' },
    { id: 'system-design-fundamentals', stage: 4, tracks: ['fullstack', 'cloud'], note: 'Architect scalable, fault-tolerant distributed services.' },
    { id: 'advanced-java-programming', stage: 4, tracks: ['core'], note: 'Master concurrency, JVM internals, streams, and design patterns.' },
    { id: 'spring-boot-development', stage: 4, tracks: ['core', 'fullstack'], note: 'Build production microservices with Spring Boot and REST APIs.' },
    { id: 'advanced-python-and-automation', stage: 4, tracks: ['core', 'ai'], note: 'Automate pipelines, scraping, APIs, and async workflows in Python.' },
    { id: 'deep-learning', stage: 4, tracks: ['ai'], note: 'Design and train neural networks with PyTorch & backpropagation.' },
    { id: 'natural-language-processing', stage: 4, tracks: ['ai'], note: 'Build transformers, text classifiers, embeddings, and chat pipelines.' },
    { id: 'computer-vision', stage: 4, tracks: ['ai'], note: 'Solve image classification, detection, and visual AI problems.' },
    { id: 'advanced-machine-learning', stage: 4, tracks: ['ai'], note: 'Ensembles, hyperparameter tuning, MLOps, and deployment rigor.' },
    { id: 'big-data-analytics-apache-spark', stage: 4, tracks: ['ai', 'cloud'], note: 'Process massive distributed datasets at scale using Spark.' },
    { id: 'aws-solutions-architect', stage: 4, tracks: ['cloud'], note: 'Certification prep for resilient, cost-efficient AWS architectures.' },
    { id: 'microsoft-azure-administration', stage: 4, tracks: ['cloud'], note: 'Certification prep for Azure identities, networking, and compute.' },
    { id: 'devops-docker-kubernetes', stage: 4, tracks: ['cloud'], note: 'Containerize, orchestrate, and automate CI/CD cloud deployments.' },
    { id: 'ethical-hacking-fundamentals', stage: 4, tracks: ['cloud'], note: 'Certification prep in penetration testing & defensive auditing.' }
  ];

  const TRACK_FILTERS = [
    { key: 'all', label: 'All 50 Courses' },
    { key: 'fullstack', label: 'Full Stack Web' },
    { key: 'ai', label: 'AI & Data Science' },
    { key: 'cloud', label: 'Cloud & Security' },
    { key: 'mobile', label: 'Mobile Dev' },
    { key: 'core', label: 'Programming Core' }
  ];

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getCourseStatus(courseId) {
    let quizPct = 0;
    let planPct = 0;
    if (window.LearnSpaceLessonQuizzes && window.LearnSpaceLessonQuizzes.getCourseStats) {
      const qs = window.LearnSpaceLessonQuizzes.getCourseStats(courseId, 4);
      quizPct = Number(qs.progressPct || 0);
    }
    if (window.LearnSpaceStudyPlan && window.LearnSpaceStudyPlan.getProgress) {
      const sp = window.LearnSpaceStudyPlan.getProgress(courseId, null);
      planPct = Number(sp.progressPct || 0);
    }
    const pct = Math.max(quizPct, planPct);
    if (pct >= 100) return { state: 'completed', pct: 100, label: 'Completed ✓' };
    if (pct > 0) return { state: 'progress', pct, label: `In Progress (${pct}%)` };
    return { state: 'pending', pct: 0, label: 'Not Started' };
  }

  function getOrderedList(track = 'all') {
    const catalog = window.LEARNSPACE_COURSES || [];
    const byId = new Map(catalog.map((c) => [c.id, c]));
    return SEQUENCE.filter((item) => track === 'all' || item.tracks.includes(track))
      .map((item, idx) => {
        const course = byId.get(item.id);
        if (!course) return null;
        return {
          ...item,
          stepNum: idx + 1,
          course,
          status: getCourseStatus(item.id)
        };
      })
      .filter(Boolean);
  }

  function getRecommendedNextCourse(currentCourseId = '') {
    const list = getOrderedList('all');
    if (!list.length) return null;
    if (currentCourseId) {
      const curIdx = list.findIndex((i) => i.id === currentCourseId);
      if (curIdx !== -1) {
        // First uncompleted course after the current one
        for (let i = curIdx + 1; i < list.length; i++) {
          if (list[i].status.state !== 'completed') return list[i];
        }
      }
    }
    return list.find((i) => i.status.state !== 'completed') || list[0];
  }

  function renderNextCourseCard(container, currentCourseId = '') {
    if (!container) return;
    const next = getRecommendedNextCourse(currentCourseId);
    if (!next) {
      container.innerHTML = '';
      return;
    }
    const badgeText =
      next.status.state === 'progress'
        ? `Continue · ${next.status.pct}%`
        : next.stepNum === 1
        ? 'Start Here'
        : `Next Up · Step ${String(next.stepNum).padStart(2, '0')}`;
    const btnText = next.status.state === 'progress' ? 'Continue Course →' : 'Open Next Course →';
    const href =
      next.status.state === 'progress'
        ? `./learn.html?course=${encodeURIComponent(next.id)}`
        : `./course.html?id=${encodeURIComponent(next.id)}`;

    container.innerHTML = `
      <aside class="next-course-card" aria-label="Recommended next course">
        <div class="next-course-card__info">
          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.35rem;">
            <span class="roadmap-status-badge is-next">${esc(badgeText)}</span>
            <span class="badge badge--cat">${esc(next.course.level)}</span>
            <span class="badge badge--cat">90-Day Track</span>
          </div>
          <h3 style="margin:0;font-family:var(--font-display);font-size:1.25rem;">Recommended Next: ${esc(next.course.title)}</h3>
          <p style="margin:0.25rem 0 0;font-size:0.88rem;color:var(--ink-muted);">${esc(next.note)}</p>
        </div>
        <div class="next-course-card__actions">
          <a href="${href}" class="btn btn--primary btn--sm">${btnText}</a>
          <a href="./roadmap.html" class="btn btn--sm">Full Roadmap</a>
        </div>
      </aside>
    `;
  }

  function renderRoadmapPage() {
    const root = document.getElementById('roadmap-app');
    if (!root) return;

    let activeTrack = new URLSearchParams(window.location.search).get('track') || 'all';
    if (!TRACK_FILTERS.some((f) => f.key === activeTrack)) activeTrack = 'all';

    function draw() {
      const items = getOrderedList(activeTrack);
      const completedCount = items.filter((i) => i.status.state === 'completed').length;
      const overallPct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

      // Determine the single "Start Here" / "Next Up" target node in this view
      const firstUncompleted = items.find((i) => i.status.state !== 'completed');

      const filtersHtml = TRACK_FILTERS.map(
        (f) => `<button type="button" class="filter-pill ${f.key === activeTrack ? 'is-active' : ''}" data-roadmap-track="${f.key}">${esc(f.label)}</button>`
      ).join('');

      const stagesHtml = STAGES.map((stage) => {
        const nodes = items.filter((i) => i.stage === stage.id);
        if (!nodes.length) return '';

        const nodesHtml = nodes
          .map((item, idx) => {
            const isStart = firstUncompleted && item.id === firstUncompleted.id && completedCount === 0 && item.status.state === 'pending';
            const isNext = firstUncompleted && item.id === firstUncompleted.id && !isStart && item.status.state === 'pending';
            let statusCls = '';
            let statusTxt = item.status.label;
            if (item.status.state === 'completed') {
              statusCls = 'is-completed';
              statusTxt = 'Completed ✓';
            } else if (item.status.state === 'progress') {
              statusCls = 'is-progress';
              statusTxt = `In Progress (${item.status.pct}%)`;
            } else if (isStart) {
              statusCls = 'is-start';
              statusTxt = 'Start Here';
            } else if (isNext) {
              statusCls = 'is-next';
              statusTxt = 'Next Up';
            }

            const btnHref = item.status.state === 'progress'
              ? `./learn.html?course=${encodeURIComponent(item.id)}`
              : `./course.html?id=${encodeURIComponent(item.id)}`;
            const btnLabel = item.status.state === 'completed'
              ? 'Review Course →'
              : item.status.state === 'progress'
              ? 'Continue →'
              : isStart
              ? 'Start Course →'
              : 'Open Course →';

            const showArrow = idx < nodes.length - 1;
            return `
              <div class="roadmap-step-wrap">
                <article class="roadmap-node ${statusCls}">
                  <div class="roadmap-node__top">
                    <span class="roadmap-num">${String(item.stepNum).padStart(2, '0')}</span>
                    <span class="roadmap-status-badge ${statusCls}">${esc(statusTxt)}</span>
                  </div>
                  <h3 class="roadmap-node__title">${esc(item.course.title)}</h3>
                  <div class="roadmap-node__meta">
                    <span class="badge badge--cat">${esc(item.course.level)}</span>
                    <span class="badge badge--cat">90-Day Track</span>
                    <span class="badge ${item.course.tier === 'free' ? 'badge--free' : 'badge--paid'}">${item.course.tier === 'free' ? 'Free' : `₹${Number(item.course.price).toLocaleString('en-IN')}`}</span>
                  </div>
                  <p class="roadmap-node__note">${esc(item.note)}</p>
                  ${item.status.state === 'progress' || item.status.state === 'completed' ? `
                    <div class="progress-bar" style="height:6px;margin-top:0.2rem;">
                      <div class="progress-bar__fill" style="width:${item.status.pct}%;background:${item.status.state === 'completed' ? '#16a34a' : '#FFD600'};"></div>
                    </div>
                  ` : ''}
                  <a href="${btnHref}" class="btn btn--sm ${isStart || isNext ? 'btn--primary' : ''}" style="margin-top:auto;">${btnLabel}</a>
                </article>
                ${showArrow ? '<div class="roadmap-connector" aria-hidden="true"><span>→</span></div>' : ''}
              </div>
            `;
          })
          .join('');

        return `
          <section class="roadmap-stage" aria-labelledby="stage-head-${stage.id}">
            <div class="roadmap-stage-head">
              <div>
                <span class="kicker kicker--dark">${esc(stage.code)}</span>
                <h2 id="stage-head-${stage.id}">${esc(stage.title)}</h2>
                <p>${esc(stage.subtitle)}</p>
              </div>
              <span class="roadmap-stage-count">${nodes.length} course${nodes.length === 1 ? '' : 's'}</span>
            </div>
            <div class="roadmap-flow">${nodesHtml}</div>
          </section>
        `;
      }).join('');

      root.innerHTML = `
        <div class="roadmap-summary-bar">
          <div>
            <span class="kicker">Roadmap Progress</span>
            <h3>${completedCount} / ${items.length} Courses Completed (${overallPct}%)</h3>
          </div>
          <div style="min-width:180px;flex:1;max-width:300px;">
            <div class="progress-bar" style="height:12px;background:#FFFFFF;"><div class="progress-bar__fill" style="width:${overallPct}%;background:#111111;"></div></div>
          </div>
        </div>

        <div class="roadmap-filters" role="group" aria-label="Filter learning path">
          ${filtersHtml}
        </div>

        <div class="roadmap-stages">${stagesHtml}</div>
      `;

      root.querySelectorAll('[data-roadmap-track]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTrack = btn.getAttribute('data-roadmap-track');
          draw();
        });
      });
    }

    draw();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!document.getElementById('roadmap-app')) return;
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
    if (window.LearnSpaceMotion && window.LearnSpaceMotion.initHeaderScroll) {
      window.LearnSpaceMotion.initHeaderScroll();
    }
    if (window.LearnSpaceAuth && window.LearnSpaceAuth.whenReady) {
      await window.LearnSpaceAuth.whenReady();
    }
    renderRoadmapPage();
  });

  return {
    STAGES,
    SEQUENCE,
    getCourseStatus,
    getOrderedList,
    getRecommendedNextCourse,
    renderNextCourseCard,
    renderRoadmapPage
  };
})();
