// 프론트엔드 빌드: public/app.jsx(사람이 읽는 원본)를
// 브라우저가 바로 실행할 수 있는 public/app.js로 변환한다.
// 예전에는 브라우저가 매번 babel(2.8MB)을 내려받아 변환했지만,
// 이제 서버에서 미리 한 번만 변환하므로 첫 화면이 훨씬 빨리 뜬다.
// npm start 때 자동 실행된다 (package.json의 prestart).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Babel from "@babel/standalone";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, "..", "public", "app.jsx");
const OUT = path.join(__dirname, "..", "public", "app.js");

const jsx = fs.readFileSync(SRC, "utf8");
const { code } = Babel.transform(jsx, { presets: ["react"] });
fs.writeFileSync(OUT, "// 자동 생성 파일 — 수정은 app.jsx에서 (npm start 시 재생성)\n" + code);
console.log(`프론트엔드 빌드 완료: app.jsx → app.js (${Math.round(code.length / 1024)}KB)`);
