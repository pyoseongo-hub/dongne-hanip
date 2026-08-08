import { useEffect, useRef, useState } from 'react';
import { Button3D } from './Button3D';
import { feedback } from '../app/feedback';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

function Face({ value, rolling }: { value: number; rolling: boolean }) {
  return (
    <div className={`die${rolling ? ' die--rolling' : ''}`} aria-hidden>
      {PIPS[value].map(([x, y], i) => (
        <span key={i} className="die__pip" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
    </div>
  );
}

/** 주사위. 1개 또는 2개를 굴린다. 굴리는 동안 눈이 바뀌다가 멈춘다. */
export function Dice() {
  const [count, setCount] = useState(1);
  const [values, setValues] = useState<number[]>([1, 1]);
  const [rolling, setRolling] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  // 굴리는 중에 판이 끝나면 이 화면이 사라진다. 그때 타이머를 안 끄면
  // 없어진 화면을 계속 고치려 든다.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const roll = () => {
    if (rolling) return;
    feedback('tap', [8, 40, 8]);
    setRolling(true);

    let left = 8;
    const spin = () => {
      setValues([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
      left -= 1;
      if (left > 0) {
        timer.current = window.setTimeout(spin, 60 + (8 - left) * 12);
      } else {
        setRolling(false);
        feedback('plus', 14);
      }
    };
    spin();
  };

  const shown = values.slice(0, count);
  const sum = shown.reduce((a, b) => a + b, 0);

  return (
    <div className="dice">
      <div className="dice__faces" role="status" aria-label={`주사위 ${shown.join(', ')}`}>
        {shown.map((v, i) => (
          <Face key={i} value={v} rolling={rolling} />
        ))}
      </div>
      <div className="dice__side">
        {count === 2 && <div className="dice__sum num">합 {sum}</div>}
        <Button3D variant="accent" onClick={roll} aria-label="주사위 굴리기">
          굴리기
        </Button3D>
        <button
          type="button"
          className="chip"
          aria-pressed={count === 2}
          onClick={() => setCount((c) => (c === 1 ? 2 : 1))}
        >
          {count === 1 ? '1개' : '2개'}
        </button>
      </div>
    </div>
  );
}
