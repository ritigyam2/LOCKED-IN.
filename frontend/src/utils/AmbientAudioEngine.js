// Multi-layered procedural Foley & musical Web Audio API engine for Page 2.
// Synthesizes distinct Rain droplets, Rhodes Lo-Fi Vinyl, Matcha Cafe clinks/steam,
// Quiet Library page turns, and Night Moon cricket chirps with zero external files.

const CHANNEL_KEYS = ['rain', 'lofi', 'cafe', 'library', 'moon'];

const LOFI_CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 349.23], // G7
];

class AmbientAudioEngineClass {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.channels = new Map();
    this.noiseBuffers = new Map();
    this.currentMix = { rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 };
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _getNoiseBuffer(type) {
    if (this.noiseBuffers.has(type)) return this.noiseBuffers.get(type);
    const ctx = this.ctx;
    const sampleRate = ctx.sampleRate || 44100;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.1;
      }
    } else if (type === 'crackle') {
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() < 0.0018 ? (Math.random() * 2 - 1) * 0.72 : 0;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.153852;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
        b6 = white * 0.115926;
      }
    }

    this.noiseBuffers.set(type, buffer);
    return buffer;
  }

  _triggerNoiseBurst(destGain, { freq = 1800, q = 1.2, duration = 0.25, peak = 0.22, buf = 'pink' }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(buf);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.25), now + duration);
    filter.Q.value = q;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + Math.min(0.05, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(destGain);
    src.start(now, Math.random() * 2.5, duration + 0.05);
  }

  _triggerRainDrop(destGain) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 650 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.055);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(env);
    env.connect(destGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  _triggerCafeClink(destGain) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    [2950 + Math.random() * 400, 4420 + Math.random() * 350].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(idx === 0 ? 0.042 : 0.022, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(env);
      env.connect(destGain);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  _triggerCricketChirp(destGain) {
    const ctx = this.ctx;
    if (!ctx) return;
    const basePitch = 4450 + Math.random() * 550;
    const pulses = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i += 1) {
      const start = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(basePitch, start);
      osc.frequency.linearRampToValueAtTime(basePitch + 320, start + 0.032);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.058, start + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
      osc.connect(env);
      env.connect(destGain);
      osc.start(start);
      osc.stop(start + 0.065);
    }
  }

  _triggerLofiChord(destGain, notes) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.connect(destGain);

    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.028, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);
      osc.connect(env);
      env.connect(filter);
      osc.start(now);
      osc.stop(now + 3.0);
    });
  }

  _startChannelNodes(key) {
    const ctx = this._ensureContext();
    if (!ctx) return null;
    if (this.channels.has(key)) return this.channels.get(key);

    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.masterGain);

    const stoppables = [];
    const intervals = [];

    const spawnNoise = (bufType, filterType, freq, q = 0.7, subGain = 1) => {
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(bufType);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = subGain;
      src.connect(filter);
      filter.connect(g);
      g.connect(gain);
      src.start();
      stoppables.push(src);
      return { src, filter, g };
    };

    if (key === 'rain') {
      spawnNoise('pink', 'lowpass', 1200, 0.55, 0.78);
      spawnNoise('brown', 'lowpass', 320, 0.65, 0.42);
      intervals.push(
        setInterval(() => {
          if (Math.random() < 0.7) this._triggerRainDrop(gain);
        }, 280)
      );
    } else if (key === 'lofi') {
      spawnNoise('brown', 'lowpass', 280, 0.6, 0.25);
      spawnNoise('crackle', 'bandpass', 2500, 1.4, 0.52);
      let chordIdx = 0;
      this._triggerLofiChord(gain, LOFI_CHORDS[0]);
      intervals.push(
        setInterval(() => {
          chordIdx = (chordIdx + 1) % LOFI_CHORDS.length;
          this._triggerLofiChord(gain, LOFI_CHORDS[chordIdx]);
        }, 3100)
      );
    } else if (key === 'cafe') {
      // Narrow indoor coffee-shop murmur + steam swirls + delicate spoon/cup clinks
      const bed = spawnNoise('brown', 'bandpass', 260, 0.85, 0.65);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.22;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 75;
      lfo.connect(lfoDepth);
      lfoDepth.connect(bed.filter.frequency);
      lfo.start();
      stoppables.push(lfo);

      // Gentle steam hiss / cup clinks
      intervals.push(
        setInterval(() => {
          const r = Math.random();
          if (r < 0.48) {
            this._triggerCafeClink(gain);
          } else if (r < 0.72) {
            this._triggerNoiseBurst(gain, { freq: 1900, q: 1.5, duration: 0.65, peak: 0.14 });
          }
        }, 2600)
      );
    } else if (key === 'library') {
      // Whisper-quiet wood room bed + papery page-turn bursts + pencil strokes
      spawnNoise('brown', 'lowpass', 190, 0.55, 0.28);
      this._triggerNoiseBurst(gain, { freq: 2100, q: 1.8, duration: 0.24, peak: 0.2 });
      intervals.push(
        setInterval(() => {
          const roll = Math.random();
          if (roll < 0.55) {
            // Crisp single page flip
            this._triggerNoiseBurst(gain, {
              freq: 1750 + Math.random() * 800,
              q: 1.6,
              duration: 0.22,
              peak: 0.24,
            });
          } else if (roll < 0.82) {
            // Subtle graphite pencil micro-stroke
            this._triggerNoiseBurst(gain, {
              freq: 2900,
              q: 3.2,
              duration: 0.11,
              peak: 0.13,
            });
          }
        }, 2400)
      );
    } else if (key === 'moon') {
      // Night wind + warm low harmonic fifths + unmistakable cricket chirps
      spawnNoise('brown', 'lowpass', 175, 0.7, 0.34);
      [136.1, 204.15].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = hz;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.032 : 0.015;
        osc.connect(g);
        g.connect(gain);
        osc.start();
        stoppables.push(osc);
      });
      this._triggerCricketChirp(gain);
      intervals.push(
        setInterval(() => {
          if (Math.random() < 0.72) this._triggerCricketChirp(gain);
        }, 1650)
      );
    }

    const entry = { gain, stoppables, intervals };
    this.channels.set(key, entry);
    return entry;
  }

  _stopChannelNodes(key) {
    const entry = this.channels.get(key);
    if (!entry) return;
    entry.intervals.forEach((id) => clearInterval(id));
    entry.stoppables.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already stopped source
      }
    });
    try {
      entry.gain.disconnect();
    } catch {
      // Ignore cleanup error
    }
    this.channels.delete(key);
  }

  applyMix(mix = {}) {
    const merged = { ...this.currentMix, ...mix };
    this.currentMix = merged;

    const anyActive = CHANNEL_KEYS.some((k) => (Number(merged[k]) || 0) > 0.01);
    if (!anyActive && !this.ctx) {
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (const key of CHANNEL_KEYS) {
      const targetVol = Math.max(0, Math.min(1, Number(merged[key]) || 0));
      if (targetVol <= 0.01) {
        const existing = this.channels.get(key);
        if (existing) {
          existing.gain.gain.setTargetAtTime(0, now, 0.08);
          setTimeout(() => {
            if ((this.currentMix[key] || 0) <= 0.01) {
              this._stopChannelNodes(key);
            }
          }, 260);
        }
      } else {
        const entry = this._startChannelNodes(key);
        if (entry) {
          entry.gain.gain.setTargetAtTime(targetVol * 0.58, now, 0.12);
        }
      }
    }
  }

  muteAll() {
    this.applyMix({ rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 });
  }
}

export const AmbientAudioEngine = new AmbientAudioEngineClass();
