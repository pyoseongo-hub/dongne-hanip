// ⚡ IndexNow — 바뀐 주소를 **검색엔진에 즉시 알린다** (2026-09-11, 사용자 계획서 6번).
//
//   왜 하나 — 구글은 사이트맵을 자기 일정대로 읽으러 온다(지금도 하루 넘게 안 왔다).
//   IndexNow는 반대로 **우리가 밀어서** 알린다. Bing·Yandex·Seznam이 받는데,
//   **Bing은 ChatGPT 같은 AI 검색의 바탕**이라 "AI 검색 대응"이 실제로 여기다.
//   ⚠️ **구글은 IndexNow를 안 쓴다.** 구글 쪽은 사이트맵·내부 링크가 여전히 유일한 길이다.
//
//   열쇠 — public/<열쇠>.txt 파일이 그 주소에서 열려야 "이 사이트 주인이 맞다"고 인정된다.
//   ⚠️ 이 열쇠는 **비밀이 아니다**(일부러 공개한다). 남이 우리 주소를 알려 봐야 손해가 없다.
//
//   실행:  node scripts/indexnow-ping.mjs            (맛보기 — 몇 개 보낼지만 센다)
//          node scripts/indexnow-ping.mjs --apply
//          node scripts/indexnow-ping.mjs --apply --all   (전부. 평소엔 쓰지 말 것)
import { SEO_HUBS, SEO_CITIES } from "../server/seo-cities.js";
import { SEO_DISTRICTS } from "../server/seo-districts.js";
import { SEO_CUISINES } from "../server/seo-cuisines.js";

const HOST = "kfood-t493.onrender.com";
const KEY = "e018071545140cd748e7523b3e795efb";
const APPLY = process.argv.includes("--apply");
const ALL = process.argv.includes("--all");

// 평소엔 **사람이 읽는 페이지(624장)만** 보낸다. 가게 5,670장까지 매번 밀면 예의가 아니고,
// 받는 쪽도 "덤프"로 보고 무시한다. 크게 바뀐 날만 --all.
const pages = ["/", ...SEO_HUBS, ...SEO_CITIES, ...SEO_DISTRICTS, ...SEO_CUISINES]
  .map((p) => (typeof p === "string" ? p : p.path));
let list = pages;
if (ALL) {
  const { SEO_PLACES } = await import("../server/seo-places.js");
  list = [...pages, ...SEO_PLACES.map((p) => p.path)];
}
const urlList = list.map((p) => `https://${HOST}${p}`);

console.log(`⚡ IndexNow — 알릴 주소 ${urlList.length}개${ALL ? " (가게 포함)" : " (사람이 읽는 페이지만)"}`);
console.log(`   열쇠 확인 주소: https://${HOST}/${KEY}.txt`);
if (!APPLY) { console.log("   → 확인했으면 --apply 를 붙여 다시 실행하세요."); process.exit(0); }

// 한 번에 1만 개까지 받는다. 여유 있게 5천씩 끊는다.
for (let i = 0; i < urlList.length; i += 5000) {
  const chunk = urlList.slice(i, i + 5000);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: chunk }),
  });
  // 200·202 둘 다 정상이다. 202는 "받았고 나중에 확인하겠다"는 뜻.
  console.log(`   ${i + 1}~${i + chunk.length}번째 → HTTP ${res.status}${res.ok ? " ✅" : " ❌ " + (await res.text()).slice(0, 120)}`);
}
