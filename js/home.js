/* HOME PAGE 1 — 자동 재생 (스크롤과 무관)
   시간표 (ms). 숫자만 바꾸면 속도가 바뀐다.
   ① 0     – 700   스케치(웍·불꽃·손)만 보임
   ② 700   – 1700  소스병이 위에서 내려오며 기울어짐
      1700 – 2300  소스가 떨어져 웍에 닿음 (닿는 점: 588, 560)
   ③ 2300  – 4300  닿은 점에서 물결 고리, 이어서 또렷한 원이 퍼지며 사진이 나타남
                   (원 가장자리에 얇은 레드 선, 사진은 살짝 확대·흐림 → 제자리)
      4500 –       "맛있음" 한 글자씩 떠오름 (글자 사이 90ms)
      5800 –       다시 보기 버튼 표시 */
(function () {
  const sec = document.getElementById("homeP1");
  if (!sec) return;
  const $ = id => document.getElementById(id);
  const bottle = $("p1Bottle"), stream = $("p1Stream"), streamLine = $("p1StreamLine"),
        ripple = $("p1Ripple"), rip1 = $("p1Rip1"), rip2 = $("p1Rip2"),
        spread = $("p1Spread"), edge = $("p1Edge"), zoom = $("p1Zoom"), replay = $("p1Replay");

  const T = { bottleIn: 700, bottleEnd: 1700, pourEnd: 2300, spreadEnd: 4300, title: 4500, replay: 5800 };

  // 문장을 한 글자씩 나눔 (띄어쓰기는 그대로)
  const title = $("p1Title");
  title.innerHTML = [...title.textContent].map((ch, i) =>
    ch === " " ? " " : `<span aria-hidden="true" style="transition-delay:${i * 90}ms">${ch}</span>`).join("");
  const CX = 588, CY = 560;          // 소스가 닿는 점 (스케치 좌표)
  // 사진을 화면에 꽉 채울 때 가운데로 오는 점 (사진 좌표 1536x1024)
  const FOCUS_WIDE = { x: 760, y: 470 };   // 가로 화면: 웍~손 전체
  const FOCUS_TALL = { x: 460, y: 540 };   // 세로 화면(휴대폰): 웍과 불꽃 중심
  let MAX_R = 1500;                  // 사진이 화면 전체를 덮는 반지름 (layout에서 다시 계산)

  // 스케치는 .stage-size 자리에 그대로, 사진은 화면(pin) 전체를 덮도록 좌표를 맞춘다
  const svg = $("p1Stage"), size = $("p1Size"), pin = $("p1Pin"),
        photo = $("p1Photo");
  function layout() {
    const P = pin.getBoundingClientRect(), G = size.getBoundingClientRect();
    if (!G.width) return;
    const k = G.width / 1536;                              // 화면 px / 스케치 좌표
    const vx = -(G.left - P.left) / k, vy = -(G.top - P.top) / k, vw = P.width / k, vh = P.height / k;
    svg.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
    // 사진: 화면을 꽉 채우는 크기(cover), FOCUS가 가운데 오도록 하되 빈틈은 없게
    const FOCUS = vw / vh < 1.2 ? FOCUS_TALL : FOCUS_WIDE;
    const c = Math.max(vw / 1536, vh / 1024), pw = 1536 * c, ph = 1024 * c;
    const px = Math.min(vx, Math.max(vx + vw - pw, vx + vw / 2 - FOCUS.x * c));
    const py = Math.min(vy, Math.max(vy + vh - ph, vy + vh / 2 - FOCUS.y * c));
    [["x", px], ["y", py], ["width", pw], ["height", ph]].forEach(([a, v]) => photo.setAttribute(a, v));
    document.querySelectorAll("#homeP1 .p1-full").forEach(el => {
      [["x", vx], ["y", vy], ["width", vw], ["height", vh]].forEach(([a, v]) => el.setAttribute(a, v));
    });
    MAX_R = Math.max(...[[vx, vy], [vx + vw, vy], [vx, vy + vh], [vx + vw, vy + vh]]
      .map(([x, y]) => Math.hypot(x - CX, y - CY))) + 20;
  }
  const len = stream.getTotalLength();
  [stream, streamLine].forEach(p => { p.style.strokeDasharray = len; });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeIn = x => x * x;
  const easeInOutQuart = x => (x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

  function render(t) {
    // ② 소스병: 위에서 내려오며 똑바로 → 기울임
    const b = easeOut(seg(t, T.bottleIn, T.bottleEnd));
    const fadeOut = 1 - seg(t, T.pourEnd + 300, T.pourEnd + 1300);
    bottle.setAttribute("opacity", Math.min(seg(t, T.bottleIn, T.bottleIn + 300), fadeOut));
    bottle.setAttribute("transform", `translate(${(1 - b) * 60} ${(1 - b) * -260}) rotate(${(1 - b) * 70} 650 250)`);

    // 소스 줄기: 병 입구 → 웍
    const s = easeIn(seg(t, T.bottleEnd, T.pourEnd));
    const off = len * (1 - s);
    stream.style.strokeDashoffset = off;
    streamLine.style.strokeDashoffset = off;
    const so = t < T.bottleEnd ? 0 : fadeOut;
    stream.style.opacity = so; streamLine.style.opacity = so;

    // 닿는 순간 물결 고리 두 개
    const q1 = seg(t, T.pourEnd, T.pourEnd + 700), q2 = seg(t, T.pourEnd + 150, T.pourEnd + 900);
    ripple.setAttribute("opacity", t >= T.pourEnd && q2 < 1 ? 1 : 0);
    rip1.setAttribute("rx", easeOut(q1) * 120); rip1.setAttribute("ry", easeOut(q1) * 34); rip1.style.opacity = 1 - q1;
    rip2.setAttribute("rx", easeOut(q2) * 200); rip2.setAttribute("ry", easeOut(q2) * 56); rip2.style.opacity = (1 - q2) * .7;

    // ③ 원이 퍼지며 사진으로 (가장자리 또렷, 천천히-빠르게-부드럽게)
    const r = seg(t, T.pourEnd + 120, T.spreadEnd);
    const R = easeInOutQuart(r) * MAX_R;
    spread.setAttribute("r", R);
    edge.setAttribute("r", R);
    edge.setAttribute("opacity", r > 0 && r < 1 ? (1 - r) * .9 : 0);
    // 사진은 살짝 크고 흐린 상태에서 제자리로
    const z = easeOut(seg(t, T.pourEnd + 120, T.spreadEnd + 500));
    const sc = 1.12 - .12 * z;
    zoom.setAttribute("transform", `translate(${CX} ${CY}) scale(${sc}) translate(${-CX} ${-CY})`);
    zoom.style.filter = z < 1 ? `blur(${(1 - z) * 10}px)` : "none";

    title.classList.toggle("show", t >= T.title);
    replay.classList.toggle("show", t >= T.replay);
  }

  let start = null, raf = 0;
  function frame(now) {
    if (start === null) start = now;
    const t = now - start;
    render(t);
    if (t < T.replay + 50) raf = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(raf);
    start = null;
    title.classList.add("instant"); render(0); void title.offsetWidth; title.classList.remove("instant");
    raf = requestAnimationFrame(frame);
  }
  replay.addEventListener("click", play);
  layout();
  addEventListener("resize", layout);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { render(T.replay); return; }

  // 이미지가 다 준비된 뒤, 화면에 보일 때 재생
  render(0);
  const ready = new Promise(res => {
    const img = new Image(); img.onload = img.onerror = res; img.src = "assets/home/page1-photo.webp";
  });
  ready.then(() => {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: .4 });
    io.observe(sec);
  });
})();
