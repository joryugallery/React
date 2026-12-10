import { h, cx } from "../lib/h.js";
import { ALL_MONTHS, monthsToText } from "../lib/months.js";

/**
 * 관찰월 막대 (1~12월 중 볼 수 있는 달을 칠함). 이번 달에는 테두리 표시.
 * 사용: 도감(표 보기) · 상세 · 캘린더
 * @param {boolean} [labels] 월 숫자를 함께 표시
 */
export function MonthBar({ months, color = "var(--accent)", labels = false, current = new Date().getMonth() + 1 }) {
  const set = new Set(months);
  return h("div", { className: cx("months", labels && "months--labels"), role: "img", "aria-label": "관찰 시기: " + (monthsToText(months) || "정보 없음"), style: { "--mc": color } },
    ALL_MONTHS.map((m) => h("span", { key: m, className: cx("months__cell", set.has(m) && "is-on", m === current && "is-now") }, labels ? m : null)));
}
