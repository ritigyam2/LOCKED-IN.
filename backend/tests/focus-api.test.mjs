import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStudyDatabase } from '../src/db.js';
import { createApiServer } from '../src/server.js';

function cleanupDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  } catch {
    // Best-effort temp cleanup on Windows
  }
}

function makeTempDbPath(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locked-in-focus-test-'));
  return { dir, dbPath: path.join(dir, `${name}.sqlite`) };
}

test('Focus Studio SQLite persistence, REST endpoints, garden blooms & reports work end-to-end', async () => {
  const { dir, dbPath } = makeTempDbPath('focus-api');
  const { server, store } = createApiServer({ dbPath });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Update Focus Settings cleanly & reject invalid inputs
    const resSettings = await fetch(`${baseUrl}/api/focus/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dailyGoalHours: 7.5,
        activeMood: 'suits',
        defaultFocusMin: 45,
        ambientMix: { rain: 0.4, lofi: 0.6 },
      }),
    });
    assert.equal(resSettings.status, 200);
    const updatedSettings = await resSettings.json();
    assert.equal(updatedSettings.dailyGoalHours, 7.5);
    assert.equal(updatedSettings.activeMood, 'suits');
    assert.equal(updatedSettings.ambientMix.lofi, 0.6);

    const resBadSettings = await fetch(`${baseUrl}/api/focus/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeMood: 'nonexistent-mood' }),
    });
    assert.equal(resBadSettings.status, 400);

    // 2. Save & retrieve active run across /api/state
    const resRun = await fetch(`${baseUrl}/api/focus/active-run`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId: 'run-test-1',
        phase: 'focus',
        taskTitle: 'OS Virtual Memory',
        category: 'Study',
        subjectId: 'os',
        unitId: 'os-u4',
        mood: 'suits',
        startedAt: '2026-12-06T10:00:00.000Z',
        phaseStartedAt: '2026-12-06T10:00:00.000Z',
        phaseEndsAt: '2026-12-06T10:45:00.000Z',
        plannedFocusMin: 45,
        plannedBreakMin: 10,
        cyclesPlanned: 2,
        currentCycle: 1,
      }),
    });
    assert.equal(resRun.status, 200);

    const stateMid = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.equal(stateMid.focusActiveRun.phase, 'focus');
    assert.equal(stateMid.focusActiveRun.taskTitle, 'OS Virtual Memory');

    // 3. Record Focus session atomically (plants bloom & clears active run)
    const sessionBody = {
      id: 'focus-retry-1',
      sessionDate: '2026-12-06',
      startedAt: '2026-12-06T10:00:00.000Z',
      endedAt: '2026-12-06T10:45:00.000Z',
      plannedMinutes: 45,
      actualMinutes: 45,
      breakMinutes: 10,
      cyclesPlanned: 2,
      cyclesCompleted: 1,
      taskTitle: 'OS Virtual Memory',
      category: 'Study',
      subjectId: 'os',
      unitId: 'os-u4',
      mood: 'suits',
      status: 'completed',
      distractionCount: 0,
      clearActiveRun: true,
    };

    const resSess1 = await fetch(`${baseUrl}/api/focus/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionBody),
    });
    assert.equal(resSess1.status, 201);
    const created = await resSess1.json();
    assert.equal(created.session.id, 'focus-retry-1');
    assert.equal(created.gardenItem.plantKey, 'stargazer-lily');
    assert.equal(created.gardenItem.growthStage, 'bloom');

    // Idempotent offline replay with same ID must not fail or duplicate rows
    const resRetry = await fetch(`${baseUrl}/api/focus/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionBody),
    });
    assert.equal(resRetry.status, 201);

    // 4. Add second session & query reports API
    await fetch(`${baseUrl}/api/focus/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'focus-second-2',
        sessionDate: '2026-12-06',
        startedAt: '2026-12-06T11:30:00.000Z',
        endedAt: '2026-12-06T11:45:00.000Z',
        plannedMinutes: 50,
        actualMinutes: 15,
        status: 'abandoned',
        exitReason: 'Instagram / Scrolling',
        taskTitle: 'DAA Dynamic Programming',
        category: 'Practice',
        subjectId: 'daa',
        mood: 'rory',
        distractionCount: 2,
      }),
    });

    const summaryRes = await fetch(`${baseUrl}/api/focus/summary?range=daily&date=2026-12-06`);
    assert.equal(summaryRes.status, 200);
    const daily = await summaryRes.json();
    assert.equal(daily.focusedMinutes, 60);
    assert.equal(daily.focusedHours, 1);
    assert.equal(daily.sessionCount, 2);
    assert.equal(daily.exitReasons[0].reason, 'Instagram / Scrolling');

    const badSummary = await fetch(`${baseUrl}/api/focus/summary?range=daily&date=2026-02-31`);
    assert.equal(badSummary.status, 400);

    // 5. Cascade delete removes session AND garden bloom cleanly; missing ID returns 404
    const delRes = await fetch(`${baseUrl}/api/focus/sessions/focus-second-2`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const missingDel = await fetch(`${baseUrl}/api/focus/sessions/nonexistent-id`, { method: 'DELETE' });
    assert.equal(missingDel.status, 404);

    // 5b. Garden tending & custom reflection note persistence
    const patchGarden = await fetch(`${baseUrl}/api/focus/garden/${created.gardenItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: 'Nailed virtual paging proofs', waterIncrement: true }),
    });
    assert.equal(patchGarden.status, 200);
    const tended = await patchGarden.json();
    assert.equal(tended.note, 'Nailed virtual paging proofs');
    assert.equal(tended.wateredCount, 1);

    // 5c. Custom exact goal 23h 59m persists accurately
    const maxGoalRes = await fetch(`${baseUrl}/api/focus/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dailyGoalHours: (23 * 60 + 59) / 60 }),
    });
    assert.equal(maxGoalRes.status, 200);
    const maxGoalData = await maxGoalRes.json();
    assert.equal(Math.round(maxGoalData.dailyGoalHours * 60), 1439);

    // 6. Verify reopening from disk preserves all state
    const afterState = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.equal(afterState.focusActiveRun.phase, 'idle');
    assert.equal(afterState.focusSessions.length, 1);
    assert.equal(afterState.focusGarden.length, 1);
    assert.equal(afterState.focusGarden[0].note, 'Nailed virtual paging proofs');
    assert.equal(afterState.focusGarden[0].wateredCount, 1);
    assert.equal(afterState.focusSettings.activeMood, 'suits');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
  }

  // Reopen fresh store directly from SQLite file to verify durable disk persistence
  const reopened = createStudyDatabase(dbPath);
  const diskSnap = reopened.getSnapshot();
  assert.equal(diskSnap.focusSessions.length, 1);
  assert.equal(diskSnap.focusGarden.length, 1);
  assert.equal(diskSnap.focusGarden[0].note, 'Nailed virtual paging proofs');
  assert.equal(Math.round(diskSnap.focusSettings.dailyGoalHours * 60), 1439);

  // 7. Focus Studio V2 settings (rachel/jessica/closer, midnight-ivy, commonplace, bigThreeIds) persist cleanly
  const v2Updated = reopened.updateFocusSettings({
    activeMood: 'jessica',
    environmentMode: 'midnight-ivy',
    studioV2: {
      bigThreeIds: ['u1', 'u2'],
      commonplace: [{ id: 'cp1', type: 'Idea', text: 'Banker algorithm', date: '2026-12-06' }],
    },
  });
  assert.equal(v2Updated.activeMood, 'jessica');
  assert.equal(v2Updated.environmentMode, 'midnight-ivy');
  assert.equal(v2Updated.studioV2.bigThreeIds.length, 2);

  reopened.close();

  const reopenedAgain = createStudyDatabase(dbPath);
  const v2Snap = reopenedAgain.getSnapshot();
  assert.equal(v2Snap.focusSettings.activeMood, 'jessica');
  assert.equal(v2Snap.focusSettings.environmentMode, 'midnight-ivy');
  assert.deepEqual(v2Snap.focusSettings.studioV2.bigThreeIds, ['u1', 'u2']);
  reopenedAgain.close();
  cleanupDir(dir);
});
