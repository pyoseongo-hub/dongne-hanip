// 🚪 **문지기 — 손님은 들이고, 값만 먹는 긁개는 돌려보낸다.**
//
// 사장님 결정 (2026-10-10): "둘다" — 범인을 찾는 것과 **못 하게 막는 것** 둘 다.
//
// 왜 — 10/5 저녁~10/7 낮 **40시간 동안 시간당 1GB**가 나갔다(합 약 40GB).
//   계량기를 달고 10분 재 보니 **613건 중 612건이 봇**이었고, 긁고 있는 것은
//   가게 5,670곳 × 12개 언어 = **6만 8천 쪽**짜리 언어별 페이지였다.
//   사람 방문은 10분에 1건이었다.
//
// ✋ **아무 봇이나 막지 않는다.** 이 앱은 검색에 잡히는 것이 존재 이유다
//   (docs/AI검색-최적화.md). 구글·빙·ChatGPT·Claude·Perplexity 가 막히면
//   **손님 오는 길을 우리 손으로 끊는 것**이다. 그래서 둘로 나눈다 —
//
//   ① **이름이 찍힌 장사용 수집기** → 돌려보낸다(403).
//      SEO 분석 도구들이다. 우리 쪽으로 **손님을 한 명도 안 보낸다.**
//      SemrushBot 은 실제로 첫 10분 측정에 찍혔다.
//   ② **이름을 모르는 나머지** → 막지 않고 **속도만 조인다**(429).
//      신분증(UA)을 숨기거나 꾸미는 긁개가 많아 이름으로는 못 가린다.
//      대신 **한 곳에서 1분에 너무 많이** 받아 가면 잠깐 거절한다.
//      사람은 절대 안 걸리는 속도로 잡는다.
//
// 🚫 검색 봇은 속도 조이기에서도 **뺀다.** 구글이 느려지면 색인이 늦어진다.
//    대신 계량기가 이름을 적으므로, 구글이 정말 많이 먹으면 숫자로 드러난다.

// ① 돌려보낼 수집기 — 전부 **장사용 SEO/마케팅 도구**다.
//    ⚠️ 여기에 검색·AI 검색 봇을 넣지 말 것. 넣는 순간 손님이 줄어든다.
const 차단 =
  /SemrushBot|AhrefsBot|MJ12bot|DotBot|BLEXBot|DataForSeoBot|SerpstatBot|Barkrowler|SeekportBot|ZoominfoBot|MegaIndex|LinkpadBot|sitecheckerbot|Screaming Frog|SiteAuditBot/i;

// 🔎 속도 조이기에서 빼 줄 검색·AI 검색 봇 (server/index.js 의 ROBOTS_BOTS 와 같은 줄)
const 봐줌 =
  /Googlebot|Bingbot|OAI-SearchBot|ChatGPT-User|PerplexityBot|ClaudeBot|Claude-SearchBot|Google-Extended|GPTBot|Applebot|DuckDuckBot|NaverBot|Yeti|Daum/i;

// 🩺 우리 기계가 두드리는 자리 — 여기는 무조건 통과시킨다.
//    (계량기를 우리 손으로 막아 버리면 측정이 멈춘다.)
const 무조건통과 = /^\/(_bytes|robots\.txt|sitemap[^/]*\.xml|api\/health)$/;

// 1분에 이만큼까지. 사람이 한 쪽을 열면 글+사진 해서 수십 건이다 —
// 120이면 **사람은 거의 안 걸리고** 쉬지 않고 긁는 쪽만 걸린다.
const 분당한도 = 120;
const 창 = 60_000;

export function 문지기() {
  const 셈 = new Map(); // ip → { n, 끝 }
  // 🚫 「아낀 바이트」 같은 칸은 안 둔다 — 못 재는 값을 0으로 두면
  //    뜻 있어 보이는데 아무것도 안 말하는 숫자가 된다. 막은 **횟수**만 센다.
  const 기록 = { 막음403: 0, 막음429: 0 };
  let 다음청소 = Date.now() + 창;

  const 미들웨어 = (req, res, next) => {
    const path = (req.originalUrl || req.url || "/").split("?")[0];
    if (무조건통과.test(path)) return next();
    const ua = req.headers["user-agent"] || "";

    // ① 장사용 수집기 — 짧게 돌려보낸다. 몸통을 작게 해야 돌려보내는 값도 싸다.
    if (차단.test(ua)) {
      기록.막음403 += 1;
      return res.status(403).type("text/plain").send("Not available to this crawler.\n");
    }

    if (봐줌.test(ua)) return next();

    // ② 나머지는 속도만 조인다.
    const ip = String(req.headers["x-forwarded-for"] || req.ip || "anon").split(",")[0].trim();
    const now = Date.now();
    if (now > 다음청소) {
      // 지난 창의 기록은 버린다 — 안 버리면 ip 가 쌓여 메모리를 먹는다.
      for (const [k, v] of 셈) if (v.끝 <= now) 셈.delete(k);
      다음청소 = now + 창;
    }
    const row = 셈.get(ip);
    if (!row || row.끝 <= now) {
      셈.set(ip, { n: 1, 끝: now + 창 });
      return next();
    }
    row.n += 1;
    if (row.n > 분당한도) {
      기록.막음429 += 1;
      return res
        .status(429)
        .set("Retry-After", "60")
        .type("text/plain")
        .send("Too many requests — slow down.\n");
    }
    next();
  };

  return { 미들웨어, 기록: () => ({ ...기록, 지켜보는IP: 셈.size }) };
}

export const 차단목록 = 차단.source.split("|");
