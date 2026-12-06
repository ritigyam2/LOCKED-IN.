// Pure analytics & Smart To-Do Auto-Pomodoro suggestion helpers for Straight *A Girl (Page 2).
// Strictly uses shared/dateUtils.js local YYYY-MM-DD helpers so timezone shifts never occur.

import { addDaysISO, isValidISODate, parseISODateLocal } from './dateUtils.js';
import {
  FOCUS_CATEGORIES,
  FOCUS_CATEGORY_META,
  suggestPomodoroPlan,
} from './focusTimer.js';

/**
 * Resolve explicit category from task title/phase heuristics cleanly.
 */
export function inferFocusCategory({ title = '', phase = '', isCustomPractice = false } = {}) {
  const lower = String(title).toLowerCase();
  if (lower.includes('revision') || lower.includes('revise') || lower.includes('mock')) {
    return 'Revision';
  }
  if (lower.includes('practice') || lower.includes('lab') || lower.includes('pyq') || lower.includes('numerical')) {
    return 'Practice';
  }
  if (lower.includes('read') || lower.includes('chapter') || lower.includes('notes')) {
    return 'Reading';
  }
  if (lower.includes('project') || lower.includes('code') || lower.includes('build')) {
    return 'Project';
  }
  if (phase === 'pass2') return 'Revision';
  if (isCustomPractice) return 'Practice';
  return 'Study';
}

/**
 * Build smart Pomodoro suggestions from today's Page 1 DailyPlan units and custom schedule tasks.
 * Never mutates source structures. Clicking any item auto-populates Focus duration, cycles, category & unit link.
 */
export function deriveFocusSuggestions({
  dateISO,
  dailyPlans = {},
  units = [],
  customScheduleTasks = {},
  preferredFocusMin = 50,
} = {}) {
  const unitMap = new Map(units.map((u) => [u.id, u]));
  const plan = isValidISODate(dateISO) ? dailyPlans[dateISO] : null;
  const suggestions = [];

  if (plan && Array.isArray(plan.unitIds)) {
    for (const unitId of plan.unitIds) {
      const unit = unitMap.get(unitId);
      if (!unit || unit.completed) continue;
      const estimatedMinutes = Number(unit.estimatedMinutes) || 60;
      const split = suggestPomodoroPlan(estimatedMinutes, preferredFocusMin);
      const category = inferFocusCategory({ title: unit.title, phase: plan.phase });
      suggestions.push({
        suggestionId: `unit-${unit.id}`,
        source: 'syllabus-unit',
        taskTitle: `${unit.subjectId ? unit.subjectId.toUpperCase() : 'UNIT'} · ${unit.title}`,
        estimatedMinutes,
        ...split,
        category,
        subjectId: unit.subjectId || null,
        unitId: unit.id,
        badge: `${split.cyclesPlanned}x${split.focusMinutes}m`,
      });
    }
  }

  const customList = Array.isArray(customScheduleTasks?.[dateISO]) ? customScheduleTasks[dateISO] : [];
  for (const task of customList) {
    if (!task || task.completed) continue;
    const estimatedMinutes = Number(task.durationMinutes) || 45;
    const split = suggestPomodoroPlan(estimatedMinutes, preferredFocusMin);
    suggestions.push({
      suggestionId: `custom-${task.id}`,
      source: 'daily-task',
      taskTitle: task.title,
      estimatedMinutes,
      ...split,
      category: inferFocusCategory({ title: task.title, isCustomPractice: true }),
      subjectId: null,
      unitId: null,
      badge: `${split.cyclesPlanned}x${split.focusMinutes}m`,
    });
  }

  // Fallback to top uncompleted units overall if today's plan has everything done!
  if (suggestions.length === 0) {
    for (const unit of units) {
      if (unit.completed) continue;
      const estimatedMinutes = Number(unit.estimatedMinutes) || 50;
      const split = suggestPomodoroPlan(estimatedMinutes, preferredFocusMin);
      suggestions.push({
        suggestionId: `backlog-${unit.id}`,
        source: 'backlog-unit',
        taskTitle: `${unit.subjectId ? unit.subjectId.toUpperCase() : 'UNIT'} · ${unit.title}`,
        estimatedMinutes,
        ...split,
        category: 'Revision',
        subjectId: unit.subjectId || null,
        unitId: unit.id,
        badge: `${split.cyclesPlanned}x${split.focusMinutes}m`,
      });
      if (suggestions.length >= 6) break;
    }
  }

  return suggestions;
}

