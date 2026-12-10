import { h } from "../lib/h.js";
import { Icon } from "./Icon.js";

/** 목록이 비었을 때 안내. 사용: 도감, 캘린더, 관찰 일지 */
export function EmptyState({ icon = "search", title, children, action }) {
  return h("div", { className: "empty", role: "status" },
    h(Icon, { name: icon, size: 40 }),
    h("p", { className: "empty__title" }, title),
    children && h("p", { className: "empty__text" }, children),
    action);
}
