/* HOME PAGE 1 스크롤 연출
   스크롤 진행도 p(0→1)
   ① 0.00–0.06  스케치 웍과 불꽃만 보임 (스크롤 안내가 사라짐)
   ② 0.06–0.46  스케치 손이 오른쪽 화면 밖에서 다가와 손잡이를 잡음
   ③ 0.46–0.52  쥐는 동작 (살짝 내려앉으며 고정, 번쩍)
   ④ 0.52–0.80  잡은 지점에서 원형으로 사진이 퍼짐
   타이밍은 아래 숫자만 바꾸면 된다. */
(function () {
  const sec = document.getElementById("homeP1");
  if (!sec) return;
  const hand = document.getElementById("p1Hand");
  const photo = document.getElementById("p1Photo");
  const flash = document.getElementById("p1Flash");
  const hint = document.getElementById("p1Hint");
  const pin = sec.querySelector(".pin");

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let gripped = false;

  function render(p) {
    const a = easeOut(seg(p, .06, .46));          // 다가오기
    const g = easeInOut(seg(p, .46, .52));         // 쥐기
    const x = (1 - a) * 75;                        // 손 레이어 폭 기준 %
    const y = (1 - a) * -10 + (1 - g) * -1.2;
    const r = (1 - a) * -8;
    hand.style.transform = `translate(${x}%, ${y}%) rotate(${r}deg)`;
    hand.style.opacity = 1 - seg(p, .64, .8);       // 사진이 퍼지면 스케치 팔은 사라짐

    const rv = easeInOut(seg(p, .52, .8));         // 사진으로
    photo.style.clipPath = `circle(${rv * 115}% at 82.5% 36.5%)`;
    hint.style.opacity = 1 - seg(p, 0, .06);

    const now = g >= 1;
    if (now && !gripped) { flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go"); }
    gripped = now;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { render(1); return; }

  let ticking = false;
  function update() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const total = sec.offsetHeight - pin.offsetHeight;
      render(clamp(-sec.getBoundingClientRect().top / total, 0, 1));
      ticking = false;
    });
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();
