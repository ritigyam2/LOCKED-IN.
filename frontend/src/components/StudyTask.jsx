import React from 'react';
import { formatMinutes } from '../data/studyData';

export default function StudyTask({
  title,
  subtopics,
  durationMinutes,
  completed,
  onToggle,
  badge,
  onDelete,
}) {
  return (
    <div className={`task-row ${completed ? 'task-row--done' : ''} ${badge ? 'task-row--unit' : ''}`}>
      <button
        type="button"
        onClick={onToggle}
        className={`custom-check ${completed ? 'custom-check--checked' : ''}`}
        role="checkbox"
        aria-checked={completed}
        aria-label={`Mark ${title} as ${completed ? 'incomplete' : 'completed'}`}
      >
        {completed && (
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3.2 8.5L6.5 11.8L12.8 4.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      <div className="task-content" onClick={onToggle} style={{ cursor: 'pointer' }}>
        <div className="task-main-line">
          <span className="task-title">
            {badge ? `${badge} — ` : ''}
            {title}
          </span>
          {durationMinutes > 0 && (
            <span className="task-duration">{formatMinutes(durationMinutes)}</span>
          )}
        </div>
        {subtopics && <p className="task-subtopics">{subtopics}</p>}
      </div>

      {onDelete && (
        <button
          type="button"
          className="icon-action-btn"
          onClick={onDelete}
          aria-label={`Remove ${title}`}
        >
          Remove
        </button>
      )}
    </div>
  );
}
