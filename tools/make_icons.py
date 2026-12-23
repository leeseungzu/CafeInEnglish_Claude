"""파비콘·앱 아이콘(2026-12-24 최종본): 파란 배경 카영 캐릭터(assets/mascot-src.png).
사이트 머리 로고·공유 이미지 로고(logo-mark.png)도 같은 캐릭터.
실행: python3 tools/make_icons.py → assets/ 아래 icon-512/192, apple-touch-icon, favicon-32/48/96, favicon.ico, favicon.svg, logo-mark.png, logo-mark-s.webp
바꾼 뒤에는 build.py의 아이콘 ?v= 숫자를 올린다."""
from pathlib import Path
import base64, io
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "assets"

SRC = Image.open(A / "mascot-src.png").convert("RGB")
BG = (57, 105, 252)  # 원본 배경의 대표 파랑


def subject_mask(im):
    """배경 파랑(B가 R보다 훨씬 큼)이 아닌 곳 = 캐릭터"""
    r, _, b = im.split()
    return ImageChops.subtract(b, r).point(lambda v: 255 if v < 90 else 0)


MASK = subject_mask(SRC)
X0, Y0, X1, Y1 = MASK.getbbox()
SUB_CX, SUB_CY, SUB_H = (X0 + X1) / 2, (Y0 + Y1) / 2, Y1 - Y0
# 원본 가장자리의 줄무늬가 남지 않게, 캐릭터 둘레만 살리고 나머지는 단색 파랑으로 채운다
CLEAN = Image.composite(SRC, Image.new("RGB", SRC.size, BG),
                        MASK.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(4)))


def mascot(size, fill, radius=0.0, scale=4):
    """fill: 캔버스 높이 대비 캐릭터 높이. 안드로이드 마스커블 안전영역(지름 80%) 때문에 앱 아이콘은 작게.
    radius: 모서리 둥글기(크기 대비). 0이면 꽉 찬 정사각형(아이폰·안드로이드가 알아서 잘라 줌)"""
    S = size * scale
    k = S * fill / SUB_H
    w = round(SRC.width * k)
    cv = Image.new("RGB", (S, S), BG)
    cv.paste(CLEAN.resize((w, w), Image.LANCZOS), (round(S / 2 - SUB_CX * k), round(S / 2 - SUB_CY * k)))
    out = cv.convert("RGBA")
    if radius:
        r = Image.new("L", (S, S), 0); ImageDraw.Draw(r).rounded_rectangle((0, 0, S - 1, S - 1), int(S * radius), fill=255)
        out.putalpha(r)
    return out.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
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
