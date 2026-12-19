"""HOME PAGE 1 스케치(벡터 선)를 만든다. 결과는 index.html의 <g id="p1Sketch"> 안에 그대로 들어간다.
사용: pip install opencv-python-headless scipy
      python3 tools/make_sketch.py > /tmp/sketch.txt   (출력된 <g>…</g>로 index.html의 #p1Sketch를 바꾼다)
- 바깥 윤곽(불꽃·웍 테두리·손·팔): 웍 사진(배경 투명)의 윤곽을 매끈한 곡선으로 딴다.
- 안쪽 선(웍 입술선·몸통·손잡이·손가락·양파·당근): 아래 INNER에 사진 좌표(1536x1024)로 직접 그린 곡선.
- 목이버섯: ear()가 물결 주름 모양을 만든다.
사용자가 예전 손그림처럼 '깔끔한 선'을 원해서, 사진을 자동으로 선으로 바꾸는 방식(잔선이 많음)은 쓰지 않는다."""
import math, re, sys
import cv2, numpy as np
from scipy import ndimage as nd

PHOTO = "docs/source-images/page1-wok-photo.webp"

def catmull(pts, closed):
    n = len(pts); out = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(n if closed else n - 1):
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]; p1 = pts[i]; p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else p2
        c1 = p1 + (p2 - p0) / 6; c2 = p2 - (p3 - p1) / 6
        out += f" C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}"
    return out

