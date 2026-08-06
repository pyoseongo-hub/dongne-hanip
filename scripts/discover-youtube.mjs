// 🔎 유튜브로 '빠진 맛집' 자가 검수 (2026-07-25 신설).
//
// 왜 만들었나?
//   메뉴별로 동네를 채우다가 **성시경 '먹을텐데' 163만 조회의 「의정부 별미순대국」을 놓쳤다.**
//   조사 때 이름까지 찾아 놓고 "동네를 모르겠다"며 보류한 게 원인이다. 사용자가 유튜브 앱에서
//   "의정부 순대국" 한 번 쳐서 바로 찾아냈다. 즉 문제는 자료가 없어서가 아니라 **찾는 방법**이었다.
//
//   에이전트의 웹 검색은 유튜브를 못 뒤진다(다이닝코드 목록 페이지만 돌아온다).
//   그런데 이 저장소엔 유튜브 Data API가 이미 붙어 있다. 그동안은 "seed에 있는 가게"를 확인하는
//   데만 썼는데, 반대로 **"{지역} {메뉴}"로 검색해 영상 제목에서 가게 이름을 건져 오면**
//   사용자가 손으로 하던 그 검색을 그대로 자동화할 수 있다.
//
// 무엇을 하나?
//   1. "{지역} {메뉴}"로 유튜브를 검색해 상위 영상을 가져온다.
//   2. 각 영상의 채널·구독자 수·제목을 보여 준다.
//   3. **제목에 있는 가게 이름이 seed에 등록돼 있는지 대조**해서, 없는 것을 '빠진 후보'로 표시한다.
//
// 실행:
//   YOUTUBE_API_KEY=키 node scripts/discover-youtube.mjs --region 의정부 --menu 순대국,삼겹살,돼지갈비
//   (검색 1회 = 100유닛. 하루 100회 한도이므로 메뉴 3~5개씩 끊어 돌릴 것)
//
// 결과는 사람이 읽고 판단한다 — 자동으로 seed에 넣지 않는다. 상호를 잘못 건질 수 있기 때문이다.
import "dotenv/config";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchVideos, fetchSubscriberCounts, youtubeConfigured } from "../server/youtube.js";
import { THRESHOLDS, isCelebChannel, isNewsChannel, isTrustedFoodChannel } from "../server/grade-rules.js";

if (!youtubeConfigured()) {
  console.error("YOUTUBE_API_KEY가 없습니다. 예: YOUTUBE_API_KEY=키 node scripts/discover-youtube.mjs --region 의정부 --menu 순대국");
  process.exit(1);
}

const argv = process.argv.slice(2);
const argVal = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const region = argVal("--region") || "의정부";
const menus = (argVal("--menu") || "삼겹살").split(",").map((s) => s.trim()).filter(Boolean);
const perQuery = Number(argVal("--top")) || 15;

// 📺 **유튜버 채널을 통째로 훑는 모드** (2026-08-05 신설 — 사용자가 지도 앱의 유튜버 칩
//    화면을 넘겨주며 "유튜버 서치에 활용해"라고 지시).
//
//   왜 검색이 아니라 채널인가 — **비용이 100배 차이 난다.**
//     · search.list      = 호출 1회 **100유닛** (하루 100회가 끝이다)
//     · playlistItems    = 50개당 **1유닛** → 영상 1,000개짜리 채널을 통째로 받아도 **20유닛**
//   즉 "{지역} {메뉴}"로 한 번 검색할 값이면 **믿는 유튜버 채널 5개를 통째로** 훑을 수 있다.
//   (지자체 채널 수집기 fetch-muni-youtube.mjs가 쓰는 방식과 같다.)
//
//   무엇을 하나: 채널의 업로드 전체를 받아 **제목에서 상호를 뽑아 seed와 대조**한다.
//   결과는 두 갈래로 나뉜다 — ① 이미 우리에게 있는 곳(근거 확인) ② **seed에 없는 곳(빠진 후보)**.
//   ②가 이 모드의 목적이다. 자동으로 seed에 넣지 않는다 — 사람이 주소를 확인하고 넣는다.
//
//   쓰는 법: node scripts/discover-youtube.mjs --channel UCxxxx[,UCyyyy] [--max-videos 500]
const CHANNELS = (argVal("--channel") || "").split(",").map((s) => s.trim()).filter(Boolean);
const MAX_VIDEOS = Number(argVal("--max-videos")) || 1000;

