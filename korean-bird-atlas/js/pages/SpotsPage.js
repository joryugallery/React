import { h, useState, useMemo } from "../lib/h.js";
import { useApp } from "../app/AppContext.js";
import { SearchBox } from "../ui/SearchBox.js";
import { Icon } from "../ui/Icon.js";
import { Tag } from "../ui/Tag.js";
import { BirdCard } from "../bird/BirdCard.js";

/** 탐조 명소: 장소별 관찰 적기와 대표 종 (대표 종은 작은 BirdCard) */
export function SpotsPage() {
  const { spots, birds, openBird } = useApp();
  const [q, setQ] = useState("");
  const byName = useMemo(() => new Map(birds.map((b) => [b.ko, b])), [birds]);
  const t = q.trim();
  const list = spots.filter((s) => !t || [s.name, s.region, s.desc, ...s.species].join(" ").includes(t));

  return h("section", { className: "page" },
    h("header", { className: "page__head" },
      h("h1", null, "탐조 명소"),
      h("p", null, `전국 탐조 명소 ${spots.length}곳 · 대표 종을 누르면 상세 정보가 열려요`)),
    h("div", { className: "toolbar" },
      h(SearchBox, { value: q, onChange: setQ, placeholder: "장소, 지역, 새 이름으로 검색", hotkey: "/", label: "명소 검색" })),
    h("p", { className: "result-count", role: "status" }, `${list.length}곳`),
    h("div", { className: "spots" }, list.map((s) => h("article", { key: s.name, className: "spot" },
      h("header", { className: "spot__head" },
        h(Icon, { name: "pin", size: 20 }),
        h("div", null, h("h2", null, s.name), h("p", null, s.region)),
        s.season && h(Tag, { variant: "outline", color: "var(--accent)" }, s.season)),
      h("p", { className: "spot__desc" }, s.desc),
      h("div", { className: "spot__species" },
        s.species.map((name) => byName.get(name)).filter(Boolean)
          .map((b) => h(BirdCard, { key: b.id, bird: b, variant: "compact", onOpen: openBird })))))),
    !list.length && h("p", { className: "muted" }, "검색 결과가 없어요."));
}
