import { h, cx } from "../lib/h.js";
import { Icon } from "./Icon.js";

/**
 * 작은 꼬리표.
 * @param {"plain"|"solid"|"outline"} variant
 * @param {string} [color] solid일 때 배경색 (CSS 값)
 */
export function Tag({ children, variant = "plain", color, icon, title }) {
  return h("span", {
    className: cx("tag", "tag--" + variant),
    style: color ? { "--tag-c": color } : undefined,
    title
  }, icon && h(Icon, { name: icon, size: 12 }), children);
}
