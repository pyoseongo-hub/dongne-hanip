#!/usr/bin/env python3
"""
🖼 출시 준비 안내 그림 만들기.

사용자 요청(2026-08-09): **"1번부터 알기 쉽게 이미지 포함 설명해."**

⚠️ 이건 **실제 화면 캡처가 아니라 그린 모형**이다. 나는 사용자의 깃허브 화면을 볼 수 없다.
   글자 위치는 진짜와 다를 수 있다 — **'무엇을 찾아 누르면 되는지'를 알려 주는 그림**이다.

돌리는 법:  python3 memozzang/tools/안내그림-만들기.py
글꼴은 `그래픽-만들기.py` 와 같은 캐시를 쓴다.
"""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "store_assets", "guide")
CACHE = os.path.join(HERE, ".font-cache")

# H 는 '그릴 수 있는 최대 높이'다. 다 그린 뒤 crop_save 가 남는 여백을 잘라 낸다.
# ⚠️ 내용이 H 를 넘으면 **그림이 잘린다** — 2026-08-09 에 실제로 아래가 잘려 나갔다.
W, H = 860, 1700
BG = (247, 248, 250)
CARD = (255, 255, 255)
LINE = (216, 222, 228)
TEXT = (31, 35, 40)
MUTED = (110, 119, 129)
GREEN = (31, 136, 61)
RED = (207, 34, 46)
BLUE = (9, 105, 218)
YELLOW_BG = (255, 248, 197)


def f(name, size):
    return ImageFont.truetype(os.path.join(CACHE, name + ".ttf"), size)


def card(d, box, r=14, fill=CARD, outline=LINE, w=2):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=w)


def arrow(d, x1, y1, x2, y2, color=RED, w=6):
    d.line((x1, y1, x2, y2), fill=color, width=w)
    # 화살촉
    import math
    a = math.atan2(y2 - y1, x2 - x1)
    for s in (-0.5, 0.5):
        d.line((x2, y2, x2 - 22 * math.cos(a + s), y2 - 22 * math.sin(a + s)), fill=color, width=w)


def crop_save(img, bottom, name):
    """아래 빈 데를 잘라 낸다. 폰에서 보는 그림이라 빈 여백이 길면 답답하다."""
    os.makedirs(OUT, exist_ok=True)
    img.crop((0, 0, W, min(H, int(bottom)))).save(os.path.join(OUT, name))


def header(d, num, title, sub=""):
    d.rounded_rectangle((0, 0, W, 118), radius=0, fill=(26, 31, 42))
    d.ellipse((34, 30, 92, 88), fill=(255, 203, 77))
    tw = d.textlength(str(num), font=f("BlackHanSans", 34))
    d.text((63 - tw / 2, 40), str(num), font=f("BlackHanSans", 34), fill=(26, 31, 42))
    d.text((112, 30), title, font=f("BlackHanSans", 33), fill=(255, 255, 255))
    if sub:
        d.text((112, 74), sub, font=f("NotoSansKR", 20), fill=(154, 163, 181))


def note(d, y, text, color=RED, bg=(255, 235, 238)):
    lines = text.split("\n")
    h = 26 + len(lines) * 34
    d.rounded_rectangle((36, y, W - 36, y + h), radius=12, fill=bg)
    d.rounded_rectangle((36, y, 44, y + h), radius=4, fill=color)
    for i, ln in enumerate(lines):
        d.text((62, y + 14 + i * 34), ln, font=f("NotoSansKR", 21), fill=TEXT)
    return y + h + 22


