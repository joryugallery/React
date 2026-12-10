import { h, useState } from "../lib/h.js";
import { Button } from "../ui/Button.js";
import { today } from "../hooks/useJournal.js";

/**
 * 관찰 기록 입력 폼. Modal의 children으로 들어간다.
 * bird를 주면 그 새로 고정, 안 주면 목록에서 고른다.
 */
export function SightingForm({ birds, bird, initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => ({
    birdId: bird ? bird.id : (initial?.birdId || birds[0]?.id || 0),
    date: initial?.date || today(),
    place: initial?.place || "",
    count: initial?.count || 1,
    note: initial?.note || ""
  }));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const b = birds.find((x) => x.id === +form.birdId);
    if (!b) return;
    onSubmit({ ...form, birdId: b.id, birdName: b.ko, count: Math.max(1, parseInt(form.count, 10) || 1), place: form.place.trim(), note: form.note.trim() });
  }

  return h("form", { className: "form", onSubmit: submit },
    !bird && h("label", { className: "field" }, h("span", null, "새"),
      h("select", { value: form.birdId, onChange: set("birdId"), "data-autofocus": true },
        birds.map((b) => h("option", { key: b.id, value: b.id }, b.ko)))),
    h("div", { className: "form__row" },
      h("label", { className: "field" }, h("span", null, "날짜"), h("input", { type: "date", value: form.date, max: today(), required: true, onChange: set("date") })),
      h("label", { className: "field field--small" }, h("span", null, "개체 수"), h("input", { type: "number", min: 1, max: 99999, value: form.count, onChange: set("count") }))),
    h("label", { className: "field" }, h("span", null, "장소"), h("input", { type: "text", value: form.place, placeholder: "예: 순천만 습지", maxLength: 80, onChange: set("place"), "data-autofocus": bird ? true : undefined })),
    h("label", { className: "field" }, h("span", null, "메모"), h("textarea", { rows: 3, value: form.note, maxLength: 500, onChange: set("note") })),
    h("div", { className: "form__buttons" },
      h(Button, { variant: "ghost", onClick: onCancel }, "취소"),
      h("button", { type: "submit", className: "btn btn--solid" }, initial ? "수정 저장" : "기록 저장")));
}
