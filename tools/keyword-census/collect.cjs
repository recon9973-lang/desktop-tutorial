#!/usr/bin/env node
/* ============================================================
 * 병의원 키워드 전수조사 수집기
 *
 * 인증·원시호출은 저장소에 이미 있는 단일 소스를 그대로 쓴다.
 *   venom-wordpress/preview/lib/naver-searchad.js
 * 그 모듈이 HMAC 서명·/keywordstool·'< 10' 환산·5개 제한을 전부 처리하므로
 * 여기서는 조합 배치, 레이트리밋, 체크포인트, 저장만 맡는다.
 * (저장소가 「인증 코드 3벌 중복」을 통합한 이력이 있어 다시 늘리지 않는다)
 *
 * 사용
 *   node collect.cjs "1단계 · 시도"            # 검색량 수집
 *   node collect.cjs --bids --top 2000         # 상위 N개 입찰가(CPC) 보강
 *   node collect.cjs --stats                   # 현재까지 모인 것 요약
 *   node collect.cjs --export census.csv       # 분석용 CSV 로 내보내기
 *   node collect.cjs --import census.csv       # 앞선 수집 결과를 DB 로 되읽기
 *
 * 필요 env (기존 프로젝트와 같은 이름)
 *   NAVER_AD_API_KEY | NAVER_ACCESS_LICENSE
 *   NAVER_AD_SECRET  | NAVER_SECRET_KEY
 *   NAVER_AD_CUSTOMER_ID | NAVER_CUSTOMER_ID
 * ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const LIB = path.resolve(__dirname, '../../venom-wordpress/preview/lib/naver-searchad.js');
if (!fs.existsSync(LIB)) { console.error(`검색광고 모듈을 찾지 못했다: ${LIB}`); process.exit(2); }
const sa = require(LIB);

const DB_PATH = path.resolve(__dirname, 'census.db');
const TAXONOMY = path.resolve(__dirname, 'taxonomy.json');
const BATCH = 5;                 // /keywordstool 의 hintKeywords 상한
const LANES = 3;                 // 동시 요청 수 — 기존 keyword-discover.js 와 동일
const PAUSE_MS = 350;            // 레인당 호출 간 간격
const MAX_RETRY = 5;

/* ── 저장소 ───────────────────────────────────────────── */
function openDb() {
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS kw(
      keyword TEXT PRIMARY KEY, region TEXT, axis TEXT, term TEXT,
      pc INTEGER, mobile INTEGER, total INTEGER, comp TEXT,
      bid_mobile INTEGER, fetched_at TEXT);
    CREATE TABLE IF NOT EXISTS done(batch TEXT PRIMARY KEY, at TEXT);
    CREATE INDEX IF NOT EXISTS kw_total ON kw(total DESC);
    CREATE INDEX IF NOT EXISTS kw_axis  ON kw(axis, region);`);
  return db;
}
const today = () => new Date().toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nf = (n) => n.toLocaleString('ko-KR');

/* ── 조합 생성 ────────────────────────────────────────── */
function targets(levelName) {
  if (!fs.existsSync(TAXONOMY)) {
    console.error('taxonomy.json 이 없다. 먼저 `python3 taxonomy.py` 를 돌릴 것.'); process.exit(2);
  }
  const T = JSON.parse(fs.readFileSync(TAXONOMY, 'utf8'));
  const regions = T.levels[levelName];
  if (!regions) {
    console.error(`단계 이름이 틀렸다. 가능한 값:\n  ${Object.keys(T.levels).map((s) => `"${s}"`).join('\n  ')}`);
    process.exit(2);
  }
  // 단계마다 쓸 축이 좁혀져 있으면 그것만 쓴다 (예: 읍면동은 진료과만)
  const only = (T.level_axes || {})[levelName];
  const axes = Object.entries(T.axes).filter(([a]) => !only || only.includes(a));
  if (only) console.log(`  축 제한: ${axes.map(([a]) => a).join(' · ')}`);
  const out = [];
  for (const [axis, terms] of axes)
    for (const r of regions) for (const t of terms)
      out.push({ keyword: (r + t).replace(/\s+/g, ''), region: r, axis, term: t });
  return out;
}

/* ── 검색량 수집 ──────────────────────────────────────── */
async function collectVolumes(levelName) {
  if (!sa.isConfigured()) {
    console.error('네이버 검색광고 자격증명이 이 환경에 없다.\n'
      + '  NAVER_AD_API_KEY · NAVER_AD_SECRET · NAVER_AD_CUSTOMER_ID 를 설정한 뒤 다시 실행할 것.\n'
      + '  (기존 Vercel 프로젝트에 등록된 값과 같은 것을 쓰면 된다)');
    process.exit(2);
  }
  const db = openDb();
  const all = targets(levelName);
  const batches = [];
  for (let i = 0; i < all.length; i += BATCH) batches.push(all.slice(i, i + BATCH));

  const done = new Set(db.prepare('SELECT batch FROM done').all().map((r) => r.batch));
  const todo = batches.filter((b) => !done.has(b[0].keyword));
  console.error(`[${levelName}] 조합 ${nf(all.length)} · 배치 ${nf(batches.length)} · 남은 ${nf(todo.length)}`);
  if (!todo.length) { console.error('이미 전부 수집됨.'); return; }

  const ins = db.prepare(`INSERT INTO kw(keyword,region,axis,term,pc,mobile,total,comp,fetched_at)
    VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(keyword) DO UPDATE SET pc=excluded.pc, mobile=excluded.mobile,
      total=excluded.total, comp=excluded.comp, fetched_at=excluded.fetched_at`);
  const mark = db.prepare('INSERT OR REPLACE INTO done VALUES(?,?)');

  let cursor = 0, okBatches = 0, failed = 0, rows = 0;
  const t0 = Date.now();

  async function lane() {
    while (cursor < todo.length) {
      const batch = todo[cursor++];
      const want = new Map(batch.map((t) => [t.keyword, t]));
      let res = null, delay = 1000;

      for (let attempt = 0; attempt < MAX_RETRY; attempt++) {
        res = await sa.fetchKeywordTool(batch.map((t) => t.keyword), { timeout: 15000 });
        if (res.status === 200 && res.keywordList) break;
        // 1014(최대 허용개수 초과)·1016(Too many connections)·429·5xx 는 물러섰다 재시도
        if (res.status === 429 || res.status >= 500 || /101[46]/.test(res.raw || '')) {
          await sleep(delay); delay = Math.min(delay * 2, 60000); res = null; continue;
        }
        break;                               // 그 밖의 4xx 는 재시도해도 같다
      }
      if (!res || !res.keywordList) {
        failed++;
        if (failed <= 5) console.error(`  [실패] ${batch[0].keyword} … ${res ? res.error : '재시도 소진'}`);
        continue;
      }
      for (const k of res.keywordList) {
        const kw = String(k.relKeyword || '').replace(/\s+/g, '');
        const t = want.get(kw);
        if (!t) continue;                    // 연관키워드 확장분은 버린다
        const pc = sa.toNum(k.monthlyPcQcCnt != null ? k.monthlyPcQcCnt : k.monthlyPcQcnt);
        const mo = sa.toNum(k.monthlyMobileQcCnt != null ? k.monthlyMobileQcCnt : k.monthlyMobileQcnt);
        ins.run(kw, t.region, t.axis, t.term, pc, mo, pc + mo, k.compIdx ?? null, today());
        rows++;
      }
      mark.run(batch[0].keyword, new Date().toISOString());
      okBatches++;
      if (okBatches % 50 === 0) {
        const el = (Date.now() - t0) / 1000;
        const eta = el / okBatches * (todo.length - okBatches);
        console.error(`  ${nf(okBatches)}/${nf(todo.length)} 배치 · ${nf(rows)}행 · `
          + `남은 시간 약 ${eta < 3600 ? Math.round(eta / 60) + '분' : (eta / 3600).toFixed(1) + '시간'}`);
      }
      await sleep(PAUSE_MS);
    }
  }
  await Promise.all(Array.from({ length: Math.min(LANES, todo.length) }, lane));
  console.error(`완료 — 배치 ${nf(okBatches)} 성공 / ${nf(failed)} 실패 · 누적 `
    + `${nf(db.prepare('SELECT COUNT(*) c FROM kw').get().c)}행`);
  db.close();
}

/* ── 입찰가(CPC) 보강 ─────────────────────────────────── */
async function collectBids(topN) {
  if (!sa.isConfigured()) { console.error('자격증명 없음 — 검색량 수집과 동일한 env 필요.'); process.exit(2); }
  const db = openDb();
  const rows = db.prepare(
    'SELECT keyword FROM kw WHERE total > 0 AND bid_mobile IS NULL ORDER BY total DESC LIMIT ?').all(topN);
  if (!rows.length) { console.error('보강할 키워드가 없다.'); return; }
  console.error(`입찰가 조회 — 상위 ${nf(rows.length)}개 (모바일 · 2위 노출 기준)`);
  const upd = db.prepare('UPDATE kw SET bid_mobile=? WHERE keyword=?');
  let n = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH).map((r) => r.keyword);
    const r = await sa.fetchBidEstimate(chunk, { device: 'MOBILE', position: 2, timeout: 15000 });
    if (r.bids) for (const [k, bid] of Object.entries(r.bids)) { upd.run(bid, k); n++; }
    else if (i === 0) console.error(`  [주의] 입찰가 응답을 쓸 수 없다: ${r.error}`);
    await sleep(PAUSE_MS);
  }
  console.error(`입찰가 ${nf(n)}개 저장`);
  db.close();
}

/* ── 되읽기 ───────────────────────────────────────────── */
// Actions 는 매번 새 컨테이너라 census.db 가 비어 있다. 앞선 단계에서 커밋해 둔
// CSV 를 먼저 적재해야 내보내기가 누적본이 된다(없으면 조용히 건너뛴다).
function importCsv(src) {
  if (!fs.existsSync(src)) { console.error(`되읽을 CSV 없음 — 건너뛴다: ${src}`); return; }
  const lines = fs.readFileSync(src, 'utf8').split('\n').filter((l) => l.trim());
  const head = lines.shift().split(',');
  const db = openDb();
  const ins = db.prepare(`INSERT OR REPLACE INTO kw(${head.join(',')}) VALUES(${head.map(() => '?').join(',')})`);
  const NUM = new Set(['pc', 'mobile', 'total', 'bid_mobile']);
  let n = 0;
  for (const line of lines) {
    // 이 CSV 는 우리가 쓴 것이고 키워드·축에 쉼표가 없다(공백 제거 + 고정 어휘).
    const cells = line.split(',');
    if (cells.length !== head.length) continue;
    ins.run(...head.map((h, i) => (NUM.has(h) ? (cells[i] === '' ? null : Number(cells[i])) : cells[i])));
    n++;
  }
  console.error(`${nf(n)}행 되읽음 ← ${src}`);
  db.close();
}

/* ── 내보내기 ─────────────────────────────────────────── */
// census.db 는 .gitignore 대상(바이너리)이라, 분석·커밋용으로 CSV 를 따로 뽑는다.
function exportCsv(out) {
  if (!fs.existsSync(DB_PATH)) { console.error('census.db 가 아직 없다.'); process.exit(2); }
  const db = openDb();
  const COLS = ['keyword', 'region', 'axis', 'term', 'pc', 'mobile', 'total', 'comp', 'bid_mobile', 'fetched_at'];
  const q = (v) => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const rows = db.prepare(`SELECT ${COLS.join(',')} FROM kw ORDER BY total DESC, keyword`).all();
  fs.writeFileSync(out, COLS.join(',') + '\n' + rows.map((r) => COLS.map((c) => q(r[c])).join(',')).join('\n') + '\n');
  console.error(`${nf(rows.length)}행 → ${out}`);
  db.close();
}

/* ── 요약 ─────────────────────────────────────────────── */
function stats() {
  if (!fs.existsSync(DB_PATH)) { console.error('census.db 가 아직 없다.'); return; }
  const db = openDb();
  const g = (q, ...a) => db.prepare(q).all(...a);
  const total = db.prepare('SELECT COUNT(*) c, SUM(total) s FROM kw').get();
  console.log(`수집 키워드 ${nf(total.c || 0)}개 · 월간 검색수 합계 ${nf(total.s || 0)}회\n`);
  console.log('■ 축별');
  for (const r of g(`SELECT axis, COUNT(*) c, SUM(total) s,
      SUM(CASE WHEN total=0 THEN 1 ELSE 0 END) z FROM kw GROUP BY axis ORDER BY s DESC`))
    console.log(`  ${r.axis.padEnd(6)}${String(nf(r.c)).padStart(8)}개  합 ${String(nf(r.s)).padStart(12)}회`
      + `  검색수0 ${String(nf(r.z)).padStart(7)}개 (${(r.z / r.c * 100).toFixed(1)}%)`);
  console.log('\n■ 상위 20');
  for (const r of g('SELECT keyword,total,comp,bid_mobile FROM kw ORDER BY total DESC LIMIT 20'))
    console.log(`  ${r.keyword.padEnd(18)}${String(nf(r.total)).padStart(9)}회  ${r.comp || '-'}`
      + (r.bid_mobile ? `  ${nf(r.bid_mobile)}원` : ''));
  db.close();
}

/* ── 진입점 ───────────────────────────────────────────── */
(async () => {
  const argv = process.argv.slice(2);
  if (argv.includes('--plan')) {
    // 돌리기 전에 「무엇을 얼마나」 를 확인한다. API 를 부르지 않는다.
    const lv = argv.find((a) => !a.startsWith('--')) || '1단계 · 시도';
    const tg = targets(lv);
    const byAxis = {};
    for (const t of tg) byAxis[t.axis] = (byAxis[t.axis] || 0) + 1;
    const calls = Math.ceil(tg.length / BATCH);
    console.log(`단계      ${lv}`);
    console.log(`지역      ${new Set(tg.map((t) => t.region)).size.toLocaleString()}곳`);
    for (const [a, n] of Object.entries(byAxis))
      console.log(`  ${a.padEnd(6)}  ${n.toLocaleString()}개`);
    console.log(`키워드    ${tg.length.toLocaleString()}개`);
    console.log(`API 호출  ${calls.toLocaleString()}회 (한 번에 ${BATCH}개)`);
    console.log(`예시      ${tg.slice(0, 3).map((t) => t.keyword).join(' · ')}`);
    return;
  }
  if (argv.includes('--stats')) return stats();
  if (argv.includes('--import')) {
    const i = argv.indexOf('--import');
    return importCsv(argv[i + 1] || path.resolve(__dirname, 'census.csv'));
  }
  if (argv.includes('--export')) {
    const i = argv.indexOf('--export');
    return exportCsv(argv[i + 1] || path.resolve(__dirname, 'census.csv'));
  }
  if (argv.includes('--bids')) {
    const i = argv.indexOf('--top');
    return collectBids(i >= 0 ? parseInt(argv[i + 1], 10) || 2000 : 2000);
  }
  const level = argv.find((a) => !a.startsWith('--')) || '1단계 · 시도';
  await collectVolumes(level);
})().catch((e) => { console.error(e); process.exit(1); });
