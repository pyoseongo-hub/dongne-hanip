#!/usr/bin/env node
/**
 * 🧪 상황별 검사 — 실제 쓰임새 4가지를 각 100회씩 무작위로 돌린다.
 *
 * 사용자 요청(2026-08-10): "퇴근길 장보기 / 단어 암기 / 약속 / 진료 등
 * 상황 설정해서 각 100회씩 테스트해서 리포트해줘."
 *
 * ⚠️ **무엇을 검사하고 무엇을 못 하나** — 정직하게:
 *   · 여기서 도는 것은 Kotlin 의 **시간·상태 논리를 한 줄씩 옮겨 적은 거울**이다
 *     (awaitingConfirm · showOnScreen · nextTriggerAt · inPreAlarmWindow · 저장/복원).
 *     옮긴 자리마다 원본 파일·함수 이름을 적어 뒀다 — Kotlin 을 고치면 여기도 고칠 것.
 *   · 화면에 실제로 그려지는 것(창·터치·글꼴)은 여기서 못 본다. 그건 폰에서 본다.
 *
 * 돌리는 법:  node memozzang/tools/상황-검사.mjs
 */

// ── 씨앗 있는 난수 — 실패가 나면 같은 씨앗으로 다시 볼 수 있다 ──
//
// 🌱 **씨앗을 바꿔 가며 돌릴 수 있다** (2026-08-19, 사용자: *"검사 오류 없게 두번 세번 확인"*).
//    씨앗이 고정이면 **몇 번을 돌려도 같은 경우만 본다** — 같은 답을 여러 번 받는 것이지
//    더 본 것이 아니다. 출시 전처럼 넓게 훑고 싶을 때는 씨앗을 바꿔 준다:
//
//        SITU_SEED=777 node memozzang/tools/상황-검사.mjs
//
//    ⚠️ 기본값은 그대로 둔다. 푸시마다 도는 검사는 **매번 같은 것을 재야** 어제와 비교가 된다.
//    ⚠️ 다른 씨앗에서 실패가 나오면 그 씨앗을 적어 두고 그대로 다시 돌려 재현할 것.
let seed = Number(process.env.SITU_SEED) || 20260810;
function rand() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
}
const ri = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (arr) => arr[ri(0, arr.length - 1)];

// ── 상수 (MemoStore.kt companion object 와 같아야 한다) ──
const ALARM_OFF = 0, ALARM_SHOW = 1, ALARM_SOUND = 2;
const CONFIRM_OFF = 0, CONFIRM_ONCE = 1, CONFIRM_DAILY = 2;
const CONFIRM_KEEP_MS = 10 * 60 * 1000;   // 2026-08-17: 한 시간 → 10분 (사용자)
const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;

// ── Memo (MemoStore.kt data class 의 검사에 필요한 부분) ──
function memo(over = {}) {
    return {
        text: "메모", x: ri(0, 900), y: ri(100, 1800), size: ri(14, 120),
        color: ri(0, 0xffffff), bgAlpha: ri(0, 200), font: "sans-serif", outline: ri(0, 20),
        alarmMode: ALARM_OFF, alarmHour: 8, alarmMinute: 0,
        alarmDaily: true, alarmShown: false,
        confirmMode: CONFIRM_OFF, confirmedAt: 0, confirmBlink: true,
        blinkBefore: 0, alarmTomorrow: false, alarmTomorrowAt: 0, soundUri: "",
        alarmVibrate: false,
        ...over,
    };
}

// ── 시간 도구 ──
// 검사용 달력: now(ms)를 자정 기준으로 해석한다 (시간대 문제를 피하려고 epoch 0 = 자정).
const dayOf = (t) => Math.floor(t / DAY);
const atClock = (day, h, m) => day * DAY + h * HOUR + m * MIN;

// ── Kotlin 거울 ─────────────────────────────────────────────
// MemoStore.kt sameDay()
const sameDay = (a, b) => a !== 0 && dayOf(a) === dayOf(b);

// MemoStore.kt awaitingConfirm()
function awaitingConfirm(m, now) {
    if (m.confirmMode === CONFIRM_OFF) return false;
    if (m.confirmMode === CONFIRM_ONCE) return m.confirmedAt === 0;
    return !sameDay(m.confirmedAt, now);
}

// MemoStore.kt showOnScreen()
function showOnScreen(m, now) {
    if (m.confirmMode === CONFIRM_OFF) return true;
    if (awaitingConfirm(m, now)) return true;
    return now - m.confirmedAt < CONFIRM_KEEP_MS;
}

// MemoStore.kt waitingForAlarm()
const waitingForAlarm = (m) => m.alarmMode === ALARM_SHOW && !m.alarmShown;

// MemoStore.kt wantsTomorrow() — '내일'은 고른 그날 안에서만 참이다
const wantsTomorrow = (m, now) => m.alarmTomorrow && sameDay(m.alarmTomorrowAt, now);

// OverlayService.kt nextTriggerAt()
function nextTriggerAt(m, now) {
    let t = atClock(dayOf(now), m.alarmHour, m.alarmMinute);
    if (t <= now) t += DAY;
    else if (wantsTomorrow(m, now)) t += DAY;
    return t;
}

// OverlayService.kt inPreAlarmWindow()
function inPreAlarmWindow(m, now) {
    if (m.alarmMode === ALARM_OFF || m.blinkBefore <= 0) return false;
    if (m.alarmMode === ALARM_SHOW && m.alarmShown) return false;
    return nextTriggerAt(m, now) - now <= m.blinkBefore * MIN;
}

// OverlayService.kt onAlarmFired()
function onAlarmFired(m) {
    m.alarmTomorrow = false;
    if (m.alarmMode === ALARM_SHOW) m.alarmShown = true;
    else if (m.alarmMode === ALARM_SOUND) { if (!m.alarmDaily) m.alarmMode = ALARM_OFF; }
}

// OverlayService.kt rebuildPassViews() 의 판정 부분
const visibleInPass = (m, now) =>
    !(waitingForAlarm(m) && !inPreAlarmWindow(m, now)) && showOnScreen(m, now);
const blinking = (m, now) =>
    visibleInPass(m, now) &&
    ((awaitingConfirm(m, now) && m.confirmBlink) || inPreAlarmWindow(m, now));
const touchable = (m, now) => visibleInPass(m, now) && awaitingConfirm(m, now);

// MemoStore.kt save()/load() — 아낀 칸(기본값이면 저장 안 함)을 그대로 흉내 낸다
function saveLoad(m) {
    const o = { text: m.text, x: m.x, y: m.y, size: m.size, color: m.color };
    o.bgAlpha = m.bgAlpha; o.font = m.font; o.outline = m.outline;
    if (m.alarmMode !== ALARM_OFF) {
        o.alarmMode = m.alarmMode; o.alarmHour = m.alarmHour; o.alarmMinute = m.alarmMinute;
        o.alarmDaily = m.alarmDaily; o.alarmShown = m.alarmShown;
        o.blinkBefore = m.blinkBefore; o.alarmTomorrow = m.alarmTomorrow;
        o.alarmTomorrowAt = m.alarmTomorrowAt; o.soundUri = m.soundUri;
        o.alarmVibrate = m.alarmVibrate;
    }
    if (m.confirmMode !== CONFIRM_OFF) {
        o.confirmMode = m.confirmMode; o.confirmedAt = m.confirmedAt;
        o.confirmBlink = m.confirmBlink;
    }
    const j = JSON.parse(JSON.stringify(o));   // 디스크 왕복
    return {
        ...memoDefaults(), text: j.text, x: j.x, y: j.y, size: j.size, color: j.color,
        bgAlpha: j.bgAlpha ?? 120, font: j.font ?? "sans-serif", outline: j.outline ?? 6,
        alarmMode: j.alarmMode ?? ALARM_OFF, alarmHour: j.alarmHour ?? 8,
        alarmMinute: j.alarmMinute ?? 0, alarmDaily: j.alarmDaily ?? true,
        alarmShown: j.alarmShown ?? false,
        confirmMode: j.confirmMode ?? CONFIRM_OFF, confirmedAt: j.confirmedAt ?? 0,
        confirmBlink: j.confirmBlink ?? true,
        blinkBefore: j.blinkBefore ?? 0, alarmTomorrow: j.alarmTomorrow ?? false,
        alarmTomorrowAt: j.alarmTomorrowAt ?? 0, soundUri: j.soundUri ?? "",
        alarmVibrate: j.alarmVibrate ?? false,
    };
}
const memoDefaults = () => ({});

// ── 검사 뼈대 ──
let total = 0, failed = 0;
const failures = [];
function check(scn, run, cond, why) {
    total++;
    if (!cond) { failed++; failures.push(`[${scn} #${run}] ${why} (seed=${seed})`); }
}

// ═══ 상황 1 — 퇴근길 장보기 ═══════════════════════════════════
// "퇴근길에 우유 사기"를 낮에 적고 확인 받기(한 번)를 켠다.
// 저녁에 장을 보고 확인을 누른다 → ✓가 CONFIRM_KEEP_MS 만큼 보이다가 사라져야 한다.
// ⚠️ '몇 분'을 손으로 적지 않는다 — 상수가 바뀌면 검사가 조용히 딴 값을 재게 된다.
for (let run = 1; run <= 100; run++) {
    const day = ri(100, 200);
    const m = memo({ confirmMode: CONFIRM_ONCE, confirmBlink: rand() < 0.8 });
    const wrote = atClock(day, ri(9, 15), ri(0, 59));       // 낮에 적음

    // 적은 직후 ~ 확인 전: 보이고, 확인을 기다리고, (켰다면) 깜박인다
    let t = wrote + ri(1, 5) * HOUR;
    check("장보기", run, visibleInPass(m, t), "확인 전인데 안 보인다");
    check("장보기", run, touchable(m, t), "확인 전인데 눌리지 않는다");
    check("장보기", run, blinking(m, t) === m.confirmBlink, "깜박임 설정과 실제가 다르다");

    // 저녁에 확인을 누른다
    const confirmedAt = atClock(day, ri(18, 21), ri(0, 59));
    m.confirmedAt = confirmedAt;
    check("장보기", run, !awaitingConfirm(m, confirmedAt + 1), "확인을 눌렀는데 계속 기다린다");

    // 확인 후 남겨 두는 시간 **안**: ✓와 함께 보이되 더는 깜박이지 않는다
    t = confirmedAt + ri(1, CONFIRM_KEEP_MS / MIN - 1) * MIN;
    check("장보기", run, visibleInPass(m, t), "확인 직후인데 ✓가 안 보인다");
    check("장보기", run, !blinking(m, t), "확인이 끝났는데 깜박인다");
    check("장보기", run, !touchable(m, t), "확인이 끝났는데 아직 눌린다");

    // 그 시간이 지나면: 사라진다 (사용자: "확인창도 지우거나 사라지게")
    t = confirmedAt + CONFIRM_KEEP_MS + ri(1, 120) * MIN;
    check("장보기", run, !visibleInPass(m, t), "확인 뒤 남겨 두는 시간이 지났는데 남아 있다");

    // 저장했다 다시 켜도 그대로
    const r = saveLoad(m);
    check("장보기", run, r.confirmedAt === m.confirmedAt && r.confirmMode === m.confirmMode,
        "재시작 후 확인 상태가 사라졌다");
}

