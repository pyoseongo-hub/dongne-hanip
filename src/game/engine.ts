import type { FinishedGame, Game, Move, Player, RankRow } from './types';

/** 점수·라운드·차례를 move 목록에서 다시 계산한다.
 *  상태를 따로 들고 있지 않아서, 중간 줄을 지워도 늘 앞뒤가 맞는다. */
export function replay(game: Game): {
  scores: Record<string, number>;
  round: number;
  turnIndex: number;
} {
  const scores: Record<string, number> = {};
  for (const p of game.players) scores[p.id] = 0;

  let turnIndex = 0;
  let round = 1;

  for (const m of game.moves) {
    if (m.kind === 'turn') {
      turnIndex += 1;
      if (turnIndex >= game.players.length) {
        turnIndex = 0;
        round += 1;
      }
      continue;
    }
    if (!(m.playerId in scores)) continue; // 빠진 사람의 기록은 건너뛴다
    if (m.kind === 'set') scores[m.playerId] = m.value;
    else scores[m.playerId] += m.value;
  }

  return { scores, round, turnIndex };
}

/** 점수가 높은 사람이 이긴다. 동점은 등수를 나눠 갖는다(1,1,3). */
export function ranking(game: Game): RankRow[] {
  const { scores } = replay(game);
  const rows = game.players
    .map((player) => ({ player, score: scores[player.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);

  let rank = 0;
  let prev: number | null = null;
  return rows.map((row, i) => {
    if (prev === null || row.score !== prev) rank = i + 1;
    prev = row.score;
    return { ...row, rank };
  });
}

export function leaderIds(game: Game): string[] {
  const rows = ranking(game);
  const top = rows[0];
  if (!top || top.score === 0) return []; // 다 0점이면 왕관은 아무도 안 쓴다
  return rows.filter((r) => r.score === top.score).map((r) => r.player.id);
}

/** 목표 점수에 닿은 사람. 목표가 없으면 빈 배열. */
export function reachedTarget(game: Game): string[] {
  if (!game.target) return [];
  const { scores } = replay(game);
  return game.players.filter((p) => (scores[p.id] ?? 0) >= game.target!).map((p) => p.id);
}

export function currentPlayer(game: Game): Player | null {
  const { turnIndex } = replay(game);
  return game.players[turnIndex] ?? null;
}

/** 기록시트에 보여 줄 줄. 최근 것이 위로 온다. */
export function scoreLog(game: Game): { move: Extract<Move, { kind: 'add' | 'set' }>; player: Player }[] {
  const byId = new Map(game.players.map((p) => [p.id, p]));
  const out: { move: Extract<Move, { kind: 'add' | 'set' }>; player: Player }[] = [];
  for (const m of game.moves) {
    if (m.kind === 'turn') continue;
    const player = byId.get(m.playerId);
    if (player) out.push({ move: m, player });
  }
  return out.reverse();
}

export function toFinished(game: Game, endedAt: number): FinishedGame {
  const { round } = replay(game);
  return {
    id: game.id,
    code: game.code,
    startedAt: game.startedAt,
    endedAt,
    target: game.target,
    players: game.players,
    rounds: round,
    ranking: ranking(game).map((r) => ({
      playerId: r.player.id,
      name: r.player.name,
      score: r.score,
      rank: r.rank,
    })),
  };
}

/** "방금", "3분 전"처럼 읽어 준다. 아이들이 시각을 계산하지 않아도 되게. */
export function ago(at: number, now: number): string {
  const sec = Math.max(0, Math.round((now - at) / 1000));
  if (sec < 10) return '방금';
  if (sec < 60) return `${sec}초 전`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}분 전`;
  const hour = Math.round(min / 60);
  if (hour < 24) return `${hour}시간 전`;
  return `${Math.round(hour / 24)}일 전`;
}

export function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return `오늘 ${time}`;
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${time}`;
}
