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
  validateCycleDailyPayload,
  validateCycleSettingsPayload,
  validateEventPayload,
  validateFocusActiveRunPayload,
  validateFocusSessionPayload,
  validateFocusSettingsPayload,
  validateGardenUpdatePayload,
  validateHabitPayload,
  validatePeriodPayload,
} from '../../shared/validation.js';
import { DEFAULT_CYCLE_SETTINGS } from '../../shared/cycleTracker.js';
import {
  DEFAULT_ACTIVE_RUN,
  DEFAULT_FOCUS_SETTINGS,
  selectGardenPlant,
} from '../../shared/focusTimer.js';
import { buildFocusReport } from '../../shared/focusAnalytics.js';
import { getLocalTodayISO } from '../../shared/dateUtils.js';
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

      CREATE TABLE IF NOT EXISTS cycle_periods (
        id TEXT PRIMARY KEY,
        start_date TEXT NOT NULL UNIQUE,
        end_date TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cycle_daily_logs (
        entry_date TEXT PRIMARY KEY,
        flow TEXT NOT NULL DEFAULT '',
        symptoms_json TEXT NOT NULL DEFAULT '[]',
        note TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cycle_settings (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        cycle_length_days INTEGER NOT NULL,
        period_length_days INTEGER NOT NULL,
        luteal_length_days INTEGER NOT NULL,
        auto_calculate INTEGER NOT NULL DEFAULT 1 CHECK(auto_calculate IN (0, 1)),
        show_on_calendar INTEGER NOT NULL DEFAULT 1 CHECK(show_on_calendar IN (0, 1)),
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_units_subject ON units(subject_id);
      CREATE INDEX IF NOT EXISTS idx_extra_tasks_date ON daily_extra_tasks(plan_date);
      CREATE INDEX IF NOT EXISTS idx_custom_tasks_date ON custom_date_tasks(plan_date);
      CREATE INDEX IF NOT EXISTS idx_calendar_events_date ON calendar_events(event_date);
      CREATE INDEX IF NOT EXISTS idx_self_care_date ON self_care_entries(entry_date);
      CREATE INDEX IF NOT EXISTS idx_cycle_periods_start ON cycle_periods(start_date);

      CREATE TABLE IF NOT EXISTS focus_sessions (
        id TEXT PRIMARY KEY,
        session_date TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT NOT NULL,
        planned_minutes INTEGER NOT NULL CHECK(planned_minutes > 0),
        actual_minutes REAL NOT NULL CHECK(actual_minutes >= 0),
        break_minutes REAL NOT NULL DEFAULT 0 CHECK(break_minutes >= 0),
        cycles_planned INTEGER NOT NULL DEFAULT 1 CHECK(cycles_planned BETWEEN 1 AND 8),
        cycles_completed INTEGER NOT NULL DEFAULT 1 CHECK(cycles_completed BETWEEN 0 AND 8),
        task_title TEXT NOT NULL,
        category TEXT NOT NULL CHECK(category IN ('Study', 'Work', 'Revision', 'Practice', 'Project', 'Reading')),
        subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
        unit_id TEXT REFERENCES units(id) ON DELETE SET NULL,
        mood TEXT NOT NULL DEFAULT 'elle',
        status TEXT NOT NULL CHECK(status IN ('completed', 'partial', 'abandoned')),
        exit_reason TEXT NOT NULL DEFAULT '',
        distraction_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS focus_settings (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        daily_goal_hours REAL NOT NULL DEFAULT 6.0,
        default_focus_min INTEGER NOT NULL DEFAULT 50,
        default_break_min INTEGER NOT NULL DEFAULT 10,
        default_long_break_min INTEGER NOT NULL DEFAULT 20,
        default_cycles INTEGER NOT NULL DEFAULT 4,
        active_mood TEXT NOT NULL DEFAULT 'elle',
        strict_mode_default INTEGER NOT NULL DEFAULT 0 CHECK(strict_mode_default IN (0, 1)),
        ambient_mix_json TEXT NOT NULL DEFAULT '{}',
        youtube_url TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS focus_active_run (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        run_id TEXT NOT NULL DEFAULT '',
        phase TEXT NOT NULL DEFAULT 'idle' CHECK(phase IN ('idle', 'focus', 'short_break', 'long_break', 'paused')),
        task_title TEXT NOT NULL DEFAULT 'Focused Study Block',
        category TEXT NOT NULL DEFAULT 'Study',
        subject_id TEXT,
        unit_id TEXT,
        mood TEXT NOT NULL DEFAULT 'elle',
        started_at TEXT,
        phase_started_at TEXT,
        phase_ends_at TEXT,
        paused_remaining_sec INTEGER,
        planned_focus_min INTEGER NOT NULL DEFAULT 50,
        planned_break_min INTEGER NOT NULL DEFAULT 10,
        planned_long_break_min INTEGER NOT NULL DEFAULT 20,
        cycles_planned INTEGER NOT NULL DEFAULT 4,
        current_cycle INTEGER NOT NULL DEFAULT 1,
        distraction_count INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS focus_garden_items (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL REFERENCES focus_sessions(id) ON DELETE CASCADE,
        planted_date TEXT NOT NULL,
        plant_key TEXT NOT NULL,
        growth_stage TEXT NOT NULL CHECK(growth_stage IN ('bud', 'bloom', 'pressed')),
        mood TEXT NOT NULL DEFAULT 'elle',
        label TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        watered_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_focus_sessions_date ON focus_sessions(session_date);
      CREATE INDEX IF NOT EXISTS idx_focus_garden_date ON focus_garden_items(planted_date);
    `);

    // Safe additive column migration for existing SQLite files
    const gardenCols = new Set(db.prepare('PRAGMA table_info(focus_garden_items)').all().map((c) => c.name));
    if (!gardenCols.has('note')) {
      db.exec("ALTER TABLE focus_garden_items ADD COLUMN note TEXT NOT NULL DEFAULT '';");
    }
    if (!gardenCols.has('watered_count')) {
      db.exec('ALTER TABLE focus_garden_items ADD COLUMN watered_count INTEGER NOT NULL DEFAULT 0;');
    }
    const settingsCols = new Set(db.prepare('PRAGMA table_info(focus_settings)').all().map((c) => c.name));
    if (!settingsCols.has('environment_mode')) {
      db.exec("ALTER TABLE focus_settings ADD COLUMN environment_mode TEXT NOT NULL DEFAULT 'default';");
    }
    if (!settingsCols.has('studio_v2_json')) {
      db.exec("ALTER TABLE focus_settings ADD COLUMN studio_v2_json TEXT NOT NULL DEFAULT '{}';");
    }
    const runCols = new Set(db.prepare('PRAGMA table_info(focus_active_run)').all().map((c) => c.name));
    if (!runCols.has('dial_image_id')) {
      db.exec("ALTER TABLE focus_active_run ADD COLUMN dial_image_id TEXT NOT NULL DEFAULT '';");
    }
    if (!runCols.has('session_intention')) {
      db.exec("ALTER TABLE focus_active_run ADD COLUMN session_intention TEXT NOT NULL DEFAULT '';");
    }
    if (!runCols.has('mode_meta_json')) {
      db.exec("ALTER TABLE focus_active_run ADD COLUMN mode_meta_json TEXT NOT NULL DEFAULT '{}';");
    }
    const sessCols = new Set(db.prepare('PRAGMA table_info(focus_sessions)').all().map((c) => c.name));
    if (!sessCols.has('mode_meta_json')) {
      db.exec("ALTER TABLE focus_sessions ADD COLUMN mode_meta_json TEXT NOT NULL DEFAULT '{}';");
    }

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

      db.prepare(`
        INSERT OR IGNORE INTO cycle_settings
          (id, cycle_length_days, period_length_days, luteal_length_days, auto_calculate, show_on_calendar, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?)
      `).run(
        DEFAULT_CYCLE_SETTINGS.cycleLengthDays,
        DEFAULT_CYCLE_SETTINGS.periodLengthDays,
        DEFAULT_CYCLE_SETTINGS.lutealLengthDays,
        DEFAULT_CYCLE_SETTINGS.autoCalculateCycleLength ? 1 : 0,
        DEFAULT_CYCLE_SETTINGS.showOnCalendar ? 1 : 0,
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

    const periodRows = db
      .prepare('SELECT id, start_date, end_date FROM cycle_periods ORDER BY start_date ASC')
      .all();
    const cyclePeriods = periodRows.map((r) => ({
      id: r.id,
      startDate: r.start_date,
      endDate: r.end_date || null,
    }));

    const cycleDailyRows = db
      .prepare('SELECT entry_date, flow, symptoms_json, note FROM cycle_daily_logs ORDER BY entry_date ASC')
      .all();
    const cycleDailyLogs = {};
    for (const r of cycleDailyRows) {
      let parsedSymptoms = [];
      try {
        parsedSymptoms = JSON.parse(r.symptoms_json || '[]');
      } catch {
        parsedSymptoms = [];
      }
      cycleDailyLogs[r.entry_date] = {
        flow: r.flow || '',
        symptoms: Array.isArray(parsedSymptoms) ? parsedSymptoms : [],
        note: r.note || '',
      };
    }

    const csRow = db.prepare('SELECT * FROM cycle_settings WHERE id = 1').get();
    const cycleSettings = csRow
      ? {
          cycleLengthDays: csRow.cycle_length_days,
          periodLengthDays: csRow.period_length_days,
          lutealLengthDays: csRow.luteal_length_days,
          autoCalculateCycleLength: csRow.auto_calculate === 1,
          showOnCalendar: csRow.show_on_calendar === 1,
        }
      : { ...DEFAULT_CYCLE_SETTINGS };

    const fsRow = db.prepare('SELECT * FROM focus_settings WHERE id = 1').get();
    let parsedAmbient = { ...DEFAULT_FOCUS_SETTINGS.ambientMix };
    if (fsRow?.ambient_mix_json) {
      try {
        parsedAmbient = { ...parsedAmbient, ...JSON.parse(fsRow.ambient_mix_json) };
      } catch {
        // ignore invalid json gracefully
      }
    }
    let parsedStudioV2 = { ...DEFAULT_FOCUS_SETTINGS.studioV2 };
    if (fsRow?.studio_v2_json) {
      try {
        parsedStudioV2 = { ...parsedStudioV2, ...JSON.parse(fsRow.studio_v2_json) };
      } catch {
        // ignore invalid json gracefully
      }
    }
    const focusSettings = fsRow
      ? {
          dailyGoalHours: fsRow.daily_goal_hours,
          defaultFocusMin: fsRow.default_focus_min,
          defaultBreakMin: fsRow.default_break_min,
          defaultLongBreakMin: fsRow.default_long_break_min,
          defaultCycles: fsRow.default_cycles,
          activeMood: fsRow.active_mood,
          environmentMode: fsRow.environment_mode || 'default',
          strictModeDefault: fsRow.strict_mode_default === 1,
          ambientMix: parsedAmbient,
          youtubeUrl: fsRow.youtube_url || '',
          studioV2: parsedStudioV2,
        }
      : {
          ...DEFAULT_FOCUS_SETTINGS,
          ambientMix: { ...DEFAULT_FOCUS_SETTINGS.ambientMix },
          studioV2: { ...DEFAULT_FOCUS_SETTINGS.studioV2 },
        };

    const activeRow = db.prepare('SELECT * FROM focus_active_run WHERE id = 1').get();
    let activeModeMeta = {};
    if (activeRow?.mode_meta_json) {
      try {
        activeModeMeta = JSON.parse(activeRow.mode_meta_json) || {};
      } catch {
        activeModeMeta = {};
      }
    }
    const focusActiveRun = activeRow
      ? {
          runId: activeRow.run_id || '',
          phase: activeRow.phase || 'idle',
          taskTitle: activeRow.task_title || DEFAULT_ACTIVE_RUN.taskTitle,
          category: activeRow.category || 'Study',
          subjectId: activeRow.subject_id || null,
          unitId: activeRow.unit_id || null,
          mood: activeRow.mood || focusSettings.activeMood,
          startedAt: activeRow.started_at || null,
          phaseStartedAt: activeRow.phase_started_at || null,
          phaseEndsAt: activeRow.phase_ends_at || null,
          pausedRemainingSec: activeRow.paused_remaining_sec ?? null,
          plannedFocusMin: activeRow.planned_focus_min,
          plannedBreakMin: activeRow.planned_break_min,
          plannedLongBreakMin: activeRow.planned_long_break_min,
          cyclesPlanned: activeRow.cycles_planned,
          currentCycle: activeRow.current_cycle,
          distractionCount: activeRow.distraction_count ?? 0,
          dialImageId: activeRow.dial_image_id || '',
          sessionIntention: activeRow.session_intention || '',
          modeMeta: activeModeMeta,
        }
      : { ...DEFAULT_ACTIVE_RUN };

    const focusSessionRows = db
      .prepare('SELECT * FROM focus_sessions ORDER BY started_at DESC, created_at DESC LIMIT 500')
      .all();
    const focusSessions = focusSessionRows.map((r) => {
      let modeMeta = {};
      if (r.mode_meta_json) {
        try {
          modeMeta = JSON.parse(r.mode_meta_json) || {};
        } catch {
          modeMeta = {};
        }
      }
      return {
        id: r.id,
        sessionDate: r.session_date,
        startedAt: r.started_at,
        endedAt: r.ended_at,
        plannedMinutes: r.planned_minutes,
        actualMinutes: r.actual_minutes,
        breakMinutes: r.break_minutes,
        cyclesPlanned: r.cycles_planned,
        cyclesCompleted: r.cycles_completed,
        taskTitle: r.task_title,
        category: r.category,
        subjectId: r.subject_id || null,
        unitId: r.unit_id || null,
        mood: r.mood,
        status: r.status,
        exitReason: r.exit_reason || '',
        distractionCount: r.distraction_count ?? 0,
        modeMeta,
      };
    });

    const gardenRows = db
      .prepare('SELECT * FROM focus_garden_items ORDER BY created_at DESC LIMIT 200')
      .all();
    const focusGarden = gardenRows.map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      plantedDate: r.planted_date,
      plantKey: r.plant_key,
      growthStage: r.growth_stage,
      mood: r.mood,
      label: r.label,
      note: r.note || '',
      wateredCount: r.watered_count ?? 0,
      createdAt: r.created_at,
    }));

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
      focusSettings,
      focusActiveRun,
      focusSessions,
      focusGarden,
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

  function upsertPeriodLog(payload) {
    const clean = validatePeriodPayload(payload);
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO cycle_periods (id, start_date, end_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(start_date) DO UPDATE SET
        end_date = excluded.end_date,
        updated_at = excluded.updated_at
    `).run(clean.id, clean.startDate, clean.endDate, now, now);
    const row = db
      .prepare('SELECT id, start_date, end_date FROM cycle_periods WHERE start_date = ?')
      .get(clean.startDate);
    return { id: row.id, startDate: row.start_date, endDate: row.end_date || null };
  }

  function deletePeriodLog(startDate) {
    assertValidDate(startDate, 'startDate');
    db.prepare('DELETE FROM cycle_periods WHERE start_date = ?').run(startDate);
    return { startDate, deleted: true };
  }

  function setCycleDailyLog(payload) {
    const clean = validateCycleDailyPayload(payload);
    const now = new Date().toISOString();
    if (!clean.flow && clean.symptoms.length === 0 && !clean.note) {
      db.prepare('DELETE FROM cycle_daily_logs WHERE entry_date = ?').run(clean.date);
      return { date: clean.date, flow: '', symptoms: [], note: '' };
    }
    db.prepare(`
      INSERT INTO cycle_daily_logs (entry_date, flow, symptoms_json, note, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(entry_date) DO UPDATE SET
        flow = excluded.flow,
        symptoms_json = excluded.symptoms_json,
        note = excluded.note,
        updated_at = excluded.updated_at
    `).run(clean.date, clean.flow, JSON.stringify(clean.symptoms), clean.note, now);
    return clean;
  }

  function updateCycleSettings(payload) {
    const patch = validateCycleSettingsPayload(payload);
    const currentRow = db.prepare('SELECT * FROM cycle_settings WHERE id = 1').get();
    const merged = {
      cycleLengthDays: patch.cycleLengthDays ?? currentRow?.cycle_length_days ?? DEFAULT_CYCLE_SETTINGS.cycleLengthDays,
      periodLengthDays: patch.periodLengthDays ?? currentRow?.period_length_days ?? DEFAULT_CYCLE_SETTINGS.periodLengthDays,
      lutealLengthDays: patch.lutealLengthDays ?? currentRow?.luteal_length_days ?? DEFAULT_CYCLE_SETTINGS.lutealLengthDays,
      autoCalculateCycleLength:
        patch.autoCalculateCycleLength ??
        (currentRow ? currentRow.auto_calculate === 1 : DEFAULT_CYCLE_SETTINGS.autoCalculateCycleLength),
      showOnCalendar:
        patch.showOnCalendar ??
        (currentRow ? currentRow.show_on_calendar === 1 : DEFAULT_CYCLE_SETTINGS.showOnCalendar),
    };
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO cycle_settings
        (id, cycle_length_days, period_length_days, luteal_length_days, auto_calculate, show_on_calendar, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        cycle_length_days = excluded.cycle_length_days,
        period_length_days = excluded.period_length_days,
        luteal_length_days = excluded.luteal_length_days,
        auto_calculate = excluded.auto_calculate,
        show_on_calendar = excluded.show_on_calendar,
        updated_at = excluded.updated_at
    `).run(
      merged.cycleLengthDays,
      merged.periodLengthDays,
      merged.lutealLengthDays,
      merged.autoCalculateCycleLength ? 1 : 0,
      merged.showOnCalendar ? 1 : 0,
      now
    );
    return merged;
  }

  function updateFocusSettings(payload) {
    const patch = validateFocusSettingsPayload(payload);
    const currentRow = db.prepare('SELECT * FROM focus_settings WHERE id = 1').get();
    let currentMix = { ...DEFAULT_FOCUS_SETTINGS.ambientMix };
    if (currentRow?.ambient_mix_json) {
      try {
        currentMix = { ...currentMix, ...JSON.parse(currentRow.ambient_mix_json) };
      } catch {
        // ignore invalid JSON
      }
    }
    let currentStudioV2 = { ...DEFAULT_FOCUS_SETTINGS.studioV2 };
    if (currentRow?.studio_v2_json) {
      try {
        currentStudioV2 = { ...currentStudioV2, ...JSON.parse(currentRow.studio_v2_json) };
      } catch {
        // ignore invalid JSON
      }
    }
    const merged = {
      dailyGoalHours: patch.dailyGoalHours ?? currentRow?.daily_goal_hours ?? DEFAULT_FOCUS_SETTINGS.dailyGoalHours,
      defaultFocusMin: patch.defaultFocusMin ?? currentRow?.default_focus_min ?? DEFAULT_FOCUS_SETTINGS.defaultFocusMin,
      defaultBreakMin: patch.defaultBreakMin ?? currentRow?.default_break_min ?? DEFAULT_FOCUS_SETTINGS.defaultBreakMin,
      defaultLongBreakMin:
        patch.defaultLongBreakMin ?? currentRow?.default_long_break_min ?? DEFAULT_FOCUS_SETTINGS.defaultLongBreakMin,
      defaultCycles: patch.defaultCycles ?? currentRow?.default_cycles ?? DEFAULT_FOCUS_SETTINGS.defaultCycles,
      activeMood: patch.activeMood ?? currentRow?.active_mood ?? DEFAULT_FOCUS_SETTINGS.activeMood,
      environmentMode: patch.environmentMode ?? currentRow?.environment_mode ?? DEFAULT_FOCUS_SETTINGS.environmentMode,
      strictModeDefault:
        patch.strictModeDefault ??
        (currentRow ? currentRow.strict_mode_default === 1 : DEFAULT_FOCUS_SETTINGS.strictModeDefault),
      ambientMix: patch.ambientMix ? { ...currentMix, ...patch.ambientMix } : currentMix,
      youtubeUrl: patch.youtubeUrl !== undefined ? patch.youtubeUrl : currentRow?.youtube_url || '',
      studioV2: patch.studioV2 ? { ...currentStudioV2, ...patch.studioV2 } : currentStudioV2,
    };
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO focus_settings
        (id, daily_goal_hours, default_focus_min, default_break_min, default_long_break_min, default_cycles,
         active_mood, environment_mode, strict_mode_default, ambient_mix_json, youtube_url, studio_v2_json, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        daily_goal_hours = excluded.daily_goal_hours,
        default_focus_min = excluded.default_focus_min,
        default_break_min = excluded.default_break_min,
        default_long_break_min = excluded.default_long_break_min,
        default_cycles = excluded.default_cycles,
        active_mood = excluded.active_mood,
        environment_mode = excluded.environment_mode,
        strict_mode_default = excluded.strict_mode_default,
        ambient_mix_json = excluded.ambient_mix_json,
        youtube_url = excluded.youtube_url,
        studio_v2_json = excluded.studio_v2_json,
        updated_at = excluded.updated_at
    `).run(
      merged.dailyGoalHours,
      merged.defaultFocusMin,
      merged.defaultBreakMin,
      merged.defaultLongBreakMin,
      merged.defaultCycles,
      merged.activeMood,
      merged.environmentMode,
      merged.strictModeDefault ? 1 : 0,
      JSON.stringify(merged.ambientMix),
      merged.youtubeUrl,
      JSON.stringify(merged.studioV2),
      now
    );
    return merged;
  }

  function upsertFocusActiveRun(payload) {
    const clean = validateFocusActiveRunPayload(payload);
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO focus_active_run
        (id, run_id, phase, task_title, category, subject_id, unit_id, mood,
         started_at, phase_started_at, phase_ends_at, paused_remaining_sec,
         planned_focus_min, planned_break_min, planned_long_break_min,
         cycles_planned, current_cycle, distraction_count, dial_image_id, session_intention, mode_meta_json, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        run_id = excluded.run_id,
        phase = excluded.phase,
        task_title = excluded.task_title,
        category = excluded.category,
        subject_id = excluded.subject_id,
        unit_id = excluded.unit_id,
        mood = excluded.mood,
        started_at = excluded.started_at,
        phase_started_at = excluded.phase_started_at,
        phase_ends_at = excluded.phase_ends_at,
        paused_remaining_sec = excluded.paused_remaining_sec,
        planned_focus_min = excluded.planned_focus_min,
        planned_break_min = excluded.planned_break_min,
        planned_long_break_min = excluded.planned_long_break_min,
        cycles_planned = excluded.cycles_planned,
        current_cycle = excluded.current_cycle,
        distraction_count = excluded.distraction_count,
        dial_image_id = excluded.dial_image_id,
        session_intention = excluded.session_intention,
        mode_meta_json = excluded.mode_meta_json,
        updated_at = excluded.updated_at
    `).run(
      clean.runId,
      clean.phase,
      clean.taskTitle,
      clean.category,
      clean.subjectId,
      clean.unitId,
      clean.mood,
      clean.startedAt,
      clean.phaseStartedAt,
      clean.phaseEndsAt,
      clean.pausedRemainingSec,
      clean.plannedFocusMin,
      clean.plannedBreakMin,
      clean.plannedLongBreakMin,
      clean.cyclesPlanned,
      clean.currentCycle,
      clean.distractionCount,
      clean.dialImageId || '',
      clean.sessionIntention || '',
      JSON.stringify(clean.modeMeta || {}),
      now
    );
    return clean;
  }

  function clearFocusActiveRun() {
    const now = new Date().toISOString();
    db.prepare('DELETE FROM focus_active_run WHERE id = 1').run();
    return { ...DEFAULT_ACTIVE_RUN, updatedAt: now };
  }

  function recordFocusSession(payload) {
    const clean = validateFocusSessionPayload(payload);
    const id = clean.id || createStableId('focus');
    const now = new Date().toISOString();

    return withTransaction(() => {
      const existing = db.prepare('SELECT * FROM focus_sessions WHERE id = ?').get(id);
      if (existing) {
        const existingBloom = db.prepare('SELECT * FROM focus_garden_items WHERE session_id = ?').get(id);
        return {
          session: {
            id: existing.id,
            sessionDate: existing.session_date,
            startedAt: existing.started_at,
            endedAt: existing.ended_at,
            plannedMinutes: existing.planned_minutes,
            actualMinutes: existing.actual_minutes,
            breakMinutes: existing.break_minutes,
            cyclesPlanned: existing.cycles_planned,
            cyclesCompleted: existing.cycles_completed,
            taskTitle: existing.task_title,
            category: existing.category,
            subjectId: existing.subject_id || null,
            unitId: existing.unit_id || null,
            mood: existing.mood,
            status: existing.status,
            exitReason: existing.exit_reason || '',
            distractionCount: existing.distraction_count ?? 0,
          },
          gardenItem: existingBloom
            ? {
                id: existingBloom.id,
                sessionId: existingBloom.session_id,
                plantedDate: existingBloom.planted_date,
                plantKey: existingBloom.plant_key,
                growthStage: existingBloom.growth_stage,
                mood: existingBloom.mood,
                label: existingBloom.label,
                note: existingBloom.note || '',
                wateredCount: existingBloom.watered_count ?? 0,
                createdAt: existingBloom.created_at,
              }
            : null,
        };
      }

      const safeSubjectId =
        clean.subjectId && db.prepare('SELECT id FROM subjects WHERE id = ?').get(clean.subjectId)
          ? clean.subjectId
          : null;
      const safeUnitId =
        clean.unitId && db.prepare('SELECT id FROM units WHERE id = ?').get(clean.unitId)
          ? clean.unitId
          : null;

      db.prepare(`
        INSERT INTO focus_sessions
          (id, session_date, started_at, ended_at, planned_minutes, actual_minutes, break_minutes,
           cycles_planned, cycles_completed, task_title, category, subject_id, unit_id, mood,
           status, exit_reason, distraction_count, mode_meta_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        clean.sessionDate,
        clean.startedAt,
        clean.endedAt,
        clean.plannedMinutes,
        clean.actualMinutes,
        clean.breakMinutes,
        clean.cyclesPlanned,
        clean.cyclesCompleted,
        clean.taskTitle,
        clean.category,
        safeSubjectId,
        safeUnitId,
        clean.mood,
        clean.status,
        clean.exitReason,
        clean.distractionCount,
        JSON.stringify(clean.modeMeta || {}),
        now
      );

      const plant = selectGardenPlant({
        actualMinutes: clean.actualMinutes,
        status: clean.status,
        mood: clean.mood,
        preferredPlantKey: clean.preferredPlantKey,
      });
      const gardenId = createStableId('bloom');
      db.prepare(`
        INSERT INTO focus_garden_items
          (id, session_id, planted_date, plant_key, growth_stage, mood, label, note, watered_count, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, '', 0, ?)
      `).run(
        gardenId,
        id,
        clean.sessionDate,
        plant.plantKey,
        plant.growthStage,
        clean.mood,
        clean.taskTitle,
        now
      );

      if (payload?.clearActiveRun) {
        db.prepare('DELETE FROM focus_active_run WHERE id = 1').run();
      }

      const session = {
        ...clean,
        id,
        subjectId: safeSubjectId,
        unitId: safeUnitId,
      };
      const gardenItem = {
        id: gardenId,
        sessionId: id,
        plantedDate: clean.sessionDate,
        plantKey: plant.plantKey,
        growthStage: plant.growthStage,
        mood: clean.mood,
        label: clean.taskTitle,
        note: '',
        wateredCount: 0,
        createdAt: now,
      };
      return { session, gardenItem };
    });
  }

  function deleteFocusSession(sessionId) {
    assertValidId(sessionId, 'sessionId');
    const info = db.prepare('DELETE FROM focus_sessions WHERE id = ?').run(sessionId);
    if (info.changes === 0) {
      throw new AppError(ErrorCategory.VALIDATION, `Focus session not found: ${sessionId}`, { status: 404 });
    }
    return { id: sessionId, deleted: true };
  }

  function updateFocusGardenItem(gardenId, payload) {
    assertValidId(gardenId, 'gardenId');
    const patch = validateGardenUpdatePayload(payload);
    const row = db.prepare('SELECT * FROM focus_garden_items WHERE id = ?').get(gardenId);
    if (!row) {
      throw new AppError(ErrorCategory.VALIDATION, `Garden specimen not found: ${gardenId}`, { status: 404 });
    }
    const nextNote = patch.note !== undefined ? patch.note : row.note || '';
    const nextWatered = (row.watered_count ?? 0) + (patch.waterIncrement ? 1 : 0);
    db.prepare('UPDATE focus_garden_items SET note = ?, watered_count = ? WHERE id = ?').run(
      nextNote,
      nextWatered,
      gardenId
    );
    return {
      id: row.id,
      sessionId: row.session_id,
      plantedDate: row.planted_date,
      plantKey: row.plant_key,
      growthStage: row.growth_stage,
      mood: row.mood,
      label: row.label,
      note: nextNote,
      wateredCount: nextWatered,
      createdAt: row.created_at,
    };
  }

  function getFocusSummary({ range = 'weekly', date } = {}) {
    const cleanRange = range === 'daily' || range === 'monthly' || range === 'weekly' ? range : 'weekly';
    const targetDate = date ? assertValidDate(date, 'date') : getLocalTodayISO();
    const snap = getSnapshot();
    const subjectRows = db.prepare('SELECT id, name, short_name AS shortName FROM subjects').all();
    return buildFocusReport({
      range: cleanRange,
      dateISO: targetDate,
      sessions: snap.focusSessions,
      subjects: subjectRows,
      dailyGoalHours: snap.focusSettings.dailyGoalHours,
    });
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

      for (const p of clean.cyclePeriods || []) {
        db.prepare(`
          INSERT OR IGNORE INTO cycle_periods (id, start_date, end_date, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(p.id, p.startDate, p.endDate, now, now);
      }

      for (const [dateISO, rec] of Object.entries(clean.cycleDailyLogs || {})) {
        db.prepare(`
          INSERT OR IGNORE INTO cycle_daily_logs (entry_date, flow, symptoms_json, note, updated_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(dateISO, rec.flow || '', JSON.stringify(rec.symptoms || []), rec.note || '', now);
      }

      if (clean.cycleSettings) {
        const cs = { ...DEFAULT_CYCLE_SETTINGS, ...clean.cycleSettings };
        db.prepare(`
          INSERT INTO cycle_settings
            (id, cycle_length_days, period_length_days, luteal_length_days, auto_calculate, show_on_calendar, updated_at)
          VALUES (1, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            cycle_length_days = excluded.cycle_length_days,
            period_length_days = excluded.period_length_days,
            luteal_length_days = excluded.luteal_length_days,
            auto_calculate = excluded.auto_calculate,
            show_on_calendar = excluded.show_on_calendar,
            updated_at = excluded.updated_at
        `).run(
          cs.cycleLengthDays,
          cs.periodLengthDays,
          cs.lutealLengthDays,
          cs.autoCalculateCycleLength ? 1 : 0,
          cs.showOnCalendar ? 1 : 0,
          now
        );
      }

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
    upsertPeriodLog,
    deletePeriodLog,
    setCycleDailyLog,
    updateCycleSettings,
    updateFocusSettings,
    upsertFocusActiveRun,
    clearFocusActiveRun,
    recordFocusSession,
    deleteFocusSession,
    updateFocusGardenItem,
    getFocusSummary,
    migrateLegacyPayload,
    backupTo,
    checkHealth,
    close() {
      db.close();
    },
  };
}
