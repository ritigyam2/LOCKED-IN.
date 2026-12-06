// Pure, epoch-resilient Focus Studio timer engine and mood/category definitions
// Shared across backend verification and frontend timer UI for Straight *A Girl (Page 2).

import {
  ENVIRONMENT_MODES,
  FOCUS_IMAGE_LIBRARY,
  IMAGE_BY_ID,
  MODE_METHODOLOGY,
  STUDY_MODES,
  getDialImagesForMode,
  normalizeStudyMood,
  pickNextDialImageId,
} from './focusStudioV2Catalog.js';

export {
  ENVIRONMENT_MODES,
  FOCUS_IMAGE_LIBRARY,
  IMAGE_BY_ID,
  MODE_METHODOLOGY,
  STUDY_MODES,
  getDialImagesForMode,
  normalizeStudyMood,
  pickNextDialImageId,
};

export const FOCUS_PAGE_TITLE = 'STRAIGHT *A GIRL';
export const FOCUS_PAGE_SUBQUOTE = 'Hot girls study hard!';

export const FOCUS_CATEGORIES = ['Study', 'Work', 'Revision', 'Practice', 'Project', 'Reading'];

export const FOCUS_CATEGORY_META = {
  Study: { label: 'Study', color: '#c96b88', softBg: '#fbeaf0' },
  Practice: { label: 'Practice', color: '#6d845c', softBg: '#eef3ea' },
  Revision: { label: 'Revision', color: '#b5893d', softBg: '#faf1e0' },
  Work: { label: 'Work', color: '#8e3b56', softBg: '#f6e4ea' },
  Project: { label: 'Project', color: '#8b77a8', softBg: '#f2edf8' },
  Reading: { label: 'Reading', color: '#6e5d55', softBg: '#f3ece7' },
};

export const FOCUS_MOODS = ['rory', 'elle', 'rachel', 'jessica', 'closer', 'suits', 'ivy'];

