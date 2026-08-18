/**
 * 🏪 **스토어 설명의 숫자가 앱과 맞는가.**
 *
 * ## 왜 (2026-08-17)
 *
 * 앱 안의 파는 화면은 **실제 목록에서 센다**([Plus.bundle]) — 그래서 절대 안 틀린다.
 * 그런데 `store_assets/스토어_등록정보.md` 는 **사람이 손으로 적는다.**
 * 오늘 열어 보니 넷이 어긋나 있었다:
 *
 * | 적혀 있던 것 | 실제 |
 * |---|---|
 * | 글꼴 20가지 (두 군데) | **30** |
 * | 스티커 11가지 | **18** |
 * | 모양 목록에 **하트** | 2026-08-16 에 없앴다 |
 *
 * **스토어가 거짓말을 하면 그건 환불 사유이고 별점 1개다.** 산 사람이 세어 보기 때문이다.
 * 앱은 못 틀리는데 스토어만 틀리는 구조라 언젠가는 반드시 어긋난다 —
 * 그래서 기계가 대조한다.
 *
 * ## 무엇을 보나
 * 코드에서 센 개수와 문서에 적힌 숫자를 맞춰 본다. 문서에 그 줄이 아예 없으면
 * **그것도 잡는다** — 줄을 지워서 검사를 통과시키는 길을 막는다.
 *
 * ⚠️ 이 검사는 **개수만** 본다. 목록에 적힌 이름이 실제와 같은지는 못 본다
 *    (하트가 남아 있던 것이 그 부류다). 이름을 고칠 때는 사람이 눈으로 볼 것.
 *
 * 돌리는 법:  node memozzang/tools/스토어-숫자-검사.mjs
 */
import { readFileSync } from "node:fs";

const here = (p) => new URL(p, import.meta.url);
const src = (f) => readFileSync(
    here(`../project/app/src/main/java/com/pyoseongo/memozzang/${f}`), "utf8");

const FONTS = src("Fonts.kt");
const MEMO = src("MemoStore.kt");
const OVL = src("OverlayService.kt");
const DOC = readFileSync(here("../store_assets/스토어_등록정보.md"), "utf8");

/** listOf(...) 한 덩이 안에서 `... to "키"` 짝을 센다 — 앱이 세는 것과 같은 방식이다. */
function countList(name) {
    const m = new RegExp(`val ${name} = listOf\\(([\\s\\S]*?)\\n {8}\\)`).exec(MEMO);
    if (!m) return -1;
    return (m[1].match(/\bto "/g) || []).length;
}

const real = {
    "글꼴": (FONTS.match(/Face\([^)]*?,\s*true,\s*Group\./g) || []).length,
    "메모지 모양": countList("SHAPES"),
    "스티커": countList("STICKERS"),
    "움직임": countList("MOVES"),
    "글자 효과": countList("FXS"),
    /*
     * 🚨 **모드는 여기 없었다** (2026-08-18 마무리 점검에서 찾았다).
     *
     * 앱에는 모드가 **3개**(큰글씨·형광·파스텔)인데 스토어 설명은 두 자리에서
     * **"5가지 — 큰글씨·손글씨·형광·또렷·파스텔"** 이라고 말하고 있었다.
     * 손글씨·또렷은 예전에 뺀 것이다. **없는 기능을 광고하고 있었던 셈**이다.
     *
     * 다른 숫자(글꼴·모양·스티커·움직임·효과)는 이 검사가 지키고 있었는데
     * 모드만 빠져 있어서 아무도 못 봤다. 목록 하나가 빠지면 그 줄은
     * **영원히 안 보인다** — 그래서 여기에 더한다.
     *
     * ⚠️ 모드 목록은 MemoStore 가 아니라 OverlayService 의 `presets` 에 있다.
     */
    "모드": (OVL.match(/Preset\("preset_/g) || []).length,
};

let bad = 0, checked = 0;
console.log("스토어 숫자 검사 — 설명에 적힌 개수를 코드와 맞춰 본다");

for (const [label, n] of Object.entries(real)) {
    if (n < 0) {
        console.log(`  ❌ 코드에서 '${label}' 개수를 못 읽었다 - 검사가 헛돈다`);
        bad++;
        continue;
    }
    // "글꼴 30가지" · "스티커 18가지" 처럼 적힌 자리를 전부 찾는다
    const hits = [...DOC.matchAll(new RegExp(`${label}\\s*(\\d+)\\s*가지`, "g"))]
        .map((m) => Number(m[1]));
    if (hits.length === 0) {
        console.log(`  ❌ 설명에 '${label} N가지' 줄이 없다 - 지워서 넘어가지 못하게 한다`);
        bad++;
        continue;
    }
    for (const got of hits) {
        checked++;
        if (got === n) continue;
        console.log(`  ❌ ${label}: 설명은 ${got}가지, 실제는 ${n}가지`);
        bad++;
    }
    if (hits.every((g) => g === n)) console.log(`  ✅ ${label} ${n}가지 (${hits.length}군데)`);
}

console.log(`\n검사 ${checked}군데`);
if (bad) {
    console.log(`❌ ${bad}개 어긋난다 - store_assets/스토어_등록정보.md 를 고칠 것`);
    console.log("   (스토어가 거짓말을 하면 환불 사유다. 산 사람이 세어 본다)");
    process.exit(1);
}
console.log("✅ 스토어 설명의 숫자가 앱과 같다");
console.log("   ⚠️ 개수만 봤다 — 목록에 적힌 이름이 맞는지는 사람이 볼 것");
