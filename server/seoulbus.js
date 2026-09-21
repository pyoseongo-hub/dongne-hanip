// 🚌 서울시 버스 실시간 도착 정보 — 가게 앞 정류소용 클라이언트 (2026-09-21 신설).
//
//   왜 만들었나: 손님이 가게 상세 화면에서 "지금 버스 언제 와?"를 바로 보게 하려고.
//   길찾기 버튼은 지도 앱으로 **내보내는** 것이라 앱을 떠나야 한다. 이건 앱 안에서 답한다.
//
//   자료 출처: 서울특별시 **정류소정보조회 서비스** (공공데이터포털)
//     http://ws.bus.go.kr/api/rest/stationinfo
//     · getStationByPos — 좌표 둘레의 정류소 목록
//     · getStationByUid — 그 정류소의 버스별 도착 예정
//
//   ⚠️ **서울시 자료다. 서울 밖 가게에는 없다.** 그래서 부르는 쪽(index.js)에서
//      지번 주소가 "서울특별시"로 시작할 때만 부른다. 이 앱은 전국 20만 곳이라
//      대부분은 해당이 없다 — 없는 곳에 억지로 붙이지 않는다.
//
//   🔑 열쇠는 환경변수 **SEOUL_BUS_API_KEY** 하나뿐이다. 값은 코드·문서·로그 어디에도 안 적는다.
//      · `.env` 에는 공공데이터포털의 **Decoding 키**(원본)를 넣는다고 본다.
//        그래서 주소를 만들 때 `encodeURIComponent` 로 **딱 한 번만** 감싼다.
//        Encoding 키(이미 %가 들어간 것)를 넣으면 **두 번 인코딩**돼 "SERVICE KEY IS NOT
//        REGISTERED ERROR" 가 난다 — 공공데이터포털에서 가장 흔한 실수다.
//      · 키가 없으면 **서버가 죽지 않는다.** { available:false, reason:"no-key" } 를 돌려준다.
//      · 서울시 API 가 오류를 내도 마찬가지로 **조용히** 실패한다 — 버스 정보 하나 때문에
//        가게 화면 전체가 안 열리면 안 된다.
//
//   💸 하루 호출 한도가 약 1,000회다. 그래서 두 겹으로 아낀다 (아래 캐시 참고).
//      게다가 이 API 는 **손님이 단추를 눌렀을 때만** 불린다 — 화면을 열 때 자동으로
//      부르지 않는다. 20만 곳짜리 목록에서 자동 호출은 한도를 몇 초 만에 태운다.

const BASE =
  process.env.SEOUL_BUS_API_BASE || // 시험용으로만 바꾼다(가짜 서버로 돌려 볼 때)
  "http://ws.bus.go.kr/api/rest/stationinfo";

const NEARBY_RADIUS_M = 300; // 가게 둘레 몇 미터까지 볼까
const MAX_STOPS = 2;         // 정류소는 가까운 곳 둘만 (호출 수 = 1 + 2)
const MAX_BUSES = 5;         // 정류소마다 버스 다섯 대까지
const TIMEOUT_MS = 6000;     // 서울시 API 가 늦으면 기다리지 않고 포기한다

// ⏱️ 두 겹 캐시 — **메모리**에만 둔다(서버를 껐다 켜면 사라진다. 그래도 된다).
//   · 근처 정류소: 가게마다 **24시간**. 정류소는 거의 안 움직인다.
//   · 도착 정보 : 정류소마다 **30초**. 이건 실시간이라 오래 두면 거짓말이 된다.
//   같은 손님이 단추를 여러 번 눌러도 30초 안에는 호출이 한 번만 나간다.
const NEARBY_TTL_MS = 24 * 60 * 60 * 1000;
const ARRIVAL_TTL_MS = 30 * 1000;
const nearbyCache = new Map(); // 가게 id -> { at, value }
const arrivalCache = new Map(); // arsId -> { at, value }

function cacheGet(map, key, ttl) {
  const hit = map.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  return undefined;
}
function cacheSet(map, key, value) {
  map.set(key, { at: Date.now(), value });
}

export function seoulBusConfigured() {
  return Boolean((process.env.SEOUL_BUS_API_KEY || "").trim());
}

/**
 * 🔒 오류 메시지에서 **열쇠가 새지 않게** 지운다.
 *    fetch 가 실패하면 주소가 통째로 메시지에 실려 올 수 있는데, 그 주소 안에 키가 있다.
 *    로그에 한 번이라도 찍히면 그 키는 버려야 한다.
 */
function safeMsg(err) {
  const raw = String((err && err.message) || err || "");
  return raw.replace(/serviceKey=[^&\s]*/gi, "serviceKey=***");
}

