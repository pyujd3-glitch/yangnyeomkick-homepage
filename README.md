# 양념킥 YANGNYEOMKICK 홈페이지

음식점용 소스 전문 브랜드 **양념킥** 홈페이지입니다. 빌드 과정 없는 정적 HTML/CSS/JS 사이트입니다.

## 실행

`index.html`을 브라우저로 열면 됩니다. 로컬 서버로 보고 싶다면:

```bash
python3 -m http.server 8000
```

그다음 http://localhost:8000 을 엽니다.

## 구조

| 파일 | 메뉴 |
|---|---|
| `index.html` | HOME |
| `about.html` | 양념킥 \| About |
| `menu.html` | 메 뉴 \| Menu |
| `sauce.html` | 소 스 \| Sauce |
| `class.html` | 요리 클래스 \| Class |
| `contact.html` | 문의하기 \| Contact |
| `css/style.css` | 공통 스타일 (색상 변수는 `:root`) |
| `js/main.js` | 공통 헤더·푸터 삽입, 모바일 메뉴, 스크롤 애니메이션, 문의 폼 |
| `docs/Yangnyeomkick_Business_Plan.pdf` | 원본 사업계획서 |

## 아직 채워야 할 것

- 전화번호, 이메일, 대표자, 사업자등록번호, 주소 (`js/main.js` 푸터, `contact.html`)
- 스마트스토어 링크 (`sauce.html`의 `href="#"`)
- 제품 용량·가격 (`sauce.html`)
- 문의 폼 실제 전송 연결 (`js/main.js`의 `contactForm()` TODO)
- 실제 제품·음식 사진 (지금은 SVG 일러스트)
- HOME 첫 화면 웍 사진: `assets/wok-photo.jpg`를 실제 사진으로 교체 (지금은 임시 이미지, 조건은 CLAUDE.md 참고)
