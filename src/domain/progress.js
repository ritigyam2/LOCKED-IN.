// Pure canonical progress & domain derivations (Single Source of Truth = unit completion state).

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
