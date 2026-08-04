// 점수판의 모든 상태는 여기 한 곳에 있고, 바뀔 때마다 localStorage에 그대로 저장된다.
// 서버로 보내지 않는다 — 기기를 바꾸면 기록도 따라가지 않는다는 뜻이다.

const KEY = 'bgs.v1';
const MAX_UNDO = 30;

export const COLORS = [
  '#6c8cff',
  '#ff8a5c',
  '#4ecb8d',
  '#ffcb45',
  '#c78bff',
  '#4fc9e8',
  '#ff6b9d',
  '#9db14b',
  '#ff6b6b',
  '#54d6c2',
  '#b0873d',
  '#8f9bb3',
];

export const GAME_PRESETS = [
  '부루마불',
  '루미큐브',
  '할리갈리',
  '스플렌더',
  '카탄',
  '우노',
  '윷놀이',
  '젠가',
  '다빈치코드',
  '티켓 투 라이드',
];

/** @typedef {{id:string, name:string, color:string}} Player */
/** @typedef {{id:string, scores:Record<string, number|null>}} Round */

const emptyState = () => ({
  version: 1,
  theme: null, // null이면 기기 설정을 따른다
  current: null,
  history: [],
  recentPlayers: [], // 다음 게임에서 이름을 다시 치지 않게 해 주는 목록
});

let state = emptyState();
const undoStack = [];

/* ---------- 저장·복원 ---------- */

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...emptyState(), ...parsed };
    }
  } catch (err) {
    // 저장된 것이 깨졌더라도 앱은 열려야 한다. 기록은 버리되 조용히 넘어가지는 않는다.
    console.error('저장된 기록을 읽지 못했습니다. 새로 시작합니다.', err);
    state = emptyState();
  }
  return state;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.error('저장하지 못했습니다.', err);
  }
}

export function getState() {
  return state;
}

/* ---------- 되돌리기 ---------- */

function snapshot() {
  undoStack.push(JSON.stringify({ current: state.current, history: state.history }));
  if (undoStack.length > MAX_UNDO) undoStack.shift();
}

export function canUndo() {
  return undoStack.length > 0;
}

export function undo() {
  const prev = undoStack.pop();
  if (!prev) return false;
  const parsed = JSON.parse(prev);
  state.current = parsed.current;
  state.history = parsed.history;
  save();
  return true;
}

export function clearUndo() {
  undoStack.length = 0;
}

/* ---------- 작은 도구들 ---------- */

let idSeq = 0;
function newId(prefix) {
  idSeq += 1;
  return `${prefix}_${Date.now().toString(36)}${idSeq.toString(36)}`;
}

export function setTheme(theme) {
  state.theme = theme;
  save();
}

/* ---------- 게임 진행 ---------- */

export function startGame({ gameName, scoring, playerNames }) {
  const players = playerNames.map((name, i) => ({
    id: newId('p'),
    name: name.trim() || `${i + 1}번`,
    color: COLORS[i % COLORS.length],
  }));

  clearUndo();
  state.current = {
    id: newId('g'),
    gameName: gameName.trim() || '보드게임',
    scoring: scoring === 'low' ? 'low' : 'high',
    startedAt: Date.now(),
    players,
    rounds: [],
  };
  rememberPlayers(players.map((p) => p.name));
  addRound(); // 빈 표만 있으면 뭘 해야 할지 모른다. 1라운드는 미리 깔아 둔다.
  save();
  return state.current;
}

function rememberPlayers(names) {
  const merged = [...names, ...state.recentPlayers];
  const seen = new Set();
  state.recentPlayers = merged
    .map((n) => n.trim())
    .filter((n) => {
      if (!n || seen.has(n)) return false;
      seen.add(n);
      return true;
    })
    .slice(0, 16);
}

export function addRound() {
  const g = state.current;
  if (!g) return null;
  snapshot();
  const scores = {};
  for (const p of g.players) scores[p.id] = null;
  const round = { id: newId('r'), scores };
  g.rounds.push(round);
  save();
  return round;
}

