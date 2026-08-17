/**
 * 🔤 **글꼴 이름이 구글에 실제로 있는가** — 구글 폰트에 하나씩 직접 물어본다.
 *
 * ## 왜 이걸 따로 만들었나 (2026-08-17)
 *
 * 글꼴은 **파는 물건**이다(플러스 30종). 그런데 이름을 한 글자라도 틀리면
 * 그 글꼴은 **영영 안 온다.** 게다가 화면은 조용히 시스템 글꼴로 대신 그려서
 * **틀린 줄도 모른다** (2026-08-10 사용자: *"글꼴도 안 보이는데"*).
 * 산 사람이 "30종이라더니 왜 그대로냐"고 하는 자리다.
 *
 * 확인할 길이 가상 폰(에뮬레이터)뿐이라고 생각했는데, 그게 **사흘 내리 실패했다** —
 * 에뮬레이터 단계가 35분 한도에 걸려 끊겼고, 하필 글꼴 검사가 맨 뒤에 있었다.
 * 사용자: *"이번이 안되면 방법을 바꾸고"*. 맞는 말이라 방법을 바꿨다.
 *
 * ## 이 검사가 하는 일과 **못 하는 일**
 *
 * · ✅ **이름이 틀렸는가** — 진짜 실패 원인이고, 여기서 몇 초 만에 잡힌다
 * · ❌ **폰에서 진짜로 내려받아지는가** — 그건 여전히 가상 폰(TEST_FONTS)만 안다.
 *   기기의 글꼴 공급자·플레이 서비스가 있어야 하는 일이라 여기서는 흉내 낼 수 없다.
 *
 * 즉 **이 검사는 가상 폰을 대신하지 않는다.** 대신 가장 흔한 실패를 **훨씬 빨리·
 * 매번** 걸러 준다. 둘 다 있어야 한다.
 *
 * ## ⚠️ 그물이 두 갈래다 — 이름 잘못과 통신 잘못을 반드시 가른다
 *
 * · `400` = **이름이 없다.** 진짜 잘못이므로 빨간불을 낸다
 * · `000`·`5xx` = 통신이 안 됐다. **빨간불을 내지 않는다** —
 *   네트워크가 흔들릴 때마다 빌드를 막으면 아무도 이 검사를 안 믿게 된다
 *
 * 돌리는 법:  node memozzang/tools/글꼴-이름-검사.mjs
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const SRC = readFileSync(
    new URL("../project/app/src/main/java/com/pyoseongo/memozzang/Fonts.kt", import.meta.url),
    "utf8"
);

// Face("열쇠", "구글 이름", ...) — 두 번째 칸이 구글에 물어볼 이름이다.
// 첫 항목(기본)은 두 번째 칸이 null 이라 정규식에 안 걸린다 — 물어볼 것도 없다.
const names = [...SRC.matchAll(/Face\("[a-z0-9]+",\s*"([^"]+)"/g)].map((m) => m[1]);

if (names.length < 20) {
    console.log(`❌ 글꼴 이름을 ${names.length}개밖에 못 읽었다 - 검사가 헛돈다`);
    console.log("   Fonts.kt 의 Face(...) 모양이 바뀌었는지 볼 것");
    process.exit(1);
}

console.log(`글꼴 이름 검사 — ${names.length}개를 구글에 물어본다`);

const wrong = [];   // 이름이 없다 (진짜 잘못)
const unsure = [];  // 통신이 안 됐다 (빨간불 안 냄)

for (const name of names) {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}`;
    let code = "000";
    try {
        code = execFileSync("curl", [
            "-s", "-o", "/dev/null", "-w", "%{http_code}", url, "--max-time", "25"
        ], { encoding: "utf8" }).trim();
    } catch {
        code = "000";
    }
    if (code === "200") continue;
    // 404 도 '없다'로 본다 — 구글은 보통 400 을 주지만 갈래를 좁게 잡을 이유가 없다
    if (code === "400" || code === "404") wrong.push(`${name} (${code})`);
    else unsure.push(`${name} (${code})`);
}

const okCount = names.length - wrong.length - unsure.length;
console.log(`  있음 ${okCount}개 · 없음 ${wrong.length}개 · 못 물어봄 ${unsure.length}개`);

if (unsure.length) {
    // 빨간불을 내지 않는다 (맨 위 설명 참고). 다만 **조용히 넘기지도 않는다** —
    // "있음 0개"인데 통과한 화면을 보고 확인된 줄 알았던 적이 있다.
    console.log("  ⚠️ 통신이 안 돼 못 물어본 것 (이 자체는 잘못이 아니다):");
    unsure.forEach((n) => console.log("     · " + n));
}

if (wrong.length) {
    console.log(`❌ 구글에 없는 이름 ${wrong.length}개 - 이 글꼴은 폰에서 영영 안 온다:`);
    wrong.forEach((n) => console.log("     · " + n));
    console.log("   → 구글 폰트에서 정확한 표기를 확인하고 Fonts.kt 를 고칠 것");
    process.exit(1);
}

if (okCount === 0) {
    console.log("⚠️ 하나도 못 물어봤다 - 이번 검사는 아무것도 확인하지 못했다");
} else {
    console.log("✅ 물어본 이름은 전부 구글에 있다");
    console.log("   (다만 '폰에서 진짜 내려받아지는가'는 가상 폰 TEST_FONTS 만 안다)");
}
