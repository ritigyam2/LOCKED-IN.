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
            <span className="section-kicker">Source of Truth: ENDSEM_Study_Plan.pdf · 10:00 PM Launch</span>
            <h1 className="section-heading" style={{ fontSize: 'clamp(2.5rem, 4.8vw, 3.8rem)' }}>
              End-Sem Master Plan <span className="section-script-accent">roadmap</span>
            </h1>
            <p className="section-lead">
              Synchronized 100% with your regenerated <strong>ENDSEM_Study_Plan.pdf</strong> (Dec 8 10:00 PM → Dec 20 Day 13). Compress OS (6u, 7.25h) + DCN (5u, 6.75h) cleanly by 12:00 PM Dec 9, then roll straight into 19.0h of OS practice sets &amp; revision (12:00 PM Dec 9 → 7:00 AM Dec 10), finishing all 41 / 41 syllabi by Dec 15.
            </p>

            <div className="hero-telemetry-row">
              <span className="editorial-telemetry-pill">
                <strong>Dec 8 (10 PM → 12 PM)</strong> · OS + DCN (14.0h)
              </span>
              <span className="editorial-telemetry-pill">
                <strong>Dec 9 (12 PM → 7 AM)</strong> · 19.0h OS Practice
              </span>
              <span className="editorial-telemetry-pill">
                <strong>Dec 15</strong> · All 41 / 41 Syllabi Done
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
            <span className="section-kicker">Rigorous 19.0h/Day Protocol (Synced With ENDSEM_Study_Plan.pdf)</span>
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px', fontSize: '0.86rem', lineHeight: 1.65, color: 'var(--text-body)' }}>
              <li><strong>Dec 8 Compressed Sprint (10:00 PM → 12:00 PM Dec 9 · 14.0h):</strong> Clear ALL 6 OS (7.25h: 10:00 PM–05:15 AM) + ALL 5 DCN (6.75h: 05:15 AM–12:00 PM) cleanly — hits <strong>11 / 41 (27%)</strong> by noon.</li>
              <li><strong>Dec 9 ALL 19.0h OS Practice &amp; Revision (12:00 PM → 7:00 AM Dec 10):</strong> Roll straight into 19.0h pure OS practice sets, kernel/sync proofs, timed 2021–2024 ESE PYQs, and pre-exam closed-book audit.</li>
              <li><strong>41 / 41 Syllabi Done by Dec 15:</strong> Dec 11 (DCN Exam + Full DAA 6u + COA U1–U3); Dec 12 (COA U4–U6 + Full ML 7u + 4.0h DAA practice); Dec 15 (COA Exam + Full MPMC 5u + Full Analog-2 6u + 3.0h ML practice).</li>
              <li><strong>Pure Single-Subject Exam Grinds:</strong> Dec 10 post-OS (14.5h DCN), Dec 13 (19h DAA), Dec 14 post-DAA (14.5h COA), Dec 16 (19h ML), Dec 17 post-ML (7.5h MPMC + 7.0h Analog-2), Dec 18 (19h MPMC), Dec 19 post-MPMC (14.5h Analog-2).</li>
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
            { id: 'all', label: 'All Days (Dec 8 – Dec 20)' },
            { id: 'pass1', label: 'Syllabus Rush Days (Dec 8, 11, 12, 15)' },
            { id: 'pass2', label: 'Pure Exam Grinds (Dec 9–10, 13–14, 16–20)' },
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
                    {isDeadline && <span className="mini-tag mini-tag--butter">OS Grind Tomorrow (Dec 9)</span>}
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
