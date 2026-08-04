import { useCallback, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface Props {
  onStep: (amount: number) => void;
  /** 한 번 누를 때 더할 값(−면 음수) */
  step: number;
  label: string;
  className?: string;
  children: ReactNode;
}

// 계속 누르고 있으면 점점 빨라진다. 30점을 넣으려고 서른 번 누르지 않게.
const FIRST_DELAY = 380;
const SPEEDS = [260, 190, 130, 90, 60, 45];
/** 이만큼 반복하면 한 번에 5배씩 올린다 */
const BIG_AFTER = 14;

export function HoldButton({ onStep, step, label, className = '', children }: Props) {
  const timer = useRef<number | undefined>(undefined);
  const count = useRef(0);

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    count.current = 0;
  }, []);

  useEffect(() => stop, [stop]);

  const tick = useCallback(() => {
    count.current += 1;
    const amount = count.current > BIG_AFTER ? step * 5 : step;
    onStep(amount);
    const speed = SPEEDS[Math.min(Math.floor(count.current / 4), SPEEDS.length - 1)];
    timer.current = window.setTimeout(tick, speed);
  }, [onStep, step]);

  const start = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      onStep(step);
      count.current = 0;
      timer.current = window.setTimeout(tick, FIRST_DELAY);
    },
    [onStep, step, tick]
  );

  return (
    <button
      type="button"
      className={`btn3d ${className}`}
      aria-label={label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}
