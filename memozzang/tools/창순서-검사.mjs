#!/usr/bin/env node
import fsMod from 'node:fs';
/**
 * 🧪 창 순서 · 터치 전달 시나리오 검사
 *
 * 왜 만들었나 (2026-08-08):
 *   "두어 번 터치하고 밀리는 느낌 들더니 다시 먹통."
 *   원인은 **창 순서**였다. 안드로이드는 addView 로 붙인 창을 맨 위에 올린다.
 *   모드를 바꿀 때마다 전체 화면 편집 레이어를 뗐다 붙이니, 두 번째 편집 모드부터
 *   그 레이어가 **모드 원 위에** 올라앉아 원을 누를 수도, 화면을 만질 수도 없었다.
 *
 *   눈으로 코드를 봐서는 안 보이는 종류의 버그다. 창 순서는 머릿속에 안 그려진다.
 *   그래서 **WindowManager 를 흉내 내서 직접 눌러 본다.**
 *
 * ⚠️ 이건 모형이지 실기기가 아니다. 안드로이드의 진짜 동작 중
 *    "addView 한 창이 맨 위로 간다" 하나만 흉내 낸다. 그 하나가 이번 원인이었다.
 *
 * 돌리는 법:  node memozzang/tools/창순서-검사.mjs
 */

// ─────────────────────────────────────────────────────────────
// 흉내 낸 WindowManager
// ─────────────────────────────────────────────────────────────
const W = 1080, H = 2400;

class FakeWM {
  constructor() { this.windows = []; }            // [0] 이 맨 아래, 마지막이 맨 위
  addView(w) {
    if (this.windows.includes(w)) throw new Error(`이미 붙어 있다: ${w.name}`);
    this.windows.push(w);                          // ← 안드로이드와 같다: 새 창이 맨 위
  }
  removeViewImmediate(w) {
    const i = this.windows.indexOf(w);
    if (i < 0) throw new Error(`붙어 있지 않다: ${w.name}`);
    this.windows.splice(i, 1);
  }
  /** 이 좌표를 누르면 어느 창이 받나. 아무도 안 받으면 'APP'(아래 앱). */
  touchAt(x, y) {
    for (let i = this.windows.length - 1; i >= 0; i--) {
      const w = this.windows[i];
      if (!w.touchable) continue;                  // FLAG_NOT_TOUCHABLE = 통과
      if (x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h) return w.name;
    }
    return 'APP';
  }
  names() { return this.windows.map(w => w.name); }
}

const win = (name, { x = 0, y = 0, w = W, h = H, touchable = true }) =>
  ({ name, x, y, w, h, touchable });

// ─────────────────────────────────────────────────────────────
// OverlayService 를 그대로 옮긴 모형
//   fixed=true  → 지금 코드 (bringControlToFront 있음)
//   fixed=false → b69c1536 ~ 1589abcf 의 코드 (그 호출이 없음)
// ─────────────────────────────────────────────────────────────
const CTRL = 48 * 3;                               // dp → px (density 3 가정)

class Service {
  constructor(wm, { fixed, memos }) {
    this.wm = wm; this.fixed = fixed;
    this.memos = memos;                            // [{x,y,w,h}]
    this.editMode = true;
    this.layerAttached = false;
    this.passViews = [];
    this.memoLayer = win('편집레이어', { touchable: true });
    this.ctrl = win('원', { x: W - CTRL - 36, y: 270, w: CTRL, h: CTRL });
  }

  start() {                                        // onCreate 와 같은 순서
    this.attachEditLayer();
    this.wm.addView(this.ctrl);                    // 원을 나중에 → 처음엔 원이 위
    this.ctrlAttached = true;
  }

  bringControlToFront() {
    if (!this.ctrlAttached) return;
    this.wm.removeViewImmediate(this.ctrl);
    this.wm.addView(this.ctrl);
  }

  attachEditLayer() {
    if (this.layerAttached) return;
    this.wm.addView(this.memoLayer);
    this.layerAttached = true;
    if (this.fixed) this.bringControlToFront();    // ← 이 한 줄이 이번 수정의 전부
  }

  detachEditLayer() {
    if (!this.layerAttached) return;
    this.wm.removeViewImmediate(this.memoLayer);
    this.layerAttached = false;
  }

  clearPassViews() {
    this.passViews.forEach(v => this.wm.removeViewImmediate(v));
    this.passViews = [];
  }

