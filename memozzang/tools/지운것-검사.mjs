#!/usr/bin/env node
/**
 * 🧹 **지운 것을 아직 쓰고 있지 않은가.**
 *
 * 2026-08-15에 두 번 당했다. 둘 다 **거울 검사 셋이 전부 초록불인 채로** 깃허브에서
 * 컴파일이 깨졌고, 10분을 기다린 뒤에야 알았다:
 *
 * | 언제 | 무엇 |
 * |---|---|
 * | 글자 크기 칸을 위로 옮김 | 도우미(`thickTrack`)가 아래에 남아 `Unresolved reference` |
 * | 움직임 위상을 시각으로 바꿈 | `movePhase` 칸을 지웠는데 `stopMove()` 에 한 줄이 남아 있었다 |
 *
 * 공통점: **선언을 지웠는데 쓰는 자리가 남았다.**
 * 이 환경은 `dl.google.com` 이 막혀 안드로이드 SDK 를 못 받으므로 **여기서 컴파일할 수 없다.**
 * 그래서 컴파일러가 볼 것을 다 볼 수는 없지만, **이 한 가지 부류는 값싸게 막을 수 있다.**
 *
 * 하는 일: **이번 변경에서 사라진 선언**을 git diff 로 찾아, 그 이름을 아직 쓰는 곳이
 * 남아 있으면 빨간불을 낸다. 커밋 전에 1초면 끝난다.
 *
 * ⚠️ 이건 컴파일러가 아니다. 잡는 것은 **"지운 이름이 남아 있다"** 하나뿐이다 —
 *    형 오류·인자 개수 같은 것은 여전히 깃허브가 잡는다. 정직하게 적어 둔다.
 *
 * 돌리는 법:  node memozzang/tools/지운것-검사.mjs
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SRC_DIR = "memozzang/project/app/src/main/java/com/pyoseongo/memozzang";

// 이번 변경(아직 커밋 안 한 것 + 마지막 커밋)에서 사라진 줄을 본다.
// 커밋 전에 돌리는 것이 원래 쓰임새지만, 커밋 뒤에 돌려도 뜻이 있게 HEAD~1 까지 본다.
let diff = "";
for (const cmd of ["git diff -U0 -- " + SRC_DIR, "git diff -U0 HEAD~1 -- " + SRC_DIR]) {
    try { diff += execSync(cmd, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }); }
    catch { /* 커밋이 하나뿐이면 HEAD~1 이 없다 — 없으면 없는 대로 */ }
}

/*
 * 🐛 **코틀린 낱말을 이름으로 착각하면 안 된다** (2026-08-15에 헛불).
 *
 * 스티커를 그림 파일로 갈아 끼우며 `val by = …` 를 지웠더니, 이 검사가
 * **`Fonts.kt` 의 `by lazy`** 를 "지운 걸 아직 쓴다"고 짚었다. `by` 는 코틀린이
 * 위임에 쓰는 **낱말**이라 어디에나 있다 — 같은 글자일 뿐 남남이다.
 * 헛불이 잦으면 사람이 검사를 안 믿게 되고, 그러면 검사가 있으나 마나다.
 */
const KEYWORDS = new Set([
    "by", "it", "to", "in", "is", "as", "if", "do", "or", "and", "not",
    "get", "set", "run", "let", "also", "with", "this", "that", "value",
]);

// 사라진 줄에서 **선언**만 골라낸다. (private) val/var/fun 이름
const gone = new Set();
for (const line of diff.split("\n")) {
    if (!line.startsWith("-") || line.startsWith("---")) continue;
    const m = /^-\s*(?:private\s+|internal\s+)?(?:val|var|fun)\s+(\w+)/.exec(line);
    if (m && !KEYWORDS.has(m[1])) gone.add(m[1]);
}

// 지금도 살아 있는 선언은 뺀다 (자리를 옮긴 것뿐일 수 있다)
const files = execSync(`ls ${SRC_DIR}/*.kt`, { encoding: "utf8" }).trim().split("\n");
const all = files.map((f) => [f, readFileSync(f, "utf8")]);
const alive = new Set();
for (const [, src] of all) {
    for (const m of src.matchAll(/(?:val|var|fun)\s+(\w+)/g)) alive.add(m[1]);
    /*
     * 🐛 **함수의 인자 이름도 '살아 있는 것'이다** (2026-08-15에 헛불을 봤다).
     *
     * 구름을 다시 그리며 지역 변수 `val cx = …` 를 지웠더니, 이 검사가
     * **Stickers 의 `fun draw(…, cx: Float, …)`** 를 "지운 걸 아직 쓴다"고 짚었다.
     * 이름만 같을 뿐 남남이다. 인자는 `val` 로 안 적히므로 따로 주워 담는다.
     * 헛불이 잦으면 사람이 검사를 안 믿게 되고, 그러면 검사가 있으나 마나다.
     */
    for (const m of src.matchAll(/(\w+)\s*:\s*[A-Z(]/g)) alive.add(m[1]);
}

// 남은 이름을 아직 쓰는 곳이 있나 — 주석은 빼고 본다 (주석에서 옛 이름을 이야기하는 것은 괜찮다)
const fails = [];
let checked = 0;
for (const name of gone) {
    if (alive.has(name)) continue;             // 옮겨 갔을 뿐 살아 있다
    checked++;
    for (const [file, raw] of all) {
        const code = raw
            .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (s) => s.replace(/[^\n]/g, " "))
            // 🐛 **글월(문자열) 안도 코드가 아니다.** `Lang.s(…, "off")` 의 "off" 를
            //    지운 지역 변수 `off` 로 읽어 헛불을 냈다. 언어 파일이 통째로 글월이라
            //    이걸 안 걷어 내면 짧은 이름은 죄다 걸린다.
            .replace(/"(?:[^"\\\n]|\\.)*"/g, (s) => s.replace(/[^\n]/g, " "));
        const re = new RegExp(`\\b${name}\\b`);
        const hit = code.split("\n").findIndex((l) => re.test(l));
        if (hit >= 0) {
            fails.push(`${file.split("/").pop()}:${hit + 1} — 지운 '${name}' 을 아직 쓴다`);
        }
    }
}

console.log(`\n지운 것 검사 — 사라진 선언 ${checked}개를 훑었다`);
if (fails.length) {
    console.log(`❌ ${fails.length}개 남았다 (이대로 올리면 컴파일이 깨진다):`);
    fails.forEach((f) => console.log("  " + f));
    process.exit(1);
}
console.log("✅ 지운 것을 쓰는 자리가 남아 있지 않다");
