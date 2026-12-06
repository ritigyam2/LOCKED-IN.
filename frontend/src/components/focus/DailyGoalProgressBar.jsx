import React, { useState } from 'react';
import {
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  clampNumber,
  formatHoursMinutes,
  goalMinutesToHoursFloat,
  hoursToGoalMinutes,
} from '../../../../shared/focusTimer';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

const GOAL_PRESET_HOURS = [1, 2, 4, 6, 8, 12, 16, 19];

const MINI_RING_RADIUS = 17;
const MINI_RING_CIRCUMFERENCE = 2 * Math.PI * MINI_RING_RADIUS;

/**
 * Mode-Aware Daily Focus Pact Strip:
 * Combines hour target precision (1m - 23h 59m) with character methodology metrics
 * (Rory Recall, Elle Practice Count, Rachel Deliverables Filed, Jessica Big Three).
 */
export default function DailyGoalProgressBar({
  studyMode = 'elle',
  completedMinutes = 0,
  dailyGoalHours = 6,
  distractionCount = 0,
  sessionsTodayCount = 0,
  modePactSummary = '',
  onChangeGoalHours,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;

  const goalTotalMinutes = hoursToGoalMinutes(dailyGoalHours);
  const goalHoursPart = Math.floor(goalTotalMinutes / 60);
  const goalMinsPart = goalTotalMinutes % 60;

  const doneMinutes = Math.max(0, Math.round(Number(completedMinutes) || 0));
  const rawPct = Math.round((doneMinutes / goalTotalMinutes) * 100);
  const pctBar = Math.min(100, rawPct);
  const miniDashOffset = MINI_RING_CIRCUMFERENCE * (1 - pctBar / 100);

  const statusTag =
    rawPct >= 100
      ? 'Pact Fulfilled'
      : rawPct >= 75
        ? 'Final Stretch'
        : rawPct >= 50
          ? 'Past Halfway'
          : rawPct >= 25
            ? 'Quarter Mark'
            : doneMinutes > 0
              ? 'In Flow'
              : methodSpec.pactSubHint;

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

  const formattedGoal = formatHoursMinutes(goalTotalMinutes);
  const formattedDone = formatHoursMinutes(doneMinutes);

  return (
    <section
      className="focus-goal-strip focus-goal-strip--editorial"
      aria-label={methodSpec.pactLabel}
    >
      <div className="focus-goal-sheen" aria-hidden="true" />

      <div className="focus-goal-strip__top">
        <div className="focus-goal-strip__lead">
          <div className="focus-goal-mini-dial" aria-hidden="true">
            <svg viewBox="0 0 44 44" className="focus-goal-mini-dial__svg">
              <circle
                cx="22"
                cy="22"
                r={MINI_RING_RADIUS}
                fill="none"
                stroke="var(--focus-track)"
                strokeWidth="3.5"
              />
              <circle
                cx="22"
                cy="22"
                r={MINI_RING_RADIUS}
                fill="none"
                stroke="var(--focus-accent)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={MINI_RING_CIRCUMFERENCE}
                strokeDashoffset={miniDashOffset}
                transform="rotate(-90 22 22)"
                style={{ transition: 'stroke-dashoffset 0.4s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </svg>
            <span className="focus-goal-mini-dial__pct focus-tabular">{rawPct}%</span>
          </div>

          <div className="focus-goal-strip__title-wrap">
            <span className="focus-goal-strip__eyebrow">
              {methodSpec.pactLabel}
              {modePactSummary ? ` · ${modePactSummary}` : ''}
            </span>
            <div className="focus-goal-strip__readout">
              <strong className="focus-goal-readout-done focus-tabular">{formattedDone}</strong>
              <span className="focus-goal-readout-of focus-tabular">of {formattedGoal}</span>
              <span className="focus-goal-milestone-sep" aria-hidden="true">·</span>
              <span className="focus-goal-status-chip">{statusTag}</span>
            </div>
          </div>
        </div>

        <div className="focus-goal-strip__meta">
          <div className="focus-goal-stat">
            <span className="focus-goal-stat__val focus-tabular">{sessionsTodayCount}</span>
            <span className="focus-goal-stat__lbl">
              {studyMode === 'rachel' ? 'Filed' : 'Blocks'}
            </span>
          </div>
          <div className="focus-goal-stat">
            <span className="focus-goal-stat__val focus-tabular">{distractionCount}</span>
            <span className="focus-goal-stat__lbl">Breaks</span>
          </div>

          <button
            type="button"
            className={`focus-goal-trigger-pill ${drawerOpen ? 'focus-goal-trigger-pill--open' : ''}`}
            aria-expanded={drawerOpen}
            onClick={() => {
              SoundManager.playClick();
              setDrawerOpen((prev) => !prev);
            }}
          >
            <span className="focus-goal-trigger-pill__label focus-tabular">
              Target: <strong>{formattedGoal}</strong>
            </span>
            <span className="focus-goal-trigger-pill__action">
              {drawerOpen ? 'Close' : 'Adjust'}
            </span>
          </button>
        </div>
      </div>

      <div className="focus-goal-track-wrap">
        <div
          className="focus-goal-track"
          role="progressbar"
          aria-valuenow={pctBar}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Daily study goal ${rawPct} percent complete`}
        >
          <div className="focus-goal-track__ticks" aria-hidden="true">
            <span className="focus-goal-track__tick" style={{ left: '25%' }} />
            <span className="focus-goal-track__tick" style={{ left: '50%' }} />
            <span className="focus-goal-track__tick" style={{ left: '75%' }} />
          </div>
          <div className="focus-goal-fill" style={{ width: `${pctBar}%` }}>
            {pctBar > 0 && <span className="focus-goal-bead" aria-hidden="true" />}
          </div>
        </div>
        <div className="focus-goal-scale focus-tabular" aria-hidden="true">
          <span>0%</span>
          <span>25%</span>
          <span>50%</span>
          <span>75%</span>
          <span>100%</span>
        </div>
      </div>

      {drawerOpen && (
        <div className="focus-goal-drawer" role="region" aria-label="Adjust daily focus target">
          <div className="focus-goal-drawer__presets">
            <span className="focus-goal-drawer__lbl">Presets</span>
            <div className="focus-goal-preset-pills">
              {GOAL_PRESET_HOURS.map((hrs) => {
                const isActive = goalHoursPart === hrs && goalMinsPart === 0;
                return (
                  <button
                    key={hrs}
                    type="button"
                    className={`focus-goal-preset-btn focus-tabular ${
                      isActive ? 'focus-goal-preset-btn--active' : ''
                    }`}
                    onClick={() => commitMinutes(hrs * 60)}
                  >
                    {hrs}h
                  </button>
                );
              })}
            </div>
          </div>

          <div className="focus-goal-drawer__exact">
            <span className="focus-goal-drawer__lbl">Exact Pact (1m – 23h 59m)</span>
            <div className="focus-goal-custom-box" aria-label="Set exact daily goal hours and minutes">
              <button
                type="button"
                className="focus-step-btn"
                onClick={() => commitMinutes(goalTotalMinutes - 15)}
                disabled={goalTotalMinutes <= MIN_DAILY_GOAL_MINUTES}
                aria-label="Decrease daily goal by 15 minutes"
                title="-15m"
              >
                −15m
              </button>
              <label className="focus-goal-num-field">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={23}
                  value={goalHoursPart}
                  onChange={handleHoursInput}
                  aria-label="Goal hours (0 to 23)"
                  className="focus-goal-num-input focus-tabular"
                />
                <span>h</span>
              </label>
              <span className="focus-goal-colon" aria-hidden="true">:</span>
              <label className="focus-goal-num-field">
                <input
                  type="number"
                  inputMode="numeric"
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
                +15m
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
