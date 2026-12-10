import { h, cx } from "../lib/h.js";
import { BirdThumb } from "./BirdThumb.js";
import { TypeTag, IucnTag } from "./TypeTag.js";

/**
 * 새 카드. 하나만 만들고 props로 모양과 버튼을 바꿔 여러 화면에서 쓴다.
 * @param {import("../lib/birds.js").Bird} bird
 * @param {"grid"|"compact"|"list"} variant  표시 형태 (CSS 클래스 bird-card--grid 등으로 연결)
 * @param {*} [actions]  카드 안에 넣을 버튼 (화면마다 다름)
 * @param {(id:number)=>void} onOpen  카드를 누르면 상세 창 열기
 *
 * 도감:      h(BirdCard, { bird, actions: h(FavButton, ...) })
 * 명소:      h(BirdCard, { bird, variant: "compact" })
 * 관찰 일지: h(BirdCard, { bird, variant: "list", actions: h(SightCount, ...) })
 */
export function BirdCard({ bird, variant = "grid", actions, onOpen, badge }) {
  return h("article", { className: cx("bird-card", "bird-card--" + variant) },
    h("button", { type: "button", className: "bird-card__main", onClick: () => onOpen(bird.id), "aria-label": `${bird.ko} 상세 보기` },
      h(BirdThumb, { bird, size: variant === "grid" ? "m" : variant === "list" ? "s" : "xs" }),
      h("span", { className: "bird-card__text" },
        h("span", { className: "bird-card__name" }, bird.ko),
        variant !== "compact" && h("span", { className: "bird-card__en" }, bird.en),
        variant === "grid" && h("span", { className: "bird-card__summary" }, bird.summary)),
      variant !== "compact" && h("span", { className: "bird-card__tags" },
        h(TypeTag, { type: bird.type }),
        variant === "grid" && h(IucnTag, { code: bird.iucn }),
        variant === "grid" && bird.lenText && h("span", { className: "bird-card__len" }, bird.lenText)),
      badge),
    actions && h("div", { className: "bird-card__actions" }, actions));
}

/** 관찰 횟수 표시 (관찰 일지 라이프리스트에서 BirdCard의 actions로 전달) */
export function SightCount({ count, last }) {
  return h("span", { className: "sight-count" }, h("b", null, count, "회"), last && h("small", null, "최근 ", last));
}
