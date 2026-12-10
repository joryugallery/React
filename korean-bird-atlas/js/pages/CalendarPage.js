import { h, cx, useState } from "../lib/h.js";
import { useApp } from "../app/AppContext.js";
import { useBirds } from "../hooks/useBirds.js";
import { ALL_MONTHS } from "../lib/months.js";
import { TYPES } from "../lib/birds.js";
import { EmptyState } from "../ui/EmptyState.js";
import { BirdThumb } from "../bird/BirdThumb.js";
import { TypeTag } from "../bird/TypeTag.js";
import { MonthBar } from "../bird/MonthBar.js";
import { FilterBar } from "../bird/FilterBar.js";

/** 계절 캘린더: 달을 고르면 그 달에 볼 수 있는 새 */
export function CalendarPage() {
  const { birds, openBird } = useApp();
  const now = new Date().getMonth() + 1;
  const [month, setMonth] = useState(now);
  const [types, setTypes] = useState([]);
  const list = useBirds(birds, { month, types, sort: "name" });
  const inMonth = birds.filter((b) => b.months.includes(month));
  const counts = Object.fromEntries(Object.keys(TYPES).map((k) => [k, inMonth.filter((b) => b.type === k).length]));

  return h("section", { className: "page" },
    h("header", { className: "page__head" },
      h("h1", null, "계절 캘린더"),
      h("p", null, "달을 고르면 그 달에 우리나라에서 볼 수 있는 새를 보여 줘요")),
    h("div", { className: "month-picker", role: "group", "aria-label": "월 선택" },
      ALL_MONTHS.map((m) => h("button", {
        key: m, type: "button", className: cx("month-picker__m", m === month && "is-on", m === now && "is-now"),
        "aria-pressed": m === month, onClick: () => setMonth(m)
      }, m, h("small", null, "월")))),
    h(FilterBar, { value: types, onChange: setTypes, counts }),
    h("p", { className: "result-count", role: "status" }, `${month}월에 볼 수 있는 새 ${list.length}종`),
    !list.length
      ? h(EmptyState, { icon: "calendar", title: `${month}월에 해당하는 새가 없어요` }, "분류 필터를 바꿔 보세요.")
      : h("ul", { className: "cal-list" }, list.map((b) => h("li", { key: b.id },
          h("button", { type: "button", className: "cal-row", onClick: () => openBird(b.id) },
            h(BirdThumb, { bird: b, size: "s" }),
            h("span", { className: "cal-row__name" }, h("b", null, b.ko), h("small", null, b.en)),
            h(TypeTag, { type: b.type }),
            h(MonthBar, { months: b.months, current: month }))))));
}
