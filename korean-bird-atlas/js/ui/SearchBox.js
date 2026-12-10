import { h, useRef, useEffect } from "../lib/h.js";
import { Icon } from "./Icon.js";
import { openLayerCount } from "../hooks/useLayer.js";

/**
 * 검색창. hotkey를 주면 그 키("/")로 바로 검색창에 들어간다.
 * 사용: 도감, 명소, 관찰 일지
 */
export function SearchBox({ value, onChange, placeholder = "검색", hotkey, label }) {
  const input = useRef(null);
  useEffect(() => {
    if (!hotkey) return;
    function onKey(e) {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
      if (e.key === hotkey && !typing && !openLayerCount()) { e.preventDefault(); input.current?.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey]);

  return h("label", { className: "search" },
    h(Icon, { name: "search", size: 16 }),
    h("input", {
      ref: input, type: "search", value, placeholder, "aria-label": label || placeholder,
      onChange: (e) => onChange(e.target.value),
      onKeyDown: (e) => { if (e.key === "Escape" && value) { e.stopPropagation(); onChange(""); } }
    }),
    hotkey && !value && h("kbd", null, hotkey));
}
