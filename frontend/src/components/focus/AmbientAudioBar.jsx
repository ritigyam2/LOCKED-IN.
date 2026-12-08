import React, { useEffect, useState } from 'react';
import { AmbientAudioEngine } from '../../utils/AmbientAudioEngine';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import {
  CURATED_STUDY_STREAMS,
  DEFAULT_SUBLIMINAL_PLAYLIST,
  SUBLIMINAL_MANIFESTATIONS,
  extractYouTubeEmbedUrl,
  parseYouTubeAudioTarget,
} from '../../../../shared/youtubeAudio';
import { SoundManager } from '../../utils/SoundManager';

export { extractYouTubeEmbedUrl };

const AMBIENT_CARDS = [
  {
    key: 'rain',
    title: 'Soft Rain',
    subtitle: 'Rain on library glass',
    poster: '/assets/focus/moods/suits-briefcase.jpg',
  },
  {
    key: 'lofi',
    title: 'Lo-Fi Vinyl',
    subtitle: 'Warm tape keys',
    poster: '/assets/focus/posters/lofi-train.jfif',
  },
  {
    key: 'cafe',
    title: 'Matcha Café',
    subtitle: 'Corner morning pour',
    poster: '/assets/focus/posters/matcha-cup.jpg',
  },
  {
    key: 'library',
    title: 'Quiet Library',
    subtitle: 'Oak reading room',
    poster: '/assets/focus/moods/rory-books.jpg',
  },
  {
    key: 'moon',
    title: 'Night Moon',
    subtitle: 'Moonlit garden breeze',
    poster: '/assets/focus/moods/ivy-candle.jpg',
  },
];

/**
 * Pinterest-inspired Ambient Sound Posters + Web Audio Mixer + Study Subliminals & Manifestation Deck.
 * Controls the single persistent FloatingSubliminalDock mounted in AppShell so playback never stops on tab switch.
 */
