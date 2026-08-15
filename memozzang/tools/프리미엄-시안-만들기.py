#!/usr/bin/env python3
"""💳 프리미엄 화면(PlusActivity) 시안 — 눈으로 보고 고르려고 만든 것.

사용자 요청(2026-08-15): *"샘플 만들어 줘. 보고 비교하게."*

앱을 빌드해서 폰에 깔고 열어 봐야 알 수 있는 것을, **먼저 그려서 고른다.**
문구·차례를 한 번 정하면 14개 언어를 다 고쳐야 하므로, 고르기 전에 보는 편이 싸다.

⚠️ **이건 그림이지 앱이 아니다.** 진짜 화면은 PlusActivity.kt 가 그린다 —
   시안에서 고른 뒤에는 반드시 코드도 같이 고칠 것. 안 그러면 여기 그림이 거짓말이 된다.
⚠️ 문구는 **Lang.kt 에 실제로 들어 있는 한국어 그대로** 옮겨 적었다.
   지어낸 문구를 시안에 넣으면 고르고 나서 "이 말은 어디 갔지"가 된다.

돌리는 법:  python3 memozzang/tools/프리미엄-시안-만들기.py
"""
import os
import subprocess
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "시안-프리미엄")
CHROME = "/opt/pw-browsers/chromium"

# 앱이 실제로 쓰는 색 (PlusActivity.kt / OverlayService.kt 와 같아야 한다)
BG = "#0A0D13"
CARD = "#1B212C"
CARD_LINE = "#262D3A"
FREE_BG = "#161B24"
FREE_LINE = "#232B38"
GREEN_BG = "#13251A"
GREEN_LINE = "#2E6B45"
GREEN = "#8CD9A6"
GOLD = "#FFD54F"
GOLD_SOFT = "#FFE082"
PRICE_BG = "#2A2413"
PRICE_LINE = "#7A6420"
TEXT = "#F2F4F8"
DIM = "#9AA3B5"
BODY = "#C7CCD8"

CSS = f"""
* {{ margin:0; padding:0; box-sizing:border-box; }}
body {{
  width:1080px; height:2340px; overflow:hidden; background:{BG};
  font-family:"Noto Sans KR","Malgun Gothic",sans-serif; color:{TEXT};
  padding:58px 52px; display:flex; flex-direction:column; gap:0;
}}
h1 {{ font-size:52px; font-weight:900; letter-spacing:-1.5px; }}
.sub {{ font-size:27px; color:{DIM}; margin-top:12px; line-height:1.45; }}
.card {{ border-radius:34px; padding:34px 38px; }}
.head {{ background:{GREEN_BG}; border:3px solid {GREEN_LINE}; }}
.days {{ font-size:64px; font-weight:900; color:{GREEN}; }}
.of {{ font-size:26px; color:#8FA79A; margin-top:8px; }}
.after {{ font-size:27px; color:#CFE3D6; margin-top:22px; line-height:1.5; }}
.secT {{ font-size:36px; font-weight:900; margin-top:38px; }}
.secS {{ font-size:25px; color:{DIM}; margin-top:8px; line-height:1.45; }}
.freeCard {{ background:{FREE_BG}; border:3px solid {FREE_LINE}; margin-top:18px; }}
.freeCard div {{ font-size:27px; color:{BODY}; padding:11px 0; line-height:1.4; }}
.item {{ background:{CARD}; border:3px solid {CARD_LINE}; margin-top:18px; }}
.itemT {{ font-size:31px; font-weight:900; color:{GOLD_SOFT}; }}
.itemB {{ font-size:26px; color:{BODY}; margin-top:10px; line-height:1.45; }}
.price {{ background:{PRICE_BG}; border:3px solid {PRICE_LINE}; margin-top:30px; }}
.won {{ font-size:58px; font-weight:900; color:{GOLD}; }}
.wonS {{ font-size:27px; color:#E8DFC4; margin-top:14px; line-height:1.5; }}
.buy {{ background:{GOLD}; color:#141414; font-size:34px; font-weight:900;
       text-align:center; border-radius:44px; padding:30px; margin-top:26px; }}
.note {{ font-size:24px; color:#7C8598; margin-top:22px; line-height:1.45; }}
.hrow {{ display:flex; align-items:center; }}
.hrow h1 {{ flex:1; }}
.x {{ font-size:40px; color:#9AA3B5; padding:0 10px; }}
.close {{ text-align:center; font-size:30px; color:#9AA3B5; border:3px solid #2C3442;
         border-radius:40px; padding:26px; margin-top:26px; }}
/* 안 B — 무료·프리미엄을 나란히 */
.cols {{ display:flex; gap:22px; margin-top:22px; }}
.col {{ flex:1; border-radius:34px; padding:30px 26px; }}
.colT {{ font-size:31px; font-weight:900; margin-bottom:18px; }}
.col div.l {{ font-size:24px; color:{BODY}; padding:9px 0; line-height:1.35; }}
"""