export const FOCUS_MOOD_CATALOG = {
  rory: {
    id: 'rory',
    name: 'Rory Gilmore',
    subtitle: 'Quiet Intellectual Ambition · Yale',
    badge: 'Ivy & Coffee',
    watchEdition: 'CHILTERN · CAL. 01',
    pactTexture: '/assets/studio/rory-dial-notes.jpg',
    quote: 'Read deeply. Know more than the syllabus asks.',
    mindsetRule: 'Read → Close → Recall → Explain → Test. Zero activation ceremony.',
    buddyRunning: 'Close reading in progress. Hold the concepts cleanly without peeking.',
    buddyIdle: 'Zero activation ceremony — pick a unit from your Reading Stack and begin.',
    buddyBreak: 'Step away to refill coffee and let ideas settle.',
    defaultAmbient: { rain: 0.35, library: 0.45, lofi: 0, cafe: 0, moon: 0 },
    heroImage: '/assets/focus/moods/rory-books.jpg',
    heroPosition: 'center 38%',
    dialBackdrop: '/assets/studio/rory-dial-notes.jpg',
    secondaryImage: '/assets/studio/rory-dial-bookstore.jpg',
    breakImage: '/assets/studio/rory-dial-deskfloor.jpg',
  },
  elle: {
    id: 'elle',
    name: 'Elle Woods',
    subtitle: 'Harvard Law Blush · 4.0 & 179 LSAT',
    badge: 'Pink Power',
    watchEdition: 'MAISON PEONY · 179',
    pactTexture: '/assets/backgrounds/study-blush-gingham.jpg',
    quote: 'Confidence gets you started. Preparation makes you undeniable.',
    mindsetRule: 'Learn → Practice → Score → Repair → Retest. Pink is psychological armor.',
    buddyRunning: 'Independent solve active — test yourself honestly before checking solutions.',
    buddyIdle: 'Set a measurable Case Docket target and lock in.',
    buddyBreak: 'Quick posture reset & water break — keep that energy calm and sharp.',
    defaultAmbient: { cafe: 0.4, lofi: 0.3, rain: 0, library: 0, moon: 0 },
    heroImage: '/assets/focus/moods/elle-desk.jpg',
    heroPosition: 'center 45%',
    dialBackdrop: '/assets/studio/elle-dial-planner.jpg',
    secondaryImage: '/assets/inspo/elle-beauty-brains.jpg',
    breakImage: '/assets/studio/elle-dial-library.jpg',
  },
  rachel: {
    id: 'rachel',
    name: 'Rachel Zane',
    subtitle: 'Manhattan Execution & Research',
    badge: 'Associate Mode',
    watchEdition: 'ZANE · ASSOCIATE',
    pactTexture: '/assets/inspo/suits-financially-indep.jpg',
    quote: 'Be the person they trust with difficult work.',
    mindsetRule: 'Hours are input; deliverables are output. Find the detail on page 400.',
    buddyRunning: 'Steady reliability — finish the deliverable cleanly before stepping away.',
    buddyIdle: 'Define what concrete output exists before you spend the hour.',
    buddyBreak: 'Brief reset by the desk, then verify details before filing.',
    defaultAmbient: { library: 0.45, rain: 0.25, cafe: 0, lofi: 0, moon: 0 },
    heroImage: '/assets/focus/moods/suits-briefcase.jpg',
    heroPosition: 'center 48%',
    dialBackdrop: '/assets/studio/rachel-dial-files.jpg',
    secondaryImage: '/assets/studio/rachel-dial-research.jpg',
    breakImage: '/assets/inspo/suits-financially-indep.jpg',
  },
  jessica: {
    id: 'jessica',
    name: 'Jessica Pearson',
    subtitle: 'Managing Partner Executive Control',
    badge: 'Executive Mode',
    watchEdition: 'PEARSON · PARTNER',
    pactTexture: '/assets/studio/jessica-dial-office.jpg',
    quote: 'Your time is expensive. Allocate it accordingly.',
    mindsetRule: 'Seven priorities means no priorities. Choose the Big Three and defend composure.',
    buddyRunning: 'Calm composure under pressure. Protect attention for high-leverage work.',
    buddyIdle: 'Prioritize ruthlessly first — only three outcomes belong on your main board.',
    buddyBreak: 'Reset composure. Think three moves ahead before starting the next block.',
    defaultAmbient: { lofi: 0.38, library: 0.32, rain: 0, cafe: 0, moon: 0 },
    heroImage: '/assets/focus/moods/ivy-noir.jpg',
    heroPosition: 'center 40%',
    dialBackdrop: '/assets/studio/jessica-dial-office.jpg',
    secondaryImage: '/assets/studio/jessica-dial-skyline.jpg',
    breakImage: '/assets/studio/jessica-dial-skyline.jpg',
  },
  closer: {
    id: 'closer',
    name: 'Closer Mode',
    subtitle: 'Jessica Strategy × Rachel Execution',
    badge: 'Closer Mode',
    watchEdition: 'CLOSER · 11:48 PM',
    pactTexture: '/assets/studio/closer-dial-skyline.jpg',
    quote: 'Choose what matters. Then close it.',
    mindsetRule: 'Jessica picks the priority; Rachel builds and files the concrete deliverable.',
    buddyRunning: 'The deadline gets this block. Execute without wasted motion.',
    buddyIdle: 'Choose what moves the needle like Jessica, then define the output like Rachel.',
    buddyBreak: 'Step away briefly from the desk — sharp minds finish what they open.',
    defaultAmbient: { lofi: 0.42, rain: 0.35, moon: 0.15, cafe: 0, library: 0 },
    heroImage: '/assets/focus/moods/suits-skyline.jpg',
    heroPosition: 'center 26%',
    dialBackdrop: '/assets/focus/moods/suits-skyline.jpg',
    secondaryImage: '/assets/studio/rachel-dial-files.jpg',
    breakImage: '/assets/studio/jessica-dial-office.jpg',
  },
  // Legacy compatibility keys so existing persisted rows resolve cleanly
  suits: {
    id: 'suits',
    name: 'Rachel & Jessica',
    subtitle: 'Suits Manhattan Suite',
    badge: 'Closer Mode',
    watchEdition: 'CLOSER · 11:48 PM',
    pactTexture: '/assets/studio/closer-dial-skyline.jpg',
    quote: 'Choose what matters. Then close it.',
    mindsetRule: 'Jessica picks the priority; Rachel delivers the work.',
    buddyRunning: 'Clock is ticking. Finish the deliverable cleanly.',
    buddyIdle: 'Set your executive priority and define the concrete output.',
    buddyBreak: 'Reset your composure — sharp minds guard their energy.',
    defaultAmbient: { lofi: 0.45, rain: 0.25, cafe: 0, library: 0, moon: 0 },
    heroImage: '/assets/focus/moods/suits-skyline.jpg',
    heroPosition: 'center 26%',
    dialBackdrop: '/assets/studio/jessica-dial-skyline.jpg',
    secondaryImage: '/assets/studio/rachel-dial-files.jpg',
    breakImage: '/assets/studio/jessica-dial-skyline.jpg',
  },
  ivy: {
    id: 'ivy',
    name: 'Midnight Ivy',
    subtitle: 'After-Hours Sanctuary',
    badge: 'Late Night',
    watchEdition: 'NOCTURNE · CAL. 02',
    pactTexture: '/assets/studio/closer-dial-skyline.jpg',
    quote: 'Silent midnight hours build loud results.',
    mindsetRule: 'Lower light, calm focus, late-night depth without chaos.',
    buddyRunning: 'Everyone else logged off hours ago. Deep flow belongs to you.',
    buddyIdle: 'Dim distractions, cue the night mix, and enter quiet focus.',
    buddyBreak: 'Rest your eyes away from screens until the next cycle chimes.',
    defaultAmbient: { moon: 0.45, rain: 0.35, lofi: 0.2, cafe: 0, library: 0 },
    heroImage: '/assets/focus/moods/ivy-noir.jpg',
    dialBackdrop: '/assets/studio/closer-dial-skyline.jpg',
    secondaryImage: '/assets/focus/posters/chalkboard-physics.jpg',
    breakImage: '/assets/focus/moods/ivy-candle.jpg',
  },
};

