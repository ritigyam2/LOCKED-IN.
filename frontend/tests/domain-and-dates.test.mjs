import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidISODate,
  parseISODateLocal,
  addDaysISO,
  formatDateHeading,
} from '../../shared/dateUtils.js';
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
  deriveStudyStreakStats,
} from '../src/domain/progress.js';
import {
  validateEventPayload,
  validateCustomTaskPayload,
  validateHabitPayload,
  sanitizeLegacyState,
} from '../../shared/validation.js';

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
  const dec5 = deriveDailyPlanDetails({
    dateISO: '2026-12-05',
    dailyPlans: DAILY_PLANS,
    unitMap: unitMap1,
    extraTaskCompletions: {},
    customScheduleTasks: {},
    exams: EXAMS,
  });
  // Dec 5 has 6 OS + 3 DAA + 1 DCN = 10 units + 2 practice tasks = 12 tasks
  assert.equal(dec5.completedCount, 0);
  assert.equal(dec5.allTasksCount, 12);
  assert.equal(dec5.remainingCount, 12);

  // Verify every canonical unit (41) is scheduled once in Phase 1 (Dec 5 – Dec 8)
  const pass1UnitIds = Object.values(DAILY_PLANS)
    .filter((p) => p.phase === 'pass1')
    .flatMap((p) => p.unitIds);
  assert.equal(pass1UnitIds.length, 41);
  assert.equal(new Set(pass1UnitIds).size, 41);
  assert.equal(DAILY_PLANS['2026-12-03'], undefined);
  assert.equal(DAILY_PLANS['2026-12-04'], undefined);
  assert.equal(Object.keys(DAILY_PLANS).sort()[0], '2026-12-05');

  // Verify study streak + studied hours derivation
  const unitsStreak = deriveUnits(INITIAL_UNITS, ['os-u1', 'dcn-u2'], {});
  const streak = deriveStudyStreakStats({
    units: unitsStreak,
    dailyPlans: DAILY_PLANS,
    extraTaskCompletions: { '2026-12-05-os-prac': true },
    customScheduleTasks: {},
    todayISO: '2026-12-06',
  });
  assert.equal(streak.currentStreak, 2);
  assert.equal(streak.longestStreak, 2);
  // os-u1 (60m) + dcn-u2 (120m) + 2026-12-05-os-prac (120m) = 300m (5.0h)
  assert.equal(streak.totalStudiedMinutes, 300);
  assert.equal(streak.totalHours, 5);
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
