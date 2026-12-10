import { useState, useEffect, useCallback } from "../lib/h.js";

/** "#/calendar?bird=3" → { path: "/calendar", query: { bird: "3" } } */
function parse(hash) {
  const raw = (hash || "").replace(/^#/, "") || "/";
  const [p, qs = ""] = raw.split("?");
  const query = Object.fromEntries(new URLSearchParams(qs));
  return { path: p.startsWith("/") ? p : "/" + p, query };
}

function build(path, query) {
  const qs = new URLSearchParams(Object.entries(query || {}).filter(([, v]) => v !== "" && v != null)).toString();
  return "#" + path + (qs ? "?" + qs : "");
}

/**
 * 주소(#/...)와 화면을 연결하는 작은 라우터. 라이브러리 없이 hashchange 이벤트만 사용.
 * - 화면마다 주소가 생겨 새로고침·뒤로 가기·링크 공유가 된다.
 * - ?bird=12 처럼 쿼리로 새 상세 창을 연다 → 어떤 화면 위에서든 같은 상세 창을 띄울 수 있다.
 */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  /** 다른 화면으로 이동 */
  const navigate = useCallback((path, query = {}) => {
    location.hash = build(path, query);
  }, []);

  /** 지금 화면은 그대로, 쿼리만 바꿈 (예: 상세 창 열기·닫기) */
  const setQuery = useCallback((patch) => {
    const cur = parse(location.hash);
    location.hash = build(cur.path, { ...cur.query, ...patch });
  }, []);

  return { ...route, navigate, setQuery };
}
