// 🛟 되살리기 2단계 — 확인된 곳에 **동네 칸**을 만들어 주고 후보 파일로 옮긴다.
//
// 1단계(`recover-orphans.mjs`)가 "지금도 있나"를 네이버로 확인해 `data/orphans-found.json`을 남긴다.
// 여기서는 그 지번 주소에서 **시군구와 법정동을 뽑아**,
//   · 이미 칩이 있으면 그대로 쓰고
//   · 없으면 **그 구에 칩을 새로 만든다** (이름이 겹치면 괄호를 붙인다)
// 그리고 발굴 회차와 같은 모양의 `data/candidates-되살리기.json`을 쓴다.
// 등록은 `register-candidates.mjs --city 되살리기`가 한다 — 규칙을 한 곳에만 둔다.
//
// ⚠️ 여기서 적는 것도 **상호 · 법정동 · 업종뿐**이다. 옛 항목의 값·방송 이력은 쓰지 않는다.
//
// 실행:
//   node scripts/place-orphans.mjs           맛보기
//   node scripts/place-orphans.mjs --apply   app.jsx에 칩을 넣고 후보 파일을 쓴다
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION_TREE, VALID_REGIONS } from "./lib/app-consts.mjs";
// ⚠️ `romanize`가 아니라 `romanizeDong`이다 — 앞의 것은 "Dongchundong"을 주고,
//    이 파일이 쓰는 표기법은 "Dongchun-dong"이다(add-city-dongs.mjs와 같은 자리).
import { romanizeDong } from "./lib/romanize.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const APPLY = process.argv.includes("--apply");
const APP = path.join(ROOT, "public", "app.jsx");
const FOUND = path.join(ROOT, "data", "orphans-found.json");
const OUT = path.join(ROOT, "data", "candidates-되살리기.json");

// 도시 이름 → REGION_TREE의 열쇠
const CITYKEY = { 인천: "incheon", 부산: "busan", 광주: "gwangju",
  대전: "daejeon", 대구: "daegu", 울산: "ulsan", 의정부: "gyeonggi" };

// 🍚 프랜차이즈는 넣지 않는다. 지역검색이 아니라 옛 목록에서 온 것이라
//    `franchise` 표시가 없다 — 아는 체인은 여기에 적어 둔다.
const CHAIN = /새마을식당|한신포차|홍콩반점|본가|역전우동/;

const { found } = JSON.parse(fs.readFileSync(FOUND, "utf8"));

const rows = [], skipped = [];
for (const f of found) {
  // 🚫 음식점이 아닌 결과는 버린다 — 느슨하게 맞춘 탓에 '산성창녕집전용주차장'(주차장)이 걸렸다.
  if (!/^(음식점|한식|중식|일식|양식|카페|술집|분식)/.test(f.naverCategory)) {
    skipped.push([f.city, f.name, `업종이 음식점이 아니다 (${f.naverCategory})`]); continue;
  }
  if (CHAIN.test(f.name)) { skipped.push([f.city, f.name, "프랜차이즈"]); continue; }

  const parts = f.address.split(/\s+/);
  const gu = parts.slice(1).find((p) => /(구|군|시)$/.test(p));
  const dong = parts.find((p) => /(동|가|읍|면|리)$/.test(p) && !/(특별시|광역시)$/.test(p) && p !== gu);
  const prov = REGION_TREE.find((p) => p.key === CITYKEY[f.city]);
  const dist = prov?.districts.find((x) => x.name === gu);
  if (!dist || !dong) { skipped.push([f.city, f.name, `동네를 못 뽑았다 (${gu} / ${dong})`]); continue; }

  // 이미 그 구에 있는 칩이면 그대로. 없으면 새로 만든다.
  //   ⚠️ 이름이 **다른 도시와 겹치면** 괄호를 붙인다 — region은 전국이 한 덩어리라
  //      대구 종로2가를 그냥 넣으면 서울 종로2가 칩에 섞인다.
  let chip = dist.dongs.includes(dong) ? dong : null;
  let isNew = false;
  if (!chip) {
    chip = VALID_REGIONS.has(dong) ? `${dong}(${f.city})` : dong;
    isNew = true;
  }
  rows.push({ ...f, gu, dong, chip, isNew, prov: prov.key });
}

