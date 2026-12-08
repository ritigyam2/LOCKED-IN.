import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createStudyDatabase } from '../src/db.js';
import { createApiServer } from '../src/server.js';

function cleanupDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  } catch {
    // Best-effort temp directory cleanup on Windows
  }
}

function makeTempDbPath(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locked-in-test-'));
  return { dir, dbPath: path.join(dir, `${name}.sqlite`) };
}

test('SQLite DB enforces relational constraints, persists across reopen, and migrates idempotently', () => {
  const { dir, dbPath } = makeTempDbPath('constraints');
  try {
    const store = createStudyDatabase(dbPath);
    const snap0 = store.getSnapshot();
    assert.equal(snap0.habits.length, 10);
    assert.equal(snap0.completedUnitIds.length, 0);

    // Foreign key / nonexistent unit protection
    assert.throws(() => store.setUnitCompletion('unknown-unit', true));
    assert.throws(() => store.setHabitCompletion('2026-12-03', 'unknown-habit', true));
    assert.throws(() => store.setHabitCompletion('2026-02-30', 'habit-run', true));

    // Idempotent unit completion + Analog-2 metadata edit + event CRUD
    store.setUnitCompletion('coa-u1', true);
    store.setUnitCompletion('coa-u1', true); // repeat is idempotent
    store.updateUnitMeta('analog2-u1', 'MOSFET Amplifiers', 'Small signal model');
    const ev = store.addCalendarEvent({
      id: 'ev-fixed-1',
      date: '2026-12-10',
      title: 'Lab Viva',
      note: 'Bring record',
    });
    store.addCalendarEvent({
      id: 'ev-fixed-1',
      date: '2026-12-10',
      title: 'Duplicate retry',
      note: '',
    }); // idempotent by ID

    store.setHabitCompletion('2026-12-03', 'habit-run', true);
    store.close();

    // Reopen fresh instance from disk & verify persistence
    const reopened = createStudyDatabase(dbPath);
    const snap1 = reopened.getSnapshot();
    assert.deepEqual(snap1.completedUnitIds, ['coa-u1']);
    assert.equal(snap1.customUnitMeta['analog2-u1'].title, 'MOSFET Amplifiers');
    assert.equal(snap1.calendarEvents['2026-12-10'].length, 1);
    assert.equal(snap1.calendarEvents['2026-12-10'][0].id, ev.id);
    assert.equal(snap1.habitLog['2026-12-03']['habit-run'], true);

    // Update & delete event
    reopened.updateCalendarEvent('ev-fixed-1', { title: 'OS Lab Viva', note: 'Updated' });
    assert.equal(reopened.getSnapshot().calendarEvents['2026-12-10'][0].title, 'OS Lab Viva');
    reopened.deleteCalendarEvent('ev-fixed-1');
    assert.equal(reopened.getSnapshot().calendarEvents['2026-12-10'], undefined);

    // Safe v1 -> v2 migration runs once and ignores duplicate runs
    const m1 = reopened.migrateLegacyPayload('mig_1', {
      completedUnitIds: ['daa-u1'],
      calendarEvents: {
        '2026-12-14': [{ id: 'ev-mig-1', title: 'DAA Quiz', note: '' }],
      },
      soundEnabled: false,
    });
    assert.equal(m1.alreadyMigrated, false);
    assert.ok(m1.snapshot.completedUnitIds.includes('daa-u1'));
    assert.equal(m1.snapshot.soundEnabled, false);

    const m2 = reopened.migrateLegacyPayload('mig_1', {
      completedUnitIds: ['daa-u2'],
    });
    assert.equal(m2.alreadyMigrated, true);
    assert.equal(m2.snapshot.completedUnitIds.includes('daa-u2'), false);
    reopened.close();
  } finally {
    cleanupDir(dir);
  }
});

test('SQLite backup and restore preserves full user state', () => {
  const { dir, dbPath } = makeTempDbPath('source');
  const backupPath = path.join(dir, 'snapshot.sqlite');
  let store = null;
  let bDb = null;
  let restored = null;
  try {
    store = createStudyDatabase(dbPath);
    store.setUnitCompletion('ml-u1', true);
    store.addCalendarEvent({ date: '2026-12-17', title: 'ML Submission', note: 'PDF' });
    store.backupTo(backupPath);

    // Mutate after backup
    store.setUnitCompletion('ml-u1', false);
    assert.deepEqual(store.getSnapshot().completedUnitIds, []);
    store.close();
    store = null;

    // Restore from backup into a verified fresh DB path
    const restoredPath = path.join(dir, 'restored.sqlite');
    bDb = new DatabaseSync(backupPath, { readOnly: true });
    const integrity = bDb.prepare('PRAGMA integrity_check').get();
    assert.equal(integrity.integrity_check, 'ok');
    bDb.prepare('VACUUM INTO ?').run(restoredPath);
    bDb.close();
    bDb = null;

    restored = createStudyDatabase(restoredPath);
    const snap = restored.getSnapshot();
    assert.deepEqual(snap.completedUnitIds, ['ml-u1']);
    assert.equal(snap.calendarEvents['2026-12-17'].length, 1);
    restored.close();
    restored = null;
  } finally {
    if (store) try { store.close(); } catch {}
    if (bDb) try { bDb.close(); } catch {}
    if (restored) try { restored.close(); } catch {}
    cleanupDir(dir);
  }
});