export const FOCUS_EXIT_REASONS = [
  'Instagram / Scrolling',
  'Fatigue / Headache',
  'Urgent Notification',
  'Switched Task',
  'Finished Early',
];

export const FOCUS_GARDEN_PLANTS = [
  {
    key: 'stargazer-lily',
    name: 'Stargazer Lily',
    image: '/assets/focus/garden/stargazer-lily.jfif',
    minMinutes: 45,
  },
  {
    key: 'coastal-hibiscus',
    name: 'Pearl Hibiscus',
    image: '/assets/focus/garden/coastal-hibiscus.jfif',
    minMinutes: 25,
  },
  {
    key: 'espresso-saucer',
    name: 'Studio Espresso',
    image: '/assets/focus/garden/espresso-saucer.jfif',
    minMinutes: 15,
  },
  {
    key: 'desk-collage',
    name: 'Honors Desk Charm',
    image: '/assets/focus/garden/desk-collage.jfif',
    minMinutes: 60,
  },
];

export const DEFAULT_STUDIO_V2_STATE = {
  lastDailyRitualDate: '',
  commonplace: [],
  practiceLogs: [],
  confidenceLogs: [],
  caseFiles: {},
  bigThreeIds: [],
  reconsiderUntil: null,
  partnerReviews: [],
  lastDialImages: {},
};

export const DEFAULT_FOCUS_SETTINGS = {
  dailyGoalHours: 6.0,
  defaultFocusMin: 50,
  defaultBreakMin: 10,
  defaultLongBreakMin: 20,
  defaultCycles: 4,
  activeMood: 'elle',
  environmentMode: 'default',
  strictModeDefault: false,
  ambientMix: { rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 },
  youtubeUrl: '',
  studioV2: DEFAULT_STUDIO_V2_STATE,
};

export const DEFAULT_ACTIVE_RUN = {
  runId: '',
  phase: 'idle',
  taskTitle: 'Focused Study Block',
  category: 'Study',
  subjectId: null,
  unitId: null,
  mood: 'elle',
  startedAt: null,
  phaseStartedAt: null,
  phaseEndsAt: null,
  pausedRemainingSec: null,
  plannedFocusMin: 50,
  plannedBreakMin: 10,
  plannedLongBreakMin: 20,
  cyclesPlanned: 4,
  currentCycle: 1,
  distractionCount: 0,
  dialImageId: '',
  sessionIntention: '',
  modeMeta: {},
};

/**
 * Clamp numeric value cleanly into [min, max].
 */
export function clampNumber(value, min, max, fallback = min) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Format total seconds into zero-padded MM:SS or H:MM:SS.
 */
