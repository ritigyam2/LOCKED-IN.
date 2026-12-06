import React from 'react';
import { FOCUS_CATEGORY_META } from '../../../../shared/focusTimer';
import { SoundManager } from '../../utils/SoundManager';

/**
 * 1-Click Smart To-Do Queue synced from Page 1 Daily Plan units & schedule tasks.
 * Clicking any suggestion auto-configures the Pomodoro duration, cycle count, category & title.
 */
export default function SmartTaskQueue({
  suggestions = [],
  activeSuggestionId = null,
  timerLocked = false,
  onSelectSuggestion,
  onQuickStartSuggestion,
  onEditInHome,
}) {
  return (
    <div className="focus-card focus-smart-queue">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">1-Click Auto-Pomodoro</span>
          <h2 className="focus-card__title">Today&apos;s Smart Queue</h2>
        </div>
        <button type="button" className="pastel-btn" onClick={onEditInHome}>
          Edit Plan
        </button>
      </div>

      {suggestions.length === 0 ? (
        <p className="focus-empty-copy">
          Every task scheduled on Home for today is complete! Add a custom block or type a focus label directly in the timer.
        </p>
      ) : (
        <ul className="focus-queue-list">
          {suggestions.map((item) => {
            const catMeta = FOCUS_CATEGORY_META[item.category] || FOCUS_CATEGORY_META.Study;
            const isSelected = activeSuggestionId === item.suggestionId;
            return (
              <li
                key={item.suggestionId}
                className={`focus-queue-item ${isSelected ? 'focus-queue-item--selected' : ''}`}
              >
                <button
                  type="button"
                  disabled={timerLocked}
                  className="focus-queue-item__select"
                  onClick={() => {
                    SoundManager.playClick();
                    onSelectSuggestion(item);
                  }}
                  title={`Load ${item.badge} Pomodoro for ${item.taskTitle}`}
                >
                  <div className="focus-queue-item__top">
                    <span
                      className="focus-cat-dot"
                      style={{ backgroundColor: catMeta.color }}
                      aria-hidden="true"
                    />
                    <span className="focus-queue-item__title">{item.taskTitle}</span>
                  </div>
                  <div className="focus-queue-item__meta focus-tabular">
                    <span>{item.badge} Pomodoro</span>
                    <span>·</span>
                    <span>{item.category}</span>
                    <span>·</span>
                    <span>Est {item.estimatedMinutes}m</span>
                  </div>
                </button>

                {!timerLocked && (
                  <button
                    type="button"
                    className="focus-queue-start-btn"
                    onClick={() => onQuickStartSuggestion(item)}
                    aria-label={`Load and start ${item.taskTitle}`}
                    title="Load & Start immediately"
                  >
                    Start
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
