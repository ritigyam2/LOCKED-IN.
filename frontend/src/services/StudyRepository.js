// Single Data Access / Repository Layer for LOCKED IN.
// Hides storage implementation details (SQLite API + offline localStorage cache + pending-write queue + v1->v2 migration)
// from UI components.

import { INITIAL_UNITS, INITIAL_HABITS, DAILY_PLANS } from '../data/studyData.js';
import { DEFAULT_CYCLE_SETTINGS } from '../../../shared/cycleTracker.js';
import {
  DEFAULT_ACTIVE_RUN,
  DEFAULT_FOCUS_SETTINGS,
  selectGardenPlant,
} from '../../../shared/focusTimer.js';
import {
  CURRENT_SCHEMA_VERSION,
  assertValidBoolean,
  assertValidDate,
  assertValidId,
  createStableId,
  sanitizeLegacyState,
  sanitizeString,
  validateCustomTaskPayload,
  validateCycleDailyPayload,
  validateCycleSettingsPayload,
  validateEventPayload,
  validateFocusActiveRunPayload,
  validateFocusSessionPayload,
  validateFocusSettingsPayload,
  validateGardenUpdatePayload,
  validateHabitPayload,
  validatePeriodPayload,
} from '../../../shared/validation.js';
import { ErrorCategory, logEvent, logStructuredError } from '../../../shared/logger.js';

export const LEGACY_STORAGE_KEY_V1 = 'locked-in-study-tracker-v1';
export const CACHE_STORAGE_KEY_V2 = 'locked-in-study-tracker-v2';
export const PENDING_OPS_KEY_V2 = 'locked-in-pending-ops-v2';
export const CORRUPT_BACKUP_KEY = 'locked-in-study-tracker-corrupt-backup';

const KNOWN_UNIT_IDS = new Set(INITIAL_UNITS.map((u) => u.id));
const KNOWN_EXTRA_TASK_IDS = new Set(
  Object.values(DAILY_PLANS).flatMap((p) => p.extraTasks.map((t) => t.id))
);

function getDefaultSnapshot() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    completedUnitIds: [],
    extraTaskCompletions: {},
    customUnitMeta: {},
    customScheduleTasks: {},
    habits: INITIAL_HABITS,
    habitLog: {},
    calendarEvents: {},
    soundEnabled: true,
    cyclePeriods: [],
    cycleDailyLogs: {},
    cycleSettings: { ...DEFAULT_CYCLE_SETTINGS },
    focusSettings: { ...DEFAULT_FOCUS_SETTINGS, ambientMix: { ...DEFAULT_FOCUS_SETTINGS.ambientMix } },
    focusActiveRun: { ...DEFAULT_ACTIVE_RUN },
    focusSessions: [],
    focusGarden: [],
  };
}

function safeReadJson(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return { ok: true, value: null };
    return { ok: true, value: JSON.parse(raw), raw };
  } catch (err) {
    return { ok: false, error: err, raw: storage.getItem(key) };
  }
}

function safeWriteJson(storage, key, val) {
  try {
    storage.setItem(key, JSON.stringify(val));
    return true;
  } catch (err) {
    logStructuredError('repository.storage.write', err, { key });
    return false;
  }
}

export class StudyRepository {
  constructor({
    storage = typeof window !== 'undefined' ? window.localStorage : null,
    fetcher = typeof window !== 'undefined' && typeof window.fetch === 'function'
      ? window.fetch.bind(window)
      : typeof fetch === 'function'
      ? fetch
      : null,
    apiBase = '/api',
  } = {}) {
    this.storage = storage;
    this.fetcher = fetcher;
    this.apiBase = apiBase;
    this.opChain = Promise.resolve();
    this.onlineBound = false;
    this.syncedToServer = false;
  }

