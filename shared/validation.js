// Shared schema validation & sanitization for both backend API and frontend repository.

import { isValidISODate } from './dateUtils.js';
import { AppError, ErrorCategory } from './logger.js';
import {
  ENVIRONMENT_MODES,
  FOCUS_CATEGORIES,
  FOCUS_EXIT_REASONS,
  FOCUS_GARDEN_PLANTS,
  FOCUS_MOODS,
} from './focusTimer.js';

export const CYCLE_FLOW_OPTIONS = ['spotting', 'light', 'medium', 'heavy'];
export const CYCLE_SYMPTOM_OPTIONS = [
  'Cramps',
  'Fatigue',
  'Headache',
  'Bloating',
  'Brain Fog',
  'High Energy',
  'Calm',
  'Low Mood',
];

export const CURRENT_SCHEMA_VERSION = 2;

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,96}$/;

export function assertValidId(id, fieldName = 'id') {
  if (typeof id !== 'string' || !SAFE_ID_RE.test(id)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid ${fieldName}`, {
      status: 400,
      context: { fieldName },
    });
  }
  return id;
}

export function assertValidDate(dateISO, fieldName = 'date') {
  if (!isValidISODate(dateISO)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid ${fieldName} (expected YYYY-MM-DD)`, {
      status: 400,
      context: { fieldName, dateISO },
    });
  }
  return dateISO;
}

export function assertValidBoolean(value, fieldName = 'completed') {
  if (typeof value !== 'boolean') {
    throw new AppError(ErrorCategory.VALIDATION, `${fieldName} must be a boolean`, {
      status: 400,
      context: { fieldName },
    });
  }
  return value;
}

export function sanitizeString(value, { fieldName, minLength = 1, maxLength = 240, required = true } = {}) {
  if (value === undefined || value === null) {
    if (!required) return '';
    throw new AppError(ErrorCategory.VALIDATION, `${fieldName} is required`, {
      status: 400,
      context: { fieldName },
    });
  }
  if (typeof value !== 'string') {
    throw new AppError(ErrorCategory.VALIDATION, `${fieldName} must be a string`, {
      status: 400,
      context: { fieldName },
    });
  }
  const trimmed = value.trim();
  if (required && trimmed.length < minLength) {
    throw new AppError(ErrorCategory.VALIDATION, `${fieldName} cannot be empty`, {
      status: 400,
      context: { fieldName },
    });
  }
  if (trimmed.length > maxLength) {
    throw new AppError(ErrorCategory.VALIDATION, `${fieldName} exceeds maximum length of ${maxLength}`, {
      status: 400,
      context: { fieldName, maxLength },
    });
  }
  return trimmed;
}

export function assertValidDuration(minutes) {
  const num = Number(minutes);
  if (!Number.isFinite(num) || num < 1 || num > 1440) {
    throw new AppError(ErrorCategory.VALIDATION, 'Duration must be between 1 and 1440 minutes', {
      status: 400,
      context: { minutes },
    });
  }
  return Math.round(num);
}

export function validateEventPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid event payload', { status: 400 });
  }
  const date = assertValidDate(payload.date, 'date');
  const title = sanitizeString(payload.title, { fieldName: 'title', minLength: 1, maxLength: 180, required: true });
  const note = sanitizeString(payload.note ?? '', { fieldName: 'note', minLength: 0, maxLength: 500, required: false });
  const id = payload.id !== undefined ? assertValidId(payload.id, 'eventId') : undefined;
  return { id, date, title, note };
}

export function validateCustomTaskPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid task payload', { status: 400 });
  }
  const date = assertValidDate(payload.date, 'date');
  const title = sanitizeString(payload.title, { fieldName: 'title', minLength: 1, maxLength: 200, required: true });
  const durationMinutes = assertValidDuration(payload.durationMinutes ?? 60);
  const id = payload.id !== undefined ? assertValidId(payload.id, 'taskId') : undefined;
  return { id, date, title, durationMinutes };
}

export function validateHabitPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid habit payload', { status: 400 });
  }
  const name = sanitizeString(payload.name, { fieldName: 'name', minLength: 1, maxLength: 160, required: true });
  const id = payload.id !== undefined ? assertValidId(payload.id, 'habitId') : undefined;
  return { id, name };
}

