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
let seed = 20260810;
function rand() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
}
const ri = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (arr) => arr[ri(0, arr.length - 1)];

// ── 상수 (MemoStore.kt companion object 와 같아야 한다) ──
const ALARM_OFF = 0, ALARM_SHOW = 1, ALARM_SOUND = 2;
const CONFIRM_OFF = 0, CONFIRM_ONCE = 1, CONFIRM_DAILY = 2;
const CONFIRM_KEEP_MS = 60 * 60 * 1000;
const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;

// ── Memo (MemoStore.kt data class 의 검사에 필요한 부분) ──
function memo(over = {}) {
    return {
        text: "메모", x: ri(0, 900), y: ri(100, 1800), size: ri(14, 120),
        color: ri(0, 0xffffff), bgAlpha: ri(0, 200), font: "sans-serif", outline: ri(0, 20),
        alarmMode: ALARM_OFF, alarmHour: 8, alarmMinute: 0,
        alarmDaily: true, alarmShown: false,
        confirmMode: CONFIRM_OFF, confirmedAt: 0, driftStep: 0, confirmBlink: true,
        blinkBefore: 0, alarmTomorrow: false, alarmTomorrowAt: 0,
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
        o.alarmTomorrowAt = m.alarmTomorrowAt;
    }
    if (m.confirmMode !== CONFIRM_OFF) {
        o.confirmMode = m.confirmMode; o.confirmedAt = m.confirmedAt;
        o.driftStep = m.driftStep; o.confirmBlink = m.confirmBlink;
    }
    const j = JSON.parse(JSON.stringify(o));   // 디스크 왕복
    return {
        ...memoDefaults(), text: j.text, x: j.x, y: j.y, size: j.size, color: j.color,
        bgAlpha: j.bgAlpha ?? 120, font: j.font ?? "sans-serif", outline: j.outline ?? 6,
        alarmMode: j.alarmMode ?? ALARM_OFF, alarmHour: j.alarmHour ?? 8,
        alarmMinute: j.alarmMinute ?? 0, alarmDaily: j.alarmDaily ?? true,
        alarmShown: j.alarmShown ?? false,
        confirmMode: j.confirmMode ?? CONFIRM_OFF, confirmedAt: j.confirmedAt ?? 0,
        driftStep: j.driftStep ?? 0, confirmBlink: j.confirmBlink ?? true,
        blinkBefore: j.blinkBefore ?? 0, alarmTomorrow: j.alarmTomorrow ?? false,
        alarmTomorrowAt: j.alarmTomorrowAt ?? 0,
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
// 저녁에 장을 보고 확인을 누른다 → ✓가 1시간 보이다가 사라져야 한다.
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

    // 확인 후 1시간 안: ✓와 함께 보이되 더는 깜박이지 않는다
    t = confirmedAt + ri(1, 59) * MIN;
    check("장보기", run, visibleInPass(m, t), "확인 직후인데 ✓가 안 보인다");
    check("장보기", run, !blinking(m, t), "확인이 끝났는데 깜박인다");
    check("장보기", run, !touchable(m, t), "확인이 끝났는데 아직 눌린다");

    // 1시간 뒤: 사라진다 (사용자: "확인창도 지우거나 사라지게")
    t = confirmedAt + CONFIRM_KEEP_MS + ri(1, 120) * MIN;
    check("장보기", run, !visibleInPass(m, t), "확인 1시간이 지났는데 남아 있다");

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

// ── 결과 ──
console.log(`\n상황 4가지 × 100회 — 검사 ${total}개`);
if (failed === 0) {
    console.log("✅ 전부 통과");
} else {
    console.log(`❌ ${failed}개 실패:`);
    failures.slice(0, 20).forEach((f) => console.log("  " + f));
    process.exit(1);
}
