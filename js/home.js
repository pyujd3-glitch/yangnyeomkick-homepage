/* HOME 1 Page 스크롤 연출
   진행도 p(0→1)에 따라
   ① 0.00–0.08  스크롤 안내 사라짐 (일러스트 웍과 불꽃은 계속 일렁임)
   ② 0.06–0.46  손 일러스트가 오른쪽 밖에서 손잡이로 다가옴
   ③ 0.46–0.52  손을 오므려 손잡이를 잡음
   ④ 0.52–0.80  잡은 지점에서 원형으로 사진이 퍼지고, 일러스트 웍은 사라짐 (손은 일러스트로 남음)
   타이밍을 바꾸려면 아래 숫자만 수정하면 된다. */
(function () {
  const hero = document.getElementById("homeHero");
  if (!hero) return;
  const move = document.getElementById("handMove");
  const open = document.getElementById("handOpen");
  const grip = document.getElementById("handGrip");
  const photo = document.getElementById("photoWok");
  const ill = document.getElementById("illWok");
  const hint = document.getElementById("scrollHint");
  const flash = document.getElementById("grabFlash");

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gripped = false;

  function render(p) {
    // ② 다가오기 : 오른쪽 위 화면 밖 → 손잡이 바로 위
    const a = easeOut(seg(p, .06, .46));
    const dx = (1 - a) * 560;
    const dy = (1 - a) * -90 - 16;
    // ③ 잡기 : 살짝 내려오며 손을 오므림
    const g = easeInOut(seg(p, .46, .52));
    const rot = (1 - a) * -10;
    move.setAttribute("transform", `translate(${dx} ${dy + g * 16}) rotate(${rot} 700 290)`);
    open.setAttribute("opacity", g < .5 ? 1 : 0);
    grip.setAttribute("opacity", g < .5 ? 0 : 1);

    // ④ 사진으로 변신
    const r = easeInOut(seg(p, .52, .8));
    photo.style.clipPath = `circle(${r * 125}% at 82.5% 48%)`;
    ill.style.opacity = 1 - seg(p, .62, .8);

    hint.style.opacity = 1 - seg(p, 0, .08);

    const nowGripped = g >= .5;
    if (nowGripped && !gripped) { flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go"); }
    gripped = nowGripped;
  }

  if (reduce) { render(1); return; }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const rect = hero.getBoundingClientRect();
      const pin = hero.querySelector(".pin");
      const total = hero.offsetHeight - pin.offsetHeight;
      render(clamp(-rect.top / total, 0, 1));
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
})();
