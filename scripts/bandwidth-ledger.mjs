#!/usr/bin/env node
// 📒 **대역폭 장부 — 서버 계량기(/_bytes)를 받아 달별로 쌓는다.**
//
// 사장님 지시 (2026-10-10): 대역폭이 9배 넘게 샜는데 **무엇이 먹는지 몰랐다.**
//   Render 는 주소별로 안 쪼개 준다. 그래서 서버에 계량기를 달고(server/bytes-meter.js)
//   여기서 하루 네 번 받아 적는다.
//
// 🚨 **서버가 다시 켜지면 계량기는 0부터 다시 센다.** 배포할 때마다 그렇다.
//    그래서 `시작` 시각을 같이 받아, **같으면 차이만** 더하고 **다르면 통째로** 더한다.
//    · 다시 켜진 뒤 처음 받는 값은 그 사이 양이 통째로 들어 있으므로 그대로 더한다.
//    · 다만 **다시 켜지기 직전 ~ 마지막으로 받은 때** 사이는 영영 못 센다.
//      그래서 하루 한 번이 아니라 **여섯 시간마다** 받는다(한 번에 0.3분, 한 달 $0.1).
//    ⚠️ 그러므로 이 장부의 합계는 **Render 청구보다 적게 나온다.** 우리가 보려는 것은
//       「합계」가 아니라 **「어느 길이 몇 %냐」**다 — 그 비율은 빠진 구간이 있어도 맞는다.
//
//   node scripts/bandwidth-ledger.mjs --add <받은 json 파일>
//   node scripts/bandwidth-ledger.mjs            보고만

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const LEDGER = "data/bandwidth.json";
const args = process.argv.slice(2);
const addFile = args.includes("--add") ? args[args.indexOf("--add") + 1] : null;

const 빈장부 = {
  _읽어보세요: [
    "📒 대역폭 장부. Watch bandwidth 워크플로가 여섯 시간마다 채운다 — 손으로 고치지 말 것.",
    "재는 값은 **압축된 뒤 실제로 나간 바이트**다(server/bytes-meter.js).",
    "서버가 다시 켜지는 사이는 못 세므로 **합계는 Render 청구보다 적다.**",
    "보려는 것은 합계가 아니라 **어느 길이 몇 %냐**다 — 비율은 빠진 구간이 있어도 맞는다.",
  ],
  마지막: null,
  달: {},
};

const led = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf-8")) : 빈장부;
led.달 ??= {};

const GB = 1024 ** 3;
const 무료GB = 5;        // Render Hobby 가 주는 양
const 백GB당 = 15;        // 넘은 만큼 $15 / 100GB

if (addFile) {
  const 새 = JSON.parse(readFileSync(addFile, "utf-8"));
  if (!새?.시작) {
    console.error("❌ 받은 값에 `시작` 이 없다 — 계량기 자리가 바뀐 것이다. 멈춘다.");
    process.exit(1);
  }
  const 이어짐 = led.마지막 && led.마지막.시작 === 새.시작;
  const 전 = 이어짐 ? led.마지막 : null;
  const 빼기 = (지금, 전값) => Math.max(0, 지금 - (전값 ?? 0));

  const 달 = new Date().toISOString().slice(0, 7);
  const 칸 = (led.달[달] ??= { 합계: 0, 길: {}, 사람: 0, 봇: 0, 봇이름: {}, 받은횟수: 0, 다시켜짐: 0, 문지기: {} });
  // 🐞 **문지기가 몇 건을 막았는지 아무 데도 안 적고 있었다** (2026-10-11에 잡았다).
  //    계량기(/_bytes)는 `문지기` 를 같이 내주는데 장부가 그 칸을 통째로 흘려보냈다.
  //    사장님: "돈이 필요 이상 새는 거 감시해야 하는데" — 막는 것을 달아 놓고
  //    **효과를 잴 수 없으면** 막고 있는지도 모른다. 이 저장소가 거듭 데인 자리다.
  칸.문지기 ??= {};
  칸.받은횟수 += 1;
  if (!이어짐 && led.마지막) 칸.다시켜짐 += 1;

  const 전길 = Object.fromEntries((전?.길 ?? []).map((r) => [r.길, r.bytes]));
  for (const r of 새.길) 칸.길[r.길] = (칸.길[r.길] ?? 0) + 빼기(r.bytes, 전길[r.길]);
  칸.사람 += 빼기(새.손님?.사람?.bytes ?? 0, 전?.손님?.사람?.bytes);
  칸.봇 += 빼기(새.손님?.봇?.bytes ?? 0, 전?.손님?.봇?.bytes);
  const 전봇 = Object.fromEntries((전?.봇이름 ?? []).map((b) => [b.이름, b.bytes]));
  for (const b of 새.봇이름 ?? []) 칸.봇이름[b.이름] = (칸.봇이름[b.이름] ?? 0) + 빼기(b.bytes, 전봇[b.이름]);
  const 전문 = 전?.문지기 ?? {};
  for (const [k, v] of Object.entries(새.문지기 ?? {})) {
    if (typeof v !== "number") continue;
    칸.문지기[k] = (칸.문지기[k] ?? 0) + 빼기(v, 전문[k]);
  }
  칸.합계 = Object.values(칸.길).reduce((a, v) => a + v, 0);

  led.마지막 = 새;
  // 🚨 **폴더가 없으면 못 적는다** (2026-10-10 첫 실행이 여기서 죽었다).
  //    워크플로가 sparse-checkout 으로 `/data/bandwidth.json` 만 받아 오는데,
  //    그 파일이 아직 없으니 **`data/` 폴더 자체가 안 만들어졌다.**
  //    계량기는 멀쩡히 읽혔는데 적는 데서 넘어진 것이다 — 폴더부터 만든다.
  mkdirSync(dirname(LEDGER), { recursive: true });
  writeFileSync(LEDGER, JSON.stringify(led, null, 2) + "\n");
  console.log(`📥 담았다 — ${이어짐 ? "이어서" : "서버가 다시 켜져 통째로"} (${(칸.합계 / GB).toFixed(2)} GB / ${달})`);
}

