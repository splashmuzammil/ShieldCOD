const SOUND_STORAGE_KEY = 'shieldcod_sound';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
  if (enabled) {
    playTap();
  }
}

function playTone(
  frequency: number,
  durationMs: number,
  options?: {
    type?: OscillatorType;
    gain?: number;
    delayMs?: number;
    endFrequency?: number;
  },
) {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startAt = ctx.currentTime + (options?.delayMs ?? 0) / 1000;
    const endAt = startAt + durationMs / 1000;
    const peakGain = options?.gain ?? 0.045;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = options?.type ?? 'sine';
    osc.frequency.setValueAtTime(frequency, startAt);
    if (options?.endFrequency) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, options.endFrequency),
        endAt,
      );
    }

    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.linearRampToValueAtTime(peakGain, startAt + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(startAt);
    osc.stop(endAt + 0.02);
  } catch {
    // Ignore audio context blocked errors before user gesture
  }
}

export function playTap(): void {
  playTone(540, 42, { type: 'triangle', gain: 0.03, endFrequency: 420 });
}

export function playCopy(): void {
  playTone(740, 65, { type: 'sine', gain: 0.035, endFrequency: 980 });
}

export function playSuccess(): void {
  playTone(523.25, 110, { type: 'sine', gain: 0.045, delayMs: 0 });
  playTone(659.25, 130, { type: 'sine', gain: 0.045, delayMs: 70 });
  playTone(783.99, 180, { type: 'sine', gain: 0.04, delayMs: 140 });
}

export function playAlert(): void {
  playTone(440, 95, { type: 'triangle', gain: 0.045, delayMs: 0 });
  playTone(349.23, 140, { type: 'triangle', gain: 0.045, delayMs: 90 });
}

export function playError(): void {
  playTone(240, 110, { type: 'sawtooth', gain: 0.025, delayMs: 0, endFrequency: 180 });
  playTone(190, 140, { type: 'sawtooth', gain: 0.025, delayMs: 95, endFrequency: 140 });
}
