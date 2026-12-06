import React, { useId, useState } from 'react';
import {
  FOCUS_CATEGORY_META,
  FOCUS_EXIT_REASONS,
  computeRunProgress,
  formatMMSS,
} from '../../../../shared/focusTimer';
import {
  IMAGE_BY_ID,
  MODE_METHODOLOGY,
  getDialImagesForMode,
} from '../../../../shared/focusStudioV2Catalog';

const RING_RADIUS = 128;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const WATCH_INDICES = Array.from({ length: 60 }, (_, idx) => {
  const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
  const isCardinal = idx % 15 === 0;
  const isHourBaton = idx % 5 === 0;
  const innerR = isHourBaton ? 136 : 139.5;
  const outerR = 143.5;
  return {
    idx,
    isCardinal,
    isHourBaton,
    x1: 160 + innerR * Math.cos(angleRad),
    y1: 160 + innerR * Math.sin(angleRad),
    x2: 160 + outerR * Math.cos(angleRad),
    y2: 160 + outerR * Math.sin(angleRad),
    pipX: 160 + 139.5 * Math.cos(angleRad),
    pipY: 160 + 139.5 * Math.sin(angleRad),
    angleDeg: idx * 6,
  };
});

const JESSICA_PAUSE_REASONS = [
  { id: 'Emergency', isDistraction: false },
  { id: 'Water / bathroom', isDistraction: false },
  { id: 'Task research', isDistraction: false },
  { id: 'Phone', isDistraction: true },
  { id: 'Social media', isDistraction: true },
  { id: 'Avoidance', isDistraction: true },
  { id: 'Other', isDistraction: false },
];

/**
 * Focus Studio V2 Layered Editorial Instrument (Sections 4–10):
 * 1. Curated Local Photograph (fixed per session, cycles cleanly on idle)
 * 2. Mode Color Treatment + Controlled Perimeter Vignette
 * 3. Warm Semi-Transparent Paper Readability Surface (NEVER icy white slab)
 * 4. Precision Circular Chronometer Dial & Numerals
 * 5. Mode-Aware Intention, Rory 60% Mid-Block Recall Check & Jessica Pause Guard
 */
