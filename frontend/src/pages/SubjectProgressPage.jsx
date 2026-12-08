import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { formatMinutes } from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';
import ProgressBar from '../components/ProgressBar';
import StudyTask from '../components/StudyTask';

export default function SubjectProgressPage() {
  const { subjects, overallProgress, toggleUnit, updateUnitDetails } = useStudy();
  const [expandedIds, setExpandedIds] = useState(['coa', 'daa']);
  const [editingUnitId, setEditingUnitId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftTopics, setDraftTopics] = useState('');

  const allExpanded = subjects.length > 0 && expandedIds.length === subjects.length;

  const toggleAllBands = () => {
    SoundManager.playClick();
    setExpandedIds(allExpanded ? [] : subjects.map((s) => s.id));
  };

  const toggleExpand = (subjectId) => {
    SoundManager.playClick();
    setExpandedIds((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  const startEditing = (unit) => {
    SoundManager.playClick();
    setEditingUnitId(unit.id);
    setDraftTitle(unit.isPlaceholder ? '' : unit.title);
    setDraftTopics(unit.isPlaceholder ? '' : unit.topics);
  };

  const saveEdit = (unitId) => {
    updateUnitDetails(unitId, draftTitle, draftTopics);
    setEditingUnitId(null);
  };

  return (
    <div className="page-fade">
      {/* Editorial Ambition Hero Banner */}
      <section className="editorial-section editorial-section--blush editorial-hero-banner editorial-hero-banner--subjects">
        <img
          src="/assets/backgrounds/subjects-rose-spyder.jpg"
          alt=""
          aria-hidden="true"
          className="hero-banner-bg hero-banner-bg--subjects"
        />
        <div className="hero-banner-veil hero-banner-veil--subjects" aria-hidden="true" />

        <div className="master-progress-layout hero-banner-content">
          <div className="hero-frosted-plaque hero-frosted-plaque--blush">
            <span className="section-kicker">
              Master Breakdown · Aggregate {overallProgress.completed} / {overallProgress.total} Units
            </span>
            <h1 className="section-heading" style={{ fontSize: 'clamp(2.6rem, 5vw, 4rem)' }}>
              Subject Progress <span className="section-script-accent">overview</span>
            </h1>
            <p className="section-lead" style={{ marginTop: '8px' }}>
              Seven subjects. One end-sem goal. Ordered by difficulty priority. Click any subject band to expand its units and mark completions — every change updates your homepage immediately.
            </p>
            <div style={{ marginTop: '20px', maxWidth: '520px' }}>
              <ProgressBar
                percentage={overallProgress.percentage}
                variant="rose-champagne"
                showMilestones
                label={`Overall completion ${overallProgress.percentage}%`}
              />
              <div className="master-units-label" style={{ marginTop: '8px' }}>
                {overallProgress.percentage}% Overall Complete
              </div>
            </div>

            <div className="hero-telemetry-row">
              <span className="editorial-telemetry-pill">
                <strong>{subjects.length}</strong> Subjects
              </span>
              <span className="editorial-telemetry-pill">
                <strong>{overallProgress.completed} / {overallProgress.total}</strong> Units Done
              </span>
              <button
                type="button"
                className="editorial-telemetry-pill editorial-telemetry-pill--action"
                onClick={toggleAllBands}
              >
                {allExpanded ? 'Collapse All Bands' : 'Expand All Bands'}
              </button>
            </div>
          </div>

          <div className="sticker-showcase sticker-showcase--row">
            <div className="scrapbook-frame scrapbook-frame--tilt-left scrapbook-frame--washi" style={{ maxWidth: '185px' }}>
              <img src="/assets/quotes/discipline.jfif" alt="Discipline and Consistency quote" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-right" style={{ maxWidth: '145px' }}>
              <img src="/assets/quotes/dream-big.jfif" alt="Dream So Big quote" />
            </div>
          </div>
        </div>
      </section>

      {/* Alternating Wide Editorial Subject Bands */}
      <section className="editorial-section">
        <div className="subject-toolbar">
          <span className="section-kicker" style={{ marginBottom: 0 }}>
            {expandedIds.length} of {subjects.length} subjects expanded
          </span>
          <button type="button" className="pastel-btn pastel-btn--subtle" onClick={toggleAllBands}>
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </button>
        </div>

        <div className="subject-editorial-list">
          {subjects.map((subj) => {
            const isOpen = expandedIds.includes(subj.id);
            const examFormatted = subj.exam
              ? new Date(subj.exam.date + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'TBD';

            return (
              <article key={subj.id} className={`subject-band subject-band--${subj.tint}`}>
                <button
                  type="button"
                  className="subject-band__header"
                  onClick={() => toggleExpand(subj.id)}
                  aria-expanded={isOpen}
                >
                  <div>
                    <span className="mini-tag">{subj.track}</span>
                    <h2 className="subject-band__name">{subj.name}</h2>
                    <div className="subject-band__meta">
                      <span>Code: {subj.code}</span>
                      <span>Syllabus: {subj.pass1Window}</span>
                      <span>Grind: {subj.pass2Window}</span>
                      <span>Exam: {examFormatted}</span>
                    </div>
                  </div>

                  <div className="subject-band__percent-block">
                    <div className="subject-band__percent">{subj.percentage}%</div>
                    <div className="subject-band__count">
                      {subj.completedUnits} / {subj.totalUnits} Units Completed
                    </div>
                  </div>

                  <span className={`subject-expand-pill ${isOpen ? 'subject-expand-pill--open' : ''}`}>
                    <span>{isOpen ? 'Hide Units' : 'Inspect Units'}</span>
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="subject-expand-chevron" aria-hidden="true">
                      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>

                <div style={{ marginTop: '16px' }}>
                  <ProgressBar
                    percentage={subj.percentage}
                    variant={subj.tint === 'sage' ? 'sage' : 'rose'}
                    label={`${subj.name} ${subj.percentage}% complete`}
                  />
                </div>

                {isOpen && (
                  <div className="subject-units-drawer">
                    {subj.units.map((u) => (
                      <div key={u.id}>
                        <StudyTask
                          badge={`Unit ${u.unitNumber}`}
                          title={u.title}
                          subtopics={u.topics}
                          durationMinutes={u.estimatedMinutes}
                          completed={u.completed}
                          onToggle={() => toggleUnit(u.id)}
                        />
                        {(subj.id === 'analog2' || editingUnitId === u.id) && (
                          <div style={{ paddingLeft: '10px', marginBottom: '6px' }}>
                            {editingUnitId === u.id ? (
                              <div className="unit-edit-box">
                                <input
                                  type="text"
                                  className="pastel-input"
                                  placeholder={`Unit ${u.unitNumber} title`}
                                  value={draftTitle}
                                  onChange={(e) => setDraftTitle(e.target.value)}
                                />
                                <input
                                  type="text"
                                  className="pastel-input"
                                  placeholder="Topics covered in this unit..."
                                  value={draftTopics}
                                  onChange={(e) => setDraftTopics(e.target.value)}
                                />
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    type="button"
                                    className="pastel-btn pastel-btn--sage"
                                    onClick={() => saveEdit(u.id)}
                                  >
                                    Save Unit Details
                                  </button>
                                  <button
                                    type="button"
                                    className="pastel-btn"
                                    onClick={() => {
                                      SoundManager.playClick();
                                      setEditingUnitId(null);
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="icon-action-btn"
                                onClick={() => startEditing(u)}
                              >
                                Edit Analog-2 Unit {u.unitNumber} Syllabus Placeholder
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
