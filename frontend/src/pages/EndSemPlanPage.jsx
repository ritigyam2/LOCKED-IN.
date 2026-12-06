import React, { useState } from 'react';
import { useStudy } from '../context/StudyContext';
import { HIGH_YIELD_HITLIST, formatDateHeading, formatMinutes } from '../data/studyData';
import { SoundManager } from '../utils/SoundManager';

export default function EndSemPlanPage({ onSelectDateAndGoHome }) {
  const { dailyPlans, unitMap, exams, subjects, todayISO } = useStudy();
  const [filter, setFilter] = useState('all');

  const orderedDates = Object.keys(dailyPlans).sort();

  const filteredDates = orderedDates.filter((dateISO) => {
    const entry = dailyPlans[dateISO];
    const hasExam = exams.some((e) => e.date === dateISO);
    if (filter === 'pass1') return entry.phase === 'pass1';
    if (filter === 'pass2') return entry.phase === 'pass2';
    if (filter === 'exams') return hasExam;
    return true;
  });

  return (
    <div className="page-fade">
      {/* Archival Exam Stationery Header */}
      <section className="editorial-section editorial-section--cream editorial-hero-banner editorial-hero-banner--roadmap">
        <img
          src="/assets/backgrounds/roadmap-ivory-lace.jpg"
          alt=""
          aria-hidden="true"
          className="hero-banner-bg hero-banner-bg--roadmap"
        />
        <img
          src="/assets/backgrounds/roadmap-espresso-leopard.jpg"
          alt=""
          aria-hidden="true"
          className="hero-banner-bg hero-banner-bg--roadmap-corner"
        />
        <div className="hero-banner-veil hero-banner-veil--roadmap" aria-hidden="true" />

        <div className="master-progress-layout hero-banner-content">
          <div className="hero-frosted-plaque hero-frosted-plaque--cream">
            <span className="section-kicker">Source of Truth: ENDSEM_Study_Plan.pdf</span>
            <h1 className="section-heading" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 3.8rem)' }}>
              End-Sem Master Plan <span className="section-script-accent">roadmap</span>
            </h1>
            <p className="section-lead">
              Your complete December 6 (Day 1 · Starting From Scratch) – December 20 (Day 15), 2026 execution system. First-pass syllabus coverage across all 41 units (51.0h) plus 2.0h/day closed-book question-practice sprints across Dec 6 – Dec 9, 4:00 AM (57.0h total) conclude before December 9, 4:00 AM; every pre-exam day drills that single exam exclusively.
            </p>

            <div className="hero-telemetry-row">
              <span className="editorial-telemetry-pill">
                <strong>Dec 6 – 9 Cutoff</strong> · 41 Units
              </span>
              <span className="editorial-telemetry-pill">
                <strong>Dec 10 – 20</strong> · 7 Exam Sprints
              </span>
              <span className="editorial-telemetry-pill">
                <strong>2.0h/Day</strong> Closed-Book Practice
              </span>
            </div>
          </div>

          <div className="sticker-triad">
            <div className="scrapbook-frame scrapbook-frame--tilt-left scrapbook-frame--washi sticker-triad__top">
              <img src="/assets/quotes/fail-finals.jfif" alt="Finals motivation sticker" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-right sticker-triad__left">
              <img src="/assets/icons/heart-dice.jfif" alt="Pink heart dice sticker" />
            </div>
            <div className="scrapbook-frame scrapbook-frame--tilt-left sticker-triad__right">
              <img src="/assets/icons/diet-coke.jfif" alt="Pink Diet Coke aesthetic illustration" />
            </div>
          </div>
        </div>
      </section>

      {/* Operating Rules & Exam Dates Strip */}
      <section className="editorial-section editorial-section--blush" style={{ paddingTop: '28px', paddingBottom: '28px' }}>
        <div className="hitlist-grid" style={{ marginTop: 0 }}>
          <div className="hitlist-card">
            <span className="section-kicker">MIT-Grade 100/100 Protocol</span>
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px', fontSize: '0.86rem', lineHeight: 1.65, color: 'var(--text-body)' }}>
              <li><strong>Fresh Start Dec 6 (Day 1) + Cutoff Dec 9, 4:00 AM:</strong> Start from scratch on Dec 6 and finish all 41 units cleanly at 19.0h/day across Dec 6 – Dec 9 (4:00 AM) (57.0h total) before switching to OS-only exam mode.</li>
              <li><strong>2.0h/Day Closed-Book Question Sprints:</strong> Full Phase-1 priority on finishing syllabus (70% concept capture → 30% inline checks), capped by 2.0h/day closed-book Tier-A sprints logging mistakes into your Error Log.</li>
              <li><strong>Living Error Log Loop:</strong> Diagnose every weak derivation, formula, or trace and retest it the very next day.</li>
              <li><strong>Exclusive Exam-Eve + Morning Sweep:</strong> Day before each exam = 100% that exam ONLY; exam morning = 2.0h rapid entire-syllabus retrieval.</li>
            </ul>
          </div>

          <div className="hitlist-card">
            <span className="section-kicker">Official End-Sem Exam Dates</span>
            <div className="roadmap-unit-pill-list" style={{ marginTop: '10px' }}>
              {exams.map((ex) => {
                const subj = subjects.find((s) => s.id === ex.subjectId);
                const labelDate = new Date(ex.date + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });
                return (
                  <span key={ex.id} className="roadmap-unit-chip">
                    <strong>{labelDate}</strong> · {subj?.shortName} ({subj?.totalUnits}u)
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Chronological Roadmap */}
      <section className="editorial-section">
        <div className="plan-filter-bar" role="group" aria-label="Filter study plan days">
          {[
            { id: 'all', label: 'All Days (Dec 6 – Dec 20)' },
            { id: 'pass1', label: 'Phase 1: Coverage + Practice (Dec 6 – Dec 9, 4 AM)' },
            { id: 'pass2', label: 'Phase 2: Exam-Eve & Pass 2 (Dec 9 – Dec 20)' },
            { id: 'exams', label: 'Exam Days Only (7)' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                SoundManager.playClick();
                setFilter(btn.id);
              }}
              className={`nav-pill ${filter === btn.id ? 'nav-pill--active' : ''}`}
              style={{ borderColor: 'var(--border-rose)' }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="roadmap-timeline">
          {filteredDates.map((dateISO) => {
            const entry = dailyPlans[dateISO];
            const isToday = dateISO === todayISO;
            const exam = exams.find((e) => e.date === dateISO);
            const examSubj = exam ? subjects.find((s) => s.id === exam.subjectId) : null;
            const isDeadline = dateISO === '2026-12-08';

            const cardClass = [
              'roadmap-day',
              isToday ? 'roadmap-day--today' : '',
              exam ? 'roadmap-day--exam' : '',
              isDeadline && !isToday ? 'roadmap-day--deadline' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <article key={dateISO} className={cardClass}>
                <div className="roadmap-date-col">
                  <div className="roadmap-date-big">
                    {new Date(dateISO + 'T00:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {new Date(dateISO + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })} ·{' '}
                    <strong>{entry.totalHours}h</strong>
                  </div>

                  <div className="roadmap-badges">
                    {isToday && <span className="mini-tag mini-tag--sage">Today</span>}
                    {exam && examSubj && <span className="mini-tag">Exam: {examSubj.shortName}</span>}
                    {isDeadline && <span className="mini-tag mini-tag--butter">Pass-1 Cutoff (Dec 9, 4 AM)</span>}
                  </div>

                  <button
                    type="button"
                    className="pastel-btn"
                    style={{ marginTop: '12px', padding: '7px 14px', fontSize: '0.76rem' }}
                    onClick={() => onSelectDateAndGoHome(dateISO)}
                  >
                    Open in Daily View
                  </button>
                </div>

                <div className="roadmap-items">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <strong style={{ fontSize: '1.02rem', color: 'var(--text-ink)' }}>
                      {entry.dayLabel}
                    </strong>
                    <span className="mini-tag">{entry.milestone}</span>
                  </div>

                  <p className="section-lead" style={{ fontSize: '0.86rem' }}>
                    {entry.summaryNote}
                  </p>

                  {entry.unitIds.length > 0 && (
                    <div className="roadmap-unit-pill-list">
                      {entry.unitIds.map((uid) => {
                        const unit = unitMap[uid];
                        if (!unit) return null;
                        const subj = subjects.find((s) => s.id === unit.subjectId);
                        return (
                          <span
                            key={uid}
                            className={`roadmap-unit-chip ${unit.completed ? 'roadmap-unit-chip--done' : ''}`}
                          >
                            {subj?.shortName} U{unit.unitNumber} ({formatMinutes(unit.estimatedMinutes)})
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {entry.extraTasks.length > 0 && (
                    <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.84rem', lineHeight: 1.55, color: 'var(--text-body)' }}>
                      {entry.extraTasks.map((t) => (
                        <li key={t.id}>
                          {t.title} — <strong>{formatMinutes(t.durationMinutes)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* High-Yield Question Practice Hit-List from PDF Page 6 */}
      <section className="editorial-section editorial-section--sage">
        <span className="section-kicker">From ENDSEM_Study_Plan.pdf · Page 6</span>
        <h2 className="section-heading">
          Tiered Question Practice Hit-List <span className="section-script-accent">must solve</span>
        </h2>
        <div className="hitlist-grid">
          {HIGH_YIELD_HITLIST.map((item) => (
            <div key={item.subject} className="hitlist-card">
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', color: 'var(--accent-rose-deep)' }}>
                {item.subject}
              </strong>
              <p className="section-lead" style={{ fontSize: '0.85rem', marginTop: '6px' }}>
                {item.items}
              </p>
            </div>
          ))}
          <div className="hitlist-card hitlist-card--feature">
            <span className="section-kicker">Stay Locked In</span>
            <div className="scrapbook-frame" style={{ maxWidth: '210px' }}>
              <img src="/assets/quotes/nokia-dream.jfif" alt="Your dream came true. Now what? pink Nokia graphic" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
