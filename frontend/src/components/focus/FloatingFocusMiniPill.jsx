import React from 'react';
import { useStudy } from '../../context/StudyContext';
import { formatMMSS } from '../../../../shared/focusTimer';

/**
 * Slim bottom-right persistent mini timer pill visible when navigating outside Page 2
 * while a focus/break timer is active or paused.
 */
export default function FloatingFocusMiniPill({ currentPage, onOpenStudio }) {
  const {
    focusActiveRun,
    focusProgress,
    pauseTimerSession,
    resumeTimerSession,
  } = useStudy();

  if (currentPage === 'focus' || !focusActiveRun || focusActiveRun.phase === 'idle') {
    return null;
  }

  const isPaused = focusActiveRun.phase === 'paused';
  const isBreak =
    focusActiveRun.phase === 'short_break' || focusActiveRun.phase === 'long_break';

  return (
    <aside
      className={`focus-floating-pill ${isBreak ? 'focus-floating-pill--break' : ''}`}
      aria-label="Active Focus Timer"
    >
      <button
        type="button"
        className="focus-floating-pill__main"
        onClick={onOpenStudio}
        title="Return to Straight *A Girl Focus Studio"
      >
        <span className="focus-floating-pill__dot" aria-hidden="true" />
        <span className="focus-floating-pill__time focus-tabular">
          {formatMMSS(focusProgress.remainingSeconds)}
        </span>
        <span className="focus-floating-pill__task">{focusActiveRun.taskTitle}</span>
      </button>

      <button
        type="button"
        className="focus-floating-pill__ctrl"
        onClick={isPaused ? resumeTimerSession : pauseTimerSession}
        aria-label={isPaused ? 'Resume timer' : 'Pause timer'}
      >
        {isPaused ? 'Resume' : 'Pause'}
      </button>
    </aside>
  );
}
