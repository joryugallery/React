import { h, cx, useState, useMemo, useEffect, useCallback } from "../lib/h.js";
import { getConfig, loadBirds, loadSpots } from "../lib/api.js";
import { useLocalStore } from "../hooks/useLocalStore.js";
import { useResource } from "../hooks/useResource.js";
import { useHashRoute } from "../hooks/useHashRoute.js";
import { useJournal } from "../hooks/useJournal.js";
import { AppContext } from "./AppContext.js";
import { SettingsForm } from "./SettingsForm.js";
import { Modal } from "../ui/Modal.js";
import { Button } from "../ui/Button.js";
import { Icon } from "../ui/Icon.js";
import { EmptyState } from "../ui/EmptyState.js";
import { useToast } from "../ui/Toast.js";
import { BirdDetail } from "../bird/BirdDetail.js";
import { SightingForm } from "../bird/SightingForm.js";
import { CompareTable } from "../bird/CompareTable.js";
import { BirdListPage } from "../pages/BirdListPage.js";
import { CalendarPage } from "../pages/CalendarPage.js";
import { SpotsPage } from "../pages/SpotsPage.js";
import { JournalPage } from "../pages/JournalPage.js";

/** 주소 → 화면 */
const ROUTES = [
  { path: "/", label: "도감", icon: "grid", page: BirdListPage },
  { path: "/calendar", label: "계절 캘린더", icon: "calendar", page: CalendarPage },
  { path: "/spots", label: "탐조 명소", icon: "pin", page: SpotsPage },
  { path: "/journal", label: "관찰 일지", icon: "book", page: JournalPage }
];
const MAX_COMPARE = 3;

