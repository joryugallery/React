import { useEffect } from "../lib/h.js";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 창이 열려 있는 동안 Tab 키 이동을 창 안으로 제한하고,
 * 닫히면 창을 열었던 버튼으로 포커스를 돌려준다. (키보드·스크린리더 사용자용)
 * 사용: 모든 Modal
 */
export function useFocusTrap(ref, active) {
  useEffect(() => {
    if (!active || !ref.current) return;
    const box = ref.current;
    const before = document.activeElement;
    const items = () => [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
    (box.querySelector("[data-autofocus]") || box).focus();
    function onKey(e) {
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) { e.preventDefault(); return; }
      const a = list[0], z = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    box.addEventListener("keydown", onKey);
    return () => {
      box.removeEventListener("keydown", onKey);
      if (before && before.focus && document.contains(before)) before.focus();
    };
  }, [active]); // eslint-disable-line
}
