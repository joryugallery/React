#!/usr/bin/env node
// 각 종의 사진을 위키미디어 공용(Wikimedia Commons)에서 받아 imgs/ 폴더에 저장합니다.
//
// 사용법 (프로젝트 폴더에서):
//   node tools/fetch-images.mjs            빠진 사진만 받기
//   node tools/fetch-images.mjs --dry      받지 않고 어떤 파일을 받을지만 보기
//   node tools/fetch-images.mjs --force    이미 있는 사진도 다시 받기
//   node tools/fetch-images.mjs --width=800  사진 가로 크기(기본 1200px)
//   node tools/fetch-images.mjs --original   축소본 대신 원본 파일 받기
//   node tools/fetch-images.mjs --only=참새,까치  적은 종만 그 순서대로 받기
//
// 하는 일
//   1. data/birds.csv 의 '사진' 열에 적힌 경로(예: imgs/Tree_Sparrow.jpg)로 저장합니다.
//   2. '출처링크'에 위키미디어 파일 주소가 있으면 그 사진을, 없으면 학명으로 찾은 사진을 받습니다.
//   3. 받은 사진의 저작자·라이선스를 imgs/credits.csv 에 적고,
//      data/birds.csv 의 비어 있는 '사진출처'·'출처링크' 칸을 채웁니다.
//   4. 실제 파일 형식이 다르면(예: .webp 자리에 JPEG) 확장자를 맞추고 '사진' 열도 고칩니다.
//
// Node 18 이상 필요(추가 설치 없음). 구글 시트를 쓰고 있다면, 끝에 출력되는 변경 내용을
// 시트에도 똑같이 옮겨 적으세요.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CSV_PATH = path.join(ROOT, "data", "birds.csv");
const IMG_DIR = path.join(ROOT, "imgs");
const COMMONS = process.env.KBA_COMMONS_API || "https://commons.wikimedia.org/w/api.php";
const WIKI = process.env.KBA_WIKI_API || "https://en.wikipedia.org/w/api.php";
const UA = "KoreanBirdAtlas/1.0 (student study project; image fetch script)";

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const FORCE = args.includes("--force");
const ORIGINAL = args.includes("--original");
const ONLY = ((args.find((a) => a.startsWith("--only=")) || "").split("=")[1] || "").split(",").map((x) => x.trim()).filter(Boolean);
const WIDTH = +((args.find((a) => a.startsWith("--width=")) || "").split("=")[1] || 1200);

