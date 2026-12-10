// 부품 견본 페이지: 모든 컴포넌트를 variant별로 한 화면에 늘어놓고 확인한다.
// 앱과 똑같은 컴포넌트 파일을 import한다 → 여기서 맞게 보이면 앱의 모든 화면에서도 맞다.
import { h, useState } from "./lib/h.js";
import { loadBirds, getConfig } from "./lib/api.js";
import { Button } from "./ui/Button.js";
import { Tag } from "./ui/Tag.js";
import { Icon, ICONS } from "./ui/Icon.js";
import { Tabs } from "./ui/Tabs.js";
import { SearchBox } from "./ui/SearchBox.js";
import { EmptyState } from "./ui/EmptyState.js";
import { StatTile } from "./ui/StatTile.js";
import { Modal } from "./ui/Modal.js";
import { BirdThumb } from "./bird/BirdThumb.js";
import { BirdCard, SightCount } from "./bird/BirdCard.js";
import { TypeTag, IucnTag } from "./bird/TypeTag.js";
import { MonthBar } from "./bird/MonthBar.js";
import { FilterBar } from "./bird/FilterBar.js";
import { FavButton, CompareButton, QuickSightButton } from "./bird/actions.js";

function Sec({ name, file, where, children, note }) {
  return h("section", { className: "gal__sec" },
    h("h2", null, name, h("code", null, file)),
    note && h("p", null, note),
    where && h("p", { className: "gal__where" }, "사용 화면: ", where),
    children);
}
const Item = ({ code, className, children }) => h("div", { className: "gal__item " + (className || "") }, children, h("code", null, code));

