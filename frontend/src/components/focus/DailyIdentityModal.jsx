import React from 'react';
import { DAILY_IDENTITY_CHOICES } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

/**
 * First-of-Day Optional Identity Ritual (Section 13):
 * "WHO DO YOU NEED TO BE TODAY?"
 */
export default function DailyIdentityModal({
  isOpen,
  lastMode = 'elle',
  onChooseMode,
  onKeepLast,
  onDismissToday,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="cal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Identity Ritual"
    >
      <div className="focus-identity-modal">
        <span className="section-eyebrow">Daily Check-In · Different Moods. Same Standard.</span>
        <h2 className="focus-identity-modal__title">WHO DO YOU NEED TO BE TODAY?</h2>

        <div className="focus-identity-grid">
          {DAILY_IDENTITY_CHOICES.map((choice) => {
            const isLast = choice.id === lastMode;
            return (
              <button
                key={choice.id}
                type="button"
                className={`focus-identity-card ${isLast ? 'focus-identity-card--last' : ''}`}
                onClick={() => {
                  SoundManager.playClick();
                  onChooseMode(choice.id);
                }}
              >
                <strong>{choice.name}</strong>
                <span>{choice.line}</span>
              </button>
            );
          })}
        </div>

        <div className="focus-identity-footer">
          <button
            type="button"
            className="focus-secondary-btn"
            onClick={() => {
              SoundManager.playClick();
              onKeepLast();
            }}
          >
            Keep last mode
          </button>
          <button
            type="button"
            className="focus-ghost-btn"
            onClick={() => {
              SoundManager.playClick();
              onDismissToday();
            }}
          >
            Don&apos;t ask again today
          </button>
        </div>
      </div>
    </div>
  );
}
