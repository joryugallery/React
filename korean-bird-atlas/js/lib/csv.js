// CSV 읽기·쓰기 (따옴표, 쉼표, 줄바꿈이 들어간 칸 지원)

/** CSV 문자열 → 2차원 배열 */
export function parseCSV(text) {
  const src = String(text || "").replace(/^﻿/, "");
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** 2차원 배열 → 객체 배열 (첫 줄을 열 이름으로 사용) */
export function rowsToObjects(rows) {
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const o = {};
    head.forEach((h, i) => { o[h] = (r[i] ?? "").trim(); });
    return o;
  });
}

/** 객체 배열 → CSV 문자열 */
export function toCSV(objects, head) {
  const cols = head || Object.keys(objects[0] || {});
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [cols.map(esc).join(","), ...objects.map((o) => cols.map((c) => esc(o[c])).join(","))].join("\n") + "\n";
}
