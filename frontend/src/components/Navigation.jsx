import React from 'react';
import { useStudy } from '../context/StudyContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'focus', label: 'Focus Studio' },
  { id: 'subjects', label: 'Subject Progress' },
  { id: 'plan', label: 'End-Sem Plan' },
  { id: 'selfcare', label: 'Self-Care' },
];

export default function Navigation({ currentPage, onNavigate }) {
  const { overallProgress, soundEnabled, toggleSound } = useStudy();

  return (
    <header className="top-nav">
      <button
        type="button"
        className="brand-mark"
        onClick={() => onNavigate('home')}
        aria-label="Go to LOCKED IN Home"
      >
        <span className="brand-mark__script">Locked In.</span>
        <span className="brand-mark__sub">End-Sem 2026</span>
      </button>

      <nav className="nav-links" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`nav-pill ${active ? 'nav-pill--active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="nav-right-cluster">
        <div className="nav-progress-chip" title="Live overall syllabus completion">
          <span className="nav-progress-dot" aria-hidden="true" />
          <span className="nav-progress-full">
            {overallProgress.completed} / {overallProgress.total} Units · {overallProgress.percentage}%
          </span>
          <span className="nav-progress-compact">
            {overallProgress.completed}/{overallProgress.total} · {overallProgress.percentage}%
          </span>
        </div>

        <button
          type="button"
          className={`sound-toggle-btn ${soundEnabled ? '' : 'sound-toggle-btn--muted'}`}
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute UI sounds' : 'Unmute UI sounds'}
          title={soundEnabled ? 'UI sounds: On' : 'UI sounds: Off'}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {soundEnabled ? (
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            ) : (
              <line x1="22" y1="9" x2="16" y2="15" />
            )}
          </svg>
          <span>{soundEnabled ? 'Sound' : 'Muted'}</span>
        </button>
      </div>
    </header>
  );
}
