"""HOME PAGE 1 탕수육 스케치(벡터 선)를 만든다. 결과 <g id="p1Sketch">…</g> 를 표준 출력으로 낸다.
사용: pip install opencv-python-headless scipy
      python3 tools/make_dish_sketch.py > /tmp/sketch.txt   (index.html의 #p1Sketch를 이걸로 바꾼다)
좌표는 탕수육 사진(docs/source-images/page1-tangsuyuk.webp, 1339x1175) 기준.
- 튀김·당근·양파·오이: 사진을 보고 직접 정한 모양 (아래 목록)
- 목이버섯·적양배추: 사진 색으로 영역을 따서 매끈한 곡선으로
각 조각은 종이색으로 채워 앞 조각이 뒤 선을 가린다 (그리는 순서 = 뒤 → 앞)."""
import math, sys
import cv2, numpy as np
from scipy import ndimage as nd

PHOTO = "docs/source-images/page1-tangsuyuk.webp"
PAPER = "#f5efe3"

def catmull(pts, closed=True):
    n = len(pts); out = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(n if closed else n - 1):
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]; p1 = pts[i]; p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else p2
        c1 = p1 + (p2 - p0) / 6; c2 = p2 - (p3 - p1) / 6
        out += f" C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}"
    return out + (" Z" if closed else "")

def rot(x, y, cx, cy, a):
    c, s = math.cos(a), math.sin(a)
    return np.stack([cx + x * c - y * s, cy + x * s + y * c], 1)

def pork(cx, cy, rx, ry, a, seed):
    """울퉁불퉁한 튀김 덩어리 + 안쪽 바삭한 결 몇 줄"""
    rnd = np.random.default_rng(seed); ph = rnd.uniform(0, 6.28, 4)
    th = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    r = 1 + .07 * np.sin(5 * th + ph[0]) + .05 * np.sin(9 * th + ph[1]) + .03 * np.sin(14 * th + ph[2])
    d = catmull(rot(rx * r * np.cos(th), ry * r * np.sin(th), cx, cy, a))
    bumps = ""
    for k in range(3):
        bx, by = rnd.uniform(-.45, .45) * rx, rnd.uniform(-.4, .4) * ry
        t = np.linspace(-1, 1, 5); w = rnd.uniform(.12, .2) * rx
        q = rot(bx + t * w, by - (1 - t * t) * w * .45, cx, cy, a)
        bumps += catmull(q, False) + " "
    return f'<path class="pc" d="{d}"/><path class="tx" d="{bumps.strip()}"/>'

def shape(d, extra=""):
    return f'<path class="pc" d="{d}"/>' + (f'<path class="tx" d="{extra}"/>' if extra else "")

