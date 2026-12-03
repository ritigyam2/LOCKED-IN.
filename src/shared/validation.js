// Shared schema validation & sanitization for both backend API and frontend repository.

import { isValidISODate } from '../utils/dateUtils.js';
import { AppError, ErrorCategory } from './logger.js';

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
  };
}

export function createStableId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
