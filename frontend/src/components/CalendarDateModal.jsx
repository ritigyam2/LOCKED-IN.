import React, { useEffect, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatDateHeading } from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';

export default function CalendarDateModal({ dateISO, onClose }) {
  const {
    exams,
    subjects,
    calendarEvents,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
  } = useStudy();

  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNote, setDraftNote] = useState('');

  useEffect(() => {
    if (!dateISO) return undefined;
    setEditingId(null);
    setNewTitle('');
    setNewNote('');
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        SoundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateISO, onClose]);

  if (!dateISO) return null;

  const dayExams = exams.filter((e) => e.date === dateISO);
  const dayEvents = calendarEvents[dateISO] ?? [];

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
      </div>
    </div>
  );
}
