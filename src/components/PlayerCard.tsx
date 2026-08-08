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
  onRename: () => void;
}

/** 이름·👑·큰 점수·−/＋. 점수를 누르면 숫자판이, 이름을 누르면 이름 고치기가 열린다. */
export function PlayerCard({ player, score, isLeader, isTurn, onStep, onOpenPad, onRename }: Props) {
  const color = PLAYER_COLORS[player.color % PLAYER_COLORS.length];

  return (
    <div
      className={`pcard${isTurn ? ' pcard--turn' : ''}`}
      style={{ ['--pc' as string]: color }}
      data-player={player.name}
    >
      <div className="pcard__head">
        <span className="dot" style={{ background: color }} />
        {/* 이름을 잘못 적고 시작하는 일이 잦다. 판을 버리지 않고 여기서 고친다. */}
        <button
          type="button"
          className="pcard__name"
          onClick={onRename}
          aria-label={`${player.name} 이름 고치기`}
        >
          {player.name}
        </button>
        {isLeader && (
          <span className="pcard__crown" aria-label="1등">
            👑
          </span>
        )}
      </div>

      <button
        type="button"
        className="pcard__score num"
        /* 자릿수를 알려 줘서 긴 숫자는 CSS가 글씨를 줄인다.
           안 줄이면 99999가 카드 밖으로 삐져나간다(글자 162px, 칸 143px). */
        data-len={String(score).length}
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