test('HTTP API enforces validation, health checks, and never leaks stack traces', async () => {
  const { dir, dbPath } = makeTempDbPath('api');
  const { server, store } = createApiServer({ dbPath });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;

  try {
    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.unitsCount, 41);

    // Unit completion round-trip
    const patchRes = await fetch(`${base}/units/coa-u2/completion`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(patchRes.status, 200);

    const stateRes = await fetch(`${base}/state`);
    const state = await stateRes.json();
    assert.ok(state.completedUnitIds.includes('coa-u2'));

    // Validation rejection + no stack trace leak
    const badRes = await fetch(`${base}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: '2026-02-30', title: '' }),
    });
    assert.equal(badRes.status, 400);
    const badJson = await badRes.json();
    assert.equal(badJson.error.category, 'VALIDATION_ERROR');
    assert.equal(badJson.stack, undefined);

    // Malformed JSON
    const malformed = await fetch(`${base}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(malformed.status, 400);

    // Nonexistent unit returns 404
    const missingUnit = await fetch(`${base}/units/does-not-exist/completion`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(missingUnit.status, 404);

    // Cycle period log + daily symptoms + settings round-trip
    const pRes = await fetch(`${base}/cycle/periods`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: '2026-12-03', endDate: '2026-12-07' }),
    });
    assert.equal(pRes.status, 201);

    const dRes = await fetch(`${base}/cycle/daily`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: '2026-12-03', flow: 'medium', symptoms: ['Cramps', 'Calm'], note: 'Hydrate warm' }),
    });
    assert.equal(dRes.status, 200);

    const sRes = await fetch(`${base}/cycle/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cycleLengthDays: 29, showOnCalendar: true }),
    });
    assert.equal(sRes.status, 200);

    const stateAfterCycle = await (await fetch(`${base}/state`)).json();
    assert.equal(stateAfterCycle.cyclePeriods.length, 1);
    assert.equal(stateAfterCycle.cyclePeriods[0].startDate, '2026-12-03');
    assert.equal(stateAfterCycle.cycleDailyLogs['2026-12-03'].flow, 'medium');
    assert.deepEqual(stateAfterCycle.cycleDailyLogs['2026-12-03'].symptoms, ['Cramps', 'Calm']);
    assert.equal(stateAfterCycle.cycleSettings.cycleLengthDays, 29);

    const badCycle = await fetch(`${base}/cycle/periods`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: '2026-12-10', endDate: '2026-12-05' }),
    });
    assert.equal(badCycle.status, 400);

    const delPeriod = await fetch(`${base}/cycle/periods/2026-12-03`, { method: 'DELETE' });
    assert.equal(delPeriod.status, 200);
    const stateAfterDel = await (await fetch(`${base}/state`)).json();
    assert.equal(stateAfterDel.cyclePeriods.length, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
    cleanupDir(dir);
  }
});

test('SQLite catalog sync removes obsolete schedule rows and updates metadata without losing user progress', () => {
  const { dir, dbPath } = makeTempDbPath('catalog-sync');
  try {
    const store1 = createStudyDatabase(dbPath);
    store1.setUnitCompletion('coa-u1', true);
    store1.updateUnitMeta('analog2-u1', 'MOSFET Small Signal', 'Custom topics');
    store1.setExtraTaskCompletion('2026-12-09-os-blitz', true);
    store1.addCustomTask({ date: '2026-12-04', title: 'Kept personal task', durationMinutes: 30 });

    // Inject stale Dec 4 plan & stale subject window to simulate old catalog state
    store1.db.prepare(
      `INSERT INTO daily_plans (date, day_label, phase, total_hours, milestone, summary_note, unit_ids_json, created_at, updated_at)
       VALUES ('2026-12-04', 'Old Day 1', 'pass1', 19.0, 'old', 'old', '["daa-u1"]', '2026-12-04T00:00:00Z', '2026-12-04T00:00:00Z')`
    ).run();
    store1.db.prepare(`UPDATE subjects SET pass1_window = 'Dec 3' WHERE id = 'coa'`).run();
    store1.close();

    const store2 = createStudyDatabase(dbPath);
    const snap = store2.getSnapshot();
    assert.deepEqual(snap.completedUnitIds, ['coa-u1']);
    assert.equal(snap.customUnitMeta['analog2-u1'].title, 'MOSFET Small Signal');
    assert.equal(snap.extraTaskCompletions['2026-12-09-os-blitz'], true);
    assert.equal(snap.customScheduleTasks['2026-12-04'][0].title, 'Kept personal task');

    const oldPlan = store2.db.prepare("SELECT * FROM daily_plans WHERE date = '2026-12-04'").get();
    assert.equal(oldPlan, undefined);
    const coaSubj = store2.db.prepare("SELECT pass1_window FROM subjects WHERE id = 'coa'").get();
    assert.equal(coaSubj.pass1_window, 'Dec 11 (U1–U3) + Dec 12 (U4–U6)');
    store2.close();
  } finally {
    cleanupDir(dir);
  }
});
