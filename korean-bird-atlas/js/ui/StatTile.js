import { h } from "../lib/h.js";
import { Icon } from "./Icon.js";

/** 숫자 하나를 크게 보여 주는 칸. 사용: 관찰 일지 통계 */
export function StatTile({ label, value, unit, icon }) {
  return h("div", { className: "stat" },
    icon && h(Icon, { name: icon, size: 20 }),
    h("p", { className: "stat__value" }, value, unit && h("small", null, unit)),
    h("p", { className: "stat__label" }, label));
}
