# 한반도의 새 · Korean Bird Atlas (v2)

> 웹프로그래밍활용 기말고사 과제 — React 컴포넌트 재사용 웹 도감

한국에서 볼 수 있는 새 70종을 검색하고, 월별 관찰 시기와 탐조 명소를 보고, 관찰 기록을 남기는 웹 도감입니다.
HTML · CSS · JavaScript · React · jQuery만 사용하고, 빌드 도구 없이 동작합니다.

![도감 화면](docs/screenshot-list.jpg)

![새 상세 창](docs/screenshot-detail.jpg)

### React 재사용 방법
- **props(variant)**: `BirdCard`(grid · list · compact), `Button`(solid · soft · ghost · icon)을 prop 하나로 바꿔 씀
- **children**: 공통 `Modal` 하나로 새 상세 · 관찰 기록 · 비교함 · 설정 창 4종을 만듦
- **커스텀 훅**: `useLocalStore`, `useResource`, `useBirds`, `useLayer`, `useFocusTrap`, `useHashRoute`, `useJournal`
- **Context**: `AppContext` / `useApp()`으로 앱 전체 값을 화면에 전달

## 실행

ES 모듈을 쓰기 때문에 `index.html`을 더블클릭(file://)하면 열리지 않습니다. 로컬 서버로 여세요.

- **IntelliJ / WebStorm**: `index.html`을 열고 오른쪽 위 브라우저 아이콘 클릭 (내장 서버)
- **VS Code**: Live Server 확장 → `index.html`에서 "Open with Live Server"
- **터미널**: 이 폴더에서 `python3 -m http.server 8000` → http://localhost:8000
- **배포**: GitHub 저장소에 올리고 Settings → Pages → main 브랜치 루트 선택

| 주소 | 내용 |
|---|---|
| `index.html` | 도감 앱 (도감 · 계절 캘린더 · 탐조 명소 · 관찰 일지) |
| `components.html` | 부품 견본: 모든 컴포넌트를 variant별로 확인 |
| `admin.html` | 데이터 관리 (jQuery): 시트 CSV 검사·수정 |
| `test.html` | 단위 테스트 31개 (브라우저에서 바로 실행) |

## 폴더 구조

```
index.html  components.html  admin.html  test.html
css/
  tokens.css      색·간격 변수 (다크 테마 포함)
  app.css         앱 화면
  gallery.css     부품 견본 페이지
  admin.css       관리 페이지
js/
  main.js         시작점
  config.js       시트 주소·Apps Script 주소 기본값
  app/            App(라우팅·창 관리), AppContext, SettingsForm
  pages/          BirdListPage, CalendarPage, SpotsPage, JournalPage
  bird/           BirdCard, BirdThumb, TypeTag, MonthBar, FilterBar, BirdDetail, SightingForm, CompareTable, actions
  ui/             Button, Icon, Tag, Modal, Tabs, SearchBox, EmptyState, StatTile, Toast
  hooks/          useLocalStore, useResource, useBirds, useLayer, useFocusTrap, useHashRoute, useJournal
  lib/            h(React.createElement), csv, months, birds(Bird 형식), api(서버 통신)
  gallery.js  admin.js  tests.js
data/             birds.csv(70종), spots.csv(12곳)
apps-script/      Code.gs (구글 시트 백엔드)
tools/            fetch-images.mjs (위키미디어 공용 사진 받기)
vendor/           react, react-dom, jquery
```

## 재사용 구조

| 방법 | 예 | 쓰는 곳 |
|---|---|---|
| props (variant) | `h(BirdCard, { bird, variant: "list", actions })` | 도감 · 명소 · 관찰 일지 |
| children | `h(Modal, { title }, h(SightingForm, ...))` | 상세 · 기록 폼 · 비교 · 설정 |
| 커스텀 훅 | `useLocalStore("kba.favs", [])` | 즐겨찾기 · 테마 · 비교 · 설정 · 기록 |

규칙: 두 곳 이상 쓰이면 컴포넌트로 분리 · 컴포넌트는 props로만 데이터를 받음(fetch는 `lib/api.js`) ·
모양 차이는 variant · 색은 CSS 변수 · React 화면에는 jQuery를 쓰지 않음(jQuery는 admin.html 전용)

## 데이터 연결 (선택)

- 새 목록·명소를 구글 시트로 관리하려면: 시트를 "웹에 게시"하고 앱의 설정(톱니바퀴)에 주소를 넣거나 `js/config.js`에 적습니다.
- 관찰 기록을 여럿이 공유하려면: `apps-script/Code.gs`를 시트의 Apps Script에 붙여 넣고 웹 앱으로 배포 → 설정에 웹 앱 주소와 팀 코드 입력.
- 새 사진: `node tools/fetch-images.mjs` (Node 18 이상) → `imgs/`에 저장되고 출처가 CSV에 기록됩니다. 사진이 없으면 대표 색 배경으로 표시됩니다.

## 테스트

- `test.html`: 관찰월 해석, CSV, Bird 형식, 검색, 동기화 병합 등 순수 함수 31개
- `dev-tests/test_app.py` (개발용, Python Playwright): 화면 동작 48개. 앱을 :8810, mock Apps Script를 :8770에 띄우고 실행