const newChips = rows.filter((r) => r.isNew);
console.log(`\n🛟 확인된 ${found.length}곳 중 **${rows.length}곳**을 놓을 자리를 찾았다\n`);
for (const r of rows) console.log(`   ${r.isNew ? "➕" : "  "} ${r.city.padEnd(4)} ${r.gu.padEnd(8)} ${r.chip.padEnd(12)} ${r.name}`);
console.log(`\n   새로 만들 칩 ${newChips.length}개`);
console.log(`\n   🚫 넣지 않는 ${skipped.length}곳`);
for (const [c, n, why] of skipped) console.log(`      ${c.padEnd(4)} ${n} — ${why}`);

if (!APPLY) { console.log("\n→ 확인했으면 --apply"); process.exit(0); }

// ── app.jsx에 칩 넣기 ────────────────────────────────────────────────────────
let src = fs.readFileSync(APP, "utf8");
let added = 0;
for (const r of newChips) {
  if (src.includes(`"${r.chip}"`)) continue;
  // 그 구의 dongs 배열 끝에 붙인다. `{ name: "남동구", dongs: [...] }` 꼴을 찾는다.
  const re = new RegExp(`(\\{\\s*name:\\s*"${r.gu}",[\\s\\S]{0,4000}?dongs:\\s*\\[)([\\s\\S]*?)(\\])`);
  const m = src.match(re);
  if (!m) { console.log(`   ⚠️ ${r.gu}의 dongs 배열을 못 찾았다 — ${r.chip}`); continue; }
  // 같은 이름의 구가 여러 도시에 있다(중구·남구·동구…). 우리 도시의 것만 골라야 한다.
  const idx = src.indexOf(m[0]);
  const provStart = src.indexOf(`key: "${r.prov}"`);
  const provEnd = src.indexOf('\n  {\n    key:', provStart + 1);
  if (provStart < 0 || idx < provStart || (provEnd > 0 && idx > provEnd)) {
    // 우리 도시 블록 안에서 다시 찾는다
    const block = src.slice(provStart, provEnd > 0 ? provEnd : undefined);
    const m2 = block.match(re);
    if (!m2) { console.log(`   ⚠️ ${r.prov}/${r.gu}에서 못 찾았다 — ${r.chip}`); continue; }
    src = src.slice(0, provStart) + block.replace(m2[0], `${m2[1]}${m2[2]}, "${r.chip}"${m2[3]}`)
      + (provEnd > 0 ? src.slice(provEnd) : "");
  } else {
    src = src.replace(m[0], `${m[1]}${m[2]}, "${r.chip}"${m[3]}`);
  }
  added++;
}
// 영어 이름도 함께 채운다 (동 이름을 번역기에 맡기지 않는다)
const needLabel = newChips.filter((r) => !new RegExp(`"${r.chip.replace(/[()]/g, "\\$&")}":`).test(src));
if (needLabel.length) {
  const anchor = src.indexOf('const REGION_LABELS');
  const enStart = src.indexOf("en: {", anchor);
  const insert = needLabel.map((r) =>
    `\n    "${r.chip}": "${romanizeDong(r.chip)}",`).join("");
  src = src.slice(0, enStart + "en: {".length) + insert + src.slice(enStart + "en: {".length);
}
fs.writeFileSync(APP, src);
console.log(`\n✅ 칩 ${added}개 · 영어 이름 ${needLabel.length}개를 app.jsx에 넣었습니다.`);

// ── 후보 파일 쓰기 ──────────────────────────────────────────────────────────
fs.writeFileSync(OUT, JSON.stringify({
  city: "되살리기", at: new Date().toISOString(),
  candidates: rows.map((r) => ({
    name: r.name, naverCategory: r.naverCategory,
    address: r.address, roadAddress: r.roadAddress,
    region: r.chip, regionOk: true, menus: [], link: r.link, franchise: false,
  })),
}, null, 2) + "\n");
console.log(`📄 ${path.relative(ROOT, OUT)} — ${rows.length}곳`);
console.log(`\n다음: node scripts/register-candidates.mjs --city 되살리기`);
