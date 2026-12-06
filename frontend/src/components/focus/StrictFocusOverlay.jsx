import React, { useState } from 'react';
import {
  FOCUS_EXIT_REASONS,
  FOCUS_MOOD_CATALOG,
  formatMMSS,
} from '../../../../shared/focusTimer';

/**
 * Fullscreen calming Strict Focus Overlay preventing tab distraction.
 * Requires intentional confirm + distraction reason to exit an active session early.
 */
export default function StrictFocusOverlay({
  isOpen,
  activeMood = 'elle',
  activeRun,
  progress,
  onPause,
  onResume,
  onOpenBreathing,
  onLogDistraction,
  onStopWithReason,
  onMinimizeOverlay,
}) {
  const [exitOpen, setExitOpen] = useState(false);
  const [reason, setReason] = useState(FOCUS_EXIT_REASONS[0]);

  if (!isOpen || !activeRun || activeRun.phase === 'idle') return null;

  const moodSpec = FOCUS_MOOD_CATALOG[activeMood] || FOCUS_MOOD_CATALOG.elle;
  const isPaused = activeRun.phase === 'paused';
  const isBreak =
    activeRun.phase === 'short_break' || activeRun.phase === 'long_break';

  return (
    <div
      className="focus-strict-curtain"
      data-focus-mood={activeMood}
      role="dialog"
      aria-modal="true"
      aria-label="Strict Focus Lock Sanctuary"
    >
      <div className="focus-strict-inner">
        <div className="focus-strict-top">
          <span className="focus-strict-pill">
            STRICT LOCK · CYCLE {activeRun.currentCycle} OF {activeRun.cyclesPlanned}
          </span>
          <button
            type="button"
            className="focus-ghost-btn"
            onClick={onMinimizeOverlay}
          >
            Exit Fullscreen View
          </button>
        </div>

        <div className="focus-strict-center">
          <div className="focus-strict-portrait-wrap">
            <img
              src={isBreak ? moodSpec.breakImage : moodSpec.heroImage}
              alt={moodSpec.name}
              className="focus-strict-portrait"
            />
          </div>

          <p className="focus-strict-quote">&ldquo;{moodSpec.quote}&rdquo;</p>
          <div className="focus-strict-clock focus-tabular">
            {formatMMSS(progress.remainingSeconds)}
          </div>
          <div className="focus-strict-progress-bar">
            <div
              className="focus-strict-progress-fill"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
          <div className="focus-strict-task-meta">
            <span>{activeRun.taskTitle}</span>
            <span>·</span>
            <span className="focus-tabular">{progress.percentage}% complete</span>
            <span>·</span>
            <span className="focus-tabular">zz {activeRun.distractionCount || 0}</span>
          </div>
        </div>

        {!exitOpen ? (
          <div className="focus-strict-actions">
            <button
              type="button"
              className="focus-primary-btn"
              onClick={isPaused ? onResume : onPause}
            >
              {isPaused ? 'Resume Focus' : 'Pause Momentarily'}
            </button>
            <button
              type="button"
              className="focus-secondary-btn"
              onClick={onOpenBreathing}
            >
              4-4-6 Breathing SOS
            </button>
            <button
              type="button"
              className="focus-ghost-btn"
              onClick={onLogDistraction}
              title="Honest check-in when you caught yourself picking up your phone"
            >
              Caught Distraction (+1)
            </button>
            <button
              type="button"
              className="focus-ghost-btn"
              onClick={() => setExitOpen(true)}
            >
              End Session Early
            </button>
          </div>
        ) : (
          <div className="focus-exit-card focus-exit-card--strict">
            <p className="focus-exit-card__title">
              Choose an honest exit tag before unlocking:
            </p>
            <div className="focus-exit-reasons">
              {FOCUS_EXIT_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`focus-reason-pill ${reason === item ? 'focus-reason-pill--active' : ''}`}
                  onClick={() => setReason(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="focus-exit-card__btns">
              <button
                type="button"
                className="focus-secondary-btn"
                onClick={() => setExitOpen(false)}
              >
                Keep Locking In
              </button>
              <button
                type="button"
                className="focus-primary-btn"
                onClick={() => {
                  setExitOpen(false);
                  onStopWithReason({ exitReason: reason, logPartial: true });
                }}
              >
                Unlock &amp; Save Partial
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
