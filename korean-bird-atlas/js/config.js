// 배포 기본 설정. 앱의 설정 창에서 입력한 값이 있으면 그 값을 먼저 쓴다.
// 비워 두면 data/birds.csv, data/spots.csv를 읽고, 관찰 기록은 브라우저에만 저장된다.
window.KBA_CONFIG = {
  birdsUrl: "",   // 새 목록 구글 시트 주소 (웹에 게시 또는 공유 주소)
  spotsUrl: "",   // 탐조 명소 구글 시트 주소
  apiUrl: "",     // Apps Script 웹 앱 주소 (…/exec) — 관찰 기록 공유용
  team: ""        // 팀 코드 (스크립트 속성 TEAM_CODE)
};
