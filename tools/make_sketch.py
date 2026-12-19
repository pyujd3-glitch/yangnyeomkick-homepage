"""웍 사진(배경 투명)에서 손그림 같은 가는 윤곽선 스케치를 만든다 (사용자가 고른 예전 손그림 느낌).
사용: pip install opencv-python-headless scipy
      python3 tools/make_sketch.py docs/source-images/page1-wok-photo.webp assets/home/page1-sketch.webp
색을 뭉쳐(mean shift) 큰 경계만 윤곽선으로 따고, 짧은 선·작은 점·웍 몸통 안쪽 무늬는 지운다.
웍 몸통 영역(body)은 page1-wok-photo 좌표에 맞춘 값이라 사진이 바뀌면 다시 맞춰야 한다."""
import sys, cv2, numpy as np
from scipy import ndimage as nd
src, dst = sys.argv[1], sys.argv[2]
sp, sr, lo, hi, minlen, width = 12, 40, 40, 110, 140, 2   # 색 뭉치기, 윤곽 민감도, 최소 선 길이, 선 굵기
im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
a = im[..., 3].astype(np.float32) / 255
bgr = (im[..., :3] * a[..., None] + 255 * (1 - a[..., None])).astype(np.uint8)
sm = cv2.pyrMeanShiftFiltering(bgr, sp, sr)
sm = cv2.bilateralFilter(sm, 9, 60, 9)
g = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY)
ed = cv2.Canny(g, lo, hi)
ed |= cv2.Canny((a > .5).astype(np.uint8) * 255, 50, 150)
cs, _ = cv2.findContours(ed, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
H, W = a.shape
canvas = np.zeros((H * 2, W * 2), np.uint8)
# 웍 몸통(앞쪽 테두리 아래 금속면): 안쪽 선은 지워 A처럼 비워 둠
body = np.array([(40,365),(150,452),(300,507),(500,527),(700,507),(850,462),(912,402),(900,470),(820,600),(700,700),(500,760),(300,740),(150,640),(60,500)], np.int32)
bm = np.zeros((H, W), np.uint8); cv2.fillPoly(bm, [body], 1)
bm = cv2.erode(bm, np.ones((31, 31), np.uint8))
n = 0
for c in cs:
    L = cv2.arcLength(c, False)
    if L < minlen: continue
    pts = c[:, 0, :]
    inb = bm[pts[:, 1], pts[:, 0]].mean()
    if inb > .5: continue
    x, y, w, h = cv2.boundingRect(c)
    if w * w + h * h < 45 * 45: continue   # 작은 점·얼룩
    low = (pts[:, 1] > 690).mean()
    if low > .5 and L < 280: continue      # 웍 아래 불꽃: 굵직한 선만
    p = c[:, 0, :].astype(np.float32)
    p = np.stack([nd.gaussian_filter1d(p[:, 0], 3, mode='nearest'), nd.gaussian_filter1d(p[:, 1], 3, mode='nearest')], 1)
    cv2.polylines(canvas, [np.round(p * 2 * 16).astype(np.int32)], False, 255, width, cv2.LINE_AA, shift=4)
    n += 1
line = cv2.resize(canvas, (W, H), interpolation=cv2.INTER_AREA)
out = np.zeros((H, W, 4), np.uint8); out[..., 0] = 44; out[..., 1] = 38; out[..., 2] = 122; out[..., 3] = line
cv2.imwrite(dst, out, [cv2.IMWRITE_WEBP_QUALITY, 95])
print(n, 'contours')
