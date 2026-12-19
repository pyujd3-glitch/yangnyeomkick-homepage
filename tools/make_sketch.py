"""웍 사진(배경 투명)에서 같은 모양의 스케치 선을 만든다.
사용: python3 tools/make_sketch.py 입력.webp 출력.webp
연필 스케치(color dodge) + 외곽선을 먹색 선으로, 배경은 투명."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

INK = (122, 38, 44)
src, dst = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32)
a = im[..., 3] / 255
gray = (im[..., :3] @ [.299, .587, .114]) * a + 255 * (1 - a)   # 투명한 곳은 흰색
gray = nd.median_filter(gray, 3)                                 # 웍 표면 잔점 줄이기
# 연필 스케치: 회색 / (흐린 반전) 로 명암 경계만 남김
blur = nd.gaussian_filter(255 - gray, 6)
dodge = np.clip(gray * 255 / np.maximum(1, 255 - blur), 0, 255)
line = np.clip((232 - dodge) / 115, 0, 1) ** 1.3                # 0=종이, 1=선
# 외곽선: 투명/불투명 경계
edge = nd.morphological_gradient((a > .5).astype(np.float32), size=3)
edge = nd.gaussian_filter(edge, .8)
line = np.clip(np.maximum(line * .85, edge * 1.3), 0, 1)
line[line < .16] = 0
out = np.zeros(im.shape, np.uint8)
out[..., :3] = INK
out[..., 3] = (line * 255).astype(np.uint8)
Image.fromarray(out).save(dst, quality=90, method=6)
print("saved", dst)
