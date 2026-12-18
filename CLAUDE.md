# CLAUDE.md — 양념킥 홈페이지

## 프로젝트
- 양념킥: 음식점 대상 B2B 업소용 소스 브랜드. 첫 제품은 제육볶음소스.
- 사업 내용의 출처는 `docs/Yangnyeomkick_Business_Plan.pdf`. 계획서에 없는 사실(가격, 수치, 수상 이력 등)은 지어내지 말고 "(입력 예정)"으로 둔다.
- 디자인 참고: 프릳츠 커피 컴퍼니(fritz.co.kr)의 분위기. 크림색 종이 배경, 레트로 세리프 헤드라인, 원형 스탬프 엠블럼, 굵은 먹색 라인, 한/영 병기 메뉴. 디자인만 참고하고, 프릳츠의 로고·문구·이미지는 사용하지 않는다.

## 기술
- 빌드 없는 정적 사이트 (HTML + `css/style.css` + `js/main.js`).
- 메뉴는 왼쪽 고정 세로 사이드바(폭 `--side`, 240px). 980px 이하에서는 상단 바 + 햄버거 메뉴.
- 헤더와 푸터는 `js/main.js`의 `NAV` 배열에서 렌더링한다. 메뉴를 바꿀 때는 그 배열만 수정한다. 각 페이지 `<body data-page="...">`로 현재 메뉴를 표시한다.
- 색상과 폰트는 `css/style.css`의 `:root` 변수: --paper, --ink, --red(브랜드), --mustard. 폰트는 Black Han Sans(디스플레이), Noto Serif KR(헤드라인), Noto Sans KR(본문).
- 새 페이지는 기존 페이지의 `<head>`, `#site-header`, `#site-footer`, `js/main.js` 구조를 그대로 따른다.

## 메뉴 (고정)
HOME / 양념킥 | About / 메 뉴 | Menu / 소 스 | Sauce / 요리 클래스 | Class / 문의하기 | Contact

## 남은 작업
README.md의 "아직 채워야 할 것"을 본다.