export function validatePeriodPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid period log payload', { status: 400 });
  }
  const startDate = assertValidDate(payload.startDate, 'startDate');
  let endDate = null;
  if (payload.endDate !== undefined && payload.endDate !== null && payload.endDate !== '') {
    endDate = assertValidDate(payload.endDate, 'endDate');
    if (endDate < startDate) {
      throw new AppError(ErrorCategory.VALIDATION, 'endDate cannot be before startDate', {
        status: 400,
        context: { startDate, endDate },
      });
    }
    const diffDays = Math.round(
      (new Date(`${endDate}T00:00:00Z`).getTime() - new Date(`${startDate}T00:00:00Z`).getTime()) / 86400000
    );
    if (diffDays > 20) {
      throw new AppError(ErrorCategory.VALIDATION, 'Period duration cannot exceed 21 days', {
        status: 400,
        context: { startDate, endDate },
      });
    }
  }
  const id = payload.id !== undefined ? assertValidId(payload.id, 'periodId') : `period-${startDate}`;
  return { id, startDate, endDate };
}

export function validateCycleDailyPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid cycle daily log payload', { status: 400 });
  }
  const date = assertValidDate(payload.date, 'date');
  const flow = typeof payload.flow === 'string' ? payload.flow.trim().toLowerCase() : '';
  if (flow && !CYCLE_FLOW_OPTIONS.includes(flow)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid flow value: ${flow}`, {
      status: 400,
      context: { flow },
    });
  }
  const allowedSymptoms = new Set(CYCLE_SYMPTOM_OPTIONS);
  const rawSymptoms = Array.isArray(payload.symptoms) ? payload.symptoms : [];
  const symptoms = [...new Set(rawSymptoms.filter((s) => typeof s === 'string' && allowedSymptoms.has(s)))];
  const note = sanitizeString(payload.note ?? '', {
    fieldName: 'note',
    minLength: 0,
    maxLength: 400,
    required: false,
  });
  return { date, flow, symptoms, note };
}

export function validateCycleSettingsPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid cycle settings payload', { status: 400 });
  }
  const out = {};
  if (payload.cycleLengthDays !== undefined) {
    const n = Number(payload.cycleLengthDays);
    if (!Number.isFinite(n) || n < 18 || n > 60) {
      throw new AppError(ErrorCategory.VALIDATION, 'Cycle length must be between 18 and 60 days', { status: 400 });
    }
    out.cycleLengthDays = Math.round(n);
  }
  if (payload.periodLengthDays !== undefined) {
    const n = Number(payload.periodLengthDays);
    if (!Number.isFinite(n) || n < 1 || n > 14) {
      throw new AppError(ErrorCategory.VALIDATION, 'Period length must be between 1 and 14 days', { status: 400 });
    }
    out.periodLengthDays = Math.round(n);
  }
  if (payload.lutealLengthDays !== undefined) {
    const n = Number(payload.lutealLengthDays);
    if (!Number.isFinite(n) || n < 10 || n > 18) {
      throw new AppError(ErrorCategory.VALIDATION, 'Luteal phase length must be between 10 and 18 days', { status: 400 });
    }
    out.lutealLengthDays = Math.round(n);
  }
  if (payload.autoCalculateCycleLength !== undefined) {
    out.autoCalculateCycleLength = assertValidBoolean(payload.autoCalculateCycleLength, 'autoCalculateCycleLength');
  }
  if (payload.showOnCalendar !== undefined) {
    out.showOnCalendar = assertValidBoolean(payload.showOnCalendar, 'showOnCalendar');
  }
  return out;
}

const FOCUS_RUN_PHASES = ['idle', 'focus', 'short_break', 'long_break', 'paused'];
const FOCUS_SESSION_STATUSES = ['completed', 'partial', 'abandoned'];

function assertValidIsoTimestamp(value, fieldName) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid ${fieldName} timestamp`, {
      status: 400,
      context: { fieldName },
    });
  }
  return new Date(value).toISOString();
}

