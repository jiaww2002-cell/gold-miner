// Procedural Web Audio ASMR Sound Engine for "黄金矿工"
class ASMRAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
    this.suctionNodes = null;
    this.lastScrapeTime = 0;
    this.lastFizzTime = 0;
    this.lastStretchTime = 0;
    this.lastFeatherTime = 0;
    this.lastSwabTime = 0;
    this.lastBumpTime = 0;
  }

  ensureInit() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(2.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.enabled) {
      this.setSuctionActive(false);
    }
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Slightly pink-tinted organic noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.35) * 0.65));
    }
    return buffer;
  }

  // Crisp metallic click when opening/closing forceps
  playForcepsClick(isClosing = true) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isClosing ? 1850 : 1250, now);
    osc.frequency.exponentialRampToValueAtTime(isClosing ? 620 : 880, now + 0.032);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  // Papery scrape / scoop contact against earwax
  playScrape(intensity = 0.6) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScrapeTime < 0.055) return;
    this.lastScrapeTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const offset = Math.random() * 1.4;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600 + Math.random() * 900, now);
    filter.Q.setValueAtTime(2.6, now);

    const gain = this.ctx.createGain();
    const vol = Math.min(0.16, 0.04 + intensity * 0.1);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, offset, 0.085);
  }

  // Crisp detach snap when peeling wax off the wall
  playPeelSnap(size = 1.0) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;

    // Tiny resonant pop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = Math.max(220, 560 - size * 120);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.65, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.7, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    // Subtle crisp paper tear tail
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.06, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.5, 0.07);
  }

  // Crisp dry flaky crunch / crack sound when prying open layered crusty earwax!
  playCrackCrunch(intensity = 0.9) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const bursts = 3;
    for (let i = 0; i < bursts; i++) {
      const t = now + i * (0.018 + Math.random() * 0.014);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100 + Math.random() * 1800, t);
      bp.Q.setValueAtTime(3.2, t);

      const g = this.ctx.createGain();
      const vol = Math.min(0.22, (0.09 + intensity * 0.09) * (1 - i * 0.2));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.042);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      src.start(t, Math.random() * 1.5, 0.05);
    }
  }

  // Tacky waxy tension sound while tugging a big plug
  playStretch(tension = 0.5) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastStretchTime < 0.09) return;
    this.lastStretchTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480 + tension * 520, now);
    filter.Q.setValueAtTime(4.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05 + tension * 0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.2, 0.11);
  }

  // Mega satisfying POP + Golden chime when extracted to tray!
  playPopExtract(weightMg = 10) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const isBig = weightMg >= 25;

    // Deep cork-pop "THWOP!"
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = isBig ? 140 : 240;
    const peakF = isBig ? 460 : 680;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(peakF, now + 0.075);
    osc.frequency.exponentialRampToValueAtTime(startF * 1.1, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBig ? 0.28 : 0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Golden clink chime
    const notes = isBig ? [784, 1046.5, 1318.5] : [880, 1174.6];
    notes.forEach((freq, idx) => {
      const c = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      const t = now + 0.05 + idx * 0.045;
      c.type = 'sine';
      c.frequency.setValueAtTime(freq, t);
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(0.08, t + 0.008);
      cg.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
      c.connect(cg);
      cg.connect(this.ctx.destination);
      c.start(t);
      c.stop(t + 0.35);
    });
  }

  // Effervescent micro-bubble fizz for softening drops
  playDropFizz() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastFizzTime < 0.065) return;
    this.lastFizzTime = now;

    // Tiny water bloop + high fizz
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const f = 900 + Math.random() * 650;
    osc.frequency.setValueAtTime(f * 0.7, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.045);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(4200 + Math.random() * 1400, now);
    hp.Q.setValueAtTime(1.8, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.04, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.4, 0.1);
  }

  // Smooth continuous suction loop
  setSuctionActive(active) {
    if (!active || !this.enabled) {
      if (this.suctionNodes) {
        const { src, gain } = this.suctionNodes;
        const now = this.ctx.currentTime;
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(0.0001, now, 0.04);
          setTimeout(() => {
            try { src.stop(); } catch (_) {}
          }, 160);
        } catch (_) {}
        this.suctionNodes = null;
      }
      return;
    }

    if (this.suctionNodes) return;
    if (!this.ensureInit()) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.Q.setValueAtTime(1.3, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.09);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);

    this.suctionNodes = { src, bp, gain };
  }

  // Crisp "tick-bloop" when vacuuming a crumb
  playCrumbSuck() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 620 + Math.random() * 480;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.045);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Silky whisper for goose feather brushing
  playFeatherBrush(speed = 0.5) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastFeatherTime < 0.08) return;
    this.lastFeatherTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(2400 + Math.random() * 600, now);
    lp.Q.setValueAtTime(1.0, now);

    const g = this.ctx.createGain();
    const vol = Math.min(0.075, 0.02 + speed * 0.045);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.4, 0.13);
  }

  // Crisp ASMR hair pluck "twang-pop!"
  playHairPluck() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 + Math.random() * 110, now);
    osc.frequency.exponentialRampToValueAtTime(1180 + Math.random() * 250, now + 0.045);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.15, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  // Soft cotton swab rubbing / wiping away ear oil
  playSwabWipe(speed = 0.5) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSwabTime < 0.075) return;
    this.lastSwabTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150 + Math.random() * 450, now);
    bp.Q.setValueAtTime(1.6, now);

    const g = this.ctx.createGain();
    const vol = Math.min(0.1, 0.03 + speed * 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.4, 0.12);
  }

  // Sparkle clean ding when an oil stain is wiped spotless
  playSparkleClean() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1318.5, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  // Soft low thud when bumping canal wall or eardrum
  playBumpWall(hard = false) {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBumpTime < 0.24) return;
    this.lastBumpTime = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hard ? 150 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(hard ? 0.22 : 0.12, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Celebratory warm golden arpeggio
  playVictory() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = now + i * 0.08;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  // Descending ouch / fail sound when satisfaction drops to 40%
  playFail() {
    if (!this.ensureInit()) return;
    const now = this.ctx.currentTime;
    const notes = [360, 290, 210];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = now + i * 0.12;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.86, t + 0.16);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}

window.ASMRAudio = ASMRAudio;
