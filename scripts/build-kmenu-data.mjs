#!/usr/bin/env node
// K-Menu 사전 데이터 만들기 — Kfood seed 의 cuisine 칸(64,955곳)에서 뽑는다.
//   · 값·주소는 담지 않는다. 담는 것은 '이 낱말이 무슨 음식인가'뿐이다.
//   · 재료 표시는 **이름에 그 재료가 그대로 들어 있는 것만** 붙인다(CLAUDE.md 정확도 규칙).
//     국물·반찬은 이름으로 알 수 없다 → 앱이 "가게에 물어보세요" 카드를 함께 띄운다.
import { SEED_RESTAURANTS } from '../server/seed.js';
import { romanize } from './romanize.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const MIN_COUNT = 2;   // 1곳뿐인 표기는 오타일 수 있어 뺀다
// 다만 한 곳뿐이어도 '순우리말 낱말 하나'(밀면·꿀빵·과메기…)면 넣는다.
// 뺄 것은 '촬영·화보 명소 카페'처럼 낱말이 아니라 설명인 것들이다.
const isPlainWord = (s) => /^[가-힣]{2,6}$/.test(s);

// 이름에 재료가 그대로 있는 것만. 애매한 것(백숙·설렁탕·곱창…)은 일부러 뺐다.
const HAS = [
  ['pork',    ['돼지', '삼겹', '오겹', '항정살', '갈매기살', '족발', '보쌈', '제육', '순대', '돈까스', '돈가스', '가브리살', '뒷고기', 'albo']],
  ['beef',    ['한우', '소고기', '쇠고기', '우삼겹', '육회', '차돌', '갈비살', '한우곱창']],
  ['chicken', ['닭', '치킨', '통닭', '삼계탕', '계장']],
  ['seafood', ['회', '초밥', '스시', '사시미', '해물', '해산물', '조개', '새우', '게장', '대게', '킹크랩', '오징어', '낙지', '쭈꾸미', '주꾸미', '문어', '굴', '전복', '장어', '생선', '물회', '아구', '아귀', '멍게', '광어', '우럭', '갈치', '고등어', '코다리', '명태', '동태', '참치', '연어', '홍합', '꼬막', '가리비', '멸치', '붕장어', '조기', '삼치', '문어숙회']],
  ['raw',     ['회', '초밥', '스시', '사시미', '육회', '물회']],
];
// 매운 것 — 널리 알려진 것만 손으로 골랐다
const SPICY = ['떡볶이', '짬뽕', '매운탕', '김치찌개', '부대찌개', '닭발', '불닭', '아구찜', '아귀찜', '낙지볶음', '쭈꾸미', '주꾸미', '육개장', '비빔냉면', '마라', '매운', '불막창', '불곱창', '해물찜', '동태찌개', '순두부', '오징어볶음', '제육볶음', '닭갈비', '김치'];

const rs = SEED_RESTAURANTS.filter(Boolean);
const bag = new Map();
for (const r of rs) {
  const ko = (r.cuisine || '').normalize('NFC').trim();
  if (!ko || ko.length > 14) continue;
  if (!bag.has(ko)) bag.set(ko, { n: 0, en: new Map(), ja: new Map(), zh: new Map() });
  const e = bag.get(ko);
  e.n++;
  for (const [k, v] of [['en', r.cuisineEn], ['ja', r.cuisineJa], ['zh', r.cuisineZh]]) {
    const s = (v || '').normalize('NFC').trim();
    if (s) e[k].set(s, (e[k].get(s) || 0) + 1);
  }
}
// 가장 많이 쓰인 표기를 고르고, 같으면 더 자세한(긴) 쪽을 고른다
const rank = (m, keep = () => true) =>
  [...m.entries()].filter(([s]) => keep(s)).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] || '';
const pick = (m) => rank(m);
// ⚠️ seed 의 ja·zh 칸에는 아직 번역이 안 된 **영어 그대로**가 섞여 있다.
//    그걸 그대로 쓰면 일본어를 골랐는데 영어가 나온다 — 글자로 걸러 낸다.
const KANA = /[\u3040-\u30ff]/;
const HAN = /[\u4e00-\u9fff]/;
const pickJa = (m) => rank(m, (s) => KANA.test(s)) || rank(m, (s) => HAN.test(s) && !/[A-Za-z]/.test(s));
const pickZh = (m) => rank(m, (s) => HAN.test(s) && !KANA.test(s) && !/[A-Za-z]/.test(s));

const rows = [];
for (const [ko, e] of bag) {
  if (e.n < MIN_COUNT && !isPlainWord(ko)) continue;
  const tags = [];
  for (const [tag, words] of HAS) if (words.some((w) => ko.includes(w))) tags.push(tag);
  if (SPICY.some((w) => ko.includes(w))) tags.push('spicy');
  const en = pick(e.en), ja = pickJa(e.ja), zh = pickZh(e.zh);
  rows.push({
    ko,
    ro: romanize(ko),
    en,
    ...(ja && ja !== en ? { ja } : {}),
    ...(zh && zh !== en ? { zh } : {}),
    n: e.n,
    ...(tags.length ? { t: [...new Set(tags)] } : {}),
  });
}
rows.sort((a, b) => b.n - a.n || a.ko.localeCompare(b.ko, 'ko'));

mkdirSync(new URL('../prototypes/kmenu/', import.meta.url), { recursive: true });
const out = new URL('../prototypes/kmenu/dict.json', import.meta.url);
writeFileSync(out, JSON.stringify({
  built: new Date().toISOString().slice(0, 10),
  source: 'Kfood seed cuisine labels',
  count: rows.length,
  rows,
}));
const tagged = rows.filter((r) => r.t).length;
console.log(`낱말 ${rows.length}개 (전체 ${bag.size}, ${MIN_COUNT}곳 미만 제외)`);
console.log(`재료 표시가 붙은 낱말 ${tagged}개 (${Math.round((tagged / rows.length) * 100)}%) — 나머지는 비워 둔다`);
console.log(`ja 있음 ${rows.filter((r) => r.ja).length} · zh 있음 ${rows.filter((r) => r.zh).length}`);
console.log(`파일 ${Math.round(JSON.stringify({ rows }).length / 1024)}KB → prototypes/kmenu/dict.json`);
