// 화면 전환·입력 처리. 상태는 store.js, 그리기는 views.js가 맡는다.

import * as store from './store.js';
import {
  esc,
  fmtNum,
  homeView,
  historyDetailView,
  historyView,
  newGameView,
  peopleView,
  playView,
  rankListHtml,
  statsView,
} from './views.js';

const app = document.getElementById('app');
const titleEl = document.getElementById('topTitle');
const backBtn = document.getElementById('backBtn');
const themeBtn = document.getElementById('themeBtn');
const toastEl = document.getElementById('toast');

// 새 게임 화면에서만 쓰는 임시값. 시작을 누르기 전까지는 저장하지 않는다.
let draft = { gameName: '', scoring: 'high', players: ['', ''] };

/* ---------- 알림 ---------- */

let toastTimer = null;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('toast--on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('toast--on'), 1900);
}

/* ---------- 밝기 ---------- */

const lightQuery = window.matchMedia('(prefers-color-scheme: light)');

// 저장해 둔 것이 없으면 기기 설정을 따른다. 다만 CSS의 기본값은 어두운 화면이라,
// 실제로 보이는 색과 토글이 어긋나지 않게 여기서 늘 data-theme을 박아 둔다.
function shownTheme() {
  return store.getState().theme || (lightQuery.matches ? 'light' : 'dark');
}

function applyTheme() {
  const theme = shownTheme();
  document.documentElement.setAttribute('data-theme', theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#ffffff' : '#12141c');
}

themeBtn.addEventListener('click', () => {
  store.setTheme(shownTheme() === 'dark' ? 'light' : 'dark');
  applyTheme();
});

// 아직 직접 고른 적이 없다면 기기 설정이 바뀔 때 따라간다.
lightQuery.addEventListener('change', () => {
  if (!store.getState().theme) applyTheme();
});

/* ---------- 화면 전환 ---------- */

let cameFrom = null; // 바로 앞 화면. 뒤로 단추가 어디로 갈지 정할 때만 쓴다.

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function currentRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const parts = raw.split('/').filter(Boolean);
  return { name: parts[0] || 'home', param: parts[1] || null };
}

function render() {
  const state = store.getState();
  const { name, param } = currentRoute();

  let title = '보드게임 점수판';
  let back = null;
  let html = '';

  switch (name) {
    case 'new':
      title = '새 게임';
      back = '#/';
      html = newGameView(draft, state);
      break;

    case 'play': {
      if (!state.current) {
        go('#/');
        return;
      }
      title = state.current.gameName;
      back = '#/';
      html = playView(state.current);
      break;
    }

    case 'history':
      if (param) {
        const game = state.history.find((h) => h.id === param);
        title = game ? game.gameName : '기록';
        back = '#/history';
        html = historyDetailView(game);
      } else {
        title = '지난 기록';
        back = '#/';
        html = historyView(state);
      }
      break;

    case 'people':
      title = '사람 목록';
      // 새 게임을 짜다가 들어온 것이면 짜던 자리로 돌려보낸다.
      back = cameFrom === '#/new' ? '#/new' : '#/';
      html = peopleView(state, store.playerStats());
      break;

    case 'stats':
      title = '전적';
      back = '#/';
      html = statsView(store.playerStats(), state);
      break;

    default:
      html = homeView(state);
  }

  titleEl.textContent = title;
  backBtn.hidden = !back;
  backBtn.dataset.go = back || '';
  app.innerHTML = html;
  window.scrollTo(0, 0);
  refreshUndoBtn();
}

function refreshUndoBtn() {
  const btn = document.getElementById('undoBtn');
  if (btn) btn.disabled = !store.canUndo();
}

/* ---------- 점수판만 부분 갱신 ----------
   점수를 칠 때마다 화면을 다시 그리면 입력 칸에서 커서가 튄다.
   그래서 합계와 순위만 갈아 끼운다. */

function patchLiveNumbers() {
  const game = store.getState().current;
  if (!game) return;
  const sums = store.totals(game);
  for (const p of game.players) {
    const cell = app.querySelector(`[data-total-for="${p.id}"]`);
    if (cell) cell.textContent = fmtNum(sums[p.id]);
  }
  const box = document.getElementById('rankBox');
  if (box) box.innerHTML = rankListHtml(game);
  refreshUndoBtn();
}

