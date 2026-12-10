import { h, cx, useState, useMemo } from "../lib/h.js";
import { useApp } from "../app/AppContext.js";
import { useBirds, SORT_LABELS } from "../hooks/useBirds.js";
import { useLocalStore } from "../hooks/useLocalStore.js";
import { TYPES } from "../lib/birds.js";
import { monthsToText } from "../lib/months.js";
import { SearchBox } from "../ui/SearchBox.js";
import { EmptyState } from "../ui/EmptyState.js";
import { Button } from "../ui/Button.js";
import { BirdCard } from "../bird/BirdCard.js";
import { BirdThumb } from "../bird/BirdThumb.js";
import { TypeTag } from "../bird/TypeTag.js";
import { MonthBar } from "../bird/MonthBar.js";
import { FilterBar } from "../bird/FilterBar.js";
import { FavButton, CompareButton, QuickSightButton } from "../bird/actions.js";

const VIEWS = [
  { key: "grid", label: "카드", icon: "grid" },
  { key: "list", label: "목록", icon: "list" },
  { key: "table", label: "표", icon: "table" }
];

/** 도감: 70종 검색·필터·정렬, 카드/목록/표 보기 */
export function BirdListPage() {
  const { birds, favs, toggleFav, compare, toggleCompare, openBird, quickSight } = useApp();
  const [q, setQ] = useState("");
  const [types, setTypes] = useState([]);
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useLocalStore("kba.sort", "id");
  const [view, setView] = useLocalStore("kba.view", "grid");

  const list = useBirds(birds, { q, types, sort, onlyIds: favOnly ? favs : null });
  const counts = useMemo(() => Object.fromEntries(Object.keys(TYPES).map((k) => [k, birds.filter((b) => b.type === k).length])), [birds]);

  // 카드 안에 넣을 버튼: 도감에서는 관찰 기록·비교·즐겨찾기
  const actionsFor = (b) => [
    h(QuickSightButton, { key: "s", name: b.ko, onAdd: () => quickSight(b) }),
    h(CompareButton, { key: "c", name: b.ko, on: compare.includes(b.id), onToggle: () => toggleCompare(b.id) }),
    h(FavButton, { key: "f", name: b.ko, on: favs.includes(b.id), onToggle: () => toggleFav(b.id) })
  ];

  return h("section", { className: "page" },
    h("header", { className: "page__head" },
      h("h1", null, "도감"),
      h("p", null, `한국에서 볼 수 있는 새 ${birds.length}종 · 카드를 누르면 자세한 정보가 열려요`)),
    h("div", { className: "toolbar" },
      h(SearchBox, { value: q, onChange: setQ, placeholder: "이름, 영명, 학명, 서식지, 초성(ㄱㅊㅇㄹ)으로 검색", hotkey: "/", label: "새 검색" }),
      h("div", { className: "toolbar__right" },
        h("label", { className: "select" }, h("span", { className: "sr" }, "정렬"),
          h("select", { value: sort, onChange: (e) => setSort(e.target.value) },
            Object.entries(SORT_LABELS).map(([k, v]) => h("option", { key: k, value: k }, v)))),
        h("div", { className: "seg", role: "group", "aria-label": "보기 방식" },
          VIEWS.map((v) => h(Button, { key: v.key, variant: "ghost", icon: v.icon, pressed: view === v.key, onClick: () => setView(v.key) }, v.label))))),
    h(FilterBar, { value: types, onChange: setTypes, counts },
      h("button", { type: "button", className: cx("chip", favOnly && "is-on"), "aria-pressed": favOnly, onClick: () => setFavOnly(!favOnly) }, "즐겨찾기만 ", h("span", { className: "chip__n" }, favs.length))),
    h("p", { className: "result-count", role: "status" }, `${list.length}종 표시 중`),

    !list.length
      ? h(EmptyState, { title: "조건에 맞는 새가 없어요", action: h(Button, { onClick: () => { setQ(""); setTypes([]); setFavOnly(false); } }, "조건 초기화") }, "검색어나 필터를 바꿔 보세요.")
      : view === "table"
        ? h("div", { className: "table-wrap" }, h("table", { className: "table" },
            h("thead", null, h("tr", null, ["", "이름", "분류", "몸길이", "관찰 시기", ""].map((t, i) => h("th", { key: i, scope: "col" }, t)))),
            h("tbody", null, list.map((b) => h("tr", { key: b.id },
              h("td", null, h(BirdThumb, { bird: b, size: "xs" })),
              h("td", null, h("button", { type: "button", className: "link", onClick: () => openBird(b.id) }, b.ko), h("small", null, b.en)),
              h("td", null, h(TypeTag, { type: b.type })),
              h("td", null, b.lenText),
              h("td", null, h(MonthBar, { months: b.months }), h("small", null, monthsToText(b.months))),
              h("td", { className: "table__actions" }, actionsFor(b)))))))
        : h("div", { className: cx("cards", "cards--" + view) },
            list.map((b) => h(BirdCard, { key: b.id, bird: b, variant: view, onOpen: openBird, actions: actionsFor(b) }))));
}
