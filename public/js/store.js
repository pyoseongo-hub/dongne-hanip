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
  version: 2,
  theme: null, // null이면 기기 설정을 따른다
  current: null,
  history: [],
  people: [], // 저장해 둔 사람 목록. 최근에 같이 한 사람이 위로 올라온다
});

let state = emptyState();
const undoStack = [];

/* ---------- 저장·복원 ---------- */

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      state = { ...emptyState(), ...migrate(JSON.parse(raw)) };
    }
  } catch (err) {
    // 저장된 것이 깨졌더라도 앱은 열려야 한다. 기록은 버리되 조용히 넘어가지는 않는다.
    console.error('저장된 기록을 읽지 못했습니다. 새로 시작합니다.', err);
    state = emptyState();
  }
  return state;
}

/** 옛 형식으로 저장된 기록을 지금 형식으로 올린다. 기록은 사용자 기기에만 있어서
 *  한 번 못 읽으면 그대로 사라진다 — 옛 형식을 읽는 코드는 지우지 말 것. */
function migrate(saved) {
  const out = { ...saved };

  // v1: 이름을 문자열 배열(recentPlayers)로만 들고 있었고 지울 방법이 없었다.
  if (!(out.version >= 2)) {
    out.people = (out.recentPlayers || []).map((name) => ({ id: newId('u'), name }));
    delete out.recentPlayers;
    out.version = 2;
  }

  return out;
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
  rememberPeople(players.map((p) => p.name));
  addRound(); // 빈 표만 있으면 뭘 해야 할지 모른다. 1라운드는 미리 깔아 둔다.
  save();
  return state.current;
}

/* ---------- 사람 목록 ----------
   사람 목록은 되돌리기(undo)에 넣지 않는다. 되돌리기 단추는 점수판에만 있고,
   거기서 누른 것이 다른 화면에서 고친 이름을 슬그머니 되돌리면 안 된다. */

/** 이름은 앞뒤 공백과 겹친 공백만 정리한다 — 대소문자나 띄어쓰기는 사용자 뜻대로 둔다. */
export function normalizeName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ');
}

export function findPerson(name) {
  const key = normalizeName(name);
  return state.people.find((p) => p.name === key) || null;
}

/** 게임을 시작할 때 부른다. 이미 있는 사람은 맨 위로 올리고, 없으면 새로 넣는다. */
function rememberPeople(names) {
  for (const raw of [...names].reverse()) {
    const name = normalizeName(raw);
    if (!name) continue;
    const at = state.people.findIndex((p) => p.name === name);
    if (at >= 0) state.people.unshift(state.people.splice(at, 1)[0]);
    else state.people.unshift({ id: newId('u'), name });
  }
}

export function addPerson(rawName) {
  const name = normalizeName(rawName);
  if (!name) return { ok: false, reason: 'empty' };
  if (findPerson(name)) return { ok: false, reason: 'duplicate' };
  const person = { id: newId('u'), name };
  state.people.unshift(person);
  save();
  return { ok: true, person };
}

export function renamePerson(id, rawName, { alsoHistory = false } = {}) {
  const name = normalizeName(rawName);
  const person = state.people.find((p) => p.id === id);
  if (!person) return { ok: false, reason: 'missing' };
  if (!name) return { ok: false, reason: 'empty' };
  if (name === person.name) return { ok: true, person };
  if (state.people.some((p) => p.id !== id && p.name === name))
    return { ok: false, reason: 'duplicate' };

  const before = person.name;
  person.name = name;
  if (alsoHistory) {
    for (const game of state.history) {
      for (const p of game.players) if (p.name === before) p.name = name;
      for (const r of game.ranking || []) if (r.name === before) r.name = name;
    }
  }
  save();
  return { ok: true, person };
}

export function deletePerson(id) {
  state.people = state.people.filter((p) => p.id !== id);
  save();
}

/** 이 이름으로 남아 있는 지난 게임 수. 이름을 고칠 때 기록도 함께 고칠지 묻는 데 쓴다. */
export function gamesWithName(name) {
  const key = normalizeName(name);
  return state.history.filter((g) => (g.ranking || []).some((r) => r.name === key)).length;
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
  rememberPeople([trimmed]);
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
