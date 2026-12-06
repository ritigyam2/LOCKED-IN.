// Spatial Stereo Convolution & Physical Acoustic Engine for Page 2 Soundscapes.
// Builds genuine stereo room impulse responses (ConvolverNode), seamless crossfaded stereo
// noise beds, formant café murmur, espresso steam, damped porcelain cup settles, warm
// tape-saturated Rhodes voicings, linen page turns, and silky nocturnal garden breeze.

const CHANNEL_KEYS = ['rain', 'lofi', 'cafe', 'library', 'moon'];

// Rich extended Rhodes voicings: Cmaj9 -> Am11 -> Fmaj9 -> G13sus4
const LOFI_CHORDS = [
  [261.63, 329.63, 392.0, 493.88, 293.66],
  [220.0, 261.63, 329.63, 392.0, 293.66],
  [174.61, 220.0, 261.63, 329.63, 392.0],
  [196.0, 261.63, 293.66, 349.23, 329.63],
];

class AmbientAudioEngineClass {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.channels = new Map();
    this.noiseBuffers = new Map();
    this.convolvers = new Map();
    this.tapeCurve = null;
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

  _getTapeSaturationCurve() {
    if (this.tapeCurve) return this.tapeCurve;
    const samples = 1024;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i += 1) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.9) * 0.85;
    }
    this.tapeCurve = curve;
    return curve;
  }

  _getRoomConvolver(roomType = 'oakHall') {
    if (this.convolvers.has(roomType)) return this.convolvers.get(roomType);
    const ctx = this.ctx;
    const rate = ctx.sampleRate || 44100;
    const duration = roomType === 'oakHall' ? 1.55 : roomType === 'nightAir' ? 1.85 : 0.95;
    const decayRate = roomType === 'oakHall' ? 2.8 : roomType === 'nightAir' ? 2.1 : 3.6;
    const length = Math.floor(rate * duration);
    const ir = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const env = Math.pow(1 - t, decayRate);
        const white = (Math.random() * 2 - 1) * env;
        // One-pole warm wood absorption filter on impulse tail
        lp = lp * 0.68 + white * 0.32;
        data[i] = lp * (i < 420 ? 0.55 : 0.35);
      }
      // Subtle early wood/glass reflections
      const earlyTaps = roomType === 'cafe' ? [260, 580, 1020] : [380, 920, 1680];
      earlyTaps.forEach((tapSample, idx) => {
        if (tapSample < length) {
          data[tapSample + ch * 37] += (0.28 / (idx + 1)) * (ch === 0 ? 1 : -0.85);
        }
      });
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = ir;
    this.convolvers.set(roomType, convolver);
    return convolver;
  }

  _crossfadeLoopEdges(data, sampleRate) {
    const fadeLen = Math.min(Math.floor(sampleRate * 0.12), Math.floor(data.length / 8));
    for (let i = 0; i < fadeLen; i += 1) {
      const alpha = i / fadeLen;
      const tailIdx = data.length - fadeLen + i;
      const blended = data[i] * alpha + data[tailIdx] * (1 - alpha);
      data[i] = blended;
      data[tailIdx] = data[tailIdx] * alpha + data[i] * (1 - alpha);
    }
  }

  _getStereoNoiseBuffer(type) {
    if (this.noiseBuffers.has(type)) return this.noiseBuffers.get(type);
    const ctx = this.ctx;
    const sampleRate = ctx.sampleRate || 44100;
    const length = sampleRate * 6;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      if (type === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.018 * white) / 1.018;
          data[i] = Math.max(-1, Math.min(1, lastOut * 2.9));
        }
      } else if (type === 'crackle') {
        for (let i = 0; i < length; i += 1) {
          const r = Math.random();
          if (r < 0.00085) {
            data[i] = (Math.random() * 2 - 1) * 0.48;
          } else if (r < 0.0028) {
            data[i] = (Math.random() * 2 - 1) * 0.14;
          } else {
            data[i] = 0;
          }
        }
      } else {
        // Pink noise (Paul Kellet's refined filter)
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
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
          b6 = white * 0.115926;
        }
      }
      this._crossfadeLoopEdges(data, sampleRate);
    }

    this.noiseBuffers.set(type, buffer);
    return buffer;
  }

  _triggerBandBurst(destNode, { freqStart = 1800, freqEnd = 2200, q = 1.4, duration = 0.25, peak = 0.18, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._getStereoNoiseBuffer('pink');

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freqEnd), now + duration);
    filter.Q.value = q;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + Math.min(0.045, duration * 0.28));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));

    src.connect(filter);
    filter.connect(env);
    env.connect(panner);
    panner.connect(destNode);

    const offset = Math.random() * 4.5;
    src.start(now, offset, duration + 0.06);
  }

  _triggerPageTurn(roomBus) {
    const pan = (Math.random() - 0.5) * 0.65;
    // Soft thumb lift on paper margin
    this._triggerBandBurst(roomBus, {
      freqStart: 950,
      freqEnd: 1450,
      q: 1.1,
      duration: 0.11,
      peak: 0.08,
      pan,
    });
    // Crisp linen page arc settle 75ms later
    setTimeout(() => {
      if (!this.ctx || !this.channels.has('library')) return;
      this._triggerBandBurst(roomBus, {
        freqStart: 1550 + Math.random() * 450,
        freqEnd: 2400 + Math.random() * 500,
        q: 1.5,
        duration: 0.26,
        peak: 0.16,
        pan,
      });
    }, 75);
  }

  _triggerClockWoodTick(roomBus, isTock = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._getStereoNoiseBuffer('pink');

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isTock ? 560 : 690;
    bp.Q.value = 3.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.042, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    const panner = ctx.createStereoPanner();
    panner.pan.value = -0.28;

    src.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(roomBus);
    src.start(now, Math.random() * 3, 0.04);
  }

  _triggerFountainPenScribble(roomBus) {
    const strokes = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < strokes; i += 1) {
      setTimeout(() => {
        if (!this.ctx || !this.channels.has('library')) return;
        this._triggerBandBurst(roomBus, {
          freqStart: 2300 + Math.random() * 400,
          freqEnd: 2800 + Math.random() * 300,
          q: 2.3,
          duration: 0.095,
          peak: 0.085,
          pan: 0.18,
        });
      }, i * 165);
    }
  }

  _triggerRainSplash(roomBus) {
    // Organic broadband micro-splash on window glass (zero tonal sine sweeps)
    const pan = (Math.random() - 0.5) * 1.4;
    this._triggerBandBurst(roomBus, {
      freqStart: 2100 + Math.random() * 1400,
      freqEnd: 1600 + Math.random() * 900,
      q: 1.35,
      duration: 0.04 + Math.random() * 0.03,
      peak: 0.03 + Math.random() * 0.04,
      pan,
    });
  }

  _triggerCeramicCupSettle(roomBus) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.85;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(roomBus);

    // 1. Warm oak saucer contact thump (118 Hz -> 68 Hz damped wood resonance)
    const wood = ctx.createOscillator();
    wood.type = 'sine';
    wood.frequency.setValueAtTime(118, now);
    wood.frequency.exponentialRampToValueAtTime(68, now + 0.038);
    const woodEnv = ctx.createGain();
    woodEnv.gain.setValueAtTime(0.0001, now);
    woodEnv.gain.linearRampToValueAtTime(0.065, now + 0.003);
    woodEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    wood.connect(woodEnv);
    woodEnv.connect(panner);
    wood.start(now);
    wood.stop(now + 0.05);

    // 2. Heavily damped stoneware ceramic tap 14ms later
    this._triggerBandBurst(panner, {
      freqStart: 2150 + Math.random() * 250,
      freqEnd: 1850,
      q: 4.5,
      duration: 0.055,
      peak: 0.048,
      pan: 0,
    });
  }

  _triggerEspressoSteam(roomBus) {
    const pan = (Math.random() - 0.5) * 0.6;
    this._triggerBandBurst(roomBus, {
      freqStart: 1950,
      freqEnd: 3150,
      q: 1.25,
      duration: 1.35,
      peak: 0.095,
      pan,
    });
  }

  _triggerLofiRhodesChord(destBus, notes, reverbSend) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 980;
    filter.Q.value = 0.6;

    const saturator = ctx.createWaveShaper();
    saturator.curve = this._getTapeSaturationCurve();
    saturator.oversample = '2x';

    // Gentle tape pitch drift (wow & flutter)
    const wowLfo = ctx.createOscillator();
    wowLfo.frequency.value = 0.36;
    const wowDepth = ctx.createGain();
    wowDepth.gain.value = 4.5; // cents
    wowLfo.connect(wowDepth);
    wowLfo.start(now);
    wowLfo.stop(now + 3.7);

    filter.connect(saturator);
    saturator.connect(destBus);
    if (reverbSend) saturator.connect(reverbSend);

    notes.forEach((freq, idx) => {
      const strumDelay = idx * 0.022;

      // Felt key mallet attack transient (soft wooden mechanical touch)
      const noiseAtk = ctx.createBufferSource();
      noiseAtk.buffer = this._getStereoNoiseBuffer('pink');
      const atkLp = ctx.createBiquadFilter();
      atkLp.type = 'lowpass';
      atkLp.frequency.value = 680;
      const atkGain = ctx.createGain();
      atkGain.gain.setValueAtTime(0.0001, now + strumDelay);
      atkGain.gain.linearRampToValueAtTime(0.018, now + strumDelay + 0.006);
      atkGain.gain.exponentialRampToValueAtTime(0.0001, now + strumDelay + 0.032);
      noiseAtk.connect(atkLp);
      atkLp.connect(atkGain);
      atkGain.connect(filter);
      noiseAtk.start(now + strumDelay, Math.random() * 2, 0.05);

      // Fundamental warm Rhodes tine-sine
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      wowDepth.connect(osc.detune);

      // Gentle 2nd harmonic warmth
      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.value = freq * 2;
      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.008, now);
      overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.65);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + strumDelay);
      env.gain.linearRampToValueAtTime(0.032, now + strumDelay + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.45);

      osc.connect(env);
      overtone.connect(overGain);
      overGain.connect(env);
      env.connect(filter);

      osc.start(now + strumDelay);
      overtone.start(now + strumDelay);
      osc.stop(now + 3.55);
      overtone.stop(now + 0.8);
    });
  }

  _triggerWindChimeBreath(roomBus) {
    const pan = (Math.random() - 0.5) * 0.9;
    // Damped hollow bamboo/leaf rustle + warm airy resonance in convolution tail (no raw synth beep)
    this._triggerBandBurst(roomBus, {
      freqStart: 420 + Math.random() * 140,
      freqEnd: 590 + Math.random() * 160,
      q: 4.2,
      duration: 0.72,
      peak: 0.032,
      pan,
    });
    setTimeout(() => {
      if (!this.ctx || !this.channels.has('moon')) return;
      this._triggerBandBurst(roomBus, {
        freqStart: 780 + Math.random() * 220,
        freqEnd: 640,
        q: 2.2,
        duration: 0.45,
        peak: 0.022,
        pan: -pan * 0.6,
      });
    }, 180);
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

    const createRoomSend = (roomType, wetLevel = 0.34) => {
      const bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(gain);

      const wetGain = ctx.createGain();
      wetGain.gain.value = wetLevel;
      const conv = this._getRoomConvolver(roomType);
      bus.connect(wetGain);
      wetGain.connect(conv);
      conv.connect(gain);
      return bus;
    };

    const spawnNoise = (bufType, filterType, freq, q = 0.7, subGain = 1, dest = gain) => {
      const src = ctx.createBufferSource();
      src.buffer = this._getStereoNoiseBuffer(bufType);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = subGain;
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      src.start();
      stoppables.push(src);
      return { src, filter, g };
    };

    if (key === 'rain') {
      const roomBus = createRoomSend('oakHall', 0.25);
      // Heavy muted library-window rain + distant low storm weight + soft stereo glass shimmer
      spawnNoise('pink', 'lowpass', 1550, 0.55, 0.68, gain);
      spawnNoise('brown', 'lowpass', 210, 0.65, 0.36, gain);
      const glassSwell = spawnNoise('pink', 'bandpass', 2100, 1.15, 0.14, roomBus);
      const gustLfo = ctx.createOscillator();
      gustLfo.frequency.value = 0.14;
      const gustDepth = ctx.createGain();
      gustDepth.gain.value = 520;
      gustLfo.connect(gustDepth);
      gustDepth.connect(glassSwell.filter.frequency);
      gustLfo.start();
      stoppables.push(gustLfo);

      intervals.push(
        setInterval(() => {
          if (Math.random() < 0.78) this._triggerRainSplash(roomBus);
        }, 190)
      );
    } else if (key === 'lofi') {
      const roomBus = createRoomSend('oakHall', 0.42);
      // Warm turntable weight + subtle tape air + irregular vinyl dust
      spawnNoise('brown', 'lowpass', 195, 0.6, 0.22, gain);
      spawnNoise('pink', 'bandpass', 720, 0.8, 0.08, gain);
      spawnNoise('crackle', 'bandpass', 2900, 1.8, 0.34, gain);
      let chordIdx = 0;
      this._triggerLofiRhodesChord(gain, LOFI_CHORDS[0], roomBus);
      intervals.push(
        setInterval(() => {
          chordIdx = (chordIdx + 1) % LOFI_CHORDS.length;
          this._triggerLofiRhodesChord(gain, LOFI_CHORDS[chordIdx], roomBus);
        }, 3600)
      );
    } else if (key === 'cafe') {
      const roomBus = createRoomSend('cafe', 0.38);
      // Formant-shaped distant café murmur + soft espresso room air
      const f1 = spawnNoise('brown', 'bandpass', 270, 1.3, 0.55, gain);
      const f2 = spawnNoise('pink', 'bandpass', 620, 1.6, 0.26, gain);
      spawnNoise('pink', 'bandpass', 1120, 0.9, 0.12, roomBus);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.19;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain);
      lfoGain.connect(f1.filter.frequency);
      lfoGain.connect(f2.filter.frequency);
      lfo.start();
      stoppables.push(lfo);

      intervals.push(
        setInterval(() => {
          const r = Math.random();
          if (r < 0.44) {
            this._triggerCeramicCupSettle(roomBus);
          } else if (r < 0.74) {
            this._triggerEspressoSteam(roomBus);
          }
        }, 2800)
      );
    } else if (key === 'library') {
      const roomBus = createRoomSend('oakHall', 0.48);
      // Oak reading room stillness + soft mechanical wooden escapement tick-tock
      spawnNoise('brown', 'lowpass', 155, 0.55, 0.26, gain);
      let isTock = false;
      this._triggerPageTurn(roomBus);

      intervals.push(
        setInterval(() => {
          isTock = !isTock;
          this._triggerClockWoodTick(roomBus, isTock);
        }, 1000)
      );

      intervals.push(
        setInterval(() => {
          const roll = Math.random();
          if (roll < 0.52) {
            this._triggerPageTurn(roomBus);
          } else if (roll < 0.84) {
            this._triggerFountainPenScribble(roomBus);
          }
        }, 2900)
      );
    } else if (key === 'moon') {
      const roomBus = createRoomSend('nightAir', 0.54);
      // Silky stereo breeze through leaves + nocturnal balcony air (zero raw sine drones)
      spawnNoise('brown', 'lowpass', 145, 0.62, 0.36, gain);
      const leaves = spawnNoise('pink', 'bandpass', 420, 0.9, 0.24, roomBus);
      const breezeLfo = ctx.createOscillator();
      breezeLfo.frequency.value = 0.085;
      const breezeDepth = ctx.createGain();
      breezeDepth.gain.value = 185;
      breezeLfo.connect(breezeDepth);
      breezeDepth.connect(leaves.filter.frequency);
      breezeLfo.start();
      stoppables.push(breezeLfo);

      const canopyAir = spawnNoise('pink', 'bandpass', 250, 1.4, 0.16, roomBus);
      const canopyLfo = ctx.createOscillator();
      canopyLfo.frequency.value = 0.055;
      const canopyDepth = ctx.createGain();
      canopyDepth.gain.value = 70;
      canopyLfo.connect(canopyDepth);
      canopyDepth.connect(canopyAir.filter.frequency);
      canopyLfo.start();
      stoppables.push(canopyLfo);

      intervals.push(
        setInterval(() => {
          if (Math.random() < 0.36) this._triggerWindChimeBreath(roomBus);
        }, 4400)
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
          entry.gain.gain.setTargetAtTime(targetVol * 0.62, now, 0.14);
        }
      }
    }
  }

  muteAll() {
    this.applyMix({ rain: 0, lofi: 0, cafe: 0, library: 0, moon: 0 });
  }
}

export const AmbientAudioEngine = new AmbientAudioEngineClass();