export function validateFocusSettingsPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid focus settings payload', { status: 400 });
  }
  const out = {};
  if (payload.dailyGoalHours !== undefined) {
    const n = Number(payload.dailyGoalHours);
    if (!Number.isFinite(n) || n < 0.015 || n > 23.99) {
      throw new AppError(ErrorCategory.VALIDATION, 'Daily study goal must be between 1 minute and 23 hr 59 min', { status: 400 });
    }
    const clampedMinutes = Math.max(1, Math.min(1439, Math.round(n * 60)));
    out.dailyGoalHours = Number((clampedMinutes / 60).toFixed(4));
  }
  if (payload.defaultFocusMin !== undefined) {
    const n = Number(payload.defaultFocusMin);
    if (!Number.isFinite(n) || n < 1 || n > 180) {
      throw new AppError(ErrorCategory.VALIDATION, 'Default focus duration must be 1-180 minutes', { status: 400 });
    }
    out.defaultFocusMin = Math.round(n);
  }
  if (payload.defaultBreakMin !== undefined) {
    const n = Number(payload.defaultBreakMin);
    if (!Number.isFinite(n) || n < 1 || n > 60) {
      throw new AppError(ErrorCategory.VALIDATION, 'Short break duration must be 1-60 minutes', { status: 400 });
    }
    out.defaultBreakMin = Math.round(n);
  }
  if (payload.defaultLongBreakMin !== undefined) {
    const n = Number(payload.defaultLongBreakMin);
    if (!Number.isFinite(n) || n < 5 || n > 90) {
      throw new AppError(ErrorCategory.VALIDATION, 'Long break duration must be 5-90 minutes', { status: 400 });
    }
    out.defaultLongBreakMin = Math.round(n);
  }
  if (payload.defaultCycles !== undefined) {
    const n = Number(payload.defaultCycles);
    if (!Number.isFinite(n) || n < 1 || n > 8) {
      throw new AppError(ErrorCategory.VALIDATION, 'Cycle count must be between 1 and 8', { status: 400 });
    }
    out.defaultCycles = Math.round(n);
  }
  if (payload.activeMood !== undefined) {
    if (!FOCUS_MOODS.includes(payload.activeMood)) {
      throw new AppError(ErrorCategory.VALIDATION, `Invalid activeMood: ${payload.activeMood}`, { status: 400 });
    }
    out.activeMood = payload.activeMood;
  }
  if (payload.environmentMode !== undefined) {
    if (!ENVIRONMENT_MODES.includes(payload.environmentMode)) {
      throw new AppError(ErrorCategory.VALIDATION, `Invalid environmentMode: ${payload.environmentMode}`, { status: 400 });
    }
    out.environmentMode = payload.environmentMode;
  }
  if (payload.studioV2 !== undefined) {
    if (!payload.studioV2 || typeof payload.studioV2 !== 'object' || Array.isArray(payload.studioV2)) {
      throw new AppError(ErrorCategory.VALIDATION, 'studioV2 must be an object', { status: 400 });
    }
    out.studioV2 = payload.studioV2;
  }
  if (payload.strictModeDefault !== undefined) {
    out.strictModeDefault = assertValidBoolean(payload.strictModeDefault, 'strictModeDefault');
  }
  if (payload.ambientMix !== undefined) {
    if (!payload.ambientMix || typeof payload.ambientMix !== 'object' || Array.isArray(payload.ambientMix)) {
      throw new AppError(ErrorCategory.VALIDATION, 'ambientMix must be an object', { status: 400 });
    }
    const cleanMix = {};
    for (const key of ['rain', 'lofi', 'cafe', 'library', 'moon']) {
      if (payload.ambientMix[key] !== undefined) {
        const vol = Number(payload.ambientMix[key]);
        if (!Number.isFinite(vol) || vol < 0 || vol > 1) {
          throw new AppError(ErrorCategory.VALIDATION, `Invalid ambient volume for ${key}`, { status: 400 });
        }
        cleanMix[key] = Number(vol.toFixed(2));
      }
    }
    out.ambientMix = cleanMix;
  }
  if (payload.youtubeUrl !== undefined) {
    out.youtubeUrl = sanitizeString(payload.youtubeUrl ?? '', {
      fieldName: 'youtubeUrl',
      minLength: 0,
      maxLength: 400,
      required: false,
    });
  }
  return out;
}

