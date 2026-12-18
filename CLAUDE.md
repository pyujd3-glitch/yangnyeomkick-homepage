# CLAUDE.md — 양념킥 홈페이지

## 프로젝트
- 양념킥: 음식점 대상 B2B 업소용 소스 브랜드. 첫 제품은 제육볶음소스.
- 사업 내용의 출처는 `docs/Yangnyeomkick_Business_Plan.pdf`. 계획서에 없는 사실(가격, 수치, 수상 이력 등)은 지어내지 말고 "(입력 예정)"으로 둔다.
- 디자인 참고: 프릳츠 커피 컴퍼니(fritz.co.kr)의 분위기. 크림색 종이 배경, 레트로 세리프 헤드라인, 원형 스탬프 엠블럼, 굵은 먹색 라인, 한/영 병기 메뉴. 디자인만 참고하고, 프릳츠의 로고·문구·이미지는 사용하지 않는다.

## 반응형 (항상 지킬 것)
- 모든 디자인과 수정은 **모바일 반응형**으로 한다. 데스크톱만 바꾸고 끝내지 않는다.
- 기준 폭: 360px · 390px(휴대폰), 768px(태블릿), 1360px(데스크톱). 분기점은 `css/style.css`의 980px(사이드바 → 상단 바)와 600px.
- 레이아웃용 그리드 열 수를 HTML `style=""`에 직접 쓰지 않는다. 클래스로 만들고 미디어 쿼리에서 1열로 바꾼다.
- 작업 후 위 폭에서 가로 스크롤(넘침)이 없는지, 글자가 어색하게 꺾이지 않는지 Playwright로 확인한다.

## 기술
- 빌드 없는 정적 사이트 (HTML + `css/style.css` + `js/main.js`).
- 메뉴는 왼쪽 고정 세로 사이드바(폭 `--side`, 240px). 980px 이하에서는 상단 바 + 햄버거 메뉴.
- 헤더와 푸터는 `js/main.js`의 `NAV` 배열에서 렌더링한다. 메뉴를 바꿀 때는 그 배열만 수정한다. 각 페이지 `<body data-page="...">`로 현재 메뉴를 표시한다.
- 색상과 폰트는 `css/style.css`의 `:root` 변수: --paper, --ink, --red(브랜드), --mustard. 폰트는 Black Han Sans(디스플레이), Noto Serif KR(헤드라인), Noto Sans KR(본문).
- **캐시 방지**: 모든 HTML은 `css/style.css?v=날짜-번호`, `js/main.js?v=날짜-번호`로 불러온다. CSS나 JS를 고치면 모든 HTML의 v 값을 함께 올린다 (예: `sed -i 's/?v=[0-9-]*/?v=20261219-1/g' *.html`). 안 올리면 GitHub Pages 방문자 브라우저에 예전 디자인이 최대 10분 남는다.
- 새 페이지는 기존 페이지의 `<head>`, `#site-header`, `#site-footer`, `js/main.js` 구조를 그대로 따른다.

## HOME 페이지 구성
- 현재 HOME은 **빈 도화지** 상태다 (왼쪽 메뉴만 있고 본문·푸터 없음). 사용자가 HOME을 처음부터 한 단계씩 다시 만드는 중이다. 요청받은 것만 추가한다.
- 이전 HOME(웍 일러스트가 사진으로 바뀌는 스크롤 연출)은 커밋 `fa773e1`에 있다. 필요하면 거기서 `index.html`, `js/home.js`, `assets/wok-photo.jpg`, `tools/wok-photo-placeholder.svg`와 CSS 블록을 가져온다.

## 메뉴 (고정)
HOME / 양념킥 | About / 메 뉴 | Menu / 소 스 | Sauce / 요리 클래스 | Class / 문의하기 | Contact

## 남은 작업
README.md의 "아직 채워야 할 것"을 본다.
