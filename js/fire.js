/* 불길 효과 (FireBurst)
   캔버스에 빛이 겹쳐 밝아지는(additive) 불꽃 입자를 그려
   ① 점화 → ② 화면 전체가 불에 휩싸임(이때 onPeak 호출: 뒤 사진 교체) → ③ 불이 걷히며 불티가 날림
   사용:
     FireBurst.play(canvas, { x, y, onPeak, onEnd })   // x, y = 불이 시작되는 화면 좌표(캔버스 기준 px)
     부분 모드: points = [[x, y], ...] (캔버스 px) 를 주면 화면 전체가 아니라 그 점들(물건 모양)에서만 불이 붙는다.
       불은 시작점 가까운 곳부터 번지고, 화면을 덮는 열기 없이 물건만 태운다. T도 { ignite, engulf, clear } 로 바꿀 수 있다.
   시간표(ms)는 아래 T에서 조절한다. */
(function () {
  const T0 = { ignite: 450, engulf: 1350, clear: 2600 };  // 각 단계가 끝나는 시점 (기본값)

  // 불꽃 입자 그림 (미리 한 번 그려 두고 재사용)
  function sprite(stops, size = 128) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d"), r = size / 2;
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(([o, col]) => grd.addColorStop(o, col));
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }
  // 위로 갈수록 가늘어지는 불꽃 혀 모양
  function tongue(core, mid, edge, w = 64, h = 160) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.filter = "blur(" + (w * .09) + "px)";   // 가장자리가 잘리지 않게 모양은 안쪽에만 그림
    const grd = g.createLinearGradient(0, h, 0, 0);
    grd.addColorStop(0, core); grd.addColorStop(.45, mid); grd.addColorStop(1, edge);
    g.fillStyle = grd;
    g.beginPath();
    const cx = w / 2, b = h * .86, r = w * .2;
    g.moveTo(cx, h * .14);
    g.bezierCurveTo(cx + r * .5, h * .4, cx + r * 1.2, b - r * 1.6, cx + r, b - r * .4);
    g.arc(cx, b - r * .4, r, 0, Math.PI);
    g.bezierCurveTo(cx - r * 1.2, b - r * 1.6, cx - r * .5, h * .4, cx, h * .14);
    g.fill();
    return c;
  }
  const SPR = {
    tHot: tongue("rgba(255,248,220,1)", "rgba(255,190,70,.9)", "rgba(255,90,10,0)"),
    tMid: tongue("rgba(255,170,60,.95)", "rgba(240,90,20,.75)", "rgba(180,30,5,0)"),
    tCool: tongue("rgba(220,70,20,.7)", "rgba(150,30,8,.45)", "rgba(80,10,0,0)"),
    hot:  sprite([[0, "rgba(255,250,225,1)"], [.25, "rgba(255,214,120,.9)"], [.55, "rgba(255,120,30,.45)"], [1, "rgba(255,60,0,0)"]]),
    mid:  sprite([[0, "rgba(255,190,80,.95)"], [.35, "rgba(255,110,25,.6)"], [.7, "rgba(200,40,10,.22)"], [1, "rgba(150,20,0,0)"]]),
    cool: sprite([[0, "rgba(230,70,20,.55)"], [.5, "rgba(150,25,8,.25)"], [1, "rgba(80,10,0,0)"]]),
    ember: sprite([[0, "rgba(255,245,200,1)"], [.3, "rgba(255,170,60,.8)"], [1, "rgba(255,90,0,0)"]], 32),
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const ease = (k) => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  function play(canvas, opt = {}) {
    const T = Object.assign({}, window.FireBurst.T, opt.T);
    const pts = opt.points && opt.points.length ? opt.points : null;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ox = opt.x ?? W / 2, oy = opt.y ?? H * .65;
    const small = W < 700;
    const MAX = pts ? (small ? 360 : 650) : (small ? 420 : 900);
    let S = Math.max(W, H);                      // 화면 크기에 비례한 불꽃 크기
    let box = null;
    if (pts) {                                    // 부분 모드: 물건 크기에 비례
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      S = Math.max(box.x1 - box.x0, box.y1 - box.y0) * .75;
      pts.forEach(p => { p.d = Math.hypot(p[0] - (opt.x ?? p[0]), p[1] - (opt.y ?? p[1])); });
    }
    const flames = [], embers = [];
    let peaked = false, start = null, raf = 0;

    function spawnLocal(t) {
      // 시작점 가까운 점부터 차례로 불이 옮겨붙음
      const spread = seg(t, 0, T.engulf - 200);
      const reach = 40 + spread * S * 2.2;
      let p;
      for (let k = 0; k < 6; k++) { p = pts[(Math.random() * pts.length) | 0]; if (p.d <= reach) break; }
      if (p.d > reach) return;
      flames.push({
        x: p[0] + rand(-1, 1) * S * .03, y: p[1] + rand(-1, 1) * S * .03,
        vx: rand(-.3, .3) * S * .0003,
        vy: -rand(.35, .75) * S * (.0006 + spread * .0004),      // 물건 위에 머물 만큼만 올라감
        size: rand(.07, .13) * S * (.6 + spread * .6),
        life: 0, max: rand(450, 800), seed: Math.random() * 6.28,
        aw: rand(.8, 1.5), ah: rand(1.3, 2.6),
      });
    }
    function spawnFlame(t) {
      if (pts) return spawnLocal(t);
      // 점화 때는 웍 바닥 한 점에서, 휩싸일 때는 화면 아래 전체에서 솟구침
      const spread = seg(t, 0, T.ignite + 400);
      const x = ox + rand(-1, 1) * (S * .08 + spread * W * .7);
      const y = Math.min(H + 40, oy + rand(-.05, .25) * S * (.2 + spread));
      flames.push({
        x, y,
        vx: rand(-.4, .4) * S * .0006 + (ox - x) * -.0004,
        vy: -rand(1, 1.8) * S * (.0018 + spread * .0014),
        size: rand(.05, .11) * S * (.6 + spread * .9),
        life: 0, max: rand(650, 1150), seed: Math.random() * 6.28,
        aw: rand(.8, 1.5), ah: rand(1.3, 2.6),
      });
    }
    function spawnEmber() {
      embers.push({
        x: box ? rand(box.x0, box.x1) : rand(0, W), y: box ? rand(box.y0, box.y1 + 40) : H * rand(.5, 1.05),
        vx: rand(-.05, .05), vy: -rand(.12, .35),
        r: rand(2, 5), life: 0, max: rand(1000, 1900), seed: Math.random() * 6.28,
      });
    }

    function frame(now) {
      if (start === null) start = now;
      const t = now - start, dt = Math.min(34, t - (frame.last ?? t)); frame.last = t;

      // 입자 생성량: 점화 → 최고조 → 멈춤
      const rate = t < T.ignite ? 8 + t / 25 : t < T.engulf ? 34 : 0;
      for (let i = 0; i < rate * (small ? .5 : 1) && flames.length < MAX; i++) spawnFlame(t);
      if (t > T.ignite && t < T.clear - 300 && embers.length < (small ? 50 : 110)) for (let i = 0; i < 3; i++) spawnEmber();

      ctx.clearRect(0, 0, W, H);

      // 화면을 덮는 열기 (최고조에서 사진을 완전히 가림)
      const cover = t < T.ignite ? seg(t, 0, T.ignite) * .4
                  : t < T.engulf ? .4 + seg(t, T.ignite, T.engulf - 250) * .6
                  : 1;
      // 걷힐 때: 아래부터 위로 불이 빠져나가며 새 사진이 드러남
      const lift = ease(seg(t, T.engulf, T.clear - 150));      // 0 → 1
      if (!pts && cover > 0 && lift < 1) {
        const g = ctx.createLinearGradient(0, H, 0, 0);
        const edge = clamp(lift * 1.35, 0, 1);                  // 빠져나간 높이(아래에서부터)
        const a = (o, c) => g.addColorStop(clamp(o, 0, 1), c);
        a(0, `rgba(255,170,60,${edge > 0 ? 0 : cover})`);
        a(edge * .999, `rgba(255,170,60,${edge > 0 ? 0 : cover})`);
        a(edge + .4 * (edge > 0), `rgba(250,120,30,${cover})`);
        a(Math.max(edge + .41 * (edge > 0), .5), `rgba(235,85,20,${cover * .97})`);
        a(1, `rgba(120,20,5,${cover * (1 - lift) * .95})`);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.globalCompositeOperation = "lighter";
      const heat = t < T.engulf ? seg(t, 0, T.engulf) : 1 - lift;
      if (!pts && heat > 0) {
        const by = t < T.ignite ? oy : H;
        const hg = ctx.createRadialGradient(ox, by, 0, ox, by, S * (.15 + heat * .7));
        hg.addColorStop(0, `rgba(255,200,90,${.55 * heat})`);
        hg.addColorStop(1, "rgba(255,80,10,0)");
        ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
      }
      for (let i = flames.length - 1; i >= 0; i--) {
        const p = flames[i];
        p.life += dt;
        const k = p.life / p.max;
        if (k >= 1) { flames.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.seed + p.life * .006) * S * .0004) * dt;
        p.y += p.vy * dt;
        p.vy *= t > T.engulf ? 1.01 : .995;
        const sz = p.size * (k < .2 ? .5 + k * 2.5 : 1 - (k - .2) * .7);
        ctx.globalAlpha = (k < .1 ? k * 10 : 1 - k) * .9;
        const img = k < .35 ? SPR.tHot : k < .7 ? SPR.tMid : SPR.tCool;
        const fl = 1 + Math.sin(p.life * .05 + p.seed) * .12;   // 깜빡임
        const w = sz * 1.6 * p.aw * (1 - k * .35), h = sz * p.ah * (1 + k * .8) * fl;          // 올라갈수록 길고 가늘게
        const sway = Math.sin(p.seed + p.life * .009) * .18;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sway);
        ctx.drawImage(img, -w / 2, -h * .85, w, h);
        ctx.restore();
        if (k < .5) { ctx.globalAlpha *= .35; ctx.drawImage(SPR.mid, p.x - sz * .6, p.y - sz * .6, sz * 1.2, sz * 1.2); }
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        const k = e.life / e.max;
        if (k >= 1) { embers.splice(i, 1); continue; }
        e.x += (e.vx + Math.sin(e.seed + e.life * .004) * .06) * dt;
        e.y += e.vy * dt;
        ctx.globalAlpha = (1 - k) * (.6 + .4 * Math.sin(e.life * .03 + e.seed));
        const s = e.r * 4;
        ctx.drawImage(SPR.ember, e.x - s / 2, e.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (!peaked && t >= T.engulf - 150) { peaked = true; opt.onPeak && opt.onPeak(); }
      if (t < T.clear || flames.length || embers.length) raf = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); opt.onEnd && opt.onEnd(); }
    }
    frame.last = undefined;
    raf = requestAnimationFrame(frame);
    return { stop() { cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); } };
  }

  window.FireBurst = { play, T: T0 };
})();