/* ---------- 클릭 ---------- */

document.addEventListener('click', (e) => {
  const goTarget = e.target.closest('[data-go]');
  if (goTarget && goTarget.dataset.go) {
    go(goTarget.dataset.go);
    return;
  }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  handleAction(el.dataset.action, el, e);
});

function handleAction(action, el) {
  const state = store.getState();

  switch (action) {
    /* --- 새 게임 --- */
    case 'new-game': {
      if (state.current && !confirm('진행 중인 게임이 있습니다. 저장하지 않고 새로 시작할까요?')) return;
      if (state.current) store.abandonGame();
      draft = { gameName: '', scoring: 'high', players: ['', ''] };
      go('#/new');
      break;
    }

    case 'preset':
      draft.gameName = draft.gameName === el.dataset.name ? '' : el.dataset.name;
      render();
      break;

    case 'scoring':
      draft.scoring = el.dataset.value;
      render();
      break;

    case 'add-player':
      draft.players.push('');
      render();
      focusLast('[data-player-index]');
      break;

    case 'add-known': {
      const name = el.dataset.name;
      const blank = draft.players.findIndex((n) => !n.trim());
      if (blank >= 0) draft.players[blank] = name;
      else draft.players.push(name);
      render();
      break;
    }

    case 'remove-player':
      if (draft.players.length <= 2) return;
      draft.players.splice(Number(el.dataset.index), 1);
      render();
      break;

    case 'start-game': {
      const names = draft.players.map((n) => n.trim()).filter(Boolean);
      if (names.length < 2) {
        toast('플레이어를 2명 이상 적어 주세요');
        return;
      }
      if (new Set(names).size !== names.length) {
        toast('같은 이름이 두 번 있습니다');
        return;
      }
      store.startGame({
        gameName: draft.gameName,
        scoring: draft.scoring,
        playerNames: names,
      });
      go('#/play');
      break;
    }

    /* --- 점수판 --- */
    case 'add-round': {
      const round = store.addRound();
      render();
      // 새로 생긴 줄의 첫 칸에 바로 커서를 둔다.
      const first = app.querySelector(`.cell-input[data-round="${round.id}"]`);
      if (first) {
        first.focus();
        first.scrollIntoView({ block: 'center' });
      }
      break;
    }

    case 'delete-round':
      if (!confirm('이 라운드를 지울까요?')) return;
      store.deleteRound(el.dataset.id);
      render();
      break;

    case 'rename': {
      const game = state.current;
      const player = game?.players.find((p) => p.id === el.dataset.id);
      if (!player) return;
      const next = prompt('이름 바꾸기', player.name);
      if (next === null) return;
      store.renamePlayer(player.id, next);
      render();
      break;
    }

    case 'undo':
      if (!store.undo()) {
        toast('되돌릴 것이 없습니다');
        return;
      }
      render();
      toast('되돌렸습니다');
      break;

    case 'finish': {
      const game = state.current;
      if (!game) return;
      const top = store.ranking(game);
      const winners = top.filter((r) => r.rank === 1).map((r) => r.player.name);
      const msg = `${winners.join(', ')} 님이 ${fmtNum(top[0].total)}점으로 1위입니다.\n이대로 끝낼까요?`;
      if (!confirm(msg)) return;
      const record = store.finishGame();
      go(`#/history/${record.id}`);
      toast('기록에 저장했습니다');
      break;
    }

    /* --- 사람 목록 --- */
    case 'add-person': {
      const input = document.getElementById('newPersonName');
      if (!input) return;
      const result = store.addPerson(input.value);
      if (!result.ok) {
        toast(result.reason === 'duplicate' ? '이미 있는 이름입니다' : '이름을 적어 주세요');
        input.focus();
        return;
      }
      render();
      document.getElementById('newPersonName')?.focus();
      toast(`${result.person.name} 추가`);
      break;
    }

    case 'rename-person': {
      const person = state.people.find((p) => p.id === el.dataset.id);
      if (!person) return;
      const next = prompt('이름 바꾸기', person.name);
      if (next === null) return;

      // 지난 기록에 옛 이름이 남아 있으면 전적이 둘로 갈린다. 함께 고칠지 묻는다.
      const played = store.gamesWithName(person.name);
      const alsoHistory =
        played > 0 &&
        store.normalizeName(next) !== person.name &&
        confirm(`지난 기록 ${played}판에 남은 "${person.name}"도 함께 바꿀까요?\n안 바꾸면 전적이 둘로 나뉩니다.`);

      const result = store.renamePerson(person.id, next, { alsoHistory });
      if (!result.ok) {
        toast(result.reason === 'duplicate' ? '이미 있는 이름입니다' : '이름을 적어 주세요');
        return;
      }
      render();
      break;
    }

    case 'delete-person': {
      const person = state.people.find((p) => p.id === el.dataset.id);
      if (!person) return;
      if (!confirm(`${person.name} 님을 목록에서 뺄까요?\n지난 기록과 전적은 그대로 남습니다.`)) return;
      store.deletePerson(person.id);
      render();
      toast('목록에서 뺐습니다');
      break;
    }

    /* --- 기록·전적 --- */
    case 'delete-history':
      if (!confirm('이 기록을 지울까요?')) return;
      store.deleteHistoryEntry(el.dataset.id);
      go('#/history');
      toast('지웠습니다');
      break;

    case 'reset-all':
      if (!confirm('진행 중인 게임, 지난 기록, 사람 목록을 모두 지웁니다.\n되돌릴 수 없습니다. 계속할까요?'))
        return;
      store.clearEverything();
      applyTheme();
      go('#/');
      toast('모두 지웠습니다');
      break;

    default:
      break;
  }
}

