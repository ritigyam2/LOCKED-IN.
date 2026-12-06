import React, { useState } from 'react';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

const RACHEL_DELIVERABLE_CHECKS = [
  'Notes completed',
  'Problems solved',
  'Code committed',
  'Draft completed',
  'Questions logged',
  'Application submitted',
  'Revision scheduled',
];

/**
 * Character-Specific Session Completion Review + Jessica Partner Review Modal (Sections 17, 19, 27, 33, 53, 54).
 */
export function SessionCompletionModal({
  session,
  studyMode = 'elle',
  beforeRating = null,
  onDismiss,
  onSaveConfidence,
  onAddRecallRepair,
  onSaveRachelDeliverables,
}) {
  const [roryRecallChoice, setRoryRecallChoice] = useState(null);
  const [afterRating, setAfterRating] = useState(null);
  const [checkedDeliverables, setCheckedDeliverables] = useState([]);

  if (!session) return null;

  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isHighAchievement = session.status === 'completed' && Number(session.actualMinutes) >= 45;
  const imgSrc = isHighAchievement ? methodSpec.rewardHighImage : methodSpec.successImage;

  const toggleDeliverable = (label) => {
    setCheckedDeliverables((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  return (
    <div className="cal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Session Complete">
      <div className="focus-completion-modal">
        <div className="focus-completion-modal__media">
          <img src={imgSrc} alt={methodSpec.completionTitle} className="focus-completion-modal__img" />
          <span className="focus-completion-stamp">{methodSpec.completionVerb.toUpperCase()}</span>
        </div>

        <div className="focus-completion-modal__body">
          <span className="section-eyebrow">{methodSpec.heroTag}</span>
          <h2 className="focus-card__title">{methodSpec.completionTitle}</h2>
          <p className="focus-completion-meta focus-tabular">
            {session.taskTitle} · <strong>{session.actualMinutes}m</strong> focused ·{' '}
            {session.distractionCount || 0} interruptions
          </p>

          {/* Rory Mastery Check */}
          {studyMode === 'rory' && (
            <div className="focus-completion-box">
              <p className="focus-completion-box__q">Could you explain this without notes?</p>
              <div className="focus-exit-reasons">
                {['Not yet', 'Mostly', 'Absolutely'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`focus-reason-pill ${roryRecallChoice === opt ? 'focus-reason-pill--active' : ''}`}
                    onClick={() => setRoryRecallChoice(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {roryRecallChoice === 'Not yet' && onAddRecallRepair && (
                <button
                  type="button"
                  className="focus-primary-btn"
                  style={{ marginTop: '10px' }}
                  onClick={() => {
                    SoundManager.playClick();
                    onAddRecallRepair(session.taskTitle);
                    onDismiss();
                  }}
                >
                  Add 15m Recall Repair
                </button>
              )}
            </div>
          )}

          {/* Elle Post-Difficulty Calibration */}
          {studyMode === 'elle' && (
            <div className="focus-completion-box">
              <p className="focus-completion-box__q">
                How difficult was it actually? (Pre-rating: {beforeRating ?? '—'})
              </p>
              <div className="focus-rating-row">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    className={`focus-rating-btn focus-tabular ${
                      afterRating === score ? 'focus-rating-btn--active' : ''
                    }`}
                    onClick={() => {
                      SoundManager.playClick();
                      setAfterRating(score);
                      onSaveConfidence &&
                        onSaveConfidence({
                          before: beforeRating || score,
                          after: score,
                          topic: session.taskTitle,
                        });
                    }}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Rachel Deliverable Sign-Off */}
          {(studyMode === 'rachel' || studyMode === 'closer') && (
            <div className="focus-completion-box">
              <p className="focus-completion-box__q">What did you deliver?</p>
              <div className="focus-exit-reasons">
                {RACHEL_DELIVERABLE_CHECKS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`focus-reason-pill ${
                      checkedDeliverables.includes(item) ? 'focus-reason-pill--active' : ''
                    }`}
                    onClick={() => toggleDeliverable(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="focus-completion-actions">
            <button
              type="button"
              className="focus-primary-btn"
              onClick={() => {
                SoundManager.playClick();
                if (checkedDeliverables.length > 0 && onSaveRachelDeliverables) {
                  onSaveRachelDeliverables(session.taskTitle, checkedDeliverables);
                }
                onDismiss();
              }}
            >
              {studyMode === 'rachel' ? 'File Work & Close' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartnerReviewModal({
  isOpen,
  onClose,
  dailySummary,
  goalMinutes,
  bigThreeCount = 0,
  onSaveReview,
}) {
  const [lostWhere, setLostWhere] = useState('');
  const [mostValue, setMostValue] = useState('');
  const [firstMove, setFirstMove] = useState('');

  if (!isOpen) return null;

  const execRate = goalMinutes > 0 ? Math.min(100, Math.round((dailySummary.focusedMinutes / goalMinutes) * 100)) : 0;

  return (
    <div
      className="cal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Jessica Partner Review"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="focus-reports-modal focus-partner-modal">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">Jessica Pearson · End-of-Day Assessment</span>
            <h2 className="focus-card__title">PARTNER REVIEW</h2>
          </div>
          <button type="button" className="pastel-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="focus-partner-metrics focus-tabular">
          <div><span>Target</span><strong>{Math.round(goalMinutes / 60 * 10) / 10}h</strong></div>
          <div><span>Executed</span><strong>{dailySummary.focusedMinutes}m</strong></div>
          <div><span>Interruptions</span><strong>{dailySummary.distractionCount}</strong></div>
          <div><span>Big Three Pinned</span><strong>{bigThreeCount}</strong></div>
          <div><span>Execution Rate</span><strong>{execRate}%</strong></div>
        </div>

        <form
          className="focus-partner-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSaveReview && onSaveReview({ lostWhere, mostValue, firstMove, execRate });
            onClose();
          }}
        >
          <label>
            <span>WHERE DID WE LOSE?</span>
            <input type="text" className="focus-text-input" value={lostWhere} onChange={(e) => setLostWhere(e.target.value)} placeholder="Unplanned distraction, unclear scope, fatigue..." />
          </label>
          <label>
            <span>WHAT CREATED THE MOST VALUE?</span>
            <input type="text" className="focus-text-input" value={mostValue} onChange={(e) => setMostValue(e.target.value)} placeholder="Which output mattered most today?" />
          </label>
          <label>
            <span>TOMORROW&apos;S FIRST MOVE</span>
            <input type="text" className="focus-text-input" value={firstMove} onChange={(e) => setFirstMove(e.target.value)} placeholder="First 9 AM executive priority..." />
          </label>
          <button type="submit" className="focus-primary-btn">
            Save Partner Review
          </button>
        </form>
      </div>
    </div>
  );
}