export default function AmbientAudioBar({
  studyMode = 'elle',
  environmentMode = 'default',
  ambientMix = {},
  moodDefaultMix = {},
  youtubeUrl = '',
  subliminalAffirmation = '',
  savedAudioStreams = [],
  streamDockOpen = false,
  streamDockMinimized = false,
  onChangeMix,
  onChangeYoutubeUrl,
  onUpdateStudioV2,
  onOpenStreamDock,
  onMinimizeStreamDock,
  onCloseStreamDock,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ytInput, setYtInput] = useState(youtubeUrl || DEFAULT_SUBLIMINAL_PLAYLIST.url);
  const [saveLabel, setSaveLabel] = useState('');
  const [urlError, setUrlError] = useState('');

  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isMidnight = environmentMode === 'midnight-ivy';

  useEffect(() => {
    setYtInput(youtubeUrl || DEFAULT_SUBLIMINAL_PLAYLIST.url);
  }, [youtubeUrl]);

  const anySoundPlaying = AMBIENT_CARDS.some(
    (card) => Number(ambientMix?.[card.key] || 0) > 0.01
  );

  const toggleCard = (key) => {
    SoundManager.playClick();
    const cur = Number(ambientMix?.[key] || 0);
    const nextVol = cur > 0.01 ? 0 : 0.45;
    onChangeMix({ [key]: nextVol });
  };

  const applyMoodMix = () => {
    SoundManager.playClick();
    onChangeMix({
      rain: 0,
      lofi: 0,
      cafe: 0,
      library: 0,
      moon: 0,
      ...moodDefaultMix,
    });
  };

  const applySubliminalBed = () => {
    SoundManager.playClick();
    onChangeMix({
      rain: 0.28,
      lofi: 0,
      cafe: 0,
      library: 0.14,
      moon: 0.12,
    });
  };

  const launchStreamUrl = (rawUrl) => {
    const parsed = parseYouTubeAudioTarget(rawUrl);
    if (!parsed.valid) {
      setUrlError('Paste a valid YouTube playlist or video link/ID.');
      return false;
    }
    setUrlError('');
    SoundManager.playClick();
    setYtInput(parsed.normalizedUrl);
    if (onOpenStreamDock) {
      onOpenStreamDock(parsed.normalizedUrl, { minimized: false });
    } else if (onChangeYoutubeUrl) {
      onChangeYoutubeUrl(parsed.normalizedUrl);
    }
    return true;
  };

  const handleLoadYt = (e) => {
    e.preventDefault();
    launchStreamUrl(ytInput);
  };

  const handleSavePreset = () => {
    const parsed = parseYouTubeAudioTarget(ytInput);
    if (!parsed.valid || !onUpdateStudioV2) {
      setUrlError('Enter a valid YouTube playlist or video link before saving.');
      return;
    }
    const cleanLabel = (saveLabel || '').trim() || parsed.label;
    const alreadySaved = savedAudioStreams.some((s) => s.url === parsed.normalizedUrl);
    if (alreadySaved) {
      setUrlError('This playlist/stream is already saved.');
      return;
    }
    SoundManager.playClick();
    setUrlError('');
    const nextList = [
      ...savedAudioStreams,
      { id: `stream-${Date.now()}`, label: cleanLabel.slice(0, 40), url: parsed.normalizedUrl },
    ].slice(-8);
    onUpdateStudioV2({ savedAudioStreams: nextList });
    setSaveLabel('');
  };

  const handleRemoveSaved = (id) => {
    if (!onUpdateStudioV2) return;
    SoundManager.playClick();
    onUpdateStudioV2({
      savedAudioStreams: savedAudioStreams.filter((s) => s.id !== id),
    });
  };

  const activeParsed = parseYouTubeAudioTarget(youtubeUrl || DEFAULT_SUBLIMINAL_PLAYLIST.url);

  return (
    <section className="focus-card focus-ambient-section" aria-label="Ambient Soundscapes & Study Subliminals">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">Pinterest Soundscape &amp; Manifestation Audio</span>
          <h2 className="focus-card__title">Ambient Mix &amp; Study Subliminals</h2>
        </div>

        <div className="focus-ambient-toolbar">
          <button
            type="button"
            className={`pastel-btn ${streamDockOpen ? 'focus-btn-active' : ''}`}
            onClick={() => launchStreamUrl(DEFAULT_SUBLIMINAL_PLAYLIST.url)}
            title="Play your Study Subliminals playlist in the persistent player dock"
          >
            ✦ Play Study Subliminals
          </button>
          <button type="button" className="pastel-btn" onClick={applyMoodMix}>
            Match Mood Mix
          </button>
          {anySoundPlaying && (
            <button
              type="button"
              className="pastel-btn"
              onClick={() => {
                SoundManager.playClick();
                AmbientAudioEngine.muteAll();
                onChangeMix({ rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 });
              }}
            >
              Mute Mix
            </button>
          )}
          <button
            type="button"
            className={`pastel-btn ${drawerOpen ? 'focus-btn-active' : ''}`}
            onClick={() => {
              SoundManager.playClick();
              setDrawerOpen((v) => !v);
            }}
          >
            {drawerOpen ? 'Hide Subliminal Studio' : 'Subliminals & Streams'}
          </button>
        </div>
      </div>

      {/* Mode-Specific Curated Soundscape Recipes */}
      {Array.isArray(methodSpec.soundPresets) && methodSpec.soundPresets.length > 0 && (
        <div className="focus-sound-presets" role="group" aria-label={`${methodSpec.name} Sound Presets`}>
          <span className="focus-sound-presets__lbl">
            {isMidnight ? `${methodSpec.name} · Late Night Mixes` : `${methodSpec.name} Acoustic Presets`}:
          </span>
          {methodSpec.soundPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="focus-reason-pill"
              onClick={() => {
                SoundManager.playClick();
                const scaled = isMidnight
                  ? { ...preset.mix, moon: Math.max(Number(preset.mix.moon) || 0, 0.25) }
                  : preset.mix;
                onChangeMix(scaled);
              }}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            className="focus-reason-pill"
            onClick={applySubliminalBed}
            title="Soft rain + quiet library + subtle moon layer tuned to sit softly under subliminal audio"
          >
            ✦ Subliminal Soft Layer
          </button>
        </div>
      )}

      {/* 5 Pinterest Ambient Cards + "No Scrolling" Poster Card */}
      <div className="focus-ambient-grid">
        {AMBIENT_CARDS.map((card) => {
          const vol = Math.max(0, Math.min(1, Number(ambientMix?.[card.key] || 0)));
          const active = vol > 0.01;
          return (
            <div
              key={card.key}
              className={`focus-ambient-card ${active ? 'focus-ambient-card--active' : ''}`}
            >
              <button
                type="button"
                className="focus-ambient-card__toggle"
                aria-pressed={active}
                onClick={() => toggleCard(card.key)}
              >
                <div className="focus-ambient-card__img-wrap">
                  <img src={card.poster} alt={card.title} className="focus-ambient-card__img" />
                  <span className="focus-ambient-card__badge">
                    {active ? 'Playing' : 'Play'}
                  </span>
                </div>
                <div className="focus-ambient-card__meta">
                  <strong>{card.title}</strong>
                  <span>{card.subtitle}</span>
                </div>
              </button>

              <div className="focus-ambient-card__slider-row">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(vol * 100)}
                  onChange={(e) => onChangeMix({ [card.key]: Number(e.target.value) / 100 })}
                  aria-label={`${card.title} volume`}
                  className="focus-volume-slider"
                />
                <span className="focus-tabular">{Math.round(vol * 100)}%</span>
              </div>
            </div>
          );
        })}

        {/* Signature "No Scrolling / Stay Locked In" Bespoke Editorial Poster Card */}
        <aside className="focus-no-scroll-poster" aria-label="Focus Rule Reminder">
          <span className="focus-no-scroll-poster__eyebrow">Desk Pact</span>
          <strong className="focus-no-scroll-poster__title">No Scrolling.</strong>
          <p className="focus-no-scroll-poster__copy">
            Stay locked in until your bell rings. Reels can wait until after tonight&apos;s finals prep.
          </p>
          <span className="focus-no-scroll-poster__tag">Hot girls study hard!</span>
        </aside>
      </div>

      {/* Collapsible Subliminal & Persistent YouTube Playlist Control Studio */}
      {drawerOpen && (
        <div className="focus-theater-drawer">
          <div className="focus-subliminal-banner">
            <div>
              <span className="focus-sound-presets__lbl">Your Manifestation Playlist · Syncs Across All Tabs</span>
              <p className="focus-subliminal-note">
                Audio runs inside the bottom-left Study Dock so switching to Home, Subjects, or End-Sem Plan keeps your subliminals playing uninterrupted.
              </p>
            </div>
            <div className="focus-subliminal-dock-ctrls">
              {streamDockOpen ? (
                <>
                  <button
                    type="button"
                    className="pastel-btn"
                    onClick={() => {
                      SoundManager.playClick();
                      onMinimizeStreamDock && onMinimizeStreamDock(!streamDockMinimized);
                    }}
                  >
                    {streamDockMinimized ? 'Expand Dock' : 'Minimize to Pill'}
                  </button>
                  <button
                    type="button"
                    className="pastel-btn"
                    onClick={() => {
                      SoundManager.playClick();
                      onCloseStreamDock && onCloseStreamDock();
                    }}
                  >
                    Stop Dock
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="focus-secondary-btn"
                  onClick={() => launchStreamUrl(ytInput || DEFAULT_SUBLIMINAL_PLAYLIST.url)}
                >
                  Open Subliminal Dock
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleLoadYt} className="focus-theater-form">
            <input
              type="text"
              value={ytInput}
              onChange={(e) => {
                setYtInput(e.target.value);
                if (urlError) setUrlError('');
              }}
              placeholder="Paste YouTube playlist URL, watch URL, or playlist/video ID..."
              className="focus-text-input"
              aria-label="YouTube study playlist or video URL"
            />
            <input
              type="text"
              maxLength={40}
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              placeholder="Label to save (optional)..."
              className="focus-text-input focus-subliminal-label-input"
              aria-label="Custom playlist preset name"
            />
            <button type="submit" className="focus-secondary-btn">
              Play in Dock
            </button>
            <button type="button" className="pastel-btn" onClick={handleSavePreset}>
              + Save Preset
            </button>
          </form>

          {urlError && <p className="subliminal-dock__error">{urlError}</p>}

          <div className="focus-theater-presets">
            {CURATED_STUDY_STREAMS.map((stream) => {
              const isSelected =
                streamDockOpen &&
                activeParsed.valid &&
                ((stream.playlistId && stream.playlistId === activeParsed.playlistId) ||
                  (stream.videoId &&
                    stream.videoId === activeParsed.videoId &&
                    !activeParsed.playlistId));
              return (
                <button
                  key={stream.id}
                  type="button"
                  className={`focus-reason-pill ${isSelected ? 'focus-reason-pill--active' : ''}`}
                  onClick={() => launchStreamUrl(stream.url)}
                >
                  {stream.label}
                </button>
              );
            })}

            {savedAudioStreams.map((saved) => (
              <span key={saved.id} className="focus-subliminal-saved-chip">
                <button
                  type="button"
                  className={`focus-reason-pill ${
                    streamDockOpen && youtubeUrl === saved.url ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => launchStreamUrl(saved.url)}
                >
                  ★ {saved.label}
                </button>
                <button
                  type="button"
                  className="focus-subliminal-chip-del"
                  onClick={() => handleRemoveSaved(saved.id)}
                  aria-label={`Remove saved stream ${saved.label}`}
                  title="Remove saved stream"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="focus-subliminal-intention-box">
            <div className="focus-subliminal-intention-head">
              <span className="focus-sound-presets__lbl">Manifestation Intention Pairing</span>
              {activeParsed.valid && (
                <a
                  href={activeParsed.openUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pastel-btn"
                  style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                >
                  Open on YouTube ↗
                </a>
              )}
            </div>
            <input
              type="text"
              maxLength={85}
              value={subliminalAffirmation}
              onChange={(e) =>
                onUpdateStudioV2 && onUpdateStudioV2({ subliminalAffirmation: e.target.value })
              }
              placeholder="Write what you're manifesting while studying (e.g., 9.5+ SGPA, effortless exam recall)..."
              className="focus-text-input"
              aria-label="Study manifestation intention"
            />
            <div className="focus-theater-presets">
              {SUBLIMINAL_MANIFESTATIONS.map((mantra) => (
                <button
                  key={mantra}
                  type="button"
                  className={`focus-reason-pill ${
                    subliminalAffirmation === mantra ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => {
                    SoundManager.playClick();
                    onUpdateStudioV2 && onUpdateStudioV2({ subliminalAffirmation: mantra });
                  }}
                >
                  {mantra}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
