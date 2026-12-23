/* LearnSpace — 90-Day Study Plan Generator & localStorage Progress Tracker
 * Stores per-student day-by-day & phase-by-phase completion locally in localStorage
 * keyed by student ID so accounts remain strictly isolated.
 */

window.LearnSpaceStudyPlan = (function () {
  const PREFIX = 'learnspace_studyplan_v1_';
  const TOTAL_DAYS = 90;

  function storageKey(studentId) {
    return `${PREFIX}${studentId || 'guest'}`;
  }

  function readStore(studentId) {
    try {
      const raw = localStorage.getItem(storageKey(studentId));
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeStore(studentId, store) {
    try {
      localStorage.setItem(storageKey(studentId), JSON.stringify(store));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function buildPhases(course) {
    const title = (course && course.title) || 'this course';
    const category = (course && course.category) || 'Core Tech';
    return [
      {
        number: 1,
        label: 'Phase 1: Foundations',
        range: 'Days 1–30',
        weeksLabel: 'Weeks 1–4',
        startDay: 1,
        endDay: 30,
        focus: `Environment setup, core fundamentals, and guided beginner exercises for ${title}.`,
        weeks: [
          { week: 1, days: 'Days 1–7', startDay: 1, endDay: 7, title: `Orientation, roadmap & ${title} setup` },
          { week: 2, days: 'Days 8–14', startDay: 8, endDay: 14, title: `Core syntax, primitives & ${category} basics` },
          { week: 3, days: 'Days 15–21', startDay: 15, endDay: 21, title: 'Control flow, structures & hands-on drills' },
          { week: 4, days: 'Days 22–30', startDay: 22, endDay: 30, title: 'Foundation mini-lab & Phase 1 checkpoint' }
        ]
      },
      {
        number: 2,
        label: 'Phase 2: Core Concepts & Practice',
        range: 'Days 31–60',
        weeksLabel: 'Weeks 5–8',
        startDay: 31,
        endDay: 60,
        focus: `Deep dive into architecture, reusable patterns, debugging, and applied ${category} workflows.`,
        weeks: [
          { week: 5, days: 'Days 31–37', startDay: 31, endDay: 37, title: `Intermediate patterns & modularity in ${title}` },
          { week: 6, days: 'Days 38–44', startDay: 38, endDay: 44, title: 'Data handling, validation & error resilience' },
          { week: 7, days: 'Days 45–52', startDay: 45, endDay: 52, title: 'Guided implementation lab & optimization' },
          { week: 8, days: 'Days 53–60', startDay: 53, endDay: 60, title: 'Applied practice sprint & Phase 2 review' }
        ]
      },
      {
        number: 3,
        label: 'Phase 3: Projects & Assessment',
        range: 'Days 61–90',
        weeksLabel: 'Weeks 9–12',
        startDay: 61,
        endDay: 90,
        focus: 'Capstone project build, production readiness, final quiz (70% pass mark), and automatic certificate.',
        weeks: [
          { week: 9, days: 'Days 61–67', startDay: 61, endDay: 67, title: `Capstone project design for ${title}` },
          { week: 10, days: 'Days 68–75', startDay: 68, endDay: 75, title: 'Build, test & refine project features' },
          { week: 11, days: 'Days 76–83', startDay: 76, endDay: 83, title: 'Production best practices & full revision' },
          { week: 12, days: 'Days 84–90', startDay: 84, endDay: 90, title: 'Final quiz (≥ 70%) & automatic certificate' }
        ]
      }
    ];
  }

  function getActiveStudentId() {
    const user = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return user && user.id ? String(user.id) : 'guest';
  }

  function getEntry(courseId, studentId = getActiveStudentId()) {
    const store = readStore(studentId);
    const entry = store[courseId] || { completedDays: [], completedPhases: [], startedAt: null };
    entry.completedDays = Array.from(
      new Set((entry.completedDays || []).map(Number).filter((d) => d >= 1 && d <= TOTAL_DAYS))
    ).sort((a, b) => a - b);
    entry.completedPhases = Array.from(
      new Set((entry.completedPhases || []).filter((id) => /^phase-[1-3]$/.test(String(id))))
    );
    return entry;
  }

  function ensureStartDate(courseId, fallbackIso, studentId = getActiveStudentId()) {
    const store = readStore(studentId);
    const entry = getEntry(courseId, studentId);
    if (!entry.startedAt) {
      entry.startedAt = fallbackIso || new Date().toISOString();
      store[courseId] = entry;
      writeStore(studentId, store);
    }
    return entry.startedAt;
  }

  function getTargetDateIso(startIso) {
    const base = startIso ? new Date(startIso) : new Date();
    if (Number.isNaN(base.getTime())) return new Date(Date.now() + TOTAL_DAYS * 86400000).toISOString();
    const target = new Date(base.getTime());
    target.setDate(target.getDate() + TOTAL_DAYS);
    return target.toISOString();
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function getSchedule(startIso) {
    const actualStart = startIso || new Date().toISOString();
    const targetIso = getTargetDateIso(actualStart);
    return {
      startIso: actualStart,
      targetIso,
      startLabel: formatDate(actualStart),
      targetLabel: formatDate(targetIso)
    };
  }

  const PHASE_RANGES = {
    1: { id: 'phase-1', startDay: 1, endDay: 30 },
    2: { id: 'phase-2', startDay: 31, endDay: 60 },
    3: { id: 'phase-3', startDay: 61, endDay: 90 }
  };

  function saveCompletedDays(courseId, daysArray, fallbackStartIso, studentId = getActiveStudentId(), explicitPhases = null) {
    const store = readStore(studentId);
    const current = getEntry(courseId, studentId);
    const cleaned = Array.from(
      new Set(daysArray.map(Number).filter((d) => d >= 1 && d <= TOTAL_DAYS))
    ).sort((a, b) => a - b);
    const daySet = new Set(cleaned);

    // Sync each phase ID strictly based on its own 30-day range (never affecting sibling phases)
    const derivedPhases = [];
    [1, 2, 3].forEach((num) => {
      const r = PHASE_RANGES[num];
      let allPhaseDays = true;
      for (let d = r.startDay; d <= r.endDay; d++) {
        if (!daySet.has(d)) {
          allPhaseDays = false;
          break;
        }
      }
      if (allPhaseDays) derivedPhases.push(r.id);
    });

    const next = {
      ...current,
      completedDays: cleaned,
      completedPhases: Array.isArray(explicitPhases) ? explicitPhases : derivedPhases,
      startedAt: current.startedAt || fallbackStartIso || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    store[courseId] = next;
    writeStore(studentId, store);
    document.dispatchEvent(
      new CustomEvent('learnspace:studyplan-updated', { detail: { courseId, studentId, entry: next } })
    );
    return getProgress(courseId, next.startedAt, studentId);
  }

  function togglePhase(courseId, phaseNumber, fallbackStartIso, studentId = getActiveStudentId()) {
    const num = Number(phaseNumber);
    const range = PHASE_RANGES[num];
    if (!range) return getProgress(courseId, fallbackStartIso, studentId);

    const entry = getEntry(courseId, studentId);
    const set = new Set(entry.completedDays);
    const phaseSet = new Set(entry.completedPhases);
    const currentlyDone = phaseSet.has(range.id);

    // Update ONLY this unique phase ID and its exact 30-day slice
    for (let d = range.startDay; d <= range.endDay; d++) {
      if (currentlyDone) set.delete(d);
      else set.add(d);
    }
    if (currentlyDone) phaseSet.delete(range.id);
    else phaseSet.add(range.id);

    return saveCompletedDays(courseId, Array.from(set), fallbackStartIso, studentId, Array.from(phaseSet));
  }

  function toggleDay(courseId, day, fallbackStartIso, studentId = getActiveStudentId()) {
    const entry = getEntry(courseId, studentId);
    const set = new Set(entry.completedDays);
    const d = Number(day);
    if (set.has(d)) set.delete(d);
    else set.add(d);
    return saveCompletedDays(courseId, Array.from(set), fallbackStartIso, studentId);
  }

  function toggleRange(courseId, startDay, endDay, fallbackStartIso, studentId = getActiveStudentId()) {
    const entry = getEntry(courseId, studentId);
    const set = new Set(entry.completedDays);
    let allDone = true;
    for (let d = startDay; d <= endDay; d++) {
      if (!set.has(d)) {
        allDone = false;
        break;
      }
    }
    for (let d = startDay; d <= endDay; d++) {
      if (allDone) set.delete(d);
      else set.add(d);
    }
    return saveCompletedDays(courseId, Array.from(set), fallbackStartIso, studentId);
  }

  function getProgress(courseId, fallbackStartIso, studentId = getActiveStudentId()) {
    const entry = getEntry(courseId, studentId);
    const set = new Set(entry.completedDays);
    const phaseSet = new Set(entry.completedPhases);
    const done = set.size;
    const pct = Math.round((done / TOTAL_DAYS) * 100);
    const schedule = getSchedule(entry.startedAt || fallbackStartIso);
    const phases = [1, 2, 3].map((num) => {
      const p = PHASE_RANGES[num];
      let count = 0;
      const total = p.endDay - p.startDay + 1;
      for (let d = p.startDay; d <= p.endDay; d++) if (set.has(d)) count++;
      const isComplete = phaseSet.has(p.id) || count === total;
      return {
        number: num,
        id: p.id,
        startDay: p.startDay,
        endDay: p.endDay,
        completedCount: count,
        totalCount: total,
        pct: Math.round((count / total) * 100),
        isComplete
      };
    });
    return {
      totalDays: TOTAL_DAYS,
      completedDays: entry.completedDays,
      completedPhases: Array.from(phaseSet),
      completedCount: done,
      progressPct: pct,
      phases,
      schedule
    };
  }

  function getLocalEnrollments(studentId = getActiveStudentId()) {
    const store = readStore(studentId);
    return Object.entries(store)
      .filter(([, entry]) => entry && entry.enrolled)
      .map(([courseId, entry]) => {
        const prog = getProgress(courseId, entry.startedAt, studentId);
        return {
          courseId,
          enrolledAt: entry.startedAt,
          targetDate: prog.schedule.targetIso,
          completedLessons: 0,
          totalLessons: 4,
          progressPct: prog.progressPct,
          bestQuizScore: null,
          certificateId: null,
          status: prog.progressPct >= 100 ? 'completed' : 'ongoing'
        };
      });
  }

  function enrollLocal(courseId, studentId = getActiveStudentId()) {
    const store = readStore(studentId);
    const current = getEntry(courseId, studentId);
    const startedAt = current.startedAt || new Date().toISOString();
    store[courseId] = {
      ...current,
      enrolled: true,
      startedAt,
      updatedAt: new Date().toISOString()
    };
    writeStore(studentId, store);
    return getProgress(courseId, startedAt, studentId);
  }

  function isEnrolledLocal(courseId, studentId = getActiveStudentId()) {
    const store = readStore(studentId);
    return Boolean(store[courseId] && store[courseId].enrolled);
  }

  return {
    TOTAL_DAYS,
    buildPhases,
    getEntry,
    ensureStartDate,
    enrollLocal,
    isEnrolledLocal,
    getLocalEnrollments,
    getSchedule,
    formatDate,
    toggleDay,
    toggleRange,
    togglePhase,
    getProgress
  };
})();
