import { h, useState, Fragment } from "../lib/h.js";
import { IUCN } from "../lib/birds.js";
import { monthsToText } from "../lib/months.js";
import { Tabs } from "../ui/Tabs.js";
import { Button } from "../ui/Button.js";
import { BirdThumb } from "./BirdThumb.js";
import { TypeTag, IucnTag } from "./TypeTag.js";
import { MonthBar } from "./MonthBar.js";

const TABS = [
  { key: "basic", label: "기본" },
  { key: "look", label: "생김새" },
  { key: "eco", label: "생태" }
];

/**
 * 새 상세 내용. 창의 틀은 Modal이 맡고, 이 컴포넌트는 Modal의 children으로 들어가는 내용만 그린다.
 */
export function BirdDetail({ bird, sightings, fav, onFav, inCompare, onCompare, onAddSighting }) {
  const [tab, setTab] = useState("basic");
  const fact = (label, value) => value && h("div", { className: "fact" }, h("dt", null, label), h("dd", null, value));
  const iucn = IUCN[bird.iucn];

  return h("div", { className: "detail" },
    h("div", { className: "detail__hero" },
      h(BirdThumb, { bird, size: "l" }),
      bird.credit && h("p", { className: "detail__credit" }, "사진 ",
        bird.creditUrl ? h("a", { href: bird.creditUrl, target: "_blank", rel: "noopener" }, bird.credit) : bird.credit)),
    h("div", { className: "detail__meta" },
      h(TypeTag, { type: bird.type }),
      h(IucnTag, { code: bird.iucn, always: true }),
      bird.protect && h("span", { className: "detail__protect" }, bird.protect),
      h("span", { className: "detail__sci" }, h("i", null, bird.sci), " · ", bird.family)),
    h("p", { className: "detail__summary" }, bird.summary),
    h("div", { className: "detail__buttons" },
      h(Button, { icon: "heart", pressed: fav, onClick: onFav }, fav ? "즐겨찾기 해제" : "즐겨찾기"),
      h(Button, { icon: "compare", pressed: inCompare, onClick: onCompare }, inCompare ? "비교에서 빼기" : "비교에 담기"),
      h(Button, { variant: "solid", icon: "plus", onClick: onAddSighting }, "관찰 기록")),
    h(Tabs, { items: TABS, value: tab, onChange: setTab, label: "새 정보" }),
    h("div", { className: "detail__panel", role: "tabpanel", "aria-labelledby": "tab-" + tab },
      tab === "basic" && h(Fragment, null,
        h("dl", { className: "facts" },
          fact("몸길이", bird.lenText), fact("몸무게", bird.weight), fact("먹이", bird.food),
          fact("서식지", bird.habitat), fact("지역", bird.region), fact("보전 등급", iucn && `${bird.iucn} · ${iucn.label}`)),
        h("h3", { className: "detail__h" }, "관찰 시기 ", h("small", null, monthsToText(bird.months))),
        h(MonthBar, { months: bird.months, labels: true })),
      tab === "look" && h("dl", { className: "facts facts--wide" },
        fact("생김새", bird.look), fact("수컷", bird.male), fact("암컷", bird.female), fact("울음소리", bird.call)),
      tab === "eco" && h("dl", { className: "facts facts--wide" },
        fact("생태", bird.ecology), fact("알고 계셨나요", bird.fact))),
    h("h3", { className: "detail__h" }, "내 관찰 기록 ", h("small", null, sightings.length ? `${sightings.length}회` : "아직 없음")),
    sightings.length > 0 && h("ul", { className: "detail__sightings" },
      sightings.slice(0, 5).map((s) => h("li", { key: s.id }, h("b", null, s.date), " ", s.place || "장소 미기록", " · ", s.count, "마리"))));
}