export function validateFocusActiveRunPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid active focus run payload', { status: 400 });
  }
  const phase = typeof payload.phase === 'string' && FOCUS_RUN_PHASES.includes(payload.phase)
    ? payload.phase
    : null;
  if (!phase) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid active run phase', { status: 400 });
  }
  const taskTitle = sanitizeString(payload.taskTitle ?? 'Focused Study Block', {
    fieldName: 'taskTitle',
    minLength: 1,
    maxLength: 180,
    required: true,
  });
  const category = FOCUS_CATEGORIES.includes(payload.category) ? payload.category : 'Study';
  const mood = FOCUS_MOODS.includes(payload.mood) ? payload.mood : 'elle';
  const subjectId = payload.subjectId ? assertValidId(payload.subjectId, 'subjectId') : null;
  const unitId = payload.unitId ? assertValidId(payload.unitId, 'unitId') : null;
  const runId = payload.runId ? assertValidId(payload.runId, 'runId') : '';

  const plannedFocusMin = Math.max(1, Math.min(180, Math.round(Number(payload.plannedFocusMin ?? 50))));
  const plannedBreakMin = Math.max(1, Math.min(60, Math.round(Number(payload.plannedBreakMin ?? 10))));
  const plannedLongBreakMin = Math.max(5, Math.min(90, Math.round(Number(payload.plannedLongBreakMin ?? 20))));
  const cyclesPlanned = Math.max(1, Math.min(8, Math.round(Number(payload.cyclesPlanned ?? 4))));
  const currentCycle = Math.max(1, Math.min(cyclesPlanned, Math.round(Number(payload.currentCycle ?? 1))));
  const distractionCount = Math.max(0, Math.round(Number(payload.distractionCount ?? 0)));

  return {
    runId,
    phase,
    taskTitle,
    category,
    subjectId,
    unitId,
    mood,
    startedAt: payload.startedAt ? assertValidIsoTimestamp(payload.startedAt, 'startedAt') : null,
    phaseStartedAt: payload.phaseStartedAt ? assertValidIsoTimestamp(payload.phaseStartedAt, 'phaseStartedAt') : null,
    phaseEndsAt: payload.phaseEndsAt ? assertValidIsoTimestamp(payload.phaseEndsAt, 'phaseEndsAt') : null,
    pausedRemainingSec:
      payload.pausedRemainingSec !== undefined && payload.pausedRemainingSec !== null
        ? Math.max(0, Math.round(Number(payload.pausedRemainingSec)))
        : null,
    plannedFocusMin,
    plannedBreakMin,
    plannedLongBreakMin,
    cyclesPlanned,
    currentCycle,
    distractionCount,
    dialImageId:
      typeof payload.dialImageId === 'string' ? payload.dialImageId.trim().slice(0, 80) : '',
    sessionIntention:
      typeof payload.sessionIntention === 'string'
        ? payload.sessionIntention.trim().slice(0, 180)
        : '',
    modeMeta:
      payload.modeMeta && typeof payload.modeMeta === 'object' && !Array.isArray(payload.modeMeta)
        ? payload.modeMeta
        : {},
  };
}

export function validateFocusSessionPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid focus session payload', { status: 400 });
  }
  const sessionDate = assertValidDate(payload.sessionDate, 'sessionDate');
  const taskTitle = sanitizeString(payload.taskTitle ?? 'Focused Study Block', {
    fieldName: 'taskTitle',
    minLength: 1,
    maxLength: 180,
    required: true,
  });
  if (payload.category !== undefined && !FOCUS_CATEGORIES.includes(payload.category)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid focus category: ${payload.category}`, { status: 400 });
  }
  const category = payload.category || 'Study';
  if (payload.mood !== undefined && !FOCUS_MOODS.includes(payload.mood)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid mood: ${payload.mood}`, { status: 400 });
  }
  const mood = payload.mood || 'elle';

  const status = payload.status || 'completed';
  if (!FOCUS_SESSION_STATUSES.includes(status)) {
    throw new AppError(ErrorCategory.VALIDATION, `Invalid session status: ${status}`, { status: 400 });
  }

  const plannedMinutes = Math.max(1, Math.min(480, Math.round(Number(payload.plannedMinutes ?? 50))));
  const actualMinutesNum = Number(payload.actualMinutes ?? plannedMinutes);
  if (!Number.isFinite(actualMinutesNum) || actualMinutesNum < 0 || actualMinutesNum > 720) {
    throw new AppError(ErrorCategory.VALIDATION, 'actualMinutes must be between 0 and 720', { status: 400 });
  }
  const actualMinutes = Math.round(actualMinutesNum * 10) / 10;
  const breakMinutes = Math.max(0, Math.min(240, Math.round(Number(payload.breakMinutes ?? 0))));
  const cyclesPlanned = Math.max(1, Math.min(8, Math.round(Number(payload.cyclesPlanned ?? 1))));
  const cyclesCompleted = Math.max(0, Math.min(8, Math.round(Number(payload.cyclesCompleted ?? 1))));
  const distractionCount = Math.max(0, Math.min(999, Math.round(Number(payload.distractionCount ?? 0))));

  let exitReason = '';
  if (payload.exitReason) {
    const cleanReason = sanitizeString(payload.exitReason, {
      fieldName: 'exitReason',
      minLength: 1,
      maxLength: 120,
      required: false,
    });
    exitReason = FOCUS_EXIT_REASONS.includes(cleanReason) ? cleanReason : cleanReason;
  }

  const allowedPlants = new Set(FOCUS_GARDEN_PLANTS.map((p) => p.key));
  const preferredPlantKey =
    typeof payload.preferredPlantKey === 'string' && allowedPlants.has(payload.preferredPlantKey)
      ? payload.preferredPlantKey
      : '';

  return {
    id: payload.id !== undefined ? assertValidId(payload.id, 'sessionId') : undefined,
    sessionDate,
    startedAt: payload.startedAt ? assertValidIsoTimestamp(payload.startedAt, 'startedAt') : new Date().toISOString(),
    endedAt: payload.endedAt ? assertValidIsoTimestamp(payload.endedAt, 'endedAt') : new Date().toISOString(),
    plannedMinutes,
    actualMinutes,
    breakMinutes,
    cyclesPlanned,
    cyclesCompleted,
    taskTitle,
    category,
    subjectId: payload.subjectId ? assertValidId(payload.subjectId, 'subjectId') : null,
    unitId: payload.unitId ? assertValidId(payload.unitId, 'unitId') : null,
    mood,
    status,
    exitReason,
    distractionCount,
    preferredPlantKey,
    modeMeta:
      payload.modeMeta && typeof payload.modeMeta === 'object' && !Array.isArray(payload.modeMeta)
        ? payload.modeMeta
        : {},
  };
}

