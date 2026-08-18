/**
 * 📥 **목록에 있는 글꼴이 진짜로 내려왔는가** — 가상 폰이 남긴 답과 목록을 대조한다.
 *
 * ## 왜 이걸 만들었나 (2026-08-18)
 *
 * 글꼴은 **파는 물건**이다. 그런데 이 앱에는 글꼴이 안 와도 **아무 일도 안 일어나는**
 * 성질이 있다 — 화면이 조용히 시스템 글꼴로 대신 그린다. 그래서 이런 일이 있었다:
 *
 * · **고운돋움**이 2026-08-09부터 목록에 있었는데 **넉 달 가까이 안 오고 있었다.**
 *   2026-08-13 가상 폰에서 재 보고서야 알았다 (여섯이 안 왔다).
 * · 2026-08-15에 글꼴 **열 개를 더 넣었는데**, 그 뒤로 가상 폰 검사가
 *   **한 번도 끝까지 안 돌았다**(취소 23·실패 7·성공 0). 그래서 저장돼 있던
 *   `글꼴-확인.txt` 는 8/15 08:25 것이고 거기엔 **옛 20개만** 찍혀 있었다.
 *   새 열 개는 이름조차 없다 — 그때 앱에 없었으니 물어본 적도 없다는 뜻이다.
 *   **즉 '안 온다고 확인된 것'이 아니라 '한 번도 안 재 본 것'이었다.**
 *
 * 이름 검사(`글꼴-이름-검사.mjs`)는 이걸 못 잡는다. 이름은 다 맞기 때문이다.
 * 가상 폰만 아는 답인데, 그 답이 **저장돼 있어도 아무도 안 봤다.** 그걸 본다.
 *
 * ## 무엇을 재나
 *
 * `Fonts.kt` 의 Face 목록(구글 이름이 있는 것) ↔ `가상폰-캡처/글꼴-확인.txt`
 *
 * · ❌ **FAIL** — 재 봤는데 **안 왔다.** 안 오는 글꼴을 프리미엄이라고 파는 것이
 *   이 앱에서 가장 나쁜 경우다. 빼거나, 오게 만들거나 둘 중 하나다
 * · ❌ **없음** — 목록에는 있는데 답에 이름조차 없다. **한 번도 안 재 본 글꼴**이다.
 *   → 가상 폰 검사를 돌려서(`memozzang-emulator.yml` workflow_dispatch) 답을 받는다
 * · 📱 **진짜 폰에서 본 것은 `글꼴-폰확인.txt` 에 적는다** (2026-08-18에 붙였다).
 *   가상 폰이 "안 온다"고 했던 **베이글**이 사장님 폰에서는 왔다 — 가상 폰의
 *   플레이 서비스가 오래된 것이다. **진짜 폰이 더 높은 근거**이므로 여기 적힌
 *   글꼴은 '안 재 봤다'로 세지 않는다. 대신 어느 것이 폰 근거인지 화면에 밝힌다
 * · ⚠️ 답에는 있는데 목록에 없는 것 — 뺀 글꼴이다. 알려만 주고 빨간불은 안 낸다
 *
 * ## ⚠️ 이 검사의 한계 (정직하게)
 *
 * 답이 **언제 것인지**는 못 본다. 로그 줄에 날짜가 있지만 그게 "지금 목록 그대로
 * 재 본 것"이라는 보장은 아니다. 다만 **목록에 있는 글꼴이 전부 답에 있는지**를
 * 재기 때문에, 글꼴을 새로 넣으면 그 순간 빨간불이 켜진다 — 그게 이 검사의 값이다.
 * (빨간불을 끄는 길은 하나, **가상 폰 검사를 돌리는 것**이다. 그게 맞는 순서다.)
 *
 * 돌리는 법:  node memozzang/tools/글꼴-도착-검사.mjs
 */
import { readFileSync } from "node:fs";

const KT = new URL("../project/app/src/main/java/com/pyoseongo/memozzang/Fonts.kt", import.meta.url);
const LOG = new URL("../가상폰-캡처/글꼴-확인.txt", import.meta.url);
const PHONE = new URL("../글꼴-폰확인.txt", import.meta.url);

const SRC = readFileSync(KT, "utf8");

