import assert from "node:assert/strict";
import { kstDay, metricLine, totalsFromLog, acceptMetric } from "../server/visitor-metrics.js";
const t = Date.parse("2026-12-18T14:59:59Z");
assert.equal(kstDay(t), "2026-12-18");
assert.equal(kstDay(t+1000), "2026-12-19");
const a = metricLine({visit:1,search:2,detail:3}, t);
const b = metricLine({visit:0,search:1,detail:0}, t);
const c = metricLine({visit:1,search:0,detail:1}, t+1000);
assert.deepEqual(totalsFromLog(`2026Z ${a}\nrestart\n${b}\n${c}`), {
  "2026-12-18": {visit:1,search:3,detail:3}, "2026-12-19": {visit:1,search:0,detail:1}
});
for (const x of [null, [], {}, {visit:2,search:0,detail:0},{visit:0,search:25,detail:0},{visit:0,search:-1,detail:0},{visit:0,search:1.1,detail:0},{visit:1,search:0,detail:0,query:"private"},{visit:0,search:0,detail:0}]) assert.equal(metricLine(x,t), null);
const status = (headers,body) => acceptMetric({headers,body},{status: code => ({end: () => code})});
assert.equal(status({}, {}), 403);
assert.equal(status({origin:"https://kfood-t493.onrender.com","sec-fetch-site":"same-origin"},{}), 400);
console.log("visitor metrics tests passed");
