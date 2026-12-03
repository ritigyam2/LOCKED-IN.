import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { SoundManager } from '../utils/SoundManager';
import CalendarDateModal from './CalendarDateModal';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function SparkleSvg({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M32 4 C33 22 42 31 60 32 C42 33 33 42 32 60 C31 42 22 33 4 32 C22 31 31 22 32 4 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="rgba(255,255,255,0.55)"
      />
    </svg>
  );
}

export default function Calendar() {
  const { todayISO, selectedDate, setSelectedDate, exams, dailyPlans, calendarEvents } = useStudy();
  const [modalDateISO, setModalDateISO] = useState(null);

  // Initialize calendar month from today's actual month & year (or selectedDate)
  const initialDate = new Date(todayISO + 'T00:00:00');
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-indexed

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
  });

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    SoundManager.playClick();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    SoundManager.playClick();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso });
  }

  return (
    <section className="editorial-section editorial-section--cream" aria-label="Interactive Study Calendar">
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span className="section-kicker">Monthly Overview</span>
          <h2 className="section-heading">
            Study Calendar <span className="section-script-accent">schedule</span>
          </h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
          <div className="scrapbook-frame scrapbook-frame--tilt-right" style={{ width: '88px', padding: '6px' }}>
            <img src="/assets/icons/butterfly.jfif" alt="Pink watercolor butterfly sticker" />
          </div>
          <button
            type="button"
            className="pastel-btn pastel-btn--sage"
            onClick={() => {
              SoundManager.playClick();
              const t = new Date(todayISO + 'T00:00:00');
              setViewYear(t.getFullYear());
              setViewMonth(t.getMonth());
              setSelectedDate(todayISO);
            }}
          >
            Jump to Today
          </button>
        </div>
      </div>

      <div className="calendar-wrapper">
        {/* Pastel watercolor blobs & bubbles matching CALENDER/pink calendar ctto.jfif */}
        <div className="cal-blob cal-blob--top-left" aria-hidden="true" />
        <div className="cal-blob cal-blob--wave-mid" aria-hidden="true" />
        <div className="cal-blob cal-blob--bottom-right" aria-hidden="true" />

        <SparkleSvg className="cal-sparkle cal-sparkle--tr" />
        <SparkleSvg className="cal-sparkle cal-sparkle--ml" />
        <SparkleSvg className="cal-sparkle cal-sparkle--bc" />

        <div className="cal-header">
          <button
            type="button"
            className="cal-nav-btn"
            onClick={handlePrevMonth}
            aria-label="Previous month"
          >
            &lsaquo;
          </button>

          <div className="cal-title-group">
            <div className="cal-year">{viewYear}</div>
            <h3 className="cal-month">{monthName}</h3>
          </div>

          <button
            type="button"
            className="cal-nav-btn"
            onClick={handleNextMonth}
            aria-label="Next month"
          >
            &rsaquo;
          </button>
        </div>

        <div className="cal-weekdays">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="cal-weekday">
              {wd}
            </div>
          ))}
        </div>

        <div className="cal-grid">
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="cal-day-cell cal-day-cell--empty" />;
            }

            const isToday = cell.iso === todayISO;
            const exam = exams.find((e) => e.date === cell.iso);
            const hasPlan = Boolean(dailyPlans[cell.iso]);
            const dayEvents = calendarEvents[cell.iso] ?? [];
            const hasEvents = dayEvents.length > 0;
            const isSelected = cell.iso === selectedDate;

            const classes = [
              'cal-day-cell',
              isToday ? 'cal-day-cell--today' : '',
              exam ? 'cal-day-cell--exam' : '',
              isSelected ? 'cal-day-cell--selected' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={cell.iso}
                type="button"
                className={classes}
                onClick={() => {
                  SoundManager.playClick();
                  setSelectedDate(cell.iso);
                  setModalDateISO(cell.iso);
                }}
                aria-label={`${cell.iso}${isToday ? ', Today' : ''}${exam ? `, ${exam.label}` : ''}${hasEvents ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`}
                aria-pressed={isSelected}
              >
                {hasEvents && <span className="cal-event-dot" aria-hidden="true" title="Personal event logged" />}
                <span className="cal-day-num">{cell.day}</span>
                {exam && <span className="cal-exam-tag">EXAM</span>}
                {isToday && !exam && <span className="cal-today-tag">TODAY</span>}
                {!exam && !isToday && hasPlan && <span className="cal-plan-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="cal-legend">
          <span className="cal-legend-item">
            <span className="legend-swatch legend-swatch--today" aria-hidden="true" />
            Today
          </span>
          <span className="cal-legend-item">
            <span className="legend-swatch legend-swatch--exam" aria-hidden="true" />
            Exam Date
          </span>
          <span className="cal-legend-item">
            <span className="legend-swatch legend-swatch--plan" aria-hidden="true" />
            Scheduled Study Plan
          </span>
          <span className="cal-legend-item">
            <span className="legend-swatch legend-swatch--event" aria-hidden="true" />
            Personal Event
          </span>
        </div>
      </div>

      <CalendarDateModal
        dateISO={modalDateISO}
        onClose={() => setModalDateISO(null)}
      />
    </section>
  );
}
