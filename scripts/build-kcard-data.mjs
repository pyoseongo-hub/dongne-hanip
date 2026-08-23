#!/usr/bin/env node
// K-Card 문장 카드 데이터 만들기 — 손으로 쓴 원본에 로마자 발음을 붙인다.
import { readFileSync, writeFileSync } from 'node:fs';
import { romanize } from './romanize.mjs';

const src = JSON.parse(readFileSync(new URL('../prototypes/kcard/phrases.src.json', import.meta.url), 'utf8'));
const cats = new Set(src.cats.map((c) => c.k));
const bad = src.rows.filter((r) => !cats.has(r.c) || !r.ko || !r.en || !r.ja || !r.zh);
if (bad.length) { console.error('빠진 칸이 있는 문장:', bad); process.exit(1); }

const rows = src.rows.map((r) => ({ ...r, ro: romanize(r.ko) }));
writeFileSync(new URL('../prototypes/kcard/phrases.json', import.meta.url),
  JSON.stringify({ built: new Date().toISOString().slice(0, 10), cats: src.cats, rows }));
console.log(`분류 ${src.cats.length} · 문장 ${rows.length}개 → prototypes/kcard/phrases.json`);
for (const r of rows.slice(0, 4)) console.log('  ', r.ko, '→', r.ro);
