import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
  INITIAL_HABITS,
  getLocalTodayISO,
} from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';
import { defaultStudyRepository } from '../services/StudyRepository';
import {
  deriveDailyPlanDetails,
  deriveOverallProgress,
  deriveStudyStreakStats,
  deriveSubjects,
  deriveUnits,
} from '../domain/progress';
import { logStructuredError } from '../../../shared/logger';

const StudyContext = createContext(null);

export function StudyProvider({ children, repository = defaultStudyRepository }) {
  const initialSnapshot = useMemo(() => repository.loadLocalSnapshot(), [repository]);
  const hasMutatedLocallyRef = useRef(false);

  const [completedUnitIds, setCompletedUnitIds] = useState(
    () => initialSnapshot.completedUnitIds ?? []
  );
  const [extraTaskCompletions, setExtraTaskCompletions] = useState(
    () => initialSnapshot.extraTaskCompletions ?? {}
  );
  const [customUnitMeta, setCustomUnitMeta] = useState(
    () => initialSnapshot.customUnitMeta ?? {}
  );
  const [customScheduleTasks, setCustomScheduleTasks] = useState(
    () => initialSnapshot.customScheduleTasks ?? {}
  );
  const [habits, setHabits] = useState(
    () => initialSnapshot.habits ?? INITIAL_HABITS
  );
  const [habitLog, setHabitLog] = useState(
    () => initialSnapshot.habitLog ?? {}
  );
  const [calendarEvents, setCalendarEvents] = useState(
    () => initialSnapshot.calendarEvents ?? {}
  );
  const [soundEnabled, setSoundEnabled] = useState(
    () => (initialSnapshot.soundEnabled !== undefined ? Boolean(initialSnapshot.soundEnabled) : true)
  );

  const todayISO = getLocalTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Background hydration from backend SQLite on startup (no UI flicker)
  useEffect(() => {
    let active = true;
    repository.syncWithServer(initialSnapshot, (serverState) => {
      if (!active) return;
      setCompletedUnitIds(serverState.completedUnitIds ?? []);
      setExtraTaskCompletions(serverState.extraTaskCompletions ?? {});
      setCustomUnitMeta(serverState.customUnitMeta ?? {});
      setCustomScheduleTasks(serverState.customScheduleTasks ?? {});
      setHabits(serverState.habits ?? INITIAL_HABITS);
      setHabitLog(serverState.habitLog ?? {});
      setCalendarEvents(serverState.calendarEvents ?? {});
      setSoundEnabled(
        serverState.soundEnabled !== undefined ? Boolean(serverState.soundEnabled) : true
      );
    });
    return () => {
      active = false;
    };
  }, [repository, initialSnapshot]);

  // Sync SoundManager enabled flag
  useEffect(() => {
    SoundManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Keep local repository cache synchronized on every state update
  useEffect(() => {
    repository.saveLocalSnapshot({
      completedUnitIds,
      extraTaskCompletions,
      customUnitMeta,
      customScheduleTasks,
      habits,
      habitLog,
      calendarEvents,
      soundEnabled,
    });
  }, [
    repository,
    completedUnitIds,
    extraTaskCompletions,
    customUnitMeta,
    customScheduleTasks,
    habits,
    habitLog,
    calendarEvents,
    soundEnabled,
  ]);

  // Derived units, subjects, and overall progress (single canonical source = completedUnitIds)
  const units = useMemo(
    () => deriveUnits(INITIAL_UNITS, completedUnitIds, customUnitMeta),
    [completedUnitIds, customUnitMeta]
  );

  const unitMap = useMemo(() => {
    const map = {};
    for (const u of units) map[u.id] = u;
    return map;
  }, [units]);

  const subjects = useMemo(
    () => deriveSubjects(SUBJECTS, units, EXAMS),
    [units]
  );

  const overallProgress = useMemo(
    () => deriveOverallProgress(units),
    [units]
  );

  const streakStats = useMemo(
    () =>
      deriveStudyStreakStats({
        units,
        dailyPlans: DAILY_PLANS,
        extraTaskCompletions,
        customScheduleTasks,
        todayISO,
      }),
    [units, extraTaskCompletions, customScheduleTasks, todayISO]
  );

  const getDailyPlanDetails = (dateISO) =>
    deriveDailyPlanDetails({
      dateISO,
      dailyPlans: DAILY_PLANS,
      unitMap,
      extraTaskCompletions,
      customScheduleTasks,
      exams: EXAMS,
    });

  // Actions (idempotent boolean transitions + repository persistence + sound priority)
  const toggleSound = () => {
    hasMutatedLocallyRef.current = true;
    const next = !soundEnabled;
    SoundManager.setEnabled(next);
    if (next) SoundManager.playClick();
    setSoundEnabled(next);
    try {
      repository.setSoundPreference(next);
    } catch (err) {
      logStructuredError('context.toggleSound', err);
    }
  };

  const toggleUnit = (unitId) => {
    hasMutatedLocallyRef.current = true;
    const isCurrentlyCompleted = completedUnitIds.includes(unitId);
    const nextCompleted = !isCurrentlyCompleted;

    if (!nextCompleted) {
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

    setCompletedUnitIds((prev) => {
      const exists = prev.includes(unitId);
      if (nextCompleted && !exists) return [...prev, unitId];
      if (!nextCompleted && exists) return prev.filter((id) => id !== unitId);
      return prev;
    });

    try {
      repository.setUnitCompletion(unitId, nextCompleted);
    } catch (err) {
      logStructuredError('context.toggleUnit', err, { unitId });
    }
  };

  const toggleExtraTask = (taskId) => {
    hasMutatedLocallyRef.current = true;
    const nextCompleted = !extraTaskCompletions[taskId];

    if (!nextCompleted) {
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
      [taskId]: nextCompleted,
    }));

    try {
      repository.setExtraTaskCompletion(taskId, nextCompleted);
    } catch (err) {
      logStructuredError('context.toggleExtraTask', err, { taskId });
    }
  };

  const updateUnitDetails = (unitId, title, topics) => {
    hasMutatedLocallyRef.current = true;
    SoundManager.playClick();
    const fallbackTitle = customUnitMeta[unitId]?.title || unitMap[unitId]?.title || '';
    const fallbackTopics = customUnitMeta[unitId]?.topics || unitMap[unitId]?.topics || '';
    const nextTitle = (title ?? '').trim() || fallbackTitle;
    const nextTopics = (topics ?? '').trim() || fallbackTopics;

    try {
      const clean = repository.updateUnitMeta(unitId, nextTitle, nextTopics);
      setCustomUnitMeta((prev) => ({
        ...prev,
        [unitId]: clean,
      }));
    } catch (err) {
      logStructuredError('context.updateUnitDetails', err, { unitId });
    }
  };

  const addCustomDateTask = (dateISO, title, durationMinutes) => {
    if (!title || !title.trim()) return;
    hasMutatedLocallyRef.current = true;
    try {
      const record = repository.addCustomTask(dateISO, title, durationMinutes);
      SoundManager.playItemAdded();
      setCustomScheduleTasks((prev) => ({
        ...prev,
        [dateISO]: [...(prev[dateISO] ?? []), record],
      }));
    } catch (err) {
      logStructuredError('context.addCustomDateTask', err, { dateISO });
    }
  };

  const toggleCustomDateTask = (dateISO, taskId) => {
    hasMutatedLocallyRef.current = true;
    const list = customScheduleTasks[dateISO] ?? [];
    const target = list.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;

    if (!nextCompleted) {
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
        t.id === taskId ? { ...t, completed: nextCompleted } : t
      ),
    }));

    try {
      repository.setCustomTaskCompletion(taskId, nextCompleted);
    } catch (err) {
      logStructuredError('context.toggleCustomDateTask', err, { taskId });
    }
  };

  const deleteCustomDateTask = (dateISO, taskId) => {
    hasMutatedLocallyRef.current = true;
    SoundManager.playTaskUncheck();
    setCustomScheduleTasks((prev) => ({
      ...prev,
      [dateISO]: (prev[dateISO] ?? []).filter((t) => t.id !== taskId),
    }));
    try {
      repository.deleteCustomTask(taskId);
    } catch (err) {
      logStructuredError('context.deleteCustomDateTask', err, { taskId });
    }
  };

  // Calendar Personal Events
  const addCalendarEvent = (dateISO, title, note = '') => {
    if (!title || !title.trim()) return;
    hasMutatedLocallyRef.current = true;
    try {
      const record = repository.addCalendarEvent(dateISO, title, note);
      SoundManager.playItemAdded();
      setCalendarEvents((prev) => ({
        ...prev,
        [dateISO]: [...(prev[dateISO] ?? []), record],
      }));
    } catch (err) {
      logStructuredError('context.addCalendarEvent', err, { dateISO });
    }
  };

  const updateCalendarEvent = (dateISO, eventId, title, note = '') => {
    if (!title || !title.trim()) return;
    hasMutatedLocallyRef.current = true;
    try {
      const updated = repository.updateCalendarEvent(dateISO, eventId, title, note);
      SoundManager.playClick();
      setCalendarEvents((prev) => ({
        ...prev,
        [dateISO]: (prev[dateISO] ?? []).map((ev) =>
          ev.id === eventId ? updated : ev
        ),
      }));
    } catch (err) {
      logStructuredError('context.updateCalendarEvent', err, { eventId });
    }
  };

  const deleteCalendarEvent = (dateISO, eventId) => {
    hasMutatedLocallyRef.current = true;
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
    try {
      repository.deleteCalendarEvent(eventId);
    } catch (err) {
      logStructuredError('context.deleteCalendarEvent', err, { eventId });
    }
  };

  // Self-care actions (keyed per date so new days automatically begin fresh)
  const toggleHabit = (dateISO, habitId) => {
    hasMutatedLocallyRef.current = true;
    const dayRecord = habitLog[dateISO] ?? {};
    const nextCompleted = !dayRecord[habitId];

    if (!nextCompleted) {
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
          [habitId]: nextCompleted,
        },
      };
    });

    try {
      repository.setHabitCompletion(dateISO, habitId, nextCompleted);
    } catch (err) {
      logStructuredError('context.toggleHabit', err, { dateISO, habitId });
    }
  };

  const addHabit = (name) => {
    if (!name || !name.trim()) return;
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.addHabit(name);
      SoundManager.playItemAdded();
      setHabits((prev) => [...prev, clean]);
    } catch (err) {
      logStructuredError('context.addHabit', err);
    }
  };

  const renameHabit = (habitId, newName) => {
    if (!newName || !newName.trim()) return;
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.renameHabit(habitId, newName);
      SoundManager.playClick();
      setHabits((prev) =>
        prev.map((h) => (h.id === habitId ? { ...h, name: clean.name } : h))
      );
    } catch (err) {
      logStructuredError('context.renameHabit', err, { habitId });
    }
  };

  const deleteHabit = (habitId) => {
    hasMutatedLocallyRef.current = true;
    SoundManager.playTaskUncheck();
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    try {
      repository.deleteHabit(habitId);
    } catch (err) {
      logStructuredError('context.deleteHabit', err, { habitId });
    }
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
    streakStats,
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
