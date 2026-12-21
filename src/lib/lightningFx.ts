import { AppIconId } from '../types/bolt';

export interface LightningEventDetail {
  iconId?: AppIconId;
  intensity?: 'subtle' | 'full';
  originX?: number; // 0..1 viewport fraction
  originY?: number; // 0..1 viewport fraction
}

const EVENT_NAME = 'bolt:lightning';

/** Dispatches a live theme-aware lightning discharge across the viewport. */
export function triggerLightning(detail: LightningEventDetail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<LightningEventDetail>(EVENT_NAME, { detail }));
}

export function onLightning(handler: (detail: LightningEventDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (ev: Event) => {
    handler((ev as CustomEvent<LightningEventDetail>).detail || {});
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}

/** Synthesizes a short, clean Web Audio electric crackle/chime themed to the active icon. */
export function playLightningSound(iconId: AppIconId = 0) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Short filtered noise burst for electric snap
    const sampleRate = ctx.sampleRate;
    const dur = iconId === 2 ? 0.28 : 0.16;
    const buf = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.pow(1 - i / data.length, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = iconId === 2 ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(
      iconId === 1 ? 1800 : iconId === 2 ? 1200 : iconId === 3 ? 2400 : iconId === 4 ? 1600 : 2000,
      now
    );

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.09, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // Subtle tonal tail per theme
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = iconId === 2 ? 'triangle' : iconId === 4 ? 'sine' : 'sawtooth';
    const startFreq = iconId === 1 ? 880 : iconId === 2 ? 660 : iconId === 3 ? 520 : iconId === 4 ? 740 : 620;
    const endFreq = iconId === 1 ? 1320 : iconId === 2 ? 990 : iconId === 3 ? 110 : iconId === 4 ? 1480 : 180;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.22);

    oGain.gain.setValueAtTime(0.055, now);
    oGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    osc.connect(oGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Audio unavailable or blocked until user interaction
  }
}
