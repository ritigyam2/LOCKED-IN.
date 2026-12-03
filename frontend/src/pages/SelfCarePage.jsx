import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatDateHeading, addDaysISO } from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';
import ProgressBar from '../components/ProgressBar';

export default function SelfCarePage() {
  const {
    todayISO,
    habits,
    habitLog,
    toggleHabit,
    addHabit,
    renameHabit,
    deleteHabit,
  } = useStudy();

  const [viewDate, setViewDate] = useState(todayISO);
  const [newHabitName, setNewHabitName] = useState('');
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [draftName, setDraftName] = useState('');

  const dayRecord = habitLog[viewDate] ?? {};
  const totalCount = habits.length;
  const completedCount = habits.filter((h) => Boolean(dayRecord[h.id])).length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const shiftDate = (deltaDays) => {
    SoundManager.playClick();
    setViewDate((prev) => addDaysISO(prev, deltaDays));
  };

  const handleAddHabit = (e) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    addHabit(newHabitName);
    setNewHabitName('');
  };

  const startRename = (habit) => {
    SoundManager.playClick();
    setEditingHabitId(habit.id);
    setDraftName(habit.name);
  };

  const commitRename = (habitId) => {
    renameHabit(habitId, draftName);
    setEditingHabitId(null);
  };

  return (
    <div className="page-fade">
      {/* Header Sanctuary (Reference 1 Pink + Sage + Cream relationship) */}
      <section className="editorial-section editorial-section--sage">
        <div className="master-progress-layout">
          <div>
            <span className="section-kicker">Daily Wellness Sanctuary · Resets Automatically Each New Day</span>
            <h1 className="section-heading" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 3.9rem)' }}>
              Daily Reset <span className="section-script-accent">self-care</span>
            </h1>
            <p className="section-lead">
              Keep your body and nervous system steady across 18-hour study days. Today’s checklist starts fresh every morning while all previous days remain saved in history.
            </p>
          </div>

          <div className="sticker-showcase" style={{ flexDirection: 'row', gap: '16px' }}>
            <div className="scrapbook-frame scrapbook-frame--tilt-left" style={{ maxWidth: '190px' }}>
              <img src="/assets/icons/matcha-cat.jfif" alt="Matcha cat with pink bow sticker" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-right" style={{ maxWidth: '175px' }}>
              <img src="/assets/icons/pink-lily.jfif" alt="Pink watercolor lily flower" />
            </div>
          </div>
        </div>
      </section>

      <section className="editorial-section">
        <div className="selfcare-layout">
          {/* Habit Checklist */}
          <div className="daily-card">
            <div className="daily-header">
              <div>
                <span className="section-kicker">
                  {viewDate === todayISO ? "Today's Checklist" : 'Historical Record'}
                </span>
                <h2 className="daily-date-title">{formatDateHeading(viewDate)}</h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="pastel-btn" onClick={() => shiftDate(-1)}>
                  Prev Day
                </button>
                <input
                  type="date"
                  className="pastel-input"
                  style={{ minWidth: '140px', flex: 'none', padding: '8px 12px' }}
                  value={viewDate}
                  onChange={(e) => e.target.value && setViewDate(e.target.value)}
                  aria-label="Select self-care date"
                />
                <button type="button" className="pastel-btn" onClick={() => shiftDate(1)}>
                  Next Day
                </button>
                {viewDate !== todayISO && (
                  <button
                    type="button"
                    className="pastel-btn pastel-btn--sage"
                    onClick={() => {
                      SoundManager.playClick();
                      setViewDate(todayISO);
                    }}
                  >
                    Today
                  </button>
                )}
              </div>
            </div>

            <div className="habit-list">
              {habits.map((habit) => {
                const done = Boolean(dayRecord[habit.id]);
                const isEditing = editingHabitId === habit.id;

                return (
                  <div key={habit.id} className={`habit-row ${done ? 'habit-row--done' : ''}`}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                        <input
                          type="text"
                          className="pastel-input"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="pastel-btn pastel-btn--sage"
                          onClick={() => commitRename(habit.id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="pastel-btn"
                          onClick={() => {
                            SoundManager.playClick();
                            setEditingHabitId(null);
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="habit-toggle-btn"
                          onClick={() => toggleHabit(viewDate, habit.id)}
                          role="checkbox"
                          aria-checked={done}
                        >
                          <span className={`custom-check ${done ? 'custom-check--checked' : ''}`}>
                            {done && (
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
                          </span>
                          <span>{habit.name}</span>
                        </button>

                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            className="icon-action-btn"
                            onClick={() => startRename(habit)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="icon-action-btn"
                            onClick={() => deleteHabit(habit.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <form className="inline-add-form" onSubmit={handleAddHabit}>
              <input
                type="text"
                className="pastel-input"
                placeholder="Add a daily self-care habit..."
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                aria-label="New self-care habit"
              />
              <button type="submit" className="pastel-btn pastel-btn--sage">
                Add Habit
              </button>
            </form>
          </div>

          {/* Self-Care Summary + Curated Scrapbook */}
          <aside className="daily-aside">
            <div className="summary-box">
              <span className="section-kicker">
                {viewDate === todayISO ? "Today's Self-Care" : 'Selected Date Summary'}
              </span>
              <div className="master-percent" style={{ color: 'var(--accent-sage-deep)', marginTop: '4px' }}>
                {pct}%
              </div>
              <div className="master-units-label" style={{ marginBottom: '14px' }}>
                {completedCount} / {totalCount} Completed
              </div>
              <ProgressBar
                percentage={pct}
                variant="sage"
                label={`Self-care ${pct}% completed`}
              />
            </div>

            <div className="scrapbook-frame scrapbook-frame--tilt-right">
              <img
                src="/assets/quotes/meant-for-you.jfif"
                alt="Gentle Reminder quote card"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="scrapbook-frame scrapbook-frame--tilt-left">
                <img src="/assets/icons/bunny.jfif" alt="White bunny with pink bow" />
              </div>
              <div className="scrapbook-frame scrapbook-frame--tilt-right">
                <img src="/assets/quotes/just-new.jfif" alt="It's not hard, it's just new" />
              </div>
              <div className="scrapbook-frame scrapbook-frame--tilt-left">
                <img src="/assets/icons/beyourself.jfif" alt="Be Yourself Frank Ocean card" />
              </div>
              <div className="scrapbook-frame scrapbook-frame--tilt-right">
                <img src="/assets/icons/fabric-star.jfif" alt="Pink stitched star sticker" />
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