/** 서울시 API 를 한 번 부른다. 실패하면 null — 던지지 않는다. */
async function callBusApi(endpoint, params) {
  const key = (process.env.SEOUL_BUS_API_KEY || "").trim();
  if (!key) return null;
  // 🔑 여기서 **딱 한 번** 인코딩한다. 위 주석의 '이중 인코딩' 설명 참고.
  const qs = Object.entries({ ...params, resultType: "json" })
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");
  const url = `${BASE}/${endpoint}?serviceKey=${encodeURIComponent(key)}&${qs}`;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ac.signal });
    if (!res.ok) {
      console.warn(`[서울버스] ${endpoint} 응답이 HTTP ${res.status}`); // 주소는 안 찍는다
      return null;
    }
    const data = await res.json();
    // 서울시 API 는 HTTP 200 으로 오면서 본문에 오류 코드를 담는다. "0" 만 정상이다.
    const code = data?.msgHeader?.headerCd;
    if (code && String(code) !== "0") {
      console.warn(`[서울버스] ${endpoint} 오류코드 ${code}: ${data?.msgHeader?.headerMsg || ""}`);
      return null;
    }
    const list = data?.msgBody?.itemList;
    return Array.isArray(list) ? list : list ? [list] : []; // 한 건이면 배열이 아닐 때가 있다
  } catch (err) {
    console.warn(`[서울버스] ${endpoint} 실패: ${safeMsg(err)}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 도착 안내 글이 "지금 오는 중"이 아닌 것(운행종료·출발대기)은 뒤로 보낸다. */
function isIdleMsg(msg) {
  const s = String(msg || "");
  return s.includes("운행종료") || s.includes("출발대기");
}

/** 정류소 하나의 도착 정보. 30초 캐시. */
async function getArrivals(arsId) {
  const hit = cacheGet(arrivalCache, arsId, ARRIVAL_TTL_MS);
  if (hit !== undefined) return hit;

  const items = await callBusApi("getStationByUid", { arsId });
  if (!items) return []; // 실패해도 빈 배열 — 화면은 "정보 없음"으로 뜨면 된다

  const buses = items
    .map((it) => ({
      no: it.rtNm || "",            // 버스 번호 (예: "273")
      routeType: it.routeType || "", // 간선·지선 같은 노선 종류 코드
      direction: it.adirection || "", // 어디 방향인지 (예: "청량리")
      msg1: it.arrmsg1 || "",       // 첫 번째 차 (예: "3분22초후[2번째 전]")
      msg2: it.arrmsg2 || "",       // 두 번째 차
      congestion: it.congestion1 ?? null, // 혼잡도 (없는 노선도 많다)
      lastTm: it.lastTm ?? null,    // 막차 시각
    }))
    .filter((b) => b.no)
    // 지금 오는 버스를 위로, 운행종료·출발대기를 아래로
    .sort((a, b) => (isIdleMsg(a.msg1) ? 1 : 0) - (isIdleMsg(b.msg1) ? 1 : 0))
    .slice(0, MAX_BUSES);

  cacheSet(arrivalCache, arsId, buses);
  return buses;
}

/**
 * 가게 좌표 둘레의 정류소 + 각 정류소의 실시간 도착 정보.
 *
 * @param {string|number} placeId 가게 id (캐시 열쇠로만 쓴다)
 * @param {number} lat 위도
 * @param {number} lng 경도
 * @returns {Promise<{available:boolean, reason?:string, stops?:Array, at?:string}>}
 */
export async function nearbyBusArrivals(placeId, lat, lng) {
  if (!seoulBusConfigured()) return { available: false, reason: "no-key" };
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { available: false, reason: "no-coords" };
  }

  // ① 근처 정류소 — 가게마다 24시간 기억한다(정류소는 거의 안 움직인다).
  let stops = cacheGet(nearbyCache, String(placeId), NEARBY_TTL_MS);
  if (stops === undefined) {
    // ⚠️ tmX 가 **경도(lng)**, tmY 가 **위도(lat)** 다. 뒤집으면 엉뚱한 곳이 나온다.
    const items = await callBusApi("getStationByPos", {
      tmX: lng,
      tmY: lat,
      radius: NEARBY_RADIUS_M,
    });
    if (!items) return { available: false, reason: "upstream-error" };
    stops = items
      // arsId 가 "0" 인 것은 **버스가 서지 않는** 가상 정류소다 — 버린다.
      .filter((it) => it.arsId && String(it.arsId) !== "0")
      .map((it) => ({
        arsId: String(it.arsId),
        name: it.stationNm || "",
        dist: Number(it.dist) || 0, // 가게에서 몇 미터
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, MAX_STOPS);
    cacheSet(nearbyCache, String(placeId), stops);
  }

  if (!stops.length) return { available: false, reason: "no-stop" };

  // ② 정류소마다 도착 정보 (30초 캐시). 둘뿐이라 동시에 부른다.
  const withBuses = await Promise.all(
    stops.map(async (s) => ({ ...s, buses: await getArrivals(s.arsId) })),
  );

  return { available: true, stops: withBuses, at: new Date().toISOString() };
}