function Gallery({ birds }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("a");
  const [types, setTypes] = useState(["winter"]);
  const [modal, setModal] = useState(false);
  const [dark, setDark] = useState(false);
  const [fav, setFav] = useState(true);
  const bird = birds.find((b) => b.ko === "가창오리") || birds[0];
  const other = birds.find((b) => b.ko === "참새") || birds[1];
  const noop = () => {};
  const actions = [h(QuickSightButton, { key: 1, name: bird.ko, onAdd: noop }), h(CompareButton, { key: 2, name: bird.ko, on: false, onToggle: noop }), h(FavButton, { key: 3, name: bird.ko, on: fav, onToggle: () => setFav(!fav) })];

  return h("main", { className: "gal" },
    h("header", { className: "gal__head" },
      h("div", { className: "gal__row" },
        h("div", null, h("h1", null, "부품 견본"), h("p", null, "앱에서 쓰는 컴포넌트를 variant별로 모아 둔 페이지. 컴포넌트를 고치면 여기서 먼저 확인한다.")),
        h(Button, { className: "gal__toggle", icon: dark ? "sun" : "moon", onClick: () => { setDark(!dark); document.documentElement.dataset.theme = dark ? "light" : "dark"; } }, dark ? "밝게 보기" : "어둡게 보기"))),

    h("h2", { className: "sub-h" }, "공통 UI — 새 데이터와 무관"),
    h(Sec, { name: "Button", file: "ui/Button.js", where: "모든 화면" },
      h("div", { className: "gal__row" },
        h(Item, { code: 'variant="solid"' }, h(Button, { variant: "solid", icon: "plus" }, "기록 추가")),
        h(Item, { code: 'variant="soft"' }, h(Button, { icon: "compare" }, "비교에 담기")),
        h(Item, { code: "pressed" }, h(Button, { icon: "heart", pressed: true }, "즐겨찾기")),
        h(Item, { code: 'variant="ghost"' }, h(Button, { variant: "ghost", icon: "grid" }, "카드")),
        h(Item, { code: 'variant="icon"' }, h(Button, { variant: "icon", icon: "settings", label: "설정" })))),
    h(Sec, { name: "Tag", file: "ui/Tag.js", where: "도감 · 상세 · 캘린더 · 명소 · 관찰 일지" },
      h("div", { className: "gal__row" },
        h(Item, { code: 'variant="plain"' }, h(Tag, null, "14–15 cm")),
        h(Item, { code: 'variant="solid" color' }, h(Tag, { variant: "solid", color: "var(--sage)", icon: "leaf" }, "텃새")),
        h(Item, { code: 'variant="outline"' }, h(Tag, { variant: "outline", color: "var(--accent)" }, "11–2월")))),
    h(Sec, { name: "Icon", file: "ui/Icon.js", note: "선 아이콘. 글자색을 따라가서 다크 모드에서도 그대로 쓴다." },
      h("div", { className: "gal__row" }, Object.keys(ICONS).map((n) => h("span", { key: n, title: n }, h(Icon, { name: n, size: 22 }))))),
    h(Sec, { name: "SearchBox", file: "ui/SearchBox.js", where: "도감 · 명소 · 관찰 일지" },
      h(Item, { code: 'hotkey="/"', className: "gal__wide" }, h(SearchBox, { value: q, onChange: setQ, placeholder: "검색어", hotkey: "/" }))),
    h(Sec, { name: "Tabs", file: "ui/Tabs.js", where: "상세 · 관찰 일지" },
      h(Item, { code: "items · value · onChange", className: "gal__wide" }, h(Tabs, { items: [{ key: "a", label: "기본" }, { key: "b", label: "생김새", count: 3 }, { key: "c", label: "생태" }], value: tab, onChange: setTab }))),
    h(Sec, { name: "EmptyState", file: "ui/EmptyState.js", where: "도감 · 캘린더 · 관찰 일지" },
      h(Item, { code: "icon · title · children · action", className: "gal__wide" }, h(EmptyState, { icon: "book", title: "아직 기록이 없어요", action: h(Button, { variant: "solid" }, "첫 기록 남기기") }, "설명 문장이 여기 들어간다."))),
    h(Sec, { name: "StatTile", file: "ui/StatTile.js", where: "관찰 일지(통계)" },
      h("div", { className: "gal__row" }, h(Item, { code: "label · value · unit" }, h(StatTile, { icon: "bird", label: "본 종", value: 23, unit: "/ 70종" })))),
    h(Sec, { name: "Modal", file: "ui/Modal.js", where: "상세 · 관찰 기록 폼 · 비교 · 설정", note: "틀만 가진 창. 안의 내용은 children으로 받는다. Esc 닫기·포커스 제한·스크롤 막기는 Modal 안에 한 번만 구현." },
      h(Item, { code: 'h(Modal, { title }, children)' }, h(Button, { variant: "solid", onClick: () => setModal(true) }, "Modal 열어 보기"))),

    h("h2", { className: "sub-h" }, "새 관련 컴포넌트 — Bird 객체를 props로 받음"),
    h(Sec, { name: "BirdThumb", file: "bird/BirdThumb.js", where: "도감 · 상세 · 캘린더 · 명소 · 관찰 일지 (5개 화면)", note: "사진이 없으면 대표 색 2개로 배경을 만든다." },
      h("div", { className: "gal__row" }, ["xs", "s"].map((s) => h(Item, { key: s, code: `size="${s}"` }, h(BirdThumb, { bird, size: s }))),
        h(Item, { code: 'size="m"', className: "gal__grid" }, h(BirdThumb, { bird, size: "m" })))),
    h(Sec, { name: "BirdCard", file: "bird/BirdCard.js", where: "도감 · 명소 · 관찰 일지", note: "카드 하나를 variant와 actions만 바꿔 세 화면에서 쓴다." },
      h("div", { className: "gal__row" },
        h(Item, { code: 'variant="grid" actions={즐겨찾기 등}', className: "gal__grid" }, h(BirdCard, { bird, onOpen: noop, actions })),
        h("div", { className: "gal__item gal__list" },
          h(BirdCard, { bird: other, variant: "list", onOpen: noop, actions: h(SightCount, { count: 4, last: "2026-12-03" }) }),
          h("code", null, 'variant="list" actions={SightCount}'),
          h("div", { className: "gal__row" }, h(BirdCard, { bird, variant: "compact", onOpen: noop }), h(BirdCard, { bird: other, variant: "compact", onOpen: noop })),
          h("code", null, 'variant="compact"')))),
    h(Sec, { name: "TypeTag · IucnTag", file: "bird/TypeTag.js", where: "도감 · 상세 · 캘린더 · 관찰 일지" },
      h("div", { className: "gal__row" },
        ["resident", "summer", "winter", "passage"].map((t) => h(Item, { key: t, code: `type="${t}"` }, h(TypeTag, { type: t }))),
        ["NT", "VU", "EN"].map((c) => h(Item, { key: c, code: `code="${c}"` }, h(IucnTag, { code: c }))))),
    h(Sec, { name: "MonthBar", file: "bird/MonthBar.js", where: "도감(표) · 상세 · 캘린더" },
      h("div", { className: "gal__row" },
        h(Item, { code: "months={[11,12,1,2,3]}", className: "gal__grid" }, h(MonthBar, { months: bird.months })),
        h(Item, { code: "labels", className: "gal__list" }, h(MonthBar, { months: bird.months, labels: true })))),
    h(Sec, { name: "FilterBar", file: "bird/FilterBar.js", where: "도감 · 캘린더 · 관찰 일지", note: "children으로 화면마다 추가 조건을 붙일 수 있다." },
      h(Item, { code: "value · onChange · counts · children", className: "gal__wide" }, h(FilterBar, { value: types, onChange: setTypes, counts: { resident: 35, summer: 16, winter: 14, passage: 5 } }, h("button", { className: "chip", type: "button" }, "즐겨찾기만")))),

    modal && h(Modal, { title: "Modal 견본", subtitle: "children으로 받은 내용", size: "sm", onClose: () => setModal(false) },
      h("p", null, "Esc를 누르거나 바깥을 누르면 닫힌다. Tab 키는 이 창 안에서만 이동한다."),
      h("div", { className: "form__buttons", style: { marginTop: 16 } }, h(Button, { variant: "solid", onClick: () => setModal(false) }, "확인"))));
}

const root = window.ReactDOM.createRoot(document.getElementById("root"));
root.render(h("p", { className: "loading" }, "불러오는 중…"));
loadBirds(getConfig()).then((birds) => root.render(h(Gallery, { birds })))
  .catch((err) => root.render(h("p", { className: "loading" }, "새 목록을 불러오지 못했어요: " + err.message)));
