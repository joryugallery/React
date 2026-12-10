import { createContext, useContext } from "../lib/h.js";

/**
 * 앱 전체가 함께 쓰는 값 (새 목록, 즐겨찾기, 비교함, 관찰 일지, 창 열기 함수 등).
 * App이 값을 만들어 넣고, 각 화면은 useApp()으로 꺼내 쓴다.
 * → 화면마다 props를 여러 단계로 내려보내지 않아도 된다.
 */
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
