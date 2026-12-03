import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidISODate,
  parseISODateLocal,
  addDaysISO,
  formatDateHeading,
} from '../src/utils/dateUtils.js';
import {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
} from '../src/data/studyData.js';
import {
  deriveUnits,
  deriveSubjects,
  deriveOverallProgress,
  deriveDailyPlanDetails,
} from '../src/domain/progress.js';
import {
  validateEventPayload,
  validateCustomTaskPayload,
  validateHabitPayload,
  sanitizeLegacyState,
} from '../src/shared/validation.js';

test('dateUtils validates real calendar dates and prevents UTC shift', () => {
  assert.equal(isValidISODate('2026-12-04'), true);
  assert.equal(isValidISODate('2024-02-29'), true);
  assert.equal(isValidISODate('2026-02-29'), false);
  assert.equal(isValidISODate('2026-02-30'), false);
  assert.equal(isValidISODate('2026-13-01'), false);
  assert.equal(isValidISODate('not-a-date'), false);

  const dec4 = parseISODateLocal('2026-12-04');
  assert.equal(dec4.getFullYear(), 2026);
  assert.equal(dec4.getMonth(), 11);
  assert.equal(dec4.getDate(), 4);

  assert.equal(addDaysISO('2026-12-04', 1), '2026-12-05');
  assert.equal(addDaysISO('2026-12-04', -1), '2026-12-03');
  assert.equal(addDaysISO('2026-12-31', 1), '2027-01-01');
  assert.match(formatDateHeading('2026-12-10'), /December 10, 2026/);
});

test('canonical progress derivations synchronize subject, overall, and daily counts', () => {
  const units0 = deriveUnits(INITIAL_UNITS, [], {});
  const overall0 = deriveOverallProgress(units0);
  assert.equal(overall0.total, 41);
  assert.equal(overall0.completed, 0);
  assert.equal(overall0.percentage, 0);

  const units1 = deriveUnits(INITIAL_UNITS, ['coa-u1'], {});
  const subjects1 = deriveSubjects(SUBJECTS, units1, EXAMS);
  const coa = subjects1.find((s) => s.id === 'coa');
  assert.equal(coa.completedUnits, 1);
  assert.equal(coa.totalUnits, 6);
  assert.equal(coa.percentage, 17);

  const overall1 = deriveOverallProgress(units1);
  assert.equal(overall1.completed, 1);
  assert.equal(overall1.percentage, 2);

  const unitMap1 = Object.fromEntries(units1.map((u) => [u.id, u]));
  const dec3 = deriveDailyPlanDetails({
    dateISO: '2026-12-03',
    dailyPlans: DAILY_PLANS,
    unitMap: unitMap1,
    extraTaskCompletions: {},
    customScheduleTasks: {},
    exams: EXAMS,
  });
  assert.equal(dec3.completedCount, 1);
  assert.equal(dec3.allTasksCount, 8); // 6 COA units + 2 extra tasks
  assert.equal(dec3.remainingCount, 7);
});

test('schema validators reject malformed inputs and sanitize valid payloads', () => {
  const cleanEv = validateEventPayload({
    date: '2026-12-10',
    title: '  Viva Presentation  ',
    note: '  Room 204 ',
  });
  assert.equal(cleanEv.title, 'Viva Presentation');
  assert.equal(cleanEv.note, 'Room 204');

  assert.throws(() =>
    validateEventPayload({ date: '2026-02-30', title: 'Bad date' })
  );
  assert.throws(() =>
    validateEventPayload({ date: '2026-12-10', title: '   ' })
  );
  assert.throws(() =>
    validateCustomTaskPayload({ date: '2026-12-10', title: 'Read', durationMinutes: 9999 })
  );
  assert.throws(() =>
    validateHabitPayload({ name: 'a'.repeat(200) })
  );
});

test('sanitizeLegacyState cleans invalid records while preserving valid v1 data', () => {
  const knownUnits = new Set(INITIAL_UNITS.map((u) => u.id));
  const raw = {
    completedUnitIds: ['coa-u1', 'coa-u1', 'nonexistent-unit', 42],
    calendarEvents: {
      '2026-12-10': [
        { id: 'ev-1', title: 'Assignment', note: 'PDF' },
        { id: 'ev-1', title: 'Duplicate ID ignored', note: '' },
        { id: 'bad id!', title: 'Invalid ID' },
      ],
      '2026-02-30': [{ id: 'ev-bad', title: 'Bad date' }],
    },
    soundEnabled: false,
  };
  const clean = sanitizeLegacyState(raw, knownUnits, null);
  assert.deepEqual(clean.completedUnitIds, ['coa-u1']);
  assert.equal(clean.calendarEvents['2026-12-10'].length, 1);
  assert.equal(clean.calendarEvents['2026-02-30'], undefined);
  assert.equal(clean.soundEnabled, false);
});
