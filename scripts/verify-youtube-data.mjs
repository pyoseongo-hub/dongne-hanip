// 🎯 이미 저장된 server/youtube-data.json을 등급 판정과 같은 잣대로 재검증한다 (2026-08-02 신설).
//
// 왜 필요한가 — 사용자가 화면 캡처로 짚은 사고:
//   refresh-youtube.mjs가 "지역 + 상호" 검색 상위 15개를 **검증 없이** 저장해 왔다.
//   유튜브 검색은 정확히 맞는 영상이 부족하면 지역이 비슷한 맛집 영상을 채워 주므로,
//   가능동 '화로구이 고기명가' 화면에 고양·양주·파주·포천 영상이 그대로 떴다.
//   등급 판정(youtubeSignal)은 titleMentions로 걸러 왔지만 **화면 목록과 카드 썸네일은
//   안 걸렀다.** 이 스크립트는 저장 파일 자체를 한 번 걸러서 그 불일치를 없앤다.
//
// 무엇을 하나:
//   · 각 항목의 videos에서 제목에 상호(+지역)가 없는 영상을 뺀다 (titleMentions — 등급과 같은 잣대)
//   · 카드 썸네일(thumbnail)·isShorts를 **검증된 영상만으로** 다시 고른다
//   · seed에서 지워진 id(고아 항목)는 지역을 모르므로 상호만으로 거른다
//   · ytVerified: true(사람이 영상을 직접 확인한 곳)는 건드리지 않는다
//
// 등급에는 영향이 없다 — youtubeSignal이 어차피 같은 필터를 다시 걸기 때문에,
// 여기서 빠지는 영상은 등급 계산에서도 원래 안 세던 영상이다.
//
// 실행:
//   node scripts/verify-youtube-data.mjs           # 맛보기 (안 고침)
//   node scripts/verify-youtube-data.mjs --apply   # 실제 반영
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { titleMentions } from "../server/grade-rules.js";
import { isBlockedThumbnail } from "../server/youtube.js";
import { localityWords } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const YT_FILE = path.join(__dirname, "..", "server", "youtube-data.json");
const APPLY = process.argv.includes("--apply");

const data = JSON.parse(fs.readFileSync(YT_FILE, "utf8"));
const byId = new Map(SEED_RESTAURANTS.filter(Boolean).map((r) => [String(r.id), r]));

let entries = 0;
let vBefore = 0;
let vAfter = 0;
let emptied = 0; // 검증 뒤 영상이 0개가 된 곳
let thumbChanged = 0;
let skippedVerified = 0;
let orphans = 0;
const emptiedList = [];

for (const [id, entry] of Object.entries(data)) {
  if (!entry || !Array.isArray(entry.videos)) continue;
  entries++;
  const seed = byId.get(String(id));
  if (!seed) orphans++;
  if (seed && seed.ytVerified) { skippedVerified++; continue; }
  const name = seed ? seed.name : entry.name;
  // 고아 항목(지금 seed에 없는 id)은 지역을 모르므로 상호만으로 거른다 — 그래도 남의 지역 영상은
  // 대부분 제목에 그 상호가 없어서 걸러진다.
  const loc = seed ? localityWords(seed.region) : null;
  const kept = entry.videos.filter((v) => titleMentions(v, name, loc));
  vBefore += entry.videos.length;
  vAfter += kept.length;
  if (kept.length === 0 && entry.videos.length > 0) {
    emptied++;
    if (emptiedList.length < 30) emptiedList.push(`${id} ${entry.name}`);
  }
  // 카드 썸네일을 검증된 영상만으로 다시 고른다 (refresh-youtube.mjs와 같은 순서:
  // 정치인·부정 내용 제외 → 가로 영상 우선 → 없으면 있는 것 → 그것도 없으면 null)
  const usable = kept.filter((v) => v.thumbnail && !isBlockedThumbnail(v));
  const card = usable.find((v) => !v.isShorts) || usable[0] || null;
  const newThumb = card ? card.thumbnail : null;
  if (newThumb !== entry.thumbnail) thumbChanged++;
  entry.videos = kept;
  entry.thumbnail = newThumb;
  entry.isShorts = card ? Boolean(card.isShorts) : false;
  entry.verifiedAt = new Date().toISOString().slice(0, 10);
}

console.log(`항목 ${entries}곳 (seed에 없는 고아 ${orphans} · ytVerified 건너뜀 ${skippedVerified})`);
console.log(`영상 ${vBefore}개 → ${vAfter}개 (${vBefore - vAfter}개 제거, ${vBefore ? Math.round(((vBefore - vAfter) / vBefore) * 100) : 0}%)`);
console.log(`검증 뒤 영상이 0개가 된 곳: ${emptied}곳`);
console.log(`카드 썸네일이 바뀐(대부분 제거된) 곳: ${thumbChanged}곳`);
if (emptiedList.length) {
  console.log(`\n0개가 된 곳 (앞 ${emptiedList.length}곳):`);
  for (const l of emptiedList) console.log(`  · ${l}`);
}

if (!APPLY) {
  console.log("\n(맛보기였습니다. 실제로 고치려면 --apply 를 붙여 다시 실행하세요.)");
  process.exit(0);
}
fs.writeFileSync(YT_FILE, JSON.stringify(data, null, 2) + "\n");
console.log(`\n✅ 저장 완료: ${YT_FILE}`);