export default function FocusTimerRing({
  studyMode = 'elle',
  environmentMode = 'default',
  activeRun,
  progress,
  draftConfig,
  pinnedIntention = null,
  onStart,
  onPause,
  onResume,
  onStopWithReason,
  onSkipBreak,
  onSelectIdleMode,
  onCycleIdleImage,
  onLogDistraction,
  onSaveRecallNote,
  todayBillableMinutes = 0,
}) {
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(FOCUS_EXIT_REASONS[0]);
  const [jessicaPauseGuardOpen, setJessicaPauseGuardOpen] = useState(false);
  const [pickedPauseTag, setPickedPauseTag] = useState('');
  const [roryMidRecallDismissedForRun, setRoryMidRecallDismissedForRun] = useState('');
  const [roryMidRecallDraft, setRoryMidRecallDraft] = useState('');
  const svgUid = useId().replace(/:/g, '');

  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isIdle = !activeRun || activeRun.phase === 'idle';
  const isPaused = activeRun?.phase === 'paused';
  const isBreak =
    activeRun?.phase === 'short_break' || activeRun?.phase === 'long_break';
  const isRunning = activeRun?.phase === 'focus' || isBreak;
  const isMidnight = environmentMode === 'midnight-ivy';

  const displayProgress = isIdle
    ? computeRunProgress(
        {
          phase: 'idle',
          plannedFocusMin:
            draftConfig.idleMode === 'short_break'
              ? draftConfig.plannedBreakMin
              : draftConfig.idleMode === 'long_break'
                ? draftConfig.plannedLongBreakMin
                : draftConfig.plannedFocusMin,
        },
        0,
        { cx: 160, cy: 160, r: RING_RADIUS }
      )
    : progress;

  const dashOffset =
    RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, displayProgress.progressFraction)));

  const activeCategory = isIdle ? draftConfig.category : activeRun.category;
  const activeTaskTitle = isIdle ? draftConfig.taskTitle : activeRun.taskTitle;
  const cyclesPlanned = isIdle ? draftConfig.cyclesPlanned : activeRun.cyclesPlanned;
  const currentCycle = isIdle ? 1 : activeRun.currentCycle;
  const catMeta = FOCUS_CATEGORY_META[activeCategory] || FOCUS_CATEGORY_META.Study;

  const dialPool = getDialImagesForMode(studyMode);
  const activeImageId = !isIdle && activeRun?.dialImageId ? activeRun.dialImageId : draftConfig.dialImageId;
  const dialImageObj =
    (activeImageId && IMAGE_BY_ID[activeImageId]) || dialPool[0];

  const activeGoalLine =
    (!isIdle && activeRun?.sessionIntention) ||
    draftConfig.sessionIntention ||
    pinnedIntention?.caption ||
    '';

  const phaseLabel = isIdle
    ? draftConfig.idleMode === 'short_break'
      ? 'SHORT BREAK READY'
      : draftConfig.idleMode === 'long_break'
        ? 'LONG BREAK READY'
        : `${methodSpec.timerName} · ${methodSpec.timerStatusIdle}`
    : isPaused
      ? `PAUSED · CYCLE ${currentCycle} OF ${cyclesPlanned}`
      : isBreak
        ? activeRun.phase === 'long_break'
          ? 'LONG RESTORATIVE BREAK'
          : 'SHORT BREAK · STRETCH & HYDRATE'
        : `${methodSpec.timerName} · ${methodSpec.timerStatusLive}`;

  const bezelGradId = `watchBezel-${svgUid}`;
  const sweepGradId = `watchSweep-${svgUid}`;
  const cabochonGlowId = `watchCabochon-${svgUid}`;
  const enamelGradId = `watchEnamel-${svgUid}`;

  const interruptionsCount = Number(activeRun?.distractionCount) || 0;
  const editionStamp = methodSpec.watchEdition;

  const dx = displayProgress.tipPoint.x - 160;
  const dy = displayProgress.tipPoint.y - 160;
  const mag = Math.hypot(dx, dy) || 1;
  const handTipX = 160 + (dx / mag) * 102;
  const handTipY = 160 + (dy / mag) * 102;
  const handTailX = 160 - (dx / mag) * 18;
  const handTailY = 160 - (dy / mag) * 18;

  const showRory60Check =
    studyMode === 'rory' &&
    activeRun?.phase === 'focus' &&
    displayProgress.percentage >= 60 &&
    displayProgress.percentage < 100 &&
    roryMidRecallDismissedForRun !== activeRun.runId;

  const handlePauseClick = () => {
    if ((studyMode === 'jessica' || studyMode === 'closer') && activeRun?.phase === 'focus') {
      setPickedPauseTag('');
      setJessicaPauseGuardOpen(true);
      return;
    }
    onPause && onPause();
  };

  const formatBillableHM = (mins) => {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  const pauseSelectionMeta = JESSICA_PAUSE_REASONS.find((r) => r.id === pickedPauseTag);

  return (
    <div
      className={`focus-dial-panel focus-dial-panel--v2 ${
        isBreak ? 'focus-dial-panel--break' : ''
      } ${isRunning ? 'focus-dial-panel--live' : ''} ${
        isMidnight ? 'focus-dial-panel--midnight' : ''
      }`}
    >
      {/* Layer 1: Mode-Matched Curated Photograph (Never blurred to mud) */}
      {dialImageObj && (
        <img
          src={dialImageObj.src}
          alt=""
          aria-hidden="true"
          className="focus-dial-backdrop-img focus-dial-backdrop-img--v2"
          style={{
            objectPosition: dialImageObj.objectPosition || 'center center',
            filter: `blur(2px) saturate(${isMidnight ? 0.96 : 1.07}) brightness(${
              isMidnight ? dialImageObj.brightness * 0.74 : dialImageObj.brightness
            }) contrast(${dialImageObj.contrast})`,
          }}
        />
      )}

      {/* Layer 2 & 3: Tonal Treatment + Perimeter Vignette */}
      <div
        className="focus-dial-scrim focus-dial-scrim--v2"
        style={{ background: methodSpec.dialVeilGradient }}
        aria-hidden="true"
      />
      {isMidnight && <div className="focus-dial-midnight-veil" aria-hidden="true" />}

      {/* Layer 4+: Crisp Mode Controls + Collector Dial Framing Open Atmosphere */}
      <div className="focus-dial-stage">
        {/* Top Row: Segmented Mode Tabs + Idle Background Cycle Button */}
        <div className="focus-dial-topbar">
          <div className="focus-mode-tabs" role="tablist" aria-label="Timer Mode">
            {[
              { id: 'focus', label: 'Focus' },
              { id: 'short_break', label: 'Short Break' },
              { id: 'long_break', label: 'Long Break' },
              { id: 'quick25', label: 'Quick 25' },
            ].map((tab) => {
              const isTabActive = isIdle
                ? tab.id === 'quick25'
                  ? draftConfig.idleMode === 'focus' && draftConfig.plannedFocusMin === 25
                  : draftConfig.idleMode === tab.id &&
                    !(tab.id === 'focus' && draftConfig.plannedFocusMin === 25)
                : activeRun.phase === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  disabled={!isIdle}
                  className={`focus-mode-tab ${isTabActive ? 'focus-mode-tab--active' : ''}`}
                  onClick={() => isIdle && onSelectIdleMode && onSelectIdleMode(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {isIdle && dialPool.length > 1 && onCycleIdleImage && (
            <button
              type="button"
              className="focus-dial-scene-btn"
              onClick={() => onCycleIdleImage(dialPool)}
              title={`Scene: ${dialImageObj?.label || ''} (Click to preview next ${methodSpec.name} backdrop)`}
            >
              Switch Desk Scene
            </button>
          )}
        </div>

        {/* Mode-Specific Top Badge (Rachel Billables / Active Intention) */}
        <div className="focus-dial-ribbons">
          {studyMode === 'rachel' && (
            <span className="focus-billable-pill focus-tabular">
              Today&apos;s Billables: <strong>{formatBillableHM(todayBillableMinutes)}</strong>
            </span>
          )}
          {activeGoalLine && (
            <div className="focus-pinned-intention">
              <span className="focus-pinned-intention__star" aria-hidden="true">✦</span>
              <span>
                {studyMode === 'rachel'
                  ? `Deliverable: ${activeGoalLine}`
                  : studyMode === 'rory'
                    ? `Goal: ${activeGoalLine}`
                    : activeGoalLine}
              </span>
            </div>
          )}
        </div>

        {/* Layers 4–7: Translucent Warm Paper Watch Interior & Horology Instrument */}
        <div className="focus-ring-wrap focus-ring-wrap--v2">
          <svg
            className="focus-ring-svg"
            viewBox="0 0 320 320"
            role="img"
            aria-label={`${phaseLabel} ${formatMMSS(displayProgress.remainingSeconds)} remaining`}
          >
            <defs>
              <linearGradient id={bezelGradId} x1="15%" y1="10%" x2="85%" y2="90%">
                <stop offset="0%" stopColor="var(--focus-bezel-a, #f1dec0)" />
                <stop offset="48%" stopColor="var(--focus-bezel-b, #c59b57)" />
                <stop offset="100%" stopColor="var(--focus-bezel-c, #e5c68f)" />
              </linearGradient>

              <linearGradient id={sweepGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isBreak ? '#6d845c' : 'var(--focus-accent)'} />
                <stop offset="100%" stopColor={isBreak ? '#9cb38a' : 'var(--focus-gold, #c9a25e)'} />
              </linearGradient>

              <radialGradient id={cabochonGlowId}>
                <stop offset="0%" stopColor={isBreak ? '#6d845c' : 'var(--focus-accent)'} stopOpacity="0.6" />
                <stop offset="100%" stopColor={isBreak ? '#6d845c' : 'var(--focus-accent)'} stopOpacity="0" />
              </radialGradient>

              <radialGradient id={enamelGradId} cx="42%" cy="34%" r="68%">
                <stop
                  offset="0%"
                  stopColor={isMidnight ? 'rgba(38, 31, 50, 0.86)' : 'rgba(255, 253, 249, 0.90)'}
                />
                <stop
                  offset="100%"
                  stopColor={isMidnight ? 'rgba(20, 16, 28, 0.84)' : methodSpec.dialPaperBg}
                />
              </radialGradient>
            </defs>

            {/* Sculpted Crown & Chrono Pushers */}
            <g aria-hidden="true" transform="translate(309, 160)">
              <rect x="-3" y="-34" width="6" height="10" rx="2" transform="rotate(-14 0 -29)" fill={`url(#${bezelGradId})`} stroke="var(--focus-bezel-b, #a88749)" strokeWidth="0.6" />
              <rect x="-1" y="-11" width="8.5" height="22" rx="3" fill={`url(#${bezelGradId})`} stroke="var(--focus-bezel-b, #a88749)" strokeWidth="0.7" />
              <rect x="-3" y="24" width="6" height="10" rx="2" transform="rotate(14 0 29)" fill={`url(#${bezelGradId})`} stroke="var(--focus-bezel-b, #a88749)" strokeWidth="0.6" />
            </g>

            {/* Outer Metallic Fluted Case Rim */}
            <circle cx="160" cy="160" r="153" fill="none" stroke={`url(#${bezelGradId})`} strokeWidth="4" opacity="0.96" />
            <circle cx="160" cy="160" r="149.5" fill="none" stroke="rgba(255,255,255,0.52)" strokeWidth="1.25" strokeDasharray="1.8 2.4" />
            <circle cx="160" cy="160" r="146" fill="none" stroke="var(--focus-border)" strokeWidth="0.9" opacity="0.78" />

            {/* Warm Semi-Transparent Enamel Paper Interior (Layer 4) */}
            <circle
              cx="160"
              cy="160"
              r="116"
              fill={`url(#${enamelGradId})`}
              stroke={`url(#${bezelGradId})`}
              strokeWidth="1.4"
            />
            <circle cx="160" cy="160" r="110.5" fill="none" stroke="var(--focus-border)" strokeWidth="0.75" strokeDasharray="1.5 3.5" opacity="0.75" />
            <circle cx="160" cy="160" r="90" fill="none" stroke="var(--focus-gold, #c9a25e)" strokeWidth="0.6" opacity="0.28" />

            {/* Cardinal Roman Numerals */}
            <g
              aria-hidden="true"
              fill="var(--focus-gold, #a88749)"
              fontFamily="var(--font-serif)"
              fontSize="10.2"
              fontWeight="700"
              letterSpacing="0.8"
              opacity="0.76"
            >
              <text x="160" y="61" textAnchor="middle">XII</text>
              <text x="259" y="164" textAnchor="middle">III</text>
              <text x="61" y="164" textAnchor="middle">IX</text>
            </g>

            {/* 60 Precision Watchmaker Ticks + Diamonds */}
            <g aria-hidden="true">
              {WATCH_INDICES.map((tick) =>
                tick.isCardinal ? (
                  <g key={tick.idx} transform={`translate(${tick.pipX}, ${tick.pipY}) rotate(${tick.angleDeg + 45})`}>
                    <rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx="0.6" fill={`url(#${bezelGradId})`} stroke="var(--focus-accent-deep)" strokeWidth="0.45" />
                  </g>
                ) : (
                  <line
                    key={tick.idx}
                    className={tick.isHourBaton ? 'focus-tick-baton' : 'focus-tick-minor'}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                    stroke={tick.isHourBaton ? 'var(--focus-gold, #b8904e)' : 'var(--focus-muted)'}
                    strokeWidth={tick.isHourBaton ? '1.6' : '0.85'}
                    strokeLinecap="round"
                  />
                )
              )}
            </g>

            {/* Sweeping Skeleton Chronometer Hand */}
            <g aria-hidden="true" opacity="0.34">
              <line x1={handTailX} y1={handTailY} x2={handTipX} y2={handTipY} stroke={isBreak ? '#6d845c' : 'var(--focus-gold, #b8904e)'} strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="160" cy="160" r="2.8" fill="var(--focus-gold, #b8904e)" />
            </g>

            {/* Precision Progress Groove & Sweep (exact r = 128) */}
            <circle cx="160" cy="160" r={RING_RADIUS} fill="none" stroke="var(--focus-track)" strokeWidth="8" opacity="0.88" />
            <circle
              cx="160"
              cy="160"
              r={RING_RADIUS}
              fill="none"
              stroke={`url(#${sweepGradId})`}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 160 160)"
              style={{ transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease' }}
            />

            {/* Luminous Pearl Cabochon Bead */}
            <g transform={`translate(${displayProgress.tipPoint.x}, ${displayProgress.tipPoint.y})`} className="focus-ring-cabochon">
              <circle cx="0" cy="0" r="9.5" fill={`url(#${cabochonGlowId})`} />
              <circle cx="0" cy="0" r="5.1" fill="var(--focus-bg)" stroke={isBreak ? '#6d845c' : 'var(--focus-accent)'} strokeWidth="2" />
              <circle cx="-1.1" cy="-1.2" r="1.4" fill="#ffffff" opacity="0.92" />
            </g>

            <text
              x="160"
              y="260"
              textAnchor="middle"
              fill="var(--focus-gold, #a88749)"
              fontSize="7.3"
              fontWeight="700"
              letterSpacing="2.1"
              opacity="0.90"
            >
              {editionStamp}
            </text>
          </svg>

          {/* Center Watch Typography Layer */}
          <div className="focus-ring-center">
            <div className="focus-ring-phase-row">
              {isRunning && <span className="focus-ring-live-dot" aria-hidden="true" />}
              <span className="focus-ring-phase">{phaseLabel}</span>
            </div>

            <div className="focus-ring-clock focus-tabular">
              {formatMMSS(displayProgress.remainingSeconds)}
            </div>

            <div className="focus-ring-task-pill" title={activeTaskTitle}>
              <span className="focus-ring-task-dot" style={{ backgroundColor: catMeta.color }} aria-hidden="true" />
              <span className="focus-ring-task-text">
                {activeTaskTitle || 'Focused Study Block'}
              </span>
            </div>

            <div className="focus-ring-subdial focus-tabular">
              <span>{displayProgress.percentage}% elapsed</span>
              {!isIdle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{interruptionsCount} interruptions</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quiet Mid-Session Rory 60% Recall Check */}
        {showRory60Check && (
          <div className="focus-rory-midcheck" role="region" aria-label="Rory Recall Check">
            <span className="section-eyebrow">Rory Check (60%)</span>
            <p className="focus-rory-midcheck__q">
              Close the material. What are the three most important ideas you remember?
            </p>
            <div className="focus-rory-midcheck__form">
              <input
                type="text"
                className="focus-text-input"
                value={roryMidRecallDraft}
                onChange={(e) => setRoryMidRecallDraft(e.target.value)}
                placeholder="Jot key ideas into your Commonplace Book..."
              />
              <button
                type="button"
                className="pastel-btn"
                onClick={() => {
                  if (roryMidRecallDraft.trim() && onSaveRecallNote) {
                    onSaveRecallNote(roryMidRecallDraft.trim());
                  }
                  setRoryMidRecallDraft('');
                  setRoryMidRecallDismissedForRun(activeRun.runId);
                }}
              >
                Save &amp; Dismiss
              </button>
              <button
                type="button"
                className="focus-ghost-btn"
                onClick={() => setRoryMidRecallDismissedForRun(activeRun.runId)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Cycle Jewel Stepper */}
        <div className="focus-cycle-beads" aria-label={`Cycle ${currentCycle} of ${cyclesPlanned}`}>
          <div className="focus-cycle-dots">
            {Array.from({ length: cyclesPlanned }).map((_, idx) => {
              const cycleNum = idx + 1;
              const completed = !isIdle && cycleNum < currentCycle;
              const current = !isIdle && cycleNum === currentCycle;
              return (
                <span
                  key={cycleNum}
                  className={`focus-cycle-dot ${completed ? 'focus-cycle-dot--done' : ''} ${
                    current ? 'focus-cycle-dot--current' : ''
                  }`}
                  title={`Cycle ${cycleNum}`}
                />
              );
            })}
          </div>
          <span className="focus-cycle-caption focus-tabular">
            Cycle {currentCycle} of {cyclesPlanned} · {Math.max(0, cyclesPlanned - 1)}{' '}
            {cyclesPlanned - 1 === 1 ? 'rest break' : 'rest breaks'}
          </span>
        </div>

        {/* Action Strip */}
        {!confirmExitOpen && !jessicaPauseGuardOpen && (
          <div className="focus-dial-actions">
            {isIdle && (
              <button
                type="button"
                className="focus-primary-btn"
                onClick={() => onStart && onStart()}
              >
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                  <path d="M4.2 3.1v9.8l8.1-4.9-8.1-4.9Z" fill="currentColor" />
                </svg>
                <span>
                  {draftConfig.idleMode === 'focus'
                    ? methodSpec.timerCtaStart
                    : 'Start Break Timer'}
                </span>
              </button>
            )}
            {isRunning && (
              <>
                <button type="button" className="focus-primary-btn" onClick={handlePauseClick}>
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path d="M4.5 3.3h2.4v9.4H4.5zm4.6 0h2.4v9.4H9.1z" fill="currentColor" />
                  </svg>
                  <span>Pause</span>
                </button>
                {isBreak && (
                  <button type="button" className="focus-secondary-btn" onClick={onSkipBreak}>
                    Next Focus Cycle
                  </button>
                )}
                <button
                  type="button"
                  className="focus-ghost-btn"
                  onClick={() => setConfirmExitOpen(true)}
                >
                  End Early
                </button>
              </>
            )}
            {isPaused && (
              <>
                <button type="button" className="focus-primary-btn" onClick={onResume}>
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path d="M4.2 3.1v9.8l8.1-4.9-8.1-4.9Z" fill="currentColor" />
                  </svg>
                  <span>{methodSpec.timerCtaResume}</span>
                </button>
                <button
                  type="button"
                  className="focus-ghost-btn"
                  onClick={() => setConfirmExitOpen(true)}
                >
                  Save &amp; End
                </button>
              </>
            )}
          </div>
        )}

        {/* Section 38 · Jessica / Closer Non-Trapping Interruption Check on Pause */}
        {jessicaPauseGuardOpen && (
          <div className="focus-exit-card" role="region" aria-label="Interruption Check">
            <p className="focus-exit-card__title">
              Why are you leaving the block?
            </p>
            <div className="focus-exit-reasons">
              {JESSICA_PAUSE_REASONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`focus-reason-pill ${
                    pickedPauseTag === item.id ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => setPickedPauseTag(item.id)}
                >
                  {item.id}
                </button>
              ))}
            </div>
            {pauseSelectionMeta?.isDistraction && (
              <p className="focus-exit-card__warn">Not a priority.</p>
            )}
            <div className="focus-exit-card__btns">
              <button
                type="button"
                className="focus-primary-btn"
                onClick={() => setJessicaPauseGuardOpen(false)}
              >
                Return to Work
              </button>
              <button
                type="button"
                className="focus-ghost-btn"
                onClick={() => {
                  if (pauseSelectionMeta?.isDistraction && onLogDistraction) {
                    onLogDistraction();
                  }
                  setJessicaPauseGuardOpen(false);
                  onPause && onPause();
                }}
              >
                Pause Anyway
              </button>
            </div>
          </div>
        )}

        {confirmExitOpen && (
          <div className="focus-exit-card" role="region" aria-label="Session Exit Reason">
            <p className="focus-exit-card__title">
              Ending early logs focused minutes (&ge;1m) cleanly. What pulled your attention?
            </p>
            <div className="focus-exit-reasons">
              {FOCUS_EXIT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  className={`focus-reason-pill ${
                    selectedReason === reason ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => setSelectedReason(reason)}
                >
                  {reason}
                </button>
              ))}
            </div>
            <div className="focus-exit-card__btns">
              <button
                type="button"
                className="focus-secondary-btn"
                onClick={() => setConfirmExitOpen(false)}
              >
                Stay Locked In
              </button>
              <button
                type="button"
                className="focus-primary-btn"
                onClick={() => {
                  setConfirmExitOpen(false);
                  onStopWithReason({ exitReason: selectedReason, logPartial: true });
                }}
              >
                Log &amp; Stop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
