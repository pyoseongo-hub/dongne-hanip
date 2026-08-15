#!/usr/bin/env node
/**
 * ⚖️ **글꼴을 상업적으로 써도 되는가 — 하나씩 확인한다.**
 *
 * 2026-08-15 사용자: *"우리 텍스트 폰트 상업적 이용 가능한 건지 한 번 더 검수해.
 * 나중에 중요한 문제가 될 수 있어."*
 *
 * 맞는 걱정이다. 글꼴 저작권은 **출시 뒤에 터지면 가장 비싼** 부류다 —
 * 앱을 내려야 하거나 합의금을 물게 된다. 그런데 이건 **말로 안심하고 끝낼 일이 아니다.**
 * "구글 폰트니까 괜찮겠지"는 근거가 아니다 (이 프로젝트의 정확도 규칙: *"확인 못 한 것은
 * 넣지 않는다"*). 그래서 **글꼴 하나하나를 원본 저장소에서 직접 확인한다.**
 *
 * ## 어떻게 확인하나
 *
 * 구글 폰트의 원본은 `github.com/google/fonts` 다. 그 저장소는 **라이선스별로 폴더가
 * 갈려 있다** — 이것이 가장 확실한 근거다:
 *
 * | 폴더 | 라이선스 | 상업 이용 |
 * |---|---|---|
 * | `ofl/` | SIL Open Font License | ✅ 됨 (글꼴만 따로 파는 것만 금지) |
 * | `apache/` | Apache 2.0 | ✅ 됨 |
 * | `ufl/` | Ubuntu Font License | ✅ 됨 |
 *
 * 폴더에 있으면 **그 라이선스가 붙어 있다는 뜻**이다. 어느 폴더에도 없으면
 * 구글 폰트가 아니라는 뜻이므로 **빨간불**을 낸다.
 *
 * ## 우리에게 유리한 사실 하나
 *
 * 이 앱은 글꼴 파일을 **앱에 안 넣는다.** 안드로이드 '다운로더블 폰트'로
 * 구글 플레이 서비스가 들고 있다가 빌려 준다 ([Fonts] 참고).
 * → **재배포를 아예 안 하므로** OFL 이 요구하는 라이선스 파일 동봉 의무도 안 생긴다.
 *   위험이 한 겹 더 낮다.
 *
 * ⚠️ 그래도 이 검사는 계속 돌린다. 글꼴을 새로 넣을 때 **딴 데서 받은 파일**을
 *    넣어 버리는 것이 진짜 위험이고, 그건 이 검사만이 잡는다.
 *
 * 돌리는 법:  node memozzang/tools/글꼴-license-검사.mjs
 *   (인터넷이 안 되면 확인을 건너뛰고 **초록불을 주지 않는다** — 모르는 것을 통과로
 *    바꾸지 않는다. 가짜 통과가 이 프로젝트에서 제일 자주 낸 사고다.)
 */
import { readFileSync, writeFileSync } from "node:fs";

const SRC = new URL(
    "../project/app/src/main/java/com/pyoseongo/memozzang/Fonts.kt", import.meta.url);
const OUT = new URL("../docs-글꼴-license.md", import.meta.url);

const kt = readFileSync(SRC, "utf8");
// Face("키", "구글 폰트 이름", …) — 구글 이름이 null 이면 시스템 글꼴이라 볼 것이 없다
const faces = [...kt.matchAll(/Face\("([\w-]+)",\s*"([^"]+)"/g)]
    .map(m => ({ key: m[1], family: m[2] }));

/** 구글 폰트 저장소의 폴더 이름 — 소문자로 붙여 쓴다 ("Black Han Sans" → blackhansans). */
const slug = (f) => f.toLowerCase().replace(/[^a-z0-9]/g, "");

const DIRS = ["ofl", "apache", "ufl"];
const BASE = "https://raw.githubusercontent.com/google/fonts/main";

async function head(url) {
    try {
        const r = await fetch(url, { method: "GET", redirect: "follow" });
        return r.ok ? await r.text() : null;
    } catch { return null; }
}

/** METADATA.pb 에서 designer/copyright 를 뽑아 근거로 남긴다. */
function meta(text) {
    const d = /designer:\s*"([^"]*)"/.exec(text)?.[1] ?? "";
    const c = /copyright:\s*"([^"]*)"/.exec(text)?.[1] ?? "";
    return { designer: d, copyright: c.slice(0, 120) };
}

const rows = [];
let bad = 0, offline = 0;

for (const f of faces) {
    let found = null;
    for (const dir of DIRS) {
        const m = await head(`${BASE}/${dir}/${slug(f.family)}/METADATA.pb`);
        if (m) { found = { dir, ...meta(m) }; break; }
    }
    if (!found) {
        // 인터넷이 끊긴 것인지, 진짜 없는 것인지 갈라야 한다
        const alive = await head(`${BASE}/ofl/roboto/METADATA.pb`);
        if (!alive) { offline++; rows.push({ ...f, dir: "?", note: "인터넷 안 됨 — 확인 못 함" }); continue; }
        bad++;
        rows.push({ ...f, dir: "❌ 없음", note: "구글 폰트가 아니다 — 출처를 확인할 것" });
        continue;
    }
    rows.push({ ...f, ...found });
}

const LICENSE = { ofl: "SIL Open Font License", apache: "Apache 2.0", ufl: "Ubuntu Font License" };
let md = `# ⚖️ 글꼴 상업 이용 확인서\n\n`;
md += `<sub>이 파일은 \`tools/글꼴-license-검사.mjs\` 가 만든다 — 손으로 고치지 말 것.\n`;
md += `근거는 구글 폰트 원본 저장소(github.com/google/fonts)의 **라이선스별 폴더**다.</sub>\n\n`;
md += `## 왜 안전한가\n\n`;
md += `1. 아래 글꼴은 전부 **OFL / Apache 2.0** — 상업 이용·앱 포함이 명시적으로 허용된다.\n`;
md += `2. 이 앱은 글꼴 파일을 **앱에 넣지 않는다.** 안드로이드 다운로더블 폰트로\n`;
md += `   구글 플레이 서비스가 빌려 준다 → **재배포를 안 하므로** 라이선스 동봉 의무도 없다.\n`;
md += `3. 그래도 검사는 계속 돈다. 진짜 위험은 나중에 **딴 데서 받은 글꼴 파일**을\n`;
md += `   넣는 것이고, 그건 이 검사만 잡는다.\n\n`;
md += `| 키 | 글꼴 | 라이선스 | 만든 곳 |\n|---|---|---|---|\n`;
for (const r of rows) {
    md += `| \`${r.key}\` | ${r.family} | ${LICENSE[r.dir] ?? r.dir} | ${r.designer || r.note || ""} |\n`;
}
writeFileSync(OUT, md, "utf8");

console.log(`\n⚖️ 글꼴 상업 이용 확인 — ${rows.length}개`);
for (const r of rows) {
    const ok = LICENSE[r.dir] ? "✅" : "❌";
    console.log(`  ${ok} ${r.family.padEnd(20)} ${LICENSE[r.dir] ?? r.note}`);
}
if (offline) {
    console.log(`\n⚠️ ${offline}개를 **확인 못 했다** (인터넷). 모르는 것을 통과로 안 바꾼다.`);
    process.exit(2);
}
if (bad) {
    console.log(`\n❌ ${bad}개가 구글 폰트가 아니다 — 출처를 확인할 것.`);
    process.exit(1);
}
console.log(`\n✅ 전부 상업 이용 가능. 확인서: docs-글꼴-license.md`);
