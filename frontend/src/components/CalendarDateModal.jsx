import React, { useEffect, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatDateHeading } from '../data/studyData';
import { CYCLE_FLOW_OPTIONS, CYCLE_SYMPTOM_OPTIONS } from '../../../shared/validation';
import { SoundManager } from '../utils/SoundManager';
import CyclePhaseIcon from './CyclePhaseIcon';

export default function CalendarDateModal({ dateISO, cycleInfo = null, onClose }) {
  const {
    exams,
    subjects,
    calendarEvents,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    cyclePeriods,
    cycleDailyLogs,
    logPeriodStart,
    removePeriodLog,
    saveCycleDailyLog,
  } = useStudy();

  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNote, setDraftNote] = useState('');

  const [flowDraft, setFlowDraft] = useState('');
  const [symptomsDraft, setSymptomsDraft] = useState([]);
  const [cycleNoteDraft, setCycleNoteDraft] = useState('');
  const [endDateDraft, setEndDateDraft] = useState('');
  const [cycleSavedFlash, setCycleSavedFlash] = useState(false);
  const [wellnessOpen, setWellnessOpen] = useState(false);

  const loggedPeriodEntry = dateISO
    ? cyclePeriods.find((p) => p.startDate === dateISO)
    : null;
  const existingDailyCycle = dateISO ? cycleDailyLogs?.[dateISO] : null;

  useEffect(() => {
    if (!dateISO) return undefined;
    setEditingId(null);
    setNewTitle('');
    setNewNote('');
    const initFlow = existingDailyCycle?.flow || '';
    const initSyms = existingDailyCycle?.symptoms || [];
    const initNote = existingDailyCycle?.note || '';
    setFlowDraft(initFlow);
    setSymptomsDraft(initSyms);
    setCycleNoteDraft(initNote);
    setEndDateDraft(loggedPeriodEntry?.endDate || '');
    setCycleSavedFlash(false);
    setWellnessOpen(Boolean(initFlow || initSyms.length > 0 || initNote));

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        SoundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateISO, existingDailyCycle, loggedPeriodEntry?.endDate, onClose]);

  if (!dateISO) return null;

  const dayExams = exams.filter((e) => e.date === dateISO);
  const dayEvents = calendarEvents[dateISO] ?? [];

  const handleTogglePeriodStart = () => {
    if (loggedPeriodEntry) {
      removePeriodLog(dateISO);
    } else {
      logPeriodStart(dateISO, endDateDraft || null);
    }
  };

  const handleSavePeriodEnd = (nextEnd) => {
    setEndDateDraft(nextEnd);
    if (loggedPeriodEntry) {
      logPeriodStart(dateISO, nextEnd || null);
    }
  };

  const toggleSymptomChip = (sym) => {
    SoundManager.playClick();
    setCycleSavedFlash(false);
    setSymptomsDraft((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleSaveCycleDaily = (e) => {
    e.preventDefault();
    saveCycleDailyLog(dateISO, flowDraft, symptomsDraft, cycleNoteDraft);
    setCycleSavedFlash(true);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCalendarEvent(dateISO, newTitle, newNote);
    setNewTitle('');
    setNewNote('');
  };

  const startEdit = (ev) => {
    SoundManager.playClick();
    setEditingId(ev.id);
    setDraftTitle(ev.title);
    setDraftNote(ev.note || '');
  };

  const saveEdit = (evId) => {
    if (!draftTitle.trim()) return;
    updateCalendarEvent(dateISO, evId, draftTitle, draftNote);
    setEditingId(null);
  };

  return (
    <div
      className="credits-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cal-date-modal-title"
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
            <span className="section-kicker">Calendar Date Details</span>
            <h2
              id="cal-date-modal-title"
              className="section-heading"
              style={{ fontSize: '2rem', marginBottom: 0 }}
            >
              {formatDateHeading(dateISO)}
            </h2>
          </div>
          <button
            type="button"
            className="pastel-btn"
            onClick={() => {
              SoundManager.playClick();
              onClose();
            }}
            aria-label="Close date details"
          >
            Close
          </button>
        </div>

        {/* Section 1: Existing Exam Information (strictly from EXAMS + SUBJECTS) */}
        {dayExams.length > 0 && (
          <div className="date-modal-section">
            <div className="task-group-title" style={{ marginTop: 0 }}>
              Exam
            </div>
            {dayExams.map((ex) => {
              const subj = subjects.find((s) => s.id === ex.subjectId);
              return (
                <div key={ex.id} className="daily-exam-banner" style={{ marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span>
                      <strong>EXAM:</strong> {subj ? subj.name : ex.label}
                    </span>
                    {subj && (
                      <span className="mini-tag">
                        {subj.shortName} · {subj.code} · {subj.totalUnits} Units
                      </span>
                    )}
                  </div>
                  {subj && (
                    <div style={{ fontSize: '0.78rem', fontWeight: 500, marginTop: '4px', opacity: 0.9 }}>
                      {subj.track} · {subj.completedUnits} / {subj.totalUnits} units completed ({subj.percentage}%)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Section 2: Personal Important Events */}
        <div className="date-modal-section">
          <div className="task-group-title" style={{ marginTop: dayExams.length > 0 ? '14px' : 0 }}>
            Important Events
          </div>

          {dayEvents.length === 0 ? (
            <p className="section-lead" style={{ fontSize: '0.85rem', marginBottom: '12px' }}>
              No personal events logged for this date yet. Add assignments, vivas, presentations, or reminders below.
            </p>
          ) : (
            <div className="date-events-list">
              {dayEvents.map((ev) => (
                <div key={ev.id} className="date-event-card">
                  {editingId === ev.id ? (
                    <div className="unit-edit-box" style={{ marginTop: 0, width: '100%' }}>
                      <input
                        type="text"
                        className="pastel-input"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        placeholder="Event title"
                        aria-label="Edit event title"
                        autoFocus
                      />
                      <input
                        type="text"
                        className="pastel-input"
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="Short note (optional)"
                        aria-label="Edit event note"
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="pastel-btn pastel-btn--sage"
                          onClick={() => saveEdit(ev.id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="pastel-btn"
                          onClick={() => {
                            SoundManager.playClick();
                            setEditingId(null);
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ flex: 1 }}>
                        <div className="task-title">{ev.title}</div>
                        {ev.note && <p className="task-subtopics">{ev.note}</p>}
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          className="icon-action-btn"
                          onClick={() => startEdit(ev)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn"
                          onClick={() => deleteCalendarEvent(dateISO, ev.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          <form className="date-event-form" onSubmit={handleAdd}>
            <input
              type="text"
              className="pastel-input"
              placeholder="Event title (e.g. Project report submission, Viva)..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              aria-label="New event title"
            />
            <input
              type="text"
              className="pastel-input"
              placeholder="Short note (optional)"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              aria-label="Short note"
            />
            <button type="submit" className="pastel-btn pastel-btn--sage">
              Add Event
            </button>
          </form>
        </div>

        {/* Section 3: Cycle & Wellness Log */}
        <div className="date-modal-section cycle-modal-section">
          <div className="cycle-modal-section__head">
            <div className="task-group-title" style={{ marginTop: 0, marginBottom: 0 }}>
              Cycle &amp; Wellness Log
            </div>
            {cycleInfo ? (
              <span className={`cycle-phase-pill cycle-phase-pill--${cycleInfo.phase}`}>
                <CyclePhaseIcon
                  phase={cycleInfo.phase}
                  size={12}
                  predicted={cycleInfo.isPredictedCycle}
                />
                <span>
                  Cycle Day {cycleInfo.cycleDay} · {cycleInfo.phaseLabel}
                  {cycleInfo.phaseStart ? ' (Phase Start)' : ''}
                  {cycleInfo.isPredictedCycle ? ' · Predicted' : ''}
                </span>
              </span>
            ) : (
              <span className="mini-tag">Not inside a tracked cycle</span>
            )}
          </div>

          <div className="cycle-period-toggle-row">
            <button
              type="button"
              className={`cycle-pill-btn ${loggedPeriodEntry ? 'cycle-pill-btn--rose-active' : ''}`}
              onClick={handleTogglePeriodStart}
            >
              {loggedPeriodEntry ? 'Period Start Logged ✓ (Unlog)' : 'Mark as Period Start'}
            </button>

            <button
              type="button"
              className={`cycle-pill-btn ${wellnessOpen ? 'cycle-pill-btn--active' : ''}`}
              onClick={() => {
                SoundManager.playClick();
                setWellnessOpen((prev) => !prev);
              }}
              aria-expanded={wellnessOpen}
            >
              {wellnessOpen ? 'Hide Flow & Symptoms −' : 'Log Flow & Symptoms +'}
            </button>

            {loggedPeriodEntry && (
              <label className="cycle-inline-enddate">
                <span>End Date (optional):</span>
                <input
                  type="date"
                  className="pastel-input pastel-date-pill"
                  min={dateISO}
                  value={endDateDraft}
                  onChange={(e) => handleSavePeriodEnd(e.target.value)}
                  aria-label="Period end date"
                />
              </label>
            )}
          </div>

          {wellnessOpen && (
            <form onSubmit={handleSaveCycleDaily} className="cycle-daily-form cycle-wellness-drawer">
              <div>
                <div className="cycle-sub-label">Flow Level</div>
                <div className="cycle-chip-group">
                  {CYCLE_FLOW_OPTIONS.map((f) => {
                    const active = flowDraft === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        className={`cycle-chip ${active ? 'cycle-chip--active' : ''}`}
                        onClick={() => {
                          SoundManager.playClick();
                          setCycleSavedFlash(false);
                          setFlowDraft(active ? '' : f);
                        }}
                        aria-pressed={active}
                      >
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="cycle-sub-label">Symptoms &amp; Mood</div>
                <div className="cycle-chip-group">
                  {CYCLE_SYMPTOM_OPTIONS.map((sym) => {
                    const active = symptomsDraft.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        className={`cycle-chip cycle-chip--sage ${active ? 'cycle-chip--sage-active' : ''}`}
                        onClick={() => toggleSymptomChip(sym)}
                        aria-pressed={active}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="text"
                  className="pastel-input"
                  style={{ flex: 1, minWidth: '180px' }}
                  placeholder="Cycle note (cramps intensity, sleep, meds, energy)..."
                  value={cycleNoteDraft}
                  onChange={(e) => {
                    setCycleSavedFlash(false);
                    setCycleNoteDraft(e.target.value);
                  }}
                  aria-label="Cycle daily note"
                />
                <button type="submit" className="pastel-btn pastel-btn--sage">
                  Save Wellness Log
                </button>
                {cycleSavedFlash && (
                  <span className="mini-tag mini-tag--sage">Saved</span>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
