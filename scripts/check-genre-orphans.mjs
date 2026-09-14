#!/usr/bin/env node
// 🚨 무소속 검사 — 어느 **장르 탭에도** 안 걸리는 가게를 센다.
//
// 왜 막아야 하나: 2026-07-26에 GENRE_RE 에 '칼국수'가 없어 **전국 219곳(20%)이
//   장르 탭에서 통째로 사라져 있었다.** 앱을 열어 봐도 티가 안 난다 — '테마' 탭에서는
//   보이기 때문이다. 사람 눈으로는 못 잡는 종류의 사고다.
//
// 언제 터지나: **장르 낱말을 좁힐 때.** 2026-09-14에 구이의 `족발`·`고기`·`갈비`,
//   탕의 `탕`, 족발의 `수육` 을 좁혔다. 좁히는 것은 맞지만, 좁히기만 하고
//   갈 탭을 안 만들면 그 가게들이 화면에서 사라진다.
//
// 기준선(BASELINE): 지금 남은 무소속은 **가게가 아닌 것들**이다 —
//   전통시장 · 화장품 편집숍 · 다이소 · 사찰음식 체험 같은 '테마' 항목이라
//   장르 탭에 없는 것이 맞다. 이 수를 넘으면 멈춘다.
//   ⚠️ 기준선을 올릴 때는 **왜 늘었는지 적고** 올릴 것. 그냥 올리면 검사가 죽는다.
const BASELINE = 38;

const { GENRE_RE } = await import("./lib/app-consts.mjs");
const { SEED_RESTAURANTS: list } = await import("../server/seed.js");
// 서버(server/catalog.js)와 **같은 잣대**로 잰다 — 메뉴 + 상호.
// 잣대가 둘이면 반쪽 적용이 생긴다.
const hay = (r) => (r.cuisine || "") + " " + (r.name || "");
const keys = Object.keys(GENRE_RE);
const orphans = list.filter((r) => !keys.some((k) => GENRE_RE[k].test(hay(r))));

const by = {};
for (const r of orphans) by[r.cuisine || "(빈칸)"] = (by[r.cuisine || "(빈칸)"] || 0) + 1;

console.log(`가게 ${list.length.toLocaleString()}곳 · 장르 ${keys.length}개`);
console.log(`무소속(어느 장르 탭에도 안 걸리는 곳): ${orphans.length}곳  / 기준선 ${BASELINE}곳`);
for (const [c, n] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 15)) {
  console.log(`   ${String(n).padStart(4)}곳  ${c}`);
}
if (orphans.length > BASELINE) {
  console.log(`\n❌ 무소속이 ${orphans.length - BASELINE}곳 늘었습니다.`);
  console.log("   장르 낱말을 좁혔다면, 빠진 가게가 **갈 탭이 있는지** 먼저 보세요.");
  console.log("   그대로 두면 그 가게들은 장르 탭에서 통째로 사라집니다(화면에선 티가 안 납니다).");
  process.exit(1);
}
console.log("\n✅ 무소속이 늘지 않았습니다.");