# ─────────────────────────────────────────────────────────────
def step1():
    """시크릿 만들러 가는 길"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 1, "비밀번호 시크릿 만들기", "깃허브 저장소 - Settings 안")

    y = 150
    d.text((40, y), "1) 저장소 화면 맨 위 탭에서 Settings 를 찾습니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 96))
    tabs = ["Code", "Issues", "Actions", "Settings"]
    tx = 60
    for t in tabs:
        on = t == "Settings"
        tw = d.textlength(t, font=f("NotoSansKR", 22))
        if on:
            d.rounded_rectangle((tx - 14, y + 24, tx + tw + 14, y + 68), radius=10, fill=(255, 235, 238))
        d.text((tx, y + 34), t, font=f("NotoSansKR", 22), fill=RED if on else MUTED)
        tx += tw + 52
    arrow(d, W - 150, y + 140, W - 175, y + 80)
    y += 175

    d.text((40, y), "2) 왼쪽 목록에서 이것을 누릅니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    items = ["General", "Collaborators", "Branches",
             "Secrets and variables", "Actions", "Pages"]
    card(d, (36, y, W - 36, y + 60 * len(items) + 24))
    for i, it in enumerate(items):
        iy = y + 18 + i * 60
        hit = it == "Secrets and variables"
        sub = it == "Actions"
        if hit or sub:
            d.rounded_rectangle((52, iy - 6, W - 52, iy + 46), radius=10, fill=(255, 235, 238))
        d.text((72 if not sub else 108, iy + 4),
               ("" if hit else "") + it, font=f("NotoSansKR", 23),
               fill=RED if (hit or sub) else MUTED)
    y += 60 * len(items) + 50

    y = note(d, y, "Secrets and variables 를 누르면 그 아래 Actions 가 펼쳐집니다.\n그 Actions 를 한 번 더 누르세요.", RED)

    # 🚨 실제로 여기서 갈렸다 (2026-08-09). 사용자가 계정 설정으로 들어갔다.
    #    깃허브에는 'Settings' 가 두 군데 있고 이름이 똑같다. 이게 함정이다.
    y = note(d, y, "Settings 가 두 군데 있습니다. 헷갈리기 쉽습니다.", RED, YELLOW_BG)
    card(d, (36, y, W - 36, y + 176))
    d.text((60, y + 20), "틀린 곳 (내 계정 설정)", font=f("NotoSansKR", 20), fill=RED)
    d.text((60, y + 52), "github.com/settings/profile", font=f("NotoSansKR", 21), fill=MUTED)
    d.text((60, y + 96), "맞는 곳 (저장소 설정)", font=f("NotoSansKR", 20), fill=GREEN)
    d.text((60, y + 128), "github.com/pyoseongo-hub/dongne-hanip/settings",
           font=f("NotoSansKR", 21), fill=GREEN)
    y += 200

    note(d, y, "빠른 길: 아래 주소를 그대로 치면 바로 그 화면입니다\n"
               ".../dongne-hanip/settings/secrets/actions", BLUE, (221, 244, 255))
    y += 40

    os.makedirs(OUT, exist_ok=True)
    crop_save(img, y + 130, "1-시크릿-찾아가기.png")


def step2():
    """시크릿 입력"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 2, "비밀번호 넣기", "New repository secret")

    y = 150
    d.rounded_rectangle((W - 330, y, W - 36, y + 62), radius=10, fill=GREEN)
    d.text((W - 306, y + 16), "New repository secret", font=f("NotoSansKR", 20), fill=(255, 255, 255))
    arrow(d, W - 420, y + 120, W - 300, y + 70)
    y += 150

    d.text((40, y), "Name (이름) — 한 글자도 틀리면 안 됩니다", font=f("NotoSansKR", 22), fill=TEXT)
    y += 42
    card(d, (36, y, W - 36, y + 72))
    d.text((60, y + 20), "UPLOAD_KEYSTORE_PASSWORD", font=f("NotoSansKR", 25), fill=BLUE)
    y += 100

    d.text((40, y), "Secret (값) — 직접 정하는 비밀번호", font=f("NotoSansKR", 22), fill=TEXT)
    y += 42
    card(d, (36, y, W - 36, y + 72))
    d.text((60, y + 20), "**********", font=f("NotoSansKR", 25), fill=TEXT)
    y += 100

    d.rounded_rectangle((36, y, 250, y + 62), radius=10, fill=GREEN)
    d.text((84, y + 16), "Add secret", font=f("NotoSansKR", 22), fill=(255, 255, 255))
    y += 100

    y = note(d, y, "- 6자 이상이어야 합니다 (짧으면 열쇠 만들기가 실패합니다)\n- 이 비밀번호는 나중에 또 씁니다. 어딘가에 적어 두세요", RED)
    note(d, y, "이름은 대문자와 밑줄(_)까지 똑같아야 합니다.\n복사해서 붙여 넣는 것이 가장 안전합니다.", BLUE, (221, 244, 255))

    crop_save(img, y + 210, "2-시크릿-넣기.png")


