import React from 'react';
import {
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  clampNumber,
  formatHoursMinutes,
  goalMinutesToHoursFloat,
  hoursToGoalMinutes,
} from '../../../../shared/focusTimer';
import { SoundManager } from '../../utils/SoundManager';

/**
 * Displays today's completed focus minutes against ANY exact custom daily study goal
 * from 1 minute (0h 01m) up to 23 hr 59 min (1439 minutes).
 */
export default function DailyGoalProgressBar({
  completedMinutes = 0,
  dailyGoalHours = 6,
  distractionCount = 0,
  sessionsTodayCount = 0,
  onChangeGoalHours,
}) {
  const goalTotalMinutes = hoursToGoalMinutes(dailyGoalHours);
  const goalHoursPart = Math.floor(goalTotalMinutes / 60);
  const goalMinsPart = goalTotalMinutes % 60;

  const doneMinutes = Math.max(0, Math.round(Number(completedMinutes) || 0));
  const rawPct = Math.round((doneMinutes / goalTotalMinutes) * 100);
  const pctBar = Math.min(100, rawPct);

  const statusTag =
    rawPct >= 100
      ? 'Goal Achieved!'
      : rawPct >= 50
        ? 'On Track'
        : doneMinutes > 0
          ? 'In Flow'
          : 'Ready to Begin';

  const commitMinutes = (nextTotalMins) => {
    const safe = clampNumber(
      Math.round(nextTotalMins),
      MIN_DAILY_GOAL_MINUTES,
      MAX_DAILY_GOAL_MINUTES,
      360
    );
    if (safe !== goalTotalMinutes && typeof onChangeGoalHours === 'function') {
      SoundManager.playClick();
      onChangeGoalHours(goalMinutesToHoursFloat(safe));
    }
  };

  const handleHoursInput = (e) => {
    const nextH = clampNumber(parseInt(e.target.value || '0', 10), 0, 23, 0);
    const total = nextH === 0 && goalMinsPart === 0 ? 1 : nextH * 60 + goalMinsPart;
    commitMinutes(total);
  };

  const handleMinutesInput = (e) => {
    const nextM = clampNumber(parseInt(e.target.value || '0', 10), 0, 59, 0);
    const total = goalHoursPart === 0 && nextM === 0 ? 1 : goalHoursPart * 60 + nextM;
    commitMinutes(total);
  };

  return (
    <section className="focus-goal-strip" aria-label="Today's Study Goal Progress">
      <div className="focus-goal-strip__top">
        <div className="focus-goal-strip__title-wrap">
          <span className="focus-goal-strip__eyebrow">Daily Study Target (1m – 23h 59m)</span>
          <div className="focus-goal-strip__readout">
            <strong className="focus-tabular">
              {formatHoursMinutes(doneMinutes)} / {formatHoursMinutes(goalTotalMinutes)}
            </strong>
            <span className="focus-goal-pct-badge focus-tabular">{rawPct}%</span>
            <span className="focus-goal-status-chip">{statusTag}</span>
          </div>
        </div>

        <div className="focus-goal-strip__meta">
          <div className="focus-goal-stat">
            <span className="focus-goal-stat__val focus-tabular">{sessionsTodayCount}</span>
            <span className="focus-goal-stat__lbl">Sessions</span>
          </div>
          <div className="focus-goal-stat">
            <span className="focus-goal-stat__val focus-tabular">{distractionCount}</span>
            <span className="focus-goal-stat__lbl">Distractions</span>
          </div>

          <div className="focus-goal-custom-box" aria-label="Set exact daily goal hours and minutes">
            <button
              type="button"
              className="focus-step-btn"
              onClick={() => commitMinutes(goalTotalMinutes - 15)}
              disabled={goalTotalMinutes <= MIN_DAILY_GOAL_MINUTES}
              aria-label="Decrease daily goal by 15 minutes"
              title="-15m"
            >
              −
            </button>
            <label className="focus-goal-num-field">
              <input
                type="number"
                min={0}
                max={23}
                value={goalHoursPart}
                onChange={handleHoursInput}
                aria-label="Goal hours (0 to 23)"
                className="focus-goal-num-input focus-tabular"
              />
              <span>h</span>
            </label>
            <label className="focus-goal-num-field">
              <input
                type="number"
                min={0}
                max={59}
                value={goalMinsPart}
                onChange={handleMinutesInput}
                aria-label="Goal minutes (0 to 59)"
                className="focus-goal-num-input focus-tabular"
              />
              <span>m</span>
            </label>
            <button
              type="button"
              className="focus-step-btn"
              onClick={() => commitMinutes(goalTotalMinutes + 15)}
              disabled={goalTotalMinutes >= MAX_DAILY_GOAL_MINUTES}
              aria-label="Increase daily goal by 15 minutes"
              title="+15m"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div
        className="focus-goal-track"
        role="progressbar"
        aria-valuenow={pctBar}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Daily study goal ${rawPct} percent complete`}
      >
        <div className="focus-goal-fill" style={{ width: `${pctBar}%` }} />
      </div>
    </section>
  );
}
