// 「경쟁 압력」을 수요 구조로 추론한다. 공급(병원 수·입찰가)이 없으므로
// 측정된 경쟁도가 아니라 대리지표라는 점을 산출물에도 그대로 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
const D = JSON.parse(readFileSync('index-series.json', 'utf8'));
const K = D.keywords;
const DEPTS = ['치과','한의원','피부과','정형외과','안과','내과','성형외과'];
const METROS = ['서울','부산','대구','인천','광주','대전','울산'];
const f1 = n => +n.toFixed(1);
const pct = n => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1) + '%';

// ── 49칸 + 보조 11개
const cells = [];
for (const d of DEPTS) for (const r of METROS)
  cells.push({ key: r + d, region: r, dept: d, scope: '7대도시', ...K[r + d] });
const EXTRA = Object.entries(K).filter(([, v]) => v.group === 'city' || v.group === 'district');
for (const [k, v] of EXTRA) {
  const dept = DEPTS.find(d => k.endsWith(d));
  cells.push({ key: k, region: k.slice(0, k.length - dept.length), dept,
    scope: v.group === 'district' ? '상권' : '중소도시', ...v });
}

// ── 4분면: 규모(중앙값 기준) × 성장(0% 기준). 49칸 안에서만 기준선을 잡는다.
const core = cells.filter(c => c.scope === '7대도시');
const medAvg = [...core.map(c => c.avg)].sort((a, b) => a - b)[Math.floor(core.length / 2)];
const quad = c => c.avg >= medAvg
  ? (c.g31 < 0 ? '레드오션'   : '격전 성장지')
  : (c.g31 < 0 ? '철수 검토'  : '블루오션 후보');
cells.forEach(c => { c.quadrant = quad(c); });

// ── 진료과별 수요 집중도(HHI): 7개 도시 점유율 제곱합 ×10000.
//    높을수록 한 도시로 쏠려 있고, 그 도시가 격전지라는 뜻.
const hhi = DEPTS.map(d => {
  const rows = METROS.map(r => K[r + d]);
  const tot = rows.reduce((a, c) => a + c.avg, 0);
  const shares = METROS.map((r, i) => ({ region: r, share: rows[i].avg / tot }));
  const top = [...shares].sort((a, b) => b.share - a.share)[0];
  return { dept: d, hhi: Math.round(shares.reduce((a, s) => a + s.share ** 2, 0) * 10000),
    top: top.region, topShare: f1(top.share * 100),
    seoulShare: f1(shares.find(s => s.region === '서울').share * 100) };
}).sort((a, b) => b.hhi - a.hhi);

// ── 서울 비중의 3년 변화: 수도권 프리미엄이 어디서 무너졌나
const seoulShift = DEPTS.map(d => {
  const sum = key => METROS.reduce((a, r) => a + K[r + d][key], 0);
  return { dept: d,
    y1: f1(K['서울' + d].y1 / sum('y1') * 100),
    y3: f1(K['서울' + d].y3 / sum('y3') * 100) };
}).map(x => ({ ...x, delta: f1(x.y3 - x.y1) })).sort((a, b) => a.delta - b.delta);

const out = {
  meta: {
    질문: '병원 마케팅 경쟁도가 높은 곳은 어디인가',
    한계: '경쟁도 = 수요 ÷ 공급. 공급(병원 수·광고 입찰가·콘텐츠 포화도)은 이 분석에 없다. '
        + '아래는 수요 구조로 추론한 대리지표이며 측정된 경쟁도가 아니다.',
    범위: `7대 특·광역시 × 7개 진료과 49칸 + 중소도시·상권 ${EXTRA.length}개. 전국 229개 시군구가 아니다.`,
    기준선: { 규모중앙값: f1(medAvg), 성장: '0%' },
  },
  quadrants: {}, hhi, seoulShift,
};
for (const q of ['레드오션','격전 성장지','블루오션 후보','철수 검토'])
  out.quadrants[q] = cells.filter(c => c.quadrant === q)
    .sort((a, b) => b.avg - a.avg)
    .map(c => ({ key: c.key, scope: c.scope, avg: f1(c.avg), g31: f1(c.g31), cv: Math.round(c.cv) }));
out.all = cells.sort((a, b) => b.avg - a.avg)
  .map(c => ({ key: c.key, scope: c.scope, dept: c.dept, region: c.region,
    avg: f1(c.avg), g31: f1(c.g31), cv: Math.round(c.cv), quadrant: c.quadrant }));
writeFileSync('competition.json', JSON.stringify(out, null, 1));

// ── 콘솔 요약
const p = (s, w) => String(s).padStart(w);
console.log(`기준선 — 규모 중앙값 ${f1(medAvg)} (49칸), 성장 0%\n`);
for (const [q, rows] of Object.entries(out.quadrants)) {
  console.log(`■ ${q} (${rows.length}칸)`);
  rows.slice(0, 10).forEach(r =>
    console.log(`   ${r.key.padEnd(12)}${p(r.avg, 7)}${p(pct(r.g31), 9)}  CV ${p(r.cv + '%', 5)}  ${r.scope}`));
  if (rows.length > 10) console.log(`   … 외 ${rows.length - 10}칸`);
  console.log('');
}
console.log('■ 진료과별 수요 집중도 (HHI, 높을수록 한 도시 쏠림)');
hhi.forEach(h => console.log(`   ${h.dept.padEnd(6)}HHI ${p(h.hhi, 5)}  1위 ${h.top}(${h.topShare}%)  서울 ${p(h.seoulShare + '%', 6)}`));
console.log('\n■ 서울 비중 3년 변화 (수도권 프리미엄)');
seoulShift.forEach(s => console.log(`   ${s.dept.padEnd(6)}${p(s.y1 + '%', 7)} → ${p(s.y3 + '%', 7)}   ${p(pct(s.delta), 8)}`));
