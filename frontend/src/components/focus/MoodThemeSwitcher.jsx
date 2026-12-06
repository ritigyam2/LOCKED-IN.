import React from 'react';
import {
  PRIMARY_SELECTOR_CARDS,
  SUITS_SUBMODES,
} from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

/**
 * Focus Studio V2 Selector:
 * 3 Primary Character Identities (Rory, Elle, Rachel & Jessica) + Integrated Submode Strip
 * + Independent "Midnight Ivy" Late-Night Environment Modifier.
 */
export default function MoodThemeSwitcher({
  studyMode = 'elle',
  environmentMode = 'default',
  onSelectMood,
  onToggleEnvironment,
}) {
  const isSuitsGroupActive =
    studyMode === 'rachel' || studyMode === 'jessica' || studyMode === 'closer';
  const isMidnight = environmentMode === 'midnight-ivy';

  return (
    <div className="focus-mood-bar" role="group" aria-label="Study Mode and Environment">
      <div className="focus-mood-bar__top-row">
        <span className="focus-mood-bar__label">Study Mode</span>
        <button
          type="button"
          role="switch"
          aria-checked={isMidnight}
          className={`focus-env-toggle ${isMidnight ? 'focus-env-toggle--on' : ''}`}
          onClick={() => {
            SoundManager.playClick();
            onToggleEnvironment &&
              onToggleEnvironment(isMidnight ? 'default' : 'midnight-ivy');
          }}
          title="Environmental modifier: dims lighting into quiet after-hours focus without changing method"
        >
          <img
            src="/assets/focus/moods/ivy-noir.jpg"
            alt=""
            aria-hidden="true"
            className="focus-env-toggle__thumb"
          />
          <span className="focus-env-toggle__copy">
            <strong>Midnight Ivy</strong>
            <span>{isMidnight ? 'Late Night Active' : 'Environment Modifier'}</span>
          </span>
        </button>
      </div>

      <div className="focus-mood-pills">
        {PRIMARY_SELECTOR_CARDS.map((card) => {
          const active = card.modes ? isSuitsGroupActive : studyMode === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`focus-mood-pill ${active ? 'focus-mood-pill--active' : ''}`}
              aria-pressed={active}
              onClick={() => {
                SoundManager.playClick();
                if (!onSelectMood) return;
                if (card.modes) {
                  if (!isSuitsGroupActive) onSelectMood(card.defaultMode || 'closer');
                } else {
                  onSelectMood(card.id);
                }
              }}
            >
              <img src={card.thumb} alt={card.title} className="focus-mood-pill__thumb" />
              <span className="focus-mood-pill__text">
                <span className="focus-mood-pill__name">
                  {card.title} <small className="focus-mood-pill__tag">· {card.badge}</small>
                </span>
                <span className="focus-mood-pill__sub">{card.sub}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Integrated Segmented Control when Rachel & Jessica is active */}
      {isSuitsGroupActive && (
        <div
          className="focus-suits-subbar"
          role="radiogroup"
          aria-label="Rachel, Jessica, or Closer Strategy Split"
        >
          <span className="focus-suits-subbar__eyebrow">Suits Discipline:</span>
          <div className="focus-suits-segmented">
            {SUITS_SUBMODES.map((sub) => {
              const selected = studyMode === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`focus-suits-seg-btn ${
                    selected ? 'focus-suits-seg-btn--active' : ''
                  }`}
                  onClick={() => {
                    SoundManager.playClick();
                    onSelectMood && onSelectMood(sub.id);
                  }}
                >
                  <strong>{sub.label}</strong>
                  <span>{sub.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
