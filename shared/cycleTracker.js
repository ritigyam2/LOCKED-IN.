// Pure, timezone-safe Menstrual Cycle Prediction & Phase Mapping Engine.
// All date arithmetic strictly delegates to local YYYY-MM-DD utilities in ./dateUtils.js.

import { addDaysISO, isValidISODate, parseISODateLocal } from './dateUtils.js';

export const DEFAULT_CYCLE_SETTINGS = {
  cycleLengthDays: 28,
  periodLengthDays: 5,
  lutealLengthDays: 14,
  autoCalculateCycleLength: true,
  showOnCalendar: true,
};

export const PHASE_META = {
  menstrual: {
    id: 'menstrual',
    label: 'Menstrual Phase',
    shortLabel: 'Period',
    startSymbol: 'heart',
    studyTip: 'Restorative focus: prioritize warm hydration, Tier-A recall drills, and gentle self-care breaks.',
  },
  follicular: {
    id: 'follicular',
    label: 'Follicular Phase',
    shortLabel: 'Follicular',
    startSymbol: 'blossom',
    studyTip: 'Rising clarity & stamina: prime window for complex proofs, new algorithms, and heavy problem sets.',
  },
  ovulation: {
    id: 'ovulation',
    label: 'Ovulation Window',
    shortLabel: 'Ovulation',
    startSymbol: 'star',
    studyTip: 'Peak verbal & analytical energy: tackle full timed mock exams, tough derivations, and active recall.',
  },
  luteal: {
    id: 'luteal',
    label: 'Luteal Phase',
    shortLabel: 'Luteal',
    startSymbol: 'moon',
    studyTip: 'Steady & detail-oriented: ideal for formula consolidation, error-log repairs, and organized revision.',
  },
};