FREE = [
    "화면 위 메모와 터치 통과 — 이 앱의 전부입니다",
    "메모 개수 제한 없음",
    "모드 — 큰글씨·형광·파스텔",
    "글자 크기·색·테두리 — 잘 보이는 것에는 값을 받지 않습니다",
    "비상 끄기 — 갇혔을 때 빠져나오는 길",
    "광고 없음 · 인터넷 권한 없음",
    "14개 언어",
]

PREM = [
    # ✂️ '한 벌로 꾸미기'는 2026-08-15 에 뺐다 (사용자: "모드와 겹치고 헷갈려").
    #    대신 고를 것을 크게 늘렸다 — 모양 5→16, 스티커 5→11 (2026-08-15 두 번에 걸쳐).
    ("글꼴  20", "손글씨·붓글씨·굵고 큰 글씨까지 갈래별로. 앱 용량은 안 늘어납니다."),
    ("메모지 모양  16", "하트·포스트잇·말풍선·생각풍선·찢은 종이·뭉게구름·꼬리표·티켓·리본 배너·알약·물결, 그리고 선만 두르는 것 — 테만·두 겹 테·점선 테·모서리만·밑줄."),
    ("스티커  11", "하트·별·반짝·체크·꽃·리본·고양이 발자국·클로버·달·왕관·나비. 전부 저희가 직접 그렸습니다."),
    ("움직임  3", "살랑·숨쉬기·반짝. 눈에 익어 안 보이게 되는 것을 막아 줍니다."),
    ("글자 효과  3", "네온·그라데이션·무지개."),
    ("알람 전부", "시각 알람·소리·진동·매일 반복·미리 알리는 깜박임까지."),
    ("확인 메모", "가스불·문단속. 누르면 언제 확인했는지가 남습니다."),
    ("자리 옮김", "확인 안 한 메모가 조금씩 자리를 옮깁니다."),
]

PRICE_SUB = "한 번 결제로 평생 프리미엄. 앞으로 나오는 업데이트도 전부 포함입니다."
BUY = "평생 프리미엄"
NOTE = "체험 기간에는 아무것도 잠기지 않습니다. 먼저 써 보시고 정하세요."


def head_card():
    return f"""
    <div class="card head">
      <div class="days">47일 남았습니다</div>
      <div class="of">프리미엄 체험 14일째 / 60일</div>
      <div class="after">끝나면 무료 버전으로 바뀝니다. 적어 두신 메모는 그대로 남고,
        이미 꾸며 둔 메모도 그대로 보입니다.</div>
    </div>"""


def price_block():
    return f"""
    <div class="card price">
      <div class="won">3,000원</div>
      <div class="wonS">{PRICE_SUB}</div>
    </div>
    <div class="buy">{BUY}</div>
    <div class="note">{NOTE}</div>
    <div class="close">닫기</div>"""