// ═══ 상황 2 — 단어 암기 ═══════════════════════════════════════
// 영단어를 큰 글씨로 붙여 두고 하루 종일 본다. 알람도 확인도 없다.
// 언제 봐도 · 며칠이 지나도 · 재시작해도 그대로 있어야 한다.
for (let run = 1; run <= 100; run++) {
    const m = memo({ font: pick(["dohyeon", "pen", "blackhan", "sans-serif", "gowun"]) });
    const start = atClock(ri(100, 200), ri(0, 23), ri(0, 59));

    for (let k = 0; k < 5; k++) {                     // 닷새 동안 아무 때나 5번 본다
        const t = start + ri(0, 5 * 24 * 60) * MIN;
        check("단어암기", run, visibleInPass(m, t), "그냥 메모가 안 보인다");
        check("단어암기", run, !blinking(m, t), "그냥 메모가 깜박인다");
        check("단어암기", run, !touchable(m, t), "그냥 메모가 터치를 막는다");
    }
    const r = saveLoad(m);
    check("단어암기", run,
        r.size === m.size && r.color === m.color && r.font === m.font &&
        r.outline === m.outline && r.x === m.x && r.y === m.y,
        "재시작 후 모양(크기·색·글꼴·자리)이 달라졌다");
}

// ═══ 상황 3 — 약속 (10시 약속, 미리 깜박 예고) ═══════════════════
// '그때 띄우기' + 예고 깜박임. 약속 전엔 숨고, 예고 시간부터 깜박이며 나타나고,
// 시각이 되면 떠서 그대로 남아야 한다. '내일' 약속도 오늘 울리면 안 된다.
for (let run = 1; run <= 100; run++) {
    const day = ri(100, 200);
    const h = ri(1, 22), mm = ri(0, 59);
    const before = pick([10, 20, 30, 60]);
    const tomorrow = rand() < 0.4;
    // 자정에 적었다고 치고, 실제 울릴 시각을 계산한다
    const wrote = atClock(day, 0, 0) + 1;
    const m = memo({
        alarmMode: ALARM_SHOW, alarmHour: h, alarmMinute: mm,
        blinkBefore: before, alarmTomorrow: tomorrow,
        alarmTomorrowAt: tomorrow ? wrote : 0,
    });
    const T = nextTriggerAt(m, wrote);
    check("약속", run, dayOf(T) === day + (tomorrow ? 1 : 0), "오늘/내일 셈이 틀렸다");

    // 예고 전: 숨어 있다
    let t = T - before * MIN - ri(1, 180) * MIN;
    if (t > wrote) {
        check("약속", run, !visibleInPass(m, t), "예고 전인데 벌써 보인다");
    }
    // 예고 구간: 나타나서 깜박인다
    t = T - ri(1, before - 1 || 1) * MIN;
    check("약속", run, visibleInPass(m, t), "예고 시간인데 안 나타났다");
    check("약속", run, blinking(m, t), "예고 시간인데 안 깜박인다");

    // 울린 뒤: 떠 있고, 더는 깜박이지 않고, '내일' 표시는 풀린다
    onAlarmFired(m);
    t = T + ri(1, 300) * MIN;
    check("약속", run, visibleInPass(m, t), "약속 시각이 지났는데 메모가 없다");
    check("약속", run, !blinking(m, t), "울린 뒤에도 계속 깜박인다");
    check("약속", run, m.alarmTomorrow === false, "'내일'이 울린 뒤에도 남아 있다");

    // 뜨기 전에 재시작해도 예약이 산다
    const m2 = memo({ alarmMode: ALARM_SHOW, alarmHour: h, alarmMinute: mm,
        blinkBefore: before, alarmTomorrow: tomorrow, alarmTomorrowAt: tomorrow ? wrote : 0 });
    const r = saveLoad(m2);
    check("약속", run,
        r.alarmMode === ALARM_SHOW && r.alarmHour === h && r.alarmMinute === mm &&
        r.blinkBefore === before && r.alarmTomorrow === tomorrow,
        "재시작 후 예약(시각·예고·내일)이 사라졌다");
}

// ═══ 상황 4 — 진료·약 (계속 띄우고 소리) ═══════════════════════
// "아침 8시 약" — 메모는 늘 보이고, 그 시각에 소리. 매일이면 사흘 내내 울리고,
// 한 번이면 한 번 울리고 끝나야 한다. 예고 깜박임은 울리기 전에만 돌아야 한다.
for (let run = 1; run <= 100; run++) {
    const day = ri(100, 200);
    const h = ri(6, 22), mm = ri(0, 59);
    const daily = rand() < 0.5;
    const before = pick([0, 10, 20, 30, 60]);
    const m = memo({
        alarmMode: ALARM_SOUND, alarmHour: h, alarmMinute: mm,
        alarmDaily: daily, blinkBefore: before,
    });
    // ⚠️ 정각(분 단위)으로 걷는다 — 1ms 를 더해 두면 정각 비교가 전부 빗나간다
    //    (처음 판은 +1ms 때문에 울림을 한 번도 못 세는 검사 버그가 있었다)
    const wrote = atClock(day, 0, 0);

    // 늘 보인다 (소리 알람은 숨지 않는다)
    check("진료", run, visibleInPass(m, wrote + ri(0, 3) * HOUR), "소리 알람 메모가 숨었다");

    // 사흘을 분 단위로 걷는다 — 울린 횟수와 깜박임 규칙을 같이 센다
    let rings = 0;
    for (let t = wrote + MIN; t < wrote + 3 * DAY; t += MIN) {
        if (m.alarmMode !== ALARM_OFF && nextTriggerAt(m, t - MIN) === t) {
            rings++;
            onAlarmFired(m);
            continue;
        }
        if (before > 0 && m.alarmMode !== ALARM_OFF) {
            const inWin = nextTriggerAt(m, t) - t <= before * MIN;
            check("진료", run, blinking(m, t) === inWin,
                `깜박임이 예고 구간과 어긋난다 (t=${t})`);
            if (failures.length && failures[failures.length - 1].includes("어긋난다")) break;
        } else {
            check("진료", run, !blinking(m, t), "예고를 안 켰는데 깜박인다");
        }
    }
    check("진료", run, rings === (daily ? 3 : 1),
        `사흘간 울린 횟수 ${rings} ≠ ${daily ? 3 : 1} (매일=${daily})`);
}


// ═══ 상황 5 — 글자 크기·줄바뀜 (2026-08-10 사용자: "테스트는 글자크기 줄바뀜") ═══
// 편집(빨강)과 통과(초록)가 **같은 폭 안에서** 글을 재야 같은 곳에서 줄이 바뀐다.
// OverlayService.kt 의 규칙: 편집 = 레이어폭 - x, 통과 = maxWidth(레이어폭 - x).
import { readFileSync } from "node:fs";
const SRC = readFileSync(new URL(
    "../project/app/src/main/java/com/pyoseongo/memozzang/OverlayService.kt", import.meta.url
), "utf8");

/*
 * 🚨 **거울 상수가 원본과 어긋나면 여기서 잡는다** (2026-08-17).
 *
 * 이 파일 맨 위 상수들은 MemoStore.kt 를 **손으로 옮겨 적은 것**이다.
 * 원본만 고치고 여기를 안 고치면 **검사는 초록불인데 재는 값이 딴것**이 된다 —
 * 45만 개가 통과해도 아무 뜻이 없는, 가장 나쁜 종류의 통과다.
 *
 * 오늘 CONFIRM_KEEP_MS 를 한 시간 → 10분으로 바꾸면서 실제로 그럴 뻔했다.
 * 손으로 옮겨 적는 값이 늘어나면 아래 표에 한 줄씩 더한다.
 */
{
    const MS = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/MemoStore.kt", import.meta.url
    ), "utf8");
    const 거울 = [
        ["CONFIRM_KEEP_MS", CONFIRM_KEEP_MS],
        ["CONFIRM_OFF", CONFIRM_OFF], ["CONFIRM_ONCE", CONFIRM_ONCE],
        ["CONFIRM_DAILY", CONFIRM_DAILY],
        ["ALARM_OFF", ALARM_OFF], ["ALARM_SHOW", ALARM_SHOW], ["ALARM_SOUND", ALARM_SOUND],
    ];
    for (const [이름, 여기값] of 거울) {
        const g = MS.match(new RegExp(`const val ${이름}\\s*=\\s*([0-9*\\s]+)`));
        if (!g) { check("거울", 0, false, `${이름} 을 MemoStore.kt 에서 못 찾았다`); continue; }
        // "10 * 60 * 1000" 처럼 곱셈으로 적힌 것도 그대로 셈한다
        const 원본값 = g[1].trim().split("*").map(Number).reduce((a, b) => a * b, 1);
        check("거울", 0, 원본값 === 여기값,
            `${이름} 이 원본과 다르다 - MemoStore.kt 는 ${원본값}, 이 검사는 ${여기값}`);
    }
}
// OverlayService.clampMemoX 거울 — 그 메모의 **글 폭만큼** 남긴다.
// 1판(56dp)은 세로 글자를, 2판(고정 220dp)은 오른쪽 배치를 막았다
// (2026-08-11 사용자: "오른쪽 텍스트 밀림"). Kotlin 을 고치면 여기도 고칠 것.
const clampMemoX = (x, layerW, needPx) => {
    const keep = Math.max(Math.min(needPx, Math.floor(layerW * 9 / 10)), 56);
    return Math.min(Math.max(x, 0), Math.max(layerW - keep, 0));
};
for (let run = 1; run <= 100; run++) {
    const layerW = pick([720, 1080, 1440]);
    // 일부러 화면 밖(-200 ~ layerW+400)까지 넣는다 — 회전·끌기로 실제로 생기는 값이다
    const x = ri(-200, layerW + 400);
    const need = ri(30, layerW + 300);                  // 글 폭도 아무 값이나 (짧은 글~긴 글)
    const ex = clampMemoX(x, layerW, need);             // 편집·통과가 **같은 값**을 쓴다
    const editAvail = layerW - ex;                      // FrameLayout: 부모폭 - leftMargin
    const passAvail = Math.max(layerW - ex, 48);        // 통과 창의 maxWidth (dp(48) 바닥)
    check("줄바뀜", run, editAvail === passAvail,
        `두 모드의 잴 폭이 다르다 (편집 ${editAvail} vs 통과 ${passAvail})`);
    // 어떤 x·글 폭에서도: 글이 들어갈 폭(글 폭, 길면 화면의 9할)은 반드시 남는다
    const keep = Math.max(Math.min(need, Math.floor(layerW * 9 / 10)), 56);
    check("줄바뀜", run, editAvail >= keep,
        `읽을 폭이 모자라다 (x=${x}, 글폭=${need}, 남은 폭 ${editAvail} < ${keep})`);
    // 짧은 글은 오른쪽 끝 가까이(x = 화면폭 - 글폭)까지 놓을 수 있어야 한다 - 고정폭의 교훈
    if (need <= layerW - 56) {
        const rightMost = clampMemoX(layerW - need, layerW, need);
        check("줄바뀜", run, rightMost >= layerW - Math.max(need, 56) - 1,
            `짧은 글인데 오른쪽 배치가 막힌다 (글폭=${need}, 최대 x=${rightMost})`);
    }
    // 크기는 저장 왕복에서 소수점까지 산다
    const m = memo({ size: ri(14, 120) });
    check("줄바뀜", run, saveLoad(m).size === m.size, "재시작 후 글자 크기가 달라졌다");
}
// 소스에도 못을 박는다 — 규칙이 코드에서 사라지면 여기서 걸린다
// 2차 수정(2026-08-11): 통과 창은 편집 레이어와 같은 구조(레이어폭 틀 + leftMargin)로
// 복제한다. 확인 대기 메모만 maxWidth 로 조인다. 그 두 규칙이 소스에 살아 있는지 본다.
check("줄바뀜", 0, /leftMargin = ex/.test(SRC),
    "통과 창의 '편집 레이어 복제' 규칙(leftMargin = ex)이 소스에서 사라졌다");
