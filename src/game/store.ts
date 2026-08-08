// 상태는 여기 한 곳에서만 바뀐다. 화면은 읽기만 한다.
// 저장은 localStorage — 서버도 계정도 없다(1차는 한 폰 모드).

import { toFinished } from './engine';
import { DEFAULT_PRESET, findPreset } from './presets';
import type { Friend, Game, Move, Persisted, Player, Settings } from './types';
import { MAX_PLAYERS } from './types';

const KEY = 'gachi.v1';
const VERSION = 2;
const MAX_RECORDS = 60;

const emptyState = (): Persisted => ({
  version: VERSION,
  current: null,
  records: [],
  friends: [],
  settings: { sound: true, vibrate: true, keepAwake: true },
});

let state: Persisted = emptyState();
const listeners = new Set<() => void>();

/* ---------- 저장·복원 ---------- */

function migrate(saved: Partial<Persisted>): Partial<Persisted> {
  // 저장 형식을 바꿀 때 옛 형식을 읽는 가지를 여기에 더한다.
  // 기록이 사용자 기기에만 있어서, 한 번 못 읽으면 그대로 사라진다.
  let out = saved;

  // v1 → v2 : 게임 종류(preset)와 승패 방향(lowWins)이 생겼다.
  // 옛 판은 전부 '자유'에 높은 점수 승이었다. 그대로 채워 넣으면 등수가 그대로 남는다.
  if ((out.version ?? 1) < 2) {
    out = {
      ...out,
      version: 2,
      current: out.current
        ? { ...out.current, preset: out.current.preset ?? 'free', lowWins: out.current.lowWins ?? false }
        : out.current,
      records: (out.records ?? []).map((r) => ({
        ...r,
        preset: r.preset ?? 'free',
        lowWins: r.lowWins ?? false,
      })),
    };
  }

  return out;
}

export function load(): void {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Persisted>;
      const before = saved.version ?? 1;
      const parsed = migrate(saved);
      state = {
        ...emptyState(),
        ...parsed,
        settings: { ...emptyState().settings, ...(parsed.settings ?? {}) },
      };
      // 옛 형식을 읽었으면 **곧바로** 새 형식으로 다시 써 둔다.
      // 안 그러면 판을 한 번도 안 하고 앱을 끄면 옛 형식 그대로 남고,
      // 나중에 옮기는 코드를 지우는 날 그 기록이 통째로 사라진다.
      if (before < VERSION) save();
    }
  } catch (err) {
    console.error('저장된 기록을 읽지 못했습니다. 새로 시작합니다.', err);
    state = emptyState();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.error('저장하지 못했습니다.', err);
  }
}

function commit(next: Persisted) {
  state = next;
  save();
  for (const fn of listeners) fn();
}

/* ---------- 화면이 붙는 자리 ---------- */

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getSnapshot(): Persisted {
  return state;
}

/* ---------- 작은 도구 ---------- */