// 등록된 상호를 정규화해 둔다 (띄어쓰기·지점명 무시 — grade-rules의 titleMentions와 같은 방식)
const norm = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
const known = SEED_RESTAURANTS.map((r) => ({ r, key: norm(r.name), base: norm(String(r.name).replace(/\(.*?\)/g, "").replace(/\s*\S*(본점|지점|점)$/, "")) }));

// 제목에서 '가게 이름처럼 보이는 조각'을 뽑는다. 완벽할 필요 없다 — 사람이 볼 목록이니까.
// 한글 2~12자 뒤에 가게를 뜻하는 낱말이 붙은 덩어리를 찾는다.
const SHOP_RE = /[가-힣A-Za-z0-9]{2,12}(순대국|순댓국|국밥|해장국|식당|집|갈비|삼겹살|생고기|냉면|칼국수|분식|반점|정육점|고깃집|카페|제과|베이커리)/g;

// ── 채널 모드 ────────────────────────────────────────────────────────────────
if (CHANNELS.length) {
  const KEY = (process.env.YOUTUBE_API_KEY || "").trim();
  const API = "https://www.googleapis.com/youtube/v3";
  const ytGet = async (p, params) => {
    const res = await fetch(`${API}/${p}?${new URLSearchParams({ ...params, key: KEY })}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };
  for (const channelId of CHANNELS) {
    console.log(`\n📺 채널 ${channelId}`);
    let uploads = null, title = channelId, subs = 0;
    try {
      const d = await ytGet("channels", { part: "contentDetails,snippet,statistics", id: channelId });
      const it = (d.items || [])[0];
      if (!it) { console.log("  ✗ 채널을 못 찾았다"); continue; }
      uploads = it.contentDetails?.relatedPlaylists?.uploads;
      title = it.snippet?.title || channelId;
      subs = Number(it.statistics?.subscriberCount || 0);
    } catch (e) { console.log(`  ✗ 채널 조회 실패: ${e.message}`); continue; }
    console.log(`  「${title}」 구독 ${Math.round(subs / 10000)}만`);
    // ⚠️ 채널명을 그대로 적어 둔다 — grade-rules의 CELEB/TRUSTED 목록에 넣을 때
    //    **여기 찍힌 이름**을 써야 한다. 화면 표기와 다를 수 있다("홍석천 이원일" ≠ "홍석천이원일").

    const vids = [];
    let pageToken = "";
    try {
      while (uploads && vids.length < MAX_VIDEOS) {
        const d = await ytGet("playlistItems", { part: "snippet", playlistId: uploads, maxResults: "50", ...(pageToken ? { pageToken } : {}) });
        for (const it of d.items || []) {
          const t = it.snippet?.title || "";
          if (/^(private|deleted) video$/i.test(t)) continue;
          vids.push(t);
        }
        pageToken = d.nextPageToken;
        if (!pageToken) break;
      }
    } catch (e) { console.log(`  ✗ 업로드 목록 실패: ${e.message}`); }
    console.log(`  영상 ${vids.length}편 (약 ${Math.ceil(vids.length / 50) + 1}유닛)`);

    const found = new Map(), missing = new Map();
    for (const t of vids) {
      for (const m of t.normalize("NFC").match(SHOP_RE) || []) {
        const k = norm(m);
        if (k.length < 3) continue;
        const hit = known.find((x) => x.key.includes(k) || k.includes(x.key) || (x.base.length >= 3 && k.includes(x.base)));
        if (hit) { if (!found.has(hit.r.id)) found.set(hit.r.id, { r: hit.r, title: t }); }
        else if (!missing.has(m)) missing.set(m, t);
      }
    }
    console.log(`\n  ✅ 우리에게 이미 있는 곳 ${found.size}곳:`);
    for (const { r, title: t } of [...found.values()].slice(0, 30)) console.log(`     · ${r.id} ${r.region} ${r.name} — "${t.slice(0, 45)}"`);
    console.log(`\n  🚨 seed에 없는 상호 후보 ${missing.size}건 (사람이 주소를 확인하고 넣을 것):`);
    for (const [name, t] of [...missing.entries()].slice(0, 40)) console.log(`     · ${name}  ← "${t.slice(0, 50)}"`);
    if (missing.size > 40) console.log(`     … 그리고 ${missing.size - 40}건 더`);
  }
  process.exit(0);
}

console.log(`지역: ${region} / 메뉴: ${menus.join(", ")} / 영상 ${perQuery}개씩\n`);

for (const menu of menus) {
  const q = `${region} ${menu}`;
  let yt;
  try { yt = await searchVideos(q, perQuery); }
  catch (e) { console.error(`✗ "${q}" 검색 실패: ${e.message}`); continue; }

  const items = yt.items || [];
  let subs = {};
  try { subs = await fetchSubscriberCounts(items.map((i) => i.channelId)); } catch {}

  console.log(`══ "${q}" — 전체 결과 약 ${yt.total}건, 상위 ${items.length}편 ══`);
  const missing = new Map();
  for (const it of items) {
    const sub = subs[it.channelId] || 0;
    // 사용자가 지정한 믿는 맛집 채널은 구독자 수와 무관하게 실버로 친다 (2026-07-26)
    const trusted = isTrustedFoodChannel(it.channel);
    const silver = sub >= THRESHOLDS.silverSubscribers || trusted;
    const celeb = isCelebChannel(it.channel);
    const news = isNewsChannel(it.channel);
    const tag = celeb ? "★연예인" : news ? "  (뉴스)" : trusted ? `⭐지정 ${Math.round(sub / 10000)}만` : silver ? `▶실버 ${Math.round(sub / 10000)}만` : `  ${Math.round(sub / 1000)}천`;
    console.log(`  ${tag.padEnd(12)} ${it.channel} | ${it.title.slice(0, 60)}`);

    // 제목에서 상호 후보를 뽑아 seed와 대조
    for (const m of it.title.match(SHOP_RE) || []) {
      const k = norm(m);
      if (k.length < 3) continue;
      const hit = known.some((x) => x.key.includes(k) || k.includes(x.key) || (x.base.length >= 3 && k.includes(x.base)));
      if (!hit && (silver || celeb)) {
        const cur = missing.get(m) || { count: 0, best: 0, channel: it.channel, title: it.title };
        cur.count++; if (sub > cur.best) { cur.best = sub; cur.channel = it.channel; cur.title = it.title; }
        missing.set(m, cur);
      }
    }
  }

  if (missing.size === 0) {
    console.log("  ✅ 실버·연예인 채널 영상에서 나온 상호는 모두 seed에 있다.\n");
  } else {
    console.log("\n  🚨 seed에 없는 상호 후보 (실버·연예인 채널 영상에서 뽑음):");
    for (const [name, info] of [...missing.entries()].sort((a, b) => b[1].best - a[1].best)) {
      console.log(`     · ${name}  ← ${info.channel}(${Math.round(info.best / 10000)}만) "${info.title.slice(0, 50)}"`);
    }
    console.log("     → 주소·동네를 확인해 seed에 넣을 것. 동네를 못 찾아도 버리지 말고");
    console.log("       시 대표 칩(예: \"의정부\")에 넣고 나중에 옮긴다 (HANDOFF §6-1).\n");
  }
}
