// Ambient Mixer playback engine for LOCKED IN Focus Studio.
// Streams ready-made royalty-free / Creative Commons ambient recordings from /sounds/ambient/
// with lazy per-channel loading, sample-accurate Web Audio looping, and smooth crossfades.

export const AMBIENT_TRACKS = {
  rain: {
    key: 'rain',
    url: '/sounds/ambient/rain.mp3',
    title: 'Soft Rain',
    sourceTitle: 'Rain on leaves (Gravity Sound)',
    license: 'CC BY 4.0',
    headroom: 0.88,
  },
  lofi: {
    key: 'lofi',
    url: '/sounds/ambient/lofi.mp3',
    title: 'Lo-Fi Vinyl',
    sourceTitle: 'LOFI Chill Instrumental Beat - Mellow',
    license: 'Public Domain Mark 1.0',
    headroom: 0.72,
  },
  cafe: {
    key: 'cafe',
    url: '/sounds/ambient/cafe.mp3',
    title: 'Matcha Café',
    sourceTitle: 'Bergmannstr. Berlin Cafe Ambience (Udo Noll / Radio Aporee)',
    license: 'CC BY 3.0',
    headroom: 0.80,
  },
  library: {
    key: 'library',
    url: '/sounds/ambient/library.mp3',
    title: 'Quiet Library',
    sourceTitle: 'TU Delft Library Quiet Study Room (el mar)',
    license: 'CC BY 3.0',
    headroom: 0.88,
  },
  moon: {
    key: 'moon',
    url: '/sounds/ambient/moon.mp3',
    title: 'Night Moon',
    sourceTitle: 'Sauveterre Night Ambience & Crickets (Radio Aporee)',
    license: 'Public Domain Mark 1.0',
    headroom: 0.82,
  },
};

const CHANNEL_KEYS = Object.keys(AMBIENT_TRACKS);
const ACTIVE_THRESHOLD = 0.005;
const FADE_TIME_CONSTANT_SEC = 0.14;

function clampVolume(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(1, num));
}

class AmbientAudioEngineClass {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.channels = new Map();
    this.buffers = new Map();
    this.inFlight = new Map();
    this.targets = new Map();
    this.stopTimers = new Map();
    this.htmlFallbacks = new Map();
    this.unlockBound = false;

    for (const key of CHANNEL_KEYS) {
      this.targets.set(key, 0);
    }

    if (typeof window !== 'undefined') {
      this._bindUnlock();
    }
  }

  _bindUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      const ctx = this._ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Resume any channels whose target volume is already non-zero
      for (const key of CHANNEL_KEYS) {
        const vol = this.targets.get(key) || 0;
        if (vol > ACTIVE_THRESHOLD) {
          this._activateChannel(key, vol);
        }
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.92;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  _clearStopTimer(key) {
    const timer = this.stopTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.stopTimers.delete(key);
    }
  }

  _loadChannelBuffer(key) {
    if (this.buffers.has(key)) {
      return Promise.resolve(this.buffers.get(key));
    }
    if (this.inFlight.has(key)) {
      return this.inFlight.get(key);
    }

    const track = AMBIENT_TRACKS[key];
    const ctx = this._ensureContext();
    if (!track || !ctx || typeof fetch !== 'function') {
      return Promise.resolve(null);
    }

    const promise = fetch(track.url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.buffers.set(key, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  _startHtmlFallback(key, target) {
    if (typeof Audio === 'undefined') return;
    const track = AMBIENT_TRACKS[key];
    if (!track) return;

    let el = this.htmlFallbacks.get(key);
    if (!el) {
      el = new Audio(track.url);
      el.loop = true;
      el.preload = 'auto';
      this.htmlFallbacks.set(key, el);
    }
    el.volume = clampVolume(target * track.headroom);
    if (el.paused) {
      el.play().catch(() => {});
    }
  }

  _stopHtmlFallback(key) {
    const el = this.htmlFallbacks.get(key);
    if (!el) return;
    el.volume = 0;
    if (!el.paused) {
      el.pause();
    }
  }

  _ensureBufferSource(key, buffer) {
    const ctx = this._ensureContext();
    if (!ctx || !this.masterGain || !buffer) return null;

    let entry = this.channels.get(key);
    if (entry) return entry;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.connect(this.masterGain);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gainNode);
    source.start(0);

    entry = { source, gainNode };
    this.channels.set(key, entry);
    return entry;
  }

  async _activateChannel(key, target) {
    this._clearStopTimer(key);
    const track = AMBIENT_TRACKS[key];
    if (!track) return;

    const ctx = this._ensureContext();
    if (!ctx) {
      this._startHtmlFallback(key, target);
      return;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const buffer = await this._loadChannelBuffer(key);
    const latestTarget = this.targets.get(key) || 0;
    if (latestTarget <= ACTIVE_THRESHOLD) {
      return;
    }

    if (!buffer) {
      this._startHtmlFallback(key, latestTarget);
      return;
    }

    this._stopHtmlFallback(key);
    const entry = this._ensureBufferSource(key, buffer);
    if (!entry) return;

    const now = ctx.currentTime;
    const scaled = clampVolume(latestTarget * track.headroom);
    entry.gainNode.gain.cancelScheduledValues(now);
    entry.gainNode.gain.setTargetAtTime(scaled, now, FADE_TIME_CONSTANT_SEC);
  }

  _fadeOutChannel(key) {
    this._stopHtmlFallback(key);

    const entry = this.channels.get(key);
    if (!entry || !this.ctx) return;

    const now = this.ctx.currentTime;
    entry.gainNode.gain.cancelScheduledValues(now);
    entry.gainNode.gain.setTargetAtTime(0, now, 0.1);

    this._clearStopTimer(key);
    const timer = setTimeout(() => {
      if ((this.targets.get(key) || 0) > ACTIVE_THRESHOLD) return;
      const activeEntry = this.channels.get(key);
      if (!activeEntry) return;
      try {
        activeEntry.source.stop();
        activeEntry.source.disconnect();
        activeEntry.gainNode.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      this.channels.delete(key);
      this.stopTimers.delete(key);
    }, 520);

    this.stopTimers.set(key, timer);
  }

  applyMix(mix = {}) {
    if (typeof window === 'undefined') return;

    for (const key of CHANNEL_KEYS) {
      const target = clampVolume(mix?.[key]);
      this.targets.set(key, target);

      if (target > ACTIVE_THRESHOLD) {
        this._activateChannel(key, target);
      } else {
        this._fadeOutChannel(key);
      }
    }
  }

  muteAll() {
    this.applyMix({ rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 });
  }
}

export const AmbientAudioEngine = new AmbientAudioEngineClass();
