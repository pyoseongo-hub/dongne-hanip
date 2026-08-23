#!/usr/bin/env node
/**
 * 🧩 일관성 검사 — "빠뜨림"을 잡는 정적 검사.
 *
 * 2026-08-11 사용자: "이런 오류 버그 같은 게 테스트에서 발견할 수 있게,
 * 테스트를 내가 시킨 것만 하지 말고 크리에이티브하고 창의적 사고로 진행해."
 *
 * 상황-검사가 **논리**를 때린다면, 이 검사는 **손이 미끄러진 자리**를 잡는다.
 * 전부 "한 군데 고치고 다른 군데를 잊는" 실제 사고 유형에서 나왔다:
 *   ① 화면 컴포넌트를 만들고 AndroidManifest 등록을 잊음 → 열자마자 죽는다
 *   ② Lang.s("키")를 쓰고 Lang.kt 에 키를 안 넣음 → 화면에 "guide_label" 이 그대로 뜬다
 *   ③ Lang.kt 에 같은 키를 두 번 넣음 → Kotlin mapOf 는 조용히 뒤엣것만 남긴다
 *   ④ 번역을 몇 개 언어만 넣음 → 그 언어 사용자만 영어를 본다 (아무도 신고 안 한다)
 *   ⑤ 편집·통과처럼 짝으로 움직여야 하는 규칙이 반쪽만 적용됨 (kfood titleMentions 교훈)
 *
 * 돌리는 법:  node memozzang/tools/일관성-검사.mjs
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";

const SRC_DIR = new URL(
    "../project/app/src/main/java/com/pyoseongo/memozzang/", import.meta.url
);
const files = readdirSync(SRC_DIR).filter((f) => f.endsWith(".kt"));
const src = Object.fromEntries(
    files.map((f) => [f, readFileSync(new URL(f, SRC_DIR), "utf8")])
);
const manifest = readFileSync(new URL(
    "../project/app/src/main/AndroidManifest.xml", import.meta.url
), "utf8");

let total = 0, failed = 0;
const failures = [];
function check(area, cond, why) {
    total++;
    if (!cond) { failed++; failures.push(`[${area}] ${why}`); }
}

// ═══ ① 화면·서비스·리시버가 전부 매니페스트에 있나 ═══════════════
// 안드로이드는 등록 안 된 컴포넌트를 열면 그 자리에서 죽는다. 컴파일은 통과라
// 코드만 봐서는 모른다 — GuideActivity 같은 새 화면을 만들 때마다 걸리는 함정.
{
    const bases = /class\s+(\w+)\s*:\s*\w*(Activity|Service|BroadcastReceiver|AppWidgetProvider|TileService)\(\)/;
    for (const [f, s] of Object.entries(src)) {
        const m = s.match(bases);
        if (!m) continue;
        check("매니페스트", manifest.includes(`android:name=".${m[1]}"`),
            `${m[1]} (${f}) 가 AndroidManifest.xml 에 없다 - 열면 그 자리에서 죽는다`);
    }
}

// ═══ ② 쓰는 Lang 키가 전부 정의돼 있나 ═══════════════════════════
// 없는 키는 조용히 키 이름 그대로 화면에 뜬다 ("guide_label" 같은 날문자).
const langSrc = src["Lang.kt"];
const definedKeys = [...langSrc.matchAll(/"([a-z0-9_]+)" to mapOf\(/g)].map((m) => m[1]);
{
    const used = new Set();
    for (const s of Object.values(src)) {
        for (const m of s.matchAll(/Lang\.s\([^,)]+,\s*"([a-z0-9_]+)"\)/g)) used.add(m[1]);
        // Lang.s(ctx, if (조건) "a" else "b") 꼴도 잡는다
        for (const m of s.matchAll(/Lang\.s\([^,)]+,\s*if\s*\([^)]*\)\s*"([a-z0-9_]+)"\s*else\s*"([a-z0-9_]+)"/g)) {
            used.add(m[1]); used.add(m[2]);
        }
    }
    const defined = new Set(definedKeys);
    for (const k of used) {
        check("Lang키", defined.has(k),
            `코드가 쓰는 키 "${k}" 가 Lang.kt 에 없다 - 화면에 키 이름이 그대로 뜬다`);
    }
}

// ═══ ③ Lang 키가 두 번 정의되진 않았나 ═══════════════════════════
// Kotlin mapOf 는 중복 키를 조용히 덮어쓴다 — 컴파일 경고도 없다.
{
    const seen = new Set();
    for (const k of definedKeys) {
        check("Lang중복", !seen.has(k), `키 "${k}" 가 Lang.kt 에 두 번 있다 - 앞엣것이 조용히 사라진다`);
        seen.add(k);
    }
}

// ═══ ④ 모든 키에 14개 언어가 다 있나 ═══════════════════════════
// 빠진 언어는 영어로 대체돼 화면은 안 깨진다 — 그래서 **아무도 신고하지 않는다.**
// 기계가 세지 않으면 영원히 모른다.
{
    const CODES = ["KO", "EN", "JA", "ZH", "ES", "FR", "DE", "RU", "PT", "VI", "TH", "ID", "HI", "AR"];
    // 키 블록 단위로 자른다: "키" to mapOf( ... ) 다음 키 직전까지
    const parts = langSrc.split(/"([a-z0-9_]+)" to mapOf\(/);
    for (let i = 1; i < parts.length; i += 2) {
        const key = parts[i];
        const body = parts[i + 1] ?? "";
        const missing = CODES.filter((c) => !new RegExp(`\\b${c} to `).test(body));
        check("언어완비", missing.length === 0,
            `키 "${key}" 에 ${missing.join(",")} 번역이 없다 - 그 언어 사용자는 영어를 본다`);
    }
}

// ═══ ⑤ 짝 규칙 — 두 군데가 같이 움직여야 하는 것들 ═══════════════
{
    const OS = src["OverlayService.kt"];
    // 🚨 메모 여백은 글자 폭을 바꾼다 — 편집·통과가 다르면 두 모드에서 줄이 다르게 갈린다
    //    (2026-08-12 밤 사용자 폰에서 실제로 난 사고).
    //    예전에는 "두 곳이 같은 값을 쓰는가"로 지켰는데, 스티커·말풍선 꼬리처럼
    //    **여백이 메모마다 달라지는** 것이 생기면 그 방식으로는 못 지킨다.
    //    그래서 2026-08-15 부터 **applyPaper 한 곳에서만** 정한다.
    check("짝규칙", /fun applyPaper\([\s\S]{0,4500}?tv\.setPadding\(/.test(OS),
        "메모 여백을 applyPaper 가 안 정한다 - 편집·통과 여백이 다시 갈라질 수 있다");
    check("짝규칙",
        [...OS.matchAll(/MemoTextView\(this\)[\s\S]{0,200}?setPadding/g)].length === 0,
        "메모 창을 만드는 자리가 여백을 직접 정한다 - 여백은 applyPaper 한 곳에서만");
    // 조임(clampMemoX)은 정의+통과+편집+끌기저장 네 곳 - 하나라도 빠지면 반쪽 적용
    check("짝규칙", (OS.match(/clampMemoX\(/g) || []).length >= 4,
        "clampMemoX 반쪽 적용 - 세로 글자/못 잡는 메모가 재발한다");
    // 🆘 비상 탈출구(알림의 끄기 단추)는 절대 없어지면 안 된다
    check("짝규칙", /ACTION_STOP/.test(OS), "🆘 알림 '메모 끄기' 탈출구가 사라졌다");
    // 편집창 저장·삭제 단추 키우기 (2026-08-11 "너무 작고 안 보여") - show() 뒤 스타일
    check("짝규칙", /getButton\(AlertDialog\.BUTTON_POSITIVE\)/.test(OS) &&
        /getButton\(AlertDialog\.BUTTON_NEUTRAL\)/.test(OS),
        "저장/삭제 단추 키우기가 사라졌다 - 다시 작아진다");
    // 새 메모는 ➕ 단추의 실제 위치(bar.y)를 따라간다 - 고정 좌표로 돌아가면 안 된다
    check("짝규칙", /bar\.y/.test(OS) && /bar\.x/.test(OS),
        "새 메모 생성이 단추 위치를 안 따라간다");
    // 새 화면을 알림/위젯에서도 여는 날이 오면 여기에 짝을 추가할 것

    // 🧪 에뮬레이터 검사 손잡이 (2026-08-12 "오류를 줄이려면 해야겠지") —
    // 검사 스크립트가 부르는 action 문자열과 서비스가 받는 문자열이 같아야 한다.
    // 한쪽만 바뀌면 가상 폰 검사가 "통과 모드"를 못 켜 본 채 통과 도장을 찍는다.
    // ⚠️ 파일 이름이 2026-08-21에 바뀌었다(에뮬레이터-검사 → 가상폰-검사). 새로 지은 판이다.
    const sh = readFileSync(new URL("가상폰-검사.sh", import.meta.url), "utf8");
    for (const act of ["TEST_TOGGLE", "TEST_SEED", "TEST_LANG"]) {
        const ACTION = `com.pyoseongo.memozzang.${act}`;
        check("짝규칙", sh.includes(ACTION) && OS.includes(`"${ACTION}"`),
            `${act} 손잡이가 한쪽(스크립트/서비스)에서 사라졌다 - 가상 폰 검사가 헛돈다`);
    }
    // 📸 홍보물 찍기도 같은 짝이다 (2026-08-13) — 스크린샷·시연 영상을 가상 폰에서
    // 진짜 앱으로 찍는다. 한쪽만 바뀌면 빈 화면을 찍어 스토어에 올릴 뻔한다.
    const shot = readFileSync(new URL("홍보물-찍기.sh", import.meta.url), "utf8");
    for (const act of ["TEST_SHOT", "TEST_TOGGLE"]) {
        const ACTION = `com.pyoseongo.memozzang.${act}`;
        check("짝규칙",
            shot.includes(act) && OS.includes(`"${ACTION}"`),
            `${act} 손잡이가 한쪽(홍보물-찍기/서비스)에서 사라졌다 - 홍보물이 빈 화면으로 나온다`);
    }
    // ✒️ 메모 창을 만드는 곳은 **두 군데**(rebuildPassViews · attachMemoView).
    // 둘 다 MemoTextView 여야 글자 효과·테두리가 두 모드에서 같게 보인다.
    // 한쪽만 바뀌면 편집 모드에서만 효과가 걸리고, 통과 모드에서 조용히 사라진다.
    /*
     * 🚧 **진단용 자([Diag])가 켜진 채로 나가면 안 된다** (2026-08-21).
     *
     *    사용자: *"원점으로 돌아가서 한 개씩 해봐."* 그래서 고치기 전에 **재기로** 했다 —
     *    메모가 화면 어디에 그려졌는지를 **알림줄에 숫자로** 적는 자를 넣었다.
     *    (폰이 없고, 가상 폰은 못 쓰고, logcat 은 사용자가 못 본다. 알림줄이 유일한 창이다.)
     *
     *    ⚠️ 손님에게는 뜻 모를 숫자다. **AAB 를 뽑기 전에 반드시 끈다.**
     *       여기서는 "켜져 있다"를 빨간불이 아니라 **눈에 띄게** 알리는 것이 목적이라,
     *       파일이 아예 없거나 꺼져 있으면 조용하고, 켜져 있으면 아래 줄이 뜬다.
     */
    {
        const diag = readFileSync(new URL(
            "../project/app/src/main/java/com/pyoseongo/memozzang/Diag.kt",
            import.meta.url), "utf8");
        /*
         * 🚨 **자가 고장난 채로 하루를 썼다** (2026-08-21 저녁).
         *    Diag 가 `memos.firstOrNull() === m` 로 **첫 메모만** 쟀다. 사용자가 새로
         *    만든 메모(목록 뒤쪽)는 아무리 옮겨도 **다시 재지 않았고**, 알림에는 어제
         *    숫자가 그대로 남아 "안 고쳐졌다"로 읽혔다. **자가 틀리면 고침도 틀린다.**
         */
        check("짝규칙", /private fun diagMeasure\(mode: String, idx: Int/.test(OS),
            "diagMeasure 가 '몇 번째 메모인지'를 안 받는다 - 편집·통과를 다른 메모끼리 " +
            "견주거나 한 메모만 재게 된다. 자가 옛 숫자를 그대로 보여 준다");
        check("짝규칙", /eSeen/.test(diag) && /fun forget\(/.test(diag),
            "Diag 가 메모마다 따로 기억하지 않는다 - 메모가 둘 이상이면 Δ가 거짓말을 한다");
        // ⚠️ 주석은 지우고 본다 — 주석 처리해 놓고 통과하면 검사가 아니다
        check("짝규칙", /Diag\.forget\(\)/.test(
                OS.split("\n").map((l) => (/^\s*(\*|\/\/|\/\*)/.test(l) ? "" : l)).join("\n")),
            "메모를 지울 때 Diag.forget() 을 안 부른다 - 번호가 밀려 옛 기억이 " +
            "엉뚱한 메모에 붙는다");
        if (/const val ENABLED = true/.test(diag)) {
            console.log("   🚧 진단용 자(Diag)가 **켜져 있다** — 알림줄에 좌표가 뜬다. " +
                        "출시용 AAB 를 뽑기 전에 Diag.ENABLED 를 false 로 되돌릴 것");
        }
    }

    /** 주석을 지운 소스. **글자가 아니라 코드**를 보려면 늘 이것을 쓸 것. */
    const OS_CODE = OS.split("\n")
        .map((l) => (/^\s*(\*|\/\/|\/\*)/.test(l) ? "" : l)).join("\n");

    /*
     * 🔗 **NO_LIMITS 깃발과 "원점 = 0" 은 한 쌍** (2026-08-21에 가장 비싸게 배웠다).
     *    낮에 원점만 0 으로 없앴더니 **더 심해졌다** — 레이어가 (0,0) 이 아닌데
     *    코드만 0 으로 믿었기 때문이다. **반쪽만 되돌리면 오히려 나빠지는 자리다.**
     */
    // 🚨 **주석을 보면 안 된다.** 첫 판이 그랬다 — 깃발을 실제로 뺐는데도
    //    바로 위 **설명글에 적힌 `FLAG_LAYOUT_NO_LIMITS` 라는 글자**를 보고 통과했다.
    //    (이 앱에서 네 번째다. §4 "검사가 헛도는 것을 조심하라".) 코드만 본다.
    check("짝규칙", /FLAG_LAYOUT_NO_LIMITS/.test(OS_CODE) && !/\blayerOffset[XY]\b/.test(OS_CODE),
        "편집 레이어의 NO_LIMITS 깃발과 '원점 = 0' 중 한쪽만 남았다 - 둘은 한 쌍이다. " +
        "깃발이 없으면 레이어가 (0,0) 에서 시작하지 않으므로 원점을 다시 재야 하고, " +
        "원점을 재면 통과 모드(레이어가 떼어져 있다)에서 값이 굳는다");

    /*
     * 🕐 **메모를 담는 창은 전부 상태바 자리까지 쓰게 해야 한다** (2026-08-21).
     *
     *    사용자: *"시계칸 못 가. 없애라고 했잖아."*
     *    `clampMemoY` 의 막이를 뺐는데도 못 올라갔다. 우리가 막은 게 아니라
     *    **안드로이드 11부터 창이 기본으로 시스템 바를 피해 앉기** 때문이었다
     *    (`fitInsetsTypes` 기본값). 창이 밀려 있으면 그 안에서 아무리 올려도 천장이다.
     *
     *    ⚠️ **한 곳만 빠지면 그 창만 밀려 다시 어긋난다.** 그래서 개수를 센다:
     *       편집 레이어 1 + 통과 창 2(묶음·확인) = 셋. 정의까지 넷.
     */
    /*
     * 🔁 **루틴 메모의 짝** (2026-08-21). 세 곳이 같이 있어야 돈다:
     *    ① 모델이 사라질 시각을 갖고 ② 알람이 그 시각을 잡고 ③ 그때 내린다.
     *    하나만 빠지면 **조용히 안 사라진다** — 켜 놓고 안 되는 게 제일 나쁘다.
     */
    /*
     * ⚠️ **이름 끝을 못 박는다.** 처음엔 `/private fun onHideFired/` 로 썼는데
     *    이름을 `onHideFiredGONE` 으로 바꿔도 **그대로 통과**했다(앞머리만 맞으면 걸린다).
     *    되돌려 보지 않았으면 못 잡았을 자리다 — 그래서 `\(` 까지 붙인다.
     */
    check("짝규칙", /fun hasHideTime\(/.test(src["MemoStore.kt"]) &&
        /private fun nextHideAt\(/.test(OS) && /private fun onHideFired\(/.test(OS),
        "루틴 메모(사라질 시각)의 세 조각 중 하나가 빠졌다 - " +
        "모델·알람 잡기·내리기가 다 있어야 돈다. 하나만 빠지면 조용히 안 사라진다");
    // 루틴이면 매일이어야 한다 — 이 한 줄이 없으면 딱 하루만 돌고 멈춘다
    check("짝규칙", /if \(textOn\) m\.alarmDaily = m\.hideHour >= 0/.test(OS),
        "'그때 띄우기'가 매일 반복을 무조건 끈다 - 루틴이 하루만 돌고 조용히 멈춘다");

    /*
     * 🧭 **화면 좌표 ↔ 레이어 안 좌표를 넘나드는 자리는 다섯이다** (2026-08-21).
     *
     *    사용자 폰 숫자: `편집(3,1184) 통과(3,1074) Δ(0,110)`.
     *    [Memo.x]·[Memo.y] 는 **화면 좌표**인데(통과가 그대로 쓴다), 편집은 그 값을
     *    **레이어 안 여백**으로 그대로 써서 레이어top 만큼 늘 아래로 밀려 있었다.
     *
     *    ⚠️ 화면 **끝에서는 조임이 걸려 우연히 같아진다.** 그래서 사흘 동안 "끝은
     *       맞는데 가운데는 틀리다"가 됐다. 끝만 보고 고쳤다고 하면 안 된다.
     *
     *    넘나드는 자리 다섯: 붙일 때 x·y, 다시 그릴 때 x·y, 끌기 저장(둘).
     *    하나만 빠지면 그 길로만 어긋난다.
     */
    check("짝규칙", /private fun layerOriginOnScreen\(/.test(OS),
        "layerOriginOnScreen() 이 사라졌다 - 편집이 화면 좌표를 레이어 안 좌표로 " +
        "못 옮긴다. 메모가 레이어top 만큼 늘 아래로 밀린다");
    /*
     * ⚠️ **부르는 횟수를 세는 것은 검사가 아니다** (되돌려 보고 알았다).
     *    처음엔 `layerOriginOnScreen()` 이 몇 번 나오나만 셌다. 그런데 진짜 사고는
     *    **부르고도 안 빼는 것**이다 — `val org = …` 는 그대로 두고 `- org[1]` 한 자리만
     *    지우면 횟수는 그대로라 **초록으로 통과했다.** 그래서 **셈 자체**를 센다.
     *
     *    x 로 넘나드는 자리 넷 (붙일 때·다시 그릴 때·끌기 저장 둘의 되돌림)
     *    y 도 넷, 끌기 저장에서 화면 좌표로 되돌리는 더하기가 축마다 둘.
     */
    for (const [re, n, what] of [
        [/-\s*org\[0\]/g, 4, "x 를 레이어 안 좌표로 옮기는 뺄셈"],
        [/-\s*org\[1\]/g, 4, "y 를 레이어 안 좌표로 옮기는 뺄셈"],
        [/\+\s*org\[0\]/g, 2, "끌어 놓은 x 를 화면 좌표로 되돌리는 덧셈"],
        [/\+\s*org\[1\]/g, 2, "끌어 놓은 y 를 화면 좌표로 되돌리는 덧셈"],
    ]) {
        check("짝규칙", (OS_CODE.match(re) || []).length >= n,
            `${what}이 ${n} 곳보다 적다 - 그 길로 지나간 메모만 레이어top 만큼 ` +
            "어긋난다. 화면 끝에서는 조임 때문에 우연히 맞아 보여 눈으로는 못 잡는다");
    }

    /*
     * 🔼 **깃발이 한 창에만 있으면 두 모드의 기준이 다르다** (2026-08-21 저녁).
     *
     *    편집 레이어에만 `FLAG_LAYOUT_NO_LIMITS` 가 있었다. 통과 창은 그게 없어
     *    `x = 제자리 - pad` 의 음수가 **0 으로 눌렸고**, 안쪽 여백만 살아남아
     *    움직임 효과를 켠 메모가 **오른쪽으로 pad(38px) 밀렸다.**
     *    사용자 화면 두 장을 픽셀로 재서 확인한 값이다 — 짐작이 아니다.
     *
     *    ⚠️ 예전에 위쪽만 `padTop` 으로 막고 *"좌·우·아래는 물릴 자리가 있다"* 고
     *       적어 뒀다가 사흘 뒤 왼쪽에서 똑같이 났다. **한 축만 막지 않는다.**
     */
    check("짝규칙",
        (OS_CODE.match(/WindowManager\.LayoutParams\.FLAG_LAYOUT_NO_LIMITS/g) || []).length >= 3,
        "FLAG_LAYOUT_NO_LIMITS 를 단 창이 셋보다 적다 - 편집 레이어와 통과 창 둘이 " +
        "모두 달아야 같은 기준이다. 하나만 빠지면 그 창의 -pad 가 0 으로 눌려 " +
        "움직임 효과를 켠 메모가 그만큼 밀린다");
    check("짝규칙", !/setPadding\(pad, padTop/.test(OS_CODE) && !/- padTop\b/.test(OS_CODE),
        "통과 창이 위쪽만 다른 여백(padTop)을 쓴다 - 사방이 같은 pad 여야 두 모드가 " +
        "같은 자리에 놓인다. 한 축만 막으면 남은 축에서 똑같은 밀림이 난다");

    /*
     * 🧯 **끄는 동안에도 조여야 한다** (2026-08-23, 사용자 폰 숫자로 드러났다).
     *    손을 뗄 때만 조였더니 저장은 3px 움직였는데 화면은 70px 움직였다 —
     *    그리는 자리가 저장 값을 안 따랐다. **저장만 조이면 화면은 안 고쳐진다.**
     *    ACTION_MOVE 토막을 떼어 내 그 안에 조임이 있는지 본다.
     */
    {
        const mv = OS_CODE.slice(OS_CODE.indexOf("MotionEvent.ACTION_MOVE -> {\n                    val dx = e.rawX"));
        const body = mv.slice(0, mv.indexOf("MotionEvent.ACTION_UP"));
        check("짝규칙", /clampMemoY\(/.test(body) && /clampMemoX\(/.test(body),
            "메모를 끄는 동안 조임이 없다 - 손을 뗄 때만 조이면 화면 밖에 세워 둔 " +
            "그림이 그대로 남는다. 저장 값과 화면이 따로 논다");
    }

    check("짝규칙", (OS.match(/useFullScreenArea\(\)/g) || []).length >= 4,
        "useFullScreenArea() 를 쓰는 창이 모자란다 - 편집 레이어와 통과 창 둘이 모두 " +
        "상태바 자리까지 써야 한다. 한 곳만 빠지면 그 창만 밀려서 두 모드가 다시 갈린다");
    // 🕳️ 구멍(펀치홀) 자리까지 창을 넓히는 한 줄. 없으면 커버 화면에서 시계 줄이 막힌다
    check("짝규칙", /LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS/.test(OS_CODE),
        "구멍(펀치홀) 자리를 쓰겠다는 표시가 없다 - 창이 구멍을 피해 아래 앉아 " +
        "시계 줄에 못 닿는다. 화면마다 구멍 자리가 달라 폰마다 다르게 보인다");
    check("짝규칙", /fitInsetsTypes = 0/.test(OS),
        "fitInsetsTypes = 0 이 사라졌다 - 창이 다시 상태바를 피해 앉는다. " +
        "그러면 메모가 시계 자리로 못 올라가고, 두 모드의 밀린 양이 달라 자리가 갈린다");

    check("짝규칙", [...OS.matchAll(/MemoTextView\(this\)/g)].length >= 2,
        "메모 창 두 곳(통과·편집) 중 한쪽이 MemoTextView 가 아니다 - 글자 효과가 반쪽만 걸린다");
    // 🔋 onDraw 안에서 setTextColor 를 부르면 invalidate 가 걸려 끝없이 다시 그린다.
    //    늘 떠 있는 오버레이라 그대로 배터리가 녹는다 (2026-08-14).
    //    (주석에서 이 이야기를 하는 것은 괜찮다 — 코드만 본다)
    const mtv = src["MemoTextView.kt"]
        .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    check("짝규칙", !/setTextColor/.test(mtv),
        "MemoTextView 가 setTextColor 를 쓴다 - 그리는 중 invalidate 로 무한 다시 그리기가 된다");

    // 💾 저장·불러오기 짝 — 한쪽에만 있는 칸은 **조용히 사라진다**.
    //    앱을 열어 봐도 티가 안 난다: 그 자리만 기본값으로 돌아가 있을 뿐이다.
    const MS = src["MemoStore.kt"];
    const saved = new Set([...MS.matchAll(/put\("(\w+)"/g)].map(m => m[1]));
    const loaded = new Set([...MS.matchAll(/o\.opt\w+\("(\w+)"/g)].map(m => m[1]));
    for (const k of saved)
        check("짝규칙", loaded.has(k), `메모 칸 "${k}" 를 저장만 하고 안 읽는다 - 껐다 켜면 사라진다`);
    for (const k of loaded)
        check("짝규칙", saved.has(k), `메모 칸 "${k}" 를 읽기만 하고 안 저장한다 - 늘 기본값이 된다`);
    // 🧨 불러오기는 **자리 순서**로 넣는다. 칸을 늘렸는데 여기를 안 늘리면
    //    그 뒤 값들이 통째로 한 칸씩 밀린다 (개수라도 세어 둔다).
    const head = MS.slice(MS.indexOf("data class Memo("), MS.indexOf("\n) {"));
    const fields = [...head.matchAll(/^\s{4}var \w+/gm)].length;
    const readIn = [...MS.matchAll(/^\s+o\.opt\w+\(/gm)].length;
    check("짝규칙", fields === readIn,
        `Memo 칸 ${fields}개인데 불러오기는 ${readIn}개 - 값이 한 칸씩 밀린다`);

    // 🧱 **안에서 만든 도우미는 쓰는 자리보다 위에 있어야 한다** (2026-08-15에 당했다).
    //    편집창(editMemo)은 한 함수 안에서 지역 함수를 줄줄이 만들어 쓴다. 칸 하나를
    //    위로 옮겼더니 도우미(thickTrack·thickParams)가 아래에 있어 컴파일이 깨졌다.
    //    거울 검사 셋은 **논리**만 보므로 이런 것을 못 잡는다 — 여기서 값싸게 막는다.
    //    ⚠️ 주석은 지우고 본다 — 주석에서 도우미 이름을 이야기하는 것은 잘못이 아니다.
    //       (자리를 그대로 두려고 같은 길이의 공백으로 바꾼다.)
    const OSC = OS.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => m.replace(/[^\n]/g, " "));
    for (const helper of ["section", "thickTrack", "thickParams", "trackDrawable"]) {
        const decl = OSC.indexOf(`fun ${helper}(`);
        const use = OSC.search(new RegExp(`(?<!fun )\\b${helper}\\(`));
        check("짝규칙", decl >= 0 && (use < 0 || decl < use),
            `${helper} 를 선언보다 먼저 쓴다 - 컴파일이 깨진다 (칸 순서를 바꿀 때 조심)`);
    }

    // 🔁 **지우고 다시 깔아도 체험이 이어지게** (2026-08-15 사용자:
    //    "깔고 지우고 다시 깔면 계속 사용할 수 있을 수도 있으니 그런 버그 잘 잡아").
    //    자동 백업이 plus.xml 을 되돌려 주는 것이 이 문제의 유일한 방어다 —
    //    설정 파일 이름을 바꾸거나 규칙에서 빠뜨리면 **조용히 무너진다.**
    {
        const back = readFileSync(new URL(
            "../project/app/src/main/res/xml/backup_rules.xml", import.meta.url), "utf8");
        const extract = readFileSync(new URL(
            "../project/app/src/main/res/xml/data_extraction_rules.xml", import.meta.url), "utf8");
        // 코드가 실제로 쓰는 설정 파일 이름 (getSharedPreferences 의 첫 인자)
        const prefName = /private const val PREF = "(\w+)"/.exec(src["Plus.kt"])?.[1];
        check("짝규칙", prefName === "plus", `Plus 의 설정 파일 이름이 "${prefName}" 로 바뀌었다 - 백업 규칙도 같이 고칠 것`);
        for (const [name, xml] of [["backup_rules", back], ["data_extraction_rules", extract]]) {
            check("짝규칙", xml.includes(`path="${prefName}.xml"`),
                `${name}.xml 이 ${prefName}.xml 을 안 담는다 - 다시 깔면 체험이 처음부터 시작된다`);
            check("짝규칙", xml.includes('path="memos.xml"'),
                `${name}.xml 이 memos.xml 을 안 담는다 - 폰을 바꾸면 메모가 사라진다`);
        }
        // 안드로이드 12+ 는 두 갈래를 따로 본다. 한쪽만 적으면 다른 쪽이 조용히 빠진다
        check("짝규칙",
            /<cloud-backup>/.test(extract) && /<device-transfer>/.test(extract),
            "data_extraction_rules 에 cloud-backup·device-transfer 둘 다 있어야 한다");
        check("짝규칙",
            /android:fullBackupContent="@xml\/backup_rules"/.test(manifest) &&
            /android:dataExtractionRules="@xml\/data_extraction_rules"/.test(manifest),
            "매니페스트가 백업 규칙 파일을 안 가리킨다 - 규칙이 있어도 안 쓰인다");
    }

    // 🔗 **효과 하나를 켰는데 다른 것이 같이 켜지면 안 된다** (2026-08-15 사용자:
    //    *"효과 하나씩 같이 켜지는 거 없는지 등 테스트해 보고 수정"*).
    //
    //    꾸미기 네 줄(움직임·효과·모양·스티커)은 각자 **자기 칸 하나만** 건드려야 한다.
    //    ⚠️ 이 규칙이 깨지면 "살랑을 골랐는데 종이 모양이 바뀌네" 같은 일이 난다.
    //
    //    🎀 2026-08-15 에 **한 벌(테마 팩)을 뺐다** (사용자: "한 벌 꾸미기 빼. 모드와
    //       겹치고 헷갈려"). 그래서 이제 **여러 칸을 한꺼번에 바꾸는 자리는 모드뿐**이다.
    {
        // decorRow(...) 의 get·set 람다 짝을 읽는다: { m.move }, { m.move = it }
        // ⚠️ set 뒤에 다른 인자가 더 올 수 있다 (스티커 줄은 iconOf 를 더 받는다) —
        //    그래서 **닫는 괄호를 요구하지 않는다.** 예전에는 `\)` 를 붙여 뒀는데,
        //    2026-08-16 에 스티커 줄에 그림 인자를 더하자 그 줄만 안 읽혀
        //    "네 줄이 아니라 세 줄"이라며 빨간불이 났다 — 규칙이 아니라 **읽는 법**의 문제였다.
        const rows = [...OS.matchAll(/Memo\.(\w+_NONE),\s*\{[^}]*\},\s*\{([^}]*)\}/g)];
        check("짝규칙", rows.length === 4,
            `꾸미기 줄이 4개가 아니라 ${rows.length}개로 읽힌다 - 검사가 헛돌 수 있다`);
        for (const [, none, setter] of rows) {
            const assigns = [...setter.matchAll(/m\.(\w+)\s*=/g)].map(x => x[1]);
            check("짝규칙", assigns.length === 1,
                `꾸미기 줄(${none})이 칸을 ${assigns.length}개 바꾼다 [${assigns}] - ` +
                `하나만 바꿔야 한다`);
        }
        /*
         * 📏 **그림 칩 크기를 정하는 자리는 하나여야 한다** (2026-08-16).
         *
         * 사용자가 폰 화면을 보내며 *"너무커 반으로 줄여"*. 칩이 화면 폭의 3분의 1이었다.
         * 크기를 `ImageView(this).apply { layoutParams = ... }` 로 정해 놨는데
         * **바로 다음 addView(view, params) 가 그걸 버렸다.** 그래서 WRAP_CONTENT 가 되고,
         * 그림은 `drawable-nodpi` 라 원본 256px 그대로 펼쳐졌다.
         *
         * 눈으로는 안 잡힌다 — 크기를 적어 둔 줄이 멀쩡히 보이기 때문이다.
         * 그래서 **apply 안에 layoutParams 가 있으면 잡는다.**
         */
        const chip = /ImageView\(this\)\.apply \{([\s\S]*?)\n {16}\} else/.exec(OS);
        check("짝규칙", !!chip, "그림 칩을 만드는 자리를 못 읽었다 - 크기 검사가 헛돈다");
        if (chip) {
            check("짝규칙", !/layoutParams\s*=/.test(chip[1]),
                "그림 칩 apply 안에 layoutParams 가 있다 - 바로 뒤 addView 가 덮어써 " +
                "원본 크기(256px)로 펼쳐진다. 크기는 addView 쪽에서만 정할 것");
        }
        check("짝규칙", /LinearLayout\.LayoutParams\(\s*if \(res != 0\) STICKER_CHIP/.test(OS),
            "그림 칩 크기(STICKER_CHIP)가 addView 에서 사라졌다 - 칩이 다시 커진다");

        // 한 벌은 되살아나면 안 된다 — 뺀 이유(모드와 겹침)가 그대로 살아 있다
        check("짝규칙", !/applyTheme|Themes\./.test(OS),
            "한 벌(테마 팩)이 되살아났다 - 모드와 겹쳐서 뺀 것이다. Plus.kt 표를 먼저 읽을 것");
    }

    // 📦 **묶음 하나로만 판다** (2026-08-15 사용자 결정: "판매는 전부 묶음이야").
    //    · 개수를 손으로 적으면 언젠가 어긋나고, 그때 파는 화면이 **거짓말하는 화면**이 된다
    //    · 그래서 개수는 **하나도 빠짐없이** 실제 목록에서 센다
    //      (2026-08-15: 모양·스티커만 `5` 라고 손으로 적혀 있었는데 그날 둘 다 열이 됐다)
    const PL = src["Plus.kt"];
    check("짝규칙", /Fonts\.faces\.count \{ it\.plus \}/.test(PL),
        "묶음의 글꼴 개수를 실제 목록에서 안 센다 - 파는 화면의 숫자가 언젠가 거짓말을 한다");
    /*
     * 🎚️ **통과 선명도의 기본값은 안전선 아래여야 한다** (2026-08-16).
     *
     * 사람이 직접 올릴 수 있게 열었지만(사용자: *"반투명 포기하고 직접 조절하게"*),
     * **기본값은 통과가 살아 있는 값**이어야 한다. 이 앱을 처음 켠 사람은
     * 아무것도 안 고른 상태이고, 그 상태에서 아래 앱이 안 눌리면 앱이 고장 난 것으로
     * 보인다 — 무엇을 맞바꾼 건지 알 길이 없기 때문이다.
     */
    {
        const safe = /private val SAFE_ALPHA = ([\d.]+)f/.exec(OS);
        const def = /private val PASS_ALPHA = ([\d.]+)f/.exec(OS);
        check("짝규칙", !!safe && !!def, "통과 선명도 기본값/안전선을 못 읽었다 - 검사가 헛돈다");
        if (safe && def) {
            check("짝규칙", Number(def[1]) <= Number(safe[1]),
                `통과 선명도 기본값(${def[1]})이 안전선(${safe[1]})을 넘는다 - 처음 켠 사람이 아래 앱을 못 누른다`);
        }
        // 안전선을 넘으면 **묶지 않아야** 화면 폭 전체가 막히는 것을 면한다
        check("짝규칙", /val tight = passA > SAFE_ALPHA/.test(OS) && /!tight && j \+ 1/.test(OS),
            "선명도가 안전선을 넘어도 메모를 묶고 있다 - 화면 폭 전체가 띠로 막힌다");
    }

    /*
     * ✨ **흔들리는 메모는 창 밖으로 나간다 — 자를 자리를 다 꺼 뒀나** (2026-08-16).
     *
     * 살랑은 뷰를 ±3° 돌리고 숨쉬기는 4% 키우는데, 창은 **돌리기 전 크기**다.
     * 넘치는 귀퉁이를 안드로이드가 잘라 버린다 (사용자: *"흔들릴때 잘림"*).
     * 창을 넓히는 것만으로는 부족하다 — 틀(FrameLayout)이 **또 한 번** 자른다.
     * 셋을 다 해야 안 잘린다: 창 넓히기 · clipChildren=false · clipToPadding=false.
     *
     * ⚠️ 그리는 코드를 아무리 봐도 안 보이는 부류다. 잘리는 곳이 **창의 끝**이라
     *    모양 쪽을 손보면 헛수고한다. 그래서 기계가 지킨다.
     */
    {
        check("짝규칙", /movePadPx\(/.test(OS) && /moveNeedsRoom\(/.test(OS),
            "흔들림 여유(movePadPx)가 사라졌다 - 흔들리면 메모 귀퉁이가 잘린다");
        // 자르는 자리가 **셋**이다: 편집 층 · 통과 묶음 틀 · 확인 메모 틀.
        // 하나만 빠져도 그 경로에서만 잘린다 — 그래서 개수로 못 박는다.
        check("짝규칙", (OS.match(/clipChildren = false/g) || []).length >= 3,
            "clipChildren=false 가 모자란다 - 틀이 흔들리는 메모를 자른다 (편집 층·통과 묶음·확인 메모 셋)");
        check("짝규칙", (OS.match(/clipToPadding = false/g) || []).length >= 3,
            "clipToPadding=false 가 모자란다 - 넓혀 둔 여백 안에서 또 잘린다");
        // 넓힌 만큼 **물러나야** 자리가 안 밀린다. 딱 맞는 창(tight)이 생기면서
        // x 셈이 삼항식으로 바뀌었으므로 "- pad 로 끝나는가"만 본다.
        // ⚠️ 2026-08-21에 `layerOffsetX` 를 지우면서 이 그물이 빨간불을 냈다 — **잘 문 것이다.**
        //    그 항이 사라진 것이지 "물러나기"가 사라진 게 아니므로 이름만 뺀다.
        check("짝규칙", /layerW \+ pad \* 2/.test(OS) && /x = .*\) - pad/.test(OS),
            "창을 넓히고 그만큼 물러나지 않으면 메모가 통째로 밀린다 - 편집과 자리가 어긋난다");
        check("짝규칙", /y = top - pad/.test(OS),
            "세로도 물러나야 한다 - 위쪽 여백만큼 메모가 아래로 밀린다");
    }

    /*
     * 🔠 **어떤 모드도 기본 크기보다 작으면 안 된다** (2026-08-16).
     *
     * 셋 다 작았다 — 큰글씨 48 · 형광 26 · 파스텔 21 인데 새 메모 기본은 **50**.
     * 어느 모드를 눌러도 글씨가 줄었고, 특히 *'큰글씨'를 누르면 오히려 작아졌다.*
     * 슬라이더 위 끝이 70 이던 시절 값이 그대로 남아, 기본을 50 으로 올릴 때
     * **같이 안 올라온 것**이다.
     *
     * ⚠️ 화면을 봐도 티가 안 난다 — 색·테두리·바탕이 같이 바뀌니 '뭔가 달라졌다'로
     *    넘어간다. 숫자를 나란히 놓아야 보인다. 그래서 기계가 본다.
     *    (사용자: *"모드에서 작았어. 전부 테스트해. 기본 맞춰."*)
     */
    {
        const def = /var textSize: Float = (\d+(?:\.\d+)?)f/.exec(src["MemoStore.kt"]);
        const rows = [...OS.matchAll(/Preset\("(\w+)",[^)]*?,\s*(\d+(?:\.\d+)?)f,/g)];
        check("짝규칙", !!def, "기본 글자 크기를 못 읽었다 - 검사가 헛돈다");
        check("짝규칙", rows.length >= 3, "모드(프리셋) 크기를 못 읽었다 - 검사가 헛돈다");
        if (def) {
            for (const [, key, size] of rows) {
                check("짝규칙", Number(size) >= Number(def[1]),
                    `모드 ${key}(${size})가 기본 크기(${def[1]})보다 작다 - 누르면 글씨가 되레 작아진다`);
            }
        }
        // 큰글씨는 '같다'로는 부족하다 — 이름이 **더 크다**고 약속한다
        const big = rows.find(r => r[1] === "preset_big");
        if (def && big) {
            check("짝규칙", Number(big[2]) > Number(def[1]),
                `큰글씨(${big[2]})가 기본(${def[1]})보다 크지 않다 - 이름이 하는 약속을 못 지킨다`);
        }
    }

    // 🖊️ **메모지는 전부 우리가 그린다** (2026-08-16). 그림 파일로 따 쓰던 것을
    //    되물렸다 — 래스터 가장자리는 다듬어도 자국이 남고, 늘이면 같이 늘어난다.
    //    (사용자: "테두리를 깔끔히 따든 새로 그리든 해야지" / "전부 다")
    //    ⚠️ 다시 그림으로 가고 싶어지면 **이 줄을 먼저 읽을 것.** 되돌린 이유가 있다.
    //    (2026-08-18: 예전에는 늘 null 을 돌려주는 `nameOf` 가 남아 있는지로 쟀는데,
    //     아무도 안 부르는 죽은 함수라 지웠다. 이제 **진짜 조건**을 잰다 —
    //     메모지 쪽이 그림 자원을 아예 안 쓰고, 그리기는 MemoShape 가 맡는가.)
    {
        const PS = src["PaperShape.kt"];
        check("짝규칙", !/R\.drawable|BitmapFactory|setImageResource/.test(PS),
            "메모지가 다시 그림 파일을 쓴다 - 래스터 자국 때문에 되물린 것이다");
        check("짝규칙", /MemoShape\(/.test(src["OverlayService.kt"]),
            "메모지를 MemoShape 로 안 그린다 - 그림 파일로 되돌아간 것이다");
        // 모양마다 색이 있어야 한다 — 없으면 화면에서 종이가 통째로 안 보인다
        const kinds = [...src["MemoStore.kt"].matchAll(/(SHAPE_\w+) to "shape_/g)].map(m => m[1]);
        const colored = new Set([...PS.matchAll(/Memo\.(SHAPE_\w+) ->/g)].map(m => m[1]));
        for (const k of kinds) {
            if (["SHAPE_HEART", "SHAPE_TICKET", "SHAPE_DOUBLE", "SHAPE_CORNER",
                 "SHAPE_UNDER"].includes(k)) continue;   // 선만 두르는 것들은 색이 없어도 된다
            check("짝규칙", colored.has(k),
                `메모지 ${k} 에 종이 색이 없다 - 화면에서 속이 통째로 안 보인다`);
        }
    }

    // 🖼️ **스티커는 그림 파일과 짝이다** (2026-08-15, Path 에서 그림으로 갈아 끼우며).
    //    갈래를 늘리고 그림을 안 넣으면 **빌드는 통과하고 화면에서만 조용히 사라진다.**
    //    (오타 난 글꼴 이름이 조용히 안 오던 것과 똑같은 부류다.)
    {
        const ST = src["Stickers.kt"];
        const kinds = [...src["MemoStore.kt"].matchAll(/(STICKER_\w+) to "sticker_/g)]
            .map(m => m[1]);
        check("짝규칙", kinds.length > 0, "스티커 목록을 못 읽었다 - 검사가 헛돌 수 있다");
        const dir = "../project/app/src/main/res/drawable-nodpi";
        for (const k of kinds) {
            const line = new RegExp(`Memo\\.${k} -> R\\.drawable\\.(\\w+)`).exec(ST);
            check("짝규칙", !!line,
                `스티커 ${k} 에 그림이 안 물려 있다 - 화면에서 조용히 사라진다`);
            if (!line) continue;
            const file = new URL(`${dir}/${line[1]}.webp`, import.meta.url);
            check("짝규칙", existsSync(file),
                `스티커 ${k} 가 가리키는 ${line[1]}.webp 가 없다 - 그림이 안 뜬다`);
        }
        // 손으로 그리던 시절의 잔재가 남아 있으면 안 된다 — 둘이 섞이면 어느 쪽이
        // 그려지는지 알 수 없게 된다
        check("짝규칙", !/fun (heart|star|crown|butterfly|paw|clover)\(/.test(ST),
            "Stickers 에 직접 그리던 코드가 남아 있다 - 그림 파일과 섞이면 안 된다");
    }

    for (const reg of ["SHAPES", "STICKERS", "MOVES", "FXS"]) {
        check("짝규칙", new RegExp(`Memo\\.${reg}\\.size`).test(PL),
            `묶음이 Memo.${reg}.size 를 안 쓴다 - 손으로 적은 숫자는 언젠가 어긋난다`);
        // 목록은 Memo 한 곳에만 있어야 한다. 화면이 자기 목록을 따로 적으면 다시 갈라진다
        check("짝규칙", new RegExp(`Memo\\.${reg}[,)]`).test(OS),
            `편집창이 Memo.${reg} 를 안 쓴다 - 목록이 두 군데가 되면 파는 화면과 어긋난다`);
    }
    //    · 금지어(후원·기부·응원·커피 한 잔)는 파는 화면에 못 들어간다 — 한국엔 팁 문화가 없다
    const sellText = src["Lang.kt"]
        .split("\n").filter(l => /plus_|theme_|sticker_|shape_/.test(l)).join("\n");
    for (const w of ["후원", "기부", "커피 한 잔", "응원해"]) {
        check("짝규칙", !sellText.includes(w),
            `파는 문구에 금지어 "${w}" 가 들어갔다 - Plus 의 파는 방식 규칙 위반`);
    }
    //    · 겁주기("곧 잠깁니다")도 안 쓴다 — 남은 날은 사실만 적는다
    check("짝규칙", !/곧 잠깁|곧 만료|서둘/.test(sellText),
        "파는 문구가 겁을 준다 - 남은 날은 사실만 적는다");

    // 손잡이가 생긴 만큼 문은 계속 잠겨 있어야 한다 — adb 만 부를 수 있는 이유가 exported=false 다
    check("짝규칙",
        /android:name="\.OverlayService"[\s\S]{0,120}?android:exported="false"/.test(manifest),
        "OverlayService 가 exported=false 가 아니다 - 다른 앱이 TEST_TOGGLE 로 모드를 바꿀 수 있게 된다");
}

// ═══ ⑥ 버전 표기 — 코드가 아니라 사람 실수 지점 ═══════════════════
// build.gradle 의 versionName 이 올라가는지는 릴리스 때 사람이 보지만,
// 최소한 파일이 존재하고 versionCode/Name 이 붙어 있는지는 기계가 본다.
{
    const gradle = readFileSync(new URL(
        "../project/app/build.gradle", import.meta.url), "utf8");
    // 이 프로젝트는 -PversionCode=3 처럼 밖에서 넘기는 방식이다 — 그 장치가 살아 있는지 본다
    check("버전", /findProperty\('versionCode'\)/.test(gradle) &&
        /versionCode versionCodeProp/.test(gradle) && /versionName versionNameProp/.test(gradle),
        "build.gradle 의 versionCode 전달 장치(-PversionCode)가 사라졌다 - 스토어 업로드가 거부된다");
}

/*
 * 🕶️ **apply 안에서 쓰는 속성 이름을 지역 변수로 쓰지 않았나** (2026-08-16 에 데였다).
 *
 * 코틀린은 `X(...).apply { alpha = ... }` 안에서 **지역 변수를 먼저 찾는다.**
 * 그래서 같은 함수 위쪽에 `val alpha = ...` 가 있으면, 창의 속성이 아니라
 * 그 val 에 값을 넣는 꼴이 되어 **'val cannot be reassigned' 로 빌드가 깨진다.**
 *
 * 🚨 이걸 넣는 까닭: 이 실수로 **커밋 셋이 내리 빨간 채로 지나갔다.**
 *    검사들은 전부 통과했다 — 여기서는 코틀린을 컴파일할 수 없으니
 *    "검사 통과 = 빌드 됨"이 아니었다. 컴파일러가 볼 수 있는 것을
 *    다 흉내 낼 수는 없지만, **이 부류 하나는 글자만 봐도 잡힌다.**
 *
 * 보는 법: `.apply {` 부터 짝이 맞는 `}` 까지를 잘라, 그 안에서 `이름 = ` 로
 * 값을 넣는 이름들을 모은다. 같은 함수(들여쓰기가 더 얕은 `fun` 부터) 안에서
 * **그 이름을 val 로 먼저 선언했으면** 잡는다. var 는 넣을 수 있으니 놔둔다.
 */
{
    for (const [name, text] of Object.entries(src)) {
        const lines = text.split("\n");
        let funAt = -1, funIndent = 0;          // 지금 보고 있는 함수의 시작 줄
        const valAt = new Map();                // 이름 → 선언된 줄 (지금 함수 안)
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const indent = line.length - line.trimStart().length;
            if (/^\s*(private |internal |public )?(inline )?fun /.test(line) &&
                (funAt < 0 || indent <= funIndent)) {
                funAt = i; funIndent = indent; valAt.clear();
            }
            const dec = /^\s*val ([A-Za-z_]\w*)\s*=/.exec(line);
            if (dec && funAt >= 0) valAt.set(dec[1], i + 1);
            if (!/\.apply\s*\{/.test(line) || valAt.size === 0) continue;

            // apply 블록의 끝을 중괄호 세기로 찾는다 (문자열·주석까지는 안 본다 —
            // 이 소스에는 중괄호가 든 문자열이 없고, 있으면 헛경보가 나므로 그때 손본다)
            let depth = 0, end = i;
            for (let j = i; j < lines.length; j++) {
                for (const c of lines[j]) { if (c === "{") depth++; else if (c === "}") depth--; }
                if (depth <= 0) { end = j; break; }
            }
            for (let j = i + 1; j <= end; j++) {
                const set = /^\s*([A-Za-z_]\w*)\s*=[^=]/.exec(lines[j]);
                if (!set || !valAt.has(set[1])) continue;
                check("그림자", false,
                    `${name}:${j + 1} apply 안 '${set[1]} =' 가 ` +
                    `${valAt.get(set[1])}줄의 지역 val 을 가리킨다 - 'val cannot be reassigned' 로 빌드가 깨진다`);
            }
        }
        check("그림자", true, "");   // 파일마다 한 번은 셌다고 남긴다
    }
}

/*
 * 📣 **광고를 넣는 날 같이 고쳐야 할 것들** (2026-08-17).
 *
 * 사용자: *"전환 안 돼서 수익이 없으면 배너 광고까지는 가야 하는 게 현실 같다."*
 * 그럴 수 있다. 그런데 광고 SDK 를 넣는 순간 **여섯 자리가 한꺼번에 거짓말이 된다** —
 * 스토어 설명 셋, 홍보 사이트 둘, 앱 안 문구 하나가 *"광고 없음 · 수집하는 데이터 없음
 * · 인터넷 권한 없음"* 이라고 말하고 있다.
 *
 * 🚨 **이건 별점 문제가 아니라 정지 사유다.** 구글은 데이터 보안 신고와 실제 동작이
 *    다르면 앱을 내린다. 그런데 SDK 를 넣는 사람은 **코드만 보고 있어서** 스토어 글이
 *    뭐라 적혀 있는지 그 순간 기억하지 못한다.
 *
 * → 그래서 기계가 붙잡는다. `build.gradle` 에 광고 SDK 가 보이면 그때부터
 *   ① 인터넷 권한이 있는지 ② "광고 없음" 문구가 지워졌는지를 **강제**한다.
 *   광고가 없는 지금은 아무것도 요구하지 않는다 — 지금은 저 문구가 **사실**이기 때문이다.
 *
 * ⚠️ 이 검사를 지우고 광고를 넣지 말 것. 지우는 순간 위 여섯 자리가 조용히 거짓이 된다.
 */
{
    const gradle = readFileSync(new URL(
        "../project/app/build.gradle", import.meta.url), "utf8");
    const manifest2 = readFileSync(new URL(
        "../project/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
    const store = readFileSync(new URL(
        "../store_assets/스토어_등록정보.md", import.meta.url), "utf8");

    // 광고 SDK 를 알아보는 표: 애드몹·유니티애즈·앱러빈 등이 다 여기 걸린다
    const hasAdSdk = /play-services-ads|admob|applovin|unity-ads|ironsource|adfit/i.test(gradle);
    const hasInternet = /android\.permission\.INTERNET/.test(manifest2);
    /*
     * 🚨 **"광고 없음"을 다시 적지 못하게 막는다** (2026-08-17 사용자:
     *    *"광고 언급을 빼. 그럼 문제없어."*).
     *
     * 문구는 오늘 여덟 자리에서 뺐다. 그런데 스토어 글은 **사람이 손으로 고치는 곳**이라,
     * 나중에 누가 "광고도 없는데 왜 안 적지?" 하며 다시 넣기 쉽다.
     * 그 한 줄이 **배너를 넣을 길을 도로 막는다** — 그때는 이미 쓰는 사람이 있어
     * 빼는 것이 "원래 없던 걸 넣었다"가 된다.
     *
     * ⚠️ **모양이 하나가 아니다.** 오늘 실제로 나온 것만 네 가지였다:
     *    "광고 없음" · "광고가 없습니다" · "광고 없이 평생 무료" · "with no ads".
     *    ✔·· 로 시작하는 줄만 보다가 **"기본 기능은 광고 없이…"(문장 한가운데) 둘을
     *    놓쳤다.** 그래서 줄머리로 가르지 않고 **'광고 + 없/no ads' 자체**를 잡는다.
     *
     * ⚠️ 다만 **기록**까지 잡으면 이유를 못 적게 된다. 두 가지를 넘긴다:
     *    ① "뺐다"·"빼"가 든 줄 — 왜 뺐는지 적어 둔 설명.
     *    ② `>` 로 시작하는 인용 줄 — **사용자가 그때 한 말을 그대로 옮긴 기록**이다
     *       (2026-08-15 *"기본 기능도 광고 없이 평생 무료"*). 이건 손님에게 보여 주는
     *       글이 아니라 **왜 이 순서로 썼는지**를 남긴 것이라, 고치면 기록이 거짓이 된다.
     */
    /*
     * 🚨 **2026-08-21에 그물을 넓혔다 — "수집하는 데이터 없음"까지 같이 본다.**
     *
     *    사용자: *"광고없는 은 빼. 수익을 내야 하니 귀퉁이 배너 정도는 필요.
     *             회원 확보 후이긴 하지만 **중간에 말 바꿀 수 없으니**."*
     *
     *    8/17에 "광고 없음"만 빼고 **"수집하는 데이터 없음"은 남겨 뒀다.** 그런데 배너를
     *    넣는 날 광고 SDK 가 **광고 ID** 를 가져가므로 그 줄도 그날 같이 거짓이 된다.
     *    즉 문을 하나 열어 놓고 **바로 옆 자물쇠는 그대로 채워 둔 셈**이었고,
     *    이 검사가 초록불이라 아무도 못 봤다.
     *
     *    ⚠️ **그물을 새로 만들지 않고 넓혔다.** 이 앱은 잣대가 둘로 갈려 반쪽만 적용된
     *       사고를 이미 겪었다(유튜브 상호 확인). 여기서도 같은 실수를 하지 않는다.
     *    ✅ **"메모는 폰 안에만"** 은 얼마든지 적어도 된다 — 광고 SDK 가 가져가는 건
     *       광고 ID 지 **메모 글자가 아니다.** 그 줄은 배너를 넣어도 안 깨진다.
     */
    const adPromise = (src) => src.split("\n").some((line) =>
        /광고.{0,4}없|no ads|without ads|수집하는 데이터\s*없|수집\s*없음|데이터를 (모으지|수집하지) 않|nothing collected|no data collect/i.test(line) &&
        !/^\s*>/.test(line) &&
        !/뺐다|빼|안 적|다시 적|지울|지워|거짓/.test(line));

    // 언제나: 홍보 글에 "광고 없음"을 **다시 적지 않는다** (위 설명 참고)
    check("광고", !adPromise(store),
        "스토어 설명에 '광고 없음/광고 없이'가 다시 들어왔다 - 2026-08-17 에 일부러 뺀 문구다. " +
        "지금 적어 두면 나중에 배너를 넣을 때 그것을 빼는 일이 '약속을 깬 것'이 된다");

    /*
     * 앱 안 문구(Lang.kt)도 같이 본다. 여기 한 줄은 **14개 언어가 한 덩어리**라
     * 한국어만 고치고 영어를 놓치기가 쉽다 — 실제로 `plus_forever` 가 그랬다.
     * 그래서 한국어(광고)와 영어(no ads) 둘 다 잡는다.
     */
    const langLines = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/Lang.kt", import.meta.url), "utf8")
        // 설명(주석)은 뺀다 — 뺀 이유를 적어 두는 자리다
        .split("\n").filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l)).join("\n");
    check("광고", !adPromise(langLines),
        "앱 안 문구(Lang.kt)에 '광고 없음' 약속이 다시 들어왔다 - " +
        "14개 언어가 한 덩어리라 한 언어만 남아도 걸린다");

    // 홍보 사이트도 같은 잣대로 (사람이 손으로 고치는 세 번째 자리)
    const promo = readFileSync(new URL(
        "../store_assets/promo-site/index.html", import.meta.url), "utf8");
    check("광고", !adPromise(promo),
        "홍보 사이트에 '광고 없음'이 다시 들어왔다 - 스토어와 같은 이유로 뺀 문구다");

    /*
     * 🚨 **"인터넷 권한 없음"을 다시 적지 못하게 막는다** (2026-08-19).
     *
     * 이 약속은 2026-08-19까지 스토어 2 · 홍보 사이트 1 · 앱 화면 1(14개 언어)에 적혀 있었다.
     * 그런데 그날 **만들어진 APK 를 열어 보니** 우리가 안 쓴 권한 둘이 들어 있었다 —
     * `INTERNET` · `ACCESS_NETWORK_STATE`. **결제 라이브러리(Play Billing)** 가 얹은 것이다.
     *
     * 우리 매니페스트에는 없다. 그래서 **소스만 보는 검사로는 영영 못 잡는다** —
     * 실제로 8/16에 결제를 붙인 뒤 사흘 동안 아무도 몰랐다. 플레이는 합쳐진 목록을
     * 손님에게 그대로 보여 주므로, 그 사이 **화면에 적힌 말과 플레이 목록이 어긋나 있었다.**
     *
     * → 문구는 "우리 서버가 없습니다"로 바꿨다(사실이다. 우리 서버가 없다).
     *   여기서는 **그 옛 문구가 되살아나는 것**을 막는다. 결제를 빼지 않는 한 다시는 사실이 아니다.
     * ⚠️ 결과물 쪽 확인은 APK 워크플로가 한다 — 권한 목록을 aapt2 로 세어 **모르는 권한**이
     *   새로 끼어들면 빨간불을 낸다. 소스(여기)와 결과물(거기) 둘 다 봐야 이 사고가 막힌다.
     */
    // ⚠️ **모양이 하나가 아니다** (2026-08-19에 하나를 놓쳤다).
    //    "인터넷 권한 없음"만 잡다가 **"인터넷에 연결하지 않습니다"** 를 못 봤다 —
    //    같은 거짓인데 표현이 달라서 그물을 빠져나갔다. 뜻으로 잡는다.
    const netPromise = (src) => src.split("\n").some((line) =>
        /인터넷 권한.{0,4}없|no internet permission|인터넷 권한 자체가 없|인터넷에 (연결|접속)하지 않|네트워크를 (쓰지|사용하지) 않|인터넷을 (쓰지|사용하지) 않/i.test(line) &&
        !/^\s*(\*|\/\/|>)/.test(line) &&
        !/뺐다|빼|안 적|다시 적|막는다|되살/.test(line));

    check("약속", !netPromise(store),
        "스토어 글에 '인터넷 권한 없음'이 다시 들어왔다 - 결제 라이브러리가 INTERNET 을 얹어서 " +
        "2026-08-19부터 사실이 아니다. '인터넷은 결제·글꼴에만'처럼 **어디에 쓰는지**를 적을 것");
    check("약속", !netPromise(promo),
        "홍보 사이트에 '인터넷 권한 없음'이 다시 들어왔다 - 스토어와 같은 이유다");


    if (!hasAdSdk) {
        // 광고가 없는 지금은 **반대로** 못 박는다: 우리 매니페스트에 인터넷 권한을 적을 일이 없다.
        // (라이브러리가 얹는 것과 **우리가 적는 것**은 다른 이야기다 — 여기서 보는 건 우리 매니페스트다.)
        check("광고", !hasInternet,
            "광고 SDK 도 없는데 우리 매니페스트에 인터넷 권한을 적었다 - 쓰지 않는 권한이다");
    } else {
        check("광고", hasInternet,
            "광고 SDK 는 넣었는데 인터넷 권한이 없다 - 광고가 안 뜬다");
        // ⚠️ 광고를 넣으면 **인터넷 권한·수집 없음**도 같이 거짓이 된다.
        //    그 둘은 아직 사실이라 지금은 안 건드린다 — 넣는 날 함께 뺄 것(Ads.kt).
        check("광고", !/인터넷 권한 없음|인터넷 권한 자체가 없/.test(store),
            "광고를 넣고도 스토어가 아직 '인터넷 권한 없음'이라고 말한다 - " +
            "데이터 보안 신고와 어긋나면 정지 사유다. 스토어 2 · 홍보 사이트 2 · Lang 1 을 고칠 것");
    }
}

/*
 * ⏳ **체험 기간이 코드와 스토어에서 갈리지 않게** (2026-08-17).
 *
 * 그날 [Plus.TRIAL_DAYS] 를 60 → 30 으로 줄였다(값을 3,000 → 1,000원으로 내리면서).
 * 앱 화면은 `%d` 라 저절로 따라오는데 **스토어 글은 사람이 손으로 적는다** —
 * 네 자리에 "60일"이 박혀 있었다.
 *
 * 🚨 이게 갈리면 **스토어가 60일이라 해 놓고 앱이 30일에 잠근다.** 환불과 별점 1개다.
 *    게다가 눈으로는 절대 안 잡힌다 — 코드를 고친 사람은 스토어 글을 안 열어 본다.
 *
 * ⚠️ 인용(`>` 로 시작하는 줄)은 뺀다. 2026-08-15 에 사용자가 한 말이 그대로 적혀
 *    있는데, 그건 **그때의 기록**이라 고치면 기록이 거짓이 된다.
 */
{
    const plusSrc = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/Plus.kt", import.meta.url), "utf8");
    const store = readFileSync(new URL(
        "../store_assets/스토어_등록정보.md", import.meta.url), "utf8");

    const m = plusSrc.match(/const val TRIAL_DAYS\s*=\s*(\d+)/);
    check("체험", m, "Plus.kt 에서 TRIAL_DAYS 를 못 찾았다 - 검사가 헛돌고 있다");
    if (m) {
        const days = m[1];
        // 스토어 글에 적힌 "○○일" 가운데 체험을 말하는 것만 고른다.
        const wrong = store.split("\n")
            .filter((l) => !/^\s*>/.test(l))               // 인용(기록)은 뺀다
            .filter((l) => /(\d+)일(간|\s*무료|\s*뒤부터)/.test(l))
            .filter((l) => !new RegExp(`${days}일`).test(l));
        check("체험", wrong.length === 0,
            `스토어 설명의 체험 기간이 코드(TRIAL_DAYS=${days}일)와 다르다: ` +
            wrong.map((l) => `"${l.trim().slice(0, 50)}"`).join(" / "));
    }
}

/*
 * 🧹 **아무도 안 부르는 Lang 키를 잡는다** (2026-08-18 마무리 점검).
 *
 * 훑어보니 **13개가 죽어 있었다** — 예전에 뺀 모드(preset_hand·preset_sharp),
 * 뺀 모양(shape_heart), 갈아치운 문구(plus_60_title·plus_forever·plus_trial_over)…
 * 하나가 14개 언어를 달고 있으니 **182줄이 유령으로 남아 있었다.**
 *
 * 죽은 문구가 왜 나쁜가: 오늘 실제로 **plus_forever 를 고치느라 시간을 썼다.**
 * 화면에 안 뜨는 줄인 줄 모르고 14개 언어를 손봤다. 있으면 손대게 된다.
 *
 * ⚠️ **키를 이어 붙여 부르는 자리가 있다** — `Lang.s(ctx, "font_group_" + …)`.
 *    그런 것은 통째로 검색해도 안 잡히므로 **앞머리를 적어 둔다.**
 *    새로 그런 자리를 만들면 여기에 앞머리를 한 줄 더할 것.
 */
{
    const dyn = ["font_group_"];   // 이어 붙여 부르는 키의 앞머리
    const langSrc2 = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/Lang.kt", import.meta.url), "utf8");
    const keys = [...langSrc2.matchAll(/"([a-z0-9_]+)" to mapOf\(/g)].map((m) => m[1]);
    let others = "";
    for (const f of readdirSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/", import.meta.url))) {
        if (f.endsWith(".kt") && f !== "Lang.kt") {
            others += readFileSync(new URL(
                `../project/app/src/main/java/com/pyoseongo/memozzang/${f}`, import.meta.url), "utf8");
        }
    }
    const dead = keys.filter((k) =>
        !others.includes(`"${k}"`) && !dyn.some((d) => k.startsWith(d)));
    check("죽은문구", dead.length === 0,
        `아무도 안 부르는 Lang 키 ${dead.length}개: ${dead.join(", ")} ` +
        `(정말 쓰는데 걸렸다면 이어 붙여 부르는 것이다 - 위 dyn 에 앞머리를 더할 것)`);
}

// ── 결과 ──
console.log(`\n일관성 검사(매니페스트·Lang키·중복·14개 언어·짝규칙·버전·그림자) — 검사 ${total}개`);
if (failed === 0) {
    console.log("✅ 전부 통과");
} else {
    console.log(`❌ ${failed}개 실패:`);
    failures.forEach((f) => console.log("  " + f));
    process.exit(1);
}
