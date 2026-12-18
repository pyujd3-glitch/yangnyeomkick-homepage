/* HOME PAGE 1 — 자동 재생 (스크롤과 무관)
   시간표 (ms). 숫자만 바꾸면 속도가 바뀐다.
   ① 0     – 700   스케치(웍·불꽃·손)만 보임
   ② 700   – 1700  소스병이 위에서 내려오며 기울어짐
      1700 – 2300  소스가 떨어져 웍에 닿음 (닿는 점: 588, 560)
   ③ 2300  – 5000  닿은 점에서 물감 번지듯 사진이 퍼짐, 소스병·소스 줄기는 사라짐
      5000 –       다시 보기 버튼 표시 */
(function () {
  const sec = document.getElementById("homeP1");
  if (!sec) return;
  const $ = id => document.getElementById(id);
  const bottle = $("p1Bottle"), stream = $("p1Stream"), streamLine = $("p1StreamLine"),
        splash = $("p1Splash"), spread = $("p1Spread"), spread2 = $("p1Spread2"),
        ahead = $("p1Ahead"), turb = $("p1Turb"), replay = $("p1Replay");

  const T = { bottleIn: 700, bottleEnd: 1700, pourEnd: 2300, spreadEnd: 5000 };
  const MAX_R = 1500;               // 사진이 화면 전체를 덮는 반지름
  const len = stream.getTotalLength();
  [stream, streamLine].forEach(p => { p.style.strokeDasharray = len; });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeIn = x => x * x;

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

    // 튀는 방울
    const sp = seg(t, T.pourEnd, T.pourEnd + 450);
    splash.setAttribute("opacity", sp > 0 && sp < 1 ? 1 - sp : 0);
    splash.setAttribute("transform", `translate(590 562) scale(${1 + sp * 1.6}) translate(-590 -562)`);

    // ③ 번지며 사진으로 (두 겹의 원이 다른 속도로 퍼져 가장자리가 물감처럼 보임)
    const r = seg(t, T.pourEnd, T.spreadEnd);
    spread.setAttribute("r", easeInOut(r) * MAX_R);
    spread2.setAttribute("r", easeOut(r) * MAX_R * .8);
    ahead.setAttribute("r", r > 0 ? easeOut(r) * MAX_R * .9 + 70 : 0);   // 소스 빛깔이 한발 앞서 번짐
    turb.setAttribute("baseFrequency", (0.006 + r * 0.003).toFixed(4));

    replay.classList.toggle("show", t >= T.spreadEnd);
  }

  let start = null, raf = 0;
  function frame(now) {
    if (start === null) start = now;
    const t = now - start;
    render(t);
    if (t < T.spreadEnd + 50) raf = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(raf);
    start = null;
    render(0);
    raf = requestAnimationFrame(frame);
  }
  replay.addEventListener("click", play);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { render(T.spreadEnd); return; }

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
