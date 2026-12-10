// 데이터 관리 페이지 (jQuery). React 앱과 분리된 페이지라 jQuery로 DOM을 직접 다룬다.
// 검사 규칙(checkBirdRow), CSV 읽기, 관찰월 해석은 앱과 같은 모듈을 그대로 가져다 쓴다.
import { parseCSV, rowsToObjects, toCSV } from "./lib/csv.js";
import { checkBirdRow, normalizeSpot } from "./lib/birds.js";
import { parseMonths } from "./lib/months.js";
import { toCsvUrl } from "./lib/api.js";

const $ = window.jQuery;
let rows = [];      // 시트의 각 줄 (객체)
let head = [];      // 열 이름 순서

/** 시트에 안전한 관찰월 표기: "3~10", 여러 구간은 "4~5, 8~10" */
function monthsForSheet(ms) {
  if (ms.length === 12) return "1~12";
  const set = new Set(ms);
  let start = 1;
  while (set.has(start)) start++;
  const runs = [];
  let cur = null;
  for (let k = 0; k < 12; k++) {
    const m = ((start - 1 + k) % 12) + 1;
    if (set.has(m)) { if (!cur) cur = [m, m]; else cur[1] = m; } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs.map(([a, b]) => (a === b ? String(a) : `${a}~${b}`)).join(", ");
}

function setStatus(text, isError) {
  $("#status").text(text).toggleClass("is-error", !!isError);
}

function analyse(text, source) {
  const table = parseCSV(text);
  if (table.length < 2) { setStatus("데이터가 비어 있어요.", true); return; }
  head = table[0].map((x) => x.trim());
  if (!head.includes("이름") || !head.includes("관찰월")) { setStatus("새 목록 CSV가 아닌 것 같아요 (이름·관찰월 열이 없음).", true); return; }
  const seen = new Set();
  rows = rowsToObjects(table).map((r) => {
    const { errors, warnings } = checkBirdRow(r, seen);
    const fixed = monthsForSheet(parseMonths(r["관찰월"]));
    return { r, problems: errors, warnings, fix: fixed && fixed !== r["관찰월"].trim() ? fixed : "" };
  });
  setStatus(`${source}에서 ${rows.length}줄을 읽었어요.`);
  render();
  $("#summary").prop("hidden", false);
  $("#download").prop("disabled", false);
  loadSpots(rows.map((x) => x.r["이름"]));
}

function render() {
  const q = $("#q").val().trim();
  const onlyBad = $("#only-bad").is(":checked");
  const $body = $("#table tbody").empty();
  let ok = 0, bad = 0, fix = 0, warn = 0;
  rows.forEach(({ r, problems, warnings, fix: f }) => {
    problems.length ? bad++ : ok++;
    if (warnings.length) warn++;
    if (f) fix++;
    if (onlyBad && !problems.length && !f) return;
    if (q && !(r["이름"] || "").includes(q) && String(r["id"]) !== q) return;
    const $tr = $("<tr>").toggleClass("is-bad", problems.length > 0);
    $tr.append($("<td>").text(r["id"]));
    $tr.append($("<td>").append($("<b>").text(r["이름"])));
    $tr.append($("<td>").text(r["분류"]));
    $tr.append($("<td>").text(r["관찰월"]).append(f ? $("<span class='adm-fix'>").text("→ " + f) : null));
    $tr.append($("<td>").text(r["IUCN"]));
    $tr.append($("<td>").text(r["사진"] || "—"));
    const $cell = $("<td>");
    if (problems.length) $cell.append($("<ul class='adm-problems'>").append(problems.map((p) => $("<li>").text(p))));
    if (warnings.length) $cell.append($("<ul class='adm-warnings'>").append(warnings.map((p) => $("<li>").text(p))));
    if (!problems.length && !warnings.length) $cell.append($("<span class='adm-ok'>").text("문제 없음"));
    $tr.append($cell);
    $body.append($tr);
  });
  $("#n-total").text(rows.length);
  $("#n-ok").text(ok);
  $("#n-bad").text(bad);
  $("#n-fixed").text(fix);
  $("#n-warn").text(warn);
}

function loadSpots(names) {
  const known = new Set(names);
  $.get("data/spots.csv").done((text) => {
    const spots = rowsToObjects(parseCSV(text)).map(normalizeSpot).filter(Boolean);
    const $list = $("#spot-list").empty();
    spots.forEach((s) => {
      const missing = s.species.filter((n) => !known.has(n));
      $list.append($("<li>")
        .append($("<b>").text(s.name + " "))
        .append(missing.length ? $("<span class='miss'>").text("없는 이름: " + missing.join(", ")) : $("<span class='adm-ok'>").text(`대표 종 ${s.species.length}개 확인`)));
    });
    $("#spots-card").prop("hidden", false);
  });
}

function download() {
  const fixedRows = rows.map(({ r, fix }) => (fix ? { ...r, "관찰월": fix } : r));
  const blob = new Blob(["﻿" + toCSV(fixedRows, head)], { type: "text/csv" });
  const a = $("<a>").attr({ href: URL.createObjectURL(blob), download: "birds-checked.csv" }).appendTo("body");
  a[0].click();
  URL.revokeObjectURL(a.attr("href"));
  a.remove();
}

$(function () {
  $("#load-default").on("click", () => {
    setStatus("불러오는 중…");
    $.get("data/birds.csv").done((t) => analyse(t, "data/birds.csv")).fail(() => setStatus("data/birds.csv를 불러오지 못했어요. 로컬 서버로 열었는지 확인해 주세요.", true));
  });
  $("#file").on("change", function () {
    const f = this.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => analyse(reader.result, f.name);
    reader.readAsText(f, "utf-8");
  });
  $("#url-form").on("submit", (e) => {
    e.preventDefault();
    const url = toCsvUrl($("#url").val());
    if (!url) return;
    setStatus("불러오는 중…");
    $.get(url).done((t) => analyse(t, "시트")).fail(() => setStatus("시트를 불러오지 못했어요. '웹에 게시'된 주소인지 확인해 주세요.", true));
  });
  $("#q").on("input", render);
  $("#only-bad").on("change", render);
  $("#download").on("click", download);
});
