/* LearnSpace — Mandatory Lesson-by-Lesson Quizzes & 80% Certificate Eligibility Store
 * Persists every lesson quiz score, completion state, and certificate unlock per student
 * in localStorage (learnspace_lesson_quiz_v1_<studentId>).
 */

window.LearnSpaceLessonQuizzes = (function () {
  const PREFIX = 'learnspace_lesson_quiz_v1_';
  const CERT_THRESHOLD = 80;
  const LESSON_QUIZ_PASS = 60;

  function getStudentId() {
    const u = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return u && u.id ? String(u.id) : 'guest';
  }

  function storageKey(studentId = getStudentId()) {
    return `${PREFIX}${studentId}`;
  }

  function readAll(studentId = getStudentId()) {
    try {
      const raw = localStorage.getItem(storageKey(studentId));
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeAll(data, studentId = getStudentId()) {
    try {
      localStorage.setItem(storageKey(studentId), JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }

  function getTopicBank(course, lessonPos) {
    const hay = `${(course && course.title) || ''} ${(course && course.category) || ''}`.toLowerCase();
    const pos = Number(lessonPos || 1);

    if (hay.includes('web') || hay.includes('html') || hay.includes('css') || hay.includes('javascript') || hay.includes('ui/ux')) {
      return [
        { question: 'Which HTML5 landmark represents the unique primary content of a page?', options: ['<div>', '<main>', '<span>', '<br>'], correctIndex: 1, explanation: '<main> improves accessibility and clarifies page structure.' },
        { question: 'Which CSS layout system is best suited for 2D responsive card grids?', options: ['CSS Grid', 'float: left', 'table borders', 'inline-block only'], correctIndex: 0, explanation: 'CSS Grid handles rows and columns cleanly with auto-fit and minmax().' },
        { question: 'Why should you call event.preventDefault() inside a custom form submit handler?', options: ['To delete the form', 'To stop the browser from reloading the page before JS validates input', 'To clear CSS styles', 'To bypass validation'], correctIndex: 1, explanation: 'Preventing the default submit lets JavaScript validate and handle state smoothly.' }
      ];
    }
    if (hay.includes('python') || hay.includes('django')) {
      return [
        { question: 'Which Python collection provides O(1) average key-value lookup?', options: ['list', 'tuple', 'dict', 'str'], correctIndex: 2, explanation: 'Dictionaries map unique hashable keys to values efficiently.' },
        { question: 'What is the safest way to read/write files in Python so handles auto-close?', options: ['Leaving open() unclosed', 'Using a with open(...) context manager', 'Catching bare exceptions', 'Editing binary bytes randomly'], correctIndex: 1, explanation: 'Context managers guarantee cleanup even if an error happens.' },
        { question: 'Where should sensitive API keys live in a Python web app?', options: ['Hardcoded inside frontend JS', 'Server-side environment variables (.env)', 'Public README file', 'Inside HTML comments'], correctIndex: 1, explanation: 'Keeping secrets in backend environment variables prevents exposure.' }
      ];
    }
    if (hay.includes('java') || hay.includes('spring') || hay.includes('kotlin')) {
      return [
        { question: 'Which annotation exposes a REST endpoint controller in Spring Boot?', options: ['@Entity', '@RestController', '@Deprecated', '@SuppressWarnings'], correctIndex: 1, explanation: '@RestController combines @Controller and @ResponseBody for JSON APIs.' },
        { question: 'What is a key benefit of strong static typing in Java and Kotlin?', options: ['Slower debugging', 'Catching type mismatches at compile time before runtime', 'Disabling OOP', 'Removing IDE autocomplete'], correctIndex: 1, explanation: 'Compile-time type checks prevent entire classes of runtime bugs.' },
        { question: 'Which OOP principle hides internal object state behind clean public methods?', options: ['Encapsulation', 'Duplication', 'Global mutation', 'Hardcoding'], correctIndex: 0, explanation: 'Encapsulation protects invariants and makes refactoring safe.' }
      ];
    }
    if (hay.includes('sql') || hay.includes('database') || hay.includes('mongo') || hay.includes('spark')) {
      return [
        { question: 'Which SQL clause groups rows so aggregate functions like COUNT() can summarize per course?', options: ['ORDER BY', 'GROUP BY', 'DROP TABLE', 'RENAME'], correctIndex: 1, explanation: 'GROUP BY aggregates rows sharing the same key column(s).' },
        { question: 'What constraint prevents duplicate enrollments for the same student and course?', options: ['UNIQUE(student_id, course_id)', 'NOT NULL on title', 'LIMIT 1', 'COMMENT'], correctIndex: 0, explanation: 'A composite UNIQUE constraint enforces data integrity at the database level.' },
        { question: 'What is MongoDB’s equivalent of a relational table row?', options: ['Index', 'Document (JSON/BSON)', 'Stored procedure', 'Foreign key'], correctIndex: 1, explanation: 'MongoDB stores flexible BSON documents inside collections.' }
      ];
    }
    if (hay.includes('cloud') || hay.includes('aws') || hay.includes('azure') || hay.includes('docker') || hay.includes('kubernetes') || hay.includes('devops') || hay.includes('linux')) {
      return [
        { question: 'What is the primary purpose of a Dockerfile?', options: ['Edit photos', 'Define a reproducible, portable container image build', 'Replace DNS', 'Store user passwords publicly'], correctIndex: 1, explanation: 'Dockerfiles package runtime, dependencies, and app code identically everywhere.' },
        { question: 'Which security principle grants cloud IAM roles only the permissions they truly need?', options: ['Full Admin Everywhere', 'Principle of Least Privilege', 'Public Buckets', 'Shared Root Password'], correctIndex: 1, explanation: 'Least privilege shrinks the blast radius if credentials are ever compromised.' },
        { question: 'Why use Kubernetes Deployments in production?', options: ['Manual restarts on every crash', 'Automated scaling, rolling updates, and self-healing replicas', 'Eliminating monitoring', 'Running everything in one unmonitored script'], correctIndex: 1, explanation: 'Deployments manage replica counts and zero-downtime rollouts cleanly.' }
      ];
    }
    if (hay.includes('ai') || hay.includes('machine learning') || hay.includes('deep learning') || hay.includes('nlp') || hay.includes('computer vision') || hay.includes('data science') || hay.includes('statistics')) {
      return [
        { question: 'Why do we split data into separate training and test sets?', options: ['To inflate training accuracy', 'To evaluate how well a model generalizes to unseen data', 'To delete useful features', 'To skip validation'], correctIndex: 1, explanation: 'Held-out test sets reveal overfitting that training accuracy hides.' },
        { question: 'Which activation function is commonly used in hidden layers of modern neural networks?', options: ['ReLU', 'ORDER BY', 'JOIN', 'HTML div'], correctIndex: 0, explanation: 'ReLU helps prevent vanishing gradients and trains efficiently.' },
        { question: 'What does overfitting mean in machine learning?', options: ['The model runs too fast', 'The model memorizes training noise and performs poorly on new data', 'Too few parameters always', 'Missing CSV headers'], correctIndex: 1, explanation: 'Overfitted models fail to generalize beyond the training set.' }
      ];
    }
    if (hay.includes('flutter') || hay.includes('android') || hay.includes('react native') || hay.includes('mobile')) {
      return [
        { question: 'What is the main advantage of cross-platform frameworks like Flutter and React Native?', options: ['Writing two completely separate apps always', 'Sharing core UI and logic across Android and iOS from one codebase', 'Removing mobile testing', 'Blocking touch gestures'], correctIndex: 1, explanation: 'A shared codebase speeds delivery while keeping mobile UX responsive.' },
        { question: 'What should mobile layouts account for at small screen widths (~360px)?', options: ['Horizontal overflow clipping', 'Touch-friendly targets, wrapping, and safe viewport padding', 'Tiny 8px buttons', 'Fixed 1200px width'], correctIndex: 1, explanation: 'Accessible tap targets and flexible grids keep mobile apps usable.' },
        { question: 'Where should user-specific offline app progress be stored safely on web/hybrid apps?', options: ['Global shared flag', 'Scoped storage keyed by student and course/lesson ID', 'Hardcoded HTML text', 'Temporary console logs'], correctIndex: 1, explanation: 'Namespaced keys isolate each student’s and course’s progress cleanly.' }
      ];
    }
    if (hay.includes('security') || hay.includes('hack') || hay.includes('cyber') || hay.includes('network')) {
      return [
        { question: 'Which header prevents browsers from MIME-sniffing a response into an executable script?', options: ['X-Content-Type-Options: nosniff', 'Cache-Control: public', 'Server: default', 'Accept-Language'], correctIndex: 0, explanation: 'nosniff protects against content-type confusion attacks.' },
        { question: 'How should user passwords be stored in a production backend?', options: ['Plaintext strings', 'Salted strong password hashes (e.g., PBKDF2/Argon2/bcrypt)', 'Base64 encoding', 'Inside URL query parameters'], correctIndex: 1, explanation: 'Salted slow hashing defends against rainbow tables and brute-force attacks.' },
        { question: 'Which protocol translates human-readable domain names into IP addresses?', options: ['CSS', 'DNS', 'SQL', 'SSH'], correctIndex: 1, explanation: 'DNS resolves domain names like learnspace.edu to IP addresses.' }
      ];
    }
    if (hay.includes('excel') || hay.includes('power bi') || hay.includes('tableau') || hay.includes('bi')) {
      return [
        { question: 'Why use calculated measures (DAX / formulas) instead of hardcoded totals in dashboards?', options: ['They break on filter changes', 'They recalculate dynamically when filters or new rows update', 'They hide data accuracy', 'They disable sorting'], correctIndex: 1, explanation: 'Dynamic measures keep KPI cards accurate under every slice and filter.' },
        { question: 'Which visual works best to compare course completions across categories?', options: ['Clean bar chart', 'Cluttered 3D pie with 30 slices', 'Unlabeled scatter blob', 'Raw hex dump'], correctIndex: 0, explanation: 'Bar charts make categorical comparisons immediately legible.' },
        { question: 'On LearnSpace, what minimum course completion % unlocks the automatic certificate?', options: ['40%', '60%', '80%', '100% only'], correctIndex: 2, explanation: 'Every course unlocks its certificate independently once progress reaches ≥ 80%.' }
      ];
    }
    return [
      { question: `Which habit best supports mastering ${course ? course.title : 'this course'} in 90 days?`, options: ['Skipping all quizzes', 'Steady practice plus verifying each lesson with its quiz', 'Reading only once with no hands-on work', 'Hardcoding answers'], correctIndex: 1, explanation: 'Consistent practice + immediate quiz checks dramatically improve retention.' },
      { question: 'Why are lesson completion states stored per courseId and lessonId?', options: ['So one click completes everything', 'So completing a lesson in one course never affects other courses', 'To erase progress on refresh', 'To disable certificates'], correctIndex: 1, explanation: 'Scoped keys guarantee accurate, independent progress tracking per course.' },
      { question: 'What is the minimum overall course progress required to unlock a LearnSpace certificate?', options: ['25%', '50%', '80%', '100% only'], correctIndex: 2, explanation: 'Certificates unlock independently at 80% completion per course.' }
    ];
  }

  function getQuestionsForLesson(course, lesson) {
    const title = (course && course.title) || 'this course';
    const lTitle = (lesson && lesson.title) || 'this lesson';
    const pos = Number((lesson && lesson.position) || 1);
    const topicSet = getTopicBank(course, pos);

    // Combine 2–3 topic-specific MCQs + 1 lesson-position check (3–4 total MCQs every single lesson!)
    const posCheck = {
      1: {
        question: `What is the main goal of "${lTitle}" in ${title}?`,
        options: [
          `Build a clear roadmap, setup, and core mental model for ${title}`,
          'Skip straight to production without understanding fundamentals',
          'Ignore all validation checks permanently',
          'Memorize random error codes without running examples'
        ],
        correctIndex: 0,
        explanation: `Lesson 1 establishes your setup and core mental model before diving deeper into ${title}.`
      },
      2: {
        question: `When reading core concepts in "${lTitle}", why does separation of concerns matter?`,
        options: [
          'It merges everything into one giant unreadable file',
          'It organizes responsibilities into focused, maintainable modules',
          'It prevents automated testing',
          'It forces duplicate code everywhere'
        ],
        correctIndex: 1,
        explanation: 'Focused modules reduce bugs and make future updates far safer.'
      },
      3: {
        question: `In the hands-on workshop "${lTitle}", what should you verify first?`,
        options: [
          'Trust all incoming inputs without checks',
          'Validate inputs, handle edge cases, and test expected outputs',
          'Delete error handling silently',
          'Skip testing completely'
        ],
        correctIndex: 1,
        explanation: 'Early input validation and edge-case testing catch bugs before users hit them.'
      },
      4: {
        question: `Before shipping a final ${title} project, which trio matters most?`,
        options: [
          'Hardcoded secrets, skipped tests, and no docs',
          'Maintainability, security hygiene, and clear documentation',
          'Unused libraries and silent failures',
          'Committing .env files publicly'
        ],
        correctIndex: 1,
        explanation: 'Maintainable, secure, and documented projects hold up in real production.'
      }
    };

    const chosen = [topicSet[(pos - 1) % topicSet.length], topicSet[pos % topicSet.length], posCheck[pos] || posCheck[1]];
    if (pos === 2 || pos === 3) {
      chosen.push(topicSet[(pos + 1) % topicSet.length]);
    }
    return chosen;
  }

  function getCourseRecord(courseId, studentId = getStudentId()) {
    const all = readAll(studentId);
    const rec = all[courseId] || { quizzes: {}, unlockedNotified: false, completedAt: null };
    if (!rec.quizzes || typeof rec.quizzes !== 'object') rec.quizzes = {};
    return rec;
  }

  function saveQuizResult(courseId, lessonId, { scorePct, correctCount, totalCount, answers }, studentId = getStudentId()) {
    const all = readAll(studentId);
    const rec = getCourseRecord(courseId, studentId);
    const passed = Number(scorePct) >= LESSON_QUIZ_PASS;
    const prev = rec.quizzes[String(lessonId)];
    const bestScore = prev ? Math.max(Number(prev.bestScore || 0), Number(scorePct)) : Number(scorePct);

    const pad = String(lessonId).padStart(2, '0');
    rec.quizzes[String(lessonId)] = {
      lessonId: Number(lessonId),
      lessonKey: `lesson-${pad}`,
      lastScore: Number(scorePct),
      bestScore,
      correctCount: Number(correctCount),
      totalCount: Number(totalCount),
      passed: Boolean((prev && prev.passed) || passed),
      answers,
      attemptedAt: new Date().toISOString()
    };
    all[courseId] = rec;
    writeAll(all, studentId);
    return { record: rec, result: rec.quizzes[String(lessonId)], passedNow: passed };
  }

  function getCourseStats(courseId, totalLessons, studentId = getStudentId()) {
    const rec = getCourseRecord(courseId, studentId);
    const entries = Object.values(rec.quizzes);
    const completedIds = entries.filter((q) => q.passed).map((q) => Number(q.lessonId));
    const completedCount = completedIds.length;
    const safeTotal = Math.max(0, Number(totalLessons) || 0);
    const progressPct = safeTotal > 0 ? Math.min(100, Math.round((completedCount / safeTotal) * 100)) : 0;
    const scored = entries.filter((q) => typeof q.bestScore === 'number');
    const avgQuizScore = scored.length
      ? Math.round(scored.reduce((sum, q) => sum + Number(q.bestScore), 0) / scored.length)
      : 0;
    const certificateUnlocked = progressPct >= CERT_THRESHOLD;
    return {
      completedIds,
      completedCount,
      totalLessons: safeTotal,
      progressPct,
      avgQuizScore,
      certificateUnlocked,
      threshold: CERT_THRESHOLD,
      unlockedNotified: Boolean(rec.unlockedNotified),
      completedAt: rec.completedAt || null,
      quizzes: rec.quizzes
    };
  }

  function markCertificateNotified(courseId, studentId = getStudentId()) {
    const all = readAll(studentId);
    const rec = getCourseRecord(courseId, studentId);
    rec.unlockedNotified = true;
    if (!rec.completedAt) rec.completedAt = new Date().toISOString();
    all[courseId] = rec;
    writeAll(all, studentId);
  }

  function makeCertId(courseId) {
    const slug = String(courseId || 'COURSE').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
    const sid = getStudentId().replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || 'LS01';
    return `LS-${slug}-${sid}-80P`;
  }

  return {
    CERT_THRESHOLD,
    LESSON_QUIZ_PASS,
    getQuestionsForLesson,
    getCourseRecord,
    saveQuizResult,
    getCourseStats,
    markCertificateNotified,
    makeCertId
  };
})();