def step3():
    """워크플로 실행 — Run workflow 버튼 찾기"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 3, "Run workflow 버튼 찾기", "Actions 탭")

    y = 150
    # 🚨 사용자가 여기서 막혔다 (2026-08-10): "Run workflow 어디에 있지?"
    #    'All workflows' 화면에는 그 버튼이 **없다.** 워크플로 하나를 고른 뒤에야 나온다.
    y = note(d, y, "'All workflows' 화면에는 이 버튼이 없습니다.\n워크플로 하나를 고른 뒤에야 나타납니다.", RED, YELLOW_BG)

    d.text((40, y), "1) 왼쪽 목록 맨 아래 'Show more workflows...' 를 누릅니다",
           font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    flows = ["Fetch TourAPI photos", "Show more workflows...", "메모짱 업로드 키 만들기"]
    card(d, (36, y, W - 36, y + 60 * len(flows) + 24))
    for i, fl in enumerate(flows):
        iy = y + 18 + i * 60
        hit = "업로드 키" in fl
        more = "Show more" in fl
        if hit or more:
            d.rounded_rectangle((52, iy - 6, W - 52, iy + 46), radius=10, fill=(255, 235, 238))
        d.text((72, iy + 4), fl, font=f("NotoSansKR", 23),
               fill=BLUE if more else (RED if hit else MUTED))
    y += 60 * len(flows) + 20
    d.text((40, y), "   (목록이 길어 접혀 있습니다. 펴야 보입니다)",
           font=f("NotoSansKR", 19), fill=MUTED)
    y += 56

    d.text((40, y), "2) 그 워크플로를 누르면 파란 띠가 나옵니다",
           font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 96), fill=(221, 244, 255), outline=(9, 105, 218))
    d.text((60, y + 34), "This workflow has a workflow_dispatch",
           font=f("NotoSansKR", 19), fill=TEXT)
    d.rounded_rectangle((W - 260, y + 24, W - 60, y + 74), radius=10, fill=(246, 248, 250),
                        outline=(140, 149, 159), width=2)
    d.text((W - 240, y + 36), "Run workflow", font=f("NotoSansKR", 20), fill=TEXT)
    arrow(d, W - 300, y + 150, W - 180, y + 86)
    y += 190

    d.text((40, y), "3) 그 버튼을 누르면 칸이 펼쳐집니다",
           font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 260))
    d.text((60, y + 20), "Use workflow from", font=f("NotoSansKR", 19), fill=MUTED)
    d.rounded_rectangle((60, y + 50, 420, y + 100), radius=10, outline=LINE, width=2)
    d.text((84, y + 62), "Branch: claude/new-session...", font=f("NotoSansKR", 19), fill=MUTED)
    d.text((60, y + 116), "정말 새로 만들려면 적으세요", font=f("NotoSansKR", 19), fill=MUTED)
    d.rounded_rectangle((60, y + 146, W - 60, y + 204), radius=10, outline=BLUE, width=3)
    d.text((84, y + 158), "새로만들기", font=f("BlackHanSans", 28), fill=BLUE)
    d.rounded_rectangle((60, y + 214, 280, y + 250), radius=8, fill=GREEN)
    d.text((100, y + 220), "Run workflow", font=f("NotoSansKR", 19), fill=(255, 255, 255))
    y += 290

    y = note(d, y, "브랜치 칸은 기본값 그대로 두세요.", BLUE, (221, 244, 255))
    note(d, y, "빠른 길: 아래 주소를 그대로 치면 2)번 화면입니다\n"
               ".../actions/workflows/memozzang-keystore.yml", BLUE, (221, 244, 255))
    y += 130

    crop_save(img, y + 40, "3-실행하기.png")


def step4():
    """결과 받기 + 시크릿 3개"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 4, "받아서 시크릿 3개 더", "그리고 백업, 기록 삭제")

    y = 150
    d.text((40, y), "1) 초록불이 되면 맨 아래 Artifacts 에서 받습니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 84))
    d.text((60, y + 26), "memozzang-upload-key", font=f("NotoSansKR", 24), fill=BLUE)
    y += 116

    d.text((40, y), "2) 안의 keystore-base64.txt 를 열어 글자 전부 복사", font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 76), fill=(240, 242, 245))
    d.text((58, y + 26), "MIIKvgIBAzCCCm...  (아주 긴 한 줄)", font=f("NotoSansKR", 20), fill=MUTED)
    y += 110

    d.text((40, y), "3) 시크릿 3개를 더 만듭니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    rows = [("UPLOAD_KEYSTORE_BASE64", "방금 복사한 긴 글자"),
            ("UPLOAD_KEY_ALIAS", "memozzang"),
            ("UPLOAD_KEY_PASSWORD", "1번에서 정한 비밀번호와 같게")]
    card(d, (36, y, W - 36, y + 78 * len(rows) + 20))
    for i, (k, v) in enumerate(rows):
        iy = y + 16 + i * 78
        d.text((62, iy), k, font=f("NotoSansKR", 21), fill=BLUE)
        d.text((62, iy + 34), v, font=f("NotoSansKR", 19), fill=MUTED)
    y += 78 * len(rows) + 46

    y = note(d, y, "4) .jks 파일을 여러 곳에 백업하세요\n    (드라이브, 자신에게 메일, USB)", RED, YELLOW_BG)
    note(d, y, "5) 그다음 이 실행 기록을 Actions 에서 삭제하세요\n    받은 파일 안에 열쇠가 그대로 들어 있습니다", RED)

    crop_save(img, y + 210, "4-받아서-시크릿.png")


