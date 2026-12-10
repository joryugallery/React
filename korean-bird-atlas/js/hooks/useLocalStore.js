import { useState, useEffect } from "../lib/h.js";

/**
 * useState와 같은 사용법인데, 값이 브라우저(localStorage)에 자동 저장된다.
 * 사용: 즐겨찾기, 테마, 비교 목록, 설정, 관찰 기록
 *
 * const [favs, setFavs] = useLocalStore("kba.favs", []);
 */
export function useLocalStore(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initial;
    } catch {
      return initial; // 저장소를 못 쓰는 환경(사생활 보호 모드 등)
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 저장 실패는 무시 */ }
  }, [key, value]);
  return [value, setValue];
}
