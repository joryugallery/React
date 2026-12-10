/**
 * 한반도의 새 · 구글 시트 DB 백엔드 (Apps Script 웹 앱)
 * ─────────────────────────────────────────────────────────
 * 설치
 *   1) 시트 탭 이름을 birds(새 목록), spots(탐조 명소)로 바꿉니다.
 *      sightings(관찰 일지)·prefs(사용자 설정) 탭은 처음 기록할 때 자동으로 생깁니다.
 *   2) 확장 프로그램 → Apps Script → 이 코드를 Code.gs에 붙여 넣고 저장
 *   3) (선택) 프로젝트 설정 → 스크립트 속성
 *        TEAM_CODE : 팀 코드. 정하면 이 코드를 아는 사람만 읽고 기록할 수 있음
 *        ADMIN_KEY : 관리자 키. 정해야 앱에서 새 정보를 추가·수정·삭제할 수 있음
 *   4) 배포 → 새 배포 → 유형: 웹 앱 → 실행 사용자: 나 / 액세스 권한: 모든 사용자 → 배포
 *      → 권한 승인 → 나온 웹 앱 URL(…/exec)을 앱의 데이터 창에 붙여 넣기
 *   코드를 고친 뒤에는 '배포 관리 → 수정 → 버전: 새 버전'으로 다시 배포해야 반영됩니다.
 */
var VERSION = 1;
var SIGHT_HEAD = ['id', 'user', 'birdId', 'birdName', 'date', 'time', 'place', 'count', 'note', 'createdAt', 'updatedAt', 'deleted'];
var PREF_HEAD = ['user', 'favs', 'updatedAt'];

function doGet(e) { return respond_((e && e.parameter) || {}); }
function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  var p = {}, k;
  var q = (e && e.parameter) || {};
  for (k in q) p[k] = q[k];
  for (k in body) p[k] = body[k];
  return respond_(p);
}
function respond_(p) {
  var out;
  try {
    out = route_(p);
    out.ok = true;
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function route_(p) {
  var props = PropertiesService.getScriptProperties();
  var team = props.getProperty('TEAM_CODE') || '';
  var admin = props.getProperty('ADMIN_KEY') || '';
  function needTeam() { if (team && String(p.team || '') !== team) throw new Error('팀 코드가 맞지 않습니다.'); }
  function needAdmin() {
    needTeam();
    if (!admin) throw new Error('스크립트 속성에 ADMIN_KEY가 없어 새 정보 편집이 꺼져 있습니다.');
    if (String(p.admin || '') !== admin) throw new Error('관리자 키가 맞지 않습니다.');
  }
  switch (p.action) {
    case 'ping': return { version: VERSION, teamRequired: !!team, adminEnabled: !!admin };
    case 'all':
      needTeam();
      return { birds: values_(birdsSheet_()), spots: spotsSheet_() ? values_(spotsSheet_()) : [], sightings: rows_('sightings', SIGHT_HEAD), prefs: rows_('prefs', PREF_HEAD) };
    case 'checkAdmin': needAdmin(); return {};
    case 'sync': needTeam(); return withLock_(function () { return sync_(p); });
    case 'upsertBird': needAdmin(); return withLock_(function () { return upsertBird_(p.bird || {}); });
    case 'deleteBird': needAdmin(); return withLock_(function () { return deleteBird_(p.id); });
    default: throw new Error('알 수 없는 요청입니다: ' + p.action);
  }
}

/* ── 시트 도우미 ── */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function birdsSheet_() {
  var sh = ss_().getSheetByName('birds') || ss_().getSheets()[0];
  if (!sh) throw new Error('새 목록 탭(birds)을 찾지 못했습니다.');
  return sh;
}
function spotsSheet_() {
  var sh = ss_().getSheetByName('spots');
  if (sh) return sh;
  var all = ss_().getSheets();
  for (var i = 0; i < all.length; i++) {
    var head = all[i].getLastRow() ? all[i].getRange(1, 1, 1, Math.max(1, all[i].getLastColumn())).getDisplayValues()[0] : [];
    if (head.indexOf('대표종') >= 0) return all[i];
  }
  return null;
}
function values_(sh) {
  if (!sh.getLastRow()) return [];
  return sh.getDataRange().getDisplayValues().filter(function (r) {
    return r.some(function (x) { return String(x).trim() !== ''; });
  });
}
function ensure_(name, head) {
  var sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    sh.getRange(1, 1, 1000, head.length).setNumberFormat('@'); // 날짜·시간·숫자 자동 변환 방지
    sh.setFrozenRows(1);
  }
  return sh;
}
function headIndex_(sh, head) {
  var cur = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0];
  var idx = {};
  head.forEach(function (h) {
    var i = cur.indexOf(h);
    if (i < 0) { // 빠진 열은 오른쪽에 추가
      i = cur.length;
      cur.push(h);
      sh.getRange(1, i + 1).setValue(h);
    }
    idx[h] = i;
  });
  return { idx: idx, width: cur.length };
}
function rows_(name, head) {
  var sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getDisplayValues();
  var h = v[0];
  return v.slice(1).filter(function (r) { return r.some(function (x) { return x !== ''; }); }).map(function (r) {
    var o = {};
    head.forEach(function (k) { var i = h.indexOf(k); o[k] = i >= 0 ? r[i] : ''; });
    return o;
  });
}
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function str_(v) { return v === null || v === undefined ? '' : String(v); }

