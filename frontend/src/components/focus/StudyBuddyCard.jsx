import React from 'react';
import { FOCUS_MOOD_CATALOG } from '../../../../shared/focusTimer';
import {
  MODE_METHODOLOGY,
  getContextualCompanionCopy,
} from '../../../../shared/focusStudioV2Catalog';

/**
 * Rule-Driven Character Study Companion & Mode Methodology Protocol Card.
 * Replaces generic cheerleading with genuine mode-aware behavioral rules and curated object art.
 */
export default function StudyBuddyCard({
  studyMode = 'elle',
  phase = 'idle',
  distractions = 0,
  tasksCount = 0,
  lastAccuracy = null,
  hasDeliverable = false,
  strictDefault = false,
  onToggleStrictDefault,
  onOpenStrictNow,
  onOpenBreathing,
}) {
  const moodSpec = FOCUS_MOOD_CATALOG[studyMode] || FOCUS_MOOD_CATALOG.elle;
  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isBreak = phase === 'short_break' || phase === 'long_break';
  const isRunning = phase === 'focus' || isBreak;

  const buddyPhoto = isBreak ? moodSpec.breakImage : moodSpec.secondaryImage || moodSpec.heroImage;
  const buddyLine = getContextualCompanionCopy(studyMode, {
    phase,
    distractions,
    tasksCount,
    lastAccuracy,
    hasDeliverable,
  });

  return (
    <div className="focus-card focus-buddy-card">
      <div className="focus-buddy-head">
        <span className="focus-live-chip">
          <span className="focus-live-chip__dot" aria-hidden="true" />
          <span>{isRunning ? `${methodSpec.timerName} LIVE` : methodSpec.heroStatus}</span>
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
            alt={`${moodSpec.name} workspace visual`}
            className="focus-mood-showcase__img"
          />
          <span className="focus-mood-showcase__tag">{moodSpec.badge}</span>
        </div>

        <div className="focus-mood-showcase__copy">
          <span className="section-eyebrow">
            {studyMode === 'closer' ? 'Managing Partner × Associate' : methodSpec.heroTag}
          </span>
          <p className="focus-mood-showcase__quote">&ldquo;{methodSpec.subtitle}&rdquo;</p>
          <p className="focus-mood-showcase__buddy">{buddyLine}</p>

          <div className="focus-method-chain" aria-label="Study protocol sequence">
            {methodSpec.methodSteps.map((step, idx) => (
              <React.Fragment key={step}>
                <span className="focus-method-step">{step}</span>
                {idx < methodSpec.methodSteps.length - 1 && (
                  <span className="focus-method-arrow" aria-hidden="true">→</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="focus-buddy-btns">
            <button type="button" className="pastel-btn" onClick={onOpenBreathing}>
              4-4-6 Breath SOS
            </button>
            {isRunning && (
              <button type="button" className="pastel-btn" onClick={onOpenStrictNow}>
                Enter Lock Shield
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