export function App() {
  const [settings, setSettings] = useLocalStore("kba.settings", { nickname: "", theme: "auto" });
  const cfg = useMemo(() => getConfig(settings), [settings.birdsUrl, settings.spotsUrl, settings.apiUrl, settings.team]); // eslint-disable-line
  const birdsRes = useResource("birds", () => loadBirds(cfg), [cfg.birdsUrl]);
  const spotsRes = useResource("spots", () => loadSpots(cfg), [cfg.spotsUrl]);
  const birds = birdsRes.data || [];
  const byId = useMemo(() => new Map(birds.map((b) => [b.id, b])), [birds]);

  const [favs, setFavs] = useLocalStore("kba.favs", []);
  const [compare, setCompare] = useLocalStore("kba.compare", []);
  const user = (settings.nickname || "").trim() || "나";
  const journal = useJournal(user, cfg);
  const route = useHashRoute();
  const [toastEl, toast] = useToast();

  // 창 상태: 상세는 주소(?bird=12), 나머지는 화면 안 상태
  const [form, setForm] = useState(null);           // { bird?, initial? }
  const [showCompare, setShowCompare] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // 테마
  useEffect(() => {
    const el = document.documentElement;
    if (settings.theme === "light" || settings.theme === "dark") el.dataset.theme = settings.theme;
    else delete el.dataset.theme;
  }, [settings.theme]);

  const toggleFav = useCallback((id) => {
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }, [setFavs]);

  const toggleCompare = useCallback((id) => {
    setCompare((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id);
      if (c.length >= MAX_COMPARE) { toast(`비교는 ${MAX_COMPARE}종까지 담을 수 있어요`); return c; }
      return [...c, id];
    });
  }, [setCompare, toast]);

  const openBird = useCallback((id) => route.setQuery({ bird: id }), [route]);
  const closeBird = useCallback(() => route.setQuery({ bird: "" }), [route]);

  const quickSight = useCallback((bird) => {
    journal.add({ birdId: bird.id, birdName: bird.ko });
    toast(`${bird.ko} 오늘 관찰을 기록했어요`);
  }, [journal, toast]);

  const saveSighting = useCallback((data) => {
    if (form?.initial) { journal.update(form.initial.id, data); toast("기록을 수정했어요"); }
    else { journal.add(data); toast(`${data.birdName} 관찰을 기록했어요`); }
    setForm(null);
  }, [form, journal, toast]);

  const ctx = {
    birds, byId, spots: spotsRes.data || [], favs, toggleFav, compare, toggleCompare,
    journal, user, cfg, openBird, quickSight, toast, route,
    openForm: (bird, initial) => setForm({ bird, initial }),
    openCompare: () => setShowCompare(true)
  };

  const current = ROUTES.find((r) => r.path === route.path) || ROUTES[0];
  const detailBird = byId.get(+route.query.bird);
  const Page = current.page;

  return h(AppContext.Provider, { value: ctx },
    h("a", { className: "skip", href: "#main" }, "본문으로 건너뛰기"),
    h("header", { className: "top" },
      h("a", { className: "brand", href: "#/" }, h(Icon, { name: "bird", size: 22 }), h("span", null, "한반도의 새")),
      h("nav", { className: "nav", "aria-label": "주요 화면" },
        ROUTES.map((r) => h("a", { key: r.path, href: "#" + r.path, className: cx("nav__link", r === current && "is-on"), "aria-current": r === current ? "page" : undefined },
          h(Icon, { name: r.icon, size: 16 }), h("span", null, r.label)))),
      h("div", { className: "top__tools" },
        h(Button, { variant: "ghost", icon: "compare", onClick: () => setShowCompare(true), label: "비교함 열기" }, "비교", compare.length > 0 && h("span", { className: "badge" }, compare.length)),
        h(Button, { variant: "icon", icon: "settings", label: "설정", onClick: () => setShowSettings(true) }))),

    h("main", { id: "main", className: "main", tabIndex: -1 },
      birdsRes.error && !birds.length
        ? h(EmptyState, { icon: "alert", title: "새 목록을 불러오지 못했어요", action: h(Button, { variant: "solid", onClick: birdsRes.reload }, "다시 시도") }, birdsRes.error)
        : !birds.length
          ? h("div", { className: "loading", role: "status" }, h(Icon, { name: "bird", size: 32 }), "새 목록을 불러오는 중…")
          : h(Page, null)),

    h("footer", { className: "foot" },
      h("p", null, "한반도의 새 · 사진은 위키미디어 공용(각 사진의 저작자·라이선스 표기) · 보호종 정보는 국가유산청·환경부 자료 기준"),
      birdsRes.error && birds.length > 0 && h("p", { className: "foot__warn" }, "최신 목록을 불러오지 못해 저장된 사본을 보여 주고 있어요.")),

    detailBird && h(Modal, { title: detailBird.ko, subtitle: detailBird.en, size: "lg", onClose: closeBird },
      h(BirdDetail, {
        bird: detailBird,
        sightings: journal.all.filter((s) => s.birdId === detailBird.id && s.user === user),
        fav: favs.includes(detailBird.id), onFav: () => toggleFav(detailBird.id),
        inCompare: compare.includes(detailBird.id), onCompare: () => toggleCompare(detailBird.id),
        onAddSighting: () => setForm({ bird: detailBird })
      })),

    form && h(Modal, { title: form.initial ? "관찰 기록 수정" : "관찰 기록", subtitle: form.bird ? form.bird.ko : undefined, size: "sm", onClose: () => setForm(null) },
      h(SightingForm, { birds, bird: form.bird, initial: form.initial, onSubmit: saveSighting, onCancel: () => setForm(null) })),

    showCompare && h(Modal, { title: "비교함", subtitle: `${compare.length} / ${MAX_COMPARE}종`, size: "lg", onClose: () => setShowCompare(false) },
      h(CompareTable, { birds: compare.map((id) => byId.get(id)).filter(Boolean), onRemove: toggleCompare, onOpen: (id) => { setShowCompare(false); openBird(id); } })),

    showSettings && h(Modal, { title: "설정", size: "sm", onClose: () => setShowSettings(false) },
      h(SettingsForm, {
        settings, onCancel: () => setShowSettings(false),
        onSave: (s) => { journal.renameUser(user, (s.nickname || "").trim()); setSettings(s); setShowSettings(false); toast("설정을 저장했어요"); }
      })),

    toastEl);
}
