// 화면 그리기. 모두 문자열을 돌려주고, 클릭 처리는 main.js가 위임(delegation)으로 받는다.

import { COLORS, GAME_PRESETS, ranking, totals } from './store.js';

/* ---------- 도구 ---------- */

export function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}

export function fmtNum(n) {
  return new Intl.NumberFormat('ko-KR').format(n);
}

export function fmtDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (sameDay) return `오늘 ${time}`;
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${time}`;
}

function medal(rank) {
  return { 1: '🥇', 2: '🥈', 3: '🥉' }[rank] || `${rank}`;
}

function scoringLabel(scoring) {
  return scoring === 'low' ? '낮은 점수 승' : '높은 점수 승';
}

/* ---------- 홈 ---------- */

export function homeView(state) {
  const g = state.current;
  let html = '';

  if (g) {
    const top = ranking(g)[0];
    html += `
      <div class="card">
        <div class="row row--between">
          <div class="grow">
            <div class="muted">진행 중</div>
            <div style="font-size:20px;font-weight:800;margin-top:2px">${esc(g.gameName)}</div>
            <div class="muted" style="margin-top:6px">
              ${g.players.length}명 · ${g.rounds.length}라운드 · ${scoringLabel(g.scoring)}
            </div>
          </div>
          <div style="text-align:right">
            <div class="muted">1위</div>
            <div style="font-weight:800">${esc(top.player.name)}</div>
            <div style="font-size:20px;font-weight:800">${fmtNum(top.total)}</div>
          </div>
        </div>
        <button class="btn btn--primary btn--block btn--lg" data-go="#/play" style="margin-top:14px">
          이어서 점수 넣기
        </button>
      </div>
      <button class="btn btn--block" data-action="new-game">다른 게임 새로 시작</button>
    `;
  } else {
    html += `
      <div class="card" style="text-align:center">
        <div style="font-size:44px;line-height:1.2">🎲</div>
        <div style="font-size:19px;font-weight:800;margin-top:6px">점수는 여기다 적으세요</div>
        <p class="muted" style="margin:8px 0 16px">
          라운드마다 점수를 넣으면 순위와 전적이 알아서 정리됩니다.
        </p>
        <button class="btn btn--primary btn--block btn--lg" data-action="new-game">새 게임 시작</button>
      </div>
    `;
  }

  const recent = state.history.slice(0, 3);
  html += `<div class="section-title">지난 게임</div>`;
  if (recent.length === 0) {
    html += `<div class="card card--flat empty">아직 끝낸 게임이 없습니다.</div>`;
  } else {
    html += recent.map(historyRow).join('');
    if (state.history.length > 3) {
      html += `<button class="btn btn--block" data-go="#/history">기록 전체 보기 (${state.history.length}판)</button>`;
    }
  }

  html += `
    <div class="btn-row" style="margin-top:14px">
      <button class="btn btn--sm" data-go="#/stats">전적</button>
      <button class="btn btn--sm" data-go="#/history">기록</button>
      <button class="btn btn--sm" data-go="#/people">사람 목록</button>
    </div>
  `;

  return html;
}

function historyRow(game) {
  const winners = (game.ranking || []).filter((r) => r.rank === 1);
  const names = winners.map((w) => w.name).join(', ');
  return `
    <button class="list-item" data-go="#/history/${esc(game.id)}">
      <div class="grow">
        <div class="list-item__title">${esc(game.gameName)}</div>
        <div class="list-item__sub">
          ${fmtDate(game.endedAt || game.startedAt)} · ${game.players.length}명 · ${game.rounds.length}라운드
        </div>
      </div>
      <span class="badge badge--win">🥇 ${esc(names || '무승부')}</span>
    </button>
  `;
}

/* ---------- 새 게임 ---------- */

const SUGGEST_LIMIT = 12;

export function newGameView(draft, state) {
  const used = new Set(draft.players.map((n) => n.trim()).filter(Boolean));
  const pool = state.people.filter((p) => !used.has(p.name));
  const suggestions = pool.slice(0, SUGGEST_LIMIT);
  const hidden = pool.length - suggestions.length;

  return `
    <div class="card">
      <div class="field">
        <label class="field__label" for="gameName">무슨 게임인가요?</label>
        <input class="input" id="gameName" name="gameName" placeholder="게임 이름"
               value="${esc(draft.gameName)}" autocomplete="off" />
      </div>
      <div class="chips">
        ${GAME_PRESETS.map(
          (name) => `
          <button type="button" class="chip" data-action="preset" data-name="${esc(name)}"
                  aria-pressed="${draft.gameName === name}">${esc(name)}</button>`
        ).join('')}
      </div>
    </div>

    <div class="card">
      <div class="field__label">이기는 쪽</div>
      <div class="seg">
        <button type="button" class="seg__btn" data-action="scoring" data-value="high"
                aria-pressed="${draft.scoring !== 'low'}">점수가 높으면 승</button>
        <button type="button" class="seg__btn" data-action="scoring" data-value="low"
                aria-pressed="${draft.scoring === 'low'}">점수가 낮으면 승</button>
      </div>
    </div>

    <div class="card">
      <div class="field__label">누가 하나요? (2명 이상)</div>
      ${draft.players
        .map(
          (name, i) => `
        <div class="player-line">
          <span class="dot" style="background:${COLORS[i % COLORS.length]}"></span>
          <input class="input grow" data-player-index="${i}" placeholder="${i + 1}번 플레이어"
                 value="${esc(name)}" autocomplete="off" enterkeyhint="next" />
          <button type="button" class="icon-btn" data-action="remove-player" data-index="${i}"
                  aria-label="${i + 1}번 플레이어 삭제" ${draft.players.length <= 2 ? 'disabled' : ''}>✕</button>
        </div>`
        )
        .join('')}
      <button type="button" class="btn btn--block" data-action="add-player"
              ${draft.players.length >= COLORS.length ? 'disabled' : ''}>+ 플레이어 추가</button>

      <div class="row row--between" style="margin-top:18px">
        <span class="field__label" style="margin:0">저장해 둔 사람</span>
        <button type="button" class="btn btn--sm" data-go="#/people">목록 관리</button>
      </div>
      ${
        suggestions.length
          ? `<div class="chips" style="margin-top:8px">
               ${suggestions
                 .map(
                   (p) =>
                     `<button type="button" class="chip" data-action="add-known" data-name="${esc(p.name)}">+ ${esc(p.name)}</button>`
                 )
                 .join('')}
             </div>
             ${hidden > 0 ? `<p class="muted" style="margin:8px 0 0">…외 ${hidden}명은 목록 관리에서 볼 수 있습니다.</p>` : ''}`
          : `<p class="muted" style="margin:8px 0 0">
               게임을 시작하면 여기 적은 이름이 목록에 저장됩니다.
             </p>`
      }
    </div>

    <div class="dock">
      <div class="dock__inner">
        <button class="btn btn--primary btn--lg" data-action="start-game">게임 시작</button>
      </div>
    </div>
  `;
}

/* ---------- 점수판 ---------- */

export function playView(game) {
  return `
    <div class="card" id="rankBox">${rankListHtml(game)}</div>
    <div id="tableBox">${scoreTableHtml(game, { editable: true })}</div>
    <p class="muted" style="margin:10px 4px 0">
      빈 칸은 0점으로 봅니다. 라운드 번호를 누르면 그 줄을 지웁니다.
    </p>

    <div class="dock">
      <div class="dock__inner">
        <button class="btn btn--fixed" data-action="undo" id="undoBtn" aria-label="되돌리기">↩︎</button>
        <button class="btn btn--primary" data-action="add-round">+ 라운드</button>
        <button class="btn" data-action="finish">끝내기</button>
      </div>
    </div>
  `;
}

export function rankListHtml(game) {
  const rows = ranking(game);
  const leader = rows[0]?.total ?? 0;
  return rows
    .map((r) => {
      const gap = r.total - leader;
      const gapText = r.rank === 1 || gap === 0 ? '' : `${gap > 0 ? '+' : ''}${fmtNum(gap)}`;
      return `
      <div class="rank ${r.rank === 1 ? 'rank--first' : ''}">
        <span class="rank__medal">${medal(r.rank)}</span>
        <span class="dot" style="background:${r.player.color}"></span>
        <span class="rank__name">${esc(r.player.name)}</span>
        <span class="rank__delta">${gapText}</span>
        <span class="rank__total">${fmtNum(r.total)}</span>
      </div>`;
    })
    .join('');
}

export function scoreTableHtml(game, { editable }) {
  const sums = totals(game);

  const head = game.players
    .map(
      (p) => `
      <th scope="col">
        <span class="th-name">
          <span class="dot" style="background:${p.color}"></span>
          <span ${editable ? `data-action="rename" data-id="${p.id}" role="button" tabindex="0"` : ''}
                title="${editable ? '이름 바꾸기' : ''}">${esc(p.name)}</span>
        </span>
      </th>`
    )
    .join('');

  const body = game.rounds
    .map((r, i) => {
      const cells = game.players
        .map((p) => {
          const v = r.scores[p.id];
          const shown = v === null || v === undefined ? '' : v;
          return editable
            ? `<td><input class="cell-input" inputmode="numeric" enterkeyhint="next" placeholder="—" size="1"
                   data-round="${r.id}" data-player="${p.id}" value="${esc(shown)}"
                   aria-label="${esc(p.name)} ${i + 1}라운드 점수" /></td>`
            : `<td style="padding:12px 8px;font-variant-numeric:tabular-nums">${shown === '' ? '—' : fmtNum(shown)}</td>`;
        })
        .join('');
      const label = editable
        ? `<button class="round-del" data-action="delete-round" data-id="${r.id}" aria-label="${i + 1}라운드 삭제">${i + 1}R ✕</button>`
        : `${i + 1}R`;
      return `<tr><td class="col-round">${label}</td>${cells}</tr>`;
    })
    .join('');

  const foot = game.players
    .map((p) => `<td data-total-for="${p.id}">${fmtNum(sums[p.id])}</td>`)
    .join('');

  return `
    <div class="table-wrap">
      <table class="score">
        <thead><tr><th class="col-round" scope="col">R</th>${head}</tr></thead>
        <tbody>${body || `<tr><td class="col-round">—</td><td colspan="${game.players.length}" style="padding:20px;color:var(--text-dim)">라운드를 추가하세요</td></tr>`}</tbody>
        <tfoot><tr><td class="col-round">합계</td>${foot}</tr></tfoot>
      </table>
    </div>
  `;
}

/* ---------- 기록 ---------- */

export function historyView(state) {
  if (state.history.length === 0) {
    return `<div class="card card--flat empty">끝낸 게임이 아직 없습니다.<br />게임을 끝내면 여기에 쌓입니다.</div>`;
  }
  return state.history.map(historyRow).join('');
}

export function historyDetailView(game) {
  if (!game) return `<div class="card card--flat empty">없는 기록입니다.</div>`;
  return `
    <div class="card">
      <div style="font-size:20px;font-weight:800">${esc(game.gameName)}</div>
      <div class="muted" style="margin-top:4px">
        ${fmtDate(game.endedAt || game.startedAt)} · ${game.rounds.length}라운드 · ${scoringLabel(game.scoring)}
      </div>
    </div>
    <div class="card">${rankListHtml(game)}</div>
    ${scoreTableHtml(game, { editable: false })}
    <button class="btn btn--danger btn--block" style="margin-top:14px"
            data-action="delete-history" data-id="${esc(game.id)}">이 기록 삭제</button>
  `;
}

/* ---------- 사람 목록 ---------- */

export function peopleView(state, stats) {
  const byName = new Map(stats.map((s) => [s.name, s]));

  const rows = state.people
    .map((p) => {
      const s = byName.get(p.name);
      const record = s ? `${s.games}판 · ${s.wins}승` : '아직 함께한 기록 없음';
      return `
      <div class="person">
        <button class="person__name" data-action="rename-person" data-id="${esc(p.id)}"
                aria-label="${esc(p.name)} 이름 바꾸기">
          <span class="list-item__title">${esc(p.name)}</span>
          <span class="list-item__sub">${record}</span>
        </button>
        <button class="icon-btn" data-action="delete-person" data-id="${esc(p.id)}"
                aria-label="${esc(p.name)} 목록에서 빼기">✕</button>
      </div>`;
    })
    .join('');

  return `
    <div class="card">
      <label class="field__label" for="newPersonName">이름 추가</label>
      <div class="row">
        <input class="input grow" id="newPersonName" placeholder="이름"
               autocomplete="off" enterkeyhint="done" />
        <button class="btn btn--primary" data-action="add-person">추가</button>
      </div>
    </div>

    ${
      state.people.length
        ? `<div class="section-title">저장된 사람 ${state.people.length}명</div>
           <div class="card" style="padding:6px 10px">${rows}</div>
           <p class="muted" style="margin:0 4px">
             이름을 누르면 바꿀 수 있습니다. 목록에서 빼도 지난 기록과 전적은 그대로 남습니다.
           </p>`
        : `<div class="card card--flat empty">
             저장된 이름이 없습니다.<br />직접 추가하거나, 게임을 시작하면 자동으로 쌓입니다.
           </div>`
    }
  `;
}

/* ---------- 전적 ---------- */

export function statsView(stats, state) {
  if (stats.length === 0) {
    return `<div class="card card--flat empty">게임을 한 판이라도 끝내면<br />여기에 전적이 쌓입니다.</div>`;
  }

  const rows = stats
    .map(
      (s) => `
      <tr>
        <td><strong>${esc(s.name)}</strong></td>
        <td>${s.games}</td>
        <td>${s.wins}</td>
        <td>${Math.round(s.winRate * 100)}%</td>
        <td>${fmtNum(Math.round(s.avgScore))}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="card">
      <table class="stat-table">
        <thead>
          <tr><th>이름</th><th>판</th><th>승</th><th>승률</th><th>평균</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="muted" style="margin:0 4px 14px">
      끝낸 게임 ${state.history.length}판을 이름 기준으로 모았습니다.
      동점 1위는 모두 승으로 셉니다.
    </p>
    <button class="btn btn--danger btn--block" data-action="reset-all">기록·사람 목록 전부 지우기</button>
  `;
}
