export type SoundKind =
  | "bowl"
  | "hit"
  | "boundary"
  | "sixer"
  | "wicket"
  | "tryAgain"
  | "home";

let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainVal: number,
  delay = 0
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
  }
  gain.gain.setValueAtTime(gainVal, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playSound(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    if (kind === "bowl") {
      playTone(ctx, 320, 140, 0.16, "triangle", 0.08, 0);
    } else if (kind === "hit") {
      playTone(ctx, 260, 90, 0.09, "square", 0.16, 0);
      playTone(ctx, 520, 380, 0.08, "triangle", 0.1, 0.03);
    } else if (kind === "boundary") {
      playTone(ctx, 280, 95, 0.09, "square", 0.18, 0);
      playTone(ctx, 440, 440, 0.12, "triangle", 0.12, 0.07);
      playTone(ctx, 587, 587, 0.18, "triangle", 0.14, 0.18);
    } else if (kind === "sixer") {
      playTone(ctx, 320, 85, 0.11, "square", 0.2, 0);
      playTone(ctx, 523, 523, 0.12, "triangle", 0.14, 0.08);
      playTone(ctx, 659, 659, 0.12, "triangle", 0.14, 0.19);
      playTone(ctx, 784, 880, 0.24, "triangle", 0.16, 0.3);
    } else if (kind === "wicket") {
      playTone(ctx, 190, 65, 0.22, "sawtooth", 0.15, 0);
      playTone(ctx, 140, 55, 0.24, "square", 0.1, 0.09);
    } else if (kind === "tryAgain") {
      playTone(ctx, 330, 330, 0.09, "triangle", 0.12, 0);
      playTone(ctx, 440, 440, 0.09, "triangle", 0.12, 0.09);
      playTone(ctx, 587, 659, 0.18, "triangle", 0.14, 0.18);
    } else if (kind === "home") {
      playTone(ctx, 523, 440, 0.1, "triangle", 0.11, 0);
      playTone(ctx, 392, 330, 0.14, "triangle", 0.1, 0.1);
    }
  } catch {
    // Ignore autoplay errors
  }
}

export function setAudioSuspended(suspended: boolean): void {
  if (!audioCtx) return;
  if (suspended && audioCtx.state === "running") {
    void audioCtx.suspend().catch(() => {});
  } else if (!suspended && audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
}