def step5():
    """개인정보처리방침 주소 만들기 — 공개 저장소 하나"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 5, "개인정보처리방침 주소", "공개 저장소 하나를 새로 만든다")

    y = 150
    # 🚨 이 저장소는 비공개라 Pages 를 못 켠다. 그래서 '새' 저장소가 필요하다.
    y = note(d, y, "지금 이 저장소(dongne-hanip)는 비공개입니다.\n"
                   "비공개는 Pages 가 유료라서, 공개 저장소를 하나 더 만듭니다.",
             RED, YELLOW_BG)

    d.text((40, y), "1) github.com/new 로 갑니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 250))
    d.text((60, y + 22), "Repository name", font=f("NotoSansKR", 19), fill=MUTED)
    d.rounded_rectangle((60, y + 52, W - 60, y + 104), radius=8, fill=(240, 242, 245), outline=BLUE, width=2)
    d.text((76, y + 66), "memozzang-privacy", font=f("NotoSansKR", 23), fill=BLUE)
    for i, (label, on) in enumerate([("Public   (반드시 이것)", True), ("Private", False)]):
        iy = y + 126 + i * 48
        d.ellipse((62, iy + 4, 84, iy + 26), outline=GREEN if on else LINE, width=3,
                  fill=GREEN if on else None)
        d.text((100, iy), label, font=f("NotoSansKR", 22), fill=GREEN if on else MUTED)
    # ⚠️ Noto Sans KR 에 없는 글자(☐ ← →)를 쓰면 두부(네모)로 나온다. 평범한 글자만 쓴다.
    d.text((60, y + 222), "Add a README 는 체크 안 해도 됩니다",
           font=f("NotoSansKR", 19), fill=MUTED)
    y += 282

    y = note(d, y, "Public 을 고르지 않으면 Pages 가 안 켜집니다.\n"
                   "앱 소스는 이 저장소에 넣지 않습니다 — 방침 한 장뿐입니다.", RED)

    d.text((40, y), "2) 만들어지면 creating a new file 을 누릅니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 96))
    d.text((60, y + 30), "creating a new file", font=f("NotoSansKR", 23), fill=BLUE)
    y += 128

    d.text((40, y), "3) 파일 이름을 정확히 이렇게 적습니다", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 84), fill=(240, 242, 245))
    d.text((60, y + 26), "index.html", font=f("NotoSansKR", 25), fill=BLUE)
    y += 116

    note(d, y, "이름이 index.html 이어야 주소를 열었을 때 바로 보입니다.\n"
               "다른 이름이면 주소 뒤에 파일 이름까지 붙여야 합니다.", BLUE, (221, 244, 255))
    y += 130

    crop_save(img, y + 60, "5-공개저장소-만들기.png")


def step6():
    """내용 복사 + Pages 켜기"""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    header(d, 6, "내용 붙여넣고 Pages 켜기", "여기까지 하면 주소가 생긴다")

    y = 150
    d.text((40, y), "1) 방침 글은 이미 써 뒀습니다. 이 주소로 갑니다", font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 118), fill=(240, 242, 245))
    d.text((58, y + 24), "github.com/pyoseongo-hub/dongne-hanip/blob/", font=f("NotoSansKR", 19), fill=BLUE)
    d.text((58, y + 54), "claude/new-notepad-app-qfpi64/memozzang/", font=f("NotoSansKR", 19), fill=BLUE)
    d.text((58, y + 84), "store_assets/privacy-policy.html", font=f("NotoSansKR", 19), fill=BLUE)
    y += 150

    y = note(d, y, "파일이 열리면 오른쪽 위에 복사 단추(네모 두 개)가 있습니다.\n"
                   "한 번 누르면 글 전체가 복사됩니다. 드래그할 필요 없습니다.",
             BLUE, (221, 244, 255))

    d.text((40, y), "2) 새 저장소의 index.html 칸에 붙여넣고 Commit", font=f("NotoSansKR", 22), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 84))
    d.rounded_rectangle((W - 250, y + 20, W - 60, y + 66), radius=10, fill=GREEN)
    tw = d.textlength("Commit changes", font=f("NotoSansKR", 20))
    d.text((W - 155 - tw / 2, y + 32), "Commit changes", font=f("NotoSansKR", 20), fill=(255, 255, 255))
    y += 116

    d.text((40, y), "3) 그 저장소의 Settings 안, Pages", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 200))
    d.text((60, y + 20), "Branch", font=f("NotoSansKR", 20), fill=MUTED)
    d.rounded_rectangle((60, y + 52, 300, y + 100), radius=8, fill=(240, 242, 245), outline=BLUE, width=2)
    d.text((80, y + 64), "main", font=f("NotoSansKR", 22), fill=BLUE)
    d.rounded_rectangle((320, y + 52, 560, y + 100), radius=8, fill=(240, 242, 245), outline=BLUE, width=2)
    d.text((340, y + 64), "/ (root)", font=f("NotoSansKR", 22), fill=BLUE)
    d.rounded_rectangle((60, y + 124, 200, y + 172), radius=10, fill=GREEN)
    d.text((100, y + 136), "Save", font=f("NotoSansKR", 22), fill=(255, 255, 255))
    y += 232

    y = note(d, y, "Save 를 누르고 1~2분 기다리면 주소가 살아납니다.\n"
                   "바로 열면 404 가 뜰 수 있습니다 — 조금 기다렸다 새로고침하세요.", RED, YELLOW_BG)

    d.text((40, y), "4) 완성되는 주소", font=f("NotoSansKR", 23), fill=TEXT)
    y += 46
    card(d, (36, y, W - 36, y + 84), fill=(232, 248, 236))
    d.text((58, y + 26), "pyoseongo-hub.github.io/memozzang-privacy/",
           font=f("NotoSansKR", 21), fill=GREEN)
    y += 116

    note(d, y, "이 주소를 Play Console 의 '개인정보처리방침' 칸에 넣습니다.", GREEN, (232, 248, 236))
    y += 100

    crop_save(img, y + 60, "6-내용넣고-Pages.png")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    step1(); step2(); step3(); step4(); step5(); step6()
    print("만들었습니다:", os.path.relpath(OUT))
    for n in sorted(os.listdir(OUT)):
        print("  ", n)