  // Synchronous initial state load (with safe v1 -> v2 migration & corruption backup)
  loadLocalSnapshot() {
    if (!this.storage) return getDefaultSnapshot();

    const v2Read = safeReadJson(this.storage, CACHE_STORAGE_KEY_V2);
    if (!v2Read.ok) {
      this._preserveCorruptRaw(CACHE_STORAGE_KEY_V2, v2Read.raw);
    }

    const v1Read = safeReadJson(this.storage, LEGACY_STORAGE_KEY_V1);
    if (!v1Read.ok) {
      this._preserveCorruptRaw(LEGACY_STORAGE_KEY_V1, v1Read.raw);
    }

    // Case 1: v2 cache already exists and is valid
    if (v2Read.ok && v2Read.value) {
      const cleanV2 = sanitizeLegacyState(v2Read.value, KNOWN_UNIT_IDS, KNOWN_EXTRA_TASK_IDS);
      if (cleanV2) {
        this.syncedToServer = Boolean(v2Read.value.syncedToServer);
        return {
          ...cleanV2,
          habits: cleanV2.habits || INITIAL_HABITS,
          syncedToServer: this.syncedToServer,
        };
      }
    }

    // Case 2: Migrate existing v1 localStorage safely into v2 without deleting v1 prematurely
    if (v1Read.ok && v1Read.value) {
      const migrated = sanitizeLegacyState(v1Read.value, KNOWN_UNIT_IDS, KNOWN_EXTRA_TASK_IDS);
      if (migrated) {
        const snapshot = {
          ...migrated,
          habits: migrated.habits || INITIAL_HABITS,
          migratedFromV1At: new Date().toISOString(),
        };
        safeWriteJson(this.storage, CACHE_STORAGE_KEY_V2, snapshot);
        logEvent('info', 'repository.migrate.local', 'Migrated v1 localStorage to v2 schema');
        return snapshot;
      }
    }

    const fresh = getDefaultSnapshot();
    safeWriteJson(this.storage, CACHE_STORAGE_KEY_V2, fresh);
    return fresh;
  }

  _preserveCorruptRaw(sourceKey, raw) {
    if (!this.storage || !raw) return;
    try {
      this.storage.setItem(
        CORRUPT_BACKUP_KEY,
        JSON.stringify({
          sourceKey,
          backedUpAt: new Date().toISOString(),
          raw: String(raw).slice(0, 50000),
        })
      );
      logEvent('warn', 'repository.corrupt', `Backed up malformed ${sourceKey}`);
    } catch {
      // Ignore storage errors
    }
  }

  saveLocalSnapshot(snapshot) {
    if (!this.storage) return;
    if (snapshot?.syncedToServer) {
      this.syncedToServer = true;
    }
    safeWriteJson(this.storage, CACHE_STORAGE_KEY_V2, {
      ...snapshot,
      syncedToServer: this.syncedToServer,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    });
  }

  _getPendingOps() {
    if (!this.storage) return [];
    const res = safeReadJson(this.storage, PENDING_OPS_KEY_V2);
    return res.ok && Array.isArray(res.value) ? res.value : [];
  }

  _savePendingOps(ops) {
    if (!this.storage) return;
    safeWriteJson(this.storage, PENDING_OPS_KEY_V2, ops);
  }

