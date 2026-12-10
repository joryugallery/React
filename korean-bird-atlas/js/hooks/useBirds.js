import { useMemo } from "../lib/h.js";

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
/** "가창오리" → "ㄱㅊㅇㄹ" (초성 검색용) */
function chosung(s) {
  return [...s].map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
  }).join("");
}

/** 검색어 하나가 새 한 종에 맞는지 */
export function matchBird(b, q) {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  if (/^[ㄱ-ㅎ]+$/.test(t)) return chosung(b.ko).includes(t);
  return [b.ko, b.en, b.sci, b.family, b.habitat, b.region, ...b.tags].join(" ").toLowerCase().includes(t);
}

const SORTS = {
  id: (a, b) => a.id - b.id,
  name: (a, b) => a.ko.localeCompare(b.ko, "ko"),
  small: (a, b) => (a.len || 999) - (b.len || 999),
  large: (a, b) => (b.len || 0) - (a.len || 0)
};
export const SORT_LABELS = { id: "기본순", name: "이름순", small: "작은 순", large: "큰 순" };

/**
 * 새 목록 거르기·정렬. 도감, 캘린더, 명소, 관찰 일지가 함께 쓴다.
 * @param {import("../lib/birds.js").Bird[]} birds
 * @param {{q?:string, types?:string[], month?:number, onlyIds?:number[], sort?:string}} filters
 */
export function useBirds(birds, filters = {}) {
  const { q = "", types = [], month = 0, onlyIds = null, sort = "id" } = filters;
  return useMemo(() => {
    const only = onlyIds ? new Set(onlyIds) : null;
    return (birds || [])
      .filter((b) => (!types.length || types.includes(b.type))
        && (!month || b.months.includes(month))
        && (!only || only.has(b.id))
        && matchBird(b, q))
      .sort(SORTS[sort] || SORTS.id);
  }, [birds, q, types.join(","), month, onlyIds && onlyIds.join(","), sort]); // eslint-disable-line
}
