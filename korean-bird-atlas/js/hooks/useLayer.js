import { useEffect, useRef } from "../lib/h.js";

// 열려 있는 창(Modal)들을 쌓아 두는 목록. Esc를 누르면 가장 위의 창만 닫힌다.
const stack = [];

function onKey(e) {
  if (e.key !== "Escape" || !stack.length) return;
  e.preventDefault();
  stack[stack.length - 1].current();
}

/**
 * 창이 열려 있는 동안 Esc로 닫기 + 뒤 화면 스크롤 막기.
 * 사용: 모든 Modal
 */
export function useLayer(open, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const entry = { current: () => closeRef.current && closeRef.current() };
    stack.push(entry);
    if (stack.length === 1) {
      document.addEventListener("keydown", onKey);
      document.body.classList.add("no-scroll");
    }
    return () => {
      stack.splice(stack.indexOf(entry), 1);
      if (!stack.length) {
        document.removeEventListener("keydown", onKey);
        document.body.classList.remove("no-scroll");
      }
    };
  }, [open]);
}

/** 지금 열린 창 개수 (단축키를 막을 때 사용) */
export const openLayerCount = () => stack.length;
