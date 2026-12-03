import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
  INITIAL_HABITS,
  getLocalTodayISO,
} from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';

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
  const [calendarEvents, setCalendarEvents] = useState(
    () => persisted?.calendarEvents ?? {}
  );
  const [soundEnabled, setSoundEnabled] = useState(
    () => (persisted?.soundEnabled !== undefined ? Boolean(persisted.soundEnabled) : true)
  );

  const todayISO = getLocalTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Sync SoundManager enabled flag
  useEffect(() => {
    SoundManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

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
          calendarEvents,
          soundEnabled,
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
    calendarEvents,
    soundEnabled,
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
  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      SoundManager.setEnabled(next);
      if (next) SoundManager.playClick();
      return next;
    });
  };

  const toggleUnit = (unitId) => {
    const isCurrentlyCompleted = completedUnitIds.includes(unitId);
    if (isCurrentlyCompleted) {
      SoundManager.playTaskUncheck();
    } else {
      const targetUnit = unitMap[unitId];
      const targetSubject = targetUnit
        ? subjects.find((s) => s.id === targetUnit.subjectId)
        : null;
      const completesSubject =
        targetSubject &&
        targetSubject.completedUnits < targetSubject.totalUnits &&
        targetSubject.completedUnits + 1 === targetSubject.totalUnits;

      // Check if completing this unit completes the currently selected day (or today's plan)
      const checkDateComplete = (dateKey) => {
        const d = getDailyPlanDetails(dateKey);
        return (
          d.allTasksCount > 0 &&
          d.planUnits.some((u) => u.id === unitId) &&
          d.completedCount < d.allTasksCount &&
          d.completedCount + 1 === d.allTasksCount
        );
      };
      const completesDay =
        checkDateComplete(selectedDate) ||
        (todayISO !== selectedDate && checkDateComplete(todayISO));

      if (completesSubject) {
        SoundManager.playSubjectComplete();
      } else if (completesDay) {
        SoundManager.playDailyComplete();
      } else {
        SoundManager.playTaskComplete();
      }
    }

    setCompletedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  const toggleExtraTask = (taskId) => {
    const isCurrentlyCompleted = Boolean(extraTaskCompletions[taskId]);
    if (isCurrentlyCompleted) {
      SoundManager.playTaskUncheck();
    } else {
      const d = getDailyPlanDetails(selectedDate);
      const completesDay =
        d.allTasksCount > 0 &&
        d.extraTasks.some((t) => t.id === taskId) &&
        d.completedCount < d.allTasksCount &&
        d.completedCount + 1 === d.allTasksCount;
      if (completesDay) {
        SoundManager.playDailyComplete();
      } else {
        SoundManager.playTaskComplete();
      }
    }

    setExtraTaskCompletions((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }));
  };

  const updateUnitDetails = (unitId, title, topics) => {
    SoundManager.playClick();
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
    SoundManager.playItemAdded();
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
    const list = customScheduleTasks[dateISO] ?? [];
    const target = list.find((t) => t.id === taskId);
    const isCurrentlyCompleted = Boolean(target?.completed);
    if (isCurrentlyCompleted) {
      SoundManager.playTaskUncheck();
    } else {
      const d = getDailyPlanDetails(dateISO);
      const completesDay =
        d.allTasksCount > 0 &&
        d.completedCount < d.allTasksCount &&
        d.completedCount + 1 === d.allTasksCount;
      if (completesDay) {
        SoundManager.playDailyComplete();
      } else {
        SoundManager.playTaskComplete();
      }
    }

    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteCustomDateTask = (dateISO, taskId) => {
    SoundManager.playTaskUncheck();
    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).filter((t) => t.id !== taskId),
    }));
  };

  // Calendar Personal Events (persisted by dateISO)
  const addCalendarEvent = (dateISO, title, note = '') => {
    if (!title.trim()) return;
    SoundManager.playItemAdded();
    const newEvent = {
      id: `ev-${dateISO}-${Date.now()}`,
      title: title.trim(),
      note: note.trim(),
    };
    setCalendarEvents((prev) => ({
      ...prev,
      [dateISO]: [...(prev[dateISO] ?? []), newEvent],
    }));
  };

  const updateCalendarEvent = (dateISO, eventId, title, note = '') => {
    if (!title.trim()) return;
    SoundManager.playClick();
    setCalendarEvents((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).map((ev) =>
        ev.id === eventId
          ? { ...ev, title: title.trim(), note: note.trim() }
          : ev
      ),
    }));
  };

  const deleteCalendarEvent = (dateISO, eventId) => {
    SoundManager.playTaskUncheck();
    setCalendarEvents((prev) => {
      const nextList = (prev[dateISO] ?? []).filter((ev) => ev.id !== eventId);
      const next = { ...prev };
      if (nextList.length === 0) {
        delete next[dateISO];
      } else {
        next[dateISO] = nextList;
      }
      return next;
    });
  };

  // Self-care actions (keyed per date so new days automatically begin fresh)
  const toggleHabit = (dateISO, habitId) => {
    const dayRecord = habitLog[dateISO] ?? {};
    const isCurrentlyCompleted = Boolean(dayRecord[habitId]);
    if (isCurrentlyCompleted) {
      SoundManager.playTaskUncheck();
    } else {
      const completedBefore = habits.filter((h) => Boolean(dayRecord[h.id])).length;
      const completesAllSelfCare =
        habits.length > 0 &&
        completedBefore < habits.length &&
        completedBefore + 1 === habits.length;
      if (completesAllSelfCare) {
        SoundManager.playSelfCareAllComplete();
      } else {
        SoundManager.playSelfCareComplete();
      }
    }

    setHabitLog((prev) => {
      const prevDayRecord = prev[dateISO] ?? {};
      return {
        ...prev,
        [dateISO]: {
          ...prevDayRecord,
          [habitId]: !prevDayRecord[habitId],
        },
      };
    });
  };

  const addHabit = (name) => {
    if (!name.trim()) return;
    SoundManager.playItemAdded();
    setHabits((prev) => [
      ...prev,
      { id: `habit-${Date.now()}`, name: name.trim() },
    ]);
  };

  const renameHabit = (habitId, newName) => {
    if (!newName.trim()) return;
    SoundManager.playClick();
    setHabits((prev) =>
      prev.map((h) => (h.id === habitId ? { ...h, name: newName.trim() } : h))
    );
  };

  const deleteHabit = (habitId) => {
    SoundManager.playTaskUncheck();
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
    calendarEvents,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    soundEnabled,
    toggleSound,
    getDailyPlanDetails,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