export function validateGardenUpdatePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(ErrorCategory.VALIDATION, 'Invalid garden update payload', { status: 400 });
  }
  const out = {};
  if (payload.note !== undefined) {
    out.note = sanitizeString(payload.note ?? '', {
      fieldName: 'note',
      minLength: 0,
      maxLength: 300,
      required: false,
    });
  }
  if (payload.waterIncrement !== undefined) {
    out.waterIncrement = assertValidBoolean(Boolean(payload.waterIncrement), 'waterIncrement');
  }
  return out;
}

// Validates and normalizes legacy v1 localStorage state for deterministic v1 -> v2 migration.
export function sanitizeLegacyState(raw, knownUnitIds = null, knownExtraTaskIds = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const completedUnitIds = Array.isArray(raw.completedUnitIds)
    ? [...new Set(raw.completedUnitIds.filter((id) => typeof id === 'string' && SAFE_ID_RE.test(id) && (!knownUnitIds || knownUnitIds.has(id))))]
    : [];

  const extraTaskCompletions = {};
  if (raw.extraTaskCompletions && typeof raw.extraTaskCompletions === 'object' && !Array.isArray(raw.extraTaskCompletions)) {
    for (const [k, v] of Object.entries(raw.extraTaskCompletions)) {
      if (SAFE_ID_RE.test(k) && typeof v === 'boolean' && (!knownExtraTaskIds || knownExtraTaskIds.has(k))) {
        extraTaskCompletions[k] = v;
      }
    }
  }

  const customUnitMeta = {};
  if (raw.customUnitMeta && typeof raw.customUnitMeta === 'object' && !Array.isArray(raw.customUnitMeta)) {
    for (const [unitId, meta] of Object.entries(raw.customUnitMeta)) {
      if (SAFE_ID_RE.test(unitId) && (!knownUnitIds || knownUnitIds.has(unitId)) && meta && typeof meta === 'object') {
        const title = typeof meta.title === 'string' ? meta.title.trim().slice(0, 240) : '';
        const topics = typeof meta.topics === 'string' ? meta.topics.trim().slice(0, 1000) : '';
        if (title || topics) {
          customUnitMeta[unitId] = { title, topics };
        }
      }
    }
  }

  const customScheduleTasks = {};
  if (raw.customScheduleTasks && typeof raw.customScheduleTasks === 'object' && !Array.isArray(raw.customScheduleTasks)) {
    for (const [dateISO, list] of Object.entries(raw.customScheduleTasks)) {
      if (isValidISODate(dateISO) && Array.isArray(list)) {
        const cleanList = [];
        const seenIds = new Set();
        for (const item of list) {
          if (!item || typeof item !== 'object') continue;
          if (typeof item.id !== 'string' || !SAFE_ID_RE.test(item.id) || seenIds.has(item.id)) continue;
          if (typeof item.title !== 'string' || !item.title.trim()) continue;
          seenIds.add(item.id);
          cleanList.push({
            id: item.id,
            title: item.title.trim().slice(0, 200),
            durationMinutes: Number.isFinite(Number(item.durationMinutes))
              ? Math.max(1, Math.min(1440, Math.round(Number(item.durationMinutes))))
              : 60,
            completed: Boolean(item.completed),
          });
        }
        if (cleanList.length > 0) customScheduleTasks[dateISO] = cleanList;
      }
    }
  }

  const habits = Array.isArray(raw.habits)
    ? raw.habits
        .filter((h) => h && typeof h === 'object' && typeof h.id === 'string' && SAFE_ID_RE.test(h.id) && typeof h.name === 'string' && h.name.trim())
        .map((h) => ({ id: h.id, name: h.name.trim().slice(0, 160) }))
    : null;

  const habitLog = {};
  if (raw.habitLog && typeof raw.habitLog === 'object' && !Array.isArray(raw.habitLog)) {
    for (const [dateISO, record] of Object.entries(raw.habitLog)) {
      if (isValidISODate(dateISO) && record && typeof record === 'object' && !Array.isArray(record)) {
        const cleanRecord = {};
        for (const [habitId, done] of Object.entries(record)) {
          if (SAFE_ID_RE.test(habitId) && typeof done === 'boolean') {
            cleanRecord[habitId] = done;
          }
        }
        if (Object.keys(cleanRecord).length > 0) habitLog[dateISO] = cleanRecord;
      }
    }
  }

  const calendarEvents = {};
  if (raw.calendarEvents && typeof raw.calendarEvents === 'object' && !Array.isArray(raw.calendarEvents)) {
    for (const [dateISO, list] of Object.entries(raw.calendarEvents)) {
      if (isValidISODate(dateISO) && Array.isArray(list)) {
        const cleanList = [];
        const seenIds = new Set();
        for (const ev of list) {
          if (!ev || typeof ev !== 'object') continue;
          if (typeof ev.id !== 'string' || !SAFE_ID_RE.test(ev.id) || seenIds.has(ev.id)) continue;
          if (typeof ev.title !== 'string' || !ev.title.trim()) continue;
          seenIds.add(ev.id);
          cleanList.push({
            id: ev.id,
            title: ev.title.trim().slice(0, 180),
            note: typeof ev.note === 'string' ? ev.note.trim().slice(0, 500) : '',
          });
        }
        if (cleanList.length > 0) calendarEvents[dateISO] = cleanList;
      }
    }
  }

  const soundEnabled = raw.soundEnabled !== undefined ? Boolean(raw.soundEnabled) : true;

  const cyclePeriods = Array.isArray(raw.cyclePeriods)
    ? raw.cyclePeriods
        .filter((p) => p && typeof p === 'object' && isValidISODate(p.startDate))
        .map((p) => ({
          id: typeof p.id === 'string' && SAFE_ID_RE.test(p.id) ? p.id : `period-${p.startDate}`,
          startDate: p.startDate,
          endDate: p.endDate && isValidISODate(p.endDate) && p.endDate >= p.startDate ? p.endDate : null,
        }))
    : [];

  const cycleDailyLogs = {};
  if (raw.cycleDailyLogs && typeof raw.cycleDailyLogs === 'object' && !Array.isArray(raw.cycleDailyLogs)) {
    const allowedSym = new Set(CYCLE_SYMPTOM_OPTIONS);
    for (const [dateISO, rec] of Object.entries(raw.cycleDailyLogs)) {
      if (!isValidISODate(dateISO) || !rec || typeof rec !== 'object') continue;
      const flow = typeof rec.flow === 'string' && CYCLE_FLOW_OPTIONS.includes(rec.flow) ? rec.flow : '';
      const symptoms = Array.isArray(rec.symptoms)
        ? [...new Set(rec.symptoms.filter((s) => typeof s === 'string' && allowedSym.has(s)))]
        : [];
      const note = typeof rec.note === 'string' ? rec.note.trim().slice(0, 400) : '';
      if (flow || symptoms.length > 0 || note) {
        cycleDailyLogs[dateISO] = { flow, symptoms, note };
      }
    }
  }

  let cycleSettings = null;
  if (raw.cycleSettings && typeof raw.cycleSettings === 'object' && !Array.isArray(raw.cycleSettings)) {
    try {
      cycleSettings = validateCycleSettingsPayload(raw.cycleSettings);
    } catch {
      cycleSettings = null;
    }
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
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
  };
}

export function createStableId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
