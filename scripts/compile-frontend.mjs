// 프론트엔드 빌드: public/app.jsx(사람이 읽는 원본)를
// 브라우저가 바로 실행할 수 있는 public/app.js로 변환한다.
// 예전에는 브라우저가 매번 babel(2.8MB)을 내려받아 변환했지만,
// 이제 서버에서 미리 한 번만 변환하므로 첫 화면이 훨씬 빨리 뜬다.
// npm start 때 자동 실행된다 (package.json의 prestart).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Babel from "@babel/standalone";
import { checkInitOrder } from "./check-init-order.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, "..", "public", "app.jsx");
const OUT = path.join(__dirname, "..", "public", "app.js");

const jsx = fs.readFileSync(SRC, "utf8");

// 🚨 **바꾸기 전에 '정의 전에 읽는 곳'을 먼저 막는다** (2026-08-06에 앱을 통째로 죽였다).
//    `const RING = { stroke: COLORS.pink }`를 COLORS보다 2,400줄 위에 뒀더니
//    불러오는 순간 터져서 **화면이 하얗게 비었다.** 문법 검사도 빌드도 감사도 통과했다 —
//    브라우저에 띄워야만 보이는 종류였고, 그래서 배포된 채로 몇 시간 죽어 있었다.
//    빌드는 npm start의 prestart로 돌므로, 여기서 막으면 **그 상태로는 서버가 안 뜬다.**
{
  const problems = checkInitOrder(jsx, "public/app.jsx");
  if (problems.length) {
    console.error(`\n❌ 정의 전에 읽는 곳 ${problems.length}건 — 이대로 두면 화면이 빕니다. 빌드를 멈춥니다.\n`);
    problems.forEach((p) => console.error("  " + p + "\n"));
    process.exit(1);
  }
}

const { code } = Babel.transform(jsx, { presets: ["react"] });
fs.writeFileSync(OUT, "// 자동 생성 파일 — 수정은 app.jsx에서 (npm start 시 재생성)\n" + code);
console.log(`프론트엔드 빌드 완료: app.jsx → app.js (${Math.round(code.length / 1024)}KB)`);