def from_mask(mask, sig, step, minlen, extra_fold=False):
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); out = ""
    for c in cs:
        if cv2.arcLength(c, True) < minlen: continue
        p = c[:, 0, :].astype(np.float32)
        p = np.stack([nd.gaussian_filter1d(p[:, 0], sig, mode="wrap"), nd.gaussian_filter1d(p[:, 1], sig, mode="wrap")], 1)[::step]
        if len(p) < 4: continue
        out += f'<path class="pc" d="{catmull(p)}"/>'
        if extra_fold:   # 목이버섯 주름: 윤곽을 안쪽으로 줄인 곡선 일부
            m = p.mean(0); q = m + (p - m) * .55; q = q[: max(4, len(q) * 2 // 3)]
            out += f'<path class="tx" d="{catmull(q, False)}"/>'
    return out

def masks():
    im = cv2.imread(PHOTO, cv2.IMREAD_UNCHANGED)
    hsv = cv2.cvtColor(cv2.bilateralFilter(im[..., :3], 11, 60, 11), cv2.COLOR_BGR2HSV)
    h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    def clean(m):
        m = m.astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        return cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    inner = cv2.distanceTransform((im[..., 3] > 128).astype(np.uint8), cv2.DIST_L2, 5) > 60
    return clean(inner & (v < 75)), clean(inner & (h >= 125) & (h <= 175) & (s > 60))

PORK = [  # (가운데 x, y, 반지름 x, y, 기울기, 모양 번호)  뒤쪽부터
    (460, 212, 100, 48, .05, 1), (255, 340, 82, 66, .2, 2), (860, 350, 122, 92, .6, 3),
    (1120, 430, 80, 112, .1, 4), (190, 492, 106, 86, .35, 5), (960, 505, 112, 74, -.1, 6),
    (1072, 700, 126, 84, .05, 7), (360, 562, 96, 80, -.3, 8), (500, 690, 96, 92, .2, 9),
    (290, 742, 116, 84, .1, 10), (670, 940, 104, 128, .2, 11), (420, 842, 46, 56, .3, 12),
    (575, 520, 136, 88, .55, 13),
]
CUKE = ["M185 295 C190 270 205 245 230 242 C255 245 270 252 275 262 C255 275 230 290 205 300 Z",
        "M330 300 C350 280 380 270 405 285 C395 305 370 320 340 318 Z"]
ONION = [  # (윤곽, 안쪽 결)
    ("M590 150 C640 140 700 145 728 165 C732 210 722 262 695 302 C660 306 620 300 590 290 C602 250 602 200 590 150 Z", "M612 170 C622 210 622 250 612 285"),
    ("M385 285 C440 260 520 245 592 240 C562 266 500 286 440 296 Z", ""),
    ("M340 330 C400 300 480 295 560 300 C590 310 606 330 600 360 C560 370 500 380 440 400 C400 415 370 430 350 420 C335 390 335 360 340 330 Z", "M365 345 C430 325 510 322 580 330"),
    ("M1100 450 C1070 500 1055 560 1060 630 C1075 600 1090 540 1108 470 Z", ""),
    ("M835 400 C810 430 800 460 815 495 C830 470 840 440 845 410 Z", ""),
    ("M150 585 C120 620 110 700 130 760 C150 795 190 800 205 790 C185 740 180 680 200 630 C215 610 230 600 235 595 C210 580 175 578 150 585 Z", "M150 620 C138 670 140 730 160 770"),
    ("M138 810 C200 800 280 820 340 860 C390 890 425 920 442 940 C400 958 330 955 270 930 C210 905 160 860 138 810 Z", "M175 830 C240 840 320 875 400 930"),
    ("M740 810 C790 800 850 820 890 840 C860 860 810 860 760 845 Z", ""),
]
CARROT = [
    "M772 250 C780 215 810 195 850 192 C865 200 860 225 840 240 C815 250 790 255 772 250 Z",
    "M648 290 C680 282 715 284 738 292 C745 320 735 350 705 365 C680 350 660 320 648 290 Z",
    "M988 285 C1030 285 1075 300 1105 335 C1060 340 1015 320 988 285 Z",
    "M585 352 L655 338 C720 360 770 380 793 400 C795 430 790 455 775 470 C735 470 700 462 670 445 C630 420 600 385 585 352 Z",
    "M360 768 C400 735 450 725 490 730 C520 745 545 765 552 790 C520 810 480 815 440 805 C400 795 375 785 360 768 Z",
    "M555 790 C560 830 545 880 520 925 C490 975 440 1010 375 1030 C395 980 425 930 460 880 C495 840 530 805 555 790 Z",
    "M600 705 C640 740 700 800 760 860 C800 900 840 930 860 948 C830 945 790 925 750 890 C690 840 640 780 600 705 Z",
    "M700 640 C720 690 760 760 800 810 C815 825 830 832 832 822 C825 780 790 720 750 670 C730 645 712 632 700 640 Z",
    "M738 592 C800 590 870 610 905 640 C930 680 960 720 975 758 C930 752 880 730 840 700 C790 665 755 630 738 592 Z",
]

def food_outline():
    """음식 전체 윤곽 (맨 뒤에 깔아 조각 사이 빈틈을 채움)"""
    im = cv2.imread(PHOTO, cv2.IMREAD_UNCHANGED)
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV); s_, v_ = hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    a = im[..., 3] > 128
    d = cv2.distanceTransform(a.astype(np.uint8), cv2.DIST_L2, 5)
    yy = np.arange(a.shape[0])[:, None]
    f = (a & ~((v_ > 205) & (s_ < 28)) & ((d > 95) | ((yy > 300) & (d > 12)))).astype(np.uint8)
    f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    f = cv2.morphologyEx(f, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    return from_mask(f, 7, 9, 600)

mush, cab = masks()
out = food_outline()
out += "".join(pork(cx, cy, rx * 1.12, ry * 1.12, a, sd) for cx, cy, rx, ry, a, sd in PORK)
out += "".join(shape(d) for d in CUKE)
out += "".join(shape(d, e) for d, e in ONION)
out += from_mask(mush, 4, 6, 90, extra_fold=True)
out += from_mask(cab, 4, 6, 90) + '<path class="tx" d="M915 860 C950 840 990 835 1030 845 M930 890 C960 880 990 880 1020 890"/>'
out += "".join(shape(d) for d in CARROT)
sys.stdout.write(f'<g id="p1Sketch" class="p1-line">{out}</g>')