/* ── 관찰 일지·즐겨찾기 동기화: id별 최신(updatedAt) 우선, 삭제는 deleted=1 표시 ── */
function sync_(p) {
  var user = str_(p.user).trim();
  var ups = Array.isArray(p.upserts) ? p.upserts.slice(0, 2000) : [];
  if (ups.length) {
    if (!user) throw new Error('닉네임이 없어 기록을 올릴 수 없습니다.');
    var sh = ensure_('sightings', SIGHT_HEAD);
    var hi = headIndex_(sh, SIGHT_HEAD);
    var data = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, hi.width).getDisplayValues() : [];
    var rowOf = {};
    data.forEach(function (r, i) { if (r[hi.idx.id]) rowOf[r[hi.idx.id]] = i; });
    var append = [];
    ups.forEach(function (s) {
      if (!s || !s.id) return;
      if (str_(s.user) !== user) return; // 다른 사람 기록은 고칠 수 없음
      var row = new Array(hi.width).fill('');
      SIGHT_HEAD.forEach(function (k) { row[hi.idx[k]] = k === 'deleted' ? (s.deleted ? '1' : '') : str_(s[k]); });
      var i = rowOf[s.id];
      if (i === undefined) {
        rowOf[s.id] = -1;
        append.push(row);
      } else if (i >= 0) {
        var old = data[i];
        if (old[hi.idx.user] && old[hi.idx.user] !== user) return;
        if (str_(s.updatedAt) > str_(old[hi.idx.updatedAt])) {
          var rg = sh.getRange(i + 2, 1, 1, hi.width);
          rg.setNumberFormat('@');
          rg.setValues([row]);
        }
      }
    });
    if (append.length) {
      var at = sh.getLastRow() + 1;
      var rg2 = sh.getRange(at, 1, append.length, hi.width);
      rg2.setNumberFormat('@');
      rg2.setValues(append);
    }
  }
  if (p.prefs && user) {
    var ps = ensure_('prefs', PREF_HEAD);
    var phi = headIndex_(ps, PREF_HEAD);
    var pv = ps.getLastRow() > 1 ? ps.getRange(2, 1, ps.getLastRow() - 1, phi.width).getDisplayValues() : [];
    var at2 = -1;
    pv.forEach(function (r, i) { if (r[phi.idx.user] === user) at2 = i; });
    var prow = new Array(phi.width).fill('');
    prow[phi.idx.user] = user;
    prow[phi.idx.favs] = str_(p.prefs.favs);
    prow[phi.idx.updatedAt] = str_(p.prefs.updatedAt);
    if (at2 < 0) {
      var r3 = ps.getRange(ps.getLastRow() + 1, 1, 1, phi.width);
      r3.setNumberFormat('@');
      r3.setValues([prow]);
    } else if (str_(p.prefs.updatedAt) > str_(pv[at2][phi.idx.updatedAt])) {
      var r4 = ps.getRange(at2 + 2, 1, 1, phi.width);
      r4.setNumberFormat('@');
      r4.setValues([prow]);
    }
  }
  return { sightings: rows_('sightings', SIGHT_HEAD), prefs: rows_('prefs', PREF_HEAD) };
}

/* ── 새 정보 편집 (관리자) ── */
function upsertBird_(bird) {
  var sh = birdsSheet_();
  var keys = Object.keys(bird);
  if (!keys.length) throw new Error('저장할 내용이 없습니다.');
  var head = sh.getLastRow() ? sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0] : [];
  keys.forEach(function (k) {
    if (head.indexOf(k) < 0) { head.push(k); sh.getRange(1, head.length).setValue(k); }
  });
  var idCol = head.indexOf('id');
  if (idCol < 0) throw new Error("새 목록 탭에 'id' 열이 없습니다.");
  var last = sh.getLastRow();
  var ids = last > 1 ? sh.getRange(2, idCol + 1, last - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  var id = parseInt(bird.id, 10);
  if (!(id > 0)) {
    id = ids.reduce(function (m, x) { var n = parseInt(x, 10); return n > m ? n : m; }, 0) + 1;
    bird.id = String(id);
  }
  var at = ids.indexOf(String(id));
  var rowNum = at >= 0 ? at + 2 : last + 1;
  var row = at >= 0 ? sh.getRange(rowNum, 1, 1, head.length).getDisplayValues()[0] : new Array(head.length).fill('');
  keys.forEach(function (k) { row[head.indexOf(k)] = str_(bird[k]); });
  var rg = sh.getRange(rowNum, 1, 1, head.length);
  rg.setNumberFormat('@');
  rg.setValues([row]);
  return { id: id, birds: values_(sh) };
}
function deleteBird_(id) {
  var sh = birdsSheet_();
  var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0];
  var idCol = head.indexOf('id');
  if (idCol < 0 || sh.getLastRow() < 2) throw new Error('지울 새를 찾지 못했습니다.');
  var ids = sh.getRange(2, idCol + 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; });
  var at = ids.indexOf(String(id));
  if (at < 0) throw new Error('id ' + id + '번 새를 찾지 못했습니다.');
  sh.deleteRow(at + 2);
  return { birds: values_(sh) };
}