  rebuildPassViews() {
    this.clearPassViews();
    if (this.editMode) return;
    this.memos.forEach((m, i) => {
      const v = win(`메모${i}`, { ...m, touchable: false });   // FLAG_NOT_TOUCHABLE
      this.wm.addView(v); this.passViews.push(v);
    });
    if (this.fixed && this.passViews.length) this.bringControlToFront();
  }

  /** 원을 톡 누른 결과. 원이 안 눌리면 모드가 안 바뀐다 — 실제와 같다. */
  tapControl() {
    const hit = this.wm.touchAt(this.ctrl.x + CTRL / 2, this.ctrl.y + CTRL / 2);
    if (hit !== '원') return { ok: false, blockedBy: hit };
    this.toggleMode();
    return { ok: true };
  }

  toggleMode() {
    this.editMode = !this.editMode;
    if (this.editMode) { this.clearPassViews(); this.attachEditLayer(); }
    else { this.detachEditLayer(); this.rebuildPassViews(); }
    this.enforceLayerState();
  }

  enforceLayerState() {
    if (this.editMode && !this.layerAttached) this.attachEditLayer();
    if (!this.editMode && this.layerAttached) this.detachEditLayer();
  }

  quit() {
    this.clearPassViews();
    this.detachEditLayer();
    this.wm.removeViewImmediate(this.ctrl); this.ctrlAttached = false;
  }
}

// ─────────────────────────────────────────────────────────────
// 시나리오
// ─────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  ❌ ${name}${detail ? ' — ' + detail : ''}`); }
};

/** 메모 하나는 일부러 원과 겹쳐 둔다 (5번 시나리오용) */
const MEMOS = [
  { x: 90, y: 480, w: 420, h: 120 },
  { x: W - 300, y: 250, w: 280, h: 110 },   // 원과 겹침
];

function 시나리오1_열번_번갈아_누르기(fixed) {
  console.log(`\n[1] 원을 열 번 번갈아 누르기 (fixed=${fixed})`);
  const wm = new FakeWM(); const s = new Service(wm, { fixed, memos: MEMOS });
  s.start();
  for (let i = 1; i <= 10; i++) {
    const r = s.tapControl();
    if (!r.ok) {
      check(`${i}번째 누르기`, false, `'${r.blockedBy}' 가 원을 덮고 있다`);
      return false;
    }
  }
  check('열 번 모두 눌린다', true);
  return true;
}

function 시나리오2_활성화모드_아래앱_터치() {
  console.log('\n[2] 활성화 모드 — 메모 없는 자리를 누르면 아래 앱이 받아야 한다');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: true, memos: MEMOS });
  s.start(); s.tapControl();                       // → 활성화 모드
  check('빈 자리 → APP', wm.touchAt(540, 1600) === 'APP', wm.touchAt(540, 1600));
  check('메모 위 → APP (통과 창)', wm.touchAt(150, 520) === 'APP', wm.touchAt(150, 520));
  check('전체 화면 창이 없다', !wm.names().includes('편집레이어'), wm.names().join(','));
}

function 시나리오3_편집모드_레이어가_받는다() {
  console.log('\n[3] 편집 모드 — 화면 가운데는 편집 레이어가 받아야 한다');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: true, memos: MEMOS });
  s.start();
  check('가운데 → 편집레이어', wm.touchAt(540, 1600) === '편집레이어', wm.touchAt(540, 1600));
  s.tapControl(); s.tapControl();                  // 활성화 → 다시 편집
  check('두 번째 편집 모드에서도 원이 위', wm.touchAt(s.ctrl.x + 60, s.ctrl.y + 60) === '원',
    wm.touchAt(s.ctrl.x + 60, s.ctrl.y + 60));
}

function 시나리오4_창이_쌓이지_않는다() {
  console.log('\n[4] 스무 번 오가도 창이 쌓이지 않아야 한다 ("밀리는 느낌")');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: true, memos: MEMOS });
  s.start();
  for (let i = 0; i < 20; i++) s.tapControl();
  const max = MEMOS.length + 2;                    // 메모들 + 편집레이어/원
  check(`창 개수 ${wm.windows.length} ≤ ${max}`, wm.windows.length <= max, wm.names().join(','));
}

