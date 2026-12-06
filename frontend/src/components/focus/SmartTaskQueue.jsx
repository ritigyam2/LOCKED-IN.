import React, { useState } from 'react';
import { FOCUS_CATEGORY_META } from '../../../../shared/focusTimer';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

const CASE_STAGES = ['INTAKE', 'RESEARCH', 'DRAFT', 'REVIEW', 'FILED'];

/**
 * Mode-Aware Smart Queue (Section 45):
 * Rory -> Reading Stack | Elle -> Case Docket | Rachel -> Assignments (Stage + Deliverable)
 * Jessica -> The Big Three + Not Today | Closer -> Closing Docket
 */
export default function SmartTaskQueue({
  studyMode = 'elle',
  suggestions = [],
  activeSuggestionId = null,
  timerLocked = false,
  bigThreeIds = [],
  caseFiles = {},
  onToggleBigThree,
  onCycleCaseStage,
  onSelectSuggestion,
  onQuickStartSuggestion,
  onEditInHome,
}) {
  const [notTodayOpen, setNotTodayOpen] = useState(false);
  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;

  const isJessicaBigThreeMode = studyMode === 'jessica' || studyMode === 'closer';
  const hasBigThreeSelected = Array.isArray(bigThreeIds) && bigThreeIds.length > 0;

  const primaryItems =
    isJessicaBigThreeMode && hasBigThreeSelected
      ? suggestions.filter((s) => bigThreeIds.includes(s.suggestionId))
      : suggestions;

  const deferredItems =
    isJessicaBigThreeMode && hasBigThreeSelected
      ? suggestions.filter((s) => !bigThreeIds.includes(s.suggestionId))
      : [];

  const renderRow = (item, isDeferred = false) => {
    const catMeta = FOCUS_CATEGORY_META[item.category] || FOCUS_CATEGORY_META.Study;
    const isSelected = activeSuggestionId === item.suggestionId;
    const isBigThree = bigThreeIds.includes(item.suggestionId);
    const cf = caseFiles[item.suggestionId] || {};
    const stage = cf.stage || 'INTAKE';

    return (
      <li
        key={item.suggestionId}
        className={`focus-queue-item ${isSelected ? 'focus-queue-item--selected' : ''} ${
          isDeferred ? 'focus-queue-item--deferred' : ''
        }`}
      >
        <button
          type="button"
          disabled={timerLocked}
          className="focus-queue-item__select"
          onClick={() => {
            SoundManager.playClick();
            onSelectSuggestion(item, cf);
          }}
          title={`Load ${item.badge} block for ${item.taskTitle}`}
        >
          <div className="focus-queue-item__top">
            <span
              className="focus-cat-dot"
              style={{ backgroundColor: catMeta.color }}
              aria-hidden="true"
            />
            <span className="focus-queue-item__title">{item.taskTitle}</span>
          </div>
          <div className="focus-queue-item__meta focus-tabular">
            <span>{item.badge}</span>
            <span>·</span>
            <span>{item.category}</span>
            <span>·</span>
            <span>Est {item.estimatedMinutes}m</span>
            {studyMode === 'rachel' && cf.deliverable && (
              <>
                <span>·</span>
                <span className="focus-queue-deliv">{cf.deliverable}</span>
              </>
            )}
          </div>
        </button>

        <div className="focus-queue-item__actions">
          {(studyMode === 'rachel' || studyMode === 'closer') && onCycleCaseStage && (
            <button
              type="button"
              className="focus-queue-tag-btn"
              onClick={() => {
                SoundManager.playClick();
                const idx = CASE_STAGES.indexOf(stage);
                const nextStage = CASE_STAGES[(idx + 1) % CASE_STAGES.length];
                onCycleCaseStage(item.suggestionId, nextStage);
              }}
              title="Advance Case File stage: INTAKE -> RESEARCH -> DRAFT -> REVIEW -> FILED"
            >
              {stage}
            </button>
          )}

          {isJessicaBigThreeMode && onToggleBigThree && (
            <button
              type="button"
              className={`focus-queue-tag-btn ${
                isBigThree ? 'focus-queue-tag-btn--active' : ''
              }`}
              onClick={() => {
                SoundManager.playClick();
                onToggleBigThree(item.suggestionId);
              }}
              title={
                isBigThree
                  ? 'Remove from The Big Three'
                  : 'Pin to The Big Three (max 3 priorities)'
              }
            >
              {isBigThree ? 'Big 3' : '+ Big 3'}
            </button>
          )}

          {!timerLocked && (
            <button
              type="button"
              className="focus-queue-start-btn"
              onClick={() => onQuickStartSuggestion(item, cf)}
              aria-label={`Load and start ${item.taskTitle}`}
              title="Load & Start immediately"
            >
              Start
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="focus-card focus-smart-queue">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">{methodSpec.queueMeta}</span>
          <h2 className="focus-card__title">{methodSpec.queueTitle}</h2>
        </div>
        <button type="button" className="pastel-btn" onClick={onEditInHome}>
          Edit Plan
        </button>
      </div>

      {isJessicaBigThreeMode && (
        <p className="focus-queue-hint">
          {hasBigThreeSelected
            ? `${bigThreeIds.length} / 3 critical outcomes pinned. Everything else waits cleanly under Not Today.`
            : 'Mark up to 3 outcomes as "+ Big 3" to filter noise and protect focus.'}
        </p>
      )}

      {suggestions.length === 0 ? (
        <p className="focus-empty-copy">
          Every scheduled unit on Home for today is complete. Type a custom focus block on the dial or add tasks on Home.
        </p>
      ) : (
        <>
          <ul className="focus-queue-list">{primaryItems.map((i) => renderRow(i, false))}</ul>

          {deferredItems.length > 0 && (
            <div className="focus-not-today">
              <button
                type="button"
                className="focus-not-today__toggle"
                onClick={() => setNotTodayOpen((v) => !v)}
              >
                <span>Not Today ({deferredItems.length})</span>
                <span>{notTodayOpen ? 'Hide' : 'Show'}</span>
              </button>
              {notTodayOpen && (
                <ul className="focus-queue-list focus-queue-list--deferred">
                  {deferredItems.map((i) => renderRow(i, true))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