export function setScore(roundId, playerId, value) {
  const g = state.current;
  if (!g) return;
  const round = g.rounds.find((r) => r.id === roundId);
  if (!round) return;
  const next = value === '' || value === null ? null : Number(value);
  if (next !== null && !Number.isFinite(next)) return;
  if (round.scores[playerId] === next) return;
  snapshot();
  round.scores[playerId] = next;
  save();
}

export function deleteRound(roundId) {
  const g = state.current;
  if (!g) return;
  snapshot();
  g.rounds = g.rounds.filter((r) => r.id !== roundId);
  save();
}

export function renamePlayer(playerId, name) {
  const g = state.current;
  if (!g) return;
  const p = g.players.find((x) => x.id === playerId);
  const trimmed = name.trim();
  if (!p || !trimmed || p.name === trimmed) return;
  snapshot();
  p.name = trimmed;
  rememberPlayers([trimmed]);
  save();
}

export function abandonGame() {
  snapshot();
  state.current = null;
  save();
}

export function finishGame() {
  const g = state.current;
  if (!g) return null;
  snapshot();
  const record = {
    ...structuredClone(g),
    endedAt: Date.now(),
    ranking: ranking(g).map(({ player, total, rank }) => ({
      playerId: player.id,
      name: player.name,
      total,
      rank,
    })),
  };
  state.history.unshift(record);
  state.current = null;
  save();
  return record;
}

export function deleteHistoryEntry(id) {
  snapshot();
  state.history = state.history.filter((h) => h.id !== id);
  save();
}

export function clearEverything() {
  state = emptyState();
  clearUndo();
  save();
}

/* ---------- 계산 ---------- */

/** 라운드 점수를 사람별로 합친다. 빈 칸은 0으로 본다. */
export function totals(game) {
  const out = {};
  for (const p of game.players) out[p.id] = 0;
  for (const r of game.rounds) {
    for (const p of game.players) {
      const v = r.scores[p.id];
      if (typeof v === 'number' && Number.isFinite(v)) out[p.id] += v;
    }
  }
  return out;
}

/** 동점은 같은 등수를 나눠 갖는다(1,1,3). */
export function ranking(game) {
  const sums = totals(game);
  const rows = game.players.map((player) => ({ player, total: sums[player.id] }));
  const dir = game.scoring === 'low' ? 1 : -1;
  rows.sort((a, b) => (a.total - b.total) * dir);

  let rank = 0;
  let prevTotal = null;
  return rows.map((row, i) => {
    if (prevTotal === null || row.total !== prevTotal) rank = i + 1;
    prevTotal = row.total;
    return { ...row, rank };
  });
}

/** 지난 게임들을 이름 기준으로 합쳐 전적을 만든다. */
export function playerStats() {
  const byName = new Map();

  for (const game of state.history) {
    const finishedRounds = game.rounds.length;
    for (const entry of game.ranking || []) {
      const key = entry.name.trim();
      if (!key) continue;
      const s = byName.get(key) || {
        name: key,
        games: 0,
        wins: 0,
        scoreSum: 0,
        rounds: 0,
        bestTotal: null,
        lastPlayed: 0,
      };
      s.games += 1;
      if (entry.rank === 1) s.wins += 1;
      s.scoreSum += entry.total;
      s.rounds += finishedRounds;
      const better =
        s.bestTotal === null ||
        (game.scoring === 'low' ? entry.total < s.bestTotal : entry.total > s.bestTotal);
      if (better) s.bestTotal = entry.total;
      s.lastPlayed = Math.max(s.lastPlayed, game.endedAt || game.startedAt || 0);
      byName.set(key, s);
    }
  }

  return [...byName.values()]
    .map((s) => ({
      ...s,
      winRate: s.games ? s.wins / s.games : 0,
      avgScore: s.games ? s.scoreSum / s.games : 0,
    }))
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || b.games - a.games);
}