function 시나리오5_메모가_원을_가리지_않는다() {
  console.log('\n[5] 원과 겹치는 메모가 있어도 원이 위에 보여야 한다');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: true, memos: MEMOS });
  s.start(); s.tapControl();                       // 활성화 모드
  const top = wm.names()[wm.names().length - 1];
  check('맨 위 창이 원', top === '원', top);
  // 메모2(780..1060 × 250..360) 와 원(900..1044 × 270..414) 이 실제로 겹치는 자리
  const [ox, oy] = [960, 320];
  check('겹친 자리를 눌러도 원', wm.touchAt(ox, oy) === '원', wm.touchAt(ox, oy));
}

function 시나리오6_끄면_창이_하나도_없다() {
  console.log('\n[6] 길게 눌러 끄면 창이 하나도 남지 않아야 한다');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: true, memos: MEMOS });
  s.start(); s.tapControl(); s.quit();
  check('남은 창 0개', wm.windows.length === 0, wm.names().join(','));
  check('아무 데나 눌러도 APP', wm.touchAt(540, 1200) === 'APP');
}

function 시나리오7_옛_코드는_실패해야_한다() {
  console.log('\n[7] 되돌림 검사 — 고치기 전 코드는 반드시 실패해야 한다');
  const wm = new FakeWM(); const s = new Service(wm, { fixed: false, memos: MEMOS });
  s.start();
  const r1 = s.tapControl();                       // 편집 → 활성화
  const r2 = s.tapControl();                       // 활성화 → 편집 (여기서 레이어가 위로)
  const r3 = s.tapControl();                       // ← 여기서 막혔어야 한다
  check('1번째 눌림', r1.ok);
  check('2번째 눌림', r2.ok);
  check('3번째는 막힌다 (= 사용자가 겪은 먹통)', !r3.ok && r3.blockedBy === '편집레이어',
    r3.ok ? '눌려 버렸다 — 검사가 원인을 못 잡고 있다' : r3.blockedBy);
}

/**
 * 소스를 직접 읽어 규칙을 지키는지 본다.
 * 모형이 아무리 통과해도 **실제 코드에 새 addView 가 생기면** 같은 버그가 되살아난다.
 */
