import { h } from "../lib/h.js";
import { TYPES, IUCN } from "../lib/birds.js";
import { Tag } from "../ui/Tag.js";

/**
 * 분류 태그 (텃새·여름철새·겨울철새·나그네새). 공통 Tag에 분류별 색과 아이콘만 정해서 넘긴다.
 * 사용: 도감 · 상세 · 캘린더 · 관찰 일지
 */
export function TypeTag({ type, variant = "solid" }) {
  const t = TYPES[type] || TYPES.resident;
  return h(Tag, { variant, color: t.color, icon: t.icon }, t.label);
}

/** IUCN 보전 등급 태그 (관심필요는 표시하지 않음) */
export function IucnTag({ code, always = false }) {
  const t = IUCN[code];
  if (!t || (!always && t.level === 0)) return null;
  return h(Tag, { variant: t.level >= 2 ? "solid" : "outline", color: t.level >= 3 ? "var(--berry)" : "var(--gold)", title: "IUCN 적색목록 등급" }, `${code} · ${t.label}`);
}
