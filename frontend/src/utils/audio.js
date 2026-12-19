let sharedCtx = null;
let ambientNodes = null;
let currentAmbientMode = "off";

function getCtx() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) sharedCtx = new AudioCtx();
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(ctx, freq, startOffset, duration, peak = 0.12, type = "sine") {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + startOffset + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.05);
}

export function playChime(style = "bell") {
  try {
    const ctx = getCtx();
    if (!ctx) return;

    if (style === "chime") {
      // Warm ascending triad
      playTone(ctx, 523.25, 0, 0.8, 0.1, "triangle");
      playTone(ctx, 659.25, 0.12, 0.85, 0.09, "triangle");
      playTone(ctx, 783.99, 0.24, 1.1, 0.1, "sine");
      return;
    }

    if (style === "soft") {
      playTone(ctx, 440, 0, 0.7, 0.09, "sine");
      playTone(ctx, 554.37, 0.18, 0.9, 0.07, "sine");
      return;
    }

    // Default: serene bell harmonic pair
    playTone(ctx, 587.33, 0, 1.4, 0.11, "sine");
    playTone(ctx, 1174.66, 0, 0.9, 0.04, "sine");
    playTone(ctx, 880, 0.22, 1.6, 0.09, "sine");
  } catch {}
}

export function stopAmbient() {
  if (ambientNodes) {
    try {
      ambientNodes.gain.gain.setTargetAtTime(0.0001, ambientNodes.ctx.currentTime, 0.18);
      const nodes = ambientNodes;
      setTimeout(() => {
        try {
          nodes.source.stop();
          nodes.source.disconnect();
        } catch {}
      }, 650);
    } catch {}
    ambientNodes = null;
  }
  currentAmbientMode = "off";
}

export function setAmbientSound(mode) {
  if (mode === currentAmbientMode) return;
  stopAmbient();
  if (!mode || mode === "off") return;

  try {
    const ctx = getCtx();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (mode === "brown") {
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 3.0;
      }
    } else {
      // Soft pink-ish rain noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.05) * 1.1;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = mode === "brown" ? 360 : 1200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(mode === "brown" ? 0.14 : 0.06, ctx.currentTime, 0.35);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    ambientNodes = { ctx, source, gain };
    currentAmbientMode = mode;
  } catch {}
}

export function sendBrowserNotification(title, body) {
  try {
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {}
}