function 시나리오8_소스에서_규칙_확인() {
  console.log('\n[8] 소스 검사 — 새 창을 붙인 뒤 반드시 원을 맨 위로 올리는가');
  const fs = fsMod;
  const path = new URL('../project/app/src/main/java/com/pyoseongo/memozzang/OverlayService.kt',
    import.meta.url);
  const lines = fs.readFileSync(path, 'utf8').split('\n');
  let sites = 0, bad = [];
  lines.forEach((l, i) => {
    if (!l.includes('wm.addView(')) return;
    if (l.includes('ctrlButton')) return;                 // 원 자신은 대상이 아니다
    sites++;
    // 12줄: addView 와 bringControlToFront 사이에 실패 로그(onFailure)와
    // 주석이 끼면서 8줄로는 모자라게 됐다 (2026-08-12 가상 폰 검사 진단 로그 추가)
    const 뒤 = lines.slice(i, i + 12).join('\n');
    if (!뒤.includes('bringControlToFront()')) bad.push(i + 1);
  });
  check(`원 아닌 addView ${sites}곳 모두 뒤에 bringControlToFront`, bad.length === 0,
    bad.length ? `${bad.join(', ')}번째 줄` : '');
  // 🚨 setView 에 그냥 넣은 뷰는 스크롤되지 않는다 → 화면보다 길면 잘리고 손이 안 닿는다.
  //    2026-08-08: 글자 크기 슬라이더와 음성 메모가 통째로 그 상태였다.
  // dialogRoot 는 scroll 을 품은 틀이다 (2026-08-12 점멸 안내 ⬇ 화살표를 띄우려고 감쌈).
  // 틀 자체는 스크롤이 아니니, 그 틀이 정말 scroll 을 품는지까지 같이 본다.
  const setViews = lines.filter(l => l.includes('.setView('));
  const rootHasScroll =
    /val dialogRoot = FrameLayout\(this\)\.apply \{[\s\S]{0,40}addView\(scroll\)/.test(lines.join('\n'));
  check(`setView ${setViews.length}곳 모두 스크롤 안에 있다`,
    setViews.every(l => /setView\(\s*scroll/.test(l) ||
      (/setView\(\s*dialogRoot/.test(l) && rootHasScroll)),
    setViews.filter(l => !/setView\(\s*(scroll|dialogRoot)/.test(l)).join(' / '));

  // 슬라이더는 ① 스크롤과 안 싸우고 ② 오른쪽에 넘길 자리를 비워 둬야 한다.
  const bars = lines.filter(l => l.includes('SeekBar(this).apply {')).length;
  const guards = lines.filter(l => l.includes('keepDragInScroll()')).length - 1;  // 정의 줄 제외
  check(`슬라이더 ${bars}개 모두 keepDragInScroll`, bars > 0 && bars === guards, `가드 ${guards}개`);
  // sliderParams()/thickParams() 를 '정의'하는 줄들은 세면 안 된다 — 쓰는 곳만 센다
  // (thickParams 는 2026-08-11 "바 형태로" 개편 때 생긴 두꺼운 띠용)
  const defAt = lines.findIndex(l => l.includes('private fun sliderParams'));
  const defAt2 = lines.findIndex(l => l.includes('fun thickParams'));
  const 쓰는곳 = lines.filter((l, i) => (i < defAt || i > defAt + 5) &&
    (defAt2 < 0 || i < defAt2 || i > defAt2 + 2) &&
    /sliderParams\(\)|thickParams\(\)|marginEnd = dp\(SCROLL_STRIP\)/.test(l));
  const strips = 쓰는곳.length;
  check(`슬라이더 ${bars}개 모두 오른쪽 띠를 비운다`, bars === strips, `띠 ${strips}개`);

  check('붙인 창을 뗄 때 removeViewImmediate 를 쓴다',
    !lines.some(l => /wm\.removeView\(/.test(l) && !l.includes('ctrlButton')),
    '지연 삭제(removeView)가 남아 있으면 창이 쌓인다');
}

console.log('🧪 메모짱 창 순서 · 터치 전달 검사');
시나리오1_열번_번갈아_누르기(true);
시나리오2_활성화모드_아래앱_터치();
시나리오3_편집모드_레이어가_받는다();
시나리오4_창이_쌓이지_않는다();
시나리오5_메모가_원을_가리지_않는다();
시나리오6_끄면_창이_하나도_없다();
시나리오7_옛_코드는_실패해야_한다();
시나리오8_소스에서_규칙_확인();
시나리오9_오버레이_위에서_화면열기();



/**
 * [9] **오버레이 창 위에서 앱 화면을 열 때** (2026-08-15 사용자가 잡아 줌:
 * *"여기를 누르면 자연스럽게 넘어가는 게 아니고 화면을 내리거나 취소.
 *   소비자가 알기 어렵게 해 놨어."*).
 *
 * 🚨 편집창은 **오버레이 창**이라 앱 화면(Activity)보다 위에 있다.
 *    그냥 startActivity 하면 화면이 **편집창 뒤에서 열려 안 보인다** —
 *    누른 사람은 "아무 일도 안 났네"라고 느낀다.
 * → 열기 전에 편집창을 **감추고**(hide, dismiss 아님 — 적던 내용이 살아야 한다),
 *   화면이 닫히면 신호를 받아 **도로 보여 준다**.
 */
function 시나리오9_오버레이_위에서_화면열기() {
  console.log('\n[9] 오버레이 창 위에서 앱 화면을 열 때');
  const fs = fsMod;
  const dir = '../project/app/src/main/java/com/pyoseongo/memozzang/';
  const OS = fs.readFileSync(new URL(dir + 'OverlayService.kt', import.meta.url), 'utf8');
  const PA = fs.readFileSync(new URL(dir + 'PlusActivity.kt', import.meta.url), 'utf8');
  const openPlus = /private fun openPlus\(\) \{[\s\S]*?\n    \}/.exec(OS)?.[0] ?? '';
  check('화면을 열기 전에 편집창을 감춘다', /editDialog\?\.hide\(\)/.test(openPlus), '');
  check('감추는 것이지 닫는 것이 아니다 (적던 내용이 산다)',
    !/editDialog\?\.dismiss\(\)/.test(openPlus), '');
  check('화면이 닫히면 서비스에 알린다', PA.includes('ACTION_PLUS_CLOSED'), '');
  check('우리가 감춘 경우에만 도로 보여 준다 (옛 창 되살리기 방지)',
    /plusHidDialog/.test(OS), '');
}

console.log(`\n합계: ✅ ${pass}  ❌ ${fail}`);
process.exit(fail ? 1 : 0);
