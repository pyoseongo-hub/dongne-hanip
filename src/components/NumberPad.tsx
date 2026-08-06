import { useState } from 'react';
import { Sheet } from './Sheet';
import { Button3D } from './Button3D';
import { feedback } from '../app/feedback';

export type PadMode = 'add' | 'sub' | 'set';

interface Props {
  playerName: string;
  currentScore: number;
  /** 그 게임에서 자주 넣는 점수. 게임을 고르면 우노는 20·50, 젝스님트는 1·2·3·5가 된다 */
  quick?: number[];
  onClose: () => void;
  onApply: (mode: PadMode, value: number) => void;
}

const QUICK_DELTA = [5, 10, 50, 100];
const QUICK_SET = [0, 10, 50, 100];

/** 점수를 눌렀을 때 올라오는 숫자판. 더하기·빼기·바로 설정 세 가지. */
export function NumberPad({ playerName, currentScore, quick: quickProp, onClose, onApply }: Props) {
  const [mode, setMode] = useState<PadMode>('add');
  const [text, setText] = useState('');

  const typed = Number(text || '0');
  const preview = mode === 'set' ? typed : mode === 'sub' ? currentScore - typed : currentScore + typed;

  const push = (digit: string) => {
    feedback('tap', 6);
    setText((t) => (t.length >= 5 ? t : (t + digit).replace(/^0+(?=\d)/, '')));
  };

  const apply = (value: number) => {
    if (mode !== 'set' && value === 0) {
      onClose();
      return;
    }
    onApply(mode, value);
    onClose();
  };

  const quick = mode === 'set' ? QUICK_SET : quickProp?.length ? quickProp : QUICK_DELTA;
  const sign = mode === 'sub' ? '−' : mode === 'add' ? '+' : '';

  return (
    <Sheet title={`${playerName} 점수`} onClose={onClose}>
      <div className="pad__modes">
        {(
          [
            ['add', '더하기'],
            ['sub', '빼기'],
            ['set', '바로 설정'],
          ] as [PadMode, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="chip"
            aria-pressed={mode === value}
            onClick={() => {
              feedback('tap', 6);
              setMode(value);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="pad__preview">
        <span className="num pad__now">{currentScore}</span>
        <span className="pad__arrow">→</span>
        <span className="num pad__next">{preview}</span>
      </div>

      <div className="pad__quick">
        {quick.map((v) => (
          <Button3D key={v} size="sm" variant="ghost" onClick={() => apply(v)}>
            {mode === 'set' ? v : `${sign}${v}`}
          </Button3D>
        ))}
      </div>

      <div className="pad__grid">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className="btn3d pad__key num" onClick={() => push(d)}>
            {d}
          </button>
        ))}
        <button
          type="button"
          className="btn3d pad__key"
          onClick={() => {
            feedback('tap', 6);
            setText('');
          }}
          aria-label="지우기"
        >
          C
        </button>
        <button type="button" className="btn3d pad__key num" onClick={() => push('0')}>
          0
        </button>
        <button
          type="button"
          className="btn3d pad__key"
          onClick={() => {
            feedback('tap', 6);
            setText((t) => t.slice(0, -1));
          }}
          aria-label="한 자 지우기"
        >
          ⌫
        </button>
      </div>

      <Button3D variant="accent" size="lg" block onClick={() => apply(typed)} disabled={text === ''}>
        {mode === 'set' ? `${typed}점으로 정하기` : `${sign}${typed} 넣기`}
      </Button3D>
    </Sheet>
  );
}
