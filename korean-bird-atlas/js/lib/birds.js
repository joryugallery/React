// 시트(CSV) 한 줄 → 앱 전체가 함께 쓰는 Bird / Spot 객체
// 모든 컴포넌트는 이 형식만 받는다. 시트 열 이름이 바뀌면 이 파일만 고친다.
import { parseMonths } from "./months.js";

/** 분류: 시트 값 → 앱 안의 키 */
export const TYPES = {
  resident: { label: "텃새", sheet: "텃새", color: "var(--sage)", icon: "leaf" },
  summer: { label: "여름철새", sheet: "여름철새", color: "var(--rust)", icon: "sun" },
  winter: { label: "겨울철새", sheet: "겨울철새", color: "var(--mist)", icon: "snow" },
  passage: { label: "나그네새", sheet: "나그네새", color: "var(--plum)", icon: "route" }
};
const TYPE_BY_SHEET = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [v.sheet, k]));

export const IUCN = {
  LC: { label: "관심필요", level: 0 },
  NT: { label: "준위협", level: 1 },
  VU: { label: "취약", level: 2 },
  EN: { label: "위기", level: 3 },
  CR: { label: "위급", level: 4 }
};

const list = (v) => String(v || "").split(/[,，]/).map((s) => s.trim()).filter(Boolean);

/**
 * @typedef {Object} Bird
 * @property {number}   id
 * @property {string}   ko        이름
 * @property {string}   en        영명
 * @property {string}   sci       학명
 * @property {string}   family    과
 * @property {"resident"|"summer"|"winter"|"passage"} type 분류
 * @property {number}   len       몸길이(cm), 정렬·크기 비교용
 * @property {string}   lenText   몸길이 표기
 * @property {string}   weight    몸무게
 * @property {string}   iucn      IUCN 등급 (LC·NT·VU·EN·CR)
 * @property {string}   protect   법정보호
 * @property {number[]} months    관찰월
 * @property {string}   habitat   서식지
 * @property {string}   region    지역
 * @property {string[]} tags      태그
 * @property {string}   food      먹이
 * @property {string}   call      울음소리
 * @property {string[]} colors    대표 색 2개 (사진이 없을 때 배경)
 * @property {string}   img       사진 경로
 * @property {string}   imgPos    사진 위치 (CSS object-position)
 * @property {string}   credit    사진 출처
 * @property {string}   creditUrl 출처 링크
 * @property {string}   summary   한줄설명
 * @property {string}   look      생김새
 * @property {string}   male      수컷
 * @property {string}   female    암컷
 * @property {string}   ecology   생태
 * @property {string}   fact      알고계셨나요
 */

/** @param {Record<string,string>} r 시트 한 줄 @returns {Bird|null} */
export function normalizeBird(r) {
  const id = parseInt(r["id"], 10);
  const ko = (r["이름"] || "").trim();
  if (!id || !ko) return null;
  return {
    id,
    ko,
    en: r["영명"] || "",
    sci: r["학명"] || "",
    family: r["과"] || "",
    type: TYPE_BY_SHEET[(r["분류"] || "").trim()] || "resident",
    len: parseFloat(r["몸길이(cm)"]) || 0,
    lenText: r["몸길이 표기"] || (r["몸길이(cm)"] ? r["몸길이(cm)"] + " cm" : ""),
    weight: r["몸무게"] || "",
    iucn: (r["IUCN"] || "LC").trim().toUpperCase(),
    protect: r["법정보호"] || "",
    months: parseMonths(r["관찰월"]),
    habitat: r["서식지"] || "",
    region: r["지역"] || "",
    tags: list(r["태그"]),
    food: r["먹이"] || "",
    call: r["울음소리"] || "",
    colors: [r["색1"] || "#c9bfae", r["색2"] || "#5a5147"],
    img: r["사진"] || "",
    imgPos: r["사진위치"] || "50% 50%",
    credit: r["사진출처"] || "",
    creditUrl: r["출처링크"] || "",
    summary: r["한줄설명"] || "",
    look: r["생김새"] || "",
    male: r["수컷"] || "",
    female: r["암컷"] || "",
    ecology: r["생태"] || "",
    fact: r["알고계셨나요"] || ""
  };
}

/**
 * @typedef {Object} Spot
 * @property {string}   name
 * @property {string}   region
 * @property {string}   season   관찰 적기
 * @property {string}   desc
 * @property {string[]} species  대표 종 이름
 */
/** @returns {Spot|null} */
export function normalizeSpot(r) {
  const name = (r["이름"] || "").trim();
  if (!name) return null;
  return { name, region: r["지역"] || "", season: r["적기"] || "", desc: r["설명"] || "", species: list(r["대표종"]) };
}

/**
 * 관리 페이지(admin.html)에서 쓰는 검사 함수. 앱과 같은 규칙(parseMonths, TYPES, IUCN)을 쓴다.
 * @returns {{errors: string[], warnings: string[]}} errors: 앱에서 잘못 보일 값 / warnings: 고치면 좋은 값
 */
export function checkBirdRow(r, seenIds) {
  const errors = [], warnings = [];
  const id = parseInt(r["id"], 10);
  if (!id) errors.push("id가 숫자가 아님");
  else if (seenIds) {
    if (seenIds.has(id)) errors.push("id 중복");
    seenIds.add(id);
  }
  if (!(r["이름"] || "").trim()) errors.push("이름 없음");
  if (!TYPE_BY_SHEET[(r["분류"] || "").trim()]) errors.push(`분류 값 확인 (${r["분류"] || "빈칸"})`);
  const bad = [];
  const ms = parseMonths(r["관찰월"], (p) => bad.push(p));
  if (bad.length) errors.push(`관찰월 해석 불가: ${bad.join(", ")}`);
  else if (!ms.length) errors.push("관찰월 없음");
  if (r["IUCN"] && !IUCN[(r["IUCN"] || "").trim().toUpperCase()]) errors.push(`IUCN 값 확인 (${r["IUCN"]})`);
  if (r["몸길이(cm)"] && isNaN(parseFloat(r["몸길이(cm)"]))) warnings.push("몸길이가 숫자가 아님 (크기 정렬에서 빠짐)");
  if (r["사진"] && !r["사진출처"]) warnings.push("사진 출처 없음 (tools/fetch-images.mjs로 채울 수 있음)");
  if (!(r["한줄설명"] || "").trim()) warnings.push("한줄설명 없음");
  return { errors, warnings };
}
