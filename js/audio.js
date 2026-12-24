window.HelioGame = window.HelioGame || {};

(function (HG) {
  let ctx = null;
  let muted = false;
  let windGain = null;
  let windFilter = null;
  let lastTickAt = 0;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        setupWindBed();
      } catch (err) {
        return null;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setupWindBed() {
    if (!ctx || windGain) return;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.4;

    windGain = ctx.createGain();
    windGain.gain.value = 0.0;

    source.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    source.start();
  }

  function playTone(freq, duration, type, peakGain, endFreq) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain || 0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  HG.audio = {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
      if (windGain && ctx) {
        windGain.gain.setTargetAtTime(muted ? 0 : windGain.gain.value, ctx.currentTime, 0.08);
      }
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },
    updateWind(gustStrength, active) {
      if (!ctx || !windGain || !windFilter) return;
      const targetGain = muted || !active ? 0 : HG.clamp((gustStrength - 0.1) * 0.024, 0, 0.045);
      const targetFreq = 220 + HG.clamp(gustStrength, 0, 2.2) * 280;
      windGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.18);
      windFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.22);
    },
    playGearTick() {
      const now = performance.now();
      if (now - lastTickAt < 55) return;
      lastTickAt = now;
      playTone(190, 0.04, "triangle", 0.035, 130);
    },
    playSelect() {
      playTone(420, 0.08, "sine", 0.045, 560);
    },
    playBeamLock(laneIndex) {
      const base = laneIndex === 0 ? 587.33 : 659.25;
      playTone(base, 0.22, "sine", 0.055, base * 1.12);
    },
    playBeamLost() {
      playTone(280, 0.14, "triangle", 0.03, 195);
    },
    playLeverToggle(engaged) {
      playTone(engaged ? 220 : 180, 0.12, "square", 0.03, engaged ? 310 : 130);
    },
    playWaterWarning(stage) {
      if (stage <= 0) return;
      const freq = stage === 3 ? 392 : stage === 2 ? 311 : 261.6;
      playTone(freq, 0.18, "sine", 0.04, freq * 0.92);
    },
    playMissionResult(won, isGrandVictory) {
      const notes = isGrandVictory
        ? [523.25, 659.25, 783.99, 1046.5]
        : won
          ? [440, 554.37, 659.25]
          : [293.66, 261.63, 220];
      notes.forEach((freq, idx) => {
        window.setTimeout(() => {
          playTone(freq, isGrandVictory ? 0.42 : 0.28, won ? "triangle" : "sine", 0.06);
        }, idx * 115);
      });
    }
  };
})(window.HelioGame);
