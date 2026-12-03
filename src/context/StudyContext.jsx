import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
  INITIAL_HABITS,
  getLocalTodayISO,
} from '../data/studyData';

const STORAGE_KEY = 'locked-in-study-tracker-v1';

const StudyContext = createContext(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function StudyProvider({ children }) {
  const persisted = useMemo(() => loadPersistedState(), []);

  const [completedUnitIds, setCompletedUnitIds] = useState(
    () => persisted?.completedUnitIds ?? []
  );
  const [extraTaskCompletions, setExtraTaskCompletions] = useState(
    () => persisted?.extraTaskCompletions ?? {}
  );
  const [customUnitMeta, setCustomUnitMeta] = useState(
    () => persisted?.customUnitMeta ?? {}
  );
  const [customScheduleTasks, setCustomScheduleTasks] = useState(
    () => persisted?.customScheduleTasks ?? {}
  );
  const [habits, setHabits] = useState(
    () => persisted?.habits ?? INITIAL_HABITS
  );
  const [habitLog, setHabitLog] = useState(
    () => persisted?.habitLog ?? {}
  );

  const todayISO = getLocalTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Persist everything automatically to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completedUnitIds,
          extraTaskCompletions,
          customUnitMeta,
          customScheduleTasks,
          habits,
          habitLog,
        })
      );
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [
    completedUnitIds,
    extraTaskCompletions,
    customUnitMeta,
    customScheduleTasks,
    habits,
    habitLog,
  ]);

  // Derived units with completion & custom titles merged
  const units = useMemo(() => {
    const doneSet = new Set(completedUnitIds);
    return INITIAL_UNITS.map((u) => {
      const override = customUnitMeta[u.id];
      return {
        ...u,
        title: override?.title ?? u.title,
        topics: override?.topics ?? u.topics,
        isPlaceholder: override?.title ? false : Boolean(u.isPlaceholder),
        completed: doneSet.has(u.id),
      };
    });
  }, [completedUnitIds, customUnitMeta]);

  const unitMap = useMemo(() => {
    const map = {};
    for (const u of units) map[u.id] = u;
    return map;
  }, [units]);

  // Derived subjects with dynamically calculated unit counts & percentage
  const subjects = useMemo(() => {
    return SUBJECTS.map((subj) => {
      const subjUnits = units.filter((u) => u.subjectId === subj.id);
      const completedCount = subjUnits.filter((u) => u.completed).length;
      const totalCount = subjUnits.length;
      const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      const exam = EXAMS.find((e) => e.subjectId === subj.id);
      return {
        ...subj,
        units: subjUnits,
        completedUnits: completedCount,
        totalUnits: totalCount,
        percentage,
        exam,
      };
    });
  }, [units]);

  // Overall syllabus progress calculated dynamically from units
  const overallProgress = useMemo(() => {
    const total = units.length;
    const completed = units.filter((u) => u.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percentage };
  }, [units]);

  // Actions
  const toggleUnit = (unitId) => {
    setCompletedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  const toggleExtraTask = (taskId) => {
    setExtraTaskCompletions((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }));
  };

  const updateUnitDetails = (unitId, title, topics) => {
    setCustomUnitMeta((prev) => ({
      ...prev,
      [unitId]: {
        title: title.trim() || prev[unitId]?.title,
        topics: topics.trim() || prev[unitId]?.topics,
      },
    }));
  };

  const addCustomDateTask = (dateISO, title, durationMinutes) => {
    if (!title.trim()) return;
    const newTask = {
      id: `custom-${dateISO}-${Date.now()}`,
      title: title.trim(),
      durationMinutes: Number(durationMinutes) || 60,
      completed: false,
    };
    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: [...(prev[dateISO] ?? []), newTask],
    }));
  };

  const toggleCustomDateTask = (dateISO, taskId) => {
    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteCustomDateTask = (dateISO, taskId) => {
    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).filter((t) => t.id !== taskId),
    }));
  };

  // Self-care actions (keyed per date so new days automatically begin fresh)
  const toggleHabit = (dateISO, habitId) => {
    setHabitLog((prev) => {
      const dayRecord = prev[dateISO] ?? {};
      return {
        ...prev,
        [dateISO]: {
          ...dayRecord,
          [habitId]: !dayRecord[habitId],
        },
      };
    });
  };

  const addHabit = (name) => {
    if (!name.trim()) return;
    setHabits((prev) => [
      ...prev,
      { id: `habit-${Date.now()}`, name: name.trim() },
    ]);
  };

  const renameHabit = (habitId, newName) => {
    if (!newName.trim()) return;
    setHabits((prev) =>
      prev.map((h) => (h.id === habitId ? { ...h, name: newName.trim() } : h))
    );
  };

  const deleteHabit = (habitId) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const getDailyPlanDetails = (dateISO) => {
    const plan = DAILY_PLANS[dateISO] ?? null;
    const planUnits = plan ? plan.unitIds.map((id) => unitMap[id]).filter(Boolean) : [];
    const extraTasks = plan
      ? plan.extraTasks.map((t) => ({
          ...t,
          completed: Boolean(extraTaskCompletions[t.id]),
        }))
      : [];
    const customTasks = customScheduleTasks[dateISO] ?? [];
    const exam = EXAMS.find((e) => e.date === dateISO) ?? null;

    // Totals for summary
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
  };

  const value = {
    todayISO,
    selectedDate,
    setSelectedDate,
    subjects,
    units,
    unitMap,
    exams: EXAMS,
    dailyPlans: DAILY_PLANS,
    overallProgress,
    toggleUnit,
    toggleExtraTask,
    updateUnitDetails,
    addCustomDateTask,
    toggleCustomDateTask,
    deleteCustomDateTask,
    habits,
    habitLog,
    toggleHabit,
    addHabit,
    renameHabit,
    deleteHabit,
    getDailyPlanDetails,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
