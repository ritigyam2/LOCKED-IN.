import React, { useEffect, useState } from 'react';
import { AmbientAudioEngine } from '../../utils/AmbientAudioEngine';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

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

const CURATED_STREAMS = [
  { label: 'Lofi Study Beats', videoId: 'jfKfPfyJRdk' },
  { label: 'Rory Gilmore Jazz & Rain', videoId: 'mPZkdNFkNps' },
  { label: 'Classical Focus Piano', videoId: '4Tr0otuiQuU' },
];

export function extractYouTubeEmbedUrl(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return '';
  const trimmed = rawInput.trim();
  const idMatch =
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/.exec(
      trimmed
    );
  if (idMatch) {
    return `https://www.youtube-nocookie.com/embed/${idMatch[1]}?rel=0`;
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube-nocookie.com/embed/${trimmed}?rel=0`;
  }
  return '';
}

/**
 * Pinterest-inspired Ambient Sound Posters + Web Audio Mixer + Distraction-Free Study Theater.
 */
export default function AmbientAudioBar({
  studyMode = 'elle',
  environmentMode = 'default',
  ambientMix = {},
  moodDefaultMix = {},
  youtubeUrl = '',
  onChangeMix,
  onChangeYoutubeUrl,
}) {
  const [theaterOpen, setTheaterOpen] = useState(false);
  const [ytInput, setYtInput] = useState(youtubeUrl || '');
  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const isMidnight = environmentMode === 'midnight-ivy';

  useEffect(() => {
    setYtInput(youtubeUrl || '');
  }, [youtubeUrl]);

  // Apply Web Audio synthesis whenever mix changes cleanly
  useEffect(() => {
    AmbientAudioEngine.applyMix(ambientMix);
  }, [ambientMix]);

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

  const handleLoadYt = (e) => {
    e.preventDefault();
    const clean = extractYouTubeEmbedUrl(ytInput);
    SoundManager.playClick();
    onChangeYoutubeUrl(clean || ytInput.trim());
  };

  const embedSrc = extractYouTubeEmbedUrl(youtubeUrl);

  return (
    <section className="focus-card focus-ambient-section" aria-label="Ambient Soundscapes & Study Posters">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">Pinterest Soundscape Studio</span>
          <h2 className="focus-card__title">Ambient Mix &amp; Visual Reminders</h2>
        </div>

        <div className="focus-ambient-toolbar">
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
            className={`pastel-btn ${theaterOpen ? 'focus-btn-active' : ''}`}
            onClick={() => {
              SoundManager.playClick();
              setTheaterOpen((v) => !v);
            }}
          >
            {theaterOpen ? 'Hide Study Stream' : 'Study Stream Drawer'}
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

      {/* Collapsible Distraction-Free YouTube Study Theater */}
      {theaterOpen && (
        <div className="focus-theater-drawer">
          <form onSubmit={handleLoadYt} className="focus-theater-form">
            <input
              type="text"
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
              placeholder="Paste YouTube watch URL or video ID for distraction-free study audio..."
              className="focus-text-input"
              aria-label="YouTube study video URL or ID"
            />
            <button type="submit" className="focus-secondary-btn">
              Load Stream
            </button>
          </form>

          <div className="focus-theater-presets">
            {CURATED_STREAMS.map((stream) => (
              <button
                key={stream.videoId}
                type="button"
                className="focus-reason-pill"
                onClick={() => {
                  SoundManager.playClick();
                  const nextUrl = `https://www.youtube.com/watch?v=${stream.videoId}`;
                  setYtInput(nextUrl);
                  onChangeYoutubeUrl(nextUrl);
                }}
              >
                {stream.label}
              </button>
            ))}
          </div>

          {embedSrc ? (
            <div className="focus-theater-frame-wrap">
              <iframe
                src={embedSrc}
                title="Distraction-Free Study Stream"
                className="focus-theater-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <p className="focus-empty-copy">
              Pick one of the curated streams above or paste any YouTube URL to play embedded cleanly without related-video rabbit holes.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
