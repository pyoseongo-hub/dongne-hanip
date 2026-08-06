import { useEffect } from 'react';
import { Button3D } from '../components/Button3D';
import { Confetti } from '../components/Confetti';
import { toast } from '../app/toast';
import { feedback } from '../app/feedback';
import * as store from '../game/store';
import { useStore } from '../game/useStore';
import { ranking } from '../game/engine';
import { PLAYER_COLORS } from '../game/types';
import { findPreset } from '../game/presets';

interface Props {
  go: (route: string) => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

/** 결과 — 우승자와 폭죽. 저장은 여기서 고른 뒤에 한다(그전에 나가도 판이 살아 있다). */
export function Result({ go }: Props) {
  const { current } = useStore();

  useEffect(() => {
    if (current) feedback('win', [30, 60, 30, 60, 120]);
  }, [current?.id]);

  if (!current) {
    return (
      <div className="screen">
        <p className="empty">보여 줄 판이 없어요.</p>
        <Button3D variant="accent" block onClick={() => go('#/')}>
          홈으로
        </Button3D>
      </div>
    );
  }

  const rows = ranking(current);
  const winners = rows.filter((r) => r.rank === 1);

  const preset = findPreset(current.preset);

  const saveAnd = (after: () => void) => {
    const players = current.players;
    const target = current.target;
    const { preset: presetId, lowWins } = current;
    store.finishGame();
    after();
    return { players, target, preset: presetId, lowWins };
  };

  return (
    <div className="screen result">
      <Confetti />

      <div className="result__crown">🏆</div>
      <div className="result__winner">
        {winners.map((w) => w.player.name).join(' · ')}
        <span className="result__winner-sub">
          {winners.length > 1 ? '공동 우승!' : '우승!'}
        </span>
        {current.lowWins && (
          <span className="result__why">{preset.emoji} {preset.name} — 점수가 가장 낮아서 이겼어요</span>
        )}
      </div>

      <div className="screen__scroll">
        <div className="panel">
          {rows.map((r) => (
            <div key={r.player.id} className={`rankrow${r.rank === 1 ? ' rankrow--first' : ''}`}>
              <span className="rankrow__medal">{MEDALS[r.rank - 1] ?? r.rank}</span>
              <span className="dot" style={{ background: PLAYER_COLORS[r.player.color % PLAYER_COLORS.length] }} />
              <span className="grow rankrow__name">{r.player.name}</span>
              <span className="num rankrow__score">{r.score}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="result__actions">
        <Button3D
          variant="accent"
          size="lg"
          block
          onClick={() => {
            const from = saveAnd(() => undefined);
            store.playAgain(from);
            go('#/board');
          }}
        >
          🔄 한 판 더
        </Button3D>
        <div className="row">
          <Button3D
            block
            onClick={() => {
              saveAnd(() => undefined);
              toast('기록에 저장했어요');
              go('#/');
            }}
          >
            저장하고 끝
          </Button3D>
          <Button3D variant="ghost" block onClick={() => go('#/board')}>
            계속 이어 하기
          </Button3D>
        </div>
      </div>
    </div>
  );
}
