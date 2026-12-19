/* HOME PAGE 1 — 자동 재생 (스크롤과 무관)
   장면 좌표는 1536x1024 (웍 사진과 같은 크기). 시간표 (ms)는 아래 T에서 조절한다.
   ① 0     – 700   스케치(웍·손·재료·불꽃)만 보임
   ② 700   – 1600  소스병이 위에서 내려오며 기울어짐
      1600 – 2100  소스가 떨어져 웍에 닿음 (닿는 점: 470, 450)
   ③ 2100  – 3500  닿은 점에서 물결 고리, 이어서 원이 퍼지며 스케치 자리만 사진으로 (배경은 그대로)
   ④ 4000  – 5100  웍질: 웍이 아래로 당겨지며 재료가 튀어오른 사진으로 → 다시 제자리
   ⑤ 5300  –       불길이 웍·손 모양을 따라 붙어 사진을 태움 (js/fire.js 부분 모드)
                   불이 가장 셀 때 사진이 사라지고 탕수육이 나타남
      +            "맛있음" 한 글자씩, 이어서 다시 보기 버튼 */
(function () {
  const sec = document.getElementById("homeP1");
  if (!sec) return;
  const $ = id => document.getElementById(id);
  const bottle = $("p1Bottle"), stream = $("p1Stream"), streamLine = $("p1StreamLine"),
        ripple = $("p1Ripple"), rip1 = $("p1Rip1"), rip2 = $("p1Rip2"),
        spread = $("p1Spread"), edge = $("p1Edge"), zoom = $("p1Zoom"), replay = $("p1Replay"),
        sketch = $("p1Sketch"), real = $("p1Real"), wok = $("p1Wok"), toss = $("p1Toss"),
        dish = $("p1Dish"), fireCv = $("p1Fire");

  const T = {
    bottleIn: 700, bottleEnd: 1600, pourEnd: 2100, spreadEnd: 3500,
    tossIn: 4000, tossHold: 4250, tossOut: 4850, tossEnd: 5100,
    fire: 5300,
  };
  const FIRE_T = { ignite: 400, engulf: 1300, clear: 2400 };     // 불길 단계 (fire 시작 기준)
  T.peak = T.fire + FIRE_T.engulf - 150;                          // 사진이 사라지고 탕수육 등장
  T.dishEnd = T.peak + 1000;
  T.title = T.peak + 900;
  T.replay = T.title + 1300;

  // 문장을 한 글자씩 나눔
  const title = $("p1Title");
  title.innerHTML = [...title.textContent].map((ch, i) =>
    ch === " " ? " " : `<span aria-hidden="true" style="transition-delay:${i * 90}ms">${ch}</span>`).join("");

  const CX = 470, CY = 450;             // 소스가 닿는 점
  const MAX_R = 1250;                   // 물건 전체가 사진이 되는 반지름
  const TITLE_Y = 400;                  // 문장 가운데 높이 (장면 좌표, 탕수육 접시 가운데)
  // 웍질: 재료가 튀는 사진의 웍 테두리 한 점 → 웍 사진의 같은 점 (두 사진의 웍 위치를 맞춤)
  const RIM_T = [140, 560], RIM_W = [35, 330];
  const TOSS_S = 1.131, TOSS_A = -6.17;  // 크기 비율, 회전(도)

  // 장면 자리(.stage-size)에 맞춰 viewBox 계산 (장면은 그 상자 크기, 상자 밖으로 나가도 잘리지 않음)
  const svg = $("p1Stage"), size = $("p1Size"), pin = $("p1Pin");
  function layout() {
    const P = pin.getBoundingClientRect(), G = size.getBoundingClientRect();
    if (!G.width) return;
    const k = G.width / 1536;
    const vx = -(G.left - P.left) / k, vy = -(G.top - P.top) / k, vw = P.width / k, vh = P.height / k;
    svg.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
    title.style.setProperty("--title-y", `${G.top - P.top + TITLE_Y * k}px`);
    dishDX = (P.width / 2 - (G.left - P.left)) / k - 768;   // 탕수육은 항상 화면 가운데
  }
  let dishDX = 0;
  // 장면 좌표 → 캔버스 px
  function toCanvas(x, y) {
    const P = pin.getBoundingClientRect(), G = size.getBoundingClientRect(), k = G.width / 1536;
    return [G.left - P.left + x * k, G.top - P.top + y * k];
  }
  const nums = fireCv.dataset.points.split(",").map(Number);
  const firePts = [];
  for (let i = 0; i < nums.length; i += 2) firePts.push([nums[i], nums[i + 1]]);

  const len = stream.getTotalLength();
  [stream, streamLine].forEach(p => { p.style.strokeDasharray = len; });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const lerp = (a, b, u) => a + (b - a) * u;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeIn = x => x * x;
  const easeInOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeInOutQuart = x => (x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

  let lastT = 0;
  function render(t) {
    lastT = t;
    // ② 소스병
    const b = easeOut(seg(t, T.bottleIn, T.bottleEnd));
    const fadeOut = 1 - seg(t, T.pourEnd + 300, T.pourEnd + 1100);
    bottle.setAttribute("opacity", Math.min(seg(t, T.bottleIn, T.bottleIn + 300), fadeOut));
    bottle.setAttribute("transform", `translate(${(1 - b) * 60} ${(1 - b) * -260}) rotate(${(1 - b) * 70} 560 170)`);

    const s = easeIn(seg(t, T.bottleEnd, T.pourEnd));
    stream.style.strokeDashoffset = streamLine.style.strokeDashoffset = len * (1 - s);
    stream.style.opacity = streamLine.style.opacity = t < T.bottleEnd ? 0 : fadeOut;

    const q1 = seg(t, T.pourEnd, T.pourEnd + 700), q2 = seg(t, T.pourEnd + 150, T.pourEnd + 900);
    ripple.setAttribute("opacity", t >= T.pourEnd && q2 < 1 ? 1 : 0);
    rip1.setAttribute("rx", easeOut(q1) * 110); rip1.setAttribute("ry", easeOut(q1) * 30); rip1.style.opacity = 1 - q1;
    rip2.setAttribute("rx", easeOut(q2) * 180); rip2.setAttribute("ry", easeOut(q2) * 50); rip2.style.opacity = (1 - q2) * .7;

    // ③ 스케치 자리만 사진으로 (원이 퍼짐, 레드 선은 물건 위에만)
    const r = seg(t, T.pourEnd + 120, T.spreadEnd);
    const R = easeInOutQuart(r) * MAX_R;
    spread.setAttribute("r", R);
    edge.setAttribute("r", R);
    edge.setAttribute("opacity", r > 0 && r < 1 ? (1 - r) * .9 : 0);
    const z = easeOut(seg(t, T.pourEnd + 120, T.spreadEnd + 400));
    const sc = 1.06 - .06 * z;
    zoom.setAttribute("transform", `translate(${CX} ${CY}) scale(${sc}) translate(${-CX} ${-CY})`);
    zoom.style.filter = z > 0 && z < 1 ? `blur(${(1 - z) * 6}px)` : "none";
    sketch.style.opacity = 1 - seg(t, T.spreadEnd - 300, T.spreadEnd + 200);

    // ④ 웍질: 웍 사진이 재료 사진의 자세로 움직이며 겹쳐 바뀜 → 다시 돌아옴
    const u = t < T.tossOut ? easeInOut(seg(t, T.tossIn, T.tossHold)) : 1 - easeInOut(seg(t, T.tossOut, T.tossEnd));
    const tx = lerp(RIM_W[0], RIM_T[0], u), ty = lerp(RIM_W[1], RIM_T[1], u);
    wok.setAttribute("transform",
      `translate(${tx} ${ty}) rotate(${lerp(0, -TOSS_A, u)}) scale(${lerp(1, 1 / TOSS_S, u)}) translate(${-RIM_W[0]} ${-RIM_W[1]})`);
    toss.setAttribute("transform",
      `translate(${tx} ${ty}) rotate(${lerp(TOSS_A, 0, u)}) scale(${lerp(TOSS_S, 1, u)}) translate(${-RIM_T[0]} ${-RIM_T[1]})`);
    // 재료는 공중에서 살짝 더 떠오름
    const hang = seg(t, T.tossHold, T.tossOut);
    toss.setAttribute("y", -Math.sin(hang * Math.PI) * 24);
    const tossOn = clamp(u * 2.2 - .6, 0, 1);
    toss.setAttribute("opacity", tossOn);
    wok.style.opacity = 1 - tossOn;

    // ⑤ 불길 속에서 사진이 사라짐 → 탕수육
    const burn = seg(t, T.fire + FIRE_T.ignite, T.peak);
    real.style.opacity = 1 - easeIn(burn);
    real.style.filter = burn > 0 ? `brightness(${1 + burn * .8}) saturate(${1 + burn})` : "none";
    const d = easeOut(seg(t, T.peak, T.dishEnd));
    dish.setAttribute("opacity", d);
    dish.setAttribute("transform", `translate(${768 + dishDX} 385) scale(${.82 + .18 * d}) translate(-768 -385)`);
    dish.style.filter = d > 0 && d < 1 ? `blur(${(1 - d) * 8}px)` : "none";

    title.classList.toggle("show", t >= T.title);
    replay.classList.toggle("show", t >= T.replay);
  }

  let start = null, raf = 0, fire = null, fired = false;
  function frame(now) {
    if (start === null) start = now;
    const t = now - start;
    if (!fired && t >= T.fire && window.FireBurst) {
      fired = true;
      const [x, y] = toCanvas(CX, CY + 60);
      fire = FireBurst.play(fireCv, { x, y, T: FIRE_T, points: firePts.map(p => toCanvas(p[0], p[1])) });
    }
    render(t);
    if (t < T.replay + 50) raf = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(raf);
    if (fire) fire.stop();
    start = null; fired = false;
    title.classList.add("instant"); render(0); void title.offsetWidth; title.classList.remove("instant");
    raf = requestAnimationFrame(frame);
  }
  replay.addEventListener("click", play);
  layout();
  addEventListener("resize", () => { layout(); render(lastT); });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { render(T.replay); return; }

  // 이미지가 다 준비된 뒤, 화면에 보일 때 재생
  render(0);
  const srcs = ["page1-sketch", "page1-wok", "page1-toss", "page1-tangsuyuk"].map(n => `assets/home/${n}.webp`);
  Promise.all(srcs.map(src => new Promise(res => {
    const img = new Image(); img.onload = img.onerror = res; img.src = src;
  }))).then(() => {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: .4 });
    io.observe(sec);
  });
})();
