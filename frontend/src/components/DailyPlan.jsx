import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatDateHeading, formatMinutes } from '../data/studyData';
import StudyTask from './StudyTask';
import ProgressBar from './ProgressBar';

export default function DailyPlan({ onNavigate }) {
  const {
    selectedDate,
    todayISO,
    subjects,
    getDailyPlanDetails,
    toggleUnit,
    toggleExtraTask,
    addCustomDateTask,
    toggleCustomDateTask,
    deleteCustomDateTask,
  } = useStudy();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMins, setNewTaskMins] = useState('45');

  const details = getDailyPlanDetails(selectedDate);
  const {
    plan,
    planUnits,
    extraTasks,
    customTasks,
    exam,
    allTasksCount,
    completedCount,
    remainingCount,
    totalMinutes,
  } = details;

  const dayPct = allTasksCount > 0 ? Math.round((completedCount / allTasksCount) * 100) : 0;

  // Group units by subject while keeping exact day order
  const subjectGroups = [];
  const seenSubj = new Set();
  for (const unit of planUnits) {
    if (!seenSubj.has(unit.subjectId)) {
      seenSubj.add(unit.subjectId);
      const subj = subjects.find((s) => s.id === unit.subjectId);
      subjectGroups.push({
        subject: subj,
        units: planUnits.filter((u) => u.subjectId === unit.subjectId),
      });
    }
  }

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addCustomDateTask(selectedDate, newTaskTitle, newTaskMins);
    setNewTaskTitle('');
    setNewTaskMins('45');
  };

  const examSubject = exam ? subjects.find((s) => s.id === exam.subjectId) : null;

  return (
    <section className="editorial-section" aria-label="Selected date study plan">
      <div className="daily-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="daily-card">
          <div className="daily-header">
            <div>
              <span className="section-kicker">
                {selectedDate === todayISO ? "Today's Plan" : 'Selected Date Plan'}
              </span>
              <h2 className="daily-date-title">{formatDateHeading(selectedDate)}</h2>
            </div>
            {plan && <span className="daily-phase-pill">{plan.dayLabel}</span>}
          </div>

          {exam && examSubject && (
            <div className="daily-exam-banner">
              Examination Scheduled Today: {examSubject.name} ({examSubject.shortName})
            </div>
          )}

          {plan ? (
            <>
              <p className="section-lead" style={{ fontSize: '0.88rem', marginBottom: '16px' }}>
                {plan.summaryNote}
              </p>

              {/* Pass-1 Units grouped by Subject */}
              {subjectGroups.map(({ subject, units }) => (
                <div key={subject.id}>
                  <div className="task-group-title">
                    {subject.name} ({subject.shortName})
                  </div>
                  {units.map((u) => (
                    <StudyTask
                      key={u.id}
                      badge={`${subject.shortName} · Unit ${u.unitNumber}`}
                      title={u.title}
                      subtopics={u.topics}
                      durationMinutes={u.estimatedMinutes}
                      completed={u.completed}
                      onToggle={() => toggleUnit(u.id)}
                    />
                  ))}
                </div>
              ))}

              {/* Revision, Practice & Exam Tasks */}
              {extraTasks.length > 0 && (
                <div>
                  <div className="task-group-title">
                    {plan.phase === 'pass1'
                      ? 'Daily Revision Anchors & Question Practice'
                      : 'Pass-2 Revision, Practice & Exam Targets'}
                  </div>
                  {extraTasks.map((t) => (
                    <StudyTask
                      key={t.id}
                      title={t.title}
                      durationMinutes={t.durationMinutes}
                      completed={t.completed}
                      onToggle={() => toggleExtraTask(t.id)}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div style={{ padding: '18px 0' }}>
              <p className="section-lead">
                No scheduled End-Sem plan entry for this date. Select any date from{' '}
                <strong>December 3 to December 20, 2026</strong> on the calendar above, or add a personal study task below.
              </p>
            </div>
          )}

          {/* User-Added Custom Tasks for Selected Date */}
          {customTasks.length > 0 && (
            <div>
              <div className="task-group-title">Added Personal Tasks</div>
              {customTasks.map((ct) => (
                <StudyTask
                  key={ct.id}
                  title={ct.title}
                  durationMinutes={ct.durationMinutes}
                  completed={ct.completed}
                  onToggle={() => toggleCustomDateTask(selectedDate, ct.id)}
                  onDelete={() => deleteCustomDateTask(selectedDate, ct.id)}
                />
              ))}
            </div>
          )}

          <form className="inline-add-form" onSubmit={handleAddCustom}>
            <input
              type="text"
              className="pastel-input"
              placeholder="Add extra topic or practice block for this day..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              aria-label="New task title"
            />
            <input
              type="number"
              min="10"
              max="480"
              step="5"
              className="pastel-input pastel-input--sm"
              value={newTaskMins}
              onChange={(e) => setNewTaskMins(e.target.value)}
              aria-label="Estimated duration in minutes"
              title="Minutes"
            />
              <button type="submit" className="pastel-btn">
                Add Task
              </button>
            </form>
          </div>

          <div
            className="scrapbook-frame scrapbook-frame--tilt-left"
            style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}
          >
            <img
              src="/assets/quotes/discipline.jfif"
              alt="Discipline and Consistency quote"
            />
          </div>
        </div>

        {/* Daily Summary + Editorial Scrapbook Quote */}
        <aside className="daily-aside" aria-label="Daily progress summary">
          <div className="summary-box">
            <span className="section-kicker">Daily Summary</span>
            <h3 className="section-heading" style={{ fontSize: '1.85rem' }}>
              Day’s Progress
            </h3>

            <div className="summary-stats">
              <div className="summary-stat">
                <div className="summary-stat__label">Day’s Target</div>
                <div className="summary-stat__val">{allTasksCount} Tasks</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat__label">Completed</div>
                <div className="summary-stat__val">{completedCount}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat__label">Remaining</div>
                <div className="summary-stat__val">{remainingCount}</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat__label">Est. Study Time</div>
                <div className="summary-stat__val">{formatMinutes(totalMinutes)}</div>
              </div>
            </div>

            <ProgressBar
              percentage={dayPct}
              variant="sage"
              size="sm"
              label={`${dayPct}% of selected day's plan complete`}
            />
            <p className="section-lead" style={{ fontSize: '0.82rem', marginTop: '10px' }}>
              {completedCount} of {allTasksCount} planned items completed ({dayPct}%).
            </p>

            <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="pastel-btn" onClick={() => onNavigate('subjects')}>
                View 7 Subjects
              </button>
              <button
                type="button"
                className="pastel-btn pastel-btn--sage"
                onClick={() => onNavigate('plan')}
              >
                Full End-Sem Plan
              </button>
            </div>
          </div>

          <div className="scrapbook-frame scrapbook-frame--tilt-left">
            <img
              src="/assets/quotes/trust-process.jfif"
              alt="Trust the Process pink lily poster"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="scrapbook-frame scrapbook-frame--tilt-right">
              <img src="/assets/quotes/born-to-win.jfif" alt="Born to win calligraphic quote" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-left">
              <img src="/assets/quotes/dont-give-up.jfif" alt="Don't give up pink typography quote" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-left">
              <img src="/assets/quotes/i-can-i-will.jfif" alt="I can and I will torn paper sticker" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-right">
              <img src="/assets/quotes/dream-it.jfif" alt="If you can dream it you can do it pink flower quote" />
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