def outline():
    im = cv2.imread(PHOTO, cv2.IMREAD_UNCHANGED)
    a = cv2.morphologyEx((im[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cs, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)[:, 0, :].astype(np.float32)
    c = np.stack([nd.gaussian_filter1d(c[:, 0], 8, mode="wrap"), nd.gaussian_filter1d(c[:, 1], 8, mode="wrap")], 1)[::10]
    keep = c[:, 0] < 1531                       # 화면 오른쪽 끝(팔이 잘리는 곳)은 선을 긋지 않음
    idx = np.where(~keep)[0]
    if len(idx):
        s = (idx.max() + 1) % len(c); c = np.roll(c, -s, axis=0)[np.roll(keep, -s)]
    return catmull(c, False)

def ear(cx, cy, rx, ry, rot, seed):
    rnd = np.random.default_rng(seed); ph = rnd.uniform(0, 6.28, 3)
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    r = 1 + .13 * np.sin(6 * th + ph[0]) + .06 * np.sin(11 * th + ph[1])
    x, y = rx * r * np.cos(th), ry * r * np.sin(th); cr, sr = math.cos(rot), math.sin(rot)
    d = catmull(np.stack([cx + x * cr - y * sr, cy + x * sr + y * cr], 1), True) + " Z"
    folds = []
    for k, s in ((.45, 1), (.15, -1)):
        t = np.linspace(-.8, .8, 9); fx = rx * t * .8; fy = ry * (k * s + .12 * np.sin(t * 7 + ph[2]))
        folds.append(catmull(np.stack([cx + fx * cr - fy * sr, cy + fx * sr + fy * cr], 1), False))
    return f'<path d="{d}"/><path d="{folds[0]} {folds[1]}" opacity=".55"/>'

INNER = """<!-- 웍 테두리: 윗선은 바깥 윤곽, 앞쪽 입술선 -->
<path d="M38 352 C90 420 250 492 470 514 C650 528 830 470 924 398"/>
<path d="M60 360 C120 410 260 470 470 490" opacity=".5"/>
<!-- 웍 몸통 (불꽃과 경계) -->
<path d="M40 372 C52 470 120 600 250 690 C340 748 420 766 500 766 C640 764 760 700 840 600 C880 540 905 480 922 420"/>
<!-- 리벳·목 -->
<circle cx="913" cy="455" r="9"/><circle cx="895" cy="505" r="8"/>
<path d="M922 398 C935 392 948 388 958 386 M928 430 C940 420 952 415 962 412"/>
<!-- 손잡이 쇠고리 -->
<path d="M958 376 L1016 364 L1024 438 L966 452 Z"/>
<path d="M962 392 L1018 381 M966 436 L1022 424" opacity=".6"/>
<!-- 나무 손잡이 -->
<path d="M1018 364 C1100 345 1200 325 1290 308 M1024 438 C1100 422 1170 410 1230 400"/>
<path d="M1060 380 C1120 368 1170 360 1215 350 M1080 410 C1130 400 1160 394 1190 388" opacity=".45"/>
<!-- 엄지 -->
<path d="M1232 318 C1200 322 1160 322 1140 330 C1128 336 1132 350 1150 352 C1180 352 1215 342 1245 330"/>
<path d="M1138 330 C1146 322 1160 318 1172 318" opacity=".6"/>
<!-- 손가락 (집게~새끼) -->
<path d="M1290 312 C1278 330 1278 380 1286 420 C1290 440 1306 446 1322 438"/>
<path d="M1300 310 C1318 300 1338 302 1342 318 C1346 350 1344 400 1338 430"/>
<path d="M1342 316 C1356 300 1378 302 1382 318 C1386 350 1384 390 1378 420"/>
<path d="M1382 318 C1394 304 1412 306 1416 322 C1420 350 1416 378 1408 398"/>
<path d="M1310 318 C1318 312 1330 312 1334 320 M1352 318 C1360 312 1372 312 1376 320 M1390 322 C1398 316 1408 316 1412 324" opacity=".6"/>
<!-- 손등·팔 주름 -->
<path d="M1250 262 C1280 250 1310 246 1340 250 M1440 220 C1460 240 1470 262 1466 290" opacity=".5"/>
<!-- 재료: 당근 -->
<path d="M150 442 C190 420 240 410 292 408 C250 428 200 442 150 442 Z"/>
<path d="M272 502 C320 470 380 450 432 444 C400 470 340 496 272 502 Z"/>
<path d="M505 400 C540 404 575 418 595 436 C560 434 528 420 505 400 Z"/>
<path d="M560 520 C590 500 630 480 662 474 C640 495 600 514 560 520 Z"/>
<path d="M592 478 C605 455 625 435 646 424 C638 448 618 468 592 478 Z"/>
<!-- 재료: 양파 -->
<path d="M302 370 C288 410 300 448 352 466 C380 474 400 462 402 448 C360 440 322 410 302 370 Z"/>
<path d="M316 384 C322 412 346 438 378 452" opacity=".5"/>
<path d="M418 510 C470 520 560 500 600 452 C614 432 620 405 622 386 C598 420 540 468 470 482 C440 488 420 496 418 510 Z"/>
<path d="M436 500 C500 498 570 466 606 418" opacity=".5"/>
<path d="M418 470 C408 490 412 512 432 518 M160 470 C166 446 194 432 222 434 C236 446 232 466 214 474 C196 480 176 480 160 470 Z"/>
<!-- 재료: 목이버섯 (주름진 덩어리) -->
<path d="M398 392 C402 372 424 366 436 378 C444 362 468 362 474 378 C488 370 506 380 502 398 C516 410 508 432 492 432 C494 450 474 458 462 446 C450 460 426 456 424 440 C404 444 392 428 404 414 C392 408 390 398 398 392 Z"/>
<path d="M212 446 C214 430 234 426 244 438 C256 428 278 432 280 448 C298 452 302 474 288 484 C294 500 276 508 264 498 C254 510 232 506 230 492 C214 494 204 478 214 468 C204 460 204 450 212 446 Z"/>
<path d="M638 412 C640 398 660 392 670 404 C680 394 700 396 704 410 C716 402 734 410 732 426 C750 430 760 446 750 458 C766 466 770 482 756 488 C744 494 730 486 726 478 C714 490 694 488 690 474 C676 484 656 478 658 464 C642 462 634 446 646 436 C634 430 630 418 638 412 Z"/>
<!-- 불꽃 안쪽 결 -->
<path d="M70 300 C60 250 90 210 110 170 C125 140 120 110 140 80" opacity=".55"/>
<path d="M40 560 C70 600 90 650 140 690 M300 790 C320 820 330 850 320 880 M420 800 C430 830 440 850 430 880" opacity=".55"/>
<path d="M800 620 C830 600 860 580 880 560 M700 720 C740 700 780 680 820 650" opacity=".55"/>
"""

mush = ear(452, 410, 52, 38, -.2, 1) + ear(256, 467, 44, 33, .15, 2) + ear(698, 442, 62, 38, .2, 3)
inner = re.sub(r"<!-- 재료: 목이버섯.*?(?=<!-- 불꽃 안쪽 결)", "<!-- 재료: 목이버섯 (물결 주름) -->\n" + mush + "\n", INNER, flags=re.S)
inner = inner.replace('<path d="M60 360 C120 410 260 470 470 490" opacity=".5"/>\n', "")
sys.stdout.write(f'<g id="p1Sketch" class="p1-line"><path d="{outline()}"/>\n{inner}</g>')