// ── CSV ──
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ""));
}
const esc = (v) => (/[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
const toCsv = (rows) => rows.map((r) => r.map((v) => esc(String(v ?? ""))).join(",")).join("\n") + "\n";

// ── 도우미 ──
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => s.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
const stripHtml = (s) => (s || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

async function getJson(base, params) {
  const url = base + "?" + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params });
  for (let t = 0; t < 6; t++) {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (r.ok) return r.json();
    if (r.status === 429 || r.status >= 500) { await sleep(+(r.headers.get("retry-after") || 0) * 1000 || 3000 * (t + 1)); continue; }
    throw new Error(`HTTP ${r.status} ${url}`);
  }
  throw new Error("요청이 계속 실패했어요: " + url);
}

// 파일 제목 → 받을 주소·저작자·라이선스
async function fileInfo(title) {
  const j = await getJson(COMMONS, { action: "query", titles: title, prop: "imageinfo", iiprop: "url|mime|extmetadata", ...(ORIGINAL ? {} : { iiurlwidth: String(WIDTH) }) });
  const p = j.query && j.query.pages && j.query.pages[0];
  const ii = p && !p.missing && p.imageinfo && p.imageinfo[0];
  if (!ii) return null;
  const m = ii.extmetadata || {};
  const mime = (!ORIGINAL && ii.thumbmime) || ii.mime;
  return {
    title: p.title,
    url: (!ORIGINAL && ii.thumburl) || ii.url,
    mime,
    page: ii.descriptionurl || "https://commons.wikimedia.org/wiki/" + encodeURIComponent(p.title.replace(/ /g, "_")),
    artist: stripHtml(m.Artist && m.Artist.value) || "작자 미상",
    license: stripHtml(m.LicenseShortName && m.LicenseShortName.value) || "라이선스 확인 필요"
  };
}

// 출처링크가 없을 때: 영어 위키백과 대표 사진 → 공용 검색 순서로 찾기
async function findTitle(b) {
  for (const name of [b.sci, b.en].filter(Boolean)) {
    let j;
    try { j = await getJson(WIKI, { action: "query", titles: name, prop: "pageimages", piprop: "name", redirects: "1" }); }
    catch { break; } // 위키백과에 접속할 수 없으면 공용 검색으로 넘어감
    const p = j.query && j.query.pages && j.query.pages[0];
    if (p && p.pageimage && /\.(jpe?g|png|webp)$/i.test(p.pageimage)) return "File:" + p.pageimage;
  }
  const j = await getJson(COMMONS, { action: "query", list: "search", srsearch: `${b.sci} filetype:bitmap`, srnamespace: "6", srlimit: "5" });
  const hit = (j.query && j.query.search || []).find((s) => /\.(jpe?g|png|webp)$/i.test(s.title));
  return hit ? hit.title : null;
}

function titleFromLink(link) {
  const m = /\/wiki\/(File:[^?#]+)/.exec(link || "");
  return m ? decodeURIComponent(m[1]).replace(/_/g, " ") : null;
}

// ── 실행 ──
async function main() {
  if (typeof fetch !== "function") { console.error("Node 18 이상이 필요해요. (node -v 로 확인)"); process.exit(1); }
  const raw = fs.readFileSync(CSV_PATH, "utf8");
  const bom = raw.charCodeAt(0) === 0xfeff;
  const rows = parseCsv(bom ? raw.slice(1) : raw);
  const head = rows[0];
  const col = (n) => { const i = head.indexOf(n); if (i < 0) throw new Error(`birds.csv에 '${n}' 열이 없어요`); return i; };
  const C = { id: col("id"), ko: col("이름"), en: col("영명"), sci: col("학명"), img: col("사진"), credit: col("사진출처"), link: col("출처링크") };
  fs.mkdirSync(IMG_DIR, { recursive: true });

  const credits = [["id", "이름", "파일", "저작자", "라이선스", "원본 페이지"]];
  const changed = [], failed = [];
  let got = 0, skipped = 0;

  const targets = ONLY.length ? ONLY.map((n) => rows.find((r, i) => i > 0 && r[C.ko] === n)).filter(Boolean) : rows.slice(1);
  for (const r of targets) {
    const b = { id: r[C.id], ko: r[C.ko], en: r[C.en], sci: r[C.sci] };
    let rel = (r[C.img] || "").trim();
    if (!rel || /^https?:/i.test(rel)) rel = `imgs/${slug(b.en || "bird_" + b.id)}.jpg`;
    const base = rel.replace(/\.[A-Za-z0-9]+$/, "");
    const existing = ["jpg", "jpeg", "png", "webp"].map((e) => base + "." + e).find((f) => fs.existsSync(path.join(ROOT, f)));
    if (existing && !FORCE) {
      skipped++;
      if (existing !== r[C.img]) { changed.push([b.ko, "사진", r[C.img], existing]); r[C.img] = existing; }
      continue;
    }
    try {
      const title = titleFromLink(r[C.link]) || (await findTitle(b));
      if (!title) throw new Error("알맞은 사진을 찾지 못했어요");
      const info = await fileInfo(title);
      if (!info) throw new Error("파일 정보를 읽지 못했어요: " + title);
      const ext = EXT[info.mime] || (rel.split(".").pop() || "jpg");
      const out = base + "." + ext;
      if (DRY) {
        console.log(`[미리보기] ${b.ko} → ${out}  (${info.title})`);
      } else {
        let res;
        for (let t = 0; t < 6; t++) {
          res = await fetch(info.url, { headers: { "User-Agent": UA } });
          if (res.status !== 429 && res.status < 500) break;
          await sleep(+(res.headers.get("retry-after") || 0) * 1000 || 5000 * (t + 1));
        }
        if (!res.ok) throw new Error(`다운로드 실패 HTTP ${res.status}`);
        fs.writeFileSync(path.join(ROOT, out), Buffer.from(await res.arrayBuffer()));
        console.log(`받음  ${b.ko.padEnd(8)} → ${out}`);
        got++;
      }
      credits.push([b.id, b.ko, out, info.artist, info.license, info.page]);
      if (out !== r[C.img]) { changed.push([b.ko, "사진", r[C.img], out]); r[C.img] = out; }
      const credit = `${info.artist} · ${info.license} · 위키미디어 공용`;
      if (!r[C.credit]) { r[C.credit] = credit; changed.push([b.ko, "사진출처", "", credit]); }
      if (!r[C.link]) { r[C.link] = info.page; changed.push([b.ko, "출처링크", "", info.page]); }
      await sleep(20000); // 위키미디어 요청 제한(429)에 걸리지 않도록 천천히
    } catch (e) {
      failed.push([b.ko, e.message]);
      console.log(`실패  ${b.ko}: ${e.message}`);
    }
  }

  if (!DRY) {
    fs.writeFileSync(CSV_PATH, (bom ? "﻿" : "") + toCsv(rows));
    if (credits.length > 1) {
      // 이전에 받은 사진의 출처는 남기고, 이번에 받은 종만 새로 씀
      const cp = path.join(IMG_DIR, "credits.csv");
      const byId = new Map();
      if (fs.existsSync(cp)) parseCsv(fs.readFileSync(cp, "utf8").replace(/^﻿/, "")).slice(1).forEach((x) => byId.set(String(x[0]), x));
      credits.slice(1).forEach((x) => byId.set(String(x[0]), x));
      const all = [...byId.values()].sort((x, y) => +x[0] - +y[0]);
      fs.writeFileSync(cp, "﻿" + toCsv([credits[0], ...all]));
    }
  }
  console.log(`\n받은 사진 ${got}장 · 이미 있어서 건너뜀 ${skipped}장 · 실패 ${failed.length}장`);
  if (failed.length) console.log("실패한 종은 위키미디어 공용에서 직접 골라 imgs/ 에 넣어 주세요:\n  " + failed.map((f) => f.join(" — ")).join("\n  "));
  if (changed.length && !DRY) {
    console.log("\ndata/birds.csv 에서 바뀐 칸 (구글 시트를 쓴다면 시트에도 똑같이 고쳐 주세요):");
    for (const [ko, c, a, z] of changed) console.log(`  ${ko} · ${c}: ${a || "(빈칸)"} → ${z}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
