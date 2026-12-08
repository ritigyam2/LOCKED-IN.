import React, { useMemo, useState } from 'react';
import { useStudy } from '../../context/StudyContext';
import { SoundManager } from '../../utils/SoundManager';
import {
  CURATED_STUDY_STREAMS,
  DEFAULT_SUBLIMINAL_PLAYLIST,
  SUBLIMINAL_MANIFESTATIONS,
  parseYouTubeAudioTarget,
} from '../../../../shared/youtubeAudio';

/**
 * Persistent bottom-left Subliminals & Study Audio Dock mounted once in AppShell.
 * Keeping the single YouTube iframe mounted here allows playback to continue uninterrupted
 * when navigating between Home, Focus Studio, Subject Progress, End-Sem Plan, and Self-Care.
 */
export default function FloatingSubliminalDock() {
  const {
    focusSettings,
    updateFocusSettings,
    updateFocusV2State,
    streamDockOpen,
    streamDockMinimized,
    setStreamDockMinimized,
    openStreamDock,
    closeStreamDock,
  } = useStudy();

  const [urlDraft, setUrlDraft] = useState('');
  const [inputError, setInputError] = useState('');

  const activeUrl = (focusSettings?.youtubeUrl || '').trim() || DEFAULT_SUBLIMINAL_PLAYLIST.url;
  const parsed = useMemo(() => parseYouTubeAudioTarget(activeUrl), [activeUrl]);
  const fallbackParsed = useMemo(
    () => parseYouTubeAudioTarget(DEFAULT_SUBLIMINAL_PLAYLIST.url),
    []
  );
  const playerTarget = parsed.valid ? parsed : fallbackParsed;

  const affirmation = (focusSettings?.studioV2?.subliminalAffirmation || '').trim();
  const rainVol = Number(focusSettings?.ambientMix?.rain || 0);
  const hasRainBed = rainVol > 0.01;

  const isUserPlaylist = playerTarget.playlistId === DEFAULT_SUBLIMINAL_PLAYLIST.id;
  const matchedCurated = CURATED_STUDY_STREAMS.find(
    (item) =>
      (item.playlistId && item.playlistId === playerTarget.playlistId) ||
      (item.videoId && item.videoId === playerTarget.videoId)
  );
  const matchedSaved = (focusSettings?.studioV2?.savedAudioStreams || []).find(
    (s) => s.url === activeUrl
  );
  const streamTitle =
    matchedSaved?.label ||
    matchedCurated?.label ||
    (isUserPlaylist ? DEFAULT_SUBLIMINAL_PLAYLIST.label : playerTarget.label || 'Study Stream');

  const toggleRainBed = () => {
    SoundManager.playClick();
    updateFocusSettings({
      ambientMix: hasRainBed ? { rain: 0, moon: 0 } : { rain: 0.28, moon: 0.12 },
    });
  };

  const handleLoadFromDock = (e) => {
    e.preventDefault();
    const check = parseYouTubeAudioTarget(urlDraft);
    if (!check.valid) {
      setInputError('Paste a valid YouTube playlist or video link/ID.');
      return;
    }
    setInputError('');
    SoundManager.playClick();
    updateFocusSettings({ youtubeUrl: check.normalizedUrl });
    setUrlDraft('');
  };

  if (!streamDockOpen) {
    return (
      <aside className="subliminal-launcher" aria-label="Study Subliminals Launcher">
        <button
          type="button"
          className="subliminal-launcher__btn"
          onClick={() => {
            SoundManager.playClick();
            openStreamDock(activeUrl, { minimized: false });
          }}
          title="Play your Study Subliminal playlist across all study pages"
        >
          <span className="subliminal-launcher__sparkle" aria-hidden="true">✦</span>
          <span>Study Subliminals</span>
          <span className="subliminal-launcher__tag">112 tracks</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      className={`subliminal-dock ${streamDockMinimized ? 'subliminal-dock--minimized' : ''}`}
      aria-label="Study Subliminals & Manifestation Player"
    >
      {streamDockMinimized ? (
        <div className="subliminal-pill">
          <button
            type="button"
            className="subliminal-pill__main"
            onClick={() => {
              SoundManager.playClick();
              setStreamDockMinimized(false);
            }}
            title="Expand Study Subliminals player"
          >
            <span className="subliminal-pill__pulse" aria-hidden="true" />
            <span className="subliminal-pill__title">{streamTitle}</span>
            {affirmation && <span className="subliminal-pill__aff">· {affirmation}</span>}
          </button>

          <button
            type="button"
            className={`subliminal-pill__btn ${hasRainBed ? 'subliminal-pill__btn--active' : ''}`}
            onClick={toggleRainBed}
            title="Layer soft rain underneath subliminals"
          >
            {hasRainBed ? 'Rain On' : '+ Rain'}
          </button>

          <button
            type="button"
            className="subliminal-pill__btn"
            onClick={() => {
              SoundManager.playClick();
              setStreamDockMinimized(false);
            }}
            aria-label="Expand subliminal player"
          >
            Expand
          </button>

          <button
            type="button"
            className="subliminal-pill__close"
            onClick={() => {
              SoundManager.playClick();
              closeStreamDock();
            }}
            aria-label="Close study stream"
            title="Stop and close player"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="subliminal-dock__header">
          <div className="subliminal-dock__meta">
            <span className="subliminal-dock__eyebrow">
              {playerTarget.kind === 'playlist' || playerTarget.kind === 'playlist_video'
                ? 'Playlist Playing Across Tabs'
                : 'Study Audio Active'}
            </span>
            <strong className="subliminal-dock__title">{streamTitle}</strong>
          </div>

          <div className="subliminal-dock__actions">
            <a
              href={playerTarget.openUrl}
              target="_blank"
              rel="noreferrer"
              className="subliminal-dock__icon-btn"
              title="Open directly on YouTube"
            >
              ↗
            </a>
            <button
              type="button"
              className="subliminal-dock__icon-btn"
              onClick={() => {
                SoundManager.playClick();
                setStreamDockMinimized(true);
              }}
              aria-label="Minimize player to pill"
              title="Keep playing minimized"
            >
              —
            </button>
            <button
              type="button"
              className="subliminal-dock__icon-btn subliminal-dock__icon-btn--close"
              onClick={() => {
                SoundManager.playClick();
                closeStreamDock();
              }}
              aria-label="Stop and close study stream"
              title="Stop & Close"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Single persistent YouTube iframe — kept mounted cleanly even while minimized so audio never restarts */}
      <div
        className={
          streamDockMinimized ? 'subliminal-dock__frame-hidden' : 'subliminal-dock__frame-wrap'
        }
      >
        <iframe
          key={playerTarget.embedUrl}
          src={playerTarget.embedUrl}
          title={streamTitle}
          className="subliminal-dock__iframe"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      {!streamDockMinimized && (
        <div className="subliminal-dock__body">
          <div className="subliminal-dock__presets">
            {CURATED_STUDY_STREAMS.map((preset) => {
              const isSelected =
                (preset.playlistId && preset.playlistId === playerTarget.playlistId) ||
                (preset.videoId && preset.videoId === playerTarget.videoId && !playerTarget.playlistId);
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`focus-reason-pill ${isSelected ? 'focus-reason-pill--active' : ''}`}
                  onClick={() => {
                    SoundManager.playClick();
                    setInputError('');
                    updateFocusSettings({ youtubeUrl: preset.url });
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="subliminal-dock__intention-row">
            <span className="subliminal-dock__intention-lbl">Manifesting:</span>
            <input
              type="text"
              maxLength={85}
              value={focusSettings?.studioV2?.subliminalAffirmation || ''}
              onChange={(e) => updateFocusV2State({ subliminalAffirmation: e.target.value })}
              placeholder={SUBLIMINAL_MANIFESTATIONS[0]}
              className="focus-text-input subliminal-dock__aff-input"
              aria-label="Study manifestation affirmation"
            />
            <button
              type="button"
              className={`pastel-btn subliminal-dock__rain-btn ${hasRainBed ? 'focus-btn-active' : ''}`}
              onClick={toggleRainBed}
              title="Toggle gentle Soft Rain + Night Moon ambient layer underneath"
            >
              {hasRainBed ? 'Rain Bed On' : '+ Rain Bed'}
            </button>
          </div>

          <form onSubmit={handleLoadFromDock} className="subliminal-dock__quick-form">
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => {
                setUrlDraft(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="Switch playlist or video URL..."
              className="focus-text-input subliminal-dock__url-input"
              aria-label="Switch YouTube playlist or video URL"
            />
            <button type="submit" className="pastel-btn subliminal-dock__go-btn">
              Load
            </button>
          </form>
          {inputError && <p className="subliminal-dock__error">{inputError}</p>}
        </div>
      )}
    </aside>
  );
}
