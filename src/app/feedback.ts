// 진동과 소리. 둘 다 설정에서 끌 수 있고, 안 되는 기기에서는 조용히 넘어간다.
// 소리 파일을 넣지 않고 WebAudio로 만든다 — 앱 용량이 커지지 않는다.

import { getSnapshot } from '../game/store';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  // 안드로이드는 손가락이 닿기 전까지 소리를 막아 둔다.
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

type Tone = 'tap' | 'plus' | 'minus' | 'turn' | 'win' | 'alarm';

const TONES: Record<Tone, { freq: number; ms: number; type: OscillatorType }[]> = {
  tap: [{ freq: 660, ms: 45, type: 'triangle' }],
  plus: [{ freq: 780, ms: 60, type: 'triangle' }],
  minus: [{ freq: 320, ms: 70, type: 'sine' }],
  turn: [
    { freq: 520, ms: 60, type: 'square' },
    { freq: 780, ms: 90, type: 'square' },
  ],
  win: [
    { freq: 660, ms: 110, type: 'square' },
    { freq: 880, ms: 110, type: 'square' },
    { freq: 1180, ms: 220, type: 'square' },
  ],
  alarm: [
    { freq: 880, ms: 140, type: 'sawtooth' },
    { freq: 620, ms: 220, type: 'sawtooth' },
  ],
};

export function playTone(tone: Tone): void {
  if (!getSnapshot().settings.sound) return;
  const ac = audio();
  if (!ac) return;

  let at = ac.currentTime;
  for (const step of TONES[tone]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = step.type;
    osc.frequency.value = step.freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.14, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + step.ms / 1000);
    osc.connect(gain).connect(ac.destination);
    osc.start(at);
    osc.stop(at + step.ms / 1000 + 0.02);
    at += step.ms / 1000;
  }
}

export function buzz(pattern: number | number[] = 12): void {
  if (!getSnapshot().settings.vibrate) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* 진동이 없는 기기 */
  }
}

/** 점수가 오르내릴 때처럼 소리와 진동을 같이 주는 자리 */
export function feedback(tone: Tone, pattern?: number | number[]): void {
  playTone(tone);
  buzz(pattern ?? (tone === 'minus' ? 18 : 10));
}
