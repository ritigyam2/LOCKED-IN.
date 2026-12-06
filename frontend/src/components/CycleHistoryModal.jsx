import React, { useEffect, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatShortDateWithYear } from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';
import CyclePhaseIcon from './CyclePhaseIcon';

export default function CycleHistoryModal({ isOpen, onClose, onJumpToDate }) {
  const {
    todayISO,
    cyclePeriods,
    cycleSettings,
    cycleSummary,
    logPeriodStart,
    removePeriodLog,
    updateCycleSettings,
  } = useStudy();

  const [quickStart, setQuickStart] = useState(todayISO);
  const [quickEnd, setQuickEnd] = useState('');
  const [cycleLenDraft, setCycleLenDraft] = useState(String(cycleSettings.cycleLengthDays));
  const [periodLenDraft, setPeriodLenDraft] = useState(String(cycleSettings.periodLengthDays));

  useEffect(() => {
    if (!isOpen) return undefined;
    setCycleLenDraft(String(cycleSettings.cycleLengthDays));
    setPeriodLenDraft(String(cycleSettings.periodLengthDays));
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        SoundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, cycleSettings.cycleLengthDays, cycleSettings.periodLengthDays, onClose]);

  if (!isOpen) return null;

  const { stats, next3Periods } = cycleSummary;

  const handleQuickLog = (e) => {
    e.preventDefault();
    if (!quickStart) return;
    logPeriodStart(quickStart, quickEnd || null);
    setQuickEnd('');
  };

  const handleSettingsSave = (e) => {
    e.preventDefault();
    const c = Math.max(18, Math.min(60, Number(cycleLenDraft) || 28));
    const p = Math.max(1, Math.min(14, Number(periodLenDraft) || 5));
    updateCycleSettings({ cycleLengthDays: c, periodLengthDays: p });
  };

  const reversedLogs = [...cyclePeriods].reverse();

  return (
    <div
      className="credits-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cycle-history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          SoundManager.playClick();
          onClose();
        }
      }}
    >
      <div className="credits-modal date-modal">
        <div className="credits-modal__header">
          <div>
            <span className="section-kicker">Cycle Tracker · History &amp; Predictions</span>
            <h2
              id="cycle-history-title"
              className="section-heading"
              style={{ fontSize: '2rem', marginBottom: 0 }}
            >
              Cycle Insights <span className="section-script-accent" style={{ fontSize: '2.1rem' }}>rhythm</span>
            </h2>
          </div>
          <button
            type="button"
            className="pastel-btn"
            onClick={() => {
              SoundManager.playClick();
              onClose();
            }}
          >
            Close
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="cycle-modal-stats">
          <div className="summary-stat">
            <div className="summary-stat__label">Cycle Length</div>
            <div className="summary-stat__val">{stats.effectiveCycleLength} Days</div>
            <div className="cycle-stat-sub">
              {stats.isAdaptiveAverage ? 'Auto rolling avg' : 'Configured default'}
            </div>
          </div>
          <div className="summary-stat">
            <div className="summary-stat__label">Period Length</div>
            <div className="summary-stat__val">{stats.effectivePeriodLength} Days</div>
            <div className="cycle-stat-sub">Flow window</div>
          </div>
          <div className="summary-stat">
            <div className="summary-stat__label">Logged Cycles</div>
            <div className="summary-stat__val">{cyclePeriods.length}</div>
            <div className="cycle-stat-sub">
              {stats.observedIntervals.length > 0
                ? `${stats.observedIntervals.length} observed gap${stats.observedIntervals.length > 1 ? 's' : ''}`
                : 'Log 2+ starts for avg'}
            </div>
          </div>
        </div>

        {/* Upcoming Predicted Periods */}
        {next3Periods.length > 0 && (
          <div className="date-modal-section">
            <div className="task-group-title" style={{ marginTop: 0 }}>
              Predicted Next Period Starts
            </div>
            <div className="roadmap-unit-pill-list">
              {next3Periods.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  className="cycle-pred-chip"
                  onClick={() => {
                    SoundManager.playClick();
                    onJumpToDate(d);
                    onClose();
                  }}
                >
                  <CyclePhaseIcon phase="menstrual" size={12} predicted />
                  <span>
                    #{idx + 1}: <strong>{formatShortDateWithYear(d)}</strong>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Log Form */}
        <div className="date-modal-section">
          <div className="task-group-title">Log a Period Start Date</div>
          <form className="cycle-settings-row" onSubmit={handleQuickLog}>
            <label className="cycle-field-label">
              <span>Start Date</span>
              <input
                type="date"
                className="pastel-input pastel-date-pill"
                value={quickStart}
                onChange={(e) => setQuickStart(e.target.value)}
                required
              />
            </label>
            <label className="cycle-field-label">
              <span>End Date (Optional)</span>
              <input
                type="date"
                className="pastel-input pastel-date-pill"
                value={quickEnd}
                min={quickStart}
                onChange={(e) => setQuickEnd(e.target.value)}
              />
            </label>
            <button type="submit" className="pastel-btn">
              Log Period Start
            </button>
          </form>
        </div>

        {/* Settings */}
        <div className="date-modal-section">
          <div className="task-group-title">Prediction Settings</div>
          <form className="cycle-settings-box" onSubmit={handleSettingsSave}>
            <div className="cycle-settings-row">
              <label className="cycle-field-label">
                <span>Default Cycle (days)</span>
                <input
                  type="number"
                  min="18"
                  max="60"
                  className="pastel-input pastel-input--sm"
                  value={cycleLenDraft}
                  onChange={(e) => setCycleLenDraft(e.target.value)}
                />
              </label>
              <label className="cycle-field-label">
                <span>Default Period (days)</span>
                <input
                  type="number"
                  min="1"
                  max="14"
                  className="pastel-input pastel-input--sm"
                  value={periodLenDraft}
                  onChange={(e) => setPeriodLenDraft(e.target.value)}
                />
              </label>
              <button type="submit" className="pastel-btn pastel-btn--sage">
                Save Lengths
              </button>
            </div>

            <div className="cycle-toggles-row">
              <label className="cycle-check-label">
                <input
                  type="checkbox"
                  checked={cycleSettings.autoCalculateCycleLength}
                  onChange={(e) =>
                    updateCycleSettings({ autoCalculateCycleLength: e.target.checked })
                  }
                />
                <span>Auto-adapt cycle length from logged history</span>
              </label>
              <label className="cycle-check-label">
                <input
                  type="checkbox"
                  checked={cycleSettings.showOnCalendar}
                  onChange={(e) => updateCycleSettings({ showOnCalendar: e.target.checked })}
                />
                <span>Show phase symbols on Calendar</span>
              </label>
            </div>
          </form>
        </div>

        {/* Logged History List */}
        <div className="date-modal-section">
          <div className="task-group-title">Logged Period History</div>
          {reversedLogs.length === 0 ? (
            <p className="section-lead" style={{ fontSize: '0.84rem' }}>
              No period start dates logged yet. Click any date on the calendar or use the form above to record Day 1.
            </p>
          ) : (
            <div className="date-events-list">
              {reversedLogs.map((entry) => {
                const gapObj = stats.observedIntervals.find((iv) => iv.from === entry.startDate);
                return (
                  <div key={entry.startDate} className="date-event-card">
                    <div>
                      <div className="task-title" style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <CyclePhaseIcon phase="menstrual" size={13} />
                        <span>Started {formatShortDateWithYear(entry.startDate)}</span>
                      </div>
                      <p className="task-subtopics">
                        {entry.endDate
                          ? `Ended ${formatShortDateWithYear(entry.endDate)}`
                          : `Default ${stats.effectivePeriodLength}-day period`}
                        {gapObj ? ` · Cycle lasted ${gapObj.days} days` : ''}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => {
                          SoundManager.playClick();
                          onJumpToDate(entry.startDate);
                          onClose();
                        }}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => removePeriodLog(entry.startDate)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
