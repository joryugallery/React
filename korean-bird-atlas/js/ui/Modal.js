import { h, cx, useRef, useId } from "../lib/h.js";
import { useLayer } from "../hooks/useLayer.js";
import { useFocusTrap } from "../hooks/useFocusTrap.js";
import { Button } from "./Button.js";

/**
 * 공통 창(Modal). 틀과 공통 기능만 가지고, 안의 내용은 children으로 받는다.
 * - Esc로 닫기, 뒤 화면 스크롤 막기 (useLayer)
 * - 창 안에서만 Tab 이동, 닫으면 원래 버튼으로 포커스 복귀 (useFocusTrap)
 * - 바깥 어두운 곳을 누르면 닫기
 * 사용: 새 상세 · 관찰 기록 폼 · 비교 · 설정
 *
 * h(Modal, { title: "관찰 기록", onClose }, h(SightingForm, { bird }))
 */
export function Modal({ title, subtitle, onClose, size = "md", actions, children, hero }) {
  const box = useRef(null);
  const titleId = useId();
  useLayer(true, onClose);
  useFocusTrap(box, true);

  return h("div", {
    className: "modal-backdrop",
    onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); }
  },
    h("div", {
      ref: box, className: cx("modal", "modal--" + size), role: "dialog", "aria-modal": "true",
      "aria-labelledby": titleId, tabIndex: -1
    },
      hero,
      h("header", { className: "modal__head" },
        h("div", null,
          h("h2", { id: titleId, className: "modal__title" }, title),
          subtitle && h("p", { className: "modal__sub" }, subtitle)),
        h("div", { className: "modal__actions" },
          actions,
          h(Button, { variant: "icon", icon: "close", label: "닫기", onClick: onClose }))),
      h("div", { className: "modal__body" }, children)));
}
