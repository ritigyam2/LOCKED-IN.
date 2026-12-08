import React, { useMemo, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import {
  FOCUS_MOOD_CATALOG,
  FOCUS_PAGE_SUBQUOTE,
  FOCUS_PAGE_TITLE,
  normalizeStudyMood,
} from '../../../shared/focusTimer';
import {
  MODE_METHODOLOGY,
  getDialImagesForMode,
} from '../../../shared/focusStudioV2Catalog';
import { buildDailyFocusSummary, deriveFocusSuggestions } from '../../../shared/focusAnalytics';
import { SoundManager } from '../utils/SoundManager';
import MoodThemeSwitcher from '../components/focus/MoodThemeSwitcher';
import DailyGoalProgressBar from '../components/focus/DailyGoalProgressBar';
import FocusTimerRing from '../components/focus/FocusTimerRing';
import FocusTimerControls from '../components/focus/FocusTimerControls';
import SmartTaskQueue from '../components/focus/SmartTaskQueue';
import StudyBuddyCard from '../components/focus/StudyBuddyCard';
import AmbientAudioBar from '../components/focus/AmbientAudioBar';
import BreathingModal from '../components/focus/BreathingModal';
import StrictFocusOverlay from '../components/focus/StrictFocusOverlay';
import FocusGarden from '../components/focus/FocusGarden';
import FocusReportsModal from '../components/focus/FocusReportsModal';
import ModeMethodologyPanel from '../components/focus/ModeMethodologyPanel';
import DailyIdentityModal from '../components/focus/DailyIdentityModal';
import {
  PartnerReviewModal,
  SessionCompletionModal,
} from '../components/focus/SessionCompletionModal';

const DEFAULT_VISION_POSTERS = [
  {
    id: 'manifest-aplus',
    src: '/assets/focus/posters/manifest-a-plus.jfif',
    caption: '100 A+ Standard',
    mantra: 'High grades come from quiet consistency long before exam week.',
  },
  {
    id: 'trench-matcha',
    src: '/assets/focus/posters/trench-matcha.jpg',
    caption: 'Matcha & Classics',
    mantra: 'Open heavy books cleanly and execute with zero theatrical procrastination.',
  },
  {
    id: 'ribbon-study',
    src: '/assets/focus/posters/ribbon-study.jpg',
    caption: 'Deep Close Reading',
    mantra: 'Stay on the page until every concept clicks effortlessly.',
  },
  {
    id: 'notebook-coffee',
    src: '/assets/focus/posters/notebook-coffee.jpg',
    caption: 'Handwritten Mastery',
    mantra: 'Every solved problem builds calm confidence under exam lights.',
  },
  {
    id: 'chalkboard-physics',
    src: '/assets/focus/posters/chalkboard-physics.jpg',
    caption: 'First-Principles Flow',
    mantra: 'Derive cleanly, test every edge case, zero shortcuts.',
  },
  {
    id: 'discipline-grad',
    src: '/assets/focus/posters/discipline-grad.jfif',
    caption: 'Discipline.',
    mantra: 'Discipline carries you when fleeting willpower fades.',
  },
];

const MIDNIGHT_TITLES = {
  rory: 'YALE LIBRARY AFTER HOURS',
  elle: 'LATE-NIGHT CASE PREP',
  rachel: 'AFTER-HOURS ASSOCIATE',
  jessica: 'THE FIRM AFTER MIDNIGHT',
  closer: 'CLOSING NIGHT',
};

/**
 * Page 2 ("Focus Studio" nav tab / "STRAIGHT *A GIRL"):
 * Character-driven Study Operating System:
 * Rory Gilmore · Elle Woods · Rachel Zane · Jessica Pearson · Closer Mode + Midnight Ivy Modifier
 */
export default function FocusPlannerPage({ onNavigate }) {
  const {
    todayISO,
    dailyPlans,
    units,
    subjects,
    customScheduleTasks,
    focusSettings,
    focusActiveRun,
    focusProgress,
    focusSessions,
    focusGarden,
    selectedSeedKey,
    setSelectedSeedKey,
    updateFocusSettings,
    updateFocusV2State,
    startTimerSession,
    pauseTimerSession,
    resumeTimerSession,
    stopTimerSession,
    skipBreakToNextFocus,
    incrementFocusDistraction,
    recordFocusSession,
    deleteFocusSession,
    updateFocusGardenItem,
    lastCompletedFocusSession,
    dismissCompletedFocusSession,
    streakStats,
    streamDockOpen,
    streamDockMinimized,
    setStreamDockMinimized,
    openStreamDock,
    closeStreamDock,
  } = useStudy();

  const { studyMode, environmentMode } = normalizeStudyMood(
    focusSettings?.activeMood,
    focusSettings?.environmentMode
  );
  const moodSpec = FOCUS_MOOD_CATALOG[studyMode] || FOCUS_MOOD_CATALOG.elle;
  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isMidnight = environmentMode === 'midnight-ivy';
  const studioV2 = focusSettings?.studioV2 || {};

  const [breathingOpen, setBreathingOpen] = useState(false);
  const [strictOverlayOpen, setStrictOverlayOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [partnerReviewOpen, setPartnerReviewOpen] = useState(false);
  const [visionFilterMode, setVisionFilterMode] = useState('mode'); // 'mode' | 'all'

  const [pinnedPosterId, setPinnedPosterId] = useState('manifest-aplus');
  const [flippedPosterId, setFlippedPosterId] = useState(null);
  const [customIntention, setCustomIntention] = useState('');

  const [draftConfig, setDraftConfig] = useState(() => ({
    idleMode: 'focus',
    suggestionId: null,
    taskTitle: 'Deep Focus Block',
    category: 'Study',
    subjectId: null,
    unitId: null,
    plannedFocusMin: focusSettings?.defaultFocusMin ?? 50,
    plannedBreakMin: focusSettings?.defaultBreakMin ?? 10,
    plannedLongBreakMin: focusSettings?.defaultLongBreakMin ?? 20,
    cyclesPlanned: focusSettings?.defaultCycles ?? 4,
    dialImageId: getDialImagesForMode(studyMode)[0]?.id || '',
    sessionIntention: '',
    intentionType: '',
    elleBeforeRating: null,
  }));

  const isTimerActive = focusActiveRun && focusActiveRun.phase !== 'idle';
  const showIdentityModal =
    !isTimerActive && studioV2.lastDailyRitualDate && studioV2.lastDailyRitualDate !== todayISO
      ? true
      : !isTimerActive && !studioV2.lastDailyRitualDate;

  const dailySummary = useMemo(
    () =>
      buildDailyFocusSummary({
        dateISO: todayISO,
        sessions: focusSessions,
        subjects,
        dailyGoalHours: focusSettings?.dailyGoalHours ?? 6,
      }),
    [todayISO, focusSessions, subjects, focusSettings?.dailyGoalHours]
  );

  const suggestedTasks = useMemo(
    () =>
      deriveFocusSuggestions({
        dateISO: todayISO,
        dailyPlans,
        units,
        customScheduleTasks,
        preferredFocusMin: focusSettings?.defaultFocusMin ?? 50,
      }).slice(0, 6),
    [todayISO, dailyPlans, units, customScheduleTasks, focusSettings?.defaultFocusMin]
  );

  const pinnedIntention = useMemo(() => {
    if (customIntention.trim()) {
      return { caption: customIntention.trim(), mantra: customIntention.trim() };
    }
    return DEFAULT_VISION_POSTERS.find((p) => p.id === pinnedPosterId) || null;
  }, [customIntention, pinnedPosterId]);

  const handleUpdateDraft = (patch) => {
    setDraftConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectMode = (nextModeId) => {
    updateFocusSettings({ activeMood: nextModeId });
    const nextPool = getDialImagesForMode(nextModeId);
    setDraftConfig((prev) => ({
      ...prev,
      dialImageId: nextPool[0]?.id || '',
    }));
  };

  const handleSelectIdleMode = (mode) => {
    if (mode === 'quick25') {
      handleUpdateDraft({ idleMode: 'focus', plannedFocusMin: 25, plannedBreakMin: 5 });
    } else if (mode === 'focus') {
      handleUpdateDraft({
        idleMode: 'focus',
        plannedFocusMin:
          draftConfig.plannedFocusMin === 25
            ? focusSettings?.defaultFocusMin ?? 50
            : draftConfig.plannedFocusMin,
      });
    } else {
      handleUpdateDraft({ idleMode: mode });
    }
  };

  const handleStartFromDraft = (overrideConfig = null) => {
    const cfg = overrideConfig ? { ...draftConfig, ...overrideConfig } : draftConfig;
    updateFocusSettings({
      defaultFocusMin: cfg.plannedFocusMin,
      defaultBreakMin: cfg.plannedBreakMin,
      defaultCycles: cfg.cyclesPlanned,
    });
    startTimerSession({
      taskTitle: cfg.taskTitle,
      category: cfg.category,
      subjectId: cfg.subjectId,
      unitId: cfg.unitId,
      mood: studyMode,
      initialPhase:
        cfg.idleMode === 'short_break' || cfg.idleMode === 'long_break'
          ? cfg.idleMode
          : 'focus',
      plannedFocusMin: cfg.plannedFocusMin,
      plannedBreakMin: cfg.plannedBreakMin,
      plannedLongBreakMin: cfg.plannedLongBreakMin,
      cyclesPlanned: cfg.cyclesPlanned,
      currentCycle: 1,
      dialImageId: cfg.dialImageId || undefined,
      sessionIntention: cfg.sessionIntention || pinnedIntention?.caption || '',
      modeMeta: {
        intentionType: cfg.intentionType || '',
        elleBeforeRating: cfg.elleBeforeRating ?? null,
      },
    });
    if (focusSettings?.strictModeDefault) {
      setStrictOverlayOpen(true);
    }
  };

  const applySuggestionToDraft = (item, caseFile = {}) => ({
    idleMode: 'focus',
    suggestionId: item.suggestionId,
    taskTitle: item.taskTitle,
    category: item.category,
    subjectId: item.subjectId,
    unitId: item.unitId,
    plannedFocusMin: item.focusMinutes,
    plannedBreakMin: item.breakMinutes,
    plannedLongBreakMin: focusSettings?.defaultLongBreakMin ?? 20,
    cyclesPlanned: item.cyclesPlanned,
    sessionIntention: caseFile?.deliverable || draftConfig.sessionIntention || '',
  });

  // Compute compact Mode Pact summary string using verified existing data
  const bigThreeIds = Array.isArray(studioV2.bigThreeIds) ? studioV2.bigThreeIds : [];
  const caseFiles = studioV2.caseFiles || {};
  const practiceLogs = Array.isArray(studioV2.practiceLogs) ? studioV2.practiceLogs : [];
  const commonplace = Array.isArray(studioV2.commonplace) ? studioV2.commonplace : [];

  const filedTodayCount = Object.values(caseFiles).filter((cf) => cf?.stage === 'FILED').length;
  const latestAcc = practiceLogs[0]?.accuracy ?? null;

  const modePactSummary = useMemo(() => {
    if (studyMode === 'rory') return `${commonplace.length} commonplace captures`;
    if (studyMode === 'elle') {
      return latestAcc !== null ? `Latest accuracy ${latestAcc}%` : `${practiceLogs.length} practice logs`;
    }
    if (studyMode === 'rachel') return `${filedTodayCount} filed deliverables`;
    if (studyMode === 'jessica') return `${bigThreeIds.length}/3 Big Three pinned`;
    return `${bigThreeIds.length} critical matters`;
  }, [studyMode, commonplace.length, latestAcc, practiceLogs.length, filedTodayCount, bigThreeIds.length]);

  // Combined Vision Reminders: filtered mode presets + preserved custom posters
  const displayedPosters = useMemo(() => {
    const modeCards = (methodSpec.visionFilters || []).map((vf, idx) => ({
      id: `${studyMode}-v-${idx}`,
      src: vf.src,
      caption: `${vf.tag} · ${vf.title}`,
      mantra: `${methodSpec.name} Focus Anchor — ${vf.title}`,
    }));
    return visionFilterMode === 'mode' ? modeCards : [...modeCards, ...DEFAULT_VISION_POSTERS];
  }, [methodSpec, studyMode, visionFilterMode]);

  const goalTotalMinutes = Math.round((focusSettings?.dailyGoalHours ?? 6) * 60);

  return (
    <div
      className="focus-studio-root"
      data-focus-mood={studyMode}
      data-focus-env={environmentMode}
    >
      {/* Scenic Character Hero Title Banner */}
      <section className="focus-hero-card">
        <img
          src={moodSpec.heroImage}
          alt=""
          aria-hidden="true"
          className="focus-hero-backdrop-img"
        />
        <div className="focus-hero-scrim" aria-hidden="true" />

        <div className="focus-hero-content">
          <div className="focus-hero-card__top">
            <div className="focus-hero-titles">
              <span className="section-eyebrow">
                {FOCUS_PAGE_TITLE} · {isMidnight ? MIDNIGHT_TITLES[studyMode] : methodSpec.heroTag}
              </span>
              <h1 className="focus-main-title">{methodSpec.heroTitle}</h1>
              <div className="focus-quote-row">
                <span className="focus-subquote-pill">&ldquo;{methodSpec.subtitle}&rdquo;</span>
                <span className="focus-mood-persona-tag">
                  {methodSpec.heroStatus} · {FOCUS_PAGE_SUBQUOTE}
                </span>
              </div>
            </div>

            <div className="focus-hero-actions">
              <button
                type="button"
                className="focus-hero-btn"
                onClick={() => {
                  SoundManager.playClick();
                  setReportsOpen(true);
                }}
              >
                Reports &amp; Stats
              </button>
              <button
                type="button"
                className="focus-hero-btn"
                onClick={() => {
                  SoundManager.playClick();
                  setBreathingOpen(true);
                }}
              >
                Breath SOS
              </button>
              {isTimerActive && (
                <button
                  type="button"
                  className="focus-hero-btn focus-hero-btn--accent"
                  onClick={() => {
                    SoundManager.playClick();
                    setStrictOverlayOpen(true);
                  }}
                >
                  Strict Lock
                </button>
              )}
              <div className="focus-streak-pill" title="Current study streak synced with Home">
                <span className="focus-tabular">{streakStats?.currentStreak ?? 0}d</span>
                <span>Streak</span>
              </div>
              <div className="focus-streak-pill" title="Blooms grown in your Focus Garden">
                <span className="focus-tabular">{focusGarden?.length ?? 0}</span>
                <span>Blooms</span>
              </div>
            </div>
          </div>

          <MoodThemeSwitcher
            studyMode={studyMode}
            environmentMode={environmentMode}
            onSelectMood={handleSelectMode}
            onToggleEnvironment={(nextEnv) => updateFocusSettings({ environmentMode: nextEnv })}
          />
        </div>
      </section>

      {/* Mode-Aware Focus Pact Bar */}
      <DailyGoalProgressBar
        studyMode={studyMode}
        completedMinutes={dailySummary.focusedMinutes}
        dailyGoalHours={focusSettings?.dailyGoalHours ?? 6}
        distractionCount={dailySummary.distractionCount}
        sessionsTodayCount={dailySummary.sessionCount}
        modePactSummary={modePactSummary}
        onChangeGoalHours={(hours) => updateFocusSettings({ dailyGoalHours: hours })}
      />

      {/* Main 2-Column Editorial Studio Grid */}
      <div className="focus-studio-grid">
        <article className="focus-card focus-dial-card">
          <FocusTimerRing
            studyMode={studyMode}
            environmentMode={environmentMode}
            activeRun={focusActiveRun}
            progress={focusProgress}
            draftConfig={draftConfig}
            pinnedIntention={pinnedIntention}
            todayBillableMinutes={dailySummary.focusedMinutes}
            onStart={() => handleStartFromDraft()}
            onPause={pauseTimerSession}
            onResume={resumeTimerSession}
            onStopWithReason={stopTimerSession}
            onSkipBreak={skipBreakToNextFocus}
            onSelectIdleMode={handleSelectIdleMode}
            onLogDistraction={incrementFocusDistraction}
            onCycleIdleImage={(pool) => {
              SoundManager.playClick();
              const curIdx = pool.findIndex((p) => p.id === draftConfig.dialImageId);
              const next = pool[(curIdx + 1) % pool.length];
              handleUpdateDraft({ dialImageId: next?.id || pool[0].id });
            }}
            onSaveRecallNote={(noteText) => {
              const cur = Array.isArray(studioV2.commonplace) ? studioV2.commonplace : [];
              updateFocusV2State({
                commonplace: [
                  {
                    id: `cp-${Date.now()}`,
                    type: 'Idea',
                    text: noteText,
                    date: todayISO,
                    subjectName: focusActiveRun?.taskTitle || 'Library Block',
                  },
                  ...cur,
                ].slice(0, 60),
              });
            }}
          />

          <FocusTimerControls
            studyMode={studyMode}
            draftConfig={draftConfig}
            onChangeDraft={handleUpdateDraft}
            subjects={subjects}
            disabled={isTimerActive}
          />
        </article>

        <aside className="focus-right-stack">
          <SmartTaskQueue
            studyMode={studyMode}
            suggestions={suggestedTasks}
            activeSuggestionId={draftConfig.suggestionId}
            timerLocked={isTimerActive}
            bigThreeIds={bigThreeIds}
            caseFiles={caseFiles}
            onToggleBigThree={(id) => {
              const next = bigThreeIds.includes(id)
                ? bigThreeIds.filter((x) => x !== id)
                : [...bigThreeIds, id].slice(0, 3);
              updateFocusV2State({ bigThreeIds: next });
            }}
            onCycleCaseStage={(id, nextStage) => {
              updateFocusV2State({
                caseFiles: {
                  ...caseFiles,
                  [id]: { ...(caseFiles[id] || {}), stage: nextStage },
                },
              });
            }}
            onSelectSuggestion={(item, cf) =>
              setDraftConfig((prev) => ({ ...prev, ...applySuggestionToDraft(item, cf) }))
            }
            onQuickStartSuggestion={(item, cf) => {
              const nextCfg = { ...draftConfig, ...applySuggestionToDraft(item, cf) };
              setDraftConfig(nextCfg);
              handleStartFromDraft(nextCfg);
            }}
            onEditInHome={() => onNavigate && onNavigate('home')}
          />

          <StudyBuddyCard
            studyMode={studyMode}
            phase={focusActiveRun?.phase || 'idle'}
            distractions={focusActiveRun?.distractionCount || dailySummary.distractionCount}
            tasksCount={suggestedTasks.length}
            lastAccuracy={latestAcc}
            hasDeliverable={Boolean(draftConfig.sessionIntention)}
            strictDefault={focusSettings?.strictModeDefault}
            onToggleStrictDefault={(val) => updateFocusSettings({ strictModeDefault: val })}
            onOpenStrictNow={() => {
              SoundManager.playClick();
              setStrictOverlayOpen(true);
            }}
            onOpenBreathing={() => {
              SoundManager.playClick();
              setBreathingOpen(true);
            }}
          />
        </aside>
      </div>

      {/* Mode Methodology Workbench (Commonplace Book / PROVE IT / Case File / Decision Room) */}
      <ModeMethodologyPanel
        studyMode={studyMode}
        todayISO={todayISO}
        subjects={subjects}
        suggestions={suggestedTasks}
        studioV2={studioV2}
        onUpdateStudioV2={updateFocusV2State}
        onLaunchRepairBlock={(repairCfg) => {
          const next = { ...draftConfig, ...repairCfg };
          setDraftConfig(next);
          if (!isTimerActive) handleStartFromDraft(next);
        }}
        onExecuteDecision={(decisionItem, lock60Min) => {
          const next = {
            ...draftConfig,
            ...applySuggestionToDraft(decisionItem, caseFiles[decisionItem.suggestionId]),
          };
          setDraftConfig(next);
          if (lock60Min) {
            updateFocusV2State({
              reconsiderUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
            });
          }
          if (!isTimerActive) handleStartFromDraft(next);
        }}
        onOpenPartnerReview={() => setPartnerReviewOpen(true)}
      />

      {/* Distinct Multi-Layered Foley Ambient Audio & Study Subliminals */}
      <AmbientAudioBar
        studyMode={studyMode}
        environmentMode={environmentMode}
        ambientMix={focusSettings?.ambientMix}
        moodDefaultMix={moodSpec.defaultAmbient}
        youtubeUrl={focusSettings?.youtubeUrl}
        subliminalAffirmation={studioV2?.subliminalAffirmation || ''}
        savedAudioStreams={Array.isArray(studioV2?.savedAudioStreams) ? studioV2.savedAudioStreams : []}
        streamDockOpen={streamDockOpen}
        streamDockMinimized={streamDockMinimized}
        onChangeMix={(mixPatch) => updateFocusSettings({ ambientMix: mixPatch })}
        onChangeYoutubeUrl={(url) => updateFocusSettings({ youtubeUrl: url })}
        onUpdateStudioV2={updateFocusV2State}
        onOpenStreamDock={openStreamDock}
        onMinimizeStreamDock={(minVal) => setStreamDockMinimized(minVal)}
        onCloseStreamDock={closeStreamDock}
      />

      {/* Interactive Botanical Focus Garden & Character Collection */}
      <FocusGarden
        studyMode={studyMode}
        gardenItems={focusGarden}
        sessions={focusSessions}
        todayISO={todayISO}
        activeRun={focusActiveRun}
        activeProgress={focusProgress}
        selectedSeedKey={selectedSeedKey}
        onSelectSeed={setSelectedSeedKey}
        onWaterBloom={(gardenId) => updateFocusGardenItem(gardenId, { waterIncrement: true })}
        onSaveBloomNote={(gardenId, note) => updateFocusGardenItem(gardenId, { note })}
        onOpenReports={() => setReportsOpen(true)}
        onDeleteSession={deleteFocusSession}
      />

      {/* Mode-Filtered Focus Vision Reminders (Preserves User Pins) */}
      <section className="focus-card focus-posters-section" aria-label="Interactive Study Vision Board">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">
              Curated {methodSpec.name} Visual Anchors · Click to Pin to Dial
            </span>
            <h2 className="focus-card__title">Focus Vision Reminders</h2>
          </div>

          <div className="focus-vision-toolbar">
            <div className="focus-garden-filters" role="group" aria-label="Filter vision board">
              <button
                type="button"
                className={`focus-reason-pill ${visionFilterMode === 'mode' ? 'focus-reason-pill--active' : ''}`}
                onClick={() => setVisionFilterMode('mode')}
              >
                {methodSpec.name}
              </button>
              <button
                type="button"
                className={`focus-reason-pill ${visionFilterMode === 'all' ? 'focus-reason-pill--active' : ''}`}
                onClick={() => setVisionFilterMode('all')}
              >
                All Library
              </button>
            </div>

            <div className="focus-vision-custom-bar">
              <input
                type="text"
                maxLength={60}
                value={customIntention}
                onChange={(e) => setCustomIntention(e.target.value)}
                placeholder="Write personal intention to pin..."
                className="focus-text-input"
                aria-label="Custom timer intention"
              />
              {customIntention && (
                <button
                  type="button"
                  className="pastel-btn"
                  onClick={() => setCustomIntention('')}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="focus-poster-grid focus-poster-grid--6">
          {displayedPosters.map((poster) => {
            const isPinned = !customIntention.trim() && pinnedPosterId === poster.id;
            const isFlipped = flippedPosterId === poster.id;
            return (
              <div
                key={poster.id}
                className={`focus-poster-card ${isPinned ? 'focus-poster-card--pinned' : ''}`}
              >
                <button
                  type="button"
                  className="focus-poster-card__btn"
                  onClick={() => {
                    SoundManager.playClick();
                    setCustomIntention('');
                    setPinnedPosterId(poster.id);
                    setFlippedPosterId(isFlipped ? null : poster.id);
                    handleUpdateDraft({ sessionIntention: poster.caption });
                  }}
                >
                  <div className="focus-poster-card__media">
                    <img
                      src={poster.src}
                      alt={poster.caption}
                      loading="lazy"
                      className="focus-poster-card__img"
                    />
                    <span className="focus-poster-card__badge">
                      {isPinned ? 'Pinned' : 'Pin Note'}
                    </span>
                  </div>
                  <div className="focus-poster-card__cap">
                    <strong>{poster.caption}</strong>
                    {isFlipped && (
                      <span className="focus-poster-card__mantra">{poster.mantra}</span>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <DailyIdentityModal
        isOpen={Boolean(showIdentityModal)}
        lastMode={studyMode}
        onChooseMode={(chosen) => {
          handleSelectMode(chosen);
          updateFocusV2State({ lastDailyRitualDate: todayISO });
        }}
        onKeepLast={() => updateFocusV2State({ lastDailyRitualDate: todayISO })}
        onDismissToday={() => updateFocusV2State({ lastDailyRitualDate: todayISO })}
      />

      <SessionCompletionModal
        session={lastCompletedFocusSession}
        studyMode={studyMode}
        beforeRating={draftConfig.elleBeforeRating}
        onDismiss={dismissCompletedFocusSession}
        onSaveConfidence={({ before, after, topic }) => {
          const cur = Array.isArray(studioV2.confidenceLogs) ? studioV2.confidenceLogs : [];
          updateFocusV2State({
            confidenceLogs: [{ before, after, topic, date: todayISO }, ...cur].slice(0, 40),
          });
        }}
        onAddRecallRepair={(taskTitle) => {
          handleUpdateDraft({
            taskTitle: `Recall Repair: ${taskTitle}`,
            category: 'Revision',
            plannedFocusMin: 15,
            plannedBreakMin: 5,
            cyclesPlanned: 1,
            sessionIntention: 'Explain without notes after rapid review',
          });
        }}
        onSaveRachelDeliverables={(title, deliverables) => {
          const cur = studioV2.commonplace || [];
          updateFocusV2State({
            commonplace: [
              {
                id: `deliv-${Date.now()}`,
                type: 'Filed',
                text: `${title}: ${deliverables.join(', ')}`,
                date: todayISO,
                subjectName: 'Deliverable',
              },
              ...cur,
            ].slice(0, 60),
          });
        }}
      />

      <PartnerReviewModal
        isOpen={partnerReviewOpen}
        onClose={() => setPartnerReviewOpen(false)}
        dailySummary={dailySummary}
        goalMinutes={goalTotalMinutes}
        bigThreeCount={bigThreeIds.length}
        onSaveReview={(review) => {
          const cur = Array.isArray(studioV2.partnerReviews) ? studioV2.partnerReviews : [];
          updateFocusV2State({
            partnerReviews: [{ ...review, date: todayISO }, ...cur].slice(0, 20),
          });
        }}
      />

      <BreathingModal isOpen={breathingOpen} onClose={() => setBreathingOpen(false)} />

      <FocusReportsModal
        isOpen={reportsOpen}
        onClose={() => setReportsOpen(false)}
        todayISO={todayISO}
        activeMood={studyMode}
        sessions={focusSessions}
        subjects={subjects}
        dailyGoalHours={focusSettings?.dailyGoalHours ?? 6}
        onDeleteSession={deleteFocusSession}
        onLogOfflineSession={(sess) => recordFocusSession(sess)}
      />

      <StrictFocusOverlay
        isOpen={strictOverlayOpen}
        activeMood={studyMode}
        environmentMode={environmentMode}
        activeRun={focusActiveRun}
        progress={focusProgress}
        onPause={pauseTimerSession}
        onResume={resumeTimerSession}
        onOpenBreathing={() => setBreathingOpen(true)}
        onLogDistraction={incrementFocusDistraction}
        onStopWithReason={(opts) => {
          setStrictOverlayOpen(false);
          stopTimerSession(opts);
        }}
        onMinimizeOverlay={() => {
          SoundManager.playClick();
          setStrictOverlayOpen(false);
        }}
      />
    </div>
  );
}