# ── 안 A — 지금 코드에 들어 있는 차례 (숫자 → 무료 → 프리미엄 → 값) ──────
def plan_a():
    items = "".join(
        f'<div class="card item"><div class="itemT">{t}</div>'
        f'<div class="itemB">{b}</div></div>' for t, b in PREM[:4]
    )
    frees = "".join(f"<div>· {x}</div>" for x in FREE)
    return f"""
    <h1>메모짱 프리미엄</h1>
    <div class="sub">낱개로 팔지 않습니다. 전부 한 묶음입니다.</div>
    {head_card()}
    <div class="secT">🆓 무료 버전</div>
    <div class="secS">광고 없이 평생 무료입니다. 값을 안 내셔도 이만큼은 계속 쓰십니다.</div>
    <div class="card freeCard">{frees}</div>
    <div class="secT">🔒 프리미엄 버전</div>
    <div class="secS">이 45가지가 전부 들어 있습니다  (아래로 더)</div>
    {items}"""


# ── 안 B — **나란히 비교**. 무료와 프리미엄을 한눈에 견준다 ────────────
#    "사는 게 이익이다"를 말로 하지 않고 **표로 보여 준다.**
def plan_b():
    frees = "".join(f'<div class="l">· {x}</div>' for x in FREE)
    prems = "".join(f'<div class="l">· {t}</div>' for t, _ in PREM)
    return f"""
    <div class="hrow"><h1>메모짱 프리미엄</h1><div class="x">✕</div></div>
    {head_card()}
    <div class="cols">
      <div class="col" style="background:{FREE_BG};border:3px solid {FREE_LINE}">
        <div class="colT" style="color:{TEXT}">🆓 무료</div>{frees}
      </div>
      <div class="col" style="background:{CARD};border:3px solid {GOLD}">
        <div class="colT" style="color:{GOLD}">🔒 프리미엄</div>{prems}
      </div>
    </div>
    {price_block()}"""


# ── 안 C — **값과 결론을 맨 위로.** 이미 마음이 기운 사람에게 가장 짧은 길 ──
def plan_c():
    frees = "".join(f"<div>· {x}</div>" for x in FREE[:4])
    items = "".join(
        f'<div class="card item"><div class="itemT">{t}</div>'
        f'<div class="itemB">{b}</div></div>' for t, b in PREM[:3]
    )
    return f"""
    <h1>한 번 결제로<br>평생 프리미엄</h1>
    <div class="sub">업데이트도 전부 포함입니다. 매달 나가는 것이 없습니다.</div>
    <div class="card price" style="margin-top:26px">
      <div class="won">3,000원</div>
      <div class="wonS">지금은 체험 중이라 아직 안 내셔도 됩니다 — 47일 남았습니다.</div>
    </div>
    <div class="buy">평생 프리미엄</div>
    <div class="secT">🔒 무엇이 들어 있나  45가지</div>
    {items}
    <div class="secT">🆓 안 사셔도 평생 무료</div>
    <div class="card freeCard">{frees}</div>"""


# ✅ **안B 로 정해졌다** (2026-08-15 사용자). 지금 앱에 들어 있는 것이 안B 다.
#    안A·안C 는 왜 안 골랐는지 남기려고 그대로 둔다 — 다음에 또 흔들릴 때 여기를 본다.
PLANS = [("안B-정해진안.png", plan_b()), ("안A-안쓴안.png", plan_a()), ("안C-안쓴안.png", plan_c())]

os.makedirs(OUT, exist_ok=True)
made = []
for name, body in PLANS:
    page = os.path.join(OUT, name.replace(".png", ".html"))
    open(page, "w", encoding="utf-8").write(
        f'<meta charset="utf-8"><style>{CSS}</style>{body}')
    png = os.path.join(OUT, name)
    subprocess.run([
        CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
        "--window-size=1080,2340", "--force-device-scale-factor=1",
        f"--screenshot={png}", "--virtual-time-budget=3000", "file://" + page,
    ], check=True, capture_output=True)
    made.append(png)
    print("만듦:", name)

# 모아보기 — 셋을 나란히 놓아야 '비교'가 된다
ims = [Image.open(p) for p in made]
sm = [i.resize((i.width // 3, i.height // 3)) for i in ims]
sheet = Image.new("RGB", (sm[0].width * 3 + 48, sm[0].height + 24), "#05070A")
x = 12
for t in sm:
    sheet.paste(t, (x, 12))
    x += t.width + 12
sheet.save(os.path.join(OUT, "모아보기.png"))
print("모아보기 만듦")
