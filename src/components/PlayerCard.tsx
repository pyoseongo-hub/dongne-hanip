import { HoldButton } from './HoldButton';
import { PLAYER_COLORS } from '../game/types';
import type { Player } from '../game/types';

interface Props {
  player: Player;
  score: number;
  isLeader: boolean;
  isTurn: boolean;
  onStep: (amount: number) => void;
  onOpenPad: () => void;
}

/** 이름·👑·큰 점수·−/＋. 점수를 누르면 숫자판이 열린다. */
export function PlayerCard({ player, score, isLeader, isTurn, onStep, onOpenPad }: Props) {
  const color = PLAYER_COLORS[player.color % PLAYER_COLORS.length];

  return (
    <div
      className={`pcard${isTurn ? ' pcard--turn' : ''}`}
      style={{ ['--pc' as string]: color }}
      data-player={player.name}
    >
      <div className="pcard__head">
        <span className="dot" style={{ background: color }} />
        <span className="pcard__name">{player.name}</span>
        {isLeader && (
          <span className="pcard__crown" aria-label="1등">
            👑
          </span>
        )}
      </div>

      <button
        type="button"
        className="pcard__score num"
        onClick={onOpenPad}
        aria-label={`${player.name} 점수 ${score}점, 숫자판 열기`}
      >
        {score}
      </button>

      <div className="pcard__btns">
        <HoldButton
          step={-1}
          onStep={onStep}
          label={`${player.name} 점수 빼기`}
          className="pcard__btn pcard__btn--minus"
        >
          −
        </HoldButton>
        <HoldButton
          step={1}
          onStep={onStep}
          label={`${player.name} 점수 더하기`}
          className="pcard__btn pcard__btn--plus"
        >
          ＋
        </HoldButton>
      </div>
    </div>
  );
}
