#!/usr/bin/env node
/**
 * 간판 글씨 → 우리 DB 상호 찾기 (실현 가능성 검증)
 *
 * 왜 이 방식인가
 * --------------
 * "사진으로 지역을 찾아준다"를 만드는 길은 셋이다.
 *
 *   (A) EXIF의 GPS를 읽는다        → SNS가 EXIF를 지워서 거의 안 통한다
 *   (B) 풍경을 AI가 보고 좌표 추정   → 남의 사진에 쓰면 스토킹 도구. GeoSpy가 접은 길
 *   (C) 간판 글씨를 읽어 상호를 찾는다 ← 이 파일
 *
 * (C)가 나은 이유:
 *   · 가게가 **손님 보라고 내건 글씨**를 읽는 것뿐이다 — 사생활 문제가 구조적으로 없다.
 *   · 좌표를 추정하지 않고 우리 목록에서 고른다 — 사람 위치 조회에 못 쓴다.
 *   · **우리 사진이 없어도 된다.** (B)는 대조할 사진이 있는 22%에서만 되지만,
 *     (C)는 상호만 있으면 되므로 첫날부터 전체를 대상으로 한다.
 *   · 김치찌개 사진은 어느 집이나 똑같이 생겼다. 간판 글씨는 집마다 다르다.
 *
 * 이 스크립트가 검증하는 것: OCR이 글자를 좀 틀려도 상호를 찾아낼 수 있는가.
 * (OCR 자체는 여기서 하지 않는다 — Google Vision TEXT_DETECTION 같은 것을 붙이면 된다)
 *
 * 쓰는 법
 *   node --max-old-space-size=2048 scripts/demo-signboard-match.mjs            # 표본 시험
 *   node --max-old-space-size=2048 scripts/demo-signboard-match.mjs "간판글씨" [지역]
 */

import { SEED_RESTAURANTS } from '../server/seed.js';

/** ⚠️ NFC 정규화 먼저 — 자모 분해형(NFD)은 눈에 똑같이 보여도 다른 문자열이다 (CLAUDE.md) */
const norm = (s) => (s || '').normalize('NFC').replace(/[^가-힣a-zA-Z0-9]/g, '').toLowerCase();

const bigrams = (s) => {
  const g = new Set();
  for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2));
  return g;
};

/** 상호 뒤에 붙은 지역 괄호는 따로 뗀다 — "평양면옥 (의정부)"가 "평양면옥"보다 불리해지지 않게 */
function splitName(name) {
  const m = (name || '').match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? { base: m[1], paren: m[2] } : { base: name || '', paren: null };
}

function buildIndex(rows) {
  const index = rows.map((r) => {
    const { base, paren } = splitName(r.name);
    const n = norm(base);
    return { id: r.id, name: r.name, region: r.region, paren, n, g: bigrams(n) };
  });
  const inverted = new Map();
  index.forEach((r, i) => {
    for (const g of r.g) {
      if (!inverted.has(g)) inverted.set(g, []);
      inverted.get(g).push(i);
    }
  });
  return { index, inverted };
}

/**
 * @param regionHint 손님 사진의 EXIF GPS나 앱의 현재 위치에서 온 동네 이름.
 *                   있으면 동명이인을 가른다 — 전국에 '평양면옥'이 여럿이다.
 */
function search({ index, inverted }, ocrText, regionHint, limit = 5) {
  const q = norm(ocrText);
  const qg = bigrams(q);
  if (!qg.size) return [];

  const hits = new Map();
  for (const g of qg) for (const i of inverted.get(g) || []) hits.set(i, (hits.get(i) || 0) + 1);

  return [...hits.entries()]
    .map(([i, hit]) => {
      const r = index[i];
      const jaccard = hit / (qg.size + r.g.size - hit);
      // 지역이 맞으면 크게 올린다. 상호가 같을 때 갈라 주는 건 지역뿐이다.
      const inRegion = regionHint && ((r.region || '').includes(regionHint) || (r.paren || '').includes(regionHint));
      return { id: r.id, name: r.name, region: r.region, score: jaccard * (inRegion ? 2 : 1) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/* ────────────────────────────── 실행 ────────────────────────────── */

const t0 = Date.now();
const rows = SEED_RESTAURANTS.map((r) => ({ id: r.id, name: r.name, region: r.region }));
const idx = buildIndex(rows);
console.log(`\n  색인 ${rows.length.toLocaleString()}곳 — ${Date.now() - t0} ms, bigram 키 ${idx.inverted.size.toLocaleString()}개\n`);

const [argText, argRegion] = process.argv.slice(2);

const cases = argText
  ? [[argText, argRegion || null, '직접 입력']]
  : [
      ['소문난성수감자탕', null, '깨끗하게 읽힌 경우'],
      ['소문난 성수 감자탕 24시', null, '띄어쓰기 + 간판 잡글자'],
      ['소문난성수감사탕', null, '한 글자 오인식 (자→사)'],
      ['만선호프 010-1234-5678 생맥주', null, '전화번호·메뉴가 같이 읽힘'],
      ['툭툭누들타이', null, '외래어 상호'],
      ['평양면옥', '의정부', '동명이인 — 지역 힌트 있음'],
      ['평양면옥', null, '동명이인 — 지역 힌트 없음'],
    ];

const t1 = Date.now();
for (const [q, hint, label] of cases) {
  const found = search(idx, q, hint, 3);
  console.log(`  "${q}"${hint ? `  [지역힌트: ${hint}]` : ''}   — ${label}`);
  if (!found.length) console.log('     (못 찾음)');
  found.forEach((x, i) =>
    console.log(`     ${i + 1}. ${(x.name || '').padEnd(20)} ${(x.region || '').padEnd(12)} ${x.score.toFixed(3)}  id=${x.id}`),
  );
  console.log('');
}
console.log(`  검색 ${cases.length}건 — 건당 ${((Date.now() - t1) / cases.length).toFixed(1)} ms\n`);
