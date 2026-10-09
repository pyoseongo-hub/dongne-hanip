// 📏 **어디로 얼마나 나갔나 — 길(path)별 계량기.**
//
// 사장님 지시 (2026-10-10): 대역폭이 새는데 **무엇이 먹는지 모른다.**
//   Render 무료 대역폭은 5GB인데 10월 9일 만에 44.9GB를 썼다(9배, 이미 $6).
//   그런데 Render 는 **주소별로 안 쪼개 준다.** 우리가 직접 세지 않으면 영영 짐작이다.
//   사진(681MB)·app.js(839KB)·목록(gzip 1.13MB) 중 무엇인지 2~3일이면 드러난다.
//
// 🚨 **압축된 뒤의 크기를 세야 한다.** `content-length` 나 보낼 내용의 길이를 세면
//    gzip 전 크기라 **4배쯤 부풀려진다** — 그 숫자로 범인을 고르면 엉뚱한 데를 고친다.
//    그래서 소켓이 실제로 쓴 바이트(`socket.bytesWritten`)의 **차이**를 잰다.
//    머리글까지 들어가므로 Render 청구와 결이 같다.
//    ⚠️ 연결 하나로 여러 응답이 오가므로(keep-alive) **응답 시작 때 찍어 두고 끝에서 뺀다.**
//
// 🤖 **봇인지 사람인지도 가른다.** 이게 이번 물음의 핵심이다 —
//    사람이 많이 오는 것이면 좋은 일이고, 로봇이 사진을 통째로 긁는 것이면 막아야 한다.
//
// 🔓 `/_bytes` 는 **자물쇠 없이** 연다. 담긴 것은 길별 합계뿐이고 개인 정보가 없다.
//    열쇠를 두면 사장님이 Render·깃허브 양쪽에 넣어야 해서 — 그 수고보다 값이 작다.
//    robots.txt 로 검색에서는 가린다. 잠그고 싶으면 말씀만 주시면 된다.

const 시작 = new Date().toISOString();

/** 길을 **몇 개 칸**으로 뭉친다. id·slug 까지 다 세면 칸이 수만 개가 되어 못 읽는다. */
export function 칸이름(url) {
  const path = (url || "/").split("?")[0];
  if (path === "/") return "/ (첫 화면)";
  const seg = path.split("/").filter(Boolean);
  const 첫 = seg[0];
  // 사진·그림은 장수가 많아 통째로 한 칸
  if (첫 === "photos") return "/photos (사진)";
  if (첫 === "img") return "/img (그려 주는 그림)";
  if (첫 === "api") return `/api/${seg[1] ?? ""}`;
  // 가게·동네 페이지는 주소가 전부 달라 통째로 한 칸
  if (seg.length > 1) return `/${첫}/… `;
  // 파일은 확장자로 (app.js · index.html …)
  if (/\.[a-z0-9]+$/i.test(첫)) return `/${첫}`;
  return `/${첫}`;
}

const 봇 =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|pinterest|vkshare|whatsapp|flipboard|tumblr|headless|python-requests|curl|wget|scrapy|axios|go-http|okhttp|java\//i;

/** 칸 수에 천장을 둔다 — 안 두면 이상한 주소가 쏟아질 때 메모리를 먹는다. */
const 칸천장 = 80;

export function 계량기() {
  const 길 = new Map(); // 칸이름 → {bytes, hits}
  const 손님 = { 사람: { bytes: 0, hits: 0 }, 봇: { bytes: 0, hits: 0 } };
  const 봇이름 = new Map(); // 봇 이름 → bytes

  const 미들웨어 = (req, res, next) => {
    const sock = res.socket;
    if (!sock) return next();
    const 처음 = sock.bytesWritten;
    res.on("finish", () => {
      // 소켓이 이미 닫혔으면 bytesWritten 이 멈춰 있어 0이 나온다 — 그건 그냥 0으로 둔다.
      const 나간 = Math.max(0, (sock.bytesWritten || 0) - 처음);
      if (!나간) return;
      let k = 칸이름(req.originalUrl || req.url);
      if (!길.has(k) && 길.size >= 칸천장) k = "그 밖";
      const row = 길.get(k) ?? { bytes: 0, hits: 0 };
      row.bytes += 나간;
      row.hits += 1;
      길.set(k, row);

      const ua = req.headers["user-agent"] || "";
      const 쪽 = 봇.test(ua) ? 손님.봇 : 손님.사람;
      쪽.bytes += 나간;
      쪽.hits += 1;
      if (쪽 === 손님.봇) {
        // 어느 봇인지까지 적는다 — 「막아도 되는 봇」인지 사람이 판단해야 한다.
        //
        // 🚨 **「이름 모름」으로 뭉뚱그리면 아무 소용이 없다** (2026-10-10 첫 측정이 그랬다).
        //    10분에 5MB를 가져간 쪽이 전부 「이름 모름」으로 나와서, 막을지 말지를
        //    정할 수가 없었다. 이름에 bot/crawler/spider 가 안 들어가는 긁개가 많다
        //    (python-requests · curl · axios · okhttp …).
        //    → 못 알아보면 **UA 앞 48자를 그대로** 적는다. 그래야 사람이 판단한다.
        const 찍힌이름 = ua.match(/([A-Za-z0-9_-]+bot|[A-Za-z0-9_-]+crawler|[A-Za-z0-9_-]+spider)/i)?.[1];
        const 이름 = 찍힌이름 ? 찍힌이름.toLowerCase() : `? ${ua.slice(0, 48) || "(UA 없음)"}`;
        if (봇이름.size < 40 || 봇이름.has(이름)) 봇이름.set(이름, (봇이름.get(이름) ?? 0) + 나간);
      }
    });
    next();
  };

  const 보고 = () => {
    const 줄 = [...길.entries()]
      .map(([k, v]) => ({ 길: k, bytes: v.bytes, hits: v.hits }))
      .sort((a, b) => b.bytes - a.bytes);
    return {
      시작, // 서버가 켜진 때. 이게 바뀌면 **계량기가 0부터 다시 센 것**이다.
      지금: new Date().toISOString(),
      합계: 줄.reduce((a, r) => a + r.bytes, 0),
      길: 줄,
      손님,
      봇이름: [...봇이름.entries()].map(([이름, bytes]) => ({ 이름, bytes })).sort((a, b) => b.bytes - a.bytes),
    };
  };

  return { 미들웨어, 보고 };
}
