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
  validatePeriodPayload,
  validateCycleDailyPayload,
  validateCycleSettingsPayload,
  sanitizeLegacyState,
} from '../../shared/validation.js';
import {
  buildCycleDayMap,
  computeCycleStats,
  getCycleStatusSummary,
} from '../../shared/cycleTracker.js';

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
  const dec6 = deriveDailyPlanDetails({
    dateISO: '2026-12-06',
    dailyPlans: DAILY_PLANS,
    unitMap: unitMap1,
    extraTaskCompletions: {},
    customScheduleTasks: {},
    exams: EXAMS,
  });
  // Dec 6 Day 1 has OS (6u) + DCN (5u) + DAA U1 = 12 units + 3 sprint tasks = 15 tasks (19.0h = 1140m)
  assert.equal(dec6.completedCount, 0);
  assert.equal(dec6.allTasksCount, 15);
  assert.equal(dec6.remainingCount, 15);
  assert.equal(dec6.totalMinutes, 1140);

  // Verify every canonical unit (41) is scheduled once in Phase 1 (Dec 6 – Dec 9 4AM cutoff)
  const pass1UnitIds = Object.values(DAILY_PLANS)
    .filter((p) => p.phase === 'pass1')
    .flatMap((p) => p.unitIds);
  assert.equal(pass1UnitIds.length, 41);
  assert.equal(new Set(pass1UnitIds).size, 41);
  assert.equal(DAILY_PLANS['2026-12-03'], undefined);
  assert.equal(DAILY_PLANS['2026-12-04'], undefined);
  assert.equal(DAILY_PLANS['2026-12-05'], undefined);
  assert.equal(Object.keys(DAILY_PLANS).sort()[0], '2026-12-06');

  // Verify study streak + studied hours derivation across Dec 6 & Dec 7
  const unitsStreak = deriveUnits(INITIAL_UNITS, ['os-u1', 'daa-u2'], {});
  const streak = deriveStudyStreakStats({
    units: unitsStreak,
    dailyPlans: DAILY_PLANS,
    extraTaskCompletions: { '2026-12-06-os-prac': true },
    customScheduleTasks: {},
    todayISO: '2026-12-07',
  });
  assert.equal(streak.currentStreak, 2);
  assert.equal(streak.longestStreak, 2);
  // os-u1 (30m) + daa-u2 (75m) + 2026-12-06-os-prac (60m) = 165m (2.8h)
  assert.equal(streak.totalStudiedMinutes, 165);
  assert.equal(streak.totalHours, 2.8);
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

test('cycle tracker predicts all 4 phase starts across year boundaries and adapts average length', () => {
  // Single logged start -> default 28-day cycle, 5-day period
  const logs1 = [{ startDate: '2026-12-03', endDate: null }];
  const { dayMap } = buildCycleDayMap({
    periodLogs: logs1,
    settings: { cycleLengthDays: 28, periodLengthDays: 5, lutealLengthDays: 14 },
    rangeStartISO: '2026-12-01',
    rangeEndISO: '2027-01-31',
  });

  // Cycle 0 (logged) phase starts
  assert.equal(dayMap['2026-12-03'].phaseStart, 'menstrual');
  assert.equal(dayMap['2026-12-03'].isPeriodLogged, true);
  assert.equal(dayMap['2026-12-07'].isPeriodLogged, true);
  assert.equal(dayMap['2026-12-08'].phaseStart, 'follicular');
  assert.equal(dayMap['2026-12-15'].phaseStart, 'ovulation'); // Day 13 = (28-14+1)-2 = 13 -> Dec 15
  assert.equal(dayMap['2026-12-17'].isOvulationPeak, true);
  assert.equal(dayMap['2026-12-19'].phaseStart, 'luteal');

  // Cycle 1 crosses Dec 31 -> Jan 4 predicted menstrual window
  assert.equal(dayMap['2026-12-31'].phaseStart, 'menstrual');
  assert.equal(dayMap['2026-12-31'].isPeriodPredicted, true);
  assert.equal(dayMap['2027-01-01'].isPeriodPredicted, true);
  assert.equal(dayMap['2027-01-04'].isPeriodPredicted, true);
  assert.equal(dayMap['2027-01-05'].phaseStart, 'follicular');

  // Adaptive average calculation from 2 logged periods 30 days apart
  const logs2 = [
    { startDate: '2026-11-03', endDate: '2026-11-06' },
    { startDate: '2026-12-03', endDate: null },
  ];
  const stats = computeCycleStats(logs2, { autoCalculateCycleLength: true, cycleLengthDays: 28 });
  assert.equal(stats.effectiveCycleLength, 30);
  assert.equal(stats.isAdaptiveAverage, true);

  const summary = getCycleStatusSummary({
    periodLogs: logs2,
    settings: { autoCalculateCycleLength: true },
    todayISO: '2026-12-06',
  });
  assert.equal(summary.hasLogs, true);
  assert.equal(summary.todayInfo.cycleDay, 4);
  assert.equal(summary.nextPeriodDate, '2027-01-02');
  assert.equal(summary.daysUntilNextPeriod, 27);

  // Validation guards
  assert.equal(validatePeriodPayload({ startDate: '2026-12-03', endDate: '2026-12-07' }).endDate, '2026-12-07');
  assert.throws(() => validatePeriodPayload({ startDate: '2026-12-10', endDate: '2026-12-08' }));
  assert.throws(() => validateCycleDailyPayload({ date: '2026-12-06', flow: 'extreme' }));
  assert.throws(() => validateCycleSettingsPayload({ cycleLengthDays: 99 }));
});
