// 서버 통신은 이 파일에서만 한다. 화면 코드는 fetch를 직접 부르지 않는다.
// 백엔드가 바뀌면(예: Apps Script → 다른 서버) 이 파일만 교체하면 된다.
import { parseCSV, rowsToObjects } from "./csv.js";
import { normalizeBird, normalizeSpot } from "./birds.js";

const DEFAULTS = Object.assign({ birdsUrl: "", spotsUrl: "", apiUrl: "", team: "" }, window.KBA_CONFIG || {});

/** 설정 화면에서 바꾼 값 > config.js 값 순서로 사용 */
export function getConfig(settings = {}) {
  const pick = (k) => (settings[k] || "").trim() || DEFAULTS[k] || "";
  return { birdsUrl: pick("birdsUrl"), spotsUrl: pick("spotsUrl"), apiUrl: pick("apiUrl"), team: pick("team") };
}

/** 구글 시트 공유 주소를 CSV 주소로 바꾼다 */
export function toCsvUrl(url) {
  const u = (url || "").trim();
  if (!u) return "";
  if (/output=csv|format=csv|tqx=out:csv/.test(u)) return u;
  const m = u.match(/\/spreadsheets\/d\/(e\/)?([\w-]+)/);
  if (!m) return u;
  const gid = (u.match(/[#?&]gid=(\d+)/) || [])[1] || "";
  if (m[1]) return `https://docs.google.com/spreadsheets/d/e/${m[2]}/pub?output=csv` + (gid ? "&gid=" + gid : "");
  if (!gid) return `https://docs.google.com/spreadsheets/d/${m[2]}/gviz/tq?tqx=out:csv`;
  return `https://docs.google.com/spreadsheets/d/${m[2]}/gviz/tq?tqx=out:csv&gid=${gid}`;
}

async function fetchText(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`불러오기 실패 (${res.status}) ${url}`);
  return res.text();
}

/** 새 목록: 시트 주소가 있으면 시트, 없으면 data/birds.csv */
export async function loadBirds(cfg) {
  const text = await fetchText(toCsvUrl(cfg.birdsUrl) || "data/birds.csv");
  const birds = rowsToObjects(parseCSV(text)).map(normalizeBird).filter(Boolean);
  if (!birds.length) throw new Error("새 목록이 비어 있어요. 시트 첫 줄 열 이름을 확인해 주세요.");
  return birds.sort((a, b) => a.id - b.id);
}

/** 탐조 명소 */
export async function loadSpots(cfg) {
  const text = await fetchText(toCsvUrl(cfg.spotsUrl) || "data/spots.csv");
  return rowsToObjects(parseCSV(text)).map(normalizeSpot).filter(Boolean);
}

/**
 * Apps Script 웹 앱 호출.
 * Content-Type을 text/plain으로 보내야 브라우저가 사전 요청(CORS preflight)을 하지 않는다.
 */
async function callScript(cfg, action, body = {}) {
  if (!cfg.apiUrl) throw new Error("Apps Script 주소가 설정되지 않았어요.");
  const res = await fetch(cfg.apiUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, team: cfg.team, ...body })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "서버 오류");
  return data;
}

export const ping = (cfg) => callScript(cfg, "ping");

/**
 * 관찰 기록 동기화: 아직 안 올라간 기록을 보내고, 팀 전체 기록을 받아 온다.
 * @returns {Promise<{sightings: object[]}>}
 */
export const syncSightings = (cfg, user, upserts) => callScript(cfg, "sync", { user, upserts });
