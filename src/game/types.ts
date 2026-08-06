export const PLAYER_COLORS = [
  '#FF4757',
  '#3E8BFF',
  '#2ED573',
  '#A55EEA',
  '#FF7F2A',
  '#17D3C4',
] as const;

export const MAX_PLAYERS = PLAYER_COLORS.length;

export interface Player {
  id: string;
  name: string;
  /** PLAYER_COLORS의 자리 번호 */
  color: number;
}

/** 점수판에서 일어난 일 하나. 점수는 이 목록을 처음부터 다시 더해서 구한다.
 *  그래야 중간의 어떤 줄을 지워도 결과가 어긋나지 않는다. */
export type Move =
  | { id: string; at: number; kind: 'add'; playerId: string; value: number }
  | { id: string; at: number; kind: 'set'; playerId: string; value: number }
  | { id: string; at: number; kind: 'turn' };

export interface Game {
  id: string;
  code: string;
  startedAt: number;
  players: Player[];
  moves: Move[];
  /** 목표 점수. null이면 끝없이 간다 */
  target: number | null;
  /** 어떤 게임인가 (presets.ts의 id). 화면에 이름을 보여 주는 데 쓴다 */
  preset: string;
  /** 낮은 점수가 이기는 게임인가.
   *  프리셋 id만 두면 나중에 프리셋을 고칠 때 지난 판의 우승자가 뒤집힌다.
   *  그래서 판마다 값을 박아 둔다. */
  lowWins: boolean;
}

export interface RankRow {
  player: Player;
  score: number;
  rank: number;
}

export interface FinishedGame {
  id: string;
  code: string;
  startedAt: number;
  endedAt: number;
  target: number | null;
  preset: string;
  lowWins: boolean;
  players: Player[];
  rounds: number;
  ranking: { playerId: string; name: string; score: number; rank: number }[];
}

export interface Friend {
  id: string;
  name: string;
}

export interface Settings {
  sound: boolean;
  vibrate: boolean;
  keepAwake: boolean;
}

export interface Persisted {
  version: number;
  current: Game | null;
  records: FinishedGame[];
  friends: Friend[];
  settings: Settings;
}
