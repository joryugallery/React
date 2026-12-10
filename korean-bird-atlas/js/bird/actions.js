import { h } from "../lib/h.js";
import { Button } from "../ui/Button.js";

// BirdCard의 actions 자리에 넣는 작은 버튼들. 모두 공통 Button을 variant="icon"으로 사용한다.

export function FavButton({ on, onToggle, name }) {
  return h(Button, { variant: "icon", icon: "heart", pressed: on, className: "fav", label: on ? `${name} 즐겨찾기 해제` : `${name} 즐겨찾기`, onClick: onToggle });
}

export function CompareButton({ on, onToggle, name }) {
  return h(Button, { variant: "icon", icon: "compare", pressed: on, label: on ? `${name} 비교에서 빼기` : `${name} 비교에 담기`, onClick: onToggle });
}

export function QuickSightButton({ onAdd, name }) {
  return h(Button, { variant: "icon", icon: "eye", label: `${name} 오늘 관찰 기록`, onClick: onAdd });
}
