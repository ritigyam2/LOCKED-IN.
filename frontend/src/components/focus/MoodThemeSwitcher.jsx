import React from 'react';
import { FOCUS_MOODS, FOCUS_MOOD_CATALOG } from '../../../../shared/focusTimer';
import { SoundManager } from '../../utils/SoundManager';

/**
 * Character & Editorial Mood Switcher (Rory Gilmore, Elle Woods, Suits Rachel & Jessica, Midnight Ivy).
 */
export default function MoodThemeSwitcher({ activeMood = 'elle', onSelectMood }) {
  return (
    <div className="focus-mood-bar" role="group" aria-label="Study Mood Aesthetic">
      <span className="focus-mood-bar__label">Study Mood</span>
      <div className="focus-mood-pills">
        {FOCUS_MOODS.map((moodId) => {
          const mood = FOCUS_MOOD_CATALOG[moodId];
          const active = activeMood === moodId;
          return (
            <button
              key={moodId}
              type="button"
              className={`focus-mood-pill ${active ? 'focus-mood-pill--active' : ''}`}
              aria-pressed={active}
              onClick={() => {
                SoundManager.playClick();
                if (typeof onSelectMood === 'function') {
                  onSelectMood(moodId);
                }
              }}
            >
              <img
                src={mood.heroImage}
                alt={mood.name}
                className="focus-mood-pill__thumb"
              />
              <span className="focus-mood-pill__text">
                <span className="focus-mood-pill__name">{mood.name}</span>
                <span className="focus-mood-pill__sub">{mood.badge}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
