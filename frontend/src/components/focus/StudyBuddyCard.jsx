import React from 'react';
import { FOCUS_MOOD_CATALOG } from '../../../../shared/focusTimer';

/**
 * Interactive Study Companion & Co-Study Sanctuary status card.
 * Displays persona mood artwork, break stretch cues, and shortcuts to Breathing SOS & Strict Lock.
 */
export default function StudyBuddyCard({
  activeMood = 'elle',
  phase = 'idle',
  strictDefault = false,
  onToggleStrictDefault,
  onOpenStrictNow,
  onOpenBreathing,
}) {
  const moodSpec = FOCUS_MOOD_CATALOG[activeMood] || FOCUS_MOOD_CATALOG.elle;
  const isBreak = phase === 'short_break' || phase === 'long_break';
  const isRunning = phase === 'focus' || isBreak;

  const buddyPhoto = isBreak ? moodSpec.breakImage : moodSpec.heroImage;
  const buddyLine = isBreak
    ? moodSpec.buddyBreak
    : isRunning
      ? moodSpec.buddyRunning
      : moodSpec.buddyIdle;

  return (
    <div className="focus-card focus-buddy-card">
      <div className="focus-buddy-head">
        <span className="focus-live-chip">
          <span className="focus-live-chip__dot" aria-hidden="true" />
          <span>{isRunning ? 'CO-STUDY LIVE' : 'DESK READY'}</span>
        </span>
        <label className="focus-strict-toggle">
          <input
            type="checkbox"
            checked={Boolean(strictDefault)}
            onChange={(e) => onToggleStrictDefault(e.target.checked)}
          />
          <span>Auto Strict Lock</span>
        </label>
      </div>

      <div className="focus-mood-showcase focus-mood-showcase--compact">
        <div className="focus-mood-showcase__media">
          <img
            src={buddyPhoto}
            alt={`${moodSpec.name} study companion`}
            className="focus-mood-showcase__img"
          />
          <span className="focus-mood-showcase__tag">{moodSpec.badge}</span>
        </div>

        <div className="focus-mood-showcase__copy">
          <span className="section-eyebrow">Study Companion · {moodSpec.name}</span>
          <p className="focus-mood-showcase__quote">&ldquo;{moodSpec.quote}&rdquo;</p>
          <p className="focus-mood-showcase__buddy">{buddyLine}</p>

          <div className="focus-buddy-btns">
            <button
              type="button"
              className="pastel-btn"
              onClick={onOpenBreathing}
            >
              4-4-6 Breath SOS
            </button>
            {isRunning && (
              <button
                type="button"
                className="pastel-btn"
                onClick={onOpenStrictNow}
              >
                Enter Lock Shield
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
