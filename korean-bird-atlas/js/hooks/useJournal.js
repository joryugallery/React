import { useState, useCallback, useMemo } from "../lib/h.js";
import { useLocalStore } from "./useLocalStore.js";
import { syncSightings } from "../lib/api.js";

/**
 * @typedef {Object} Sighting
 * @property {string} id
 * @property {string} user       기록한 사람 (닉네임)
 * @property {number} birdId
 * @property {string} birdName
 * @property {string} date       YYYY-MM-DD
 * @property {string} place
 * @property {number} count      개체 수
 * @property {string} note
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {boolean} deleted   지운 기록 (동기화를 위해 남겨 둠)
 * @property {boolean} [dirty]   아직 시트에 올라가지 않음
 */

const now = () => new Date().toISOString();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * 관찰 일지: 기록 추가·수정·삭제와 Apps Script 동기화.
 * 기록은 먼저 브라우저에 저장(dirty 표시)되고, 동기화할 때 시트로 올라간다.
 * 같은 기록이 양쪽에 있으면 updatedAt이 더 늦은 쪽을 남긴다.
 */
export function useJournal(user, cfg) {
  const [all, setAll] = useLocalStore("kba.sightings", []);
  const [sync, setSync] = useState({ busy: false, error: "", at: "" });

  const add = useCallback((s) => {
    const t = now();
    const row = { id: newId(), user, date: today(), place: "", count: 1, note: "", ...s, createdAt: t, updatedAt: t, deleted: false, dirty: true };
    setAll((list) => [row, ...list]);
    return row;
  }, [user, setAll]);

  const update = useCallback((id, patch) => {
    setAll((list) => list.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: now(), dirty: true } : s)));
  }, [setAll]);

  const remove = useCallback((id) => update(id, { deleted: true }), [update]);

  /** 닉네임을 정하기 전에 '나'로 남긴 기록을 새 닉네임으로 옮긴다 */
  const renameUser = useCallback((from, to) => {
    if (!to || from === to) return;
    setAll((list) => list.map((s) => (s.user === from && s.dirty ? { ...s, user: to, updatedAt: now() } : s)));
  }, [setAll]);

  const syncNow = useCallback(async () => {
    if (!cfg.apiUrl) { setSync({ busy: false, error: "데이터 설정에서 Apps Script 주소를 입력해 주세요.", at: "" }); return false; }
    if (!user) { setSync({ busy: false, error: "닉네임을 먼저 정해 주세요.", at: "" }); return false; }
    setSync((s) => ({ ...s, busy: true, error: "" }));
    try {
      const pending = all.filter((s) => s.dirty && s.user === user).map(({ dirty, ...s }) => s);
      const res = await syncSightings(cfg, user, pending);
      setAll((list) => mergeServer(list, res.sightings || [], pending));
      setSync({ busy: false, error: "", at: now() });
      return true;
    } catch (err) {
      setSync({ busy: false, error: err.message || String(err), at: "" });
      return false;
    }
  }, [all, user, cfg, setAll]);

  const visible = useMemo(() => all.filter((s) => !s.deleted).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)), [all]);
  const pendingCount = useMemo(() => all.filter((s) => s.dirty).length, [all]);

  return { all: visible, add, update, remove, renameUser, syncNow, sync, pendingCount };
}

/** 서버 기록과 브라우저 기록 합치기 */
export function mergeServer(local, server, sent) {
  const sentIds = new Set(sent.map((s) => s.id));
  const map = new Map(local.map((s) => [s.id, s]));
  for (const raw of server) {
    const s = { ...raw, birdId: +raw.birdId, count: +raw.count || 1, deleted: raw.deleted === "1" || raw.deleted === true, dirty: false };
    const mine = map.get(s.id);
    if (!mine || (!mine.dirty && s.updatedAt >= mine.updatedAt) || (sentIds.has(s.id) && s.updatedAt >= mine.updatedAt)) map.set(s.id, s);
  }
  for (const id of sentIds) {
    const s = map.get(id);
    if (s && s.dirty && s.updatedAt <= (sent.find((x) => x.id === id) || {}).updatedAt) map.set(id, { ...s, dirty: false });
  }
  return [...map.values()];
}
