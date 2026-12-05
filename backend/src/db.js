import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
  INITIAL_HABITS,
} from '../../shared/studyCatalog.js';
import {
  CURRENT_SCHEMA_VERSION,
  assertValidBoolean,
  assertValidDate,
  assertValidDuration,
  assertValidId,
  createStableId,
  sanitizeLegacyState,
  sanitizeString,
  validateCustomTaskPayload,
  validateEventPayload,
  validateHabitPayload,
} from '../../shared/validation.js';
import { AppError, ErrorCategory, logStructuredError } from '../../shared/logger.js';

const DEFAULT_DB_PATH = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : path.resolve(import.meta.dirname, '../data/locked-in.sqlite');

export function createStudyDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA busy_timeout = 5000;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  function withTransaction(fn) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch (rbErr) {
        logStructuredError('db.rollback', rbErr);
      }
      throw err;
    }
  }

  function initSchemaAndSeed() {
    const now = new Date().toISOString();

    db.exec(`
      CREATE TABLE IF NOT EXISTS schema_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS subjects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL,
        code TEXT NOT NULL,
        track TEXT NOT NULL,
        priority_rank INTEGER NOT NULL,
        total_units INTEGER NOT NULL CHECK(total_units > 0),
        pass1_window TEXT NOT NULL,
        pass2_window TEXT NOT NULL,
        tint TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS units (
        id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
        unit_number INTEGER NOT NULL CHECK(unit_number > 0),
        title TEXT NOT NULL,
        topics TEXT NOT NULL,
        default_title TEXT NOT NULL,
        default_topics TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL CHECK(estimated_minutes > 0),
        is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK(is_placeholder IN (0, 1)),
        completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(subject_id, unit_number)
      );

      CREATE TABLE IF NOT EXISTS exams (
        id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
        exam_date TEXT NOT NULL,
        label TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS daily_plans (
        date TEXT PRIMARY KEY,
        day_label TEXT NOT NULL,
        phase TEXT NOT NULL CHECK(phase IN ('pass1', 'pass2')),
        total_hours REAL NOT NULL,
        milestone TEXT NOT NULL,
        summary_note TEXT NOT NULL,
        unit_ids_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS daily_extra_tasks (
        id TEXT PRIMARY KEY,
        plan_date TEXT NOT NULL REFERENCES daily_plans(date) ON DELETE CASCADE,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0),
        sort_order INTEGER NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
        completed_at TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS custom_date_tasks (
        id TEXT PRIMARY KEY,
        plan_date TEXT NOT NULL,
        title TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0),
        completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        event_date TEXT NOT NULL,
        title TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS self_care_habits (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
        sort_order INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS self_care_entries (
        id TEXT PRIMARY KEY,
        habit_id TEXT NOT NULL REFERENCES self_care_habits(id) ON DELETE CASCADE,
        entry_date TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
        completed_at TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE(habit_id, entry_date)
      );

      CREATE TABLE IF NOT EXISTS preferences (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS migrations_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        migration_key TEXT NOT NULL UNIQUE,
        applied_at TEXT NOT NULL,
        details TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_units_subject ON units(subject_id);
      CREATE INDEX IF NOT EXISTS idx_extra_tasks_date ON daily_extra_tasks(plan_date);
      CREATE INDEX IF NOT EXISTS idx_custom_tasks_date ON custom_date_tasks(plan_date);
      CREATE INDEX IF NOT EXISTS idx_calendar_events_date ON calendar_events(event_date);
      CREATE INDEX IF NOT EXISTS idx_self_care_date ON self_care_entries(entry_date);
    `);

    withTransaction(() => {
      db.prepare('INSERT OR IGNORE INTO schema_meta (key, value) VALUES (?, ?)').run(
        'schema_version',
        String(CURRENT_SCHEMA_VERSION)
      );

      const upsertSubj = db.prepare(`
        INSERT INTO subjects
          (id, name, short_name, code, track, priority_rank, total_units, pass1_window, pass2_window, tint, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          short_name = excluded.short_name,
          code = excluded.code,
          track = excluded.track,
          priority_rank = excluded.priority_rank,
          total_units = excluded.total_units,
          pass1_window = excluded.pass1_window,
          pass2_window = excluded.pass2_window,
          tint = excluded.tint,
          updated_at = excluded.updated_at
      `);
      for (const s of SUBJECTS) {
        upsertSubj.run(
          s.id,
          s.name,
          s.shortName,
          s.code,
          s.track,
          s.priorityRank,
          s.totalUnits,
          s.pass1Window,
          s.pass2Window,
          s.tint,
          now,
          now
        );
      }

      const upsertUnit = db.prepare(`
        INSERT INTO units
          (id, subject_id, unit_number, title, topics, default_title, default_topics, estimated_minutes, is_placeholder, completed, completed_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          estimated_minutes = excluded.estimated_minutes,
          default_title = excluded.default_title,
          default_topics = excluded.default_topics,
          title = CASE WHEN units.title = units.default_title THEN excluded.title ELSE units.title END,
          topics = CASE WHEN units.topics = units.default_topics THEN excluded.topics ELSE units.topics END,
          updated_at = excluded.updated_at
      `);
      for (const u of INITIAL_UNITS) {
        upsertUnit.run(
          u.id,
          u.subjectId,
          u.unitNumber,
          u.title,
          u.topics,
          u.title,
          u.topics,
          u.estimatedMinutes,
          u.isPlaceholder ? 1 : 0,
          now,
          now
        );
      }

      const upsertExam = db.prepare(`
        INSERT INTO exams (id, subject_id, exam_date, label, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          subject_id = excluded.subject_id,
          exam_date = excluded.exam_date,
          label = excluded.label,
          updated_at = excluded.updated_at
      `);
      for (const e of EXAMS) {
        upsertExam.run(e.id, e.subjectId, e.date, e.label, now, now);
      }

      const validPlanDates = new Set(Object.keys(DAILY_PLANS));
      const validExtraIds = new Set(
        Object.values(DAILY_PLANS).flatMap((p) => p.extraTasks.map((t) => t.id))
      );

      for (const row of db.prepare('SELECT date FROM daily_plans').all()) {
        if (!validPlanDates.has(row.date)) {
          db.prepare('DELETE FROM daily_plans WHERE date = ?').run(row.date);
        }
      }
      for (const row of db.prepare('SELECT id FROM daily_extra_tasks').all()) {
        if (!validExtraIds.has(row.id)) {
          db.prepare('DELETE FROM daily_extra_tasks WHERE id = ?').run(row.id);
        }
      }

      const upsertPlan = db.prepare(`
        INSERT INTO daily_plans
          (date, day_label, phase, total_hours, milestone, summary_note, unit_ids_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
          day_label = excluded.day_label,
          phase = excluded.phase,
          total_hours = excluded.total_hours,
          milestone = excluded.milestone,
          summary_note = excluded.summary_note,
          unit_ids_json = excluded.unit_ids_json,
          updated_at = excluded.updated_at
      `);
      const upsertExtra = db.prepare(`
        INSERT INTO daily_extra_tasks
          (id, plan_date, type, title, duration_minutes, sort_order, completed, completed_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?)
        ON CONFLICT(id) DO UPDATE SET
          plan_date = excluded.plan_date,
          type = excluded.type,
          title = excluded.title,
          duration_minutes = excluded.duration_minutes,
          sort_order = excluded.sort_order,
          updated_at = excluded.updated_at
      `);
      for (const [dateKey, p] of Object.entries(DAILY_PLANS)) {
        upsertPlan.run(
          dateKey,
          p.dayLabel,
          p.phase,
          p.totalHours,
          p.milestone,
          p.summaryNote,
          JSON.stringify(p.unitIds),
          now,
          now
        );
        p.extraTasks.forEach((t, idx) => {
          upsertExtra.run(t.id, dateKey, t.type, t.title, t.durationMinutes, idx, now);
        });
      }

      // Seed initial habits ONLY if habits table is currently empty
      const habitCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM self_care_habits').get();
      if (habitCountRow.cnt === 0) {
        const insHabit = db.prepare(`
          INSERT INTO self_care_habits (id, name, active, sort_order, created_at, updated_at)
          VALUES (?, ?, 1, ?, ?, ?)
        `);
        INITIAL_HABITS.forEach((h, idx) => {
          insHabit.run(h.id, h.name, idx, now, now);
        });
      }

      db.prepare('INSERT OR IGNORE INTO preferences (key, value, updated_at) VALUES (?, ?, ?)').run(
        'soundEnabled',
        'true',
        now
      );
    });
  }

  initSchemaAndSeed();

  function getSnapshot() {
    const unitRows = db
      .prepare('SELECT id, title, topics, default_title, default_topics, completed FROM units ORDER BY subject_id, unit_number')
      .all();

    const completedUnitIds = [];
    const customUnitMeta = {};
    for (const r of unitRows) {
      if (r.completed === 1) completedUnitIds.push(r.id);
      if (r.title !== r.default_title || r.topics !== r.default_topics) {
        customUnitMeta[r.id] = { title: r.title, topics: r.topics };
      }
    }

    const extraRows = db.prepare('SELECT id, completed FROM daily_extra_tasks').all();
    const extraTaskCompletions = {};
    for (const r of extraRows) {
      if (r.completed === 1) extraTaskCompletions[r.id] = true;
    }

    const customTaskRows = db
      .prepare('SELECT id, plan_date, title, duration_minutes, completed FROM custom_date_tasks ORDER BY created_at, rowid')
      .all();
    const customScheduleTasks = {};
    for (const r of customTaskRows) {
      if (!customScheduleTasks[r.plan_date]) customScheduleTasks[r.plan_date] = [];
      customScheduleTasks[r.plan_date].push({
        id: r.id,
        title: r.title,
        durationMinutes: r.duration_minutes,
        completed: r.completed === 1,
      });
    }

    const habitRows = db
      .prepare('SELECT id, name FROM self_care_habits WHERE active = 1 ORDER BY sort_order, rowid')
      .all();
    const habits = habitRows.map((r) => ({ id: r.id, name: r.name }));

    const habitEntryRows = db
      .prepare('SELECT habit_id, entry_date, completed FROM self_care_entries WHERE completed = 1')
      .all();
    const habitLog = {};
    for (const r of habitEntryRows) {
      if (!habitLog[r.entry_date]) habitLog[r.entry_date] = {};
      habitLog[r.entry_date][r.habit_id] = true;
    }

    const eventRows = db
      .prepare('SELECT id, event_date, title, note FROM calendar_events ORDER BY event_date, created_at, rowid')
      .all();
    const calendarEvents = {};
    for (const r of eventRows) {
      if (!calendarEvents[r.event_date]) calendarEvents[r.event_date] = [];
      calendarEvents[r.event_date].push({
        id: r.id,
        title: r.title,
        note: r.note,
      });
    }

    const soundPref = db.prepare("SELECT value FROM preferences WHERE key = 'soundEnabled'").get();
    const soundEnabled = soundPref ? soundPref.value !== 'false' : true;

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

  function setUnitCompletion(unitId, completed) {
    assertValidId(unitId, 'unitId');
    assertValidBoolean(completed, 'completed');
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE units SET completed = ?, completed_at = ?, updated_at = ? WHERE id = ?')
      .run(completed ? 1 : 0, completed ? now : null, now, unitId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Unit not found: ${unitId}`, { status: 404 });
    }
    return { id: unitId, completed };
  }

  function updateUnitMeta(unitId, title, topics) {
    assertValidId(unitId, 'unitId');
    const existing = db.prepare('SELECT id, title, topics FROM units WHERE id = ?').get(unitId);
    if (!existing) {
      throw new AppError(ErrorCategory.VALIDATION, `Unit not found: ${unitId}`, { status: 404 });
    }
    const cleanTitle = sanitizeString(title ?? existing.title, {
      fieldName: 'title',
      minLength: 1,
      maxLength: 240,
      required: true,
    });
    const cleanTopics = sanitizeString(topics ?? existing.topics, {
      fieldName: 'topics',
      minLength: 0,
      maxLength: 1000,
      required: false,
    });
    const now = new Date().toISOString();
    db.prepare('UPDATE units SET title = ?, topics = ?, is_placeholder = 0, updated_at = ? WHERE id = ?').run(
      cleanTitle,
      cleanTopics,
      now,
      unitId
    );
    return { id: unitId, title: cleanTitle, topics: cleanTopics };
  }

  function setExtraTaskCompletion(taskId, completed) {
    assertValidId(taskId, 'taskId');
    assertValidBoolean(completed, 'completed');
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE daily_extra_tasks SET completed = ?, completed_at = ?, updated_at = ? WHERE id = ?')
      .run(completed ? 1 : 0, completed ? now : null, now, taskId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Task not found: ${taskId}`, { status: 404 });
    }
    return { id: taskId, completed };
  }

  function addCustomTask(payload) {
    const clean = validateCustomTaskPayload(payload);
    const id = clean.id || createStableId('custom');
    const now = new Date().toISOString();
    // Idempotent insert: if same ID retried, return stored record
    db.prepare(`
      INSERT OR IGNORE INTO custom_date_tasks
        (id, plan_date, title, duration_minutes, completed, completed_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, 0, NULL, ?, ?)
    `).run(id, clean.date, clean.title, clean.durationMinutes, now, now);

    const row = db
      .prepare('SELECT id, plan_date, title, duration_minutes, completed FROM custom_date_tasks WHERE id = ?')
      .get(id);
    return {
      id: row.id,
      date: row.plan_date,
      title: row.title,
      durationMinutes: row.duration_minutes,
      completed: row.completed === 1,
    };
  }

  function setCustomTaskCompletion(taskId, completed) {
    assertValidId(taskId, 'taskId');
    assertValidBoolean(completed, 'completed');
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE custom_date_tasks SET completed = ?, completed_at = ?, updated_at = ? WHERE id = ?')
      .run(completed ? 1 : 0, completed ? now : null, now, taskId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Custom task not found: ${taskId}`, { status: 404 });
    }
    return { id: taskId, completed };
  }

  function deleteCustomTask(taskId) {
    assertValidId(taskId, 'taskId');
    db.prepare('DELETE FROM custom_date_tasks WHERE id = ?').run(taskId);
    return { id: taskId, deleted: true };
  }

  function addCalendarEvent(payload) {
    const clean = validateEventPayload(payload);
    const id = clean.id || createStableId('ev');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT OR IGNORE INTO calendar_events (id, event_date, title, note, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, clean.date, clean.title, clean.note, now, now);
    const row = db
      .prepare('SELECT id, event_date, title, note FROM calendar_events WHERE id = ?')
      .get(id);
    return { id: row.id, date: row.event_date, title: row.title, note: row.note };
  }

  function updateCalendarEvent(eventId, payload) {
    assertValidId(eventId, 'eventId');
    const title = sanitizeString(payload?.title, {
      fieldName: 'title',
      minLength: 1,
      maxLength: 180,
      required: true,
    });
    const note = sanitizeString(payload?.note ?? '', {
      fieldName: 'note',
      minLength: 0,
      maxLength: 500,
      required: false,
    });
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE calendar_events SET title = ?, note = ?, updated_at = ? WHERE id = ?')
      .run(title, note, now, eventId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Event not found: ${eventId}`, { status: 404 });
    }
    const row = db
      .prepare('SELECT id, event_date, title, note FROM calendar_events WHERE id = ?')
      .get(eventId);
    return { id: row.id, date: row.event_date, title: row.title, note: row.note };
  }

  function deleteCalendarEvent(eventId) {
    assertValidId(eventId, 'eventId');
    db.prepare('DELETE FROM calendar_events WHERE id = ?').run(eventId);
    return { id: eventId, deleted: true };
  }

  function setHabitCompletion(dateISO, habitId, completed) {
    assertValidDate(dateISO, 'date');
    assertValidId(habitId, 'habitId');
    assertValidBoolean(completed, 'completed');
    const habit = db.prepare('SELECT id FROM self_care_habits WHERE id = ?').get(habitId);
    if (!habit) {
      throw new AppError(ErrorCategory.VALIDATION, `Habit not found: ${habitId}`, { status: 404 });
    }
    const now = new Date().toISOString();
    const entryId = `${habitId}__${dateISO}`;
    db.prepare(`
      INSERT INTO self_care_entries (id, habit_id, entry_date, completed, completed_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(habit_id, entry_date) DO UPDATE SET
        completed = excluded.completed,
        completed_at = excluded.completed_at,
        updated_at = excluded.updated_at
    `).run(entryId, habitId, dateISO, completed ? 1 : 0, completed ? now : null, now);
    return { date: dateISO, habitId, completed };
  }

  function addHabit(payload) {
    const clean = validateHabitPayload(payload);
    const id = clean.id || createStableId('habit');
    const now = new Date().toISOString();
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM self_care_habits').get().m;
    db.prepare(`
      INSERT OR IGNORE INTO self_care_habits (id, name, active, sort_order, created_at, updated_at)
      VALUES (?, ?, 1, ?, ?, ?)
    `).run(id, clean.name, maxOrder + 1, now, now);
    const row = db.prepare('SELECT id, name FROM self_care_habits WHERE id = ?').get(id);
    return { id: row.id, name: row.name };
  }

  function renameHabit(habitId, name) {
    assertValidId(habitId, 'habitId');
    const cleanName = sanitizeString(name, {
      fieldName: 'name',
      minLength: 1,
      maxLength: 160,
      required: true,
    });
    const now = new Date().toISOString();
    const info = db
      .prepare('UPDATE self_care_habits SET name = ?, updated_at = ? WHERE id = ?')
      .run(cleanName, now, habitId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Habit not found: ${habitId}`, { status: 404 });
    }
    return { id: habitId, name: cleanName };
  }

  function deleteHabit(habitId) {
    assertValidId(habitId, 'habitId');
    db.prepare('DELETE FROM self_care_habits WHERE id = ?').run(habitId);
    return { id: habitId, deleted: true };
  }

  function setPreference(key, value) {
    const cleanKey = sanitizeString(key, { fieldName: 'key', minLength: 1, maxLength: 64 });
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO preferences (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(cleanKey, String(value), now);
    return { key: cleanKey, value: String(value) };
  }

  function migrateLegacyPayload(migrationKey, rawPayload) {
    assertValidId(migrationKey, 'migrationKey');
    const existingMig = db
      .prepare('SELECT migration_key, applied_at FROM migrations_log WHERE migration_key = ?')
      .get(migrationKey);
    if (existingMig) {
      return { alreadyMigrated: true, snapshot: getSnapshot() };
    }

    const knownUnits = new Set(INITIAL_UNITS.map((u) => u.id));
    const knownExtra = new Set(
      Object.values(DAILY_PLANS).flatMap((p) => p.extraTasks.map((t) => t.id))
    );
    const clean = sanitizeLegacyState(rawPayload, knownUnits, knownExtra);
    if (!clean) {
      throw new AppError(ErrorCategory.MIGRATION, 'Invalid legacy migration payload', { status: 400 });
    }

    const now = new Date().toISOString();
    withTransaction(() => {
      // Double-check inside transaction
      const recheck = db
        .prepare('SELECT migration_key FROM migrations_log WHERE migration_key = ?')
        .get(migrationKey);
      if (recheck) return;

      for (const uid of clean.completedUnitIds) {
        db.prepare('UPDATE units SET completed = 1, completed_at = COALESCE(completed_at, ?), updated_at = ? WHERE id = ?').run(
          now,
          now,
          uid
        );
      }

      for (const [uid, meta] of Object.entries(clean.customUnitMeta)) {
        const current = db.prepare('SELECT title, topics FROM units WHERE id = ?').get(uid);
        if (current) {
          db.prepare('UPDATE units SET title = ?, topics = ?, is_placeholder = 0, updated_at = ? WHERE id = ?').run(
            meta.title || current.title,
            meta.topics || current.topics,
            now,
            uid
          );
        }
      }

      for (const [tid, done] of Object.entries(clean.extraTaskCompletions)) {
        if (done) {
          db.prepare('UPDATE daily_extra_tasks SET completed = 1, completed_at = COALESCE(completed_at, ?), updated_at = ? WHERE id = ?').run(
            now,
            now,
            tid
          );
        }
      }

      for (const [dateISO, list] of Object.entries(clean.customScheduleTasks)) {
        for (const t of list) {
          db.prepare(`
            INSERT OR IGNORE INTO custom_date_tasks
              (id, plan_date, title, duration_minutes, completed, completed_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            t.id,
            dateISO,
            t.title,
            t.durationMinutes,
            t.completed ? 1 : 0,
            t.completed ? now : null,
            now,
            now
          );
        }
      }

      if (Array.isArray(clean.habits)) {
        // Sync habit list safely while keeping existing rows
        const existingHabitIds = new Set(
          db.prepare('SELECT id FROM self_care_habits').all().map((r) => r.id)
        );
        const targetIds = new Set(clean.habits.map((h) => h.id));
        clean.habits.forEach((h, idx) => {
          if (existingHabitIds.has(h.id)) {
            db.prepare('UPDATE self_care_habits SET name = ?, sort_order = ?, active = 1, updated_at = ? WHERE id = ?').run(
              h.name,
              idx,
              now,
              h.id
            );
          } else {
            db.prepare(`
              INSERT INTO self_care_habits (id, name, active, sort_order, created_at, updated_at)
              VALUES (?, ?, 1, ?, ?, ?)
            `).run(h.id, h.name, idx, now, now);
          }
        });
        for (const eid of existingHabitIds) {
          if (!targetIds.has(eid)) {
            db.prepare('DELETE FROM self_care_habits WHERE id = ?').run(eid);
          }
        }
      }

      const validHabitIds = new Set(
        db.prepare('SELECT id FROM self_care_habits').all().map((r) => r.id)
      );
      for (const [dateISO, rec] of Object.entries(clean.habitLog)) {
        for (const [hid, done] of Object.entries(rec)) {
          if (done && validHabitIds.has(hid)) {
            db.prepare(`
              INSERT OR IGNORE INTO self_care_entries (id, habit_id, entry_date, completed, completed_at, updated_at)
              VALUES (?, ?, ?, 1, ?, ?)
            `).run(`${hid}__${dateISO}`, hid, dateISO, now, now);
          }
        }
      }

      for (const [dateISO, events] of Object.entries(clean.calendarEvents)) {
        for (const ev of events) {
          db.prepare(`
            INSERT OR IGNORE INTO calendar_events (id, event_date, title, note, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(ev.id, dateISO, ev.title, ev.note || '', now, now);
        }
      }

      db.prepare(`
        INSERT INTO preferences (key, value, updated_at)
        VALUES ('soundEnabled', ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
      `).run(String(clean.soundEnabled), now);

      db.prepare('INSERT INTO migrations_log (migration_key, applied_at, details) VALUES (?, ?, ?)').run(
        migrationKey,
        now,
        JSON.stringify({
          completedUnits: clean.completedUnitIds.length,
          events: Object.values(clean.calendarEvents).reduce((n, l) => n + l.length, 0),
        })
      );
    });

    return { alreadyMigrated: false, snapshot: getSnapshot() };
  }

  function backupTo(destPath) {
    if (typeof destPath !== 'string' || !destPath.trim()) {
      throw new AppError(ErrorCategory.VALIDATION, 'Invalid backup destination path', { status: 400 });
    }
    const resolved = path.resolve(destPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    if (fs.existsSync(resolved)) {
      fs.rmSync(resolved, { force: true });
    }
    db.prepare('VACUUM INTO ?').run(resolved);
    return resolved;
  }

  function checkHealth() {
    const ping = db.prepare('SELECT 1 AS ok').get();
    const unitCount = db.prepare('SELECT COUNT(*) AS cnt FROM units').get().cnt;
    const schemaRow = db.prepare("SELECT value FROM schema_meta WHERE key = 'schema_version'").get();
    return {
      status: ping?.ok === 1 ? 'ok' : 'degraded',
      schemaVersion: Number(schemaRow?.value || CURRENT_SCHEMA_VERSION),
      unitsCount: unitCount,
    };
  }

  return {
    db,
    dbPath,
    withTransaction,
    getSnapshot,
    setUnitCompletion,
    updateUnitMeta,
    setExtraTaskCompletion,
    addCustomTask,
    setCustomTaskCompletion,
    deleteCustomTask,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    setHabitCompletion,
    addHabit,
    renameHabit,
    deleteHabit,
    setPreference,
    migrateLegacyPayload,
    backupTo,
    checkHealth,
    close() {
      db.close();
    },
  };
}
