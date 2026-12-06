import React, { useMemo, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatShortDate } from '../data/studyData';
import { buildCycleDayMap } from '../../../shared/cycleTracker';
import { SoundManager } from '../utils/SoundManager';
import CalendarDateModal from './CalendarDateModal';
import CycleHistoryModal from './CycleHistoryModal';
import CyclePhaseIcon from './CyclePhaseIcon';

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
  const {
    todayISO,
    selectedDate,
    setSelectedDate,
    exams,
    dailyPlans,
    calendarEvents,
    cyclePeriods,
    cycleDailyLogs,
    cycleSettings,
    cycleSummary,
    updateCycleSettings,
  } = useStudy();
  const [modalDateISO, setModalDateISO] = useState(null);
  const [cycleHistoryOpen, setCycleHistoryOpen] = useState(false);

  // Initialize calendar month from today's actual month & year (or selectedDate)
  const initialDate = new Date(todayISO + 'T00:00:00');
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-indexed

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
  });

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const monthStartISO = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
  const monthEndISO = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

  const { dayMap: cycleDayMap } = useMemo(
    () =>
      buildCycleDayMap({
        periodLogs: cyclePeriods,
        settings: cycleSettings,
        rangeStartISO: monthStartISO,
        rangeEndISO: monthEndISO,
      }),
    [cyclePeriods, cycleSettings, monthStartISO, monthEndISO]
  );

  const showCycle = cycleSettings.showOnCalendar !== false;

  const jumpToISO = (iso) => {
    const dt = new Date(iso + 'T00:00:00');
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedDate(iso);
  };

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
    <section className="editorial-section editorial-section--cream" aria-label="Interactive Study & Cycle Calendar">
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span className="section-kicker">Monthly Overview</span>
          <h2 className="section-heading">
            Study Calendar <span className="section-script-accent">schedule</span>
          </h2>
        </div>

        <button
          type="button"
          className="pastel-btn pastel-btn--sage"
          onClick={() => {
            SoundManager.playClick();
            jumpToISO(todayISO);
          }}
        >
          Jump to Today
        </button>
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
            const cycleInfo = showCycle ? cycleDayMap[cell.iso] : null;
            const dailyCycleLog = cycleDailyLogs?.[cell.iso];
            const hasCycleNotes = Boolean(
              dailyCycleLog &&
                (dailyCycleLog.flow ||
                  (dailyCycleLog.symptoms && dailyCycleLog.symptoms.length > 0) ||
                  dailyCycleLog.note)
            );

            const classes = [
              'cal-day-cell',
              isToday ? 'cal-day-cell--today' : '',
              exam ? 'cal-day-cell--exam' : '',
              cycleInfo?.isPeriodLogged ? 'cal-day-cell--period-logged' : '',
              cycleInfo?.isPeriodPredicted ? 'cal-day-cell--period-predicted' : '',
              cycleInfo?.isOvulationPeak && !exam ? 'cal-day-cell--ovul-peak' : '',
              isSelected ? 'cal-day-cell--selected' : '',
            ]
              .filter(Boolean)
              .join(' ');

            const phaseStartLabel = cycleInfo?.phaseStart
              ? `${cycleInfo.phaseLabel} Start${cycleInfo.isPredictedCycle ? ' (Predicted)' : ''}`
              : '';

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
                aria-label={`${cell.iso}${isToday ? ', Today' : ''}${exam ? `, ${exam.label}` : ''}${phaseStartLabel ? `, ${phaseStartLabel}` : ''}${cycleInfo?.isPeriodLogged ? ', Period logged' : cycleInfo?.isPeriodPredicted ? ', Period predicted' : ''}${hasEvents ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`}
                aria-pressed={isSelected}
                title={phaseStartLabel || (cycleInfo ? `${cycleInfo.phaseLabel} · Cycle Day ${cycleInfo.cycleDay}` : undefined)}
              >
                {cycleInfo?.phaseStart && (
                  <span
                    className={`cal-phase-badge cal-phase-badge--${cycleInfo.phaseStart}`}
                    aria-hidden="true"
                  >
                    <CyclePhaseIcon
                      phase={cycleInfo.phaseStart}
                      size={10}
                      predicted={cycleInfo.isPredictedCycle}
                    />
                  </span>
                )}
                {hasEvents && (
                  <span className="cal-event-dot" aria-hidden="true" title="Personal event logged" />
                )}
                {showCycle && hasCycleNotes && (
                  <span className="cal-cycle-log-dot" aria-hidden="true" title="Flow/symptoms logged" />
                )}

                <span className="cal-day-num">{cell.day}</span>
                {isToday && exam && <span className="cal-exam-tag">TODAY · EXAM</span>}
                {!isToday && exam && <span className="cal-exam-tag">EXAM</span>}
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

        {showCycle && (
          <div className="cal-cycle-legend-bar" aria-label="Cycle phase start symbols">
            <span className="cal-cycle-legend-item">
              <CyclePhaseIcon phase="menstrual" size={11} />
              <span>Period Start</span>
            </span>
            <span className="cal-cycle-legend-sep" aria-hidden="true">·</span>
            <span className="cal-cycle-legend-item">
              <CyclePhaseIcon phase="follicular" size={11} />
              <span>Follicular</span>
            </span>
            <span className="cal-cycle-legend-sep" aria-hidden="true">·</span>
            <span className="cal-cycle-legend-item">
              <CyclePhaseIcon phase="ovulation" size={11} />
              <span>Ovulation</span>
            </span>
            <span className="cal-cycle-legend-sep" aria-hidden="true">·</span>
            <span className="cal-cycle-legend-item">
              <CyclePhaseIcon phase="luteal" size={11} />
              <span>Luteal</span>
            </span>
            <span className="cal-cycle-legend-sep" aria-hidden="true">·</span>
            <span className="cal-cycle-legend-item">
              <span className="legend-swatch legend-swatch--period-pred" aria-hidden="true" />
              <span>Predicted Tint</span>
            </span>
          </div>
        )}
      </div>

      {/* Editorial Cycle Rhythm Card */}
      <div className="cycle-rhythm-card" aria-label="Cycle rhythm summary and study pacing guidance">
        <div className="cycle-rhythm-card__header">
          <div>
            <span className="section-kicker" style={{ marginBottom: '2px' }}>
              Wellness &amp; Pacing
            </span>
            <h3 className="cycle-rhythm-card__title">
              Cycle Rhythm <span className="section-script-accent" style={{ fontSize: '1.85rem' }}>bloom</span>
            </h3>
          </div>

          <div className="cycle-rhythm-card__actions">
            <button
              type="button"
              className="cycle-pill-btn"
              onClick={() => {
                SoundManager.playClick();
                setCycleHistoryOpen(true);
              }}
            >
              History &amp; Settings
            </button>
            <button
              type="button"
              className={`cycle-pill-btn ${showCycle ? 'cycle-pill-btn--active' : ''}`}
              onClick={() => updateCycleSettings({ showOnCalendar: !showCycle })}
              aria-pressed={showCycle}
            >
              {showCycle ? 'Overlay: On' : 'Overlay: Off'}
            </button>
          </div>
        </div>

        {/* 4-Phase Proportional Pastel Progress Ribbon */}
        {(() => {
          const totalL = cycleSummary.stats.effectiveCycleLength || 28;
          const pLen = cycleSummary.stats.effectivePeriodLength || 5;
          const lutLen = cycleSummary.stats.lutealLength || 14;
          const ovulLen = 4;
          const folLen = Math.max(2, totalL - pLen - ovulLen - lutLen + 1);
          const sumSeg = pLen + folLen + ovulLen + lutLen;
          const segMenstrual = (pLen / sumSeg) * 100;
          const segFollicular = (folLen / sumSeg) * 100;
          const segOvulation = (ovulLen / sumSeg) * 100;
          const segLuteal = Math.max(8, 100 - segMenstrual - segFollicular - segOvulation);
          const todayDay = cycleSummary.todayInfo?.cycleDay;
          const markerPct = todayDay
            ? Math.min(97, Math.max(3, ((todayDay - 0.5) / totalL) * 100))
            : null;

          return (
            <div className="cycle-ribbon-wrap" aria-label="Four-phase cycle progress ribbon">
              <div className="cycle-ribbon-track">
                <div className="cycle-ribbon-seg cycle-ribbon-seg--menstrual" style={{ width: `${segMenstrual}%` }} title="Menstrual Phase" />
                <div className="cycle-ribbon-seg cycle-ribbon-seg--follicular" style={{ width: `${segFollicular}%` }} title="Follicular Phase" />
                <div className="cycle-ribbon-seg cycle-ribbon-seg--ovulation" style={{ width: `${segOvulation}%` }} title="Ovulation Window" />
                <div className="cycle-ribbon-seg cycle-ribbon-seg--luteal" style={{ width: `${segLuteal}%` }} title="Luteal Phase" />
                {markerPct !== null && (
                  <span
                    className="cycle-ribbon-marker"
                    style={{ left: `${markerPct}%` }}
                    title={`Today · Cycle Day ${todayDay}`}
                  />
                )}
              </div>
              <div className="cycle-ribbon-labels">
                <span>Menstrual</span>
                <span>Follicular</span>
                <span>Ovulation</span>
                <span>Luteal</span>
              </div>
            </div>
          );
        })()}

        {cycleSummary.hasLogs ? (
          <>
            <div className="cycle-rhythm-metrics">
              <div className="cycle-metric-pill">
                <span className="cycle-metric-icon">
                  <CyclePhaseIcon phase={cycleSummary.todayInfo?.phase || 'follicular'} size={15} />
                </span>
                <div>
                  <div className="summary-stat__label">Current Cycle State</div>
                  <div className="cycle-strip-val">
                    {cycleSummary.todayInfo
                      ? `Cycle Day ${cycleSummary.todayInfo.cycleDay} · ${cycleSummary.todayInfo.phaseLabel}`
                      : `Cycle Ready (${cycleSummary.stats.effectiveCycleLength}d Avg)`}
                  </div>
                </div>
              </div>

              <div className="cycle-metric-pill cycle-metric-pill--sage">
                <span className="cycle-metric-icon">
                  <CyclePhaseIcon phase="menstrual" size={14} predicted />
                </span>
                <div>
                  <div className="summary-stat__label">Next Predicted Period</div>
                  <div className="cycle-strip-val">
                    {cycleSummary.daysUntilNextPeriod === 0
                      ? `Expected Today (${formatShortDate(cycleSummary.nextPeriodDate)})`
                      : `In ${cycleSummary.daysUntilNextPeriod} Days · ${formatShortDate(cycleSummary.nextPeriodDate)}`}
                  </div>
                </div>
              </div>
            </div>

            <p className="cycle-rhythm-tip">
              <span>{cycleSummary.stats.effectiveCycleLength}d cycle · {cycleSummary.stats.effectivePeriodLength}d flow:</span>{' '}
              <em>{cycleSummary.studyTip}</em>
            </p>
          </>
        ) : (
          <div className="cycle-rhythm-empty">
            <p className="section-lead" style={{ fontSize: '0.86rem', fontStyle: 'italic' }}>
              {cycleSummary.studyTip}
            </p>
            <button
              type="button"
              className="pastel-btn"
              onClick={() => {
                SoundManager.playClick();
                setCycleHistoryOpen(true);
              }}
            >
              Log Latest Period Start
            </button>
          </div>
        )}
      </div>

      <CalendarDateModal
        dateISO={modalDateISO}
        cycleInfo={modalDateISO ? cycleDayMap[modalDateISO] : null}
        onClose={() => setModalDateISO(null)}
      />

      <CycleHistoryModal
        isOpen={cycleHistoryOpen}
        onClose={() => setCycleHistoryOpen(false)}
        onJumpToDate={jumpToISO}
      />
    </section>
  );
}