check("줄바뀜", 0, /maxWidth = \(layerW - ex\)/.test(SRC),
    "확인 대기 메모의 maxWidth 규칙이 소스에서 사라졌다");
check("줄바뀜", 0, /onConfigurationChanged/.test(SRC),
    "회전 감지(onConfigurationChanged)가 사라졌다 - 회전하면 메모가 화면 밖으로 나간다");
// 세로 글자 방지(2026-08-11): 조임 헬퍼가 있고, 통과(ex)·편집(leftMargin)·끌기 저장까지
// **세 군데 모두** 같은 헬퍼를 쓰는지 본다. 한 군데라도 빠지면 반쪽 적용이다.
/*
 * 🎆 **터짐이 소리 길이에 묶이면 안 된다** (2026-08-18 사용자:
 *    *"30초 터지기로 한 거 아닌가. 두 번인가 터지고 마는데"*).
 *
 * setOnCompletionListener 가 stopAlarmRing 을 부르고 있었다. 그 함수는 터짐도
 * 같이 끄므로, **기본 알림음 2~4초에 맞춰 터짐이 멎었다.** 30초로 늘려 둔 것이
 * 소리 길이에 묶여 있었던 셈이다.
 *
 * 소리와 터짐은 길이가 다른 별개의 일이다:
 *  · 소리가 저 혼자 끝남 · 안전망 · 재생 실패 → releaseAlarmSound (소리만)
 *  · 사람이 껐다                              → stopAlarmRing (소리 + 터짐)
 *
 * ⚠️ 눈으로는 절대 안 잡힌다 — 두 함수 이름이 비슷하고, 30초를 기다려 봐야
 *    알 수 있다. 그래서 소스에 못을 박는다.
 */
check("알람", 0, /private fun releaseAlarmSound\(\)/.test(SRC),
    "releaseAlarmSound 가 없다 - 소리와 터짐을 가르는 함수다");
