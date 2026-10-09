#!/usr/bin/env node
// ⏱️ **천장 없는 워크플로를 막는다.**
//
// 사장님 지시 (2026-10-09): "이렇게 새는 돈이 있으면 안돼 / 다 돌려 검사하고"
//
// 왜 — 이 저장소는 **비공개**라 Actions 시간이 전부 돈이다(공개인 K-Street 는 공짜).
//   `timeout-minutes` 를 안 적으면 깃허브 기본값 **6시간**까지 돈다.
//   멈춘 작업 하나가 6시간을 채우면 **약 $3.3**이다. 그게 매일이면 한 달 $99 —
//   9월에 $185가 샌 것과 같은 꼴이다. 그때도 천장이 없어서 안 드러났다
//   (CLAUDE.md 「오래 도는 워크플로에는 timeout-minutes 를 반드시 단다」).
//
// 🚨 **고쳐 두는 것만으로는 안 막힌다.** 다음에 새 워크플로를 만드는 사람이
//    또 빠뜨린다. 그래서 감사(audit.yml)에 걸어 **푸시 때마다** 본다.
//
//   node scripts/check-workflow-timeout.mjs

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = ".github/workflows";
const 빠진것 = [];
let 본것 = 0;

for (const fn of readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f))) {
  const s = readFileSync(join(DIR, fn), "utf-8");
  // 주석 줄은 빼고 본다 — 설명에 적힌 `timeout-minutes` 글자에 속지 않으려고.
  //   (아티팩트 보관일 검사를 만들 때 주석 때문에 거짓 경보가 난 적이 있다.)
  const 글만 = s
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n");
  본것++;
  // 작업(job)마다 천장이 필요하다. `runs-on:` 수만큼 `timeout-minutes:` 가 있어야 한다.
  const jobs = (글만.match(/^\s*runs-on:/gm) ?? []).length;
  const caps = (글만.match(/^\s*timeout-minutes:/gm) ?? []).length;
  if (jobs > caps) 빠진것.push([fn, jobs, caps]);
}

console.log(`⏱️ 워크플로 ${본것}개를 봤다.`);
if (빠진것.length) {
  console.log("");
  for (const [fn, j, c] of 빠진것)
    console.log(`   ❌ ${fn} — 작업 ${j}개 중 ${c}개에만 천장이 있다`);
  console.log(
    "\n❌ 천장 없는 작업이 있다. `runs-on:` 아래에 `timeout-minutes: <분>` 을 적을 것." +
      "\n   없으면 멈춘 작업이 6시간을 채운다 — 1회 약 $3.3이고, 아무도 모른다.",
  );
  process.exit(1);
}
console.log("✅ 모든 작업에 천장이 있다.");
