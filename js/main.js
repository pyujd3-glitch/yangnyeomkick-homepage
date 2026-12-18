/* 양념킥 — 공통 헤더/푸터 삽입 + 인터랙션
   메뉴를 바꾸려면 NAV 배열만 수정하면 모든 페이지에 반영됩니다. */
const NAV = [
  { href: "index.html",   ko: "HOME",      en: "",        key: "home" },
  { href: "about.html",   ko: "양념킥",     en: "About",   key: "about" },
  { href: "menu.html",    ko: "메 뉴",      en: "Menu",    key: "menu" },
  { href: "sauce.html",   ko: "소 스",      en: "Sauce",   key: "sauce" },
  { href: "class.html",   ko: "요리 클래스", en: "Class",   key: "class" },
  { href: "contact.html", ko: "문의하기",    en: "Contact", key: "contact" },
];

const EMBLEM = `
<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="48" fill="#a3332a"/>
  <circle cx="50" cy="50" r="42" fill="none" stroke="#f5efe3" stroke-width="1.5"/>
  <path d="M50 22c-9 11-15 19-15 28a15 15 0 0 0 30 0c0-9-6-17-15-28z" fill="#f5efe3"/>
  <path d="M50 38c-4 5-7 9-7 13a7 7 0 0 0 14 0c0-4-3-8-7-13z" fill="#d9a441"/>
  <text x="50" y="84" text-anchor="middle" font-size="9" font-weight="700" fill="#f5efe3" letter-spacing="1.5">KICK</text>
</svg>`;

function renderHeader() {
  const page = document.body.dataset.page;
  const items = NAV.map(n => `
    <li><a href="${n.href}" class="${n.key === page ? "active" : ""}">
      ${n.ko}${n.en ? ` <span>| ${n.en}</span>` : ""}
    </a></li>`).join("");
  const el = document.getElementById("site-header");
  if (!el) return;
  el.className = "site-header";
  el.innerHTML = `
    <div class="wrap">
      <a class="logo" href="index.html" aria-label="양념킥 홈">
        ${EMBLEM}
        <span class="logo-text"><strong>양념킥</strong><small>YANGNYEOMKICK</small></span>
      </a>
      <nav class="gnb" id="gnb" aria-label="주 메뉴"><ul>${items}</ul></nav>
      <p class="side-foot"><b>매주 금요일</b> 시식회<br>업소용 소스 · 레시피 · 클래스</p>
      <button class="menu-toggle" id="menuToggle" aria-label="메뉴 열기" aria-expanded="false"><i></i><i></i><i></i></button>
    </div>`;
  const btn = document.getElementById("menuToggle");
  const gnb = document.getElementById("gnb");
  btn.addEventListener("click", () => {
    const open = gnb.classList.toggle("open");
    btn.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  });
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.className = "site-footer";
  el.innerHTML = `
    <div class="wrap">
      <div class="footer-top">
        <div>
          <a class="logo" href="index.html">${EMBLEM}
            <span class="logo-text"><strong>양념킥</strong><small>YANGNYEOMKICK</small></span></a>
          <p style="margin-top:22px;font-size:14px;max-width:340px">
            다시 찾는 맛집 메뉴를 개발하고,<br>내 가게에서도 한결같이 조리할 수 있게 합니다.
          </p>
        </div>
        <div>
          <h4>바로가기</h4>
          <ul>${NAV.slice(1).map(n => `<li><a href="${n.href}">${n.ko.replace(/ /g, "")} · ${n.en}</a></li>`).join("")}</ul>
        </div>
        <div>
          <h4>고객센터</h4>
          <ul>
            <li>전화 000-0000-0000</li>
            <li>이메일 hello@yangnyeomkick.com</li>
            <li>평일 10:00 – 18:00</li>
            <li>매주 금요일 시식회</li>
          </ul>
        </div>
      </div>
      <div class="footer-copy">
        <span>상호 양념킥 · 대표 (입력 예정) · 사업자등록번호 (입력 예정) · 주소 (입력 예정)</span>
        <span>© ${new Date().getFullYear()} YANGNYEOMKICK. All rights reserved.</span>
      </div>
    </div>`;
}

function revealOnScroll() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: .15 });
  els.forEach(e => io.observe(e));
}

function contactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  form.addEventListener("submit", e => {
    e.preventDefault();
    // TODO: 실제 전송 연결 (Formspree, 구글폼, 자체 서버 등)
    const msg = document.getElementById("formMsg");
    msg.style.display = "block";
    msg.textContent = "문의가 접수되었습니다. 영업일 기준 1~2일 내에 연락드리겠습니다.";
    form.reset();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  revealOnScroll();
  contactForm();
});
