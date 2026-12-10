import { h, useState } from "../lib/h.js";
import { Button } from "../ui/Button.js";
import { ping, getConfig } from "../lib/api.js";

/** 설정 창 내용 (Modal의 children): 닉네임, 테마, 데이터 주소, Apps Script 연결 */
export function SettingsForm({ settings, onSave, onCancel }) {
  const [f, setF] = useState(settings);
  const [check, setCheck] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const field = (k, label, props = {}, hint) => h("label", { className: "field" }, h("span", null, label),
    h("input", { type: "text", value: f[k] || "", onChange: set(k), ...props }), hint && h("small", null, hint));

  async function test() {
    setCheck("확인 중…");
    try {
      const r = await ping(getConfig(f));
      setCheck(`연결됨 (버전 ${r.version}${r.teamRequired ? ", 팀 코드 사용" : ""})`);
    } catch (err) {
      setCheck("연결 실패: " + err.message);
    }
  }

  return h("form", { className: "form", onSubmit: (e) => { e.preventDefault(); onSave(f); } },
    h("fieldset", null, h("legend", null, "내 정보"),
      field("nickname", "닉네임", { maxLength: 20, placeholder: "관찰 기록에 표시될 이름", "data-autofocus": true }),
      h("label", { className: "field" }, h("span", null, "테마"),
        h("select", { value: f.theme || "auto", onChange: set("theme") },
          h("option", { value: "auto" }, "시스템 설정 따르기"), h("option", { value: "light" }, "밝게"), h("option", { value: "dark" }, "어둡게")))),
    h("fieldset", null, h("legend", null, "데이터 (비우면 기본 CSV 사용)"),
      field("birdsUrl", "새 목록 시트 주소", { placeholder: "https://docs.google.com/spreadsheets/…" }, "시트를 '웹에 게시'한 주소나 공유 주소"),
      field("spotsUrl", "탐조 명소 시트 주소", { placeholder: "https://docs.google.com/spreadsheets/…" })),
    h("fieldset", null, h("legend", null, "관찰 기록 공유 (Apps Script)"),
      field("apiUrl", "웹 앱 주소", { placeholder: "https://script.google.com/macros/s/…/exec" }),
      field("team", "팀 코드", { placeholder: "스크립트 속성 TEAM_CODE와 같은 값" }),
      h("div", { className: "form__check" }, h(Button, { onClick: test, disabled: !f.apiUrl }, "연결 확인"), check && h("span", { role: "status" }, check))),
    h("div", { className: "form__buttons" },
      h(Button, { variant: "ghost", onClick: onCancel }, "취소"),
      h("button", { type: "submit", className: "btn btn--solid" }, "저장")));
}
