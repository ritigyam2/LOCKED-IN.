import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FOCUS_IMAGE_LIBRARY,
  FOCUS_PAGE_TITLE,
  FOCUS_PAGE_SUBQUOTE,
  STUDY_MODES,
  startFocusRun,
  pauseFocusRun,
  resumeFocusRun,
  computeRunProgress,
  advancePhaseTransition,
  normalizeStudyMood,
  pickNextDialImageId,
  suggestPomodoroPlan,
  selectGardenPlant,
  formatMMSS,
} from '../../shared/focusTimer.js';
import {
  deriveFocusSuggestions,
  buildDailyFocusSummary,
  buildWeeklyFocusSummary,
  buildMonthlyFocusSummary,
} from '../../shared/focusAnalytics.js';
import {
  validateFocusSettingsPayload,
  validateFocusActiveRunPayload,
  validateFocusSessionPayload,
} from '../../shared/validation.js';
import { IMAGE_CREDITS } from '../src/data/imageCredits.js';
import { DAILY_PLANS, INITIAL_UNITS, SUBJECTS } from '../src/data/studyData.js';
import { deriveStudyStreakStats } from '../src/domain/progress.js';
import { AMBIENT_TRACKS, AmbientAudioEngine } from '../src/utils/AmbientAudioEngine.js';
import {
  DEFAULT_SUBLIMINAL_PLAYLIST,
  SUBLIMINAL_MANIFESTATIONS,
  extractYouTubeEmbedUrl,
  parseYouTubeAudioTarget,
} from '../../shared/youtubeAudio.js';

