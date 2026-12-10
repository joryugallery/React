// React를 빌드 도구 없이 쓰기 위한 공통 모듈
// JSX 대신 h(태그, props, ...children) 형태로 화면을 만든다.
// React·ReactDOM은 index.html에서 <script>로 먼저 불러온 전역 객체를 사용한다.
const React = window.React;

export const h = React.createElement;
export const Fragment = React.Fragment;
export const {
  useState, useEffect, useMemo, useCallback, useRef,
  useContext, createContext, useReducer, useId
} = React;

/** 조건에 맞는 클래스 이름만 이어 붙인다. cx("a", on && "b") → "a b" */
export function cx(...names) {
  return names.filter(Boolean).join(" ");
}
