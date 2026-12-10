import { h, cx } from "../lib/h.js";
import { TYPES } from "../lib/birds.js";
import { Icon } from "../ui/Icon.js";

/**
 * 분류 필터 (여러 개 선택 가능). children으로 화면마다 필요한 추가 조건을 붙인다.
 * 사용: 도감 · 캘린더 · 관찰 일지
 * @param {string[]} value 선택한 분류 키
 * @param {Record<string,number>} [counts] 분류별 개수
 */
export function FilterBar({ value, onChange, counts, children }) {
  const toggle = (k) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return h("div", { className: "filters", role: "group", "aria-label": "분류 필터" },
    h("button", { type: "button", className: cx("chip", !value.length && "is-on"), "aria-pressed": !value.length, onClick: () => onChange([]) }, "전체"),
    Object.entries(TYPES).map(([k, t]) => h("button", {
      key: k, type: "button", className: cx("chip", value.includes(k) && "is-on"), "aria-pressed": value.includes(k),
      style: { "--chip-c": t.color }, onClick: () => toggle(k)
    }, h(Icon, { name: t.icon, size: 13 }), t.label, counts && h("span", { className: "chip__n" }, counts[k] || 0))),
    children && h("span", { className: "filters__extra" }, children));
}