export function diffDaysISO(startISO, endISO) {
  const a = parseISODateLocal(startISO);
  const b = parseISODateLocal(endISO);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function normalizePeriodLogs(periodLogs) {
  if (!Array.isArray(periodLogs)) return [];
  const byStart = new Map();
  for (const entry of periodLogs) {
    if (!entry || typeof entry !== 'object') continue;
    if (!isValidISODate(entry.startDate)) continue;
    let endDate = null;
    if (entry.endDate && isValidISODate(entry.endDate)) {
      const span = diffDaysISO(entry.startDate, entry.endDate);
      if (span >= 0 && span <= 20) {
        endDate = entry.endDate;
      }
    }
    byStart.set(entry.startDate, {
      id: entry.id || `period-${entry.startDate}`,
      startDate: entry.startDate,
      endDate,
    });
  }
  return Array.from(byStart.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function normalizeCycleSettings(rawSettings) {
  const base = { ...DEFAULT_CYCLE_SETTINGS };
  if (!rawSettings || typeof rawSettings !== 'object') return base;
  const cLen = Number(rawSettings.cycleLengthDays);
  const pLen = Number(rawSettings.periodLengthDays);
  const lLen = Number(rawSettings.lutealLengthDays);
  if (Number.isFinite(cLen) && cLen >= 18 && cLen <= 60) base.cycleLengthDays = Math.round(cLen);
  if (Number.isFinite(pLen) && pLen >= 1 && pLen <= 14) base.periodLengthDays = Math.round(pLen);
  if (Number.isFinite(lLen) && lLen >= 10 && lLen <= 18) base.lutealLengthDays = Math.round(lLen);
  if (typeof rawSettings.autoCalculateCycleLength === 'boolean') {
    base.autoCalculateCycleLength = rawSettings.autoCalculateCycleLength;
  }
  if (typeof rawSettings.showOnCalendar === 'boolean') {
    base.showOnCalendar = rawSettings.showOnCalendar;
  }
  return base;
}

export function computeCycleStats(periodLogs, rawSettings) {
  const logs = normalizePeriodLogs(periodLogs);
  const settings = normalizeCycleSettings(rawSettings);

  const observedIntervals = [];
  for (let i = 1; i < logs.length; i += 1) {
    const gap = diffDaysISO(logs[i - 1].startDate, logs[i].startDate);
    if (gap >= 15 && gap <= 65) {
      observedIntervals.push({
        from: logs[i - 1].startDate,
        to: logs[i].startDate,
        days: gap,
      });
    }
  }

  let effectiveCycleLength = settings.cycleLengthDays;
  if (settings.autoCalculateCycleLength && observedIntervals.length > 0) {
    const recent = observedIntervals.slice(-6);
    const avg = recent.reduce((sum, item) => sum + item.days, 0) / recent.length;
    effectiveCycleLength = Math.max(18, Math.min(60, Math.round(avg)));
  }

  const loggedLengths = logs
    .filter((l) => Boolean(l.endDate))
    .map((l) => diffDaysISO(l.startDate, l.endDate) + 1)
    .filter((d) => d >= 1 && d <= 14);

  const effectivePeriodLength =
    loggedLengths.length > 0
      ? Math.round(loggedLengths.reduce((sum, d) => sum + d, 0) / loggedLengths.length)
      : settings.periodLengthDays;

  const lutealLength = Math.min(
    Math.max(10, settings.lutealLengthDays),
    Math.max(10, effectiveCycleLength - effectivePeriodLength - 2)
  );

  const latestPeriod = logs.length > 0 ? logs[logs.length - 1] : null;

  return {
    logs,
    settings,
    observedIntervals,
    effectiveCycleLength,
    effectivePeriodLength,
    lutealLength,
    latestPeriod,
    isAdaptiveAverage: settings.autoCalculateCycleLength && observedIntervals.length > 0,
  };
}

function assignCycleSegment({
  map,
  cycleStartISO,
  nextCycleStartISO,
  explicitEndISO,
  cycleLength,
  defaultPeriodLength,
  lutealLength,
  isLoggedCycle,
  isPredictedCycle,
  rangeStartISO,
  rangeEndISO,
}) {
  const totalLen = Math.max(1, cycleLength);
  const rawPeriodDays = explicitEndISO
    ? diffDaysISO(cycleStartISO, explicitEndISO) + 1
    : defaultPeriodLength;
  const periodDays = Math.max(1, Math.min(totalLen - 1, rawPeriodDays));

  // Ovulation window centered around (totalLen - lutealLength + 1) in 1-based cycle day
  const ovulPeakDay = Math.max(periodDays + 2, totalLen - lutealLength + 1);
  const ovulStartDay = Math.max(periodDays + 1, ovulPeakDay - 2);
  const ovulEndDay = Math.min(totalLen - 1, ovulPeakDay + 1);

  const hasFollicular = ovulStartDay > periodDays + 1;
  const follicularStartDay = hasFollicular ? periodDays + 1 : null;
  const lutealStartDay = ovulEndDay < totalLen ? ovulEndDay + 1 : null;

  for (let offset = 0; offset < totalLen; offset += 1) {
    const dateISO = addDaysISO(cycleStartISO, offset);
    if (nextCycleStartISO && dateISO >= nextCycleStartISO) break;
    if (rangeStartISO && dateISO < rangeStartISO) continue;
    if (rangeEndISO && dateISO > rangeEndISO) continue;

    const cycleDay = offset + 1;
    let phase = 'luteal';
    if (cycleDay <= periodDays) {
      phase = 'menstrual';
    } else if (hasFollicular && cycleDay < ovulStartDay) {
      phase = 'follicular';
    } else if (cycleDay >= ovulStartDay && cycleDay <= ovulEndDay) {
      phase = 'ovulation';
    } else {
      phase = 'luteal';
    }

    let phaseStart = null;
    if (cycleDay === 1) phaseStart = 'menstrual';
    else if (follicularStartDay !== null && cycleDay === follicularStartDay) phaseStart = 'follicular';
    else if (cycleDay === ovulStartDay) phaseStart = 'ovulation';
    else if (lutealStartDay !== null && cycleDay === lutealStartDay) phaseStart = 'luteal';

    const isPeriodDay = phase === 'menstrual';
    const isPeriodStart = cycleDay === 1;
    const isPeriodLogged = isPeriodDay && isLoggedCycle;
    const isPeriodPredicted = isPeriodDay && !isLoggedCycle && isPredictedCycle;
    const isOvulationPeak = cycleDay === ovulPeakDay;
    const isPmsWindow = phase === 'luteal' && cycleDay >= totalLen - 3;

    map[dateISO] = {
      dateISO,
      cycleStartISO,
      cycleDay,
      cycleLength: totalLen,
      phase,
      phaseLabel: PHASE_META[phase].label,
      phaseShortLabel: PHASE_META[phase].shortLabel,
      phaseStart,
      isPeriodDay,
      isPeriodStart,
      isPeriodLogged,
      isPeriodPredicted,
      isOvulationPeak,
      isPmsWindow,
      isPredictedCycle: !isLoggedCycle,
    };
  }
}

export function buildCycleDayMap({
  periodLogs,
  settings,
  rangeStartISO,
  rangeEndISO,
}) {
  const stats = computeCycleStats(periodLogs, settings);
  const { logs, effectiveCycleLength, effectivePeriodLength, lutealLength } = stats;
  const map = {};

  if (logs.length === 0) {
    return { dayMap: map, stats };
  }

  // 1. Historical closed intervals between logged period start dates
  for (let i = 0; i < logs.length - 1; i += 1) {
    const curr = logs[i];
    const next = logs[i + 1];
    const span = diffDaysISO(curr.startDate, next.startDate);
    if (span <= 0) continue;
    // Only project phases across normal cycles; ignore multi-month gaps cleanly
    const boundedSpan = Math.min(span, 65);
    assignCycleSegment({
      map,
      cycleStartISO: curr.startDate,
      nextCycleStartISO: next.startDate,
      explicitEndISO: curr.endDate,
      cycleLength: boundedSpan,
      defaultPeriodLength: effectivePeriodLength,
      lutealLength: Math.min(lutealLength, Math.max(6, boundedSpan - 4)),
      isLoggedCycle: true,
      isPredictedCycle: false,
      rangeStartISO,
      rangeEndISO,
    });
  }

  // 2. Current & Future Predicted Cycles starting from the latest logged Period Start Date
  const latest = logs[logs.length - 1];
  const horizonEnd = rangeEndISO || addDaysISO(latest.startDate, effectiveCycleLength * 4);
  const maxCyclesAhead = 24;

  for (let k = 0; k < maxCyclesAhead; k += 1) {
    const cStart = addDaysISO(latest.startDate, k * effectiveCycleLength);
    if (cStart > horizonEnd) break;
    assignCycleSegment({
      map,
      cycleStartISO: cStart,
      nextCycleStartISO: null,
      explicitEndISO: k === 0 ? latest.endDate : null,
      cycleLength: effectiveCycleLength,
      defaultPeriodLength: effectivePeriodLength,
      lutealLength,
      isLoggedCycle: k === 0,
      isPredictedCycle: k >= 1,
      rangeStartISO,
      rangeEndISO: horizonEnd,
    });
  }

  return { dayMap: map, stats };
}

export function getCycleStatusSummary({ periodLogs, settings, todayISO }) {
  const stats = computeCycleStats(periodLogs, settings);
  if (!stats.latestPeriod || !isValidISODate(todayISO)) {
    return {
      hasLogs: false,
      stats,
      todayInfo: null,
      nextPeriodDate: null,
      daysUntilNextPeriod: null,
      next3Periods: [],
      studyTip: 'Log your most recent Period Start Date on the calendar to unlock phase predictions & pacing tips.',
    };
  }

  const horizonEnd = addDaysISO(todayISO, stats.effectiveCycleLength * 4);
  const rangeStart = stats.logs[0].startDate < todayISO ? stats.logs[0].startDate : todayISO;
  const { dayMap } = buildCycleDayMap({
    periodLogs: stats.logs,
    settings: stats.settings,
    rangeStartISO: rangeStart,
    rangeEndISO: horizonEnd,
  });

  const todayInfo = dayMap[todayISO] ?? null;

  // Next predicted period start >= todayISO (or > latestStart if todayISO is within current cycle)
  const latestStart = stats.latestPeriod.startDate;
  let k = 1;
  while (addDaysISO(latestStart, k * stats.effectiveCycleLength) <= todayISO && k < 36) {
    k += 1;
  }
  const nextPeriodDate = addDaysISO(latestStart, k * stats.effectiveCycleLength);
  const daysUntilNextPeriod = diffDaysISO(todayISO, nextPeriodDate);
  const next3Periods = [
    nextPeriodDate,
    addDaysISO(nextPeriodDate, stats.effectiveCycleLength),
    addDaysISO(nextPeriodDate, stats.effectiveCycleLength * 2),
  ];

  const activePhase = todayInfo?.phase || 'follicular';
  const studyTip = PHASE_META[activePhase]?.studyTip || PHASE_META.follicular.studyTip;

  return {
    hasLogs: true,
    stats,
    todayInfo,
    nextPeriodDate,
    daysUntilNextPeriod,
    next3Periods,
    studyTip,
  };
}