// ── 보고 ────────────────────────────────────────────────────────────────────
const 달 = new Date().toISOString().slice(0, 7);
const 칸 = led.달[달];
if (!칸) {
  console.log("아직 담은 것이 없다.");
  process.exit(0);
}
const 총 = 칸.합계 || 1;
console.log(`\n📏 ${달} — 우리가 센 것 **${(칸.합계 / GB).toFixed(2)} GB** (${칸.받은횟수}번 받음 · 서버 다시 켜짐 ${칸.다시켜짐}번)`);
console.log(`   ⚠️ 서버가 다시 켜지는 사이는 못 센다 — **합계는 Render 청구보다 적다.** 비율을 볼 것.\n`);
console.log(`   ${"길".padEnd(24)} ${"GB".padStart(7)} ${"몫".padStart(6)}`);
for (const [k, v] of Object.entries(칸.길).sort((a, b) => b[1] - a[1]).slice(0, 12))
  console.log(`   ${k.padEnd(24)} ${(v / GB).toFixed(2).padStart(7)} ${((v / 총) * 100).toFixed(0).padStart(5)}%`);

const 사람봇 = 칸.사람 + 칸.봇 || 1;
console.log(`\n   🙋 사람 ${(칸.사람 / GB).toFixed(2)} GB (${((칸.사람 / 사람봇) * 100).toFixed(0)}%)   🤖 봇 ${(칸.봇 / GB).toFixed(2)} GB (${((칸.봇 / 사람봇) * 100).toFixed(0)}%)`);
const 봇줄 = Object.entries(칸.봇이름).sort((a, b) => b[1] - a[1]).slice(0, 6);
if (봇줄.length) console.log("   🤖 " + 봇줄.map(([n, b]) => `${n} ${(b / GB).toFixed(2)}GB`).join(" · "));

// 💸 이대로 가면 이 달 대역폭 값이 얼마인가 — Render 가 재는 양이 더 크므로 **적게 잡은 값**이다.
const 달시작 = new Date(`${달}-01T00:00:00Z`).getTime();
const 달끝 = new Date(Date.UTC(+달.slice(0, 4), +달.slice(5, 7), 1)).getTime();
const 지난날 = Math.max(0.5, (Date.now() - 달시작) / 86400000);
const 착지GB = (칸.합계 / GB / 지난날) * ((달끝 - 달시작) / 86400000);
const 넘는GB = Math.max(0, 착지GB - 무료GB);
console.log(`\n   📈 이대로 가면 이 달 **약 ${착지GB.toFixed(0)} GB** → 무료 ${무료GB}GB 를 ${넘는GB.toFixed(0)}GB 넘어 **약 $${((넘는GB / 100) * 백GB당).toFixed(2)}**`);
console.log(`      (우리 계량기가 적게 세므로 실제 청구는 이보다 **크다**)`);
