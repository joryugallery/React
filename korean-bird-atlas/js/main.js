// 시작점: App을 #root에 그린다.
import { h } from "./lib/h.js";
import { App } from "./app/App.js";

window.ReactDOM.createRoot(document.getElementById("root")).render(h(App));
