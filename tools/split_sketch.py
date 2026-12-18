"""HOME PAGE 1용 스케치 분리 스크립트.
docs/source-images/page1-sketch.webp (웍+불꽃+손 스케치 한 장)을
  assets/home/page1-wok.webp  : 손을 지우고 가려졌던 손잡이를 다시 그린 웍·불꽃 (투명 배경)
  assets/home/page1-hand.webp : 손만 잘라내고 팔을 오른쪽으로 연장한 레이어 (x=1060부터)
로 나눈다. 실행: python3 tools/split_sketch.py   (필요: pillow numpy scipy)
손잡이 좌표·손 다각형은 이 스케치에 맞춘 측정값이라 스케치를 바꾸면 다시 맞춰야 한다."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
SRC=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'docs','source-images','page1-sketch.webp')
OUT=os.path.join(ROOT,'assets','home')
im=np.asarray(Image.open(SRC).convert('RGB')).astype(float)
H,W=im.shape[:2]
bg=np.array([254,235,239.]); cream=np.array([245,239,227.])
d=np.sqrt(((im-bg)**2).sum(2))
# 손잡이 안쪽 영역 찾기 (선으로 막힌 칸 중 손 근처에서 가장 큰 칸)
walls=ndi.binary_dilation(d>45,iterations=2); walls[:,-3:]=True
lab,_=ndi.label(~walls)
ids,c=np.unique(lab[100:620,1004:],return_counts=True)
hid=[i for i,cc in sorted(zip(ids,c),key=lambda t:-t[1]) if i not in (0,lab[5,5])][0]
handle=ndi.binary_fill_holes(ndi.binary_closing(lab==hid,iterations=5)); handle[:,:1004]=False
a=np.clip((d-10)/120,0,1)                       # 선 농도
INK=np.array([122,38,44.])                       # 스케치 선 색

# ---------- 손잡이 기하 (측정값) ----------
import numpy.polynomial.polynomial as P
tx=[1004,1024,1044,1064,1084,1104,1124,1264,1284,1304,1324,1344]
ty=[443,432,416,411,400,391,382,321,312,305,297,289]
tc=P.polyfit(tx,ty,2)
def top(x): return P.polyval(x,tc)-1.5
def bot(x): return P.polyval(x,tc)+43+9*(x-1004)/348+1.5
X0,X1=1004,1352

# ---------- 웍 레이어 ----------
wa=a.copy()
zone=np.zeros((H,W),bool); zone[120:600,1004:]=True
wa[zone]=0
wok=np.zeros((H,W,4)); wok[...,:3]=INK; wok[...,3]=wa*255
wokimg=Image.fromarray(wok.astype('uint8'),'RGBA')
S=4
ov=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); dr=ImageDraw.Draw(ov)
lw=int(2.2*S); c=(122,38,44,235)
dr.line([(X0*S,top(X0)*S),(X1*S,top(X1)*S)],fill=c,width=lw)
dr.line([(X0*S,bot(X0)*S),(X1*S+6*S,bot(X1+6)*S)],fill=c,width=lw)
# 끝 마개 (둥글게)
cx=X1+4; cy=(top(X1)+bot(X1+6))/2; r=(bot(X1+6)-top(X1))/2
dr.arc([(cx-r*0.55)*S,(cy-r)*S,(cx+r*0.55)*S,(cy+r)*S],-100,100,fill=c,width=lw)
# 나뭇결
rng=np.random.default_rng(4)
for k in range(9):
    t=0.15+0.7*k/8; x1=X0+10+rng.uniform(0,60); x2=X1-rng.uniform(10,90)
    y1=top(x1)+(bot(x1)-top(x1))*t; y2=top(x2)+(bot(x2)-top(x2))*(t+rng.uniform(-.06,.06))
    dr.line([(x1*S,y1*S),(x2*S,y2*S)],fill=(122,38,44,int(rng.uniform(70,130))),width=int(1.1*S))
ov=ov.resize((W,H),Image.LANCZOS)
wokimg=Image.alpha_composite(wokimg,ov)
wokimg.save(os.path.join(OUT,'page1-wok.webp'),quality=90,method=6)

# ---------- 손 레이어 ----------
EXT=900  # 팔을 오른쪽으로 연장할 길이
poly=[(1117,366),(1128,318),(1180,268),(1240,236),(1330,198),(1536,112),(1536,300),(1420,312),(1398,360),(1372,420),(1320,446),(1250,468),(1170,470),(1150,440),(1140,418)]
pm=Image.new('L',(W,H),0); ImageDraw.Draw(pm).polygon(poly,fill=255)
pm=np.asarray(pm)>0
hd=ndi.binary_dilation(handle,iterations=3)
mask=pm & ~hd
m=Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7))
rgb=cream*(1-a[...,None])+INK*a[...,None]
hand=np.zeros((H,W+EXT,4))
hand[:, :W,:3]=rgb; hand[:, :W,3]=np.asarray(m)
handimg=Image.fromarray(hand.astype('uint8'),'RGBA')
# 팔 연장: 크림색 채우기 + 위/아래 윤곽선
ov=Image.new('RGBA',((W+EXT)*S,H*S),(0,0,0,0)); dr=ImageDraw.Draw(ov)
t0=(1530,134.5); t_sl=-0.42; b0=(1530,276); b_sl=-0.20
xe=W+EXT
dr.polygon([(t0[0]*S,t0[1]*S),(xe*S,(t0[1]+t_sl*(xe-t0[0]))*S),(xe*S,(b0[1]+b_sl*(xe-b0[0]))*S),(b0[0]*S,b0[1]*S)],fill=(245,239,227,255))
dr.line([(t0[0]*S,t0[1]*S),(xe*S,(t0[1]+t_sl*(xe-t0[0]))*S)],fill=(122,38,44,230),width=int(2*S))
dr.line([(b0[0]*S,b0[1]*S),(xe*S,(b0[1]+b_sl*(xe-b0[0]))*S)],fill=(122,38,44,230),width=int(2*S))
ov=ov.resize((W+EXT,H),Image.LANCZOS)
handimg=Image.alpha_composite(handimg,ov)
handimg=handimg.crop((1060,0,W+EXT,H))   # 손 부분만 (왼쪽 기준 x=1060)
handimg.save(os.path.join(OUT,'page1-hand.webp'),quality=90,method=6)
print('hand size',handimg.size)
