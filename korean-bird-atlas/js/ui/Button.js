import { h, cx } from "../lib/h.js";
import { Icon } from "./Icon.js";

/**
 * 버튼. variant로 모양만 바꾼다.
 * @param {"solid"|"ghost"|"soft"|"icon"} variant
 * @param {string} [icon]  앞에 붙일 아이콘 이름
 * @param {boolean} [pressed] 켜짐/꺼짐 버튼일 때 상태 (aria-pressed)
 */
export function Button({ variant = "soft", icon, iconSize, children, className, pressed, label, ...rest }) {
  return h("button", {
    type: "button",
    className: cx("btn", "btn--" + variant, pressed && "is-on", className),
    "aria-pressed": pressed === undefined ? undefined : !!pressed,
    "aria-label": label,
    title: variant === "icon" ? label : undefined,
    ...rest
  }, icon && h(Icon, { name: icon, size: iconSize || (variant === "icon" ? 18 : 16), filled: icon === "heart" && pressed }), children);
}
