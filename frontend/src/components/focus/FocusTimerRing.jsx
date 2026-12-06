import React, { useState } from 'react';
import {
  FOCUS_CATEGORY_META,
  FOCUS_EXIT_REASONS,
  computeRunProgress,
  formatMMSS,
} from '../../../../shared/focusTimer';

const RING_RADIUS = 128;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Centerpiece Circular SVG Ring Dial staged over a mood-specific frosted glass scenic card.
 */
export default function FocusTimerRing({
  activeRun,
  progress,
  draftConfig,
  moodSpec,
  pinnedIntention = null,
  onStart,
  onPause,
  onResume,
  onStopWithReason,
  onSkipBreak,
  onSelectIdleMode,
}) {
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(FOCUS_EXIT_REASONS[0]);

  const isIdle = !activeRun || activeRun.phase === 'idle';
  const isPaused = activeRun?.phase === 'paused';
  const isBreak =
    activeRun?.phase === 'short_break' || activeRun?.phase === 'long_break';
  const isRunning = activeRun?.phase === 'focus' || isBreak;

  const displayProgress = isIdle
    ? computeRunProgress(
        {
          phase: 'idle',
          plannedFocusMin:
            draftConfig.idleMode === 'short_break'
              ? draftConfig.plannedBreakMin
              : draftConfig.idleMode === 'long_break'
                ? draftConfig.plannedLongBreakMin
                : draftConfig.plannedFocusMin,
        },
        0,
        { cx: 160, cy: 160, r: RING_RADIUS }
      )
    : progress;

  const dashOffset =
    RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, displayProgress.progressFraction)));

  const activeCategory = isIdle ? draftConfig.category : activeRun.category;
  const activeTaskTitle = isIdle ? draftConfig.taskTitle : activeRun.taskTitle;
  const cyclesPlanned = isIdle ? draftConfig.cyclesPlanned : activeRun.cyclesPlanned;
  const currentCycle = isIdle ? 1 : activeRun.currentCycle;
  const catMeta = FOCUS_CATEGORY_META[activeCategory] || FOCUS_CATEGORY_META.Study;

  const phaseLabel = isIdle
    ? draftConfig.idleMode === 'short_break'
      ? 'SHORT BREAK READY'
      : draftConfig.idleMode === 'long_break'
        ? 'LONG BREAK READY'
        : 'READY TO LOCK IN'
    : isPaused
      ? `PAUSED · CYCLE ${currentCycle}/${cyclesPlanned}`
      : isBreak
        ? activeRun.phase === 'long_break'
          ? 'LONG RESTORATIVE BREAK'
          : 'SHORT BREAK · STRETCH & HYDRATE'
        : `DEEP FOCUS · CYCLE ${currentCycle} OF ${cyclesPlanned}`;

  const handleConfirmStop = () => {
    setConfirmExitOpen(false);
    onStopWithReason({ exitReason: selectedReason, logPartial: true });
  };

  const backdropSrc = isBreak
    ? moodSpec?.breakImage || moodSpec?.dialBackdrop
    : moodSpec?.dialBackdrop || moodSpec?.heroImage;

  return (
    <div className={`focus-dial-panel ${isBreak ? 'focus-dial-panel--break' : ''}`}>
      {/* Layer 1: Scenic Mood Photography + Directional Scrim */}
      {backdropSrc && (
        <img
          src={backdropSrc}
          alt=""
          aria-hidden="true"
          className="focus-dial-backdrop-img"
        />
      )}
      <div className="focus-dial-scrim" aria-hidden="true" />

      {/* Layer 2: Single Dominant Frosted Glass Plane */}
      <div className="focus-dial-glass">
        {/* Top Mode Pills */}
        <div className="focus-mode-tabs" role="tablist" aria-label="Timer Mode">
          {[
            { id: 'focus', label: 'Focus' },
            { id: 'short_break', label: 'Short Break' },
            { id: 'long_break', label: 'Long Break' },
            { id: 'quick25', label: 'Quick 25' },
          ].map((tab) => {
            const isTabActive = isIdle
              ? tab.id === 'quick25'
                ? draftConfig.idleMode === 'focus' && draftConfig.plannedFocusMin === 25
                : draftConfig.idleMode === tab.id &&
                  !(tab.id === 'focus' && draftConfig.plannedFocusMin === 25)
              : activeRun.phase === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isTabActive}
                disabled={!isIdle}
                className={`focus-mode-tab ${isTabActive ? 'focus-mode-tab--active' : ''}`}
                onClick={() => isIdle && onSelectIdleMode && onSelectIdleMode(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Optional Pinned Vision Intention Pill */}
        {pinnedIntention && (
          <div className="focus-pinned-intention" title={pinnedIntention.mantra}>
            <span>Intention: {pinnedIntention.caption}</span>
          </div>
        )}

        {/* Concentric SVG Ring Dial + Floating Tip % Pill */}
        <div className="focus-ring-wrap">
          <svg
            className="focus-ring-svg"
            viewBox="0 0 320 320"
            role="img"
            aria-label={`${phaseLabel} ${formatMMSS(displayProgress.remainingSeconds)} remaining`}
          >
            <circle
              cx="160"
              cy="160"
              r="142"
              fill="none"
              stroke="var(--focus-border)"
              strokeWidth="1.25"
              strokeDasharray="4 6"
            />
            <circle
              cx="160"
              cy="160"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--focus-track)"
              strokeWidth="15"
            />
            <circle
              cx="160"
              cy="160"
              r={RING_RADIUS}
              fill="none"
              stroke={isBreak ? '#6d845c' : 'var(--focus-accent)'}
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 160 160)"
              style={{ transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease' }}
            />
            <g
              transform={`translate(${displayProgress.tipPoint.x}, ${displayProgress.tipPoint.y})`}
              className="focus-ring-tip-group"
            >
              <rect
                x="-21"
                y="-12"
                width="42"
                height="24"
                rx="12"
                fill="var(--focus-bg)"
                stroke={isBreak ? '#6d845c' : 'var(--focus-accent)'}
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="var(--focus-ink)"
                fontSize="10.5"
                fontWeight="700"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {displayProgress.percentage}%
              </text>
            </g>
          </svg>

          <div className="focus-ring-center">
            <span className="focus-ring-phase">{phaseLabel}</span>
            <div className="focus-ring-clock focus-tabular">
              {formatMMSS(displayProgress.remainingSeconds)}
            </div>
            <div className="focus-ring-task-pill" title={activeTaskTitle}>
              <span
                className="focus-ring-task-dot"
                style={{ backgroundColor: catMeta.color }}
                aria-hidden="true"
              />
              <span className="focus-ring-task-text">
                {activeTaskTitle || 'Focused Study Block'}
              </span>
            </div>
            {!isIdle && (
              <span className="focus-ring-distract focus-tabular">
                zz {activeRun.distractionCount || 0} interruptions
              </span>
            )}
          </div>
        </div>

        {/* Cycle Bead Stepper */}
        <div className="focus-cycle-beads" aria-label={`Cycle ${currentCycle} of ${cyclesPlanned}`}>
          <div className="focus-cycle-dots">
            {Array.from({ length: cyclesPlanned }).map((_, idx) => {
              const cycleNum = idx + 1;
              const completed = !isIdle && cycleNum < currentCycle;
              const current = !isIdle && cycleNum === currentCycle;
              return (
                <span
                  key={cycleNum}
                  className={`focus-cycle-dot ${completed ? 'focus-cycle-dot--done' : ''} ${
                    current ? 'focus-cycle-dot--current' : ''
                  }`}
                  title={`Cycle ${cycleNum}`}
                />
              );
            })}
          </div>
          <span className="focus-cycle-caption focus-tabular">
            {cyclesPlanned} {cyclesPlanned === 1 ? 'cycle' : 'cycles'} ·{' '}
            {Math.max(0, cyclesPlanned - 1)} {cyclesPlanned - 1 === 1 ? 'break' : 'breaks'}
          </span>
        </div>

        {/* Primary Action Strip */}
        {!confirmExitOpen ? (
          <div className="focus-dial-actions">
            {isIdle && (
              <button
                type="button"
                className="focus-primary-btn"
                onClick={() => onStart && onStart()}
              >
                {draftConfig.idleMode === 'focus'
                  ? 'Start Focus Session'
                  : 'Start Break Timer'}
              </button>
            )}
            {isRunning && (
              <>
                <button type="button" className="focus-primary-btn" onClick={onPause}>
                  Pause
                </button>
                {isBreak && (
                  <button
                    type="button"
                    className="focus-secondary-btn"
                    onClick={onSkipBreak}
                  >
                    Next Focus Cycle
                  </button>
                )}
                <button
                  type="button"
                  className="focus-ghost-btn"
                  onClick={() => setConfirmExitOpen(true)}
                >
                  End Early
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button type="button" className="focus-primary-btn" onClick={onResume}>
                  Resume Focus
                </button>
                <button
                  type="button"
                  className="focus-ghost-btn"
                  onClick={() => setConfirmExitOpen(true)}
                >
                  Save &amp; End
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="focus-exit-card" role="region" aria-label="Session Exit Reason">
            <p className="focus-exit-card__title">
              Ending early logs focused minutes (&ge;1m) cleanly. What pulled your attention?
            </p>
            <div className="focus-exit-reasons">
              {FOCUS_EXIT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={`focus-reason-pill ${
                    selectedReason === reason ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => setSelectedReason(reason)}
                >
                  {reason}
                </button>
              ))}
            </div>
            <div className="focus-exit-card__btns">
              <button
                type="button"
                className="focus-secondary-btn"
                onClick={() => setConfirmExitOpen(false)}
              >
                Stay Locked In
              </button>
              <button
                type="button"
                className="focus-primary-btn"
                onClick={handleConfirmStop}
              >
                Log &amp; Stop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