// Face("열쇠", "구글 이름", …) — 구글 이름이 null 인 첫 항목(기본)은 받아 올 것이 없다.
const faces = [...SRC.matchAll(/Face\("([a-z0-9]+)",\s*"([^"]+)"/g)]
    .map((m) => ({ key: m[1], google: m[2] }));

if (faces.length < 20) {
    console.log(`❌ 글꼴을 ${faces.length}개밖에 못 읽었다 — 검사가 헛돈다`);
    console.log("   Fonts.kt 의 Face(…) 모양이 바뀌었는지 볼 것");
    process.exit(1);
}

let raw;
try {
    raw = readFileSync(LOG, "utf8");
} catch {
    console.log("❌ 가상폰-캡처/글꼴-확인.txt 가 없다 — 가상 폰 검사를 한 번도 안 돌렸다는 뜻이다");
    console.log("   memozzang-emulator.yml 을 workflow_dispatch 로 돌릴 것");
    process.exit(1);
}

// FONTCHECK ok nanum (Nanum Gothic) / FONTCHECK FAIL … / FONTCHECK system … (null)
const answer = new Map();
for (const m of raw.matchAll(/FONTCHECK (ok|FAIL) ([a-z0-9]+) \(([^)]*)\)/g)) {
    answer.set(m[2], { state: m[1], google: m[3] });
}

if (answer.size === 0) {
    console.log("❌ 글꼴-확인.txt 에 FONTCHECK 줄이 하나도 없다 — 답을 못 받은 것이다");
    process.exit(1);
}

console.log(`\n글꼴 도착 검사 — 목록 ${faces.length}개 ↔ 가상 폰 답 ${answer.size}개\n`);

// 📱 진짜 폰에서 눈으로 확인한 글꼴 (없으면 빈 집합 — 파일이 없어도 검사는 돈다)
let phone = new Set();
try {
    phone = new Set(
        readFileSync(PHONE, "utf8")
            .split("\n")
            .map((l) => l.replace(/#.*$/, "").trim())
            .filter(Boolean)
    );
} catch { /* 없으면 없는 대로 */ }

const failed = [];   // 재 봤는데 안 온 것
const never = [];    // 한 번도 안 재 본 것
const named = [];    // 이름이 어긋난 것 (목록을 고쳤는데 답은 옛 이름)
const byPhone = [];  // 가상 폰은 모르지만 **진짜 폰에서 봤다**
const disagree = []; // 가상 폰은 '안 온다', 진짜 폰은 '온다' — 갈린 것

for (const f of faces) {
    const a = answer.get(f.key);
    if (!a) {
        if (phone.has(f.key)) byPhone.push(f); else never.push(f);
        continue;
    }
    if (a.state === "FAIL") {
        // 📱 진짜 폰에서 본 글꼴을 가상 폰이 "안 온다"고 하면 **가상 폰을 의심한다.**
        //    베이글이 정확히 그 경우였다 (가상 폰 ❌ · 사장님 폰 ⭕).
        //    빨간불은 안 내되, 두 답이 갈린다는 것은 반드시 화면에 적는다.
        if (phone.has(f.key)) disagree.push(f); else failed.push(f);
        continue;
    }
    if (a.google !== f.google) named.push({ ...f, was: a.google });
}

const extra = [...answer.keys()].filter((k) => !faces.some((f) => f.key === k));

for (const f of byPhone) console.log(`📱 폰에서 봤다    ${f.key} (${f.google}) — 가상 폰 답에는 없다`);
for (const f of disagree) console.log(`⚠️  답이 갈린다    ${f.key} (${f.google}) — 가상 폰은 '안 온다', 폰에서는 봤다`);
for (const f of failed) console.log(`❌ 안 온다        ${f.key} (${f.google}) — 재 봤는데 못 받았다`);
for (const f of never) console.log(`❌ 안 재 봤다     ${f.key} (${f.google}) — 답에 이름조차 없다`);
for (const f of named) console.log(`❌ 이름이 다르다  ${f.key}: 답은 "${f.was}", 목록은 "${f.google}" — 답이 옛 목록 것이다`);
if (extra.length) console.log(`⚠️  답에만 있는 것: ${extra.join(", ")} (뺀 글꼴이면 정상이다)`);

const bad = failed.length + never.length + named.length;

if (bad === 0) {
    const byPhoneNote = byPhone.length ? ` (그중 ${byPhone.length}개는 진짜 폰 근거)` : "";
    console.log(`✅ 목록의 글꼴 ${faces.length}개가 전부 내려온다${byPhoneNote}`);
    process.exit(0);
}

console.log(`\n❌ ${bad}개가 걸렸다.`);
console.log("   · '안 재 봤다' 는 가상 폰 검사를 돌리면 답이 나온다");
console.log("     (memozzang-emulator.yml 을 ref=claude/new-notepad-app-qfpi64 로 workflow_dispatch)");
console.log("   · '안 온다' 는 목록에서 빼거나 오게 만들어야 한다 — 안 오는 글꼴은 팔 수 없다");
console.log("   · 폰에서 눈으로 확인했으면 글꼴-폰확인.txt 에 적는다 (규칙은 그 파일 맨 위)");
process.exit(1);
