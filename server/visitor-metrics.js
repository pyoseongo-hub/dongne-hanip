const keys = ["visit", "search", "detail"];
export function kstDay(now = Date.now()) {
  return new Date(Number(now) + 9 * 3600_000).toISOString().slice(0, 10);
}
export function metricLine(body, now = Date.now()) {
  if (!body || Array.isArray(body) || Object.keys(body).length !== keys.length
      || !keys.every((k) => Object.hasOwn(body, k) && Number.isSafeInteger(body[k]) && body[k] >= 0 && body[k] <= (k === "visit" ? 1 : 24))
      || !keys.some((k) => body[k] > 0)) return null;
  return `KFOOD_METRIC ${kstDay(now)} ${keys.map((k) => body[k]).join(" ")}`;
}
export function acceptMetric(req, res) {
  const origin = req.headers.origin;
  if (!origin || origin !== (process.env.KFOOD_METRICS_ORIGIN || "https://kfood-t493.onrender.com")
      || req.headers["sec-fetch-site"] !== "same-origin") return res.status(403).end();
  const line = metricLine(req.body);
  if (!line) return res.status(400).end();
  console.log(line);
  return res.status(204).end();
}
export function totalsFromLog(log) {
  const byDay = Object.create(null);
  for (const line of log.split(/\r?\n/)) {
    const match = /(?:^|\s)KFOOD_METRIC (\d{4}-\d{2}-\d{2}) ([01]) (\d{1,2}) (\d{1,2})\s*$/.exec(line);
    if (!match || +match[3] > 24 || +match[4] > 24) continue;
    const day = byDay[match[1]] ??= { visit: 0, search: 0, detail: 0 };
    keys.forEach((key, i) => { day[key] += Number(match[i + 2]); });
  }
  return Object.fromEntries(Object.entries(byDay).sort(([a], [b]) => a.localeCompare(b)));
}

export const KSTREET_ORIGIN = "https://korea-street.com";
export function streetLine(body, now = Date.now()) {
  if (typeof body !== "string" || !/^(?:1,[01]|0,1)$/.test(body) || body.length !== 3) return null;
  return `KSTREET_METRIC ${kstDay(now)} ${body[0]} ${body[2]}`;
}
export function acceptStreetOrigin(req, res, next) {
  if (req.headers.origin !== KSTREET_ORIGIN || req.headers["sec-fetch-site"] !== "cross-site")
    return res.status(403).end();
  res.set("Access-Control-Allow-Origin", KSTREET_ORIGIN);
  res.set("Vary", "Origin");
  return next();
}
export function acceptStreetMetric(req, res) {
  const line = streetLine(req.body);
  if (!line) return res.status(400).end();
  console.log(line);
  return res.status(204).end();
}
