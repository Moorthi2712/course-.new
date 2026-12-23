/* LearnSpace — Complete Structured Lesson Content, Reading Materials & Video Embeds
 * Provides rich objectives, notes, code examples, key takeaways, and public YouTube tutorial
 * embeds (with clean offline fallback cards) for every lesson and 90-day phase across all 50 courses.
 */

window.LearnSpaceLessonContent = (function () {
  const VIDEO_LIBRARY = {
    html: { id: 'kUMe1FH4CHE', title: 'HTML Full Course — Build a Website Tutorial', channel: 'freeCodeCamp.org', duration: '4h 07m' },
    css: { id: 'yfoY53QXEnI', title: 'CSS Crash Course For Absolute Beginners', channel: 'Traversy Media', duration: '1h 25m' },
    js: { id: 'PkZNo7MFNFg', title: 'Learn JavaScript — Full Course for Beginners', channel: 'freeCodeCamp.org', duration: '3h 26m' },
    webproj: { id: 'mU6anWqZJcc', title: 'Learn HTML5 and CSS3 From Scratch — Full Course', channel: 'freeCodeCamp.org', duration: '11h 30m' },
    python: { id: 'rfscVS0vtbw', title: 'Learn Python — Full Course for Beginners', channel: 'freeCodeCamp.org', duration: '4h 26m' },
    pyoop: { id: 'Ej_02ICOIgs', title: 'Object Oriented Programming with Python', channel: 'freeCodeCamp.org', duration: '2h 12m' },
    pyproj: { id: '8ext9G7xspg', title: '12 Beginner Python Projects — Coding Course', channel: 'freeCodeCamp.org', duration: '3h 01m' },
    java: { id: 'A74TOX803D0', title: 'Java Programming for Beginners — Full Course', channel: 'freeCodeCamp.org', duration: '4h 01m' },
    spring: { id: '9SGDpanrc8U', title: 'Spring Boot Tutorial for Beginners', channel: 'freeCodeCamp.org', duration: '2h 06m' },
    react: { id: 'bMknfKXIFA8', title: 'React Course — Beginner’s Tutorial', channel: 'freeCodeCamp.org', duration: '11h 55m' },
    node: { id: 'Oe421EPjeBE', title: 'Node.js and Express.js — Full Course', channel: 'freeCodeCamp.org', duration: '8h 16m' },
    ts: { id: '30LWjhZzg50', title: 'Learn TypeScript — Full Tutorial', channel: 'freeCodeCamp.org', duration: '5h 02m' },
    angular: { id: '3qBXWUpoPHo', title: 'Angular for Beginners Course', channel: 'freeCodeCamp.org', duration: '17h 50m' },
    sql: { id: 'HXV3zeQKqGY', title: 'SQL Tutorial — Full Database Course', channel: 'freeCodeCamp.org', duration: '4h 20m' },
    mongo: { id: 'ofme2o29ngU', title: 'MongoDB Crash Course', channel: 'Web Dev Simplified', duration: '30m' },
    docker: { id: 'fqMOX6JJhGo', title: 'Docker Tutorial for Beginners — Full Course', channel: 'freeCodeCamp.org', duration: '2h 10m' },
    k8s: { id: 'X48VuDVv0do', title: 'Kubernetes Tutorial for Beginners', channel: 'TechWorld with Nana', duration: '3h 55m' },
    aws: { id: 'SOTamWNgDKc', title: 'AWS Certified Cloud Practitioner Study Course', channel: 'freeCodeCamp.org', duration: '13h 58m' },
    git: { id: 'RGOj5yH7evk', title: 'Git and GitHub for Beginners — Crash Course', channel: 'freeCodeCamp.org', duration: '1h 08m' },
    linux: { id: 'sWbUDq4S6Y8', title: 'Introduction to Linux — Full Course', channel: 'freeCodeCamp.org', duration: '6h 07m' },
    ml: { id: 'i_LwzRVP7bg', title: 'Machine Learning for Everybody — Full Course', channel: 'freeCodeCamp.org', duration: '3h 53m' },
    data: { id: 'r-uOLxNrNk8', title: 'Data Analysis with Python — Full Course', channel: 'freeCodeCamp.org', duration: '4h 22m' },
    dl: { id: 'V_xro1bcAuA', title: 'PyTorch for Deep Learning & Machine Learning', channel: 'freeCodeCamp.org', duration: '25h 37m' },
    flutter: { id: 'VPvVD8t02U8', title: 'Flutter Course for Beginners — 37-hour Course', channel: 'freeCodeCamp.org', duration: '37h' },
    kotlin: { id: 'F9UC9DY-vIU', title: 'Kotlin Course — Tutorial for Beginners', channel: 'freeCodeCamp.org', duration: '2h 38m' },
    rn: { id: 'obH0Po_RdWk', title: 'React Native Course for Beginners', channel: 'freeCodeCamp.org', duration: '4h 30m' },
    sec: { id: '3Kq1MIfTWCE', title: 'Full Ethical Hacking Course — Network Penetration Testing', channel: 'freeCodeCamp.org', duration: '14h 55m' },
    dsa: { id: 'RBSGKlAvoiM', title: 'Data Structures Easy to Advanced Course', channel: 'freeCodeCamp.org', duration: '8h 03m' },
    cpp: { id: 'vLnPwxZdW4Y', title: 'C++ Tutorial for Beginners — Full Course', channel: 'freeCodeCamp.org', duration: '4h 01m' },
    excel: { id: 'Vl0H-qTclOg', title: 'Microsoft Excel Tutorial for Beginners', channel: 'freeCodeCamp.org', duration: '2h 26m' },
    c: { id: 'KJgsSFOSQv0', title: 'C Programming Tutorial for Beginners', channel: 'freeCodeCamp.org', duration: '3h 46m' },
    django: { id: 'F5mRW0jo-U4', title: 'Python Django Web Framework — Full Course', channel: 'freeCodeCamp.org', duration: '3h 52m' },
    networks: { id: 'qiQR5rTSshw', title: 'Computer Networking Course — Network Engineering', channel: 'freeCodeCamp.org', duration: '9h 24m' },
    stats: { id: 'xxpc-HPKN28', title: 'Statistics — A Full University Course on Data Science Basics', channel: 'freeCodeCamp.org', duration: '8h 15m' },
    uiux: { id: 'c9Wg6Cb_YlU', title: 'UI / UX Design Tutorial — Wireframe, Mockup & Design', channel: 'freeCodeCamp.org', duration: '1h 37m' },
    powerbi: { id: 'AGrl-H87pRU', title: 'Power BI Full Course Tutorial', channel: 'freeCodeCamp.org', duration: '3h 34m' },
    tableau: { id: 'TPMlZxRRaBQ', title: 'Tableau Course for Beginners', channel: 'freeCodeCamp.org', duration: '2h 16m' },
    api: { id: 'GZvSYJDk-us', title: 'APIs for Beginners — How to Use an API', channel: 'freeCodeCamp.org', duration: '2h 19m' },
    testing: { id: 'r9HdJ8P6GQI', title: 'Software Testing Tutorial — Full Course', channel: 'freeCodeCamp.org', duration: '1h 12m' }
  };

  /* Handcrafted rich 4-lesson content for flagship tracks */
  const COURSE_CONTENT = {
    'web-development': {
      1: {
        overview:
          'Understand how the modern web works (HTTP, browsers, DOM) and build clean, accessible semantic HTML5 page structures that screen readers and search engines love.',
        objectives: [
          'Explain the client–server request/response cycle in modern browsers.',
          'Structure documents using semantic HTML5 landmarks (<header>, <nav>, <main>, <article>, <footer>).',
          'Build accessible forms with proper <label>, input types, and validation attributes.'
        ],
        sections: [
          {
            heading: '1. Semantic HTML5 Landmarks',
            body: 'Instead of wrapping everything in generic <div> tags, semantic tags communicate meaning and structure. They improve accessibility, keyboard navigation, and maintainability.',
            bullets: [
              '<header> & <nav>: Site branding and primary navigation links.',
              '<main>: Unique primary content of the current page (one per page).',
              '<section> & <article>: Thematic grouping vs. self-contained content cards.',
              '<footer>: Copyright, links, and secondary contact info.'
            ]
          },
          {
            heading: '2. Accessible Form Controls',
            body: 'Always connect every <label> using for="..." matching the input id. Use native HTML types like email, tel, and required so mobile keyboards and assistive tools work out of the box.'
          }
        ],
        code: {
          label: 'semantic-card.html',
          snippet: `<article class="course-card">
  <header>
    <span class="badge">WD-102</span>
    <h3>Web Development</h3>
  </header>
  <p>Master HTML5, modern CSS Grid, and interactive JavaScript.</p>
  <a href="./course.html?id=web-development">View Course →</a>
</article>`
        },
        takeaways: [
          'Semantic tags replace ambiguous div soup and boost accessibility.',
          'Always include viewport meta, descriptive alt text, and label bindings.',
          'Validate your HTML structure before layering styles or interactivity.'
        ],
        video: VIDEO_LIBRARY.html
      },
      2: {
        overview:
          'Turn plain HTML into sharp, responsive layouts using CSS Custom Properties, Flexbox, CSS Grid, and fluid typography with clamp().',
        objectives: [
          'Apply the CSS Box Model (margin, border, padding, content) predictably with box-sizing: border-box.',
          'Build 1D navigation bars with Flexbox and 2D responsive card grids with CSS Grid.',
          'Design mobile-first breakpoints that eliminate horizontal overflow.'
        ],
        sections: [
          {
            heading: '1. Flexbox vs. CSS Grid',
            body: 'Choose the right layout engine for the job so your stylesheets stay short and predictable.',
            bullets: [
              'Flexbox: Best for single-axis bars, button rows, centering, and wrapping chips.',
              'CSS Grid: Best for two-dimensional dashboards, card catalogues, and hero splits.',
              'Use gap instead of fragile negative margins between sibling cards.'
            ]
          },
          {
            heading: '2. Fluid Sizing & Design Tokens',
            body: 'Store palette colors, spacing, and radii inside :root CSS variables. Use clamp(min, preferred, max) so headings and hero padding adapt smoothly across mobile and desktop.'
          }
        ],
        code: {
          label: 'responsive-grid.css',
          snippet: `:root {
  --ink: #111111;
  --accent: #FFD600;
}

.courses-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
}`
        },
        takeaways: [
          'Set box-sizing: border-box globally to keep sizing math intuitive.',
          'Combine auto-fit + minmax() for zero-media-query card responsiveness.',
          'Test every view at 360px, 768px, and 1280px widths.'
        ],
        video: VIDEO_LIBRARY.css
      },
      3: {
        overview:
          'Bring static pages to life using modern ES6+ JavaScript: DOM queries, event delegation, state updates, and safe localStorage persistence.',
        objectives: [
          'Select and update DOM elements cleanly using querySelector and classList.',
          'Handle clicks, form submissions, and keyboard shortcuts via addEventListener.',
          'Persist user state safely in localStorage with JSON.stringify / try-catch guards.'
        ],
        sections: [
          {
            heading: '1. Event-Driven UI Updates',
            body: 'Attach listeners cleanly and avoid mixing inline onclick attributes with complex state. Always call event.preventDefault() on custom form handlers to prevent accidental page reloads.',
            bullets: [
              'Use event delegation (e.target.closest(...)) for dynamically rendered lists and modals.',
              'Guard DOM queries against null before reading properties.',
              'Keep state changes isolated in pure helper functions.'
            ]
          },
          {
            heading: '2. Safe Persistence with localStorage',
            body: 'Wrap JSON.parse in try/catch so corrupted browser storage never crashes your app.'
          }
        ],
        code: {
          label: 'toggle-state.js',
          snippet: `const toggle = document.getElementById('nav-toggle');
const drawer = document.getElementById('mobile-drawer');

if (toggle && drawer) {
  toggle.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}`
        },
        takeaways: [
          'Never trust raw storage or DOM input without defensive checks.',
          'Prefer event delegation for buttons rendered inside dynamic templates.',
          'Update ARIA attributes alongside visual CSS state classes.'
        ],
        video: VIDEO_LIBRARY.js
      },
      4: {
        overview:
          'Combine HTML, CSS, and JavaScript into a polished, fast, accessible production web project ready for GitHub and Netlify deployment.',
        objectives: [
          'Audit performance, responsive spacing, contrast, and keyboard focus states.',
          'Sanitize dynamic strings before rendering into HTML to prevent XSS.',
          'Prepare a clean modular folder structure for continuous deployment.'
        ],
        sections: [
          {
            heading: '1. Production Quality Checklist',
            body: 'Shipping great frontend software means verifying both visual polish and resilience on real mobile networks.',
            bullets: [
              'Escape user-supplied strings with an escapeHtml() helper before template insertion.',
              'Ensure zero console errors, zero 404 assets, and clean mobile padding.',
              'Verify keyboard navigation (Tab, Enter, Escape on modals and drawers).'
            ]
          },
          {
            heading: '2. Performance & Deployment',
            body: 'Use lazy loading on heavy iframes/images, keep CSS and JS cleanly split by concern, and verify your live production URL after pushing to main.'
          }
        ],
        code: {
          label: 'escape-html.js',
          snippet: `function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}`
        },
        takeaways: [
          'Always sanitize dynamic text before inserting HTML.',
          'Test modals, drawers, and buttons on both narrow mobile and wide desktop views.',
          'Review network requests to confirm zero broken links or 404s.'
        ],
        video: VIDEO_LIBRARY.webproj
      }
    },

    'python-programming': {
      1: {
        overview:
          'Set up your Python workspace and master variables, data types, input/output, and clean readable syntax following PEP 8.',
        objectives: [
          'Work comfortably with int, float, str, bool, and type conversions.',
          'Format dynamic output using Python f-strings.',
          'Write clean scripts with clear variable names and comments.'
        ],
        sections: [
          {
            heading: '1. Dynamic Typing & Core Types',
            body: 'Python infers variable types at runtime, while still keeping strong typing rules under the hood.',
            bullets: [
              'Strings (str) are immutable sequences of characters.',
              'Use f-strings (f"Hello {name}") for crisp, readable formatting.',
              'Convert user input explicitly with int() or float() before math.'
            ]
          }
        ],
        code: {
          label: 'basics.py',
          snippet: `student = "Aarav"
completed_days = 15
pct = round((completed_days / 90) * 100, 1)
print(f"{student} has completed {pct}% of the 90-day track.")`
        },
        takeaways: [
          'Use snake_case naming and readable f-strings.',
          'Validate input conversions to avoid ValueError exceptions.',
          'Test small snippets immediately in your terminal.'
        ],
        video: VIDEO_LIBRARY.python
      },
      2: {
        overview:
          'Model real-world logic with conditionals, loops, lists, dictionaries, and reusable functions.',
        objectives: [
          'Choose between lists, tuples, sets, and dictionaries effectively.',
          'Write focused functions with default arguments and return values.',
          'Use list comprehensions for concise, readable transformations.'
        ],
        sections: [
          {
            heading: '1. Choosing the Right Collection',
            body: 'Picking the right built-in structure keeps code both faster and easier to read.',
            bullets: [
              'list: Ordered, mutable sequence of items.',
              'dict: Fast key–value lookup table (O(1) average).',
              'set: Unique unordered values, ideal for deduplication.'
            ]
          }
        ],
        code: {
          label: 'functions.py',
          snippet: `def calculate_progress(done: int, total: int = 4) -> int:
    if total <= 0:
        return 0
    return min(100, round((done / total) * 100))

print(calculate_progress(3, 4))  # 75`
        },
        takeaways: [
          'Prefer returning values from functions instead of printing inside them.',
          'Use dicts for lookup mappings and sets for uniqueness checks.',
          'Add type hints to clarify expected arguments and outputs.'
        ],
        video: VIDEO_LIBRARY.pyoop
      },
      3: {
        overview:
          'Build a practical Python mini-project incorporating file I/O, JSON persistence, and clean exception handling.',
        objectives: [
          'Read and write UTF-8 files safely using context managers (with open).',
          'Serialize structured records to JSON and load them back cleanly.',
          'Catch specific exceptions instead of bare except clauses.'
        ],
        sections: [
          {
            heading: '1. Safe File Handling & JSON',
            body: 'Always open files with the `with` statement so file handles close automatically even when an error occurs.'
          }
        ],
        code: {
          label: 'storage.py',
          snippet: `import json
from pathlib import Path

def save_tasks(path: str, tasks: list[str]) -> None:
    Path(path).write_text(json.dumps(tasks, indent=2), encoding="utf-8")

save_tasks("study_plan.json", ["Day 1: Setup", "Day 2: Variables"])`
        },
        takeaways: [
          'Use pathlib.Path for clean cross-platform file operations.',
          'Catch specific exceptions (ValueError, FileNotFoundError).',
          'Always specify encoding="utf-8" when reading/writing text.'
        ],
        video: VIDEO_LIBRARY.pyproj
      },
      4: {
        overview:
          'Apply testing, modular organization, virtual environments, and security hygiene to ship maintainable Python apps.',
        objectives: [
          'Isolate dependencies using venv and requirements.txt.',
          'Write quick automated assertions to verify edge cases.',
          'Load secrets from environment variables rather than source code.'
        ],
        sections: [
          {
            heading: '1. Clean Production Habits',
            body: 'Keep modules focused on a single responsibility, verify boundary inputs (empty lists, zero denominators), and never commit `.env` files or API keys.'
          }
        ],
        code: {
          label: 'env_and_test.py',
          snippet: `import os

api_key = os.getenv("API_KEY")
if not api_key:
    print("Warning: API_KEY not configured in environment.")`
        },
        takeaways: [
          'Never hardcode credentials or API keys in Python source files.',
          'Test boundary inputs before sharing or deploying.',
          'Document setup commands in a concise README.'
        ],
        video: VIDEO_LIBRARY.python
      }
    }
  };

  function getDomainKey(course) {
    const cid = String((course && course.id) || '').toLowerCase();
    const hay = `${(course && course.title) || ''} ${(course && course.category) || ''}`.toLowerCase();
    if (cid === 'c-programming-fundamentals' || hay.includes('c programming')) return 'c';
    if (hay.includes('c++')) return 'cpp';
    if (hay.includes('data structure') || hay.includes('algorithm')) return 'dsa';
    if (hay.includes('spring')) return 'spring';
    if (hay.includes('java') && !hay.includes('javascript')) return 'java';
    if (hay.includes('django')) return 'django';
    if (hay.includes('node.js') || hay.includes('express')) return 'node';
    if (hay.includes('graphql') || hay.includes('api design')) return 'api';
    if (hay.includes('testing') || hay.includes('qa ')) return 'testing';
    if (hay.includes('react native')) return 'rn';
    if (hay.includes('flutter')) return 'flutter';
    if (hay.includes('kotlin') || hay.includes('android')) return 'kotlin';
    if (hay.includes('angular')) return 'angular';
    if (hay.includes('typescript')) return 'ts';
    if (hay.includes('react') || hay.includes('next.js') || hay.includes('full stack') || hay.includes('system design')) return 'fullstack';
    if (hay.includes('ui/ux') || hay.includes('design system')) return 'uiux';
    if (hay.includes('web') || hay.includes('html') || hay.includes('css') || hay.includes('javascript')) return 'web';
    if (hay.includes('mongo') || hay.includes('nosql')) return 'mongo';
    if (hay.includes('sql') || hay.includes('database')) return 'sql';
    if (hay.includes('power bi')) return 'powerbi';
    if (hay.includes('tableau')) return 'tableau';
    if (hay.includes('excel') || hay.includes('vba')) return 'excel';
    if (hay.includes('statistics')) return 'stats';
    if (hay.includes('deep learning') || hay.includes('natural language') || hay.includes('computer vision')) return 'dl';
    if (hay.includes('machine learning') || hay.includes('generative ai') || hay.includes('ai')) return 'ml';
    if (hay.includes('data') || hay.includes('spark') || hay.includes('analytics')) return 'data';
    if (hay.includes('network')) return 'networks';
    if (hay.includes('hack') || hay.includes('security') || hay.includes('cyber')) return 'sec';
    if (hay.includes('kubernetes') || hay.includes('devops')) return 'devops';
    if (hay.includes('docker')) return 'docker';
    if (hay.includes('linux')) return 'linux';
    if (hay.includes('git')) return 'git';
    if (hay.includes('aws') || hay.includes('azure') || hay.includes('cloud')) return 'cloud';
    if (hay.includes('agile') || hay.includes('scrum')) return 'agile';
    if (hay.includes('python')) return 'python';
    return 'web';
  }

  function pickVideoForCourse(course, lessonPos) {
    const d = getDomainKey(course);
    const pos = Number(lessonPos || 1);
    const map = {
      c: [VIDEO_LIBRARY.c, VIDEO_LIBRARY.c, VIDEO_LIBRARY.dsa, VIDEO_LIBRARY.git],
      cpp: [VIDEO_LIBRARY.cpp, VIDEO_LIBRARY.dsa, VIDEO_LIBRARY.cpp, VIDEO_LIBRARY.git],
      dsa: [VIDEO_LIBRARY.dsa, VIDEO_LIBRARY.dsa, VIDEO_LIBRARY.python, VIDEO_LIBRARY.cpp],
      spring: [VIDEO_LIBRARY.spring, VIDEO_LIBRARY.java, VIDEO_LIBRARY.api, VIDEO_LIBRARY.docker],
      java: [VIDEO_LIBRARY.java, VIDEO_LIBRARY.java, VIDEO_LIBRARY.spring, VIDEO_LIBRARY.git],
      django: [VIDEO_LIBRARY.django, VIDEO_LIBRARY.python, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.docker],
      node: [VIDEO_LIBRARY.node, VIDEO_LIBRARY.api, VIDEO_LIBRARY.mongo, VIDEO_LIBRARY.docker],
      api: [VIDEO_LIBRARY.api, VIDEO_LIBRARY.node, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.sec],
      testing: [VIDEO_LIBRARY.testing, VIDEO_LIBRARY.js, VIDEO_LIBRARY.git, VIDEO_LIBRARY.docker],
      rn: [VIDEO_LIBRARY.rn, VIDEO_LIBRARY.react, VIDEO_LIBRARY.js, VIDEO_LIBRARY.api],
      flutter: [VIDEO_LIBRARY.flutter, VIDEO_LIBRARY.flutter, VIDEO_LIBRARY.api, VIDEO_LIBRARY.git],
      kotlin: [VIDEO_LIBRARY.kotlin, VIDEO_LIBRARY.kotlin, VIDEO_LIBRARY.api, VIDEO_LIBRARY.git],
      angular: [VIDEO_LIBRARY.angular, VIDEO_LIBRARY.ts, VIDEO_LIBRARY.css, VIDEO_LIBRARY.api],
      ts: [VIDEO_LIBRARY.ts, VIDEO_LIBRARY.js, VIDEO_LIBRARY.node, VIDEO_LIBRARY.testing],
      fullstack: [VIDEO_LIBRARY.react, VIDEO_LIBRARY.node, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.docker],
      uiux: [VIDEO_LIBRARY.uiux, VIDEO_LIBRARY.css, VIDEO_LIBRARY.html, VIDEO_LIBRARY.uiux],
      web: [VIDEO_LIBRARY.html, VIDEO_LIBRARY.css, VIDEO_LIBRARY.js, VIDEO_LIBRARY.webproj],
      mongo: [VIDEO_LIBRARY.mongo, VIDEO_LIBRARY.node, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.api],
      sql: [VIDEO_LIBRARY.sql, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.data, VIDEO_LIBRARY.powerbi],
      powerbi: [VIDEO_LIBRARY.powerbi, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.excel, VIDEO_LIBRARY.data],
      tableau: [VIDEO_LIBRARY.tableau, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.data, VIDEO_LIBRARY.excel],
      excel: [VIDEO_LIBRARY.excel, VIDEO_LIBRARY.excel, VIDEO_LIBRARY.data, VIDEO_LIBRARY.powerbi],
      stats: [VIDEO_LIBRARY.stats, VIDEO_LIBRARY.data, VIDEO_LIBRARY.ml, VIDEO_LIBRARY.python],
      dl: [VIDEO_LIBRARY.dl, VIDEO_LIBRARY.ml, VIDEO_LIBRARY.python, VIDEO_LIBRARY.data],
      ml: [VIDEO_LIBRARY.ml, VIDEO_LIBRARY.data, VIDEO_LIBRARY.stats, VIDEO_LIBRARY.dl],
      data: [VIDEO_LIBRARY.data, VIDEO_LIBRARY.sql, VIDEO_LIBRARY.stats, VIDEO_LIBRARY.ml],
      networks: [VIDEO_LIBRARY.networks, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.sec, VIDEO_LIBRARY.cloud],
      sec: [VIDEO_LIBRARY.sec, VIDEO_LIBRARY.networks, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.sec],
      devops: [VIDEO_LIBRARY.docker, VIDEO_LIBRARY.k8s, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.git],
      docker: [VIDEO_LIBRARY.docker, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.k8s, VIDEO_LIBRARY.git],
      linux: [VIDEO_LIBRARY.linux, VIDEO_LIBRARY.git, VIDEO_LIBRARY.docker, VIDEO_LIBRARY.networks],
      git: [VIDEO_LIBRARY.git, VIDEO_LIBRARY.git, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.docker],
      cloud: [VIDEO_LIBRARY.aws, VIDEO_LIBRARY.docker, VIDEO_LIBRARY.linux, VIDEO_LIBRARY.sec],
      agile: [VIDEO_LIBRARY.git, VIDEO_LIBRARY.testing, VIDEO_LIBRARY.uiux, VIDEO_LIBRARY.api],
      python: [VIDEO_LIBRARY.python, VIDEO_LIBRARY.pyoop, VIDEO_LIBRARY.pyproj, VIDEO_LIBRARY.python]
    };
    const arr = map[d] || map.web;
    return arr[(pos - 1) % arr.length];
  }

  const DOMAIN_SNIPPETS = {
    c: { label: 'main.c', snippet: `#include <stdio.h>\nint main(void) {\n  int days = 90;\n  printf("LearnSpace C Track: %d days\\n", days);\n  return 0;\n}` },
    cpp: { label: 'course.cpp', snippet: `#include <iostream>\n#include <string>\nclass Course {\n public:\n  std::string title = "C++ OOP";\n  int days = 90;\n};\nint main() { Course c; std::cout << c.title << " (" << c.days << "d)\\n"; }` },
    dsa: { label: 'binary_search.py', snippet: `def binary_search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target: return mid\n        if nums[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1` },
    java: { label: 'LearnSpaceApp.java', snippet: `public class LearnSpaceApp {\n  public static void main(String[] args) {\n    String track = "Java Development";\n    int completed = 3, total = 4;\n    System.out.println(track + ": " + (completed * 100 / total) + "%");\n  }\n}` },
    spring: { label: 'CourseController.java', snippet: `@RestController\n@RequestMapping("/api/courses")\npublic class CourseController {\n  @GetMapping("/{id}")\n  public Map<String, Object> getCourse(@PathVariable String id) {\n    return Map.of("id", id, "duration", "90-Day Track");\n  }\n}` },
    django: { label: 'views.py', snippet: `from django.http import JsonResponse\n\ndef course_detail(request, course_id):\n    return JsonResponse({"id": course_id, "duration": "90 Days", "passMark": 60})` },
    node: { label: 'server.js', snippet: `import express from 'express';\nconst app = express();\napp.get('/api/courses/:id', (req, res) => {\n  res.json({ id: req.params.id, duration: '90-Day Track' });\n});\napp.listen(3000);` },
    api: { label: 'schema.graphql', snippet: `type Course {\n  id: ID!\n  title: String!\n  duration: String!\n  progressPct: Int!\n}\ntype Query { course(id: ID!): Course }` },
    ts: { label: 'progress.ts', snippet: `interface LessonStatus {\n  lessonId: string;\n  passed: boolean;\n  scorePct: number;\n}\nexport const isCertReady = (pct: number): boolean => pct >= 80;` },
    angular: { label: 'course.component.ts', snippet: `@Component({ selector: 'app-course', template: '<h2>{{ title }}</h2>' })\nexport class CourseComponent {\n  title = 'Angular Development';\n  progressPct = 75;\n}` },
    fullstack: { label: 'CourseCard.jsx', snippet: `export function CourseCard({ title, progress }) {\n  return (\n    <article className="card">\n      <h3>{title}</h3>\n      <span>{progress >= 80 ? 'Certificate Ready' : progress + '%'}</span>\n    </article>\n  );\n}` },
    sql: { label: 'progress_query.sql', snippet: `SELECT c.title, COUNT(p.lesson_id) AS completed_lessons\nFROM courses c\nLEFT JOIN lesson_progress p ON p.course_id = c.id\nGROUP BY c.id, c.title\nORDER BY completed_lessons DESC;` },
    mongo: { label: 'enrollment.js', snippet: `db.enrollments.updateOne(\n  { studentId: "stu_101", courseId: "mongodb-nosql-mastery" },\n  { $set: { progressPct: 50, updatedAt: new Date() } },\n  { upsert: true }\n);` },
    ml: { label: 'train_model.py', snippet: `from sklearn.model_selection import train_test_split\nfrom sklearn.metrics import accuracy_score\n\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)\nmodel.fit(X_tr, y_tr)\nprint("Accuracy:", accuracy_score(y_te, model.predict(X_te)))` },
    dl: { label: 'net.py', snippet: `import torch.nn as nn\n\nmodel = nn.Sequential(\n    nn.Linear(128, 64),\n    nn.ReLU(),\n    nn.Linear(64, 10)\n)` },
    data: { label: 'analyze.py', snippet: `import pandas as pd\ndf = pd.read_csv("enrollments.csv")\nsummary = df.groupby("category")["progress_pct"].mean().round(1)\nprint(summary)` },
    stats: { label: 'stats_check.py', snippet: `import statistics as st\nscores = [65, 80, 90, 100]\nprint("Mean:", st.mean(scores), "Median:", st.median(scores))` },
    kotlin: { label: 'CourseScreen.kt', snippet: `data class Course(val id: String, val title: String, val progress: Int)\nfun badge(course: Course) = if (course.progress >= 80) "Unlocked" else "${'${'}course.progress}%"` },
    flutter: { label: 'course_card.dart', snippet: `class CourseCard extends StatelessWidget {\n  const CourseCard({super.key, required this.title});\n  final String title;\n  @override\n  Widget build(BuildContext context) => Card(child: Text(title));\n}` },
    rn: { label: 'CourseBadge.tsx', snippet: `import { Text, View } from 'react-native';\nexport const CourseBadge = ({ label }: { label: string }) => (\n  <View><Text>{label}</Text></View>\n);` },
    docker: { label: 'Dockerfile', snippet: `FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nCMD ["python", "backend/server.py"]` },
    devops: { label: 'deployment.yaml', snippet: `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: learnspace-api\nspec:\n  replicas: 2\n  template:\n    spec:\n      containers:\n        - name: api\n          image: learnspace/api:1.0` },
    cloud: { label: 'iam-policy.json', snippet: `{\n  "Version": "2012-10-17",\n  "Statement": [{\n    "Effect": "Allow",\n    "Action": ["s3:GetObject"],\n    "Resource": "arn:aws:s3:::learnspace-assets/*"\n  }]\n}` },
    linux: { label: 'inspect.sh', snippet: `# Check disk usage, open ports & running services\ndf -h\nls -la ./backend\ngrep -n "PORT" .env.example` },
    git: { label: 'workflow.sh', snippet: `git checkout -b feat/lesson-quizzes\ngit status\ngit add frontend/js/lesson-quizzes.js\ngit commit -m "Add mandatory per-lesson quizzes"\ngit push -u origin feat/lesson-quizzes` },
    sec: { label: 'security-headers.txt', snippet: `X-Content-Type-Options: nosniff\nX-Frame-Options: DENY\nReferrer-Policy: same-origin\n# Always hash passwords with salt + strong KDF` },
    networks: { label: 'http-check.txt', snippet: `GET /api/courses/web-development HTTP/1.1\nHost: learnspace.edu\n\nHTTP/1.1 200 OK\nContent-Type: application/json` },
    testing: { label: 'progress.test.js', snippet: `function assertEqual(actual, expected, msg) {\n  if (actual !== expected) throw new Error(msg + ': ' + actual);\n}\nassertEqual(Math.round((3 / 4) * 100), 75, '3/4 lessons stays locked <80%');` },
    uiux: { label: 'tokens.css', snippet: `:root {\n  --ink: #111111;\n  --paper: #F7F6F2;\n  --accent: #FFD600;\n  --stroke: 2px;\n}` },
    powerbi: { label: 'measures.dax', snippet: `Completion Rate % =\nDIVIDE(\n  COUNTROWS(FILTER(Progress, Progress[Passed] = TRUE())),\n  COUNTROWS(Lessons),\n  0\n) * 100` },
    tableau: { label: 'calc_field.txt', snippet: `// Calculated Field: Certificate Status\nIF [Progress Pct] >= 80 THEN "Unlocked"\nELSE "In Progress"\nEND` },
    excel: { label: 'progress.vba', snippet: `Sub CheckCertificate()\n  If Range("B2").Value >= 80 Then\n    Range("C2").Value = "Certificate Unlocked"\n  Else\n    Range("C2").Value = "Keep Learning"\n  End If\nEnd Sub` },
    agile: { label: 'sprint-plan.md', snippet: `## Sprint Goal (Week 1–2)\n- Deliver Lesson Viewer modal + per-lesson quiz tracking\n- Acceptance: Each card updates individually in localStorage` }
  };

  function buildGeneratedLesson(course, lessonPos, lessonTitle) {
    const title = (course && course.title) || 'This Course';
    const cat = (course && course.category) || 'Software Engineering';
    const pos = Number(lessonPos || 1);
    const lTitle = lessonTitle || `Module ${pos}`;
    const video = pickVideoForCourse(course, pos);

    const templates = {
      1: {
        overview: `Start your 90-day ${title} journey by setting up your workspace, reviewing the curriculum roadmap, and building a clear mental model of how ${cat} systems operate.`,
        objectives: [
          `Set up the essential toolchain and local workspace for ${title}.`,
          `Understand core terminology, workflow stages, and common beginner pitfalls in ${cat}.`,
          'Complete a minimal working sanity check before advancing to core architecture.'
        ],
        sections: [
          {
            heading: `1. Orientation & Roadmap for ${title}`,
            body: `Strong fundamentals save hours of debugging later. During this first module, focus on understanding what problem ${title} solves and how each layer fits together.`,
            bullets: [
              'Phase 1 (Days 1–30): Foundations, syntax/tooling, and guided exercises.',
              'Phase 2 (Days 31–60): Core architecture, patterns, and applied mini-labs.',
              'Phase 3 (Days 61–90): Capstone build, testing, and final assessment.'
            ]
          },
          {
            heading: '2. Workspace Setup Best Practices',
            body: `Keep all ${title} practice files organized inside a clean folder structure, track progress after each session, and test small experiments immediately after reading each concept.`
          }
        ],
        code: {
          label: 'study-checklist.txt',
          snippet: `[ ] Install core tools & verify versions in terminal
[ ] Create project workspace for ${title}
[ ] Run your first minimal example without errors
[ ] Take concise notes & complete Lesson 1 Quiz`
        },
        takeaways: [
          `Consistent practice beats cramming across a 90-day ${title} track.`,
          'Verify your setup early so tooling errors never block learning.',
          'Complete the Lesson 1 quiz to unlock the next module.'
        ]
      },
      2: {
        overview: `Dive into the core building blocks, architecture, and reusable patterns behind ${title} so you can solve realistic ${cat} problems systematically.`,
        objectives: [
          `Identify the primary abstractions and building blocks of ${title}.`,
          'Organize solutions cleanly using separation of concerns and clear naming.',
          'Debug common errors methodically using logs and small test inputs.'
        ],
        sections: [
          {
            heading: `1. Core Concepts of ${title}`,
            body: `Every mature ${cat} system relies on a small set of well-defined primitives. Mastering those primitives lets you read unfamiliar code and design clean features with confidence.`,
            bullets: [
              'Input & Validation: Verify data shape and boundaries right at entry.',
              'Core Logic: Keep reusable rules isolated from presentation or storage.',
              'Output & Feedback: Return predictable results and clear error messages.'
            ]
          },
          {
            heading: '2. Structured Debugging Workflow',
            body: 'When an error appears, read the exact message first, isolate the failing line, test with a minimal input, and verify the fix before moving on.'
          }
        ],
        code: {
          label: 'core-pattern.md',
          snippet: `1. Define clear inputs & expected outputs
2. Break the problem into small focused steps
3. Validate edge cases (empty, null, max values)
4. Verify result before optimizing`
        },
        takeaways: [
          'Break complex tasks into small, testable building blocks.',
          'Clear naming reduces bugs and makes future changes effortless.',
          'Reach ≥ 80% course completion to unlock your automatic certificate.'
        ]
      },
      3: {
        overview: `Apply ${title} concepts inside a guided hands-on implementation workshop focused on realistic workflows, input validation, and edge-case testing.`,
        objectives: [
          `Implement a working ${title} mini-project end-to-end.`,
          'Validate user inputs and handle unexpected states gracefully.',
          'Review, test, and refactor code for clarity and maintainability.'
        ],
        sections: [
          {
            heading: '1. Guided Build Strategy',
            body: `Start with a tiny working slice of your ${title} feature, confirm it runs cleanly, then layer validation and polish iteratively.`,
            bullets: [
              'Build the simplest end-to-end path first.',
              'Test normal, boundary, and invalid inputs explicitly.',
              'Keep functions small, readable, and easy to inspect.'
            ]
          },
          {
            heading: '2. Reviewing Your Implementation',
            body: 'Compare your output against expected behavior, remove dead code, and summarize what you learned before taking the quiz.'
          }
        ],
        code: {
          label: 'implementation-flow.txt',
          snippet: `Step 1: Scaffold minimal ${title} prototype
Step 2: Add validation & error handling
Step 3: Test edge cases (empty, invalid, duplicate)
Step 4: Refactor & document key decisions`
        },
        takeaways: [
          'Working incrementally prevents overwhelming bugs.',
          'Edge-case checks turn classroom demos into reliable software.',
          'Use quiz feedback to reinforce any tricky concept.'
        ]
      },
      4: {
        overview: `Consolidate your ${title} skills with production best practices, security hygiene, performance checks, and final quiz preparation.`,
        objectives: [
          'Apply maintainability, documentation, and security best practices.',
          'Identify real performance bottlenecks before optimizing.',
          'Verify all requirements and prepare confidently for the final assessment.'
        ],
        sections: [
          {
            heading: '1. Production Readiness Essentials',
            body: `Reliable ${cat} projects share three timeless qualities: maintainability, security hygiene, and clear documentation.`,
            bullets: [
              'Never commit secrets, passwords, or private API keys into frontend code.',
              'Measure real bottlenecks instead of guessing during optimization.',
              'Keep setup steps, architecture notes, and error handling clear.'
            ]
          },
          {
            heading: '2. Wrapping Up Your 90-Day Track',
            body: 'Revisit any lesson notes where your quiz score was below 80%, finish the remaining lesson quiz, and claim your automatically unlocked certificate.'
          }
        ],
        code: {
          label: 'release-checklist.txt',
          snippet: `[ ] No hardcoded secrets or exposed credentials
[ ] Clean error states & responsive layouts verified
[ ] Documentation / README updated
[ ] Quiz passed (≥ 60% per lesson, ≥ 80% course for certificate)`
        },
        takeaways: [
          'Security hygiene and documentation are essential production habits.',
          'Measure first, optimize second.',
          'Completing this lesson brings your course progress to 100%!'
        ]
      }
    };

    const domainKey = getDomainKey(course);
    const domainCode = DOMAIN_SNIPPETS[domainKey] || {
      label: 'study-checklist.txt',
      snippet: `[ ] Review ${title} concepts\n[ ] Run a small working example\n[ ] Complete Lesson ${pos} Quiz`
    };
    const base = templates[pos] || templates[1];
    return {
      title: lTitle,
      ...base,
      code: pos === 2 || pos === 3 || pos === 4 ? domainCode : base.code,
      video
    };
  }

  function getLessonContent(course, lesson) {
    const cid = (course && course.id) || '';
    const pos = Number((lesson && lesson.position) || 1);
    const lTitle = (lesson && lesson.title) || `Lesson ${pos}`;
    if (COURSE_CONTENT[cid] && COURSE_CONTENT[cid][pos]) {
      return { title: lTitle, ...COURSE_CONTENT[cid][pos] };
    }
    return buildGeneratedLesson(course, pos, lTitle);
  }

  function getPhaseContent(course, phaseNumber) {
    const num = Math.max(1, Math.min(3, Number(phaseNumber) || 1));
    const lessonPos = num === 1 ? 1 : num === 2 ? 2 : 3;
    const phaseLabels = {
      1: 'Phase 1: Foundations (Days 1–30)',
      2: 'Phase 2: Core Concepts & Practice (Days 31–60)',
      3: 'Phase 3: Projects & Assessment (Days 61–90)'
    };
    const content = getLessonContent(course, { position: lessonPos, title: phaseLabels[num] });
    return {
      ...content,
      linkedLessonPos: lessonPos
    };
  }

  function renderVideoHtml(video, esc) {
    if (!video || !video.id) return '';
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`;
    const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?rel=0&modestbranding=1`;
    return `
      <div class="ls-video-section">
        <div class="ls-video-meta">
          <div>
            <span class="badge badge--paid">Video Tutorial</span>
            <h4 class="ls-video-title">${esc(video.title)}</h4>
          </div>
          <span class="ls-video-dur">${esc(video.channel || 'YouTube')} · ${esc(video.duration || 'Full Guide')}</span>
        </div>
        <div class="ls-video-frame">
          <iframe
            src="${embedUrl}"
            title="${esc(video.title)}"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>
        </div>
        <div class="ls-video-fallback">
          <span>Offline or embed blocked on this network?</span>
          <a href="${watchUrl}" target="_blank" rel="noopener noreferrer" class="btn btn--sm">Watch on YouTube ↗</a>
        </div>
      </div>
    `;
  }

  function renderContentHtml(content, esc, opts = {}) {
    if (!content) return '';
    const compact = Boolean(opts.compact);
    const sectionsHtml = (content.sections || [])
      .map(
        (sec) => `
        <div class="ls-lesson-sec">
          <h4>${esc(sec.heading)}</h4>
          <p>${esc(sec.body)}</p>
          ${Array.isArray(sec.bullets) && sec.bullets.length ? `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        </div>
      `
      )
      .join('');

    const objHtml = Array.isArray(content.objectives) && content.objectives.length
      ? `
        <div class="ls-objectives-box">
          <h5>Learning Objectives</h5>
          <ul>${content.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
        </div>
      `
      : '';

    const codeHtml = content.code && content.code.snippet
      ? `
        <div class="ls-code-wrap">
          <div class="ls-code-head">${esc(content.code.label || 'example')}</div>
          <pre class="ls-code-block"><code>${esc(content.code.snippet)}</code></pre>
        </div>
      `
      : '';

    const takeHtml = Array.isArray(content.takeaways) && content.takeaways.length
      ? `
        <div class="ls-takeaways">
          <h5>Key Takeaways</h5>
          <ul>${content.takeaways.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
      `
      : '';

    return `
      <div class="ls-lesson-rich ${compact ? 'is-compact' : ''}">
        <p class="ls-lesson-overview">${esc(content.overview)}</p>
        ${objHtml}
        ${renderVideoHtml(content.video, esc)}
        <div class="ls-reading-notes">${sectionsHtml}</div>
        ${codeHtml}
        ${takeHtml}
      </div>
    `;
  }

  return {
    getLessonContent,
    getPhaseContent,
    pickVideoForCourse,
    renderVideoHtml,
    renderContentHtml
  };
})();