/**
 * Aggregate category breakdown rows sorted by highest focused minutes first.
 */
export function aggregateCategoryBreakdown(sessions = []) {
  const byCategory = new Map();
  let totalMinutes = 0;

  for (const s of sessions) {
    const mins = Math.max(0, Number(s?.actualMinutes) || 0);
    if (mins <= 0) continue;
    const cat = FOCUS_CATEGORIES.includes(s.category) ? s.category : 'Study';
    byCategory.set(cat, (byCategory.get(cat) || 0) + mins);
    totalMinutes += mins;
  }

  return Array.from(byCategory.entries())
    .map(([category, minutes]) => {
      const meta = FOCUS_CATEGORY_META[category] || FOCUS_CATEGORY_META.Study;
      return {
        category,
        minutes: Math.round(minutes),
        hours: Number((minutes / 60).toFixed(2)),
        percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
        color: meta.color,
        softBg: meta.softBg,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

/**
 * Always return all 6 categories (including 0-minute baselines) so charts remain visual cleanly.
 */
export function aggregateAllCategories(sessions = []) {
  const byCategory = new Map(FOCUS_CATEGORIES.map((c) => [c, 0]));
  let totalMinutes = 0;

  for (const s of sessions) {
    const mins = Math.max(0, Number(s?.actualMinutes) || 0);
    if (mins <= 0) continue;
    const cat = FOCUS_CATEGORIES.includes(s.category) ? s.category : 'Study';
    byCategory.set(cat, (byCategory.get(cat) || 0) + mins);
    totalMinutes += mins;
  }

  return FOCUS_CATEGORIES.map((category) => {
    const minutes = byCategory.get(category) || 0;
    const meta = FOCUS_CATEGORY_META[category] || FOCUS_CATEGORY_META.Study;
    return {
      category,
      minutes: Math.round(minutes),
      hours: Number((minutes / 60).toFixed(2)),
      percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
      color: meta.color,
      softBg: meta.softBg,
    };
  });
}

/**
 * Aggregate subject focus minutes across sessions.
 */
export function aggregateSubjectBreakdown(sessions = [], subjects = []) {
  const nameMap = new Map(subjects.map((s) => [s.id, s.shortName || s.name || s.id.toUpperCase()]));
  const bySub = new Map();
  let totalMinutes = 0;

  for (const s of sessions) {
    const mins = Math.max(0, Number(s?.actualMinutes) || 0);
    if (mins <= 0) continue;
    const key = s.subjectId || 'general';
    bySub.set(key, (bySub.get(key) || 0) + mins);
    totalMinutes += mins;
  }

  return Array.from(bySub.entries())
    .map(([subjectId, minutes]) => ({
      subjectId,
      label: subjectId === 'general' ? 'General & Deep Work' : nameMap.get(subjectId) || subjectId.toUpperCase(),
      minutes: Math.round(minutes),
      hours: Number((minutes / 60).toFixed(2)),
      percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

/**
 * Aggregate non-empty early exit / distraction trigger counts.
 */
export function aggregateExitReasons(sessions = []) {
  const counts = new Map();
  for (const s of sessions) {
    if (!s?.exitReason) continue;
    counts.set(s.exitReason, (counts.get(s.exitReason) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Build single-day focus summary & session ledger.
 */
export function buildDailyFocusSummary({
  dateISO,
  sessions = [],
  subjects = [],
  dailyGoalHours = 6,
} = {}) {
  const daySessions = sessions.filter((s) => s && s.sessionDate === dateISO);
  const focusedMinutes = Math.round(
    daySessions.reduce((acc, s) => acc + Math.max(0, Number(s.actualMinutes) || 0), 0)
  );
  const breakMinutes = Math.round(
    daySessions.reduce((acc, s) => acc + Math.max(0, Number(s.breakMinutes) || 0), 0)
  );
  const distractionCount = daySessions.reduce(
    (acc, s) => acc + Math.max(0, Number(s.distractionCount) || 0),
    0
  );
  const longestBlockMinutes = daySessions.reduce(
    (max, s) => Math.max(max, Math.round(Number(s.actualMinutes) || 0)),
    0
  );
  const goalMin = Math.max(1, Math.round(Number(dailyGoalHours || 6) * 60));
  const goalPercentage = Math.min(200, Math.round((focusedMinutes / goalMin) * 100));

  return {
    range: 'daily',
    dateISO,
    focusedMinutes,
    focusedHours: Number((focusedMinutes / 60).toFixed(2)),
    breakMinutes,
    goalHours: Number(dailyGoalHours || 6),
    goalPercentage,
    sessionCount: daySessions.length,
    completedCycles: daySessions.reduce((acc, s) => acc + (Number(s.cyclesCompleted) || 0), 0),
    distractionCount,
    longestBlockMinutes,
    categoryBreakdown: aggregateCategoryBreakdown(daySessions),
    allCategoryBreakdown: aggregateAllCategories(daySessions),
    subjectBreakdown: aggregateSubjectBreakdown(daySessions, subjects),
    exitReasons: aggregateExitReasons(daySessions),
    sessions: daySessions,
  };
}

/**
 * Build rolling 7-day focus summary ending on endDateISO (inclusive).
 */
export function buildWeeklyFocusSummary({
  endDateISO,
  sessions = [],
  subjects = [],
  dailyGoalHours = 6,
} = {}) {
  const days = [];
  const dateSet = new Set();
  const goalMin = Math.max(1, Math.round(Number(dailyGoalHours || 6) * 60));

  for (let offset = -6; offset <= 0; offset += 1) {
    const dISO = addDaysISO(endDateISO, offset);
    dateSet.add(dISO);
    const dObj = parseISODateLocal(dISO);
    const label = dObj
      ? dObj.toLocaleDateString('en-US', { weekday: 'short' })
      : dISO.slice(5);
    const dayMins = Math.round(
      sessions
        .filter((s) => s && s.sessionDate === dISO)
        .reduce((acc, s) => acc + Math.max(0, Number(s.actualMinutes) || 0), 0)
    );
    days.push({
      dateISO: dISO,
      label,
      focusedMinutes: dayMins,
      focusedHours: Number((dayMins / 60).toFixed(2)),
      goalMet: dayMins >= goalMin,
      halfGoalMet: dayMins >= goalMin * 0.5,
    });
  }

  const windowSessions = sessions.filter((s) => s && dateSet.has(s.sessionDate));
  const totalMinutes = days.reduce((acc, d) => acc + d.focusedMinutes, 0);
  const bestDay = days.reduce(
    (best, cur) => (cur.focusedMinutes > (best?.focusedMinutes ?? -1) ? cur : best),
    null
  );

  return {
    range: 'weekly',
    startDateISO: days[0]?.dateISO || endDateISO,
    endDateISO,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(2)),
    dailyGoalHours: Number(dailyGoalHours || 6),
    consistencyDays: days.filter((d) => d.halfGoalMet).length,
    bestDay,
    days,
    categoryBreakdown: aggregateCategoryBreakdown(windowSessions),
    allCategoryBreakdown: aggregateAllCategories(windowSessions),
    subjectBreakdown: aggregateSubjectBreakdown(windowSessions, subjects),
    exitReasons: aggregateExitReasons(windowSessions),
    sessionCount: windowSessions.length,
  };
}

/**
 * Build full calendar-month summary & intensity heat tiles for YYYY-MM.
 */
export function buildMonthlyFocusSummary({
  dateISO,
  sessions = [],
  subjects = [],
  dailyGoalHours = 6,
} = {}) {
  const yearMonth = isValidISODate(dateISO) ? dateISO.slice(0, 7) : '2026-12';
  const [year, month] = yearMonth.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const goalMin = Math.max(1, Math.round(Number(dailyGoalHours || 6) * 60));

  const dayTotals = new Map();
  const monthSessions = [];
  for (const s of sessions) {
    if (!s || typeof s.sessionDate !== 'string' || !s.sessionDate.startsWith(yearMonth)) continue;
    monthSessions.push(s);
    const prev = dayTotals.get(s.sessionDate) || 0;
    dayTotals.set(s.sessionDate, prev + Math.max(0, Number(s.actualMinutes) || 0));
  }

  const days = [];
  const weeklyCurve = [
    { label: 'Wk 1', focusedMinutes: 0, focusedHours: 0 },
    { label: 'Wk 2', focusedMinutes: 0, focusedHours: 0 },
    { label: 'Wk 3', focusedMinutes: 0, focusedHours: 0 },
    { label: 'Wk 4', focusedMinutes: 0, focusedHours: 0 },
    { label: 'Wk 5', focusedMinutes: 0, focusedHours: 0 },
  ];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dISO = `${yearMonth}-${String(d).padStart(2, '0')}`;
    const mins = Math.round(dayTotals.get(dISO) || 0);
    const ratio = mins / goalMin;
    const intensity =
      mins === 0 ? 0 : ratio >= 1 ? 4 : ratio >= 0.65 ? 3 : ratio >= 0.3 ? 2 : 1;
    const weekIdx = Math.min(4, Math.floor((d - 1) / 7));
    weeklyCurve[weekIdx].focusedMinutes += mins;
    weeklyCurve[weekIdx].focusedHours = Number((weeklyCurve[weekIdx].focusedMinutes / 60).toFixed(2));
    days.push({
      dateISO: dISO,
      dayNumber: d,
      focusedMinutes: mins,
      focusedHours: Number((mins / 60).toFixed(2)),
      intensity,
    });
  }

  const totalMinutes = days.reduce((acc, d) => acc + d.focusedMinutes, 0);
  const activeDays = days.filter((d) => d.focusedMinutes > 0).length;

  return {
    range: 'monthly',
    yearMonth,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(2)),
    activeDays,
    avgSessionMinutes:
      monthSessions.length > 0 ? Math.round(totalMinutes / monthSessions.length) : 0,
    dailyGoalHours: Number(dailyGoalHours || 6),
    days,
    weeklyCurve,
    categoryBreakdown: aggregateCategoryBreakdown(monthSessions),
    allCategoryBreakdown: aggregateAllCategories(monthSessions),
    subjectBreakdown: aggregateSubjectBreakdown(monthSessions, subjects),
    exitReasons: aggregateExitReasons(monthSessions),
    sessionCount: monthSessions.length,
  };
}

/**
 * Unified report selector supporting 'daily' | 'weekly' | 'monthly'.
 */
export function buildFocusReport({
  range = 'weekly',
  dateISO,
  sessions = [],
  subjects = [],
  dailyGoalHours = 6,
} = {}) {
  if (range === 'daily') {
    return buildDailyFocusSummary({ dateISO, sessions, subjects, dailyGoalHours });
  }
  if (range === 'monthly') {
    return buildMonthlyFocusSummary({ dateISO, sessions, subjects, dailyGoalHours });
  }
  return buildWeeklyFocusSummary({ endDateISO: dateISO, sessions, subjects, dailyGoalHours });
}