test('Focus Studio constants & all copied focus image assets exist on disk cleanly', () => {
  assert.equal(FOCUS_PAGE_TITLE, 'STRAIGHT *A GIRL');
  assert.equal(FOCUS_PAGE_SUBQUOTE, 'Hot girls study hard!');

  const publicDir = path.resolve(import.meta.dirname, '../public');
  const focusCredits = IMAGE_CREDITS.filter((item) => item.src.startsWith('/assets/focus/'));
  assert.equal(focusCredits.length, 34);

  for (const credit of focusCredits) {
    const filePath = path.join(publicDir, credit.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing asset file: ${filePath}`);
  }

  const bgCredits = IMAGE_CREDITS.filter((item) => item.src.startsWith('/assets/backgrounds/'));
  assert.equal(bgCredits.length, 7);
  for (const credit of bgCredits) {
    const filePath = path.join(publicDir, credit.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing background asset: ${filePath}`);
  }

  const inspoCredits = IMAGE_CREDITS.filter((item) => item.src.startsWith('/assets/inspo/'));
  assert.equal(inspoCredits.length, 11);
  for (const credit of inspoCredits) {
    const filePath = path.join(publicDir, credit.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing inspo asset: ${filePath}`);
  }

  const studioDir = path.join(publicDir, 'assets', 'studio');
  assert.equal(fs.existsSync(studioDir), true, 'Missing assets/studio directory');
  assert.equal(fs.readdirSync(studioDir).length, 21);
});

test('Epoch timer computes accurate arc coordinates, pauses cleanly, and advances cycles', () => {
  const t0 = Date.parse('2026-12-06T10:00:00.000Z');
  const run = startFocusRun(
    {
      taskTitle: 'OS Memory Management',
      category: 'Study',
      mood: 'elle',
      plannedFocusMin: 40,
      plannedBreakMin: 10,
      plannedLongBreakMin: 20,
      cyclesPlanned: 4,
      currentCycle: 1,
    },
    t0
  );

  // At t=0 -> 0%, tip at 12 o'clock (160, 32)
  const p0 = computeRunProgress(run, t0, { cx: 160, cy: 160, r: 128 });
  assert.equal(p0.percentage, 0);
  assert.equal(p0.remainingSeconds, 2400);
  assert.equal(p0.tipPoint.x, 160);
  assert.equal(p0.tipPoint.y, 32);

  // At 50% (20 mins elapsed) -> tip at 6 o'clock (160, 288)
  const tHalf = t0 + 20 * 60 * 1000;
  const pHalf = computeRunProgress(run, tHalf, { cx: 160, cy: 160, r: 128 });
  assert.equal(pHalf.percentage, 50);
  assert.equal(pHalf.remainingSeconds, 1200);
  assert.equal(pHalf.tipPoint.x, 160);
  assert.equal(pHalf.tipPoint.y, 288);
  assert.equal(formatMMSS(pHalf.remainingSeconds), '20:00');

  // Pause at 20m elapsed and wait 1 hour wall-clock -> frozen at 1200s
  const paused = pauseFocusRun(run, tHalf);
  assert.equal(paused.phase, 'paused');
  assert.equal(paused.pausedRemainingSec, 1200);
  const pPaused = computeRunProgress(paused, tHalf + 3600 * 1000);
  assert.equal(pPaused.remainingSeconds, 1200);

  // Resume later -> finishes exactly 1200s later
  const tResume = tHalf + 3600 * 1000;
  const resumed = resumeFocusRun(paused, tResume);
  assert.equal(resumed.phase, 'focus');
  const pEnd = computeRunProgress(resumed, tResume + 1200 * 1000);
  assert.equal(pEnd.percentage, 100);
  assert.equal(pEnd.isPhaseComplete, true);

  // Advance cycle 1 -> short_break; advance cycle 4 -> finishedAllCycles
  const step1 = advancePhaseTransition(resumed, tResume + 1200 * 1000);
  assert.equal(step1.completedFocusMinutes, 40);
  assert.equal(step1.finishedAllCycles, false);
  assert.equal(step1.nextRun.phase, 'short_break');

  const finalCycle = startFocusRun(
    { plannedFocusMin: 40, cyclesPlanned: 4, currentCycle: 4 },
    t0
  );
  const stepFinal = advancePhaseTransition(finalCycle, t0 + 40 * 60 * 1000);
  assert.equal(stepFinal.finishedAllCycles, true);
  assert.equal(stepFinal.nextRun.phase, 'idle');
  assert.equal(stepFinal.completedFocusMinutes, 40);
});

test('Smart To-Do Auto-Pomodoro suggestions convert Page 1 units accurately', () => {
  const split90 = suggestPomodoroPlan(90, 50);
  assert.equal(split90.cyclesPlanned, 2);
  assert.equal(split90.focusMinutes, 45);
  assert.equal(split90.breakMinutes, 10);

  const suggestions = deriveFocusSuggestions({
    dateISO: '2026-12-08',
    dailyPlans: DAILY_PLANS,
    units: INITIAL_UNITS.map((u) => ({ ...u, completed: false })),
    customScheduleTasks: {
      '2026-12-08': [{ id: 't-1', title: 'DSA Past Paper Mock', durationMinutes: 120, completed: false }],
    },
    preferredFocusMin: 50,
  });

  assert.ok(suggestions.length >= 2);
  const customItem = suggestions.find((s) => s.suggestionId === 'custom-t-1');
  assert.ok(customItem);
  assert.equal(customItem.cyclesPlanned, 3);
  assert.equal(customItem.focusMinutes, 40);
  assert.equal(customItem.category, 'Revision');
});

test('Daily, Weekly & Monthly Focus analytics summarize sessions and blooms accurately', () => {
  const sampleSessions = [
    {
      id: 'fs-1',
      sessionDate: '2026-12-06',
      actualMinutes: 100,
      breakMinutes: 20,
      cyclesCompleted: 2,
      category: 'Study',
      subjectId: 'os',
      distractionCount: 0,
      exitReason: '',
    },
    {
      id: 'fs-2',
      sessionDate: '2026-12-06',
      actualMinutes: 50,
      breakMinutes: 10,
      cyclesCompleted: 1,
      category: 'Practice',
      subjectId: 'daa',
      distractionCount: 1,
      exitReason: 'Fatigue / Headache',
    },
    {
      id: 'fs-3',
      sessionDate: '2026-12-05',
      actualMinutes: 180,
      breakMinutes: 30,
      cyclesCompleted: 3,
      category: 'Revision',
      subjectId: 'dcn',
      distractionCount: 0,
      exitReason: '',
    },
  ];

  const daily = buildDailyFocusSummary({
    dateISO: '2026-12-06',
    sessions: sampleSessions,
    subjects: SUBJECTS,
    dailyGoalHours: 5,
  });
  assert.equal(daily.focusedMinutes, 150);
  assert.equal(daily.focusedHours, 2.5);
  assert.equal(daily.goalPercentage, 50);
  assert.equal(daily.categoryBreakdown[0].category, 'Study');
  assert.equal(daily.categoryBreakdown[0].percentage, 67);

  const weekly = buildWeeklyFocusSummary({
    endDateISO: '2026-12-06',
    sessions: sampleSessions,
    subjects: SUBJECTS,
    dailyGoalHours: 5,
  });
  assert.equal(weekly.days.length, 7);
  assert.equal(weekly.totalMinutes, 330);
  assert.equal(weekly.totalHours, 5.5);
  assert.equal(weekly.consistencyDays, 2);
  assert.equal(weekly.bestDay.dateISO, '2026-12-05');

  const monthly = buildMonthlyFocusSummary({
    dateISO: '2026-12-06',
    sessions: sampleSessions,
    subjects: SUBJECTS,
    dailyGoalHours: 5,
  });
  assert.equal(monthly.yearMonth, '2026-12');
  assert.equal(monthly.days.length, 31);
  assert.equal(monthly.activeDays, 2);
  assert.equal(monthly.exitReasons[0].reason, 'Fatigue / Headache');
  assert.equal(monthly.allCategoryBreakdown.length, 6);
  assert.equal(monthly.weeklyCurve.length, 5);

  const chosenBloom = selectGardenPlant({
    actualMinutes: 25,
    status: 'completed',
    mood: 'elle',
    preferredPlantKey: 'stargazer-lily',
  });
  assert.equal(chosenBloom.plantKey, 'stargazer-lily');
  assert.equal(chosenBloom.growthStage, 'bloom');

  const bloom60 = selectGardenPlant({ actualMinutes: 60, status: 'completed', mood: 'suits' });
  assert.equal(bloom60.plantKey, 'desk-collage');
  assert.equal(bloom60.growthStage, 'bloom');

  const pressed = selectGardenPlant({ actualMinutes: 15, status: 'abandoned', mood: 'elle' });
  assert.equal(pressed.growthStage, 'pressed');
});

test('Focus validation helpers accept clean payloads and 1m-23h59m daily goals', () => {
  const settings = validateFocusSettingsPayload({
    dailyGoalHours: 6.25,
    activeMood: 'suits',
    ambientMix: { rain: 0.4, lofi: 0.7 },
  });
  assert.equal(settings.dailyGoalHours, 6.25);
  assert.equal(settings.activeMood, 'suits');
  assert.equal(settings.ambientMix.rain, 0.4);

  const oneMin = validateFocusSettingsPayload({ dailyGoalHours: 1 / 60 });
  assert.equal(Math.round(oneMin.dailyGoalHours * 60), 1);

  const maxDay = validateFocusSettingsPayload({ dailyGoalHours: (23 * 60 + 59) / 60 });
  assert.equal(Math.round(maxDay.dailyGoalHours * 60), 1439);

  assert.throws(() => validateFocusSettingsPayload({ dailyGoalHours: 24 }), /1 minute and 23 hr 59 min/);
  assert.throws(() => validateFocusSettingsPayload({ dailyGoalHours: 0 }), /1 minute and 23 hr 59 min/);
  assert.throws(() => validateFocusSettingsPayload({ activeMood: 'invalid-mood' }), /Invalid activeMood/);

  const run = validateFocusActiveRunPayload({
    phase: 'focus',
    taskTitle: '  CN Transport Layer  ',
    category: 'Study',
    mood: 'rory',
    plannedFocusMin: 50,
    cyclesPlanned: 3,
    currentCycle: 2,
  });
  assert.equal(run.taskTitle, 'CN Transport Layer');
  assert.equal(run.mood, 'rory');
  assert.throws(() => validateFocusActiveRunPayload({ phase: 'hacked' }), /Invalid active run phase/);

  const session = validateFocusSessionPayload({
    sessionDate: '2026-12-06',
    taskTitle: 'Algorithm Proofs',
    category: 'Practice',
    mood: 'jessica',
    plannedMinutes: 50,
    actualMinutes: 50,
    status: 'completed',
    modeMeta: { deliverable: '15 DP proofs' },
  });
  assert.equal(session.category, 'Practice');
  assert.equal(session.modeMeta.deliverable, '15 DP proofs');
  assert.throws(
    () => validateFocusSessionPayload({ sessionDate: '2026-02-30', taskTitle: 'Bad Date' }),
    /Invalid sessionDate/
  );

  // V2 Mode Normalization & Deterministic Dial Image Rotation
  assert.deepEqual(STUDY_MODES, ['rory', 'elle', 'rachel', 'jessica', 'closer']);
  assert.deepEqual(normalizeStudyMood('ivy', 'default'), { studyMode: 'rory', environmentMode: 'midnight-ivy' });
  assert.deepEqual(normalizeStudyMood('suits', 'default'), { studyMode: 'closer', environmentMode: 'default' });
  const firstImg = pickNextDialImageId('rory', '');
  const secondImg = pickNextDialImageId('rory', firstImg);
  assert.notEqual(firstImg, secondImg);
  const publicDir = path.resolve(import.meta.dirname, '../public');
  for (const item of FOCUS_IMAGE_LIBRARY) {
    const filePath = path.join(publicDir, item.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing FOCUS_IMAGE_LIBRARY file: ${filePath}`);
  }
});

