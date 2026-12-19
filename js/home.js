/* HOME PAGE 1 — Ivy Chen식 스크롤 연출
   섹션(#homeP1)은 화면보다 길고, 안쪽 .pin 이 화면에 붙어 있는 동안 스크롤 진행도 p (0 → 1)로 장면이 바뀐다.
   거꾸로 스크롤하면 거꾸로 돌아간다.
   p 0    – .06   탕수육 스케치만 (카드 A, 세로 글씨)
     .06  – .38   아래에서 위로 스케치가 음식 사진으로 칠해짐 (경계선이 위로 올라감)
     .38  – .80   접시가 아래에서 올라와 음식 밑에 맞물림.
                  카드 A는 위로 빠르게 지나가고, 카드 B·세로 글씨는 각자 다른 속도로 올라옴 (패럴랙스)
     .80  – 1     완성된 탕수육에서 잠시 멈춤
   구간 숫자는 아래 P에서 조절한다. */
(function () {
  const sec = document.getElementById("homeP1");
  if (!sec) return;
  const $ = id => document.getElementById(id);
  const sketch = $("p1SketchSvg"), food = $("p1Food"), plate = $("p1Plate"),
        cardA = $("p1CardA"), cardB = $("p1CardB"), label = $("p1Label"), mark = $("p1Mark"), hint = $("p1Scroll"),
        pin = $("p1Pin");

  const P = { wipeIn: .06, wipeEnd: .38, slideIn: .38, slideEnd: .80 };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function render(p) {
    const H = pin.clientHeight;

    // ② 아래부터 음식 사진으로 (사진은 아래쪽만, 스케치는 위쪽만 보임)
    const w = easeInOut(seg(p, P.wipeIn, P.wipeEnd)) * 100;    // 칠해진 높이 %
    food.style.clipPath = `inset(${100 - w}% 0 0 0)`;
    sketch.style.clipPath = `inset(0 0 ${w}% 0)`;

    // ③ 접시가 아래에서 올라와 맞물림
    const s = seg(p, P.slideIn, P.slideEnd);
    plate.style.transform = `translateY(${(1 - easeOut(s)) * 110}vh)`;
    plate.style.opacity = s > 0 ? 1 : 0;

    // 패럴랙스: 카드 A는 처음부터 천천히, 접시가 올라올 때 빠르게 위로
    const a = seg(p, 0, P.slideIn), b = seg(p, P.slideIn, P.slideEnd);
    cardA.style.transform = `translateY(${-(a * .12 + easeInOut(b) * 1.1) * H}px)`;
    // 카드 B·세로 글씨는 아래에서 올라와 제자리 (속도 다르게)
    cardB.style.transform = `translateY(${(1 - easeOut(seg(p, P.slideIn + .04, P.slideEnd))) * H * .9}px)`;
    label.style.transform = `translateY(${(1 - easeOut(seg(p, P.slideIn + .1, P.slideEnd + .08))) * H * .7}px)`;
    label.style.opacity = seg(p, P.slideIn + .1, P.slideIn + .2);
    // 작은 "맛있음"은 처음엔 가운데쯤, 끝으로 갈수록 위로
    mark.style.transform = `translateY(${(1 - easeInOut(seg(p, P.wipeIn, P.slideEnd))) * H * .3}px)`;
    hint.style.opacity = 1 - seg(p, 0, .04);
  }

  // 넓은 화면: 카드·세로 글씨를 접시 자리 둘레에 배치 (980px 이하는 CSS가 정함)
  const stage = $("p1Stage");
  function layout() {
    [cardA, cardB, label, mark].forEach(el => { el.style.left = el.style.top = ""; });
    if (innerWidth <= 980) return;
    const Pr = pin.getBoundingClientRect(), St = stage.getBoundingClientRect();
    const L = St.left - Pr.left, T = St.top - Pr.top, W = St.width, Hh = St.height;
    const put = (el, x, y) => { el.style.left = `${Math.max(12, x)}px`; el.style.top = `${y}px`; };
    put(cardA, L - cardA.offsetWidth * .78, T + Hh * .42);
    put(cardB, L + W - cardB.offsetWidth * .3, T + Hh * .56);
    put(label, L - label.offsetWidth - 18, T + Hh * .06);
    put(mark, L - cardA.offsetWidth * .78 - mark.offsetWidth - 22, T + Hh * .02);
  }

  let ticking = false;
  function update() {
    ticking = false;
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - pin.clientHeight;
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    render(clamp((top - r.top) / total, 0, 1));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { layout(); render(1); return; }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { layout(); onScroll(); });
  layout(); update();
})();
