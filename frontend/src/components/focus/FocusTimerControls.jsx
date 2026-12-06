import React from 'react';
import {
  FOCUS_CATEGORIES,
  FOCUS_CATEGORY_META,
  clampNumber,
} from '../../../../shared/focusTimer';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

const DURATION_PRESETS = [
  { id: '25-5', label: '25 / 5', focus: 25, breakMin: 5, cycles: 4 },
  { id: '50-10', label: '50 / 10', focus: 50, breakMin: 10, cycles: 4 },
  { id: '60-10', label: '60 / 10', focus: 60, breakMin: 10, cycles: 3 },
  { id: '90-15', label: '90 / 15', focus: 90, breakMin: 15, cycles: 2 },
];

/**
 * Custom Task Label, Mode-Specific Intention / Deliverable, Categories, Subject & Steppers.
 */
export default function FocusTimerControls({
  studyMode = 'elle',
  draftConfig,
  onChangeDraft,
  subjects = [],
  disabled = false,
}) {
  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;

  const updateField = (patch) => {
    if (disabled || typeof onChangeDraft !== 'function') return;
    onChangeDraft(patch);
  };

  const intentionLabel =
    studyMode === 'rory'
      ? 'Before You Begin — Explain Without Notes'
      : studyMode === 'rachel'
        ? 'Deliverable — What Will Exist When Done?'
        : studyMode === 'jessica' || studyMode === 'closer'
          ? 'Strategic Objective'
          : 'Measurable Case Target';

  const intentionPlaceholder =
    studyMode === 'rory'
      ? "e.g. Explain Banker's Algorithm safety check without notes..."
      : studyMode === 'rachel'
        ? 'e.g. 20 solved normalization questions + error log'
        : studyMode === 'jessica' || studyMode === 'closer'
          ? 'e.g. Finish Unit 4 + 20 closed-book PYQs'
          : 'e.g. Solve 15 DP problems independently >= 85%...';

  return (
    <div className={`focus-controls-box ${disabled ? 'focus-controls-box--locked' : ''}`}>
      {/* Task Label Input */}
      <div className="focus-field">
        <label htmlFor="focus-task-label-input" className="focus-field__label">
          {studyMode === 'rachel'
            ? 'Matter / Assignment Label'
            : studyMode === 'rory'
              ? 'Reading / Study Topic'
              : 'Focus Block Label'}
        </label>
        <input
          id="focus-task-label-input"
          type="text"
          maxLength={140}
          disabled={disabled}
          value={draftConfig.taskTitle}
          onChange={(e) => updateField({ taskTitle: e.target.value, suggestionId: null })}
          placeholder="e.g. DAA Dynamic Programming Unit 3..."
          className="focus-text-input"
        />
      </div>

      {/* Mode-Aware Intention / Deliverable + Quick Intention Chips */}
      <div className="focus-field">
        <label htmlFor="focus-intention-input" className="focus-field__label">
          {intentionLabel}
        </label>
        <input
          id="focus-intention-input"
          type="text"
          maxLength={160}
          disabled={disabled}
          value={draftConfig.sessionIntention || ''}
          onChange={(e) => updateField({ sessionIntention: e.target.value })}
          placeholder={intentionPlaceholder}
          className="focus-text-input"
        />
        <div className="focus-intention-chips" role="group" aria-label="Intention Mode">
          {methodSpec.intentions.map((chip) => {
            const active = draftConfig.intentionType === chip;
            return (
              <button
                key={chip}
                type="button"
                disabled={disabled}
                className={`focus-reason-pill ${active ? 'focus-reason-pill--active' : ''}`}
                onClick={() => {
                  SoundManager.playClick();
                  updateField({
                    intentionType: chip,
                    sessionIntention: draftConfig.sessionIntention || chip,
                  });
                }}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      {/* Elle Confidence Calibration Pre-Session (Section 26) */}
      {studyMode === 'elle' && (
        <div className="focus-field focus-calibration-strip">
          <span className="focus-field__label">
            How intimidating does this feel? ({draftConfig.elleBeforeRating ?? 'Optional'})
          </span>
          <div className="focus-rating-row" role="group" aria-label="Pre-session intimidation 1 to 5">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                disabled={disabled}
                className={`focus-rating-btn focus-tabular ${
                  draftConfig.elleBeforeRating === score ? 'focus-rating-btn--active' : ''
                }`}
                onClick={() => {
                  SoundManager.playClick();
                  updateField({ elleBeforeRating: score });
                }}
              >
                {score}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category Tags */}
      <div className="focus-field">
        <span className="focus-field__label">Task Category</span>
        <div className="focus-cat-pills" role="group" aria-label="Task Category">
          {FOCUS_CATEGORIES.map((cat) => {
            const meta = FOCUS_CATEGORY_META[cat];
            const active = draftConfig.category === cat;
            return (
              <button
                key={cat}
                type="button"
                disabled={disabled}
                className={`focus-cat-pill ${active ? 'focus-cat-pill--active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  SoundManager.playClick();
                  updateField({ category: cat });
                }}
              >
                <span
                  className="focus-cat-dot"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Linked Subject & Quick Presets Row */}
      <div className="focus-controls-split">
        <div className="focus-field">
          <label htmlFor="focus-subject-select" className="focus-field__label">
            Link Subject (Optional)
          </label>
          <select
            id="focus-subject-select"
            disabled={disabled}
            value={draftConfig.subjectId || ''}
            onChange={(e) => updateField({ subjectId: e.target.value || null })}
            className="focus-select-input"
          >
            <option value="">General Deep Work</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.shortName || sub.name} ({sub.code})
              </option>
            ))}
          </select>
        </div>

        <div className="focus-field">
          <span className="focus-field__label">Quick Presets</span>
          <div className="focus-preset-row">
            {DURATION_PRESETS.map((p) => {
              const active =
                draftConfig.plannedFocusMin === p.focus &&
                draftConfig.plannedBreakMin === p.breakMin;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  className={`focus-preset-chip focus-tabular ${
                    active ? 'focus-preset-chip--active' : ''
                  }`}
                  onClick={() => {
                    SoundManager.playClick();
                    updateField({
                      idleMode: 'focus',
                      plannedFocusMin: p.focus,
                      plannedBreakMin: p.breakMin,
                      cyclesPlanned: p.cycles,
                    });
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Durations & Break Count Steppers */}
      <div className="focus-steppers-grid">
        <div className="focus-mini-stepper">
          <span className="focus-mini-stepper__lbl">Focus Min</span>
          <div className="focus-mini-stepper__ctrl">
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.plannedFocusMin <= 5}
              onClick={() =>
                updateField({
                  plannedFocusMin: clampNumber(draftConfig.plannedFocusMin - 5, 5, 180, 50),
                })
              }
              aria-label="Decrease focus minutes"
            >
              −
            </button>
            <strong className="focus-tabular">{draftConfig.plannedFocusMin}m</strong>
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.plannedFocusMin >= 180}
              onClick={() =>
                updateField({
                  plannedFocusMin: clampNumber(draftConfig.plannedFocusMin + 5, 5, 180, 50),
                })
              }
              aria-label="Increase focus minutes"
            >
              +
            </button>
          </div>
        </div>

        <div className="focus-mini-stepper">
          <span className="focus-mini-stepper__lbl">Break Min</span>
          <div className="focus-mini-stepper__ctrl">
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.plannedBreakMin <= 1}
              onClick={() =>
                updateField({
                  plannedBreakMin: clampNumber(draftConfig.plannedBreakMin - 1, 1, 45, 10),
                })
              }
              aria-label="Decrease break minutes"
            >
              −
            </button>
            <strong className="focus-tabular">{draftConfig.plannedBreakMin}m</strong>
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.plannedBreakMin >= 45}
              onClick={() =>
                updateField({
                  plannedBreakMin: clampNumber(draftConfig.plannedBreakMin + 1, 1, 45, 10),
                })
              }
              aria-label="Increase break minutes"
            >
              +
            </button>
          </div>
        </div>

        <div className="focus-mini-stepper">
          <span className="focus-mini-stepper__lbl">Cycles / Breaks</span>
          <div className="focus-mini-stepper__ctrl">
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.cyclesPlanned <= 1}
              onClick={() =>
                updateField({
                  cyclesPlanned: clampNumber(draftConfig.cyclesPlanned - 1, 1, 8, 4),
                })
              }
              aria-label="Decrease number of cycles"
            >
              −
            </button>
            <strong className="focus-tabular">{draftConfig.cyclesPlanned}x</strong>
            <button
              type="button"
              className="focus-step-btn"
              disabled={disabled || draftConfig.cyclesPlanned >= 8}
              onClick={() =>
                updateField({
                  cyclesPlanned: clampNumber(draftConfig.cyclesPlanned + 1, 1, 8, 4),
                })
              }
              aria-label="Increase number of cycles"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {disabled && (
        <p className="focus-controls-hint">
          Timer settings are locked while a block is active. Pause or end early to edit.
        </p>
      )}
    </div>
  );
}