test('Focus sessions sync honestly into Page 1 Study Streak without ticking syllabus units', () => {
  const units = INITIAL_UNITS.map((u) => ({ ...u, completed: false }));
  const streak = deriveStudyStreakStats({
    units,
    dailyPlans: DAILY_PLANS,
    extraTaskCompletions: {},
    customScheduleTasks: {},
    focusSessions: [
      { sessionDate: '2026-12-05', actualMinutes: 60 },
      { sessionDate: '2026-12-06', actualMinutes: 90 },
    ],
    todayISO: '2026-12-06',
  });
  assert.equal(streak.totalStudiedMinutes, 150);
  assert.equal(streak.totalHours, 2.5);
  assert.equal(streak.currentStreak, 2);
  assert.equal(streak.studiedToday, true);
  assert.equal(units.every((u) => !u.completed), true);
});

test('Ambient Studio mixer points to existing ready-made local MP3 recordings and stays SSR-safe', () => {
  const publicDir = path.resolve(import.meta.dirname, '../public');
  const keys = ['rain', 'lofi', 'cafe', 'library', 'moon'];
  assert.deepEqual(Object.keys(AMBIENT_TRACKS), keys);

  for (const key of keys) {
    const track = AMBIENT_TRACKS[key];
    assert.equal(track.url, `/sounds/ambient/${key}.mp3`);
    const filePath = path.join(publicDir, track.url.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing ambient audio file: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 50_000, `Ambient audio file too small: ${filePath}`);
  }

  // Should be a safe no-op in Node SSR without window
  assert.doesNotThrow(() => {
    AmbientAudioEngine.applyMix({ rain: 0.45, lofi: 0.3 });
    AmbientAudioEngine.muteAll();
  });
});

