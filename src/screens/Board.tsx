import { useEffect, useRef, useState } from 'react';
import { Button3D } from '../components/Button3D';
import { PlayerCard } from '../components/PlayerCard';
import { NumberPad } from '../components/NumberPad';
import { findPreset } from '../game/presets';
import type { PadMode } from '../components/NumberPad';
import { HistorySheet } from '../components/HistorySheet';
import { RenameSheet } from '../components/RenameSheet';
import { Dice } from '../components/Dice';
import { Timer } from '../components/Timer';
import { toast } from '../app/toast';
import { feedback } from '../app/feedback';
import { useWakeLock } from '../app/useWakeLock';
import * as store from '../game/store';
import { useStore } from '../game/useStore';
import { leaderIds, reachedTarget, replay } from '../game/engine';

interface Props {
  go: (route: string) => void;
}

/** 점수판 — 이 앱의 본체. */
export function Board({ go }: Props) {
  const { current, settings } = useStore();
  const [padFor, setPadFor] = useState<string | null>(null);
  const [renameFor, setRenameFor] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const seenWinners = useRef<number | null>(null);

  useWakeLock(settings.keepAwake);

  const reached = current ? reachedTarget(current) : [];

  // 목표 점수에 새로 닿은 사람이 생기면 결과 화면을 연다.
  // 화면에 들어온 순간의 인원을 기준으로 삼아서, 결과에서 돌아왔을 때 다시 튕기지 않는다.
  useEffect(() => {
    if (seenWinners.current === null) {
      seenWinners.current = reached.length;
      return;
    }
    if (reached.length > seenWinners.current) {
      seenWinners.current = reached.length;
      go('#/result');
    } else {
      seenWinners.current = reached.length;
    }
  }, [reached.length, go]);

  if (!current) {
    return (
      <div className="screen">
        <p className="empty">진행 중인 판이 없어요.</p>
        <Button3D variant="accent" block onClick={() => go('#/')}>
          홈으로
        </Button3D>
      </div>
    );
  }

  const { scores, round, turnIndex } = replay(current);
  const leaders = leaderIds(current);
  const turnPlayer = current.players[turnIndex];
  const padPlayer = current.players.find((p) => p.id === padFor) ?? null;
  const renamePlayer = current.players.find((p) => p.id === renameFor) ?? null;

  const step = (playerId: string, amount: number) => {
    store.addScore(playerId, amount);
    feedback(amount > 0 ? 'plus' : 'minus');
  };

  const applyPad = (mode: PadMode, value: number) => {
    if (!padPlayer) return;
    if (mode === 'set') store.setScore(padPlayer.id, value);
    else store.addScore(padPlayer.id, mode === 'sub' ? -value : value);
    feedback(mode === 'sub' ? 'minus' : 'plus');
  };

  const onUndo = () => {
    const move = store.undo();
    if (!move) {
      toast('되돌릴 것이 없어요');
      return;
    }
    feedback('minus', 20);
    toast(move.kind === 'turn' ? '차례를 되돌렸어요' : '마지막 점수를 되돌렸어요');
  };

  return (
    <div className="screen board">
      <div className="board__top">
        <span className="roomcode roomcode--sm">{current.code}</span>
        <span className="board__round num">{round}R</span>
        <span className="grow" />
        <Button3D size="sm" onClick={onUndo} aria-label="되돌리기">
          ↩
        </Button3D>
        <Button3D size="sm" onClick={() => setLogOpen(true)} aria-label="점수 기록">
          📜
        </Button3D>
        <Button3D size="sm" variant="ghost" onClick={() => go('#/result')} aria-label="끝내기">
          🏁
        </Button3D>
      </div>

      <div className="turnbar">
        <span className="turnbar__label">차례</span>
        <span className="turnbar__name">{turnPlayer ? turnPlayer.name : '—'}</span>
        <Button3D
          variant="accent"
          onClick={() => {
            store.nextTurn();
            feedback('turn', [10, 30, 10]);
          }}
        >
          다음 ▶
        </Button3D>
      </div>

      {current.target && (
        <div className="board__target muted">
          목표 <b className="num">{current.target}점</b>
        </div>
      )}

      <div className="screen__scroll">
        <div className="cards">
          {current.players.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              score={scores[p.id] ?? 0}
              isLeader={leaders.includes(p.id)}
              isTurn={p.id === turnPlayer?.id}
              onStep={(amount) => step(p.id, amount)}
              onOpenPad={() => {
                feedback('tap', 6);
                setPadFor(p.id);
              }}
              onRename={() => {
                feedback('tap', 6);
                setRenameFor(p.id);
              }}
            />
          ))}
        </div>
      </div>

      <div className="board__tools">
        <Dice />
        <Timer />
      </div>

      {padPlayer && (
        <NumberPad
          playerName={padPlayer.name}
          currentScore={scores[padPlayer.id] ?? 0}
          quick={findPreset(current.preset).quick}
          onClose={() => setPadFor(null)}
          onApply={applyPad}
        />
      )}

      {renamePlayer && (
        <RenameSheet
          name={renamePlayer.name}
          onClose={() => setRenameFor(null)}
          onSave={(name) => {
            store.renamePlayer(renamePlayer.id, name);
            toast('이름을 바꿨어요');
          }}
        />
      )}

      {logOpen && (
        <HistorySheet
          game={current}
          onClose={() => setLogOpen(false)}
          onCancelMove={(id) => {
            store.cancelMove(id);
            feedback('minus', 18);
            toast('그 줄을 되돌렸어요');
          }}
        />
      )}
    </div>
  );
}
