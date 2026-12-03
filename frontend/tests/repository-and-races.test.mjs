import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  StudyRepository,
  LEGACY_STORAGE_KEY_V1,
  CACHE_STORAGE_KEY_V2,
  PENDING_OPS_KEY_V2,
  CORRUPT_BACKUP_KEY,
} from '../src/services/StudyRepository.js';
import { createApiServer } from '../../backend/src/server.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('StudyRepository migrates legacy v1 localStorage without deleting v1 and backs up corrupt JSON', () => {
  const storage = createMemoryStorage({
    [LEGACY_STORAGE_KEY_V1]: JSON.stringify({
      completedUnitIds: ['coa-u1', 'coa-u3'],
      calendarEvents: { '2026-12-10': [{ id: 'ev-1', title: 'Exam Prep', note: '' }] },
      soundEnabled: false,
    }),
  });

  const repo = new StudyRepository({ storage, fetcher: null });
  const snap = repo.loadLocalSnapshot();

  assert.deepEqual(snap.completedUnitIds, ['coa-u1', 'coa-u3']);
  assert.equal(snap.soundEnabled, false);
  assert.equal(snap.calendarEvents['2026-12-10'].length, 1);
  // Original v1 copy preserved safely
  assert.ok(storage.getItem(LEGACY_STORAGE_KEY_V1));
  assert.ok(storage.getItem(CACHE_STORAGE_KEY_V2));

  // Corrupt JSON backup test
  const corruptStorage = createMemoryStorage({
    [LEGACY_STORAGE_KEY_V1]: '{corrupt-json-payload',
  });
  const repo2 = new StudyRepository({ storage: corruptStorage, fetcher: null });
  const fallbackSnap = repo2.loadLocalSnapshot();
  assert.deepEqual(fallbackSnap.completedUnitIds, []);
  assert.ok(corruptStorage.getItem(CORRUPT_BACKUP_KEY));
});

test('StudyRepository offline queue survives outage and reconciles race-free when server comes online', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locked-in-race-'));
  const dbPath = path.join(dir, 'race.sqlite');
  const { server, store } = createApiServer({ dbPath });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const storage = createMemoryStorage();
    // Phase 1: Simulate backend offline
    const offlineRepo = new StudyRepository({
      storage,
      fetcher: async () => {
        throw new Error('Network unreachable');
      },
      apiBase: `http://127.0.0.1:${port}/api`,
    });

    offlineRepo.setUnitCompletion('daa-u1', true);
    offlineRepo.setUnitCompletion('daa-u2', true);
    const ev = offlineRepo.addCalendarEvent('2026-12-14', 'Mock Viva', 'Morning');
    offlineRepo.setHabitCompletion('2026-12-03', 'habit-water', true);
    await offlineRepo.opChain;

    // Pending ops preserved in localStorage
    const queued = JSON.parse(storage.getItem(PENDING_OPS_KEY_V2));
    assert.equal(queued.length, 4);

    // Phase 2: Backend comes back online -> rapid concurrent operations + flush
    const onlineRepo = new StudyRepository({
      storage,
      fetcher: fetch,
      apiBase: `http://127.0.0.1:${port}/api`,
    });

    await onlineRepo.flushPendingOps();
    assert.equal(JSON.parse(storage.getItem(PENDING_OPS_KEY_V2)).length, 0);

    // Rapid check/uncheck race test on same unit + rapid event edits
    onlineRepo.setUnitCompletion('coa-u1', true);
    onlineRepo.setUnitCompletion('coa-u1', false);
    onlineRepo.setUnitCompletion('coa-u1', true);
    onlineRepo.updateCalendarEvent('2026-12-14', ev.id, 'Mock Viva Final', 'Room 101');
    await onlineRepo.opChain;

    const finalState = store.getSnapshot();
    assert.ok(finalState.completedUnitIds.includes('daa-u1'));
    assert.ok(finalState.completedUnitIds.includes('daa-u2'));
    assert.ok(finalState.completedUnitIds.includes('coa-u1'));
    assert.equal(finalState.calendarEvents['2026-12-14'].length, 1);
    assert.equal(finalState.calendarEvents['2026-12-14'][0].title, 'Mock Viva Final');
    assert.equal(finalState.habitLog['2026-12-03']['habit-water'], true);

    // Phase 3: Fresh browser with empty localStorage hydrates authoritatively from SQLite
    const freshStorage = createMemoryStorage();
    const freshRepo = new StudyRepository({
      storage: freshStorage,
      fetcher: fetch,
      apiBase: `http://127.0.0.1:${port}/api`,
    });
    const localInit = freshRepo.loadLocalSnapshot();
    let hydratedSnap = null;
    await freshRepo.syncWithServer(localInit, (s) => {
      hydratedSnap = s;
    });
    assert.ok(hydratedSnap.completedUnitIds.includes('coa-u1'));
    assert.equal(hydratedSnap.calendarEvents['2026-12-14'][0].title, 'Mock Viva Final');
    assert.equal(freshRepo.loadLocalSnapshot().syncedToServer, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
    } catch {
      // Best-effort temp directory cleanup on Windows
    }
  }
});
