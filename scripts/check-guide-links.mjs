// 🏛️ 도착 가이드 공식 링크 생존 점검 (2026-08-03).
//   공식 링크가 바뀌면 검색으로 때우지 않고 **우리가 갱신한다**(사용자 지시).
//   이 스크립트가 링크마다 실제 응답을 확인해 죽은 것을 짚어 준다.
//   매달 GitHub Actions(check-guide-links.yml)가 돌리고, 손으로는:
//     node scripts/check-guide-links.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(__dirname, "..", "public", "app.jsx"), "utf8");

// GUIDE_OFFICIAL_LINKS 안의 url만 뽑는다 (상수 블록 범위 안에서만)
const start = src.indexOf("const GUIDE_OFFICIAL_LINKS");
const end = src.indexOf("];", start);
const block = src.slice(start, end);
const urls = [...new Set([...block.matchAll(/"(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];

if (urls.length === 0) {
  console.error("❌ GUIDE_OFFICIAL_LINKS에서 url을 하나도 못 찾았다 — 상수 이름이 바뀌었나?");
  process.exit(1);
}

let dead = 0;
for (const url of urls) {
  try {
    // HEAD를 안 받는 서버가 있어 GET으로 확인하되 본문은 버린다
    const res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "User-Agent": "Mozilla/5.0 (guide-link-check)" } });
    if (res.ok) {
      console.log(`✅ ${res.status} ${url}`);
    } else {
      console.log(`❌ ${res.status} ${url}`);
      dead++;
    }
  } catch (e) {
    console.log(`❌ ${String(e.message || e).slice(0, 60)} ${url}`);
    dead++;
  }
}
console.log(`\n${urls.length}개 중 죽은 링크 ${dead}개`);
if (dead > 0) {
  console.log("→ public/app.jsx의 GUIDE_OFFICIAL_LINKS에서 해당 링크를 새 공식 주소로 갈아 끼울 것.");
  process.exit(1);
}