test('YouTube playlist & video parser handles Study Subliminal playlist, watch+list URLs, and rejects non-YouTube URLs', () => {
  assert.equal(DEFAULT_SUBLIMINAL_PLAYLIST.id, 'PLCbL3iAkFzgk');
  assert.ok(SUBLIMINAL_MANIFESTATIONS.length >= 3);

  const plFull = parseYouTubeAudioTarget('https://www.youtube.com/playlist?list=PLCbL3iAkFzgk');
  assert.equal(plFull.valid, true);
  assert.equal(plFull.kind, 'playlist');
  assert.equal(plFull.playlistId, 'PLCbL3iAkFzgk');
  assert.equal(plFull.label, 'Study Subliminals');
  assert.equal(plFull.embedUrl, 'https://www.youtube.com/embed/videoseries?list=PLCbL3iAkFzgk&rel=0');

  const plBare = parseYouTubeAudioTarget('PLCbL3iAkFzgk');
  assert.equal(plBare.valid, true);
  assert.equal(plBare.kind, 'playlist');
  assert.equal(plBare.embedUrl, 'https://www.youtube.com/embed/videoseries?list=PLCbL3iAkFzgk&rel=0');

  const vidWithPl = parseYouTubeAudioTarget('https://www.youtube.com/watch?v=j6tx82H55ms&list=PLCbL3iAkFzgk&index=1');
  assert.equal(vidWithPl.valid, true);
  assert.equal(vidWithPl.kind, 'playlist_video');
  assert.equal(vidWithPl.embedUrl, 'https://www.youtube.com/embed/j6tx82H55ms?list=PLCbL3iAkFzgk&rel=0');

  const singleShort = parseYouTubeAudioTarget('https://youtu.be/jfKfPfyJRdk?si=test');
  assert.equal(singleShort.valid, true);
  assert.equal(singleShort.kind, 'video');
  assert.equal(extractYouTubeEmbedUrl('https://youtu.be/jfKfPfyJRdk?si=test'), 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk?rel=0');

  const bareId = parseYouTubeAudioTarget('jfKfPfyJRdk');
  assert.equal(bareId.valid, true);
  assert.equal(bareId.videoId, 'jfKfPfyJRdk');

  const evil = parseYouTubeAudioTarget('https://evil.example.com/playlist?list=PLCbL3iAkFzgk');
  assert.equal(evil.valid, false);
  assert.equal(evil.embedUrl, '');
});
