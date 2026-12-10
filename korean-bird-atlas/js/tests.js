// 직접 만든 아주 작은 테스트 도구: test(이름, 함수) + equal(실제, 기대)
// 화면과 상관없는 함수(lib, 훅 안의 순수 함수)를 검사한다.
import { parseMonths, monthsToText } from "./lib/months.js";
import { parseCSV, rowsToObjects, toCSV } from "./lib/csv.js";
import { normalizeBird, normalizeSpot, checkBirdRow } from "./lib/birds.js";
import { toCsvUrl } from "./lib/api.js";
import { matchBird } from "./hooks/useBirds.js";
import { mergeServer } from "./hooks/useJournal.js";

const results = [];
function equal(actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`기대 ${e}, 실제 ${a}`);
}
function test(name, fn) {
  try { fn(); results.push([name, true, ""]); } catch (err) { results.push([name, false, err.message]); }
}

/* 관찰월 */
test("관찰월 3~10", () => equal(parseMonths("3~10"), [3, 4, 5, 6, 7, 8, 9, 10]));
test("관찰월 해를 넘김 11~3", () => equal(parseMonths("11~3"), [1, 2, 3, 11, 12]));
test("관찰월 여러 구간 4~5, 8~10", () => equal(parseMonths("4~5, 8~10"), [4, 5, 8, 9, 10]));
test("관찰월 '연중'", () => equal(parseMonths("연중").length, 12));
test("시트가 날짜로 바꾼 값 복구 (2026. 3. 10)", () => equal(parseMonths("2026. 3. 10"), [3, 4, 5, 6, 7, 8, 9, 10]));
test("시트가 날짜로 바꾼 값 복구 (2026-11-03)", () => equal(parseMonths("2026-11-03"), [1, 2, 3, 11, 12]));
test("잘못된 관찰월 13~2는 알려 줌", () => { const bad = []; parseMonths("13~2", (p) => bad.push(p)); equal(bad, ["13~2"]); });
test("숫자 → 표기 11~3월", () => equal(monthsToText([11, 12, 1, 2, 3]), "11~3월"));
test("숫자 → 표기 연중", () => equal(monthsToText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), "연중"));

/* CSV */
test("CSV 따옴표·쉼표·줄바꿈", () => equal(parseCSV('a,b\n"x, y","줄\n바꿈"\n'), [["a", "b"], ["x, y", "줄\n바꿈"]]));
test("CSV BOM 제거 후 객체로", () => equal(rowsToObjects(parseCSV("﻿id,이름\n1,참새")), [{ id: "1", 이름: "참새" }]));
test("CSV 쓰기 후 다시 읽기", () => {
  const rows = [{ a: '따옴표 "포함"', b: "쉼표, 포함" }];
  equal(rowsToObjects(parseCSV(toCSV(rows))), rows);
});

/* Bird 형식 */
const row = { id: "7", 이름: "가창오리", 영명: "Baikal Teal", 분류: "겨울철새", "몸길이(cm)": "41", 관찰월: "11~3", 태그: "군무, 대형 무리", IUCN: "LC" };
test("normalizeBird: 분류 → 키", () => equal(normalizeBird(row).type, "winter"));
test("normalizeBird: 관찰월 배열", () => equal(normalizeBird(row).months, [1, 2, 3, 11, 12]));
test("normalizeBird: 태그 배열", () => equal(normalizeBird(row).tags, ["군무", "대형 무리"]));
test("normalizeBird: 이름 없으면 null", () => equal(normalizeBird({ id: "1" }), null));
test("normalizeSpot: 대표 종 배열", () => equal(normalizeSpot({ 이름: "순천만", 대표종: "흑두루미, 민물도요" }).species, ["흑두루미", "민물도요"]));
test("checkBirdRow: 정상", () => equal(checkBirdRow(row).errors, []));
test("checkBirdRow: id 중복", () => { const seen = new Set(); checkBirdRow(row, seen); equal(checkBirdRow(row, seen).errors, ["id 중복"]); });
test("checkBirdRow: 분류 오타", () => equal(checkBirdRow({ ...row, 분류: "겨울새" }).errors, ["분류 값 확인 (겨울새)"]));

/* 검색 */
const bird = normalizeBird(row);
test("검색: 이름 일부", () => equal(matchBird(bird, "가창"), true));
test("검색: 초성", () => equal(matchBird(bird, "ㄱㅊㅇㄹ"), true));
test("검색: 영명 대소문자 무시", () => equal(matchBird(bird, "baikal"), true));
test("검색: 태그", () => equal(matchBird(bird, "군무"), true));
test("검색: 안 맞는 말", () => equal(matchBird(bird, "독수리"), false));

/* 시트 주소 */
test("공유 주소 → CSV 주소", () => equal(toCsvUrl("https://docs.google.com/spreadsheets/d/ABC123/edit#gid=42"), "https://docs.google.com/spreadsheets/d/ABC123/gviz/tq?tqx=out:csv&gid=42"));
test("게시 주소 → CSV 주소", () => equal(toCsvUrl("https://docs.google.com/spreadsheets/d/e/2PACX-x/pubhtml"), "https://docs.google.com/spreadsheets/d/e/2PACX-x/pub?output=csv"));

/* 동기화 병합 */
const local = [{ id: "a", updatedAt: "2026-12-01T00:00:00Z", dirty: true, place: "내 수정" }, { id: "b", updatedAt: "2026-12-01T00:00:00Z", dirty: false, place: "옛 값" }];
const server = [{ id: "a", updatedAt: "2026-12-01T00:00:00Z", place: "내 수정", birdId: "1", count: "2", deleted: "" },
  { id: "b", updatedAt: "2026-12-02T00:00:00Z", place: "새 값", birdId: "1", count: "1", deleted: "" },
  { id: "c", updatedAt: "2026-12-02T00:00:00Z", place: "다른 사람", birdId: "3", count: "1", deleted: "1" }];
const merged = mergeServer(local, server, [local[0]]);
const get = (id) => merged.find((s) => s.id === id);
test("병합: 올린 기록은 dirty 해제", () => equal(get("a").dirty, false));
test("병합: 서버가 더 최신이면 서버 값", () => equal(get("b").place, "새 값"));
test("병합: 처음 보는 기록 추가, 숫자·삭제 표시 변환", () => equal([get("c").birdId, get("c").deleted], [3, true]));
test("병합: 올린 뒤 다시 고친 기록은 dirty 유지", () => {
  const edited = [{ ...local[0], updatedAt: "2026-12-03T00:00:00Z", place: "또 고침" }];
  const m = mergeServer(edited, server, [local[0]]);
  equal([m[0].place, m[0].dirty], ["또 고침", true]);
});

/* 결과 표시 */
const ok = results.filter((r) => r[1]).length;
document.getElementById("summary").innerHTML = `<span class="${ok === results.length ? "pass" : "fail"}">${ok} / ${results.length} 통과</span>`;
document.getElementById("out").innerHTML = results.map(([n, p, m]) => `<li class="${p ? "pass" : "fail"}">${p ? "통과" : "실패"} · ${n}${m ? ` <small>${m}</small>` : ""}</li>`).join("");
window.TEST_RESULT = { ok, total: results.length, failed: results.filter((r) => !r[1]) };
