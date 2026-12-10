import { h, cx } from "../lib/h.js";

/**
 * 탭. 키보드 ←/→로 이동 가능.
 * @param {{key:string, label:string, count?:number}[]} items
 */
export function Tabs({ items, value, onChange, label = "탭" }) {
  function onKey(e) {
    const i = items.findIndex((t) => t.key === value);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = items[(i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length];
      onChange(next.key);
      requestAnimationFrame(() => document.getElementById("tab-" + next.key)?.focus());
    }
  }
  return h("div", { className: "tabs", role: "tablist", "aria-label": label, onKeyDown: onKey },
    items.map((t) => h("button", {
      key: t.key, id: "tab-" + t.key, type: "button", role: "tab",
      className: cx("tabs__tab", t.key === value && "is-on"),
      "aria-selected": t.key === value, tabIndex: t.key === value ? 0 : -1,
      onClick: () => onChange(t.key)
    }, t.label, t.count !== undefined && h("span", { className: "tabs__count" }, t.count))));
}
