#!/usr/bin/env node
// 🧾 **감사가 짚은 것을 한 줄짜리 자료로 남긴다.**
//
// 왜 — 감사는 푸시마다 돌지만 그 결과는 **로그에만** 남는다. 로그는 아무도 안 본다.
//    「오늘 전달사항」(docs/오늘-전달사항.md)이 그걸 읽어 사람에게 보여 주려면
//    **파일로 남아 있어야** 한다.
//
// 🪶 여기서 **다시 재지 않는다.** 감사가 방금 찍은 글(audit.txt)을 읽어 숫자만 옮긴다 —
//    19만 곳을 또 훑으면 비싸다(그 검사가 한때 71분이었다).
//
//   node scripts/build-audit-summary.mjs audit.txt

import { readFileSync, writeFileSync } from "node:fs";

const 길 = process.argv[2] ?? "audit.txt";
let 글 = "";
try { 글 = readFileSync(길, "utf8"); } catch {
  console.error(`❌ ${길} 을 못 읽었다 — 감사가 먼저 돌아야 한다`);
  process.exit(1);
}

// 감사가 찍는 꼴: `⚠️ [W2] 레드·골드인데 근거가 … — 93건`  ·  `❌ [B9] … — 2건`
const 짚은것 = [];
// 🚨 **이모지를 글자 묶음([…])에 넣으면 안 된다.** `⚠️` 는 한 글자가 아니라
//    「⚠ + 보이지 않는 꾸밈글자(U+FE0F)」 두 개다. 묶음에 넣으면 그 둘이 따로 풀려
//    **한 건도 안 걸린다** — 2026-10-12 에 그래서 「0가지」가 나왔다.
//    그래서 갈래(|)로 적고 꾸밈글자는 따로 받아 준다. 가름줄도 꼴이 여럿이라 넓게 받는다.
for (const m of 글.matchAll(/^(❌|⚠)\uFE0F?\s*\[([A-Z]\d+)\]\s*(.+?)\s*[—–-]\s*([\d,]+)\s*건/gm)) {
  짚은것.push({
    탈: m[1] === "❌" ? "❌" : "⚠️", 표: m[2],
    무엇: m[3].trim(),
    건수: Number(m[4].replace(/,/g, "")),
  });
}
// ❌(막는 것)를 먼저, 그다음 건수가 적은 것부터 — **적은 쪽이 오늘 끝낼 수 있는 것**이다.
짚은것.sort((a, b) => (a.탈 === b.탈 ? a.건수 - b.건수 : a.탈 === "❌" ? -1 : 1));

const 나올곳 = "docs/감사-요약.json";
writeFileSync(나올곳, JSON.stringify({
  _읽어보세요: [
    "🧾 감사가 마지막으로 짚은 것. 기계가 적는다 — 손으로 고치지 말 것.",
    "푸시마다 도는 감사(audit 워크플로)가 자기 로그를 읽어 숫자만 옮긴다.",
    "읽는 곳: docs/오늘-전달사항.md (scripts/build-todo-board.mjs).",
  ],
  잰날: new Date().toISOString().slice(0, 10),
  짚은것,
}, null, 2) + "\n", "utf8");
console.log(`✅ ${나올곳} — ${짚은것.length}가지`);
for (const x of 짚은것.slice(0, 5)) console.log(`   ${x.탈} ${x.표} ${x.건수}건 — ${x.무엇.slice(0, 40)}`);
