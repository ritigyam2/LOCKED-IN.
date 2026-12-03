// Centralized, autoplay-safe micro-interaction sound manager for LOCKED IN.
// Preloads local WAV assets from /sounds/, normalizes volume, and enforces priority + cooldowns.

const SOUND_FILES = {
  'ui-click': { url: '/sounds/ui-click.wav', priority: 10, volume: 0.45 },
  'page-transition': { url: '/sounds/page-transition.wav', priority: 15, volume: 0.55 },
  'task-uncheck': { url: '/sounds/task-uncheck.wav', priority: 15, volume: 0.50 },
  'progress-up': { url: '/sounds/progress-up.wav', priority: 20, volume: 0.50 },
  'item-added': { url: '/sounds/item-added.wav', priority: 30, volume: 0.68 },
  'task-complete': { url: '/sounds/task-complete.wav', priority: 30, volume: 0.72 },
  'selfcare-complete': { url: '/sounds/selfcare-complete.wav', priority: 30, volume: 0.68 },
  'selfcare-all-complete': { url: '/sounds/selfcare-all-complete.wav', priority: 45, volume: 0.80 },
  'daily-complete': { url: '/sounds/daily-complete.wav', priority: 50, volume: 0.82 },
  'subject-complete': { url: '/sounds/subject-complete.wav', priority: 60, volume: 0.86 },
};

class SoundManagerClass {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.buffers = new Map();
    this.htmlAudioCache = new Map();
    this.loadingStarted = false;
    this.lastPlayedAt = 0;
    this.lastPriority = 0;
    this.lastKeyTime = new Map();
    this.activeSource = null;

    if (typeof window !== 'undefined') {
      this._bindUnlock();
    }
  }

  _bindUnlock() {
    const unlock = () => {
      this._ensureContext();
      this._preloadAll();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
  }

  _ensureContext() {
    if (this.ctx || typeof window === 'undefined') return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
      }
    }
    return this.ctx;
  }

  _preloadAll() {
    if (this.loadingStarted || typeof window === 'undefined') return;
    this.loadingStarted = true;

    Object.entries(SOUND_FILES).forEach(([key, meta]) => {
      // Preload lightweight HTMLAudio fallback
      try {
        const audio = new Audio(meta.url);
        audio.preload = 'auto';
        audio.volume = meta.volume;
        this.htmlAudioCache.set(key, audio);
      } catch {
        // Ignore gracefully
      }

      // Decode into WebAudio buffer for instant zero-gap playback
      if (this.ctx && typeof fetch === 'function') {
        fetch(meta.url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
          .then((decoded) => {
            if (decoded) this.buffers.set(key, decoded);
          })
          .catch(() => {
            // HTMLAudio fallback handles playback if decode fails
          });
      }
    });
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  isEnabled() {
    return this.enabled;
  }

  play(key) {
    if (!this.enabled || typeof window === 'undefined') return;
    const meta = SOUND_FILES[key];
    if (!meta) return;

    const now = performance.now();

    // Prevent chaotic rapid-clicking of the same sound
    const prevKeyAt = this.lastKeyTime.get(key) || 0;
    if (now - prevKeyAt < 55) return;

    // Priority gate within a single interaction window (90 ms):
    // suppress lower-priority sounds when a higher-value achievement just fired
    if (now - this.lastPlayedAt < 90 && meta.priority < this.lastPriority) {
      return;
    }

    this.lastKeyTime.set(key, now);
    this.lastPlayedAt = now;
    this.lastPriority = meta.priority;

    const ctx = this._ensureContext();
    if (!this.loadingStarted) this._preloadAll();

    if (ctx && this.buffers.has(key)) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      try {
        // Stop overlapping micro-click if rapid-tapping lower-priority clicks
        if (meta.priority <= 20 && this.activeSource) {
          try {
            this.activeSource.stop();
          } catch {
            // Already ended
          }
        }
        const source = ctx.createBufferSource();
        source.buffer = this.buffers.get(key);
        const gain = ctx.createGain();
        gain.gain.value = meta.volume;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        this.activeSource = source;
        source.onended = () => {
          if (this.activeSource === source) this.activeSource = null;
        };
        return;
      } catch {
        // Fall through to HTMLAudio fallback
      }
    }

    // HTMLAudio fallback (for the very first click before buffer decode completes)
    try {
      const cached = this.htmlAudioCache.get(key);
      const audio = cached ? cached.cloneNode() : new Audio(meta.url);
      audio.volume = meta.volume;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Ignore autoplay errors silently
    }
  }

  playClick() {
    this.play('ui-click');
  }

  playNavigate() {
    this.play('page-transition');
  }

  playTaskComplete() {
    this.play('task-complete');
  }

  playTaskUncheck() {
    this.play('task-uncheck');
  }

  playProgressIncrease() {
    this.play('progress-up');
  }

  playDailyComplete() {
    this.play('daily-complete');
  }

  playSubjectComplete() {
    this.play('subject-complete');
  }

  playSelfCareComplete() {
    this.play('selfcare-complete');
  }

  playSelfCareAllComplete() {
    this.play('selfcare-all-complete');
  }

  playItemAdded() {
    this.play('item-added');
  }
}

export const SoundManager = new SoundManagerClass();
