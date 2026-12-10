import { h } from "../lib/h.js";
import { monthsToText } from "../lib/months.js";
import { BirdThumb } from "./BirdThumb.js";
import { TypeTag } from "./TypeTag.js";
import { MonthBar } from "./MonthBar.js";
import { Button } from "../ui/Button.js";
import { EmptyState } from "../ui/EmptyState.js";

/** 비교함 내용 (Modal의 children). 최대 3종을 나란히 비교 */
export function CompareTable({ birds, onRemove, onOpen }) {
  if (!birds.length) return h(EmptyState, { icon: "compare", title: "비교할 새가 없어요" }, "카드나 상세 화면의 비교 버튼으로 최대 3종까지 담을 수 있어요.");
  const row = (label, fn) => h("tr", null, h("th", { scope: "row" }, label), birds.map((b) => h("td", { key: b.id }, fn(b))));
  return h("div", { className: "compare" },
    h("table", null,
      h("thead", null, h("tr", null, h("td"), birds.map((b) => h("th", { key: b.id, scope: "col" },
        h("button", { type: "button", className: "compare__open", onClick: () => onOpen(b.id) }, h(BirdThumb, { bird: b, size: "s" }), h("span", null, b.ko)),
        h(Button, { variant: "ghost", onClick: () => onRemove(b.id) }, "빼기"))))),
      h("tbody", null,
        row("분류", (b) => h(TypeTag, { type: b.type })),
        row("몸길이", (b) => b.lenText),
        row("몸무게", (b) => b.weight),
        row("먹이", (b) => b.food),
        row("서식지", (b) => b.habitat),
        row("관찰 시기", (b) => h("div", null, h(MonthBar, { months: b.months }), h("small", null, monthsToText(b.months)))),
        row("생김새", (b) => b.look))));
}