  async _request(method, endpoint, body = undefined, timeoutMs = 4500) {
    if (!this.fetcher) {
      throw new Error('Fetch unavailable');
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await this.fetcher(`${this.apiBase}${endpoint}`, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined,
      });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) msg = errJson.error.message;
        } catch {
          // Ignore parse errors
        }
        const err = new Error(msg);
        err.status = res.status;
        err.isHttp = true;
        throw err;
      }
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  _enqueueRemoteOp(op) {
    if (!this.fetcher) return;
    const pending = this._getPendingOps();
    pending.push(op);
    this._savePendingOps(pending);

    this.opChain = this.opChain
      .then(() => this.flushPendingOps())
      .catch((err) => {
        logStructuredError('repository.queue', err);
      });
  }

  async flushPendingOps() {
    if (!this.fetcher) return true;
    const queue = this._getPendingOps();
    if (queue.length === 0) return true;

    const remaining = [...queue];
    while (remaining.length > 0) {
      const op = remaining[0];
      try {
        await this._request(op.method, op.endpoint, op.body);
        remaining.shift();
        this._savePendingOps(remaining);
      } catch (err) {
        // Validation/4xx errors cannot succeed on retry — drop malformed op & log
        if (err.isHttp && err.status >= 400 && err.status < 500) {
          logStructuredError('repository.sync.rejected', err, { op: op.endpoint });
          remaining.shift();
          this._savePendingOps(remaining);
          continue;
        }
        // Network or 5xx error — preserve remaining queue for retry
        logStructuredError('repository.sync.deferred', {
          category: ErrorCategory.NETWORK,
          message: err.message,
        });
        this._savePendingOps(remaining);
        return false;
      }
    }
    return true;
  }

  // Called once on startup to migrate any local data into SQLite & hydrate canonical server state
  async syncWithServer(localSnapshot, onHydrate) {
    if (!this.fetcher) return;

    if (typeof window !== 'undefined' && !this.onlineBound) {
      this.onlineBound = true;
      window.addEventListener('online', () => {
        this.opChain = this.opChain.then(() => this.flushPendingOps());
      });
    }

    const hasUserActivity = (snap) =>
      snap &&
      ((snap.completedUnitIds?.length ?? 0) > 0 ||
        Object.keys(snap.extraTaskCompletions || {}).length > 0 ||
        Object.keys(snap.customUnitMeta || {}).length > 0 ||
        Object.keys(snap.customScheduleTasks || {}).length > 0 ||
        Object.keys(snap.habitLog || {}).length > 0 ||
        Object.keys(snap.calendarEvents || {}).length > 0 ||
        (snap.cyclePeriods?.length ?? 0) > 0 ||
        Object.keys(snap.cycleDailyLogs || {}).length > 0 ||
        (snap.focusSessions?.length ?? 0) > 0 ||
        (snap.focusActiveRun && snap.focusActiveRun.phase !== 'idle') ||
        snap.soundEnabled === false);

    try {
      // 1. Wait for any local in-flight opChain and flush queued offline writes first
      await this.opChain;
      await this.flushPendingOps();

      // 2. Fetch canonical server state
      let serverState = await this._request('GET', '/state');

      // 3. Migrate local data into SQLite if server is still untouched OR local data was never synced
      const localHasData = hasUserActivity(localSnapshot);
      const serverHasData = hasUserActivity(serverState);

      if (localHasData && (!serverHasData || !localSnapshot.syncedToServer)) {
        const migKey = !serverHasData
          ? `local_to_sqlite_${Date.now()}`
          : 'client_local_v1_to_sqlite_v2';
        await this._request('POST', '/migrate', {
          migrationKey: migKey,
          payload: localSnapshot,
        });
        serverState = await this._request('GET', '/state');
      }

      // 4. Only hydrate UI if no new local ops are still waiting to flush
      if (serverState && typeof serverState === 'object' && this._getPendingOps().length === 0) {
        const hydrated = { ...serverState, syncedToServer: true };
        this.saveLocalSnapshot(hydrated);
        if (typeof onHydrate === 'function') {
          onHydrate(hydrated);
        }
      }
    } catch (err) {
      // Offline/backend unavailable fallback: keep working locally without disturbing UI
      logStructuredError('repository.startup.offlineFallback', {
        category: ErrorCategory.NETWORK,
        message: err?.message || 'Backend unavailable; operating with local cache',
      });
    }
  }

  // Canonical Domain Operations (Validated + Idempotent + Atomic Local Cache + Serialized Server Sync)

  setUnitCompletion(unitId, completed) {
    assertValidId(unitId, 'unitId');
    assertValidBoolean(completed, 'completed');
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/units/${encodeURIComponent(unitId)}/completion`,
      body: { completed },
    });
  }

  updateUnitMeta(unitId, title, topics) {
    assertValidId(unitId, 'unitId');
    const cleanTitle = sanitizeString(title, { fieldName: 'title', minLength: 1, maxLength: 240, required: true });
    const cleanTopics = sanitizeString(topics ?? '', { fieldName: 'topics', minLength: 0, maxLength: 1000, required: false });
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/units/${encodeURIComponent(unitId)}/meta`,
      body: { title: cleanTitle, topics: cleanTopics },
    });
    return { title: cleanTitle, topics: cleanTopics };
  }

  setExtraTaskCompletion(taskId, completed) {
    assertValidId(taskId, 'taskId');
    assertValidBoolean(completed, 'completed');
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/extra-tasks/${encodeURIComponent(taskId)}/completion`,
      body: { completed },
    });
  }

  addCustomTask(dateISO, title, durationMinutes) {
    const clean = validateCustomTaskPayload({
      id: createStableId('custom'),
      date: dateISO,
      title,
      durationMinutes,
    });
    const record = {
      id: clean.id,
      title: clean.title,
      durationMinutes: clean.durationMinutes,
      completed: false,
    };
    this._enqueueRemoteOp({
      method: 'POST',
      endpoint: '/custom-tasks',
      body: clean,
    });
    return record;
  }

  setCustomTaskCompletion(taskId, completed) {
    assertValidId(taskId, 'taskId');
    assertValidBoolean(completed, 'completed');
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/custom-tasks/${encodeURIComponent(taskId)}/completion`,
      body: { completed },
    });
  }

  deleteCustomTask(taskId) {
    assertValidId(taskId, 'taskId');
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: `/custom-tasks/${encodeURIComponent(taskId)}`,
    });
  }

  addCalendarEvent(dateISO, title, note = '') {
    const clean = validateEventPayload({
      id: createStableId('ev'),
      date: dateISO,
      title,
      note,
    });
    const record = { id: clean.id, title: clean.title, note: clean.note };
    this._enqueueRemoteOp({
      method: 'POST',
      endpoint: '/events',
      body: clean,
    });
    return record;
  }

  updateCalendarEvent(dateISO, eventId, title, note = '') {
    const clean = validateEventPayload({
      id: eventId,
      date: dateISO,
      title,
      note,
    });
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/events/${encodeURIComponent(clean.id)}`,
      body: { title: clean.title, note: clean.note },
    });
    return { id: clean.id, title: clean.title, note: clean.note };
  }

  deleteCalendarEvent(eventId) {
    assertValidId(eventId, 'eventId');
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: `/events/${encodeURIComponent(eventId)}`,
    });
  }

  setHabitCompletion(dateISO, habitId, completed) {
    assertValidDate(dateISO, 'date');
    assertValidId(habitId, 'habitId');
    assertValidBoolean(completed, 'completed');
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: '/self-care/entries',
      body: { date: dateISO, habitId, completed },
    });
  }

  addHabit(name) {
    const clean = validateHabitPayload({
      id: createStableId('habit'),
      name,
    });
    this._enqueueRemoteOp({
      method: 'POST',
      endpoint: '/self-care/habits',
      body: clean,
    });
    return clean;
  }

  renameHabit(habitId, name) {
    const clean = validateHabitPayload({ id: habitId, name });
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/self-care/habits/${encodeURIComponent(clean.id)}`,
      body: { name: clean.name },
    });
    return clean;
  }

  deleteHabit(habitId) {
    assertValidId(habitId, 'habitId');
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: `/self-care/habits/${encodeURIComponent(habitId)}`,
    });
  }

  setSoundPreference(enabled) {
    assertValidBoolean(enabled, 'soundEnabled');
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: '/preferences',
      body: { key: 'soundEnabled', value: String(enabled) },
    });
  }

  upsertPeriodLog(startDate, endDate = null) {
    const clean = validatePeriodPayload({
      id: `period-${startDate}`,
      startDate,
      endDate,
    });
    this._enqueueRemoteOp({
      method: 'POST',
      endpoint: '/cycle/periods',
      body: clean,
    });
    return clean;
  }

  deletePeriodLog(startDate) {
    assertValidDate(startDate, 'startDate');
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: `/cycle/periods/${encodeURIComponent(startDate)}`,
    });
  }

  saveCycleDailyLog(dateISO, flow = '', symptoms = [], note = '') {
    const clean = validateCycleDailyPayload({ date: dateISO, flow, symptoms, note });
    this._enqueueRemoteOp({
      method: 'PUT',
      endpoint: '/cycle/daily',
      body: clean,
    });
    return clean;
  }

  updateCycleSettings(patch) {
    const clean = validateCycleSettingsPayload(patch);
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: '/cycle/settings',
      body: clean,
    });
    return clean;
  }

  updateFocusSettings(patch) {
    const clean = validateFocusSettingsPayload(patch);
    this._enqueueRemoteOp({
      method: 'PUT',
      endpoint: '/focus/settings',
      body: clean,
    });
    return clean;
  }

  saveFocusActiveRun(runState) {
    const clean = validateFocusActiveRunPayload(runState);
    this._enqueueRemoteOp({
      method: 'PUT',
      endpoint: '/focus/active-run',
      body: clean,
    });
    return clean;
  }

  clearFocusActiveRun() {
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: '/focus/active-run',
    });
    return { ...DEFAULT_ACTIVE_RUN };
  }

  recordFocusSession(sessionInput, { clearActiveRun = false } = {}) {
    const id = sessionInput?.id ? assertValidId(sessionInput.id, 'sessionId') : createStableId('focus');
    const clean = validateFocusSessionPayload({ ...sessionInput, id });
    const plant = selectGardenPlant({
      actualMinutes: clean.actualMinutes,
      status: clean.status,
      mood: clean.mood,
      preferredPlantKey: clean.preferredPlantKey,
    });
    const gardenItem = {
      id: createStableId('bloom'),
      sessionId: id,
      plantedDate: clean.sessionDate,
      plantKey: plant.plantKey,
      growthStage: plant.growthStage,
      mood: clean.mood,
      label: clean.taskTitle,
      note: '',
      wateredCount: 0,
      createdAt: clean.endedAt,
    };
    this._enqueueRemoteOp({
      method: 'POST',
      endpoint: '/focus/sessions',
      body: { ...clean, id, clearActiveRun: Boolean(clearActiveRun) },
    });
    return { session: { ...clean, id }, gardenItem };
  }

  updateFocusGardenItem(gardenId, patch) {
    assertValidId(gardenId, 'gardenId');
    const clean = validateGardenUpdatePayload(patch);
    this._enqueueRemoteOp({
      method: 'PATCH',
      endpoint: `/focus/garden/${encodeURIComponent(gardenId)}`,
      body: clean,
    });
    return clean;
  }

  deleteFocusSession(sessionId) {
    assertValidId(sessionId, 'sessionId');
    this._enqueueRemoteOp({
      method: 'DELETE',
      endpoint: `/focus/sessions/${encodeURIComponent(sessionId)}`,
    });
  }
}

export const defaultStudyRepository = new StudyRepository();
