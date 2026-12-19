import { readFileSync } from "node:fs";
import { totalsFromLog } from "../server/visitor-metrics.js";
console.log(JSON.stringify(totalsFromLog(readFileSync(process.argv[2] || 0, "utf8")), null, 2));
