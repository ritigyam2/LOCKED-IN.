import React, { useMemo, useState } from 'react';
import { useStudy } from '../context/StudyContext';
import {
  FOCUS_MOOD_CATALOG,
  FOCUS_MOODS,
  FOCUS_PAGE_SUBQUOTE,
  FOCUS_PAGE_TITLE,
} from '../../../shared/focusTimer';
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
    mantra: 'Romanticize deep work — pour matcha, open your heavy books, execute.',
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

/**
 * Page 2 ("Focus Studio" nav tab / "STRAIGHT *A GIRL" hero):
 * Atmospheric mood-reactive study, timer, interactive garden & analytics workspace.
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
    startTimerSession,
    pauseTimerSession,
    resumeTimerSession,
    stopTimerSession,
    skipBreakToNextFocus,
    incrementFocusDistraction,
    recordFocusSession,
    deleteFocusSession,
    updateFocusGardenItem,
    streakStats,
  } = useStudy();

  const activeMood = FOCUS_MOODS.includes(focusSettings?.activeMood)
    ? focusSettings.activeMood
    : 'elle';
  const moodSpec = FOCUS_MOOD_CATALOG[activeMood] || FOCUS_MOOD_CATALOG.elle;

  const [breathingOpen, setBreathingOpen] = useState(false);
  const [strictOverlayOpen, setStrictOverlayOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);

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
  }));

  const isTimerActive = focusActiveRun && focusActiveRun.phase !== 'idle';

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
    const cfg = overrideConfig || draftConfig;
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
      mood: activeMood,
      initialPhase:
        cfg.idleMode === 'short_break' || cfg.idleMode === 'long_break'
          ? cfg.idleMode
          : 'focus',
      plannedFocusMin: cfg.plannedFocusMin,
      plannedBreakMin: cfg.plannedBreakMin,
      plannedLongBreakMin: cfg.plannedLongBreakMin,
      cyclesPlanned: cfg.cyclesPlanned,
      currentCycle: 1,
    });
    if (focusSettings?.strictModeDefault) {
      setStrictOverlayOpen(true);
    }
  };

  const applySuggestionToDraft = (item) => ({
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
  });

  return (
    <div className="focus-studio-root" data-focus-mood={activeMood}>
      {/* Scenic Hero Title Banner with Atmospheric Mood Backdrop */}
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
              <span className="section-eyebrow">Focus Sanctuary · {moodSpec.badge}</span>
              <h1 className="focus-main-title">{FOCUS_PAGE_TITLE}</h1>
              <div className="focus-quote-row">
                <span className="focus-subquote-pill">&ldquo;{FOCUS_PAGE_SUBQUOTE}&rdquo;</span>
                <span className="focus-mood-persona-tag">
                  {moodSpec.name} · {moodSpec.subtitle}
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
            activeMood={activeMood}
            onSelectMood={(moodId) => updateFocusSettings({ activeMood: moodId })}
          />
        </div>
      </section>

      {/* Precision Daily Study Goal Bar (1m to 23h 59m) */}
      <DailyGoalProgressBar
        completedMinutes={dailySummary.focusedMinutes}
        dailyGoalHours={focusSettings?.dailyGoalHours ?? 6}
        distractionCount={dailySummary.distractionCount}
        sessionsTodayCount={dailySummary.sessionCount}
        onChangeGoalHours={(hours) => updateFocusSettings({ dailyGoalHours: hours })}
      />

      {/* Main 2-Column Editorial Studio Grid */}
      <div className="focus-studio-grid">
        <article className="focus-card focus-dial-card">
          <FocusTimerRing
            activeRun={focusActiveRun}
            progress={focusProgress}
            draftConfig={draftConfig}
            moodSpec={moodSpec}
            pinnedIntention={pinnedIntention}
            onStart={() => handleStartFromDraft()}
            onPause={pauseTimerSession}
            onResume={resumeTimerSession}
            onStopWithReason={stopTimerSession}
            onSkipBreak={skipBreakToNextFocus}
            onSelectIdleMode={handleSelectIdleMode}
          />

          <FocusTimerControls
            draftConfig={draftConfig}
            onChangeDraft={handleUpdateDraft}
            subjects={subjects}
            disabled={isTimerActive}
          />
        </article>

        <aside className="focus-right-stack">
          <SmartTaskQueue
            suggestions={suggestedTasks}
            activeSuggestionId={draftConfig.suggestionId}
            timerLocked={isTimerActive}
            onSelectSuggestion={(item) => setDraftConfig(applySuggestionToDraft(item))}
            onQuickStartSuggestion={(item) => {
              const nextCfg = applySuggestionToDraft(item);
              setDraftConfig(nextCfg);
              handleStartFromDraft(nextCfg);
            }}
            onEditInHome={() => onNavigate && onNavigate('home')}
          />

          <StudyBuddyCard
            activeMood={activeMood}
            phase={focusActiveRun?.phase || 'idle'}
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

      {/* Distinct Multi-Layered Foley Ambient Audio & Study Theater */}
      <AmbientAudioBar
        ambientMix={focusSettings?.ambientMix}
        moodDefaultMix={moodSpec.defaultAmbient}
        youtubeUrl={focusSettings?.youtubeUrl}
        onChangeMix={(mixPatch) => updateFocusSettings({ ambientMix: mixPatch })}
        onChangeYoutubeUrl={(url) => updateFocusSettings({ youtubeUrl: url })}
      />

      {/* Interactive Botanical Focus Garden */}
      <FocusGarden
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

      {/* Interactive Clean Vision Reminders & Timer Intention Board */}
      <section className="focus-card focus-posters-section" aria-label="Interactive Study Vision Board">
        <div className="focus-card__head">
          <div>
            <span className="section-eyebrow">Interactive Pinterest Moodboard · Click to Pin to Timer</span>
            <h2 className="focus-card__title">Focus Vision Reminders</h2>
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

        <div className="focus-poster-grid focus-poster-grid--6">
          {DEFAULT_VISION_POSTERS.map((poster) => {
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
                  }}
                >
                  <div className="focus-poster-card__media">
                    <img
                      src={poster.src}
                      alt={poster.caption}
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

      <BreathingModal
        isOpen={breathingOpen}
        onClose={() => setBreathingOpen(false)}
      />

      <FocusReportsModal
        isOpen={reportsOpen}
        onClose={() => setReportsOpen(false)}
        todayISO={todayISO}
        activeMood={activeMood}
        sessions={focusSessions}
        subjects={subjects}
        dailyGoalHours={focusSettings?.dailyGoalHours ?? 6}
        onDeleteSession={deleteFocusSession}
        onLogOfflineSession={(sess) => recordFocusSession(sess)}
      />

      <StrictFocusOverlay
        isOpen={strictOverlayOpen}
        activeMood={activeMood}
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