let seq = 0;
function newId(prefix: string): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36)}`;
}

/** 방 코드 4자리. 1차는 한 폰 모드라 서로 겹칠 일이 없다 — 방을 알아보는 이름표에 가깝다. */
export function makeRoomCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/* ---------- 방 ---------- */

export function createRoom(
  names: string[],
  target: number | null,
  code?: string,
  presetId: string = DEFAULT_PRESET.id
): Game {
  const players: Player[] = names
    .map(normalizeName)
    .filter(Boolean)
    .slice(0, MAX_PLAYERS)
    .map((name, i) => ({ id: newId('p'), name, color: i }));

  const preset = findPreset(presetId);
  const game: Game = {
    id: newId('g'),
    code: code ?? makeRoomCode(),
    startedAt: Date.now(),
    players,
    moves: [],
    target,
    preset: preset.id,
    lowWins: preset.lowWins,
  };

  commit({ ...state, current: game, friends: mergeFriends(state.friends, players.map((p) => p.name)) });
  return game;
}

export function discardGame(): void {
  commit({ ...state, current: null });
}

function withGame(fn: (game: Game) => Game): void {
  if (!state.current) return;
  commit({ ...state, current: fn(state.current) });
}

function pushMove(game: Game, move: Move): Game {
  return { ...game, moves: [...game.moves, move] };
}

/* ---------- 점수 ---------- */

export function addScore(playerId: string, value: number): void {
  if (!Number.isFinite(value) || value === 0) return;
  withGame((g) => pushMove(g, { id: newId('m'), at: Date.now(), kind: 'add', playerId, value }));
}

export function setScore(playerId: string, value: number): void {
  if (!Number.isFinite(value)) return;
  withGame((g) => pushMove(g, { id: newId('m'), at: Date.now(), kind: 'set', playerId, value }));
}

export function nextTurn(): void {
  withGame((g) => pushMove(g, { id: newId('m'), at: Date.now(), kind: 'turn' }));
}

/** 마지막 변경 하나를 무른다. */
export function undo(): Move | null {
  const g = state.current;
  if (!g || g.moves.length === 0) return null;
  const last = g.moves[g.moves.length - 1];
  commit({ ...state, current: { ...g, moves: g.moves.slice(0, -1) } });
  return last;
}

/** 기록시트에서 고른 줄 하나만 무른다. 나머지 점수는 다시 계산되므로 어긋나지 않는다. */
export function cancelMove(moveId: string): void {
  withGame((g) => ({ ...g, moves: g.moves.filter((m) => m.id !== moveId) }));
}

export function renamePlayer(playerId: string, rawName: string): void {
  const name = normalizeName(rawName);
  if (!name) return;
  withGame((g) => ({
    ...g,
    players: g.players.map((p) => (p.id === playerId ? { ...p, name } : p)),
  }));
  commit({ ...state, friends: mergeFriends(state.friends, [name]) });
}

/* ---------- 끝내기 ---------- */

export function finishGame(): void {
  const g = state.current;
  if (!g) return;
  const record = toFinished(g, Date.now());
  commit({
    ...state,
    current: null,
    records: [record, ...state.records].slice(0, MAX_RECORDS),
  });
}

/** 같은 사람·같은 목표로 한 판 더. 점수만 0부터 다시 시작한다. */
export function playAgain(from: {
  players: Player[];
  target: number | null;
  preset?: string;
  lowWins?: boolean;
}): Game {
  const game: Game = {
    id: newId('g'),
    code: makeRoomCode(),
    startedAt: Date.now(),
    players: from.players.map((p, i) => ({ ...p, id: newId('p'), color: i })),
    moves: [],
    target: from.target,
    preset: from.preset ?? DEFAULT_PRESET.id,
    lowWins: from.lowWins ?? false,
  };
  commit({ ...state, current: game });
  return game;
}

/* ---------- 자주 하는 친구 ---------- */

function mergeFriends(friends: Friend[], names: string[]): Friend[] {
  let out = friends;
  for (const raw of [...names].reverse()) {
    const name = normalizeName(raw);
    if (!name) continue;
    out = [{ id: newId('f'), name }, ...out.filter((f) => f.name !== name)];
  }
  return out.slice(0, 24);
}

export function addFriend(rawName: string): { ok: boolean; reason?: 'empty' | 'duplicate' } {
  const name = normalizeName(rawName);
  if (!name) return { ok: false, reason: 'empty' };
  if (state.friends.some((f) => f.name === name)) return { ok: false, reason: 'duplicate' };
  commit({ ...state, friends: [{ id: newId('f'), name }, ...state.friends] });
  return { ok: true };
}

export function removeFriend(id: string): void {
  commit({ ...state, friends: state.friends.filter((f) => f.id !== id) });
}

/* ---------- 기록·설정 ---------- */

export function clearRecords(): void {
  commit({ ...state, records: [] });
}

export function updateSettings(patch: Partial<Settings>): void {
  commit({ ...state, settings: { ...state.settings, ...patch } });
}

/** 사람별 누적 승수. 이름 기준으로 모은다.
 *  best가 null이면 최고점을 셀 판이 아직 없다는 뜻이다(화면에는 —로 나온다). */
export function winCounts(): { name: string; games: number; wins: number; best: number | null }[] {
  const map = new Map<string, { name: string; games: number; wins: number; best: number | null }>();
  for (const rec of state.records) {
    for (const row of rec.ranking) {
      const key = row.name;
      const s = map.get(key) ?? { name: key, games: 0, wins: 0, best: null };
      s.games += 1;
      if (row.rank === 1) s.wins += 1;
      // 최고점은 '높은 점수가 이기는' 판만 센다.
      // 젝스님트 같은 벌점 게임의 점수를 섞으면 최고 기록이 뒤집힌다.
      // 그런 판만 한 사람은 0점이 아니라 —로 둔다. 0점은 거짓말이다.
      if (!rec.lowWins) s.best = s.best === null ? row.score : Math.max(s.best, row.score);
      map.set(key, s);
    }
  }
  return [...map.values()].sort((a, b) => b.wins - a.wins || b.games - a.games);
}
