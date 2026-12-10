import { h, cx, useState, useMemo } from "../lib/h.js";
import { useApp } from "../app/AppContext.js";
import { useBirds } from "../hooks/useBirds.js";
import { toCSV } from "../lib/csv.js";
import { TYPES } from "../lib/birds.js";
import { ALL_MONTHS } from "../lib/months.js";
import { Tabs } from "../ui/Tabs.js";
import { Button } from "../ui/Button.js";
import { SearchBox } from "../ui/SearchBox.js";
import { EmptyState } from "../ui/EmptyState.js";
import { StatTile } from "../ui/StatTile.js";
import { BirdThumb } from "../bird/BirdThumb.js";
import { BirdCard, SightCount } from "../bird/BirdCard.js";
import { FilterBar } from "../bird/FilterBar.js";
import { today } from "../hooks/useJournal.js";

/** 관찰 일지: 기록 목록 / 라이프리스트 / 통계 + Apps Script 동기화 */
export function JournalPage() {
  const { birds, byId, journal, user, cfg, openBird, openForm, toast } = useApp();
  const [tab, setTab] = useState("log");
  const [who, setWho] = useState("me");
  const [q, setQ] = useState("");
  const [types, setTypes] = useState([]);

  const records = useMemo(() => journal.all.filter((s) => who === "all" || s.user === user), [journal.all, who, user]);
  const shown = records.filter((s) => !q.trim() || [s.birdName, s.place, s.note, s.user].join(" ").includes(q.trim()));

  // 라이프리스트: 본 종별 횟수·최근 날짜
  const life = useMemo(() => {
    const m = new Map();
    for (const s of records) {
      const cur = m.get(s.birdId) || { count: 0, last: "" };
      m.set(s.birdId, { count: cur.count + 1, last: s.date > cur.last ? s.date : cur.last });
    }
    return m;
  }, [records]);
  const lifeBirds = useBirds(birds, { types, onlyIds: [...life.keys()], sort: "name" });

  const thisMonth = today().slice(0, 7);
  const perMonth = ALL_MONTHS.map((m) => records.filter((s) => +s.date.slice(5, 7) === m).length);
  const maxMonth = Math.max(1, ...perMonth);
  const top = [...life.entries()].sort((a, b) => b[1].count - a[1].count)[0];

  function exportCsv() {
    const text = toCSV(records, ["date", "birdName", "place", "count", "note", "user"]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
    a.download = `관찰일지-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function sync() {
    if (await journal.syncNow()) toast("시트와 동기화했어요");
  }

  return h("section", { className: "page" },
    h("header", { className: "page__head page__head--row" },
      h("div", null, h("h1", null, "관찰 일지"), h("p", null, `${user}님의 기록 · 브라우저에 먼저 저장되고, 동기화하면 팀과 공유돼요`)),
      h("div", { className: "page__actions" },
        h(Button, { variant: "solid", icon: "plus", onClick: () => openForm(null) }, "기록 추가"))),

    h("div", { className: cx("syncbar", journal.sync.error && "is-error") },
      h("span", null, cfg.apiUrl
        ? (journal.sync.busy ? "동기화 중…" : journal.pendingCount ? `올리지 않은 기록 ${journal.pendingCount}개` : "모든 기록이 동기화됨")
        : "혼자 쓰는 중 (설정에서 Apps Script 주소를 넣으면 팀과 공유)"),
      journal.sync.error && h("span", { role: "alert" }, journal.sync.error),
      h("span", { className: "syncbar__tools" },
        cfg.apiUrl && h(Button, { icon: "reset", onClick: sync, disabled: journal.sync.busy }, "동기화"),
        h(Button, { variant: "ghost", icon: "db", onClick: exportCsv, disabled: !records.length }, "CSV 내보내기"))),

    h("div", { className: "toolbar" },
      h(Tabs, { items: [
        { key: "log", label: "기록", count: records.length },
        { key: "life", label: "라이프리스트", count: life.size },
        { key: "stats", label: "통계" }], value: tab, onChange: setTab, label: "관찰 일지" }),
      h("label", { className: "select" }, h("span", { className: "sr" }, "누구의 기록"),
        h("select", { value: who, onChange: (e) => setWho(e.target.value) },
          h("option", { value: "me" }, "내 기록"), h("option", { value: "all" }, "팀 전체")))),

    tab === "log" && h("div", { role: "tabpanel", "aria-labelledby": "tab-log" },
      h(SearchBox, { value: q, onChange: setQ, placeholder: "새 이름, 장소, 메모로 검색", label: "기록 검색" }),
      !shown.length
        ? h(EmptyState, { icon: "book", title: records.length ? "검색 결과가 없어요" : "아직 기록이 없어요",
            action: !records.length && h(Button, { variant: "solid", icon: "plus", onClick: () => openForm(null) }, "첫 기록 남기기") },
            !records.length && "도감 카드의 눈 모양 버튼으로 오늘 본 새를 바로 기록할 수 있어요.")
        : h("ul", { className: "log" }, shown.map((s) => {
            const b = byId.get(s.birdId);
            const mine = s.user === user;
            return h("li", { key: s.id, className: "log__row" },
              h("span", { className: "log__date" }, s.date),
              b ? h("button", { type: "button", className: "log__bird", onClick: () => openBird(b.id) }, h(BirdThumb, { bird: b, size: "xs" }), h("b", null, s.birdName))
                : h("b", null, s.birdName),
              h("span", { className: "log__place" }, s.place || "장소 미기록", " · ", s.count, "마리", s.note && h("small", null, s.note)),
              who === "all" && h("span", { className: "log__user" }, s.user),
              s.dirty && h("span", { className: "log__pending", title: "아직 시트에 올라가지 않음" }, "대기"),
              mine && h("span", { className: "log__tools" },
                h(Button, { variant: "icon", icon: "edit", label: `${s.birdName} 기록 수정`, onClick: () => openForm(b, s) }),
                h(Button, { variant: "icon", icon: "trash", label: `${s.birdName} 기록 삭제`, onClick: () => { if (confirm(`${s.date} ${s.birdName} 기록을 지울까요?`)) { journal.remove(s.id); toast("기록을 지웠어요"); } } })));
          }))),

    tab === "life" && h("div", { role: "tabpanel", "aria-labelledby": "tab-life" },
      h(FilterBar, { value: types, onChange: setTypes, counts: Object.fromEntries(Object.keys(TYPES).map((k) => [k, [...life.keys()].filter((id) => byId.get(id)?.type === k).length])) }),
      !lifeBirds.length
        ? h(EmptyState, { icon: "bird", title: "아직 본 새가 없어요" }, "관찰 기록을 남기면 본 종이 여기에 모여요.")
        : h("div", { className: "cards cards--list" }, lifeBirds.map((b) => h(BirdCard, {
            key: b.id, bird: b, variant: "list", onOpen: openBird,
            actions: h(SightCount, { count: life.get(b.id).count, last: life.get(b.id).last })
          })))),

    tab === "stats" && h("div", { role: "tabpanel", "aria-labelledby": "tab-stats" },
      h("div", { className: "stats" },
        h(StatTile, { icon: "book", label: "전체 기록", value: records.length, unit: "건" }),
        h(StatTile, { icon: "bird", label: "본 종", value: life.size, unit: `/ ${birds.length}종` }),
        h(StatTile, { icon: "calendar", label: "이번 달 기록", value: records.filter((s) => s.date.startsWith(thisMonth)).length, unit: "건" }),
        h(StatTile, { icon: "star", label: "가장 많이 본 새", value: top ? byId.get(top[0])?.ko || "-" : "-", unit: top ? `${top[1].count}회` : "" })),
      h("h2", { className: "sub-h" }, "월별 기록 수"),
      h("div", { className: "bars", role: "img", "aria-label": "월별 기록 수: " + perMonth.map((n, i) => `${i + 1}월 ${n}건`).join(", ") },
        perMonth.map((n, i) => h("div", { key: i, className: "bars__col" },
          h("span", { className: "bars__n" }, n || ""),
          h("span", { className: "bars__bar", style: { height: (n / maxMonth) * 100 + "%" } }),
          h("span", { className: "bars__m" }, i + 1, "월"))))));
}
