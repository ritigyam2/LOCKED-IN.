import React, { useMemo, useState } from 'react';
import { SoundManager } from '../../utils/SoundManager';

const COMMONPLACE_TYPES = ['Idea', 'Term', 'Question', 'Connection', 'Quote/reference', 'Resource'];
const CASE_STAGES = ['INTAKE', 'RESEARCH', 'DRAFT', 'REVIEW', 'FILED'];

/**
 * Character Methodology Workbench:
 * - Rory: Commonplace Book capture (Idea, Term, Question, Connection, Quote, Resource)
 * - Elle: PROVE IT practice tracker, "OBJECTION NOTED" -> Build a Stronger Case, Confidence Calibration
 * - Rachel: Case File deliverable & stage workbench
 * - Jessica / Closer: Decision Room priority matrix + Partner Review launcher
 */
export default function ModeMethodologyPanel({
  studyMode = 'elle',
  todayISO,
  subjects = [],
  suggestions = [],
  studioV2 = {},
  onUpdateStudioV2,
  onLaunchRepairBlock,
  onExecuteDecision,
  onOpenPartnerReview,
}) {
  // Rory Commonplace form
  const [cpType, setCpType] = useState(COMMONPLACE_TYPES[0]);
  const [cpText, setCpText] = useState('');
  const [cpSubjId, setCpSubjId] = useState('');

  // Elle PROVE IT form
  const [elleTopic, setElleTopic] = useState('');
  const [elleAccuracy, setElleAccuracy] = useState(85);
  const [elleWeakSpot, setElleWeakSpot] = useState('');

  // Rachel Case File draft
  const [rachelMatterId, setRachelMatterId] = useState(() => suggestions[0]?.suggestionId || 'custom');
  const [rachelDeliverable, setRachelDeliverable] = useState('');
  const [rachelEvidence, setRachelEvidence] = useState('');

  // Jessica Decision Room state
  const [selectedDecisionId, setSelectedDecisionId] = useState(() => suggestions[0]?.suggestionId || '');
  const [decisionWeights, setDecisionWeights] = useState({});

  const commonplace = Array.isArray(studioV2?.commonplace) ? studioV2.commonplace : [];
  const practiceLogs = Array.isArray(studioV2?.practiceLogs) ? studioV2.practiceLogs : [];
  const confidenceLogs = Array.isArray(studioV2?.confidenceLogs) ? studioV2.confidenceLogs : [];
  const caseFiles = studioV2?.caseFiles || {};

  // Elle confidence trend calculation
  const confStats = useMemo(() => {
    if (!confidenceLogs.length) return null;
    const avgBefore = confidenceLogs.reduce((a, b) => a + b.before, 0) / confidenceLogs.length;
    const avgAfter = confidenceLogs.reduce((a, b) => a + b.after, 0) / confidenceLogs.length;
    return {
      count: confidenceLogs.length,
      before: avgBefore.toFixed(1),
      after: avgAfter.toFixed(1),
      shift: (avgBefore - avgAfter).toFixed(1),
    };
  }, [confidenceLogs]);

  // Decision Room ranking
  const decisionRanked = useMemo(() => {
    return suggestions
      .map((item) => {
        const w = decisionWeights[item.suggestionId] || {
          urgency: item.estimatedMinutes >= 90 ? 4 : 3,
          weakness: 3,
          value: 4,
        };
        const score = w.urgency * w.weakness * w.value;
        return { ...item, ...w, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [suggestions, decisionWeights]);

  const topDecision =
    decisionRanked.find((d) => d.suggestionId === selectedDecisionId) || decisionRanked[0] || null;
  const reconsiderUntil = studioV2?.reconsiderUntil;
  const lockMinutesRemaining = reconsiderUntil
    ? Math.max(0, Math.ceil((Date.parse(reconsiderUntil) - Date.now()) / 60000))
    : 0;

  // RORY — Commonplace Book
  if (studyMode === 'rory') {
    const handleAddCommonplace = (e) => {
      e.preventDefault();
      if (!cpText.trim()) return;
      SoundManager.playTaskComplete();
      const subj = subjects.find((s) => s.id === cpSubjId);
      const entry = {
        id: `cp-${Date.now()}`,
        type: cpType,
        text: cpText.trim(),
        date: todayISO,
        subjectName: subj ? subj.shortName : 'General Reading',
      };
      onUpdateStudioV2({ commonplace: [entry, ...commonplace].slice(0, 60) });
      setCpText('');
    };

    return (
      <section className="focus-card focus-method-panel" aria-label="Rory Commonplace Book">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">Intellectual Notebook · Capture Without Clutter</span>
            <h2 className="focus-card__title">Commonplace Book</h2>
          </div>
          <span className="editorial-micro-badge focus-tabular">{commonplace.length} Entries</span>
        </div>

        <form className="focus-commonplace-form" onSubmit={handleAddCommonplace}>
          <div className="focus-commonplace-types" role="group" aria-label="Entry Type">
            {COMMONPLACE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`focus-reason-pill ${cpType === t ? 'focus-reason-pill--active' : ''}`}
                onClick={() => setCpType(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="focus-commonplace-inputs">
            <select
              className="focus-select-input"
              value={cpSubjId}
              onChange={(e) => setCpSubjId(e.target.value)}
              aria-label="Subject for commonplace entry"
            >
              <option value="">General Reading</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="focus-text-input"
              value={cpText}
              onChange={(e) => setCpText(e.target.value)}
              placeholder="Write concept, quote, question, or mechanism..."
            />
            <button type="submit" className="focus-primary-btn">
              Record
            </button>
          </div>
        </form>

        {commonplace.length > 0 && (
          <ul className="focus-commonplace-list">
            {commonplace.slice(0, 6).map((entry) => (
              <li key={entry.id} className="focus-commonplace-item">
                <div className="focus-commonplace-item__meta">
                  <span className="focus-commonplace-tag">{entry.type}</span>
                  <span>{entry.subjectName}</span>
                  <span>·</span>
                  <span>{entry.date}</span>
                </div>
                <p className="focus-commonplace-item__txt">{entry.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  // ELLE — PROVE IT + OBJECTION NOTED + CONFIDENCE CALIBRATION
  if (studyMode === 'elle') {
    const latestPractice = practiceLogs[0] || null;
    const needsRepair = latestPractice && latestPractice.accuracy < 75;

    const handleLogProveIt = (e) => {
      e.preventDefault();
      SoundManager.playClick();
      const acc = Math.max(0, Math.min(100, Math.round(Number(elleAccuracy) || 0)));
      const entry = {
        id: `prac-${Date.now()}`,
        topic: elleTopic.trim() || 'Independent Practice Set',
        accuracy: acc,
        weakAreas: elleWeakSpot
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        date: todayISO,
      };
      onUpdateStudioV2({ practiceLogs: [entry, ...practiceLogs].slice(0, 40) });
      setElleTopic('');
      setElleWeakSpot('');
    };

    return (
      <section className="focus-card focus-method-panel" aria-label="Elle Woods Prove It Evidence">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">Error → Diagnosis → Repair → Retest</span>
            <h2 className="focus-card__title">PROVE IT · Active Evidence</h2>
          </div>
          {confStats && (
            <div className="focus-confidence-badge">
              <strong>You&apos;re Harder to Intimidate</strong>
              <span>
                Pre {confStats.before}/5 → Actual {confStats.after}/5 ({confStats.count} runs)
              </span>
            </div>
          )}
        </div>

        <form className="focus-prove-form" onSubmit={handleLogProveIt}>
          <input
            type="text"
            className="focus-text-input"
            value={elleTopic}
            onChange={(e) => setElleTopic(e.target.value)}
            placeholder="Practice set / mock / PYQ topic..."
          />
          <label className="focus-score-box">
            <span>Accuracy %</span>
            <input
              type="number"
              min={0}
              max={100}
              value={elleAccuracy}
              onChange={(e) => setElleAccuracy(e.target.value)}
              className="focus-text-input"
            />
          </label>
          <input
            type="text"
            className="focus-text-input"
            value={elleWeakSpot}
            onChange={(e) => setElleWeakSpot(e.target.value)}
            placeholder="Weak evidence (comma-separated, e.g. base cases, complexity)"
          />
          <button type="submit" className="focus-primary-btn">
            Log Score
          </button>
        </form>

        {needsRepair && (
          <div className="focus-objection-card" role="region" aria-label="Objection Noted Error Recovery">
            <div className="focus-objection-card__top">
              <span className="focus-objection-badge">OBJECTION NOTED.</span>
              <span className="focus-tabular">
                {latestPractice.topic} · Accuracy: <strong>{latestPractice.accuracy}%</strong>
              </span>
            </div>
            {latestPractice.weakAreas?.length > 0 && (
              <div className="focus-objection-weak">
                <span className="section-eyebrow">Weak Evidence</span>
                <ul>
                  {latestPractice.weakAreas.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            <button
              type="button"
              className="focus-primary-btn"
              onClick={() => {
                SoundManager.playClick();
                onLaunchRepairBlock &&
                  onLaunchRepairBlock({
                    taskTitle: `Repair & Retest: ${latestPractice.topic}`,
                    category: 'Practice',
                    plannedFocusMin: 25,
                    plannedBreakMin: 5,
                    cyclesPlanned: 1,
                    sessionIntention: `Repair weak spot (${latestPractice.weakAreas.join(', ') || 'core gaps'}) & retest`,
                  });
              }}
            >
              Build a Stronger Case · 25m Repair Block
            </button>
          </div>
        )}
      </section>
    );
  }

  // RACHEL — CASE FILE & DELIVERABLE TRACKER
  if (studyMode === 'rachel') {
    const currentId = rachelMatterId || suggestions[0]?.suggestionId || 'custom';
    const currentCf = caseFiles[currentId] || { stage: 'INTAKE', deliverable: '', evidence: '' };

    const handleSaveCaseFile = (e) => {
      e.preventDefault();
      SoundManager.playClick();
      onUpdateStudioV2({
        caseFiles: {
          ...caseFiles,
          [currentId]: {
            stage: currentCf.stage || 'RESEARCH',
            deliverable: rachelDeliverable.trim() || currentCf.deliverable || '',
            evidence: rachelEvidence.trim() || currentCf.evidence || '',
            updatedAt: todayISO,
          },
        },
      });
      setRachelDeliverable('');
      setRachelEvidence('');
    };

    return (
      <section className="focus-card focus-method-panel" aria-label="Rachel Zane Case File">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">Hours Are Input. Deliverables Are Output.</span>
            <h2 className="focus-card__title">Case File &amp; Deliverable Spec</h2>
          </div>
        </div>

        <form className="focus-casefile-form" onSubmit={handleSaveCaseFile}>
          <select
            className="focus-select-input"
            value={currentId}
            onChange={(e) => setRachelMatterId(e.target.value)}
            aria-label="Select Matter"
          >
            {suggestions.map((s) => (
              <option key={s.suggestionId} value={s.suggestionId}>
                Matter: {s.taskTitle}
              </option>
            ))}
            <option value="custom">Custom Associate Assignment</option>
          </select>

          <div className="focus-casefile-stages" role="group" aria-label="Case File Stage">
            {CASE_STAGES.map((st) => (
              <button
                key={st}
                type="button"
                className={`focus-reason-pill ${
                  (currentCf.stage || 'INTAKE') === st ? 'focus-reason-pill--active' : ''
                }`}
                onClick={() => {
                  SoundManager.playClick();
                  onUpdateStudioV2({
                    caseFiles: {
                      ...caseFiles,
                      [currentId]: { ...currentCf, stage: st },
                    },
                  });
                }}
              >
                {st}
              </button>
            ))}
          </div>

          <input
            type="text"
            className="focus-text-input"
            value={rachelDeliverable}
            onChange={(e) => setRachelDeliverable(e.target.value)}
            placeholder={
              currentCf.deliverable
                ? `Current deliverable: ${currentCf.deliverable}`
                : 'Deliverable: What will exist when finished?'
            }
          />
          <input
            type="text"
            className="focus-text-input"
            value={rachelEvidence}
            onChange={(e) => setRachelEvidence(e.target.value)}
            placeholder={
              currentCf.evidence
                ? `Evidence: ${currentCf.evidence}`
                : 'Evidence / Verification link or note'
            }
          />
          <button type="submit" className="focus-primary-btn">
            Save Case File
          </button>
        </form>
      </section>
    );
  }

  // JESSICA / CLOSER — DECISION ROOM + PARTNER REVIEW LAUNCHER
  return (
    <section className="focus-card focus-method-panel" aria-label="Jessica Decision Room">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">Resolve Paralysis · Score Strategic Value</span>
          <h2 className="focus-card__title">Decision Room</h2>
        </div>
        <button
          type="button"
          className="pastel-btn"
          onClick={() => {
            SoundManager.playClick();
            onOpenPartnerReview && onOpenPartnerReview();
          }}
        >
          Partner Review
        </button>
      </div>

      {decisionRanked.length === 0 ? (
        <p className="focus-empty-copy">No pending matters in queue — allocate a custom block on the dial.</p>
      ) : (
        <div className="focus-decision-grid">
          <div className="focus-decision-list">
            {decisionRanked.slice(0, 4).map((item) => {
              const active = topDecision?.suggestionId === item.suggestionId;
              return (
                <div
                  key={item.suggestionId}
                  className={`focus-decision-row ${active ? 'focus-decision-row--active' : ''}`}
                >
                  <button
                    type="button"
                    className="focus-decision-row__btn"
                    onClick={() => setSelectedDecisionId(item.suggestionId)}
                  >
                    <strong>{item.taskTitle}</strong>
                    <span className="focus-tabular">Leverage Index: {item.score}</span>
                  </button>
                  <div className="focus-decision-sliders">
                    <label>
                      Weakness
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={item.weakness}
                        onChange={(e) =>
                          setDecisionWeights((prev) => ({
                            ...prev,
                            [item.suggestionId]: {
                              urgency: item.urgency,
                              value: item.value,
                              weakness: Number(e.target.value),
                            },
                          }))
                        }
                      />
                    </label>
                    <label>
                      Weight
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={item.value}
                        onChange={(e) =>
                          setDecisionWeights((prev) => ({
                            ...prev,
                            [item.suggestionId]: {
                              urgency: item.urgency,
                              weakness: item.weakness,
                              value: Number(e.target.value),
                            },
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {topDecision && (
            <div className="focus-decision-verdict">
              <span className="section-eyebrow">Recommended Priority</span>
              <h3 className="focus-decision-verdict__title">DECISION: {topDecision.taskTitle}</h3>
              <p className="focus-decision-verdict__sub">
                Highest weakness × strategic exam weight ({topDecision.score}).{' '}
                {lockMinutesRemaining > 0
                  ? `Commitment window active (${lockMinutesRemaining}m left).`
                  : 'Lock the next hour cleanly.'}
              </p>
              <div className="focus-decision-verdict__btns">
                <button
                  type="button"
                  className="focus-primary-btn"
                  onClick={() => {
                    SoundManager.playClick();
                    onExecuteDecision && onExecuteDecision(topDecision, false);
                  }}
                >
                  Decision Made — Execute
                </button>
                <button
                  type="button"
                  className="focus-ghost-btn"
                  onClick={() => {
                    SoundManager.playClick();
                    onExecuteDecision && onExecuteDecision(topDecision, true);
                  }}
                >
                  Do Not Reconsider (60m)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