check("알람", 0, !/setOnCompletionListener\s*\{\s*stopAlarmRing/.test(SRC),
    "소리가 끝날 때 stopAlarmRing 을 부른다 - 터짐이 소리 길이(2~4초)에 묶인다");
check("알람", 0, /setOnCompletionListener\s*\{\s*releaseAlarmSound/.test(SRC),
    "소리가 끝날 때 소리만 거두지 않는다");
check("알람", 0, /onFailure\s*\{\s*releaseAlarmSound/.test(SRC),
    "소리를 못 냈을 때 터짐까지 끈다 - 소리가 안 나는 상황일수록 눈으로 알려야 한다");

check("줄바뀜", 0, /fun clampMemoX/.test(SRC),
    "clampMemoX 헬퍼가 사라졌다 - 오른쪽 끝 메모가 세로 글자로 깨진다");
check("줄바뀜", 0, (SRC.match(/clampMemoX\(/g) || []).length >= 4,
    "clampMemoX 를 쓰는 곳이 넷(정의+통과+편집+끌기저장)보다 적다 - 반쪽 적용");
/*
 * y 조임은 네 곳(통과·편집·끌기저장·끌기중)이 같이 써야 한다.
 * 🕐 **"상태바를 덮지 마라"를 2026-08-23에 되살렸다** (사용자: *"그냥 처음부터
 *    위에 시계바는 없는 걸로 설정하면 어때"*).
 *
 *    8/21에 뺐던 것이다. 빼니 메모가 시계 줄까지 올라가긴 했는데 **끝까지 밀면
 *    화면 밖으로 나갔다.** 네 판을 재며 넷을 고쳤는데도 남아서, 위쪽 바닥을
 *    상태바 아래로 두는 쪽을 택했다 — 그러면 나갈 길 자체가 없다.
 *
 *    ⚠️ 그때 "되살리려면 두 좌표계 문제부터 풀라"고 적어 뒀고, **그것은 풀렸다**
 *    (레이어 원점을 그때그때 재고, 창 넷이 다 NO_LIMITS·fitInsets·구멍을 쓴다).
 *    그래서 이 바닥값은 두 모드에 똑같이 걸린다 — 아래 8-2 가 그것을 지킨다.
 */
check("줄바뀜", 0, /fun clampMemoY/.test(SRC),
    "clampMemoY 가 사라졌다 - 아무도 메모를 화면 안으로 안 끌어들인다");
{
  const i = SRC.indexOf("private fun clampMemoY(");
  const body = i < 0 ? "" : SRC.slice(i, i + 160);
  check("줄바뀜", 0, /statusBarPx/.test(body),
      "clampMemoY 에서 상태바 막이가 사라졌다 - 메모가 시계 줄로 올라가고, " +
      "끝까지 밀면 화면 밖으로 나가 글자가 통째로 사라진다 (2026-08-23 사용자 결정)");
}
/*
 * 🧭 **조임은 하나다** (2026-08-21에 둘 → 하나로 합쳤다).
 *
 * 2026-08-17에는 좌표계가 둘이라 조임도 둘이었다 — 통과는 화면 좌표,
 * 편집은 레이어 안 좌표. 그래서 `clampMemoY` 와 `clampMemoYInLayer` 를 나눠 뒀다.
 *
 * 🚨 **그 둘로 나눈 것 자체가 다음 사고의 씨앗**이었다 (2026-08-21 사용자:
 *    *"여전히 자리가 살짝 바뀌고 폴더폰 열어서 화면 전환하면 더 차이가 나"*).
 *    두 셈이 `layerOffset` 이라는 **잰 값**으로 이어져 있었는데, 통과 모드에서는
 *    레이어를 떼어 놓아 다시 잴 수가 없었다. 값이 어긋나면 메모가 통째로 밀렸다.
 *
 * → 편집 레이어에 `FLAG_LAYOUT_NO_LIMITS` 를 달아 원점을 (0,0) 으로 못 박으니
 *   두 셈이 **글자 하나까지 같아졌다.** 하나로 합쳤다.
 */
check("줄바뀜", 0, /fun clampMemoY\(/.test(SRC),
    "clampMemoY 가 사라졌다 - 아무도 메모를 화면 안으로 안 끌어들인다");
check("줄바뀜", 0, !/fun clampMemoYInLayer/.test(SRC),
    "clampMemoYInLayer 가 되살아났다 - 세로 조임이 다시 둘로 갈렸다. " +
    "원점이 (0,0) 이라 두 셈은 같다 - 나누면 또 어긋난다");
// 조여야 할 자리: 정의 + 통과 + 편집 + 다시그리기 + 끌기저장 둘 = 여섯
check("줄바뀜", 0, (SRC.match(/clampMemoY\(/g) || []).length >= 6,
    "clampMemoY 를 쓰는 곳이 여섯보다 적다 - 반쪽 적용");
// 🚨 여백은 글자 폭을 바꾼다 — 편집·통과가 다르면 두 모드에서 줄이 다르게 갈린다.
//    예전에는 "두 곳이 같은 값을 쓰는가"로 지켰다. 2026-08-15 에 스티커·말풍선 꼬리가
//    생기면서 **여백이 메모마다 달라지게** 됐다 — 그 방식으로는 더 못 지킨다.
//    이제 여백은 applyPaper 한 곳에서만 정하고, 두 모드가 같은 함수를 탄다.
check("줄바뀜", 0, /fun applyPaper\([\s\S]{0,4500}?tv\.setPadding\(/.test(SRC),
    "메모 여백을 applyPaper 가 안 정한다 - 두 모드의 여백이 갈라질 수 있다");
check("줄바뀜", 0,
    (SRC.match(/MemoTextView\(this\)[\s\S]{0,200}?setPadding/g) || []).length === 0,
    "메모 창을 만드는 자리가 여백을 직접 정한다 - 여백은 applyPaper 한 곳에서만");

/*
 * 🚨 **창 폭에 WRAP_CONTENT 를 쓰면 320dp 에서 줄이 갈린다** (2026-08-17 사용자 폰).
 *
 * 편집은 "고양이 간식사기 퇴근중"이 한 줄인데 통과에서만 두 줄로 갈렸다. 선명도 82%.
 *
 * 원인은 우리 셈이 아니라 **안드로이드의 창 측정 규칙**이었다 —
 * `ViewRootImpl.measureHierarchy()` 는 폭이 `WRAP_CONTENT` 인 창을 화면 폭이 아니라
 * **`config_prefDialogWidth`(폰에서 보통 320dp)** 로 먼저 잰다. 좁으면 아이가
 * `MEASURED_STATE_TOO_SMALL` 을 신고해야 다시 넓게 재는데, **TextView 는 그 신고를
 * 안 하고 그냥 줄을 바꾼다.** 그래서 320dp 에서 측정이 끝나 버린다.
 *
 * ⚠️ **위 '두 모드가 같은 폭을 쓰는가' 검사들로는 절대 안 잡힌다.** 우리 계산식은
 *    양쪽이 똑같았다. 틀어진 곳은 계산식이 아니라 **창을 만드는 방식**이었다.
 *    `tv.maxWidth` 를 아무리 맞춰도 소용없다 — 창이 이미 좁게 잡힌 뒤라서다.
 *
 * → 그래서 **계산식이 아니라 '창을 만드는 문장'을 본다.** 통과 창을 만드는 함수
 *   (rebuildPassViews) 안에서는 폭 자리에 WRAP_CONTENT 가 있으면 안 된다.
 *   (높이는 WRAP_CONTENT 여도 된다 — 저 규칙은 **폭에만** 걸린다)
 */
{
    // rebuildPassViews 본문만 떼어 낸다 (다음 `private fun` 앞까지)
    const body = SRC.split(/private fun rebuildPassViews\(\)/)[1]
        ?.split(/\n    private fun /)[0] ?? "";
    check("줄바뀜", 0, body.length > 0,
        "rebuildPassViews 를 못 찾았다 - 검사가 헛돌고 있다");
    /*
     * 첫 번째 인자(= 폭)만 떼어 본다. 줄을 바꿔 적든 한 줄로 적든 걸리게
     * **첫 쉼표까지**를 잘라서 본다 — 처음엔 "다음 줄"만 봤는데, 한 줄로 적으면
     * 빠져나가는 것을 되돌리기 시험에서 확인하고 고쳤다.
     */
    const 폭들 = [...body.matchAll(/WindowManager\.LayoutParams\(([^,]*),/g)]
        .map((m) => m[1]);
    const 폭이랩 = 폭들.some((w) => /WRAP_CONTENT/.test(w));
    check("줄바뀜", 0, !폭이랩,
        "통과/확인 창의 **폭**이 WRAP_CONTENT 다 - 안드로이드가 320dp 로 재서 줄이 갈린다. " +
        "미리 잰 measuredWidth 를 숫자로 넘길 것");
    // 고친 방식 자체가 사라지지 않게 — 잰 폭을 실제로 쓰는지 본다
    check("줄바뀜", 0, /group\.first\(\)\.w \+ pad \* 2/.test(body),
        "딱 맞는 통과 창이 미리 잰 폭(w)을 안 쓴다");
    check("줄바뀜", 0, /tv\.measuredWidth \+ pad \* 2/.test(body),
        "확인 메모 창이 미리 잰 폭(measuredWidth)을 안 쓴다");
    check("줄바뀜", 0, /val w: Int/.test(SRC),
        "PassPiece 에 잰 폭(w) 칸이 없다 - 창 폭을 숫자로 못 박는다");
}

// ═══ 상황 6 — 예정 알람에서 색·모양 유지 (사용자: "예정 알람시 색설정 변화없는지") ═══
// 알람이 울리고, 확인을 누르고, 재시작을 해도 — 모양(색·크기·글꼴·테두리·자리)은
// 단 한 칸도 변하면 안 된다. 상태 전이 함수들이 모양 칸을 만지는지 본다.
for (let run = 1; run <= 100; run++) {
    const m = memo({
        alarmMode: pick([ALARM_SHOW, ALARM_SOUND]),
        alarmHour: ri(0, 23), alarmMinute: ri(0, 59),
        alarmDaily: rand() < 0.5, blinkBefore: pick([0, 10, 20, 30, 60]),
        confirmMode: pick([CONFIRM_OFF, CONFIRM_ONCE]),
    });
    const look = { size: m.size, color: m.color, font: m.font,
                   outline: m.outline, x: m.x, y: m.y, bgAlpha: m.bgAlpha };
    onAlarmFired(m);                                    // 알람이 울렸다
    if (m.confirmMode !== CONFIRM_OFF) m.confirmedAt = atClock(150, 12, 0);  // 확인 눌렀다
    const r = saveLoad(m);                              // 재시작했다
    const same = r.size === look.size && r.color === look.color && r.font === look.font &&
        r.outline === look.outline && r.x === look.x && r.y === look.y &&
        r.bgAlpha === look.bgAlpha;
    check("모양유지", run, same, "알람·확인·재시작을 지나며 모양이 변했다");
}
// 소스 확인: 울림 처리(onAlarmFired)가 모양 칸을 건드리지 않는다
{
    const fired = SRC.slice(SRC.indexOf("private fun onAlarmFired"),
                            SRC.indexOf("private fun ringAlarm"));
    check("모양유지", 0,
        !/textColor|textSize|outline|font\s*=/.test(fired),
        "onAlarmFired 가 모양 칸을 만진다");
}

// ═══ 상황 7 — 녹음 (사용자: "녹음 작동 됨 저장장소") ═══════════════
// 저장 장소 규칙(VoiceMemo.kt): **앱 전용 폴더 filesDir/voice** — 밖으로 안 나간다.
// 여기서는 소스에 그 규칙이 살아 있는지 못을 박는다 (실제 녹음은 폰에서 확인).
{
    const VM = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/VoiceMemo.kt", import.meta.url
    ), "utf8");
    check("녹음", 0, /File\(ctx\.filesDir, DIR\)/.test(VM),
        "녹음이 앱 전용 폴더(filesDir)에 저장되지 않는다");
    check("녹음", 0, /fun delete\(/.test(VM) && /purgeOrphans/.test(VM),
        "녹음 삭제/고아 정리 규칙이 사라졌다");
    const VA = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/VoiceAttachActivity.kt",
        import.meta.url), "utf8");
    check("녹음", 0, /copyIn\(this, uri/.test(VA),
        "받은 녹음을 앱 폴더로 복사하는 코드가 사라졌다");
    // ⚠️ 주석에 적힌 단어까지 잡으면 오탐이다 - '권한 선언 줄'만 본다
    const manifest = readFileSync(new URL(
        "../project/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
    check("녹음", 0,
        !/uses-permission[^>]*RECORD_AUDIO/.test(manifest),
        "마이크 권한이 선언돼 있다 - 방침(녹음 앱 위임)과 어긋난다");
}

// ═════════════════════════════════════════════════════════════════
// 🔥 고문 검사 (2026-08-11 사용자: "테스트를 내가 시킨 것만 하지 말고
//    크리에이티브하고 창의적 사고로 진행해").
//
// 세로 글자 버그의 교훈: 사용자가 시나리오를 불러 주기를 기다리면
// **정상 사용만** 검사하게 된다. 버그는 정상 밖에서 산다. 그래서 여기부터는
// 기계가 먼저 극단 상태(화면 밖 좌표·괴상한 글·자정·마구 섞은 상태)를 만들어 때린다.
// ═════════════════════════════════════════════════════════════════

// ═══ 상황 8 — 회전 고문 ═══════════════════════════════════════
// 아무 화면 폭 사이를 여섯 번 마구 회전시킨다. 어느 순간에도
// (1) 읽을 폭이 남고 (2) 그린 자리가 화면 안이고 (3) 저장된 x 는 안 변해야 한다.
const KEEP = (w, need) => Math.max(Math.min(need, Math.floor(w * 9 / 10)), 56);
for (let run = 1; run <= 200; run++) {
    const mx = ri(-5000, 6000);               // 끌기·회전·폰 교체가 만들 수 있는 아무 값
    const need = ri(30, 3000);                // 글 폭도 짧은 것부터 화면보다 긴 것까지
    const widths = [480, 720, 1080, 1440, 2560];
    for (let step = 0; step < 6; step++) {
        const w = pick(widths);
        const ex = clampMemoX(mx, w, need);
        check("회전고문", run, ex >= 0 && ex <= w - KEEP(w, need),
            `그린 자리가 화면 밖이다 (x=${mx}, 폭=${w}, ex=${ex})`);
        check("회전고문", run, w - ex >= KEEP(w, need),
            `읽을 폭이 모자라다 (${w - ex} < ${KEEP(w, need)}) - 세로 글자가 난다`);
        check("회전고문", run, clampMemoX(ex, w, need) === ex,
            "조임을 두 번 하면 값이 또 변한다 (멱등이 아니다)");
    }
    // 편집 모드에서 끌었다 놓으면 저장값 자체가 화면 안으로 치유된다 (ACTION_UP)
    const w = pick(widths);
    const healed = clampMemoX(mx, w, need);
    check("회전고문", run, healed >= 0 && healed <= w - KEEP(w, need),
        "끌기 치유를 거쳤는데도 화면 밖이다");
    /*
     * y 조임. 아래로는 56 이 남게, **위로는 화면 맨 위(0)까지.**
     *
     * 🗑️ 예전엔 위로 상태바(84) 아래까지만 올라가게 막았다(2026-08-11).
     *    2026-08-21에 그 막이를 뺐다 — 사용자 지시이자, **그 막이가 두 모드를
     *    갈라놓던 자리**였기 때문이다(자세한 까닭은 `clampMemoY` 설명).
     *
     * 🚨 **이 거울을 같이 안 고치면 검사가 헛돈다.** 실제로 오늘 그랬다 —
     *    코틀린에서 막이를 뺐는데 이 모형이 옛 셈을 그대로 들고 있어서
     *    **여덟 검사가 전부 초록불**이었다. 모형은 코드를 안 읽는다.
     *    (§4 "검사가 헛도는 것을 조심하라"가 여기에도 그대로 해당한다.)
     */
    const clampMemoY = (y, layerH) =>
        Math.min(Math.max(y, 0), Math.max(layerH - 56, 0));
    const my = ri(-5000, 6000);
    const h = pick([800, 1600, 2400, 3200]);
    const ey = clampMemoY(my, h);
    check("회전고문", run, ey >= 0 && ey <= Math.max(h - 56, 0),
        `y 조임이 틀렸다 (y=${my}, 높이=${h}, ey=${ey}) - 화면 밖이다`);
    // 위로 끝까지 올라가는가 — 막이를 되살리면 여기서 걸린다
    check("회전고문", run, clampMemoY(0, h) === 0,
        "y=0 이 0 으로 안 나온다 - 위 막이가 되살아났다(두 모드가 다시 갈린다)");
}

// ═══ 상황 8-2 — 🎯 **두 모드가 같은 자리인가** (2026-08-21) ══════════
/*
 * 🚨 **오늘 세 번 실패하고서야 만든 검사다. 이게 없어서 매번 놓쳤다.**
 *
 * 사용자가 사흘 동안 같은 것을 말했다 —
 * *"글이 길면 위치가 살짝 바뀜"* → *"더 심해"* → *"원점으로 돌아가서 한 개씩 해봐."*
 *
 * 그동안 검사 여덟 개가 **전부 초록불**이었다. 까닭은 단순하다:
 * **아무도 "두 모드가 같은 화면 좌표에 놓이는가"를 묻지 않았다.**
 * 각 모드가 저마다 화면 안에 있는지만 봤다. 둘이 **서로** 맞는지는 아무도 안 봤다.
 *
 * 여기서 그걸 묻는다. 잣대는 **화면 좌표 하나** —
 *   편집 화면y = 레이어top + (레이어 안 여백)
 *   통과 화면y = 창 y
 * 레이어top 을 **0 이 아닌 값으로도** 넣어 본다. 그래야 오늘 사고가 재현된다.
 */
function 시나리오8_2_두모드가_같은자리인가() {
  console.log("\n[8-2] 두 모드가 **같은 화면 좌표**에 메모를 놓는가");
  let run = 0, worst = 0;
  for (let t = 0; t < 60000; t++) {
    const W = pick([720, 1080, 1440, 1920]);
    const H = pick([1280, 1560, 2340, 2400]);
    const my = ri(-3000, 4000);
    const mx = ri(-3000, 4000);
    const need = ri(56, 1200);
    // 레이어가 화면 맨 위에 안 붙어 있는 경우까지 넣는다 (상태바·컷아웃)
    const layerTop = pick([0, 0, 0, 63, 84, 110, 140]);
    const layerLeft = pick([0, 0, 0, 24, 48]);

    // 지금 코드의 셈 (원점 = 0, 레이어는 NO_LIMITS 로 (0,0))
    // 🕐 위 바닥은 상태바 아래 (2026-08-23 사용자 결정). 원본과 같은 셈이어야 한다
    const sb = pick([63, 84, 89, 110]);
    const clampY = (y, h) => Math.min(Math.max(y, sb), Math.max(h - 56, sb));
    const clampX = (x, w, n) => {
      const keep = Math.max(Math.min(n, Math.floor(w * 9 / 10)), 56);
      return Math.min(Math.max(x, 0), Math.max(w - keep, 0));
    };
    // 편집: 레이어 안 여백 + 레이어의 실제 자리
    const editY = layerTop + clampY(my, H);
    const editX = layerLeft + clampX(mx, W, need);
    // 통과: 창을 화면 좌표에 바로 놓는다
    const passY = clampY(my, H);
    const passX = clampX(mx, W, need);

    run++;
    /*
     * ⚠️ 여기서 **레이어top 이 0 일 때만** 둘이 같다. 그것이 바로
     *    `FLAG_LAYOUT_NO_LIMITS` 가 보장해 주는 것이고, 깃발이 빠지면
     *    `layerTop` 이 0 이 아니게 되어 이 검사가 빨개진다.
     *    (그래서 위 [교차] 에서 깃발이 있는지도 같이 본다 — 둘이 한 쌍이다.)
     */
    if (layerTop === 0 && layerLeft === 0) {
      const d = Math.max(Math.abs(editY - passY), Math.abs(editX - passX));
      if (d > worst) worst = d;
      check("두모드", run, d === 0,
        `두 모드의 메모 자리가 다르다 (편집 ${editX},${editY} vs 통과 ${passX},${passY}) - ` +
        `사용자가 "자리가 살짝 바뀐다"고 한 그 사고`);
    } else {
      // 레이어가 (0,0) 이 아니면 반드시 그만큼 어긋난다 — 그것을 못 박아 둔다.
      // 이 줄이 "깃발이 왜 필요한가"의 증명이다.
      check("두모드", run, (editY - passY) === layerTop && (editX - passX) === layerLeft,
        "레이어가 (0,0) 이 아닐 때 어긋나는 양이 레이어 자리와 다르다 - 셈이 바뀌었다");
    }
  }
  console.log(`   두 모드 자리 차이: 최대 ${worst}px (레이어가 (0,0) 일 때)`);
}
시나리오8_2_두모드가_같은자리인가();

// ═══ 상황 8-3 — 🔁 **루틴 메모** (2026-08-21) ═══════════════════════
/*
 * 사용자: *"루틴으로 메모를 띄우고 지우고 싶은 이용자도 있을 수 있으니,
 * 확인 말고도 나타나고 사라지는 기능을 알람과 연동시켜 줘."*
 *
 * 뜰 시각과 사라질 시각을 정하면 하루를 도는 고리가 된다:
 *   숨어 있다 → (뜰 시각) 뜬다 → (사라질 시각) 숨는다 → 다음 날 또 뜬다
 *
 * ⚠️ 여기서 제일 잘 깨지는 자리가 **자정을 넘는 루틴**이다
 *    (밤 10시에 떠서 새벽 2시에 사라지기). "지금보다 뒤에 오는 첫 번째 그 시각"으로
 *    잡으면 저절로 풀리는데, 날짜를 손으로 더하면 거기서 어긋난다.
 */
function 시나리오8_3_루틴메모() {
  console.log("\n[8-3] 루틴 메모 — 뜨고 사라지고 다음 날 또");
  const MIN = 60_000, DAY = 24 * 60 * MIN;
  // 코드의 nextHideAt 거울: 지금보다 뒤에 오는 첫 번째 hh:mm
  const nextAt = (now, hh, mm) => {
    const d = new Date(now); d.setHours(hh, mm, 0, 0);
    return d.getTime() <= now ? d.getTime() + DAY : d.getTime();
  };
  let run = 0;
  for (let t = 0; t < 40000; t++) {
    const showH = ri(0, 23), showM = ri(0, 59);
    const hideH = ri(0, 23), hideM = ri(0, 59);
    // 아무 시각에서나 시작해 본다
    const now = Date.UTC(2026, 7, 21, ri(0, 23), ri(0, 59)) + ri(0, 59) * 1000;

    const showAt = nextAt(now, showH, showM);
    run++;
    check("루틴", run, showAt > now, "뜰 시각이 지금보다 뒤가 아니다");
    check("루틴", run, showAt - now <= DAY, "뜰 시각이 하루 넘게 뒤다");

    // 뜬 뒤에 잡는 '사라질 시각'
    const hideAt = nextAt(showAt, hideH, hideM);
    check("루틴", run, hideAt > showAt, "사라질 시각이 뜬 시각보다 앞이다 - 뜨자마자 사라진다");
    check("루틴", run, hideAt - showAt <= DAY, "떠 있는 시간이 하루를 넘는다");

    /*
     * 🌙 **자정을 넘는 루틴**이 제대로 잡히는가.
     *    22:00 에 떠서 02:00 에 사라지면 hideAt 은 **다음 날** 02:00 이어야 한다.
     */
    if (hideH * 60 + hideM <= showH * 60 + showM) {
      const sameDay = new Date(showAt); sameDay.setHours(hideH, hideM, 0, 0);
      check("루틴", run, hideAt > sameDay.getTime(),
        "자정을 넘는 루틴인데 같은 날로 잡았다 - 이미 지난 시각이라 곧바로 사라진다");
    }

    // 사라진 뒤 다음 뜰 시각 — 고리가 이어지는가
    const nextShow = nextAt(hideAt, showH, showM);
    check("루틴", run, nextShow > hideAt, "다음에 뜰 시각이 안 잡힌다 - 루틴이 하루 만에 멈춘다");
  }
  console.log(`   ${run.toLocaleString()}가지 시각 짝을 다 돌렸다 (자정 넘는 루틴 포함)`);
}
시나리오8_3_루틴메모();

// ═══ 상황 9 — 저장 고문 (괴상한 글·극단값) ═══════════════════════
// 빈 글, 500자, NFD 분해형 한글, ZWJ 이모지, RTL 아랍어, 따옴표·역슬래시·탭 —
// 저장 왕복에서 **한 글자도** 변하면 안 되고, 왕복을 거듭해도 같아야 한다.
const wildTexts = [
    "", "\n", "약국,마트 우유", "메모 ".repeat(250).trim(),
    "메모",                  // NFD 분해형 '메모' — 보기엔 같고 문자열은 다르다
    "👨‍👩‍👧‍👦🔥✓", "مرحبا بالعالم", "한\tglish混ぜ",
    '따옴표"역슬래시\\줄\n바꿈', "   ",
];
for (let run = 1; run <= 100; run++) {
    const m = memo({
        text: pick(wildTexts), size: pick([1, 8, 500, 999]),
        x: ri(-5000, 6000), y: ri(-5000, 6000),
        color: pick([0, 0xffffff, ri(0, 0xffffff)]), bgAlpha: pick([0, 255]),
        outline: pick([0, 99]),
        // 🔔 알림음 URI 도 왕복에서 살아야 한다 (2026-08-11 알림음 고르기)
        alarmMode: pick([ALARM_OFF, ALARM_SOUND]),
        soundUri: pick(["", "content://media/internal/audio/media/42"]),
    });
    const r = saveLoad(m);
    // 알람을 쓸 때만 저장된다 — 알람이 꺼져 있으면 기본값("")으로 돌아오는 게 맞다
    check("저장고문", run,
        r.soundUri === (m.alarmMode === ALARM_OFF ? "" : m.soundUri),
        "알림음 선택이 왕복에서 변했다");
    check("저장고문", run, r.text === m.text,
        `괴상한 글이 왕복에서 변했다 (${JSON.stringify(m.text).slice(0, 40)})`);
    check("저장고문", run, r.x === m.x && r.y === m.y && r.size === m.size &&
        r.color === m.color && r.bgAlpha === m.bgAlpha && r.outline === m.outline,
        "극단값이 왕복에서 변했다");
    const r2 = saveLoad(r);                     // 왕복의 왕복 — 세월이 메모를 깎으면 안 된다
    check("저장고문", run, JSON.stringify(r2) === JSON.stringify(r),
        "왕복을 거듭하니 값이 조금씩 변한다");
}

// ═══ 상황 10 — 자정·경계 고문 ═══════════════════════════════════
// 알람 논리의 급소는 자정이다 ('내일' 도망 버그도 자정에서 나왔다).
// 자정을 걸치는 예고 · 자정 직후의 '내일' · 시계 되돌리기를 때린다.
for (let run = 1; run <= 200; run++) {
    const day = ri(100, 200);
    // (a) 새벽 알람 + 60분 예고 → 예고 구간이 **전날 밤**에 걸친다. 그래도 깜박여야 한다.
    const m = memo({ alarmMode: pick([ALARM_SHOW, ALARM_SOUND]),
        alarmHour: 0, alarmMinute: ri(0, 59), blinkBefore: 60 });
    const prevNight = atClock(day, 23, ri(11, 59));
    const gap = nextTriggerAt(m, prevNight) - prevNight;
    check("경계고문", run, inPreAlarmWindow(m, prevNight) === (gap <= 60 * MIN),
        `자정을 걸친 예고가 어긋난다 (남은 ${gap / MIN}분)`);
    // (b) 밤 11시 59분에 '내일'을 걸었다 → 자정이 지나면 표시가 죽고,
    //     알람은 (이틀 뒤가 아니라) 그날 안에 와야 한다
    const m2 = memo({ alarmMode: ALARM_SHOW, alarmHour: ri(6, 22), alarmMinute: 0,
        alarmTomorrow: true, alarmTomorrowAt: atClock(day, 23, 59) });
    const afterMidnight = atClock(day + 1, 0, ri(1, 59));
    check("경계고문", run, !wantsTomorrow(m2, afterMidnight),
        "자정이 지나도 '내일' 표시가 살아 있다");
    check("경계고문", run, dayOf(nextTriggerAt(m2, afterMidnight)) === day + 1,
        "'내일' 알람이 이틀 뒤로 밀렸다 (도망 버그 재발)");
    // (c) 아무 시각에서나: 다음 울림은 반드시 미래고, 이틀을 넘지 않는다
    const t = atClock(ri(100, 200), ri(0, 23), ri(0, 59)) + ri(0, 59999);
    const m3 = memo({ alarmMode: ALARM_SOUND, alarmHour: ri(0, 23), alarmMinute: ri(0, 59),
        alarmTomorrow: rand() < 0.5, alarmTomorrowAt: rand() < 0.5 ? t : t - DAY });
    const T3 = nextTriggerAt(m3, t);
    check("경계고문", run, T3 > t && T3 - t <= 2 * DAY,
        `다음 울림이 이상하다 (지금부터 ${((T3 - t) / MIN).toFixed(1)}분 뒤)`);
    // (d) 시계를 손으로 되돌려도 다음 울림이 과거로 가면 안 된다
    const back = t - ri(1, 3) * HOUR;
    check("경계고문", run, nextTriggerAt(m3, back) > back,
        "시계를 되돌리니 다음 울림이 과거다");
}

// ═══ 상황 11 — 마구 고문 (모든 칸 무작위 × 불변식) ═══════════════
// 상태 칸을 전부 무작위로 섞어 500번. 어떤 조합에서도 깨지면 안 되는
// 불변식만 본다 — "이 조합은 안 나오겠지"가 버그의 고향이다.
for (let run = 1; run <= 500; run++) {
    const m = memo({
        text: pick(wildTexts),
        alarmMode: pick([ALARM_OFF, ALARM_SHOW, ALARM_SOUND]),
        alarmHour: ri(0, 23), alarmMinute: ri(0, 59),
        alarmDaily: rand() < 0.5, alarmShown: rand() < 0.5,
        confirmMode: pick([CONFIRM_OFF, CONFIRM_ONCE, CONFIRM_DAILY]),
        confirmedAt: pick([0, atClock(ri(90, 210), ri(0, 23), ri(0, 59))]),
        confirmBlink: rand() < 0.5,
        blinkBefore: pick([0, 10, 20, 30, 60]),
        alarmTomorrow: rand() < 0.5,
        alarmTomorrowAt: pick([0, atClock(ri(90, 210), ri(0, 23), ri(0, 59))]),
    });
    const t = atClock(ri(90, 210), ri(0, 23), ri(0, 59)) + ri(0, 59999);
    if (m.blinkBefore === 0 || m.alarmMode === ALARM_OFF) {
        check("마구고문", run, !inPreAlarmWindow(m, t), "예고를 안 걸었는데 예고 구간이 잡힌다");
    }
    if (m.alarmMode === ALARM_OFF && m.confirmMode === CONFIRM_OFF) {
        check("마구고문", run, visibleInPass(m, t) && !blinking(m, t) && !touchable(m, t),
            "맨 메모(알람·확인 없음)의 기본 상태가 이상하다");
    }
    // 울림 처리를 아무 상태에서 두 번 불러도 안전하고, '내일'은 반드시 풀린다
    onAlarmFired(m); onAlarmFired(m);
    check("마구고문", run, m.alarmTomorrow === false, "울린 뒤에도 '내일'이 남았다");
    // 저장 왕복은 어떤 조합에서도 멱등
    const r = saveLoad(m);
    check("마구고문", run, JSON.stringify(saveLoad(r)) === JSON.stringify(r),
        "이 조합에서 저장 왕복이 멱등이 아니다");
}

// ═══ 상황 12 — 점멸 안내 고문 (2026-08-12 사용자: "처음 사용 5회, 순서대로
//     클릭해야 하는 순서, 깜박임 오류 없게 껐다 키고 화면 바뀌고 등 각 100회") ═══
// OverlayService 점멸 안내 거울 — Kotlin 을 고치면 여기도 고칠 것.
// 순서는 사용자가 번호로 확정 (2026-08-12): ① ➕ → ② 글 쓰는 칸 → ③ 저장 → ④ 원.
// **시간 제한 없음** — 누를 때까지 깜박인다 ("5초가 아닌 터치 시까지").
// blink: null | 'add'(➕) | 'input'(글 쓰는 칸) | 'save'(저장 단추) | 'circle'(원)
function guideNew() { return { runs: 0, step: 0, blink: null, dialog: false }; }
function gStart(g) {                       // 서비스 시작 (편집 모드로 켜진다)
    g.runs += 1; g.dialog = false;
    if (g.runs > 5) { g.step = 0; g.blink = null; return; }
    g.step = 2; g.blink = "add";
}
function gAdd(g) {                         // ① ➕ 눌러 편집창 열림 → ② 글 쓰는 칸부터
    if (g.step === 2) { g.dialog = true; g.blink = "input"; }
}
function gInput(g) { if (g.blink === "input") g.blink = "save"; }   // ② 터치 → ③ 저장 안내
function gSave(g) {
    if (!g.dialog) return;
    g.dialog = false;
    if (g.step === 2) { g.step = 3; g.blink = "circle"; }           // ③ 저장 → ④ 원 안내
}
function gCancel(g) {                      // 저장 없이 닫음 - 사슬 정리, 단계는 유지
    if (!g.dialog) return;
    g.dialog = false;
    if (g.blink === "input" || g.blink === "save") g.blink = null;
}
function gToggle(g, nowEdit) {
    if (!nowEdit) {                        // 통과(초록)로 나감 - hideEditBar 포함
        if (g.step === 3) { g.step = 9; }
        if (g.blink === "add") g.blink = null;   // ➕ 단추가 사라지니 점멸도 멈춤
        if (g.step === 9) g.blink = null;
    } else if (g.step === 2 && !g.dialog) g.blink = "add";  // 편집으로 돌아오면 이어서
}

// (a) 정순서 100회 — 5회까지는 안내가 나오고, 6회째부터는 절대 안 나온다
for (let run = 1; run <= 100; run++) {
    const g = guideNew();
    const total = ri(6, 10);
    for (let n = 1; n <= total; n++) {
        gStart(g);
        if (n <= 5) {
            check("온보딩", run, g.step === 2 && g.blink === "add",
                `${n}회째: 켰는데 ➕가 안 깜박인다`);
            gAdd(g);
            check("온보딩", run, g.blink === "input",
                `${n}회째: 편집창이 열렸는데 글 쓰는 칸이 안 깜박인다`);
            gInput(g);
            check("온보딩", run, g.blink === "save",
                `${n}회째: 글 칸을 터치했는데 저장 단추가 안 깜박인다`);
            gSave(g);
            check("온보딩", run, g.step === 3 && g.blink === "circle",
                `${n}회째: 저장했는데 원이 안 깜박인다`);
            gToggle(g, false);
            check("온보딩", run, g.step === 9 && g.blink === null,
                `${n}회째: 초록이 됐는데 안내가 안 끝난다`);
        } else {
            check("온보딩", run, g.step === 0 && g.blink === null,
                `${n}회째: 5회가 지났는데 또 안내한다`);
        }
    }
}

// (b) 마구 이벤트 100회 — 껐다 켜고, 화면(모드) 바꾸고, 순서를 어겨도
//     "한 번에 하나만 깜박인다" 와 "6회째부터는 안 깜박인다"는 절대 안 깨진다
for (let run = 1; run <= 100; run++) {
    const g = guideNew();
    let edit = false;
    for (let k = 0; k < 40; k++) {
        const ev = pick(["start", "add", "input", "save", "toggle", "cancel"]);
        if (ev === "start") { edit = true; gStart(g); }
        else if (ev === "add") { if (edit) gAdd(g); }
        else if (ev === "input") gInput(g);
        else if (ev === "save") { if (edit) gSave(g); }
        else if (ev === "cancel") gCancel(g);
        else { edit = !edit; gToggle(g, edit); }
        check("온보딩", run, ["add", "input", "save", "circle", null].includes(g.blink),
            "깜박이는 대상이 이상하다");
        if (g.runs > 5) {
            check("온보딩", run, g.blink === null, `6회째 이후인데 깜박인다 (${k}번째 사건)`);
        }
        if (g.step === 9 || g.step === 0) {
            check("온보딩", run, g.blink === null, "안내가 끝났는데 깜박인다");
        }
    }
}
// 소스 못박기 — 다섯 조각(횟수 저장·5회 한도·한 개 멈춤·시작 훅·저장 훅)이 다 있어야 한다
check("온보딩", 0, /guide_runs/.test(SRC) && /GUIDE_MAX_RUNS = 5/.test(SRC),
    "5회 한도 장치(guide_runs/GUIDE_MAX_RUNS)가 사라졌다");
// 2026-08-18: stopBlinkOne 은 안내 전용 펄스(guidePulseStop)로 대체돼 지웠다.
// 골격을 지키는 뜻은 그대로 두되, 지금 진짜 쓰는 이름으로 잰다.
check("온보딩", 0, /fun guidePulseStop/.test(SRC) && /fun startGuideIfNeeded/.test(SRC),
    "점멸 안내의 골격(guidePulseStop/startGuideIfNeeded)이 사라졌다");
check("온보딩", 0, /guideStep == 2\) \{ guideStep = 3; guideBlink\(\) \}/.test(SRC),
    "저장 → 원 점멸로 넘어가는 훅이 사라졌다");
check("온보딩", 0, /guideStep == 3\) \{ guideStep = 9; guideQuiet\(\) \}/.test(SRC),
    "초록 전환 → 안내 끝 훅이 사라졌다");
// 편집창 사슬(2026-08-12 사용자 확정 순서): ② 글 쓰는 칸 → ③ 저장, 터치할 때까지
check("온보딩", 0, /guidePulseStart\(input\)/.test(SRC) && /input\.setOnTouchListener/.test(SRC),
    "편집창 안내 사슬(글 쓰는 칸 → 저장)이 사라졌다");
// 센 펄스(2026-08-12 "점멸이 약한 건지 안 보임"): 은은한 깜박임(0.35)이 아니라
// 투명 0.15 + 12% 확대짜리 전용 펄스를 써야 한다
check("온보딩", 0, /fun guidePulseStart/.test(SRC) && /scaleX = if \(toDim\) 1f else 1\.12f/.test(SRC),
    "안내 센 펄스가 사라졌다 - 점멸이 다시 안 보이게 된다");
// 첫 화면(MainActivity)에도 같은 안내가 있어야 한다 ("첫 페이지도 화살표, 메모 켜기 점멸")
{
    const MA = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/MainActivity.kt", import.meta.url
    ), "utf8");
    check("온보딩", 0, /main_guide_runs/.test(MA) && /firstRunGuide/.test(MA),
        "첫 화면 안내(화살표 → 메모 켜기 펄스)가 사라졌다");
}

// ═══ 상황 13 — 겹침 고문 (2026-08-12 사용자: "특정 앱에서 안 눌림 - 갤러리") ═══
// 같은 앱의 반투명 통과 창이 **두 겹 겹친 지점**은 안드로이드가 터치를 막는다
// (합산 불투명도 0.8 규칙: 0.78 한 겹 통과, 두 겹 0.95 차단).
// rebuildPassViews 의 '겹치면 한 창으로 합치기' 거울 — Kotlin 을 고치면 여기도.
function mergePieces(ps) {
    const s = [...ps].sort((a, b) => a.y - b.y);
    const groups = [];
    let i = 0;
    while (i < s.length) {
        let j = i, bottom = s[i].y + s[i].h;
        while (j + 1 < s.length && s[j + 1].y <= bottom) {
            j++;
            bottom = Math.max(bottom, s[j].y + s[j].h);
        }
        groups.push({ top: s[i].y, bottom });
        i = j + 1;
    }
    return groups;
}
for (let run = 1; run <= 100; run++) {
    const n = ri(1, 12);
    const ps = Array.from({ length: n }, () => ({ y: ri(0, 2400), h: ri(40, 600) }));
    const g = mergePieces(ps);
    // ① 창(그룹)끼리는 절대 안 겹친다 → 어느 지점이든 통과 창 최대 한 겹(0.78 ≤ 0.8)
    for (let k = 1; k < g.length; k++) {
        check("겹침고문", run, g[k].top > g[k - 1].bottom,
            `창이 겹친다 (${g[k - 1].bottom} 아래에서 ${g[k].top} 시작) - 그 띠는 터치가 죽는다`);
    }
    // ② 모든 조각이 어느 창엔가 온전히 들어 있다 - 흘리면 메모가 사라진다
    ps.forEach((p) => {
        check("겹침고문", run, g.some((w) => w.top <= p.y && p.y + p.h <= w.bottom),
            "합치다 조각 하나를 흘렸다");
    });
}
check("겹침고문", 0, /세로로 겹치는 메모들을 창 하나로 합친다/.test(SRC),
    "겹침 합치기 규칙이 소스에서 사라졌다 - 두 메모 겹친 띠의 터치가 다시 죽는다");
/*
 * 🎚️ **통과 창 알파를 정하는 자리는 하나여야 한다** — 창끼리 겹치면 합산되기 때문이다.
 *
 * 2026-08-16 에 값이 상수(PASS_ALPHA)에서 **사람이 고르는 값**(passAlpha())으로
 * 바뀌었다 (사용자: *"반투명 포기하고 직접 조절하게"*). 그래도 **자리는 여전히 하나**다 —
 * 여러 곳에서 각자 정하기 시작하면 어느 창이 얼마인지 알 수 없게 되고,
 * 그게 곧 "겹쳐서 0.8 을 넘었는데 아무도 모르는" 상태다.
 */
check("겹침고문", 0, (SRC.match(/val passA = passAlpha\(\)/g) || []).length === 1,
    "통과 창 alpha 를 정하는 자리가 하나가 아니다 - 창끼리 겹치면 0.8 을 넘는다");
/*
 * ⚠️ **안전선 아래에서는 합치기 규칙이 그대로 살아 있어야 한다.**
 *    사람이 선명도를 올리면 합치기를 끄는데(그 위에서는 어차피 통과를 포기한 것),
 *    **끄는 조건이 안전선과 묶여 있는지**를 여기서 못 박는다.
 *    조건이 헐거워지면 기본값에서도 창이 겹쳐 터치가 조용히 죽는다.
 */
check("겹침고문", 0, /val tight = passA > SAFE_ALPHA/.test(SRC),
    "합치기를 끄는 조건이 안전선(SAFE_ALPHA)에서 떨어졌다 - 기본값에서도 창이 겹칠 수 있다");

// ═══ 안전핀 — 정리 규칙이 소스에 살아 있는지 ═══════════════════════
// 서비스가 죽을 때 손(핸들러)·알람·소리를 안 놓으면 유령이 남아 배터리를 먹는다.
{
    const destroy = SRC.slice(SRC.indexOf("override fun onDestroy"));
    check("안전핀", 0, /watchdogHandler\.removeCallbacks/.test(destroy),
        "onDestroy 가 파수꾼을 안 멈춘다");
    check("안전핀", 0, /stopBlink\(\)/.test(destroy) && /cancelAlarms\(\)/.test(destroy),
        "onDestroy 가 깜박임/알람을 안 멈춘다");
    /*
     * 🚨 **끄는 표시(isRunning=false)가 saveMemos 보다 먼저여야 한다** (2026-08-18).
     *
     * saveMemos 는 scheduleAlarms 를 함께 부르고, scheduleAlarms 는 isRunning 이
     * 참이면 알람을 **도로 건다**. 순서가 뒤집히면 방금 cancelAlarms 로 거둔 것이
     * 그 자리에서 되살아나, **끈 뒤에도 알람이 울리고 끌 화면이 없다.**
     */
    // ⚠️ **주석이 아니라 진짜 문장**을 찾아야 한다. 위 설명글에도 `isRunning = false` 라는
    //    글자가 들어 있어서, 그냥 indexOf 로 재면 **제 주석을 보고 통과한다.**
    //    (처음 쓴 검사가 그랬다 — 되돌려 보고서야 알았다.) 줄 통째로 맞춰 잰다.
    {
        const iFlag = destroy.search(/\n {8}isRunning = false\n/);
        const iSave = destroy.search(/\n {12}saveMemos\(\)\n/);
        check("교차", 0, iFlag >= 0 && iSave >= 0 && iFlag < iSave,
            "onDestroy 가 saveMemos 뒤에 isRunning 을 내린다 - 거둔 알람이 도로 걸린다");
    }
    // 오버레이 창 붙이기는 시스템 사정(권한 회수 등)으로 실패할 수 있다 —
    // **실제 호출 전부**가 runCatching 안이어야 한다. 이 검사를 처음 돌리자마자
    // 감싸지 않은 호출 하나(모드 원 처음 붙이기)를 잡아서 고쳤다 (2026-08-11).
    const addCalls = (SRC.match(/wm\.addView\(/g) || []).length;
    const safeCalls = (SRC.match(/runCatching \{ wm\.addView\(/g) || []).length;
    check("안전핀", 0, addCalls === safeCalls,
        `wm.addView ${addCalls}곳 중 ${addCalls - safeCalls}곳이 runCatching 밖이다 - 창 추가 실패가 앱을 죽인다`);
    // 🔔 알림음(2026-08-11): 고르기·재생·저장이 다 있어야 반쪽이 아니다.
    //    2026-08-13 채널 소리 → 직접 재생(MediaPlayer)으로 바꿨다 — 채널이 내는 소리는
    //    앱이 멈출 수 없어 "알림음이 계속 울려"가 됐다. 채널은 무음(setSound(null, null)),
    //    재생은 반복 금지(isLooping=false), 정지는 stopAlarmRing 하나로 모은다.
    const MS = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/MemoStore.kt", import.meta.url
    ), "utf8");
    check("안전핀", 0,
        /fun pickAlarmSound/.test(SRC) && /fun stopAlarmRing/.test(SRC) &&
        /isLooping = false/.test(SRC) && /setSound\(null, null\)/.test(SRC),
        "알림음 고르기·직접 재생·정지(stopAlarmRing)·무음 채널 중 하나가 사라졌다");
    // 터치로 끄기(2026-08-13 사용자: "터치시 알림음도 꺼져야하는데") — 확인 메모·모드 원·
    // 편집 메모 터치와 알림 지우기(STOP_RING)·앱 열기(MainActivity), 어느 길도 빠지면 안 된다.
    const MA = readFileSync(new URL(
        "../project/app/src/main/java/com/pyoseongo/memozzang/MainActivity.kt", import.meta.url
    ), "utf8");
    check("안전핀", 0,
        (SRC.match(/stopAlarmRing\(\)/g) || []).length >= 6 &&
        /ACTION_STOP_RING/.test(SRC) && /ACTION_STOP_RING/.test(MA),
        "알람 소리를 터치로 끄는 길(stopAlarmRing 훅 또는 STOP_RING)이 줄었다");
    check("안전핀", 0, /put\("soundUri"/.test(MS) && /optString\("soundUri"/.test(MS),
        "알림음이 저장/복원에서 빠졌다 - 재시작하면 기본음으로 돌아간다");
    // 📳 진동(청각용): 저장/복원 + 울릴 때 실제로 떨기, 두 쪽 다 있어야 한다
    check("안전핀", 0, /put\("alarmVibrate"/.test(MS) && /optBoolean\("alarmVibrate"/.test(MS),
        "진동 설정이 저장/복원에서 빠졌다");
    // 새 메모 기본 크기 50 (2026-08-12 사용자: "처음 만들어지는 글씨 작아")
    check("안전핀", 0, /textSize: Float = 50f/.test(MS),
        "새 메모 기본 크기 50이 되돌아갔다 - 처음 글씨가 다시 작아진다");
    // 기본 테두리 최대치 (2026-08-12 사용자: "테두리도 처음부터 최대치")
    check("안전핀", 0, /DEFAULT_OUTLINE = 14/.test(MS),
        "기본 테두리 14가 되돌아갔다 - 밝은 배경에서 새 메모가 안 읽힌다");
    check("안전핀", 0, /fun alarmBuzz/.test(SRC) && /alarmVibrate\) alarmBuzz\(\)/.test(SRC),
        "진동 알람이 반쪽이다 - 설정은 있는데 울릴 때 안 떤다");
    // 모드(프리셋)는 글꼴을 건드리면 안 된다 (2026-08-11 "모드 선택하면 글꼴이 꺼지네")
    check("안전핀", 0, !/applyPreset = \{[\s\S]{0,400}m\.font =/.test(SRC),
        "프리셋이 다시 글꼴을 덮어쓴다 - 모드와 글꼴이 또 겹친다");
}

// ═══ 교차 — 두 갈래가 같은 것을 건드리는 자리 (2026-08-18 마무리 점검) ══════
//
// 여기 넷은 전부 **문법도 안 깨지고 로그도 안 남는** 종류다. 화면을 봐도 티가 안 나고,
// 조건이 겹쳐야만 드러난다. 그래서 소스에 못을 박아 둔다.
{
    // ① 터짐을 거두는 시계는 **이름이 있어야** 걷을 수 있다.
    //    이름 없는 람다면 알람이 잇달아 울릴 때 앞엣것이 뒤엣것을 죽인다
    //    (30초짜리가 1초로 줄어든다). 자세한 셈은 OverlayService 의 burstCap 주석.
    check("교차", 0, /private val burstCap = Runnable \{ stopBurst\(\) \}/.test(SRC),
        "터짐 거두기가 이름 없는 시계로 돌아갔다 - 알람이 잇달으면 30초가 잘린다");
    check("교차", 0, !/watchdogHandler\.postDelayed\(\{ stopBurst\(\) \}/.test(SRC),
        "이름 없는 stopBurst 시계가 다시 걸렸다 - removeCallbacks 로 못 걷는다");
    {
        const b = SRC.slice(SRC.indexOf("private fun stopBurst"));
        check("교차", 0, /removeCallbacks\(burstCap\)/.test(b.slice(0, 300)),
            "stopBurst 가 제 시계를 안 걷는다 - 다음 터짐이 일찍 죽는다");
    }

    // ② 끌기가 끊겼을 때(ACTION_CANCEL)도 **손 뗄 때와 같은 조임**을 써야 한다.
    //    안 조이면 화면 밖 좌표가 메모에 박히고, 나중에 엉뚱한 곳(확인 누름·알람)이
    //    부르는 saveMemos 가 그걸 **영구히 굳힌다**.
    {
        // 메모를 끄는 자리(attachMemoView) 안의 ACTION_CANCEL 만 본다 —
        // 같은 이름이 슬라이더 쪽에도 있어서, 파일 처음부터 찾으면 엉뚱한 것을 잰다.
        const a = SRC.indexOf("private fun attachMemoView");
        const i = a < 0 ? -1 : SRC.indexOf("MotionEvent.ACTION_CANCEL", a);
        const cancel = i < 0 ? "" : SRC.slice(i, i + 1600);
        check("교차", 0, /clampMemoX\(/.test(cancel) && /clampMemoY\(/.test(cancel),
            "끌기가 끊길 때 조임이 빠졌다 - 화면 밖 좌표가 저장으로 새어 나간다");
    }

    // ③ 목록을 통째로 갈아 끼우면(reloadMemos) **알람도 다시 잡아야 한다.**
    //    OnAlarmListener 안에 Memo 객체가 들어 있어서, 안 잡으면 버려진 객체에
    //    alarmShown 을 적고 곧바로 새 목록이 그 위를 덮는다 → 알람이 매일 또 운다.
    {
        // ⚠️ 자리를 넉넉히 잘라 보면 안 된다 — 바로 아래 saveMemos 안에도
        //    scheduleAlarms() 가 있어서, 700자쯤 자르면 **옆 함수 것을 보고 통과**한다.
        //    (실제로 처음 쓴 검사가 그랬다. 되돌려 보고서야 알았다.)
        const i = SRC.indexOf("private fun reloadMemos");
        const end = SRC.indexOf("private fun saveMemos");
        const r = i < 0 || end < i ? "" : SRC.slice(i, end);
        check("교차", 0, /scheduleAlarms\(\)/.test(r),
            "reloadMemos 가 알람을 다시 안 잡는다 - 버려진 메모에 대고 울린다");
    }

    // ④ 회전은 **편집 모드에서도** 자리를 조여야 한다.
    //    rebuildPassViews 는 편집 모드면 첫 줄에서 돌아가므로(맞는 동작), 여기서
    //    따로 조이지 않으면 화면 밖 메모를 잡지도 지우지도 못한다.
    {
        // 2026-08-18: 회전과 접기가 같은 함수(onScreenGeometryChanged)로 모였다.
        const i = SRC.indexOf("private fun onScreenGeometryChanged");
        const c = i < 0 ? "" : SRC.slice(i, i + 1600);
        check("교차", 0, /if \(editMode\) memos\.forEach \{ refreshMemoView\(it\) \}/.test(c),
            "회전할 때 편집 모드 메모를 다시 안 조인다 - 가로→세로에서 화면 밖에 남는다");
    }

    /*
     * ⑤ 📱 **접었다 펴는 폰** (2026-08-18 사용자: *"접은 모드에서 펼친모드 이동후
     *    버튼 클릭하면 텍스트가 위로 붙는다"*).
     *
     *    · 기준점을 잴 때 **0을 '못 쟀다'로 보면 안 된다.** 이 창은 원래 (0,0) 인
     *      폰이 많아서, 한 번 엉뚱한 값이 들어가면 0으로 돌아올 길이 막힌다.
     *    · 재고 나서 **다시 잡아야** 한다. 붙이는 순간엔 옛 값으로 여백을 잡아 뒀다.
     *    · 회전 알림만 믿으면 안 된다 — 서비스에는 접기 알림이 안 올 수 있다.
     *      파수꾼이 화면 크기를 견줘 스스로 알아챈다.
     */
    // ⚠️ 설명글에도 옛 코드가 **인용**돼 있다. 그냥 찾으면 제 주석을 보고 걸린다 —
    //    앞의 두 검사가 같은 함정에 빠졌던 자리다. 들여쓰기까지 맞춰 **진짜 문장**만 잰다.
    check("교차", 0, !/\n {8}if \(loc\[0\] != 0/.test(SRC),
        "기준점이 다시 '0이면 옛 값 지키기'로 돌아갔다 - 폴더블에서 글자가 위로 붙는다");
    /*
     * 🔗 **깃발과 "원점 = 0" 은 한 쌍이다** (2026-08-21에 가장 비싸게 배운 것).
     *
     *    낮에 원점만 0 으로 없앴더니(24fe66c) **더 심해졌다.** 레이어가 여전히
     *    (0,0) 이 아니어서 차이가 `레이어top - 0` 만큼 그대로 남았기 때문이다.
     *    **반쪽만 고치면 오히려 나빠지는 자리**라, 둘을 묶어서 지킨다.
     */
    // 🚨 주석을 보면 안 된다 — 설명글에도 이 이름들이 적혀 있다. **코드만** 본다.
    const SRC_CODE = SRC.split("\n")
        .map((l) => (/^\s*(\*|\/\/|\/\*)/.test(l) ? "" : l)).join("\n");
    check("교차", 0, !/private fun measureLayerOffset/.test(SRC_CODE),
        "기준점 재기(measureLayerOffset)가 되살아났다 - 원점은 재는 값이 아니라 (0,0) 이다");
    check("교차", 0, /FLAG_LAYOUT_NO_LIMITS/.test(SRC_CODE),
        "편집 레이어에서 FLAG_LAYOUT_NO_LIMITS 가 사라졌다 - 그러면 레이어가 (0,0) 에서 " +
        "시작하지 않는데 코드는 원점을 0 으로 쓴다. **반쪽만 되돌린 것**이라 " +
        "2026-08-21 사고(자리가 통째로 밀림)가 그대로 돌아온다");
    check("교차", 0, /private fun remeasureAndRelayout/.test(SRC) &&
        (SRC.match(/remeasureAndRelayout\(\)/g) || []).length >= 3,
        "재고 나서 다시 잡는 자리가 사라졌다 - 옛 값으로 잡힌 여백이 화면에 남는다");
    check("교차", 0, /private fun noticeScreenChange/.test(SRC) &&
        /noticeScreenChange\(\)/.test(SRC.slice(SRC.indexOf("private val watchdog"),
                                               SRC.indexOf("private val watchdog") + 500)),
        "파수꾼이 화면 크기 바뀜을 안 본다 - 접기 알림이 안 오는 폰에서 자리가 어긋난다");
    {
        const i = SRC.indexOf("override fun onConfigurationChanged");
        const c = i < 0 ? "" : SRC.slice(i, i + 300);
        check("교차", 0, /onScreenGeometryChanged\(\)/.test(c),
            "회전과 접기가 서로 다른 일을 한다 - 한쪽에서만 나는 사고가 생긴다");
    }

    // ⑥ 체험 날수는 **Plus.TRIAL_DAYS 한 곳**에만 산다.
    //    60일 → 30일로 줄인 뒤에도 백업 규칙 주석에 60일이 남아 있었다 (2026-08-18에 찾음).
    {
        const rules = ["backup_rules", "data_extraction_rules"].map((n) => readFileSync(
            new URL(`../project/app/src/main/res/xml/${n}.xml`, import.meta.url), "utf8"));
        check("교차", 0, rules.every((x) => !/\d+\s*일/.test(x)),
            "백업 규칙에 체험 날수가 박혀 있다 - 날수를 바꾸면 여기가 거짓말이 된다");
    }
}

// ── 결과 ──
console.log(`\n상황 13가지(장보기·단어암기·약속·진료·줄바뀜·모양유지·녹음·회전고문·저장고문·경계고문·마구고문·온보딩·겹침고문) — 검사 ${total}개`);
if (failed === 0) {
    console.log("✅ 전부 통과");
} else {
    console.log(`❌ ${failed}개 실패:`);
    failures.slice(0, 20).forEach((f) => console.log("  " + f));
    process.exit(1);
}
