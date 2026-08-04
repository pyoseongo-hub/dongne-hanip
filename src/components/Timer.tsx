import { useEffect, useRef, useState } from 'react';
import { Button3D } from './Button3D';
import { feedback } from '../app/feedback';

const PRESETS = [10, 30, 60];

/** 모래시계 대신 쓰는 타이머. 0이 되면 빨갛게 점멸하고 소리·진동으로 알린다. */
export function Timer() {
  const [length, setLength] = useState(30);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const endAt = useRef(0);

  useEffect(() => {
    if (left === null) return;
    const id = window.setInterval(() => {
      const remain = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(remain);
      if (remain === 0) {
        window.clearInterval(id);
        setLeft(null);
        setDone(true);
        feedback('alarm', [90, 70, 90, 70, 180]);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [left === null]);

  const start = (sec: number) => {
    setLength(sec);
    setDone(false);
    endAt.current = Date.now() + sec * 1000;
    setLeft(sec);
    feedback('tap', 10);
  };

  const stop = () => {
    setLeft(null);
    setDone(false);
  };

  const running = left !== null;

  return (
    <div className={`timer${done ? ' timer--done' : ''}`}>
      {running ? (
        <>
          <div className="timer__count num" aria-live="off">
            {left}
          </div>
          <Button3D size="sm" variant="ghost" onClick={stop}>
            그만
          </Button3D>
        </>
      ) : (
        <>
          <div className={`timer__count num${done ? ' timer__count--done' : ''}`} aria-live="polite">
            {done ? '끝!' : '⏱'}
          </div>
          <div className="timer__presets">
            {PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                className="chip"
                aria-pressed={length === sec && !done}
                onClick={() => start(sec)}
              >
                {sec}초
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
