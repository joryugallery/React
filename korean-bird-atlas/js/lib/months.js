// 관찰월 문자열 ↔ 숫자 배열
// "3~10" → [3..10], "11~3" → [11,12,1,2,3], "4~5, 8~10" → [4,5,8,9,10]
// 구글 시트가 "3-10"을 날짜(2026. 3. 10)로 바꿔 버린 값도 되돌린다.

export const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * @param {string} value 시트에 적힌 관찰월
 * @param {(part:string)=>void} [onBad] 해석하지 못한 조각을 알려 줄 함수
 * @returns {number[]} 1~12 사이의 월, 오름차순
 */
export function parseMonths(value, onBad = () => {}) {
  let raw = String(value || "").trim();
  const dm = raw.match(/^(?:\d{4}[.\-/]\s*)?(\d{1,2})[.\-/]\s*(\d{1,2})\.?$/);
  if (dm && +dm[1] >= 1 && +dm[1] <= 12 && +dm[2] >= 1 && +dm[2] <= 12 && !/^\d{1,2}-\d{1,2}$/.test(raw)) {
    raw = `${+dm[1]}~${+dm[2]}`;
  }
  const t = raw.replace(/\s|월/g, "");
  if (!t) return [];
  if (/^(전체|연중|사계절|all)$/i.test(t)) return [...ALL_MONTHS];
  const out = new Set();
  for (const part of t.split(/[,，]/)) {
    if (!part) continue;
    const m = part.match(/^(\d{1,2})(?:[-~–](\d{1,2}))?$/);
    const a = m ? +m[1] : 0;
    const b = m ? (m[2] ? +m[2] : a) : 0;
    if (!m || a < 1 || a > 12 || b < 1 || b > 12) { onBad(part); continue; }
    for (let k = a; ; k = (k % 12) + 1) { out.add(k); if (k === b) break; }
  }
  return [...out].sort((x, y) => x - y);
}

/** 숫자 배열 → "3~10" 같은 짧은 표기 */
export function monthsToText(months) {
  const set = new Set(months || []);
  if (set.size === 12) return "연중";
  if (!set.size) return "";
  let start = 1;
  while (set.has(start)) start++;
  const runs = [];
  let cur = null;
  for (let k = 0; k < 12; k++) {
    const m = ((start - 1 + k) % 12) + 1;
    if (set.has(m)) { if (!cur) cur = [m, m]; else cur[1] = m; }
    else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs.map(([a, b]) => (a === b ? `${a}월` : `${a}~${b}월`)).join(", ");
}
