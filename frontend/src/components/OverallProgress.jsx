import React from 'react';
import { useStudy } from '../context/StudyContext';
import ProgressBar from './ProgressBar';

export default function OverallProgress() {
  const { overallProgress, exams, subjects, todayISO } = useStudy();

  // Compute next upcoming exam dynamically relative to todayISO
  const nextExam = exams
    .filter((e) => e.date >= todayISO)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const nextExamSubject = nextExam
    ? subjects.find((s) => s.id === nextExam.subjectId)
    : null;

  return (
    <section className="editorial-section editorial-section--blush" aria-label="Overall syllabus completion">
      <div className="master-progress-layout">
        <div className="master-progress-card">
          <span className="section-kicker">Master Syllabus Completion</span>
          <div className="master-progress-top">
            <div>
              <div className="master-percent">{overallProgress.percentage}% COMPLETE</div>
              <div className="master-units-label">
                {overallProgress.completed} / {overallProgress.total} Units Completed across 7 Subjects
              </div>
            </div>
            {nextExam && nextExamSubject && (
              <div className="master-next-exam">
                Next Exam: {nextExamSubject.shortName} ·{' '}
                {new Date(nextExam.date + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
            )}
          </div>

          <ProgressBar
            percentage={overallProgress.percentage}
            variant="rose"
            label={`Overall syllabus ${overallProgress.percentage}% complete`}
          />

          <p className="section-lead" style={{ marginTop: '14px', fontSize: '0.84rem' }}>
            Every unit you check off on Today’s Plan or Subject Progress updates this master bar immediately.
            Pass-1 target: 41 / 41 units finished before December 8 midnight.
          </p>
        </div>

        <div className="sticker-showcase">
          <div className="scrapbook-frame scrapbook-frame--tilt-right" style={{ maxWidth: '250px' }}>
            <img
              src="/assets/icons/locking-in-char.jfif"
              alt="I'm Locking In study character sticker"
            />
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
            <div className="scrapbook-frame scrapbook-frame--tilt-left" style={{ width: '96px', padding: '7px' }}>
              <img src="/assets/icons/butterfly.jfif" alt="Pink watercolor butterfly sticker" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-right" style={{ width: '92px', padding: '7px' }}>
              <img src="/assets/icons/fabric-star.jfif" alt="Pink stitched star sticker" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
