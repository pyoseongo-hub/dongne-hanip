import { Sheet } from './Sheet';
import { Button3D } from './Button3D';
import { ago } from '../game/engine';
import { scoreLog } from '../game/engine';
import { PLAYER_COLORS } from '../game/types';
import type { Game } from '../game/types';

interface Props {
  game: Game;
  onCancelMove: (moveId: string) => void;
  onClose: () => void;
}

/** "서연 +5점 · 방금" 처럼 한 줄씩 보여 주고, 줄마다 되돌린다. */
export function HistorySheet({ game, onCancelMove, onClose }: Props) {
  const rows = scoreLog(game);
  const now = Date.now();

  return (
    <Sheet title="점수 기록" onClose={onClose}>
      {rows.length === 0 ? (
        <p className="empty">아직 넣은 점수가 없어요.</p>
      ) : (
        <ul className="log">
          {rows.map(({ move, player }) => (
            <li key={move.id} className="log__row">
              <span className="dot" style={{ background: PLAYER_COLORS[player.color % PLAYER_COLORS.length] }} />
              <span className="grow">
                <b>{player.name}</b>{' '}
                <span className="num">
                  {move.kind === 'set' ? `${move.value}점으로` : `${move.value > 0 ? '+' : ''}${move.value}점`}
                </span>
                <span className="muted"> · {ago(move.at, now)}</span>
              </span>
              <Button3D size="sm" variant="ghost" onClick={() => onCancelMove(move.id)}>
                취소
              </Button3D>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
