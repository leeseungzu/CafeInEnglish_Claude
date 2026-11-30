"""파비콘·앱 아이콘(2026-11-29~): 파란 배경 카영 캐릭터(assets/mascot-src.png).
사이트 머리 로고·공유 이미지 로고(logo-mark.png)도 같은 캐릭터.
실행: python3 tools/make_icons.py → assets/ 아래 icon-512/192, apple-touch-icon, favicon-32, favicon.svg, logo-mark.png"""
from pathlib import Path
import base64, io
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "assets"
FONT = ROOT / "fonts" / "PretendardVariable.ttf"
INK, CREAM, LIME = (42, 26, 18), (244, 238, 228), (205, 235, 91)


def mark(size, radius=0.0, scale=4):
    """radius: 모서리 둥글기(크기 대비). 0이면 꽉 찬 정사각형(아이폰·안드로이드가 알아서 잘라 줌)"""
    S = size * scale
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, S - 1, S - 1), int(S * radius), fill=INK)
    k = S / 420
    f = ImageFont.truetype(str(FONT), int(300 * k)); f.set_variation_by_axes([800])
    d.text((S / 2 - 34 * k, S / 2 + 6 * k), "C", font=f, fill=CREAM, anchor="mm")
    d.ellipse((S / 2 + 76 * k, S / 2 + 56 * k, S / 2 + 124 * k, S / 2 + 104 * k), fill=LIME)
    return im.resize((size, size), Image.LANCZOS)


SRC = Image.open(A / "mascot-src.png").convert("RGB")
BG = SRC.getpixel((6, 6))
# 캐릭터(모자 포함) 영역: 원본 1254px 기준 x 100~1127, y 30~1205
SUB_CX, SUB_CY, SUB_H = 613.5, 617.5, 1175


def mascot(size, fill, radius=0.0, scale=4):
    """fill: 캔버스 높이 대비 캐릭터 높이. 안드로이드 마스커블 안전영역(지름 80%) 때문에 앱 아이콘은 작게."""
    S = size * scale
    k = S * fill / SUB_H
    w = round(SRC.width * k)
    img = SRC.resize((w, w), Image.LANCZOS)
    m = Image.new("L", (w, w), 0); f = max(2, int(w * .035))
    ImageDraw.Draw(m).rectangle((f, f, w - f, w - f), fill=255); m = m.filter(ImageFilter.GaussianBlur(f / 2))
    cv = Image.new("RGB", (S, S), BG)
    cv.paste(img, (round(S / 2 - SUB_CX * k), round(S / 2 - SUB_CY * k)), m)
    out = cv.convert("RGBA")
    if radius:
        r = Image.new("L", (S, S), 0); ImageDraw.Draw(r).rounded_rectangle((0, 0, S - 1, S - 1), int(S * radius), fill=255)
        out.putalpha(r)
    return out.resize((size, size), Image.LANCZOS)


mascot(512, .74).save(A / "icon-512.png", optimize=True)
mascot(192, .74).save(A / "icon-192.png", optimize=True)
mascot(180, .84).convert("RGB").save(A / "apple-touch-icon.png", optimize=True)
mascot(32, .95, .22).save(A / "favicon-32.png", optimize=True)
# 구글 검색·유튜브 링크 아이콘용: 48의 배수 크기 + 사이트 루트 favicon.ico (2026-11-30)
mascot(48, .95, .22).save(A / "favicon-48.png", optimize=True)
mascot(96, .95, .22).save(A / "favicon-96.png", optimize=True)
mascot(256, .95, .22).save(A / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
mascot(240, .95, .24).save(A / "logo-mark.png", optimize=True)
# 사이트 머리 로고·글쓴이 서명용 작은 파일(34px × 3배). 큰 PNG(88KB)를 그대로 쓰면 모바일 속도가 떨어짐 (2026-11-30)
mascot(120, .95, .24).save(A / "logo-mark-s.webp", quality=90, method=6)
buf = io.BytesIO(); mascot(96, .95, .22).save(buf, "PNG", optimize=True)
(A / "favicon.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 96 96">'
    f'<image width="96" height="96" href="data:image/png;base64,{base64.b64encode(buf.getvalue()).decode()}"/></svg>', "utf-8")
print("icons ok")
