import { useState, useEffect, useCallback, useRef } from "../lib/h.js";

/**
 * 데이터를 불러오는 공통 훅.
 * 1) 브라우저에 저장된 사본이 있으면 바로 보여 주고
 * 2) 뒤에서 새로 불러와 바꾼다. 실패하면 사본을 그대로 쓴다.
 * 사용: 새 목록, 탐조 명소
 *
 * const birds = useResource("birds", () => loadBirds(cfg), [cfg.birdsUrl]);
 * birds.data / birds.loading / birds.error / birds.reload()
 */
export function useResource(key, loader, deps = []) {
  const cacheKey = "kba.cache." + key;
  const [state, setState] = useState(() => {
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey) || "null");
      return { data: c ? c.data : null, savedAt: c ? c.savedAt : 0, loading: true, error: null };
    } catch {
      return { data: null, savedAt: 0, loading: true, error: null };
    }
  });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loaderRef.current();
      const savedAt = Date.now();
      try { localStorage.setItem(cacheKey, JSON.stringify({ data, savedAt })); } catch { /* 용량 초과 등 */ }
      setState({ data, savedAt, loading: false, error: null });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message || String(err) }));
    }
  }, [cacheKey]);

  useEffect(() => { reload(); }, [reload, ...deps]); // eslint-disable-line

  return { ...state, reload };
}
