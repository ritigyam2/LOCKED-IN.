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

  const pct = overallProgress.percentage;
  const motivationalWhisper =
    pct >= 100
      ? '41 / 41 Mastered — full syllabus locked in ahead of finals.'
      : pct >= 50
        ? 'Past halfway — protect your pace through December 9, 4:00 AM.'
        : pct > 0
          ? 'Steady momentum — every unit counts before December 9, 4:00 AM.'
          : 'Check off your first unit to spark momentum · Pass-1 target: Dec 9, 4:00 AM.';

  return (
    <section
      className="editorial-section editorial-section--blush editorial-hero-banner editorial-hero-banner--home"
      aria-label="Overall syllabus completion"
    >
      <img
        src="/assets/backgrounds/home-heart-gingham.jpg"
        alt=""
        aria-hidden="true"
        className="hero-banner-bg hero-banner-bg--home"
      />
      <div className="hero-banner-veil hero-banner-veil--home" aria-hidden="true" />

      <div className="master-progress-layout hero-banner-content">
        <div className="master-progress-card master-progress-card--vellum">
          <div className="hero-kicker-row">
            <span className="section-kicker" style={{ marginBottom: 0 }}>
              Master Syllabus Completion
            </span>
            <span className="editorial-micro-badge">7 Subjects · Pass-1 Sprint</span>
          </div>

          <div className="master-progress-top">
            <div>
              <div className="master-percent">
                <span className="master-percent__num">{pct}%</span>{' '}
                <span className="master-percent__word">COMPLETE</span>
              </div>
              <div className="master-units-label">
                <strong className="master-units-label__count">
                  {overallProgress.completed} / {overallProgress.total}
                </strong>{' '}
                Units Completed across {subjects.length} Subjects
              </div>
            </div>
            {nextExam && nextExamSubject && (
              <div className="master-next-exam master-next-exam--countdown">
                <span className="master-next-exam__dot" aria-hidden="true" />
                <span>
                  Next Exam: <strong>{nextExamSubject.shortName}</strong> ·{' '}
                  {new Date(nextExam.date + 'T00:00:00').toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>

          <ProgressBar
            percentage={pct}
            variant="rose-champagne"
            showMilestones
            label={`Overall syllabus ${pct}% complete`}
          />

          <div className="master-progress-scale" aria-hidden="true">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>

          <p className="master-progress-whisper">{motivationalWhisper}</p>
        </div>

        <div className="sticker-showcase">
          <div className="scrapbook-frame scrapbook-frame--tilt-right scrapbook-frame--washi" style={{ maxWidth: '215px' }}>
            <img
              src="/assets/icons/locking-in-char.jfif"
              alt="I'm Locking In study character sticker"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