export function formatMMSS(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export const MIN_DAILY_GOAL_MINUTES = 1;
export const MAX_DAILY_GOAL_MINUTES = 23 * 60 + 59; // 1439 mins (23h 59m)

export function hoursToGoalMinutes(hoursValue) {
  const hrs = Number(hoursValue);
  if (!Number.isFinite(hrs)) return 360;
  return clampNumber(Math.round(hrs * 60), MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES, 360);
}

export function goalMinutesToHoursFloat(totalMinutes) {
  const mins = clampNumber(Math.round(Number(totalMinutes) || 0), MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES, 360);
  return Number((mins / 60).toFixed(4));
}

export function formatHoursMinutes(totalMinutes) {
  const safe = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

/**
 * Format minutes as compact hours label (e.g., 150 -> "2.5h", 45 -> "45m").
 */
export function formatHoursCompact(minutes) {
  const mins = Math.max(0, Math.round(Number(minutes) || 0));
  if (mins === 0) return '0.0h';
  if (mins < 60) return `${mins}m`;
  return `${(mins / 60).toFixed(1)}h`;
}

/**
 * Split an arbitrary task duration (e.g., Page 1's estimatedMinutes) into balanced Pomodoro cycles.
 */
export function suggestPomodoroPlan(estimatedMinutes, preferredFocusMin = 50) {
  const total = clampNumber(Math.round(Number(estimatedMinutes) || 50), 10, 480, 50);
  if (total <= 60) {
    return {
      focusMinutes: total,
      breakMinutes: total >= 45 ? 10 : 5,
      cyclesPlanned: 1,
    };
  }
  const blockTarget = clampNumber(preferredFocusMin, 25, 60, 50);
  const cyclesPlanned = Math.min(8, Math.max(2, Math.ceil(total / blockTarget)));
  const focusMinutes = clampNumber(Math.round(total / cyclesPlanned), 15, 90, 45);
  return {
    focusMinutes,
    breakMinutes: focusMinutes >= 45 ? 10 : 5,
    cyclesPlanned,
  };
}

/**
 * Select the botanical plant specimen for a completed focus duration & optional pre-selected seed.
 */
export function selectGardenPlant({
  actualMinutes = 0,
  status = 'completed',
  mood = 'elle',
  preferredPlantKey = '',
} = {}) {
  if (status === 'abandoned') {
    const picked = FOCUS_GARDEN_PLANTS.find((p) => p.key === preferredPlantKey);
    return {
      plantKey: picked ? picked.key : 'coastal-hibiscus',
      name: 'Pressed Petal Note',
      growthStage: 'pressed',
      image: picked ? picked.image : '/assets/focus/garden/coastal-hibiscus.jfif',
    };
  }
  const mins = Number(actualMinutes) || 0;
  const chosen = FOCUS_GARDEN_PLANTS.find((p) => p.key === preferredPlantKey);
  if (chosen) {
    return {
      plantKey: chosen.key,
      name: chosen.name,
      growthStage: mins >= 25 ? 'bloom' : 'bud',
      image: chosen.image,
    };
  }
  if (mins >= 60) {
    return {
      plantKey: 'desk-collage',
      name: 'Honors Desk Charm',
      growthStage: 'bloom',
      image: '/assets/focus/garden/desk-collage.jfif',
    };
  }
  if (mins >= 40) {
    return {
      plantKey: 'stargazer-lily',
      name: 'Stargazer Lily',
      growthStage: 'bloom',
      image: '/assets/focus/garden/stargazer-lily.jfif',
    };
  }
  if (mins >= 20 || mood === 'rory') {
    return {
      plantKey: 'coastal-hibiscus',
      name: 'Pearl Hibiscus',
      growthStage: mins >= 25 ? 'bloom' : 'bud',
      image: '/assets/focus/garden/coastal-hibiscus.jfif',
    };
  }
  return {
    plantKey: 'espresso-saucer',
    name: 'Studio Espresso',
    growthStage: 'bud',
    image: '/assets/focus/garden/espresso-saucer.jfif',
  };
}

/**
 * Start a fresh epoch-backed focus session run.
 */
export function startFocusRun(config = {}, nowMs = Date.now()) {
  const focusMin = clampNumber(Math.round(Number(config.plannedFocusMin ?? 50)), 1, 180, 50);
  const breakMin = clampNumber(Math.round(Number(config.plannedBreakMin ?? 10)), 1, 60, 10);
  const longBreakMin = clampNumber(Math.round(Number(config.plannedLongBreakMin ?? 20)), 5, 60, 20);
  const cyclesPlanned = clampNumber(Math.round(Number(config.cyclesPlanned ?? 4)), 1, 8, 4);
  const initialPhase = config.initialPhase === 'short_break' || config.initialPhase === 'long_break'
    ? config.initialPhase
    : 'focus';
  const durationMin =
    initialPhase === 'short_break'
      ? breakMin
      : initialPhase === 'long_break'
        ? longBreakMin
        : focusMin;

  const startISO = new Date(nowMs).toISOString();
  const endISO = new Date(nowMs + durationMin * 60 * 1000).toISOString();

  return {
    runId: config.runId || `run-${nowMs}`,
    phase: initialPhase,
    taskTitle: String(config.taskTitle || 'Focused Study Block').trim().slice(0, 180) || 'Focused Study Block',
    category: FOCUS_CATEGORIES.includes(config.category) ? config.category : 'Study',
    subjectId: config.subjectId || null,
    unitId: config.unitId || null,
    mood: FOCUS_MOODS.includes(config.mood) ? config.mood : 'elle',
    startedAt: startISO,
    phaseStartedAt: startISO,
    phaseEndsAt: endISO,
    pausedRemainingSec: null,
    plannedFocusMin: focusMin,
    plannedBreakMin: breakMin,
    plannedLongBreakMin: longBreakMin,
    cyclesPlanned,
    currentCycle: clampNumber(Math.round(Number(config.currentCycle ?? 1)), 1, cyclesPlanned, 1),
    distractionCount: Math.max(0, Math.round(Number(config.distractionCount ?? 0))),
    dialImageId: typeof config.dialImageId === 'string' ? config.dialImageId : '',
    sessionIntention: typeof config.sessionIntention === 'string' ? config.sessionIntention.slice(0, 180) : '',
    modeMeta: config.modeMeta && typeof config.modeMeta === 'object' ? config.modeMeta : {},
  };
}

/**
 * Freeze remaining seconds cleanly when user pauses a running timer.
 */
export function pauseFocusRun(activeRun, nowMs = Date.now()) {
  if (!activeRun || (activeRun.phase !== 'focus' && activeRun.phase !== 'short_break' && activeRun.phase !== 'long_break')) {
    return activeRun;
  }
  const endMs = activeRun.phaseEndsAt ? Date.parse(activeRun.phaseEndsAt) : nowMs;
  const remainingSec = Math.max(1, Math.ceil((endMs - nowMs) / 1000));
  return {
    ...activeRun,
    pausedFromPhase: activeRun.phase,
    phase: 'paused',
    pausedRemainingSec: remainingSec,
    phaseEndsAt: null,
  };
}

/**
 * Resume a paused run from its frozen remaining seconds back into its epoch target.
 */
export function resumeFocusRun(activeRun, nowMs = Date.now()) {
  if (!activeRun || activeRun.phase !== 'paused') {
    return activeRun;
  }
  const restoredPhase =
    activeRun.pausedFromPhase === 'short_break' || activeRun.pausedFromPhase === 'long_break'
      ? activeRun.pausedFromPhase
      : 'focus';
  const remainingSec = Math.max(1, Math.round(Number(activeRun.pausedRemainingSec) || activeRun.plannedFocusMin * 60));
  return {
    ...activeRun,
    phase: restoredPhase,
    pausedFromPhase: undefined,
    phaseStartedAt: new Date(nowMs).toISOString(),
    phaseEndsAt: new Date(nowMs + remainingSec * 1000).toISOString(),
    pausedRemainingSec: null,
  };
}

/**
 * Compute exact remaining/elapsed seconds, percentage, and SVG ring arc tip coordinates.
 */
export function computeRunProgress(activeRun, nowMs = Date.now(), ringConfig = { cx: 160, cy: 160, r: 128 }) {
  const { cx = 160, cy = 160, r = 128 } = ringConfig;
  if (!activeRun || activeRun.phase === 'idle') {
    const previewMinutes = Number(activeRun?.plannedFocusMin ?? 50);
    return {
      totalSeconds: previewMinutes * 60,
      remainingSeconds: previewMinutes * 60,
      elapsedSeconds: 0,
      progressFraction: 0,
      percentage: 0,
      isPhaseComplete: false,
      tipPoint: { x: cx, y: cy - r },
    };
  }

  const phaseForDuration =
    activeRun.phase === 'paused' ? activeRun.pausedFromPhase || 'focus' : activeRun.phase;
  const phaseMin =
    phaseForDuration === 'short_break'
      ? activeRun.plannedBreakMin || 10
      : phaseForDuration === 'long_break'
        ? activeRun.plannedLongBreakMin || 20
        : activeRun.plannedFocusMin || 50;
  const totalSeconds = Math.max(1, Math.round(phaseMin * 60));

  let remainingSeconds;
  if (activeRun.phase === 'paused') {
    remainingSeconds = clampNumber(activeRun.pausedRemainingSec, 0, totalSeconds, totalSeconds);
  } else {
    const endMs = activeRun.phaseEndsAt ? Date.parse(activeRun.phaseEndsAt) : nowMs;
    remainingSeconds = Math.max(0, Math.ceil((endMs - nowMs) / 1000));
  }

  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const progressFraction = clampNumber(elapsedSeconds / totalSeconds, 0, 1, 0);
  const percentage = Math.round(progressFraction * 100);

  // Start at top 12 o'clock (-PI/2) moving clockwise
  const angleRad = -Math.PI / 2 + progressFraction * Math.PI * 2;
  const tipPoint = {
    x: Number((cx + r * Math.cos(angleRad)).toFixed(2)),
    y: Number((cy + r * Math.sin(angleRad)).toFixed(2)),
  };

  return {
    totalSeconds,
    remainingSeconds,
    elapsedSeconds,
    progressFraction,
    percentage,
    isPhaseComplete: activeRun.phase !== 'paused' && remainingSeconds === 0,
    tipPoint,
  };
}

/**
 * Advance cleanly when a focus or break phase completes.
 * Returns { nextRun, completedFocusMinutes, finishedAllCycles }.
 */
export function advancePhaseTransition(activeRun, nowMs = Date.now()) {
  if (!activeRun || activeRun.phase === 'idle' || activeRun.phase === 'paused') {
    return { nextRun: activeRun, completedFocusMinutes: 0, finishedAllCycles: false };
  }

  const nowISO = new Date(nowMs).toISOString();

  if (activeRun.phase === 'focus') {
    const isFinalCycle = activeRun.currentCycle >= activeRun.cyclesPlanned;
    const completedFocusMinutes = activeRun.plannedFocusMin || 50;

    if (isFinalCycle) {
      return {
        nextRun: {
          ...DEFAULT_ACTIVE_RUN,
          mood: activeRun.mood,
          plannedFocusMin: activeRun.plannedFocusMin,
          plannedBreakMin: activeRun.plannedBreakMin,
          plannedLongBreakMin: activeRun.plannedLongBreakMin,
          cyclesPlanned: activeRun.cyclesPlanned,
        },
        completedFocusMinutes,
        finishedAllCycles: true,
      };
    }

    const nextBreakPhase = activeRun.currentCycle % 4 === 0 ? 'long_break' : 'short_break';
    const breakMinutes =
      nextBreakPhase === 'long_break'
        ? activeRun.plannedLongBreakMin || 20
        : activeRun.plannedBreakMin || 10;

    return {
      nextRun: {
        ...activeRun,
        phase: nextBreakPhase,
        phaseStartedAt: nowISO,
        phaseEndsAt: new Date(nowMs + breakMinutes * 60 * 1000).toISOString(),
        pausedRemainingSec: null,
      },
      completedFocusMinutes,
      finishedAllCycles: false,
    };
  }

  // Transitioning from short_break / long_break back into next Focus cycle
  const nextCycle = Math.min(activeRun.cyclesPlanned, (activeRun.currentCycle || 1) + 1);
  const focusMinutes = activeRun.plannedFocusMin || 50;
  return {
    nextRun: {
      ...activeRun,
      phase: 'focus',
      currentCycle: nextCycle,
      phaseStartedAt: nowISO,
      phaseEndsAt: new Date(nowMs + focusMinutes * 60 * 1000).toISOString(),
      pausedRemainingSec: null,
    },
    completedFocusMinutes: 0,
    finishedAllCycles: false,
  };
}
