// Pure canonical progress & domain derivations (Single Source of Truth = unit completion state).
import { addDaysISO } from '../../../shared/dateUtils.js';

export function deriveUnits(initialUnits, completedUnitIds, customUnitMeta) {
  const doneSet = new Set(completedUnitIds || []);
  return initialUnits.map((u) => {
    const override = customUnitMeta?.[u.id];
    return {
      ...u,
      title: override?.title ?? u.title,
      topics: override?.topics ?? u.topics,
      isPlaceholder: override?.title ? false : Boolean(u.isPlaceholder),
      completed: doneSet.has(u.id),
    };
  });
}

export function deriveSubjects(subjectDefs, derivedUnits, exams) {
  return subjectDefs.map((subj) => {
    const subjUnits = derivedUnits.filter((u) => u.subjectId === subj.id);
    const completedCount = subjUnits.filter((u) => u.completed).length;
    const totalCount = subjUnits.length;
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const exam = exams.find((e) => e.subjectId === subj.id);
    return {
      ...subj,
      units: subjUnits,
      completedUnits: completedCount,
      totalUnits: totalCount,
      percentage,
      exam,
    };
  });
}

export function deriveOverallProgress(derivedUnits) {
  const total = derivedUnits.length;
  const completed = derivedUnits.filter((u) => u.completed).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percentage };
}

export function deriveDailyPlanDetails({
  dateISO,
  dailyPlans,
  unitMap,
  extraTaskCompletions,
  customScheduleTasks,
  exams,
}) {
  const plan = dailyPlans[dateISO] ?? null;
  const planUnits = plan ? plan.unitIds.map((id) => unitMap[id]).filter(Boolean) : [];
  const extraTasks = plan
    ? plan.extraTasks.map((t) => ({
        ...t,
        completed: Boolean(extraTaskCompletions?.[t.id]),
      }))
    : [];
  const customTasks = customScheduleTasks?.[dateISO] ?? [];
  const exam = exams.find((e) => e.date === dateISO) ?? null;

  const allTasksCount = planUnits.length + extraTasks.length + customTasks.length;
  const completedCount =
    planUnits.filter((u) => u.completed).length +
    extraTasks.filter((t) => t.completed).length +
    customTasks.filter((t) => t.completed).length;
  const totalMinutes =
    planUnits.reduce((sum, u) => sum + u.estimatedMinutes, 0) +
    extraTasks.reduce((sum, t) => sum + t.durationMinutes, 0) +
    customTasks.reduce((sum, t) => sum + t.durationMinutes, 0);

  return {
    dateISO,
    plan,
    planUnits,
    extraTasks,
    customTasks,
    exam,
    allTasksCount,
    completedCount,
    remainingCount: Math.max(0, allTasksCount - completedCount),
    totalMinutes,
  };
}

export function deriveStudyStreakStats({
  units,
  dailyPlans,
  extraTaskCompletions,
  customScheduleTasks,
  focusSessions = [],
  todayISO,
}) {
  const unitMap = {};
  let totalStudiedMinutes = 0;

  for (const u of units || []) {
    unitMap[u.id] = u;
    if (u.completed) {
      totalStudiedMinutes += u.estimatedMinutes || 0;
    }
  }

  const activeDateSet = new Set();

  for (const [dateISO, plan] of Object.entries(dailyPlans || {})) {
    let hasCompleted = false;
    for (const uid of plan.unitIds || []) {
      if (unitMap[uid]?.completed) {
        hasCompleted = true;
        break;
      }
    }
    for (const t of plan.extraTasks || []) {
      if (extraTaskCompletions?.[t.id]) {
        totalStudiedMinutes += t.durationMinutes || 0;
        hasCompleted = true;
      }
    }
    if (hasCompleted) {
      activeDateSet.add(dateISO);
    }
  }

  for (const [dateISO, tasks] of Object.entries(customScheduleTasks || {})) {
    let hasCompletedCustom = false;
    for (const ct of tasks || []) {
      if (ct.completed) {
        totalStudiedMinutes += ct.durationMinutes || 0;
        hasCompletedCustom = true;
      }
    }
    if (hasCompletedCustom) {
      activeDateSet.add(dateISO);
    }
  }

  for (const session of focusSessions || []) {
    const mins = Math.round(Number(session?.actualMinutes) || 0);
    if (mins > 0 && typeof session?.sessionDate === 'string' && session.sessionDate.length === 10) {
      totalStudiedMinutes += mins;
      activeDateSet.add(session.sessionDate);
    }
  }

  const sortedActiveDates = Array.from(activeDateSet).sort();

  let longestStreak = 0;
  let running = 0;
  let prev = null;
  for (const d of sortedActiveDates) {
    if (prev && addDaysISO(prev, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prev = d;
  }

  let currentStreak = 0;
  if (todayISO) {
    const yesterdayISO = addDaysISO(todayISO, -1);
    let anchor = activeDateSet.has(todayISO)
      ? todayISO
      : activeDateSet.has(yesterdayISO)
      ? yesterdayISO
      : null;
    while (anchor && activeDateSet.has(anchor)) {
      currentStreak += 1;
      anchor = addDaysISO(anchor, -1);
    }
  }

  const totalHours = Math.round((totalStudiedMinutes / 60) * 10) / 10;
  const scheduledDates = Object.keys(dailyPlans || {}).sort();

  return {
    currentStreak,
    longestStreak,
    totalStudiedMinutes,
    totalHours,
    activeDates: sortedActiveDates,
    studiedToday: Boolean(todayISO && activeDateSet.has(todayISO)),
    scheduledDates,
  };
}
