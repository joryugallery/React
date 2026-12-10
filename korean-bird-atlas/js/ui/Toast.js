import { h, useState, useCallback, useRef } from "../lib/h.js";

/**
 * 화면 아래 잠깐 뜨는 알림.
 * const [toastEl, toast] = useToast();  toast("저장했어요");
 */
export function useToast() {
  const [msg, setMsg] = useState("");
  const timer = useRef(0);
  const toast = useCallback((text) => {
    setMsg(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2400);
  }, []);
  const el = h("div", { className: "toast" + (msg ? " is-on" : ""), role: "status", "aria-live": "polite" }, msg);
  return [el, toast];
}
