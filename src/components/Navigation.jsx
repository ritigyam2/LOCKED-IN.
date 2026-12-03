import React from 'react';
import { useStudy } from '../context/StudyContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'subjects', label: 'Subject Progress' },
  { id: 'plan', label: 'End-Sem Plan' },
  { id: 'selfcare', label: 'Self-Care' },
];

export default function Navigation({ currentPage, onNavigate }) {
  const { overallProgress } = useStudy();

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

      <div className="nav-progress-chip" title="Live overall syllabus completion">
        <span className="nav-progress-dot" aria-hidden="true" />
        <span>
          {overallProgress.completed} / {overallProgress.total} Units · {overallProgress.percentage}%
        </span>
      </div>
    </header>
  );
}
