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
import {
  DEFAULT_CYCLE_SETTINGS,
  getCycleStatusSummary,
  normalizeCycleSettings,
  normalizePeriodLogs,
} from '../../../shared/cycleTracker';
import {
  DEFAULT_ACTIVE_RUN,
  DEFAULT_FOCUS_SETTINGS,
  advancePhaseTransition,
  computeRunProgress,
  normalizeStudyMood,
  pauseFocusRun,
  pickNextDialImageId,
  resumeFocusRun,
  startFocusRun,
} from '../../../shared/focusTimer';
import { DEFAULT_SUBLIMINAL_PLAYLIST } from '../../../shared/youtubeAudio';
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
  const [cyclePeriods, setCyclePeriods] = useState(
    () => normalizePeriodLogs(initialSnapshot.cyclePeriods ?? [])
  );
  const [cycleDailyLogs, setCycleDailyLogs] = useState(
    () => initialSnapshot.cycleDailyLogs ?? {}
  );
  const [cycleSettings, setCycleSettings] = useState(
    () => normalizeCycleSettings(initialSnapshot.cycleSettings ?? DEFAULT_CYCLE_SETTINGS)
  );
  const [focusSettings, setFocusSettings] = useState(() => ({
    ...DEFAULT_FOCUS_SETTINGS,
    ...(initialSnapshot.focusSettings ?? {}),
    ambientMix: {
      ...DEFAULT_FOCUS_SETTINGS.ambientMix,
      ...(initialSnapshot.focusSettings?.ambientMix ?? {}),
    },
  }));
  const [focusActiveRun, setFocusActiveRun] = useState(() => ({
    ...DEFAULT_ACTIVE_RUN,
    ...(initialSnapshot.focusActiveRun ?? {}),
  }));
  const [focusSessions, setFocusSessions] = useState(
    () => initialSnapshot.focusSessions ?? []
  );
  const [focusGarden, setFocusGarden] = useState(
    () => initialSnapshot.focusGarden ?? []
  );
  const [selectedSeedKey, setSelectedSeedKey] = useState('stargazer-lily');
  const [lastCompletedFocusSession, setLastCompletedFocusSession] = useState(null);
  const [focusNowMs, setFocusNowMs] = useState(() => Date.now());
  const [streamDockOpen, setStreamDockOpen] = useState(false);
  const [streamDockMinimized, setStreamDockMinimized] = useState(false);
  const handledPhaseEndRef = useRef('');
  const pausedFromPhaseRef = useRef('focus');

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
      setCyclePeriods(normalizePeriodLogs(serverState.cyclePeriods ?? []));
      setCycleDailyLogs(serverState.cycleDailyLogs ?? {});
      setCycleSettings(normalizeCycleSettings(serverState.cycleSettings ?? DEFAULT_CYCLE_SETTINGS));
      setFocusSettings({
        ...DEFAULT_FOCUS_SETTINGS,
        ...(serverState.focusSettings ?? {}),
        ambientMix: {
          ...DEFAULT_FOCUS_SETTINGS.ambientMix,
          ...(serverState.focusSettings?.ambientMix ?? {}),
        },
      });
      setFocusActiveRun({
        ...DEFAULT_ACTIVE_RUN,
        ...(serverState.focusActiveRun ?? {}),
      });
      setFocusSessions(serverState.focusSessions ?? []);
      setFocusGarden(serverState.focusGarden ?? []);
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
      cyclePeriods,
      cycleDailyLogs,
      cycleSettings,
      focusSettings,
      focusActiveRun,
      focusSessions,
      focusGarden,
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
    cyclePeriods,
    cycleDailyLogs,
    cycleSettings,
    focusSettings,
    focusActiveRun,
    focusSessions,
    focusGarden,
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
        focusSessions,
        todayISO,
      }),
    [units, extraTaskCompletions, customScheduleTasks, focusSessions, todayISO]
  );

  const cycleSummary = useMemo(
    () =>
      getCycleStatusSummary({
        periodLogs: cyclePeriods,
        settings: cycleSettings,
        todayISO,
      }),
    [cyclePeriods, cycleSettings, todayISO]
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

  // Cycle tracking actions
  const logPeriodStart = (startDate, endDate = null) => {
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.upsertPeriodLog(startDate, endDate);
      SoundManager.playSelfCareComplete();
      setCyclePeriods((prev) => {
        const filtered = prev.filter((p) => p.startDate !== clean.startDate);
        return normalizePeriodLogs([...filtered, clean]);
      });
    } catch (err) {
      logStructuredError('context.logPeriodStart', err, { startDate });
    }
  };

  const removePeriodLog = (startDate) => {
    hasMutatedLocallyRef.current = true;
    SoundManager.playTaskUncheck();
    setCyclePeriods((prev) => prev.filter((p) => p.startDate !== startDate));
    try {
      repository.deletePeriodLog(startDate);
    } catch (err) {
      logStructuredError('context.removePeriodLog', err, { startDate });
    }
  };

  const saveCycleDailyLog = (dateISO, flow, symptoms, note) => {
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.saveCycleDailyLog(dateISO, flow, symptoms, note);
      SoundManager.playClick();
      setCycleDailyLogs((prev) => {
        const next = { ...prev };
        if (!clean.flow && clean.symptoms.length === 0 && !clean.note) {
          delete next[dateISO];
        } else {
          next[dateISO] = { flow: clean.flow, symptoms: clean.symptoms, note: clean.note };
        }
        return next;
      });
    } catch (err) {
      logStructuredError('context.saveCycleDailyLog', err, { dateISO });
    }
  };

  const updateCycleSettings = (patch) => {
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.updateCycleSettings(patch);
      SoundManager.playClick();
      setCycleSettings((prev) => normalizeCycleSettings({ ...prev, ...clean }));
    } catch (err) {
      logStructuredError('context.updateCycleSettings', err);
    }
  };

  // Focus Studio (Straight *A Girl) actions
  const updateFocusSettings = (patch) => {
    hasMutatedLocallyRef.current = true;
    try {
      const mergedStudioV2 = patch.studioV2
        ? { ...(focusSettings?.studioV2 || {}), ...patch.studioV2 }
        : undefined;
      const payload = mergedStudioV2 ? { ...patch, studioV2: mergedStudioV2 } : patch;
      const clean = repository.updateFocusSettings(payload);
      setFocusSettings((prev) => ({
        ...prev,
        ...clean,
        ambientMix: clean.ambientMix ? { ...prev.ambientMix, ...clean.ambientMix } : prev.ambientMix,
        studioV2: clean.studioV2 ? { ...(prev.studioV2 || {}), ...clean.studioV2 } : prev.studioV2,
      }));
    } catch (err) {
      logStructuredError('context.updateFocusSettings', err);
    }
  };

  const updateFocusV2State = (studioPatchOrFn) => {
    const cur = focusSettings?.studioV2 || {};
    const next = typeof studioPatchOrFn === 'function' ? studioPatchOrFn(cur) : { ...cur, ...studioPatchOrFn };
    updateFocusSettings({ studioV2: next });
  };

  const saveFocusActiveRun = (runState) => {
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.saveFocusActiveRun(runState);
      setFocusActiveRun(clean);
      return clean;
    } catch (err) {
      logStructuredError('context.saveFocusActiveRun', err);
      return null;
    }
  };

  const clearFocusActiveRun = () => {
    hasMutatedLocallyRef.current = true;
    try {
      const idle = repository.clearFocusActiveRun();
      setFocusActiveRun(idle);
      return idle;
    } catch (err) {
      logStructuredError('context.clearFocusActiveRun', err);
      return DEFAULT_ACTIVE_RUN;
    }
  };

  const recordFocusSession = (sessionInput, options = {}) => {
    hasMutatedLocallyRef.current = true;
    try {
      const { session, gardenItem } = repository.recordFocusSession(sessionInput, options);
      setFocusSessions((prev) => [session, ...prev]);
      setFocusGarden((prev) => [gardenItem, ...prev]);
      if (options.clearActiveRun) {
        setFocusActiveRun((prev) => ({ ...DEFAULT_ACTIVE_RUN, mood: prev.mood || focusSettings.activeMood }));
      }
      return { session, gardenItem };
    } catch (err) {
      logStructuredError('context.recordFocusSession', err);
      return null;
    }
  };

  const deleteFocusSession = (sessionId) => {
    hasMutatedLocallyRef.current = true;
    try {
      repository.deleteFocusSession(sessionId);
      setFocusSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setFocusGarden((prev) => prev.filter((g) => g.sessionId !== sessionId));
    } catch (err) {
      logStructuredError('context.deleteFocusSession', err, { sessionId });
    }
  };

  const updateFocusGardenItem = (gardenId, patch) => {
    hasMutatedLocallyRef.current = true;
    try {
      const clean = repository.updateFocusGardenItem(gardenId, patch);
      setFocusGarden((prev) =>
        prev.map((item) => {
          if (item.id !== gardenId) return item;
          return {
            ...item,
            note: clean.note !== undefined ? clean.note : item.note || '',
            wateredCount: (item.wateredCount ?? 0) + (clean.waterIncrement ? 1 : 0),
          };
        })
      );
    } catch (err) {
      logStructuredError('context.updateFocusGardenItem', err, { gardenId });
    }
  };

  // Live Epoch Timer Loop (runs across all pages so Focus Studio survives route switches cleanly)
  const isTimerRunning =
    focusActiveRun.phase === 'focus' ||
    focusActiveRun.phase === 'short_break' ||
    focusActiveRun.phase === 'long_break';

  useEffect(() => {
    if (!isTimerRunning) return undefined;
    setFocusNowMs(Date.now());
    const id = setInterval(() => {
      setFocusNowMs(Date.now());
    }, 250);
    return () => clearInterval(id);
  }, [isTimerRunning]);

  const focusProgress = useMemo(
    () => computeRunProgress(focusActiveRun, focusNowMs),
    [focusActiveRun, focusNowMs]
  );

  // Automatic phase completion transition + SQLite session & garden logging
  useEffect(() => {
    if (!isTimerRunning || !focusActiveRun.phaseEndsAt || !focusProgress.isPhaseComplete) {
      return;
    }
    const phaseKey = `${focusActiveRun.runId}-${focusActiveRun.currentCycle}-${focusActiveRun.phase}-${focusActiveRun.phaseEndsAt}`;
    if (handledPhaseEndRef.current === phaseKey) return;
    handledPhaseEndRef.current = phaseKey;

    const nowMs = Date.now();
    const { nextRun, completedFocusMinutes, finishedAllCycles } = advancePhaseTransition(
      focusActiveRun,
      nowMs
    );

    if (completedFocusMinutes > 0) {
      const { session } = recordFocusSession(
        {
          sessionDate: getLocalTodayISO(),
          startedAt: focusActiveRun.phaseStartedAt || focusActiveRun.startedAt || new Date(nowMs).toISOString(),
          endedAt: new Date(nowMs).toISOString(),
          plannedMinutes: focusActiveRun.plannedFocusMin || completedFocusMinutes,
          actualMinutes: completedFocusMinutes,
          breakMinutes: finishedAllCycles ? 0 : focusActiveRun.plannedBreakMin || 10,
          cyclesPlanned: focusActiveRun.cyclesPlanned || 1,
          cyclesCompleted: focusActiveRun.currentCycle || 1,
          taskTitle: focusActiveRun.taskTitle,
          category: focusActiveRun.category,
          subjectId: focusActiveRun.subjectId,
          unitId: focusActiveRun.unitId,
          mood: focusActiveRun.mood || focusSettings.activeMood,
          status: 'completed',
          exitReason: '',
          distractionCount: focusActiveRun.distractionCount || 0,
          preferredPlantKey: selectedSeedKey,
          modeMeta: focusActiveRun.modeMeta || {},
        },
        { clearActiveRun: finishedAllCycles }
      ) || {};
      if (session) setLastCompletedFocusSession(session);
    }

    if (finishedAllCycles) {
      SoundManager.playDailyComplete();
      if (completedFocusMinutes === 0) {
        clearFocusActiveRun();
      }
    } else {
      SoundManager.playTaskComplete();
      saveFocusActiveRun(nextRun);
    }
  }, [
    isTimerRunning,
    focusActiveRun,
    focusProgress.isPhaseComplete,
    focusSettings.activeMood,
  ]);

  const startTimerSession = (config = {}) => {
    SoundManager.playClick();
    handledPhaseEndRef.current = '';
    const { studyMode } = normalizeStudyMood(config.mood || focusSettings.activeMood, focusSettings.environmentMode);
    const lastDialMap = focusSettings?.studioV2?.lastDialImages || {};
    const chosenDialImageId =
      config.dialImageId || pickNextDialImageId(studyMode, lastDialMap[studyMode] || '');

    const nextRun = startFocusRun(
      {
        ...config,
        mood: studyMode,
        dialImageId: chosenDialImageId,
      },
      Date.now()
    );
    updateFocusV2State({
      lastDialImages: { ...lastDialMap, [studyMode]: chosenDialImageId },
    });
    pausedFromPhaseRef.current = nextRun.phase;
    setFocusNowMs(Date.now());
    saveFocusActiveRun(nextRun);
    return nextRun;
  };

  const pauseTimerSession = () => {
    if (!isTimerRunning) return;
    SoundManager.playClick();
    pausedFromPhaseRef.current = focusActiveRun.phase;
    const paused = pauseFocusRun(focusActiveRun, Date.now());
    saveFocusActiveRun(paused);
  };

  const resumeTimerSession = () => {
    if (focusActiveRun.phase !== 'paused') return;
    SoundManager.playClick();
    const resumed = resumeFocusRun(
      { ...focusActiveRun, pausedFromPhase: pausedFromPhaseRef.current || 'focus' },
      Date.now()
    );
    setFocusNowMs(Date.now());
    saveFocusActiveRun(resumed);
  };

  const stopTimerSession = ({ exitReason = 'Switched Task', logPartial = true, modeMeta = null } = {}) => {
    SoundManager.playTaskUncheck();
    const isFocusOrPausedFocus =
      focusActiveRun.phase === 'focus' ||
      (focusActiveRun.phase === 'paused' && pausedFromPhaseRef.current === 'focus');
    const elapsedMins = Math.round((focusProgress.elapsedSeconds / 60) * 10) / 10;

    if (logPartial && isFocusOrPausedFocus && elapsedMins >= 1) {
      const nowISO = new Date().toISOString();
      const { session } = recordFocusSession(
        {
          sessionDate: getLocalTodayISO(),
          startedAt: focusActiveRun.phaseStartedAt || focusActiveRun.startedAt || nowISO,
          endedAt: nowISO,
          plannedMinutes: focusActiveRun.plannedFocusMin || 50,
          actualMinutes: elapsedMins,
          breakMinutes: 0,
          cyclesPlanned: focusActiveRun.cyclesPlanned || 1,
          cyclesCompleted: Math.max(0, (focusActiveRun.currentCycle || 1) - 1),
          taskTitle: focusActiveRun.taskTitle,
          category: focusActiveRun.category,
          subjectId: focusActiveRun.subjectId,
          unitId: focusActiveRun.unitId,
          mood: focusActiveRun.mood || focusSettings.activeMood,
          status: exitReason === 'Finished Early' ? 'partial' : 'abandoned',
          exitReason,
          distractionCount: (focusActiveRun.distractionCount || 0) + (exitReason === 'Finished Early' ? 0 : 1),
          preferredPlantKey: selectedSeedKey,
          modeMeta: modeMeta || focusActiveRun.modeMeta || {},
        },
        { clearActiveRun: true }
      ) || {};
      if (session && exitReason === 'Finished Early') setLastCompletedFocusSession(session);
      return;
    }
    clearFocusActiveRun();
  };

  const skipBreakToNextFocus = () => {
    if (focusActiveRun.phase !== 'short_break' && focusActiveRun.phase !== 'long_break') {
      return;
    }
    SoundManager.playClick();
    const { nextRun } = advancePhaseTransition(focusActiveRun, Date.now());
    setFocusNowMs(Date.now());
    saveFocusActiveRun(nextRun);
  };

  const incrementFocusDistraction = () => {
    if (!isTimerRunning && focusActiveRun.phase !== 'paused') return;
    saveFocusActiveRun({
      ...focusActiveRun,
      distractionCount: (focusActiveRun.distractionCount || 0) + 1,
    });
  };

  const openStreamDock = (targetUrl, { minimized = false } = {}) => {
    const chosenUrl =
      typeof targetUrl === 'string' && targetUrl.trim()
        ? targetUrl.trim()
        : (focusSettings?.youtubeUrl || '').trim() || DEFAULT_SUBLIMINAL_PLAYLIST.url;
    if (chosenUrl !== (focusSettings?.youtubeUrl || '').trim()) {
      updateFocusSettings({ youtubeUrl: chosenUrl });
    }
    setStreamDockMinimized(Boolean(minimized));
    setStreamDockOpen(true);
  };

  const closeStreamDock = () => {
    setStreamDockOpen(false);
    setStreamDockMinimized(false);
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
    cyclePeriods,
    cycleDailyLogs,
    cycleSettings,
    cycleSummary,
    logPeriodStart,
    removePeriodLog,
    saveCycleDailyLog,
    updateCycleSettings,
    focusSettings,
    focusActiveRun,
    focusProgress,
    focusSessions,
    focusGarden,
    selectedSeedKey,
    setSelectedSeedKey,
    updateFocusSettings,
    updateFocusV2State,
    saveFocusActiveRun,
    clearFocusActiveRun,
    recordFocusSession,
    deleteFocusSession,
    updateFocusGardenItem,
    lastCompletedFocusSession,
    dismissCompletedFocusSession: () => setLastCompletedFocusSession(null),
    startTimerSession,
    pauseTimerSession,
    resumeTimerSession,
    stopTimerSession,
    skipBreakToNextFocus,
    incrementFocusDistraction,
    soundEnabled,
    toggleSound,
    streamDockOpen,
    streamDockMinimized,
    setStreamDockMinimized,
    openStreamDock,
    closeStreamDock,
    getDailyPlanDetails,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
