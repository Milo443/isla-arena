export class ArenaAudio {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.voiceQueue = [];
    this.speaking = false;
    this.onSpeakingChange = null;
    this.onBlocked = null;
    this.currentAudio = null;

    // 0% copyright procedural 8-bit chiptune BGM
    this.musicEnabled = true;
    this.musicMood = 'normal';
    this.musicGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.lastKyaAt = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.06;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      this.musicGain.connect(filter);
      filter.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    this.unlocked = true;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this._startMusicLoop();
    this._pumpVoice();
  }

  setMusicEnabled(flag) {
    this.musicEnabled = Boolean(flag);
    if (!this.musicEnabled && this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    } else if (this.musicEnabled && this.unlocked) {
      this._startMusicLoop();
    }
  }

  setMusicMood(mood) {
    if (this.musicMood === mood) return;
    this.musicMood = mood || 'normal';
  }

  _startMusicLoop() {
    if (this.musicTimer || !this.musicEnabled) return;
    const normalMelody = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 1046, 880, 784, 659];
    const normalBass = [261, 0, 261, 0, 220, 0, 220, 0, 174, 0, 174, 0, 196, 0, 196, 0];
    const bossMelody = [293, 349, 440, 349, 466, 440, 392, 349, 293, 392, 440, 523, 466, 440, 392, 330];
    const bossBass = [146, 146, 146, 0, 174, 174, 174, 0, 130, 130, 130, 0, 164, 164, 196, 0];

    const tick = () => {
      this.musicTimer = null;
      if (!this.musicEnabled) return;
      const ctx = this.ctx;
      const tempoMs = this.musicMood === 'urgent' ? 205 : this.musicMood === 'boss' ? 225 : 265;
      if (ctx && ctx.state === 'running' && this.musicGain) {
        const duckTarget = this.speaking ? 0.018 : 0.055;
        this.musicGain.gain.setTargetAtTime(duckTarget, ctx.currentTime, 0.12);

        const idx = this.musicStep % 16;
        const melArr = this.musicMood === 'boss' ? bossMelody : normalMelody;
        const bassArr = this.musicMood === 'boss' ? bossBass : normalBass;
        const mel = melArr[idx];
        const bass = bassArr[idx];
        const now = ctx.currentTime;

        if (mel > 0) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(mel, now);
          g.gain.setValueAtTime(0.32, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + tempoMs / 1000 * 0.85);
          osc.connect(g);
          g.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + tempoMs / 1000 * 0.88);
        }
        if (bass > 0) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(bass, now);
          g.gain.setValueAtTime(0.55, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + tempoMs / 1000 * 0.9);
          osc.connect(g);
          g.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + tempoMs / 1000 * 0.92);
        }
        this.musicStep += 1;
      }
      this.musicTimer = setTimeout(tick, tempoMs);
    };
    tick();
  }

  // Cute multi-formant anime "kya~!" / "kyu~!" voice bump unique per character
  playBump(intensity = 0.5, voiceProfile = null) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastKyaAt < 85) return;
    this.lastKyaAt = nowMs;

    const now = ctx.currentTime;
    const basePitch = (voiceProfile && voiceProfile.pitch) || 500;
    const fScale = (voiceProfile && voiceProfile.formantScale) || 1.0;
    const inflection = ((voiceProfile && voiceProfile.inflection) || 0) % 3;
    const jitter = 0.96 + Math.random() * 0.08;
    const p0 = basePitch * jitter;
    const vol = Math.min(0.22, 0.08 + intensity * 0.12);

    // 1. Crisp 14ms "k" consonant click (short highpass filtered noise burst)
    const clickLen = Math.max(1, Math.floor(ctx.sampleRate * 0.015));
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const ch = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / clickLen);
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200 * fScale, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(vol * 0.36, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
    clickSrc.connect(hp);
    hp.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickSrc.start(now);

    // 2. Voiced "y" -> "a" anime syllable through dual vocal formant filters
    const dur = 0.135 + intensity * 0.035;
    const vStart = now + 0.01;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    const applyContour = (osc) => {
      if (inflection === 0) {
        // Surprised rising "kya?!"
        osc.frequency.setValueAtTime(p0 * 0.88, vStart);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.32, vStart + dur * 0.65);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.24, vStart + dur);
      } else if (inflection === 1) {
        // Bubbly bouncy "kyaa~!"
        osc.frequency.setValueAtTime(p0 * 0.92, vStart);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.25, vStart + dur * 0.38);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.06, vStart + dur);
      } else {
        // Tiny high squeak "kyu~!"
        osc.frequency.setValueAtTime(p0 * 1.02, vStart);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.38, vStart + dur * 0.5);
        osc.frequency.exponentialRampToValueAtTime(p0 * 1.2, vStart + dur);
      }
    };
    applyContour(osc1);
    applyContour(osc2);

    const oscMix = ctx.createGain();
    oscMix.gain.value = 1.0;
    const g1 = ctx.createGain();
    g1.gain.value = 0.42;
    const g2 = ctx.createGain();
    g2.gain.value = 0.62;
    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(oscMix);
    g2.connect(oscMix);

    // Formant 1 (jaw opening: i -> a)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 4.2;
    f1.frequency.setValueAtTime(380 * fScale, vStart);
    f1.frequency.exponentialRampToValueAtTime((inflection === 2 ? 680 : 940) * fScale, vStart + dur * 0.72);

    // Formant 2 (palatal glide: y -> a)
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 5.0;
    f2.frequency.setValueAtTime(2550 * fScale, vStart);
    f2.frequency.exponentialRampToValueAtTime((inflection === 2 ? 1850 : 1520) * fScale, vStart + dur * 0.75);

    const f1Gain = ctx.createGain();
    f1Gain.gain.value = 0.72;
    const f2Gain = ctx.createGain();
    f2Gain.gain.value = 0.36;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, vStart);
    env.gain.linearRampToValueAtTime(vol, vStart + 0.022);
    env.gain.exponentialRampToValueAtTime(0.001, vStart + dur + 0.01);

    oscMix.connect(f1);
    oscMix.connect(f2);
    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f1Gain.connect(env);
    f2Gain.connect(env);
    env.connect(ctx.destination);

    osc1.start(vStart);
    osc2.start(vStart);
    osc1.stop(vStart + dur + 0.02);
    osc2.stop(vStart + dur + 0.02);
  }

  // Cute descending cartoon whistle + soft poof
  playKO() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.28);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  // Sparkling pentatonic chime (Tier 1 bubble)
  playPowerup() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.09, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.23);
    });
  }

  // Twinkling musical star-chime (Tier 2 orbital stars)
  playSaw() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.11, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.28);
    });
  }

  // Magical shimmer + pop (Tier 3 clones + star beam)
  playLightning() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [1318.5, 1046.5, 1567.98, 2093].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      gain.gain.setValueAtTime(0.1, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.3);
    });
  }

  // Dreamy bass-bell impact (Tier 4 starfall)
  playMeteor() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const bell = ctx.createOscillator();
    const bGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(392, now);
    bell.frequency.exponentialRampToValueAtTime(196, now + 0.45);
    bGain.gain.setValueAtTime(0.22, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    bell.connect(bGain);
    bGain.connect(ctx.destination);
    bell.start(now);
    bell.stop(now + 0.5);

    const sparkle = ctx.createOscillator();
    const sGain = ctx.createGain();
    sparkle.type = 'triangle';
    sparkle.frequency.setValueAtTime(1174.66, now);
    sparkle.frequency.exponentialRampToValueAtTime(1760, now + 0.22);
    sGain.gain.setValueAtTime(0.11, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sparkle.connect(sGain);
    sGain.connect(ctx.destination);
    sparkle.start(now);
    sparkle.stop(now + 0.32);
  }

  playBeep(high = false) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 1046.5 : 659.25, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Bright major-9th harp fanfare
  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.13, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.56);
    });
  }

  playDash() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playChestRoll() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [392, 440, 493, 523, 587].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.18);
      gain.gain.setValueAtTime(0.04, now + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.13);
    });
  }

  playChestOpen() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [587.33, 783.99, 987.77, 1318.51].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      gain.gain.setValueAtTime(0.14, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.36);
    });
  }

  playBombBoom() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playBossSlam() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  enqueueCommentary(commentary) {
    if (!commentary || !commentary.text) return;
    if (commentary.priority >= 3) {
      this.stopCurrentVoice();
      this.voiceQueue = [commentary];
    } else {
      this.voiceQueue.push(commentary);
      if (this.voiceQueue.length > 3) {
        this.voiceQueue.shift();
      }
    }
    this._pumpVoice();
  }

  stopCurrentVoice() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {}
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this._setSpeaking(false);
  }

  _setSpeaking(flag, mood) {
    this.speaking = flag;
    if (typeof this.onSpeakingChange === 'function') {
      this.onSpeakingChange(flag, mood);
    }
  }

  _pumpVoice() {
    if (this.speaking || this.voiceQueue.length === 0) return;
    const item = this.voiceQueue.shift();
    this._setSpeaking(true, item.mood);

    if (item.audioBase64) {
      const audio = new Audio(`data:audio/mpeg;base64,${item.audioBase64}`);
      audio.volume = 0.95;
      this.currentAudio = audio;

      audio.onended = () => {
        this.currentAudio = null;
        this._setSpeaking(false, item.mood);
        this._pumpVoice();
      };
      audio.onerror = () => {
        this.currentAudio = null;
        this._speakFallback(item);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          this.currentAudio = null;
          if (typeof this.onBlocked === 'function') {
            this.onBlocked();
          }
          this._speakFallback(item);
        });
      }
      return;
    }

    this._speakFallback(item);
  }

  _speakFallback(item) {
    if (!('speechSynthesis' in window)) {
      setTimeout(() => {
        this._setSpeaking(false, item.mood);
        this._pumpVoice();
      }, 2800);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(item.text);
      const voices = window.speechSynthesis.getVoices();
      const esVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es-mx')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es-es')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
      if (esVoice) utter.voice = esVoice;
      utter.lang = esVoice ? esVoice.lang : 'es-MX';
      utter.rate = 1.1;
      utter.pitch = 1.08;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        this._setSpeaking(false, item.mood);
        this._pumpVoice();
      };

      utter.onend = done;
      utter.onerror = done;
      setTimeout(done, Math.min(7000, Math.max(2600, item.text.length * 70)));
      window.speechSynthesis.speak(utter);
    } catch {
      setTimeout(() => {
        this._setSpeaking(false, item.mood);
        this._pumpVoice();
      }, 2600);
    }
  }
}