function focusLast(selector, scrollIntoView = false) {
  const nodes = app.querySelectorAll(selector);
  const last = nodes[nodes.length - 1];
  if (!last) return;
  last.focus();
  if (scrollIntoView) last.scrollIntoView({ block: 'center' });
}

/* ---------- 입력 ---------- */

app.addEventListener('input', (e) => {
  const t = e.target;

  if (t.classList.contains('cell-input')) {
    // 숫자와 음수 부호만 남긴다. "-"만 친 상태는 아직 입력 중이므로 그대로 둔다.
    const cleaned = t.value.replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '');
    if (cleaned !== t.value) t.value = cleaned;
    if (cleaned === '-') return;
    store.setScore(t.dataset.round, t.dataset.player, cleaned);
    patchLiveNumbers();
    return;
  }

  if (t.dataset.playerIndex !== undefined) {
    draft.players[Number(t.dataset.playerIndex)] = t.value;
    return;
  }

  if (t.id === 'gameName') {
    draft.gameName = t.value;
  }
});

// 엔터를 치면 다음 칸으로 넘어간다 — 여러 명 점수를 연달아 넣을 때 편하다.
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;

  if (e.target.classList.contains('cell-input')) {
    e.preventDefault();
    const cells = [...app.querySelectorAll('.cell-input')];
    const next = cells[cells.indexOf(e.target) + 1];
    if (next) next.focus();
    else e.target.blur();
    return;
  }

  if (e.target.dataset.playerIndex !== undefined) {
    e.preventDefault();
    const inputs = [...app.querySelectorAll('[data-player-index]')];
    const next = inputs[inputs.indexOf(e.target) + 1];
    if (next) next.focus();
    else handleAction('add-player', e.target);
    return;
  }

  if (e.target.id === 'newPersonName') {
    e.preventDefault();
    handleAction('add-person', e.target);
  }
});

// 이름 칸(테이블 머리)은 키보드로도 눌러야 한다.
app.addEventListener('keydown', (e) => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  const el = e.target.closest('[data-action="rename"]');
  if (!el) return;
  e.preventDefault();
  handleAction('rename', el);
});

/* ---------- 시작 ---------- */

window.addEventListener('hashchange', (e) => {
  const from = new URL(e.oldURL).hash;
  cameFrom = from || '#/';
  render();
});

store.load();
applyTheme();
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* 오프라인 저장은 없어도 앱은 돈다 */
    });
  });
}

// 콘솔에서 확인할 때 쓰라고 열어 둔다.
window.__scoreboard = { store, esc };
