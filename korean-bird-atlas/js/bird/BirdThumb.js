import { h, cx, useState } from "../lib/h.js";
import { Icon } from "../ui/Icon.js";

/**
 * 새 사진. 사진 파일이 없거나 못 불러오면 새의 대표 색 2개로 만든 배경과 아이콘을 대신 보여 준다.
 * 사진 크기, 위치, 대체 표시를 이 컴포넌트 한 곳에서 처리한다.
 * 사용: 도감 · 상세 · 캘린더 · 명소 · 관찰 일지 (5개 화면 모두)
 * @param {"xs"|"s"|"m"|"l"} size
 */
export function BirdThumb({ bird, size = "m", className }) {
  const [failed, setFailed] = useState(false);
  const showImg = bird.img && !failed;
  return h("div", {
    className: cx("thumb", "thumb--" + size, !showImg && "thumb--fallback", className),
    style: { "--c1": bird.colors[0], "--c2": bird.colors[1] }
  },
    showImg
      ? h("img", { src: bird.img, alt: bird.ko + " 사진", loading: "lazy", decoding: "async", style: { objectPosition: bird.imgPos }, onError: () => setFailed(true) })
      : h(Icon, { name: "bird", size: { xs: 16, s: 22, m: 34, l: 56 }[size] || 34 }));
}
