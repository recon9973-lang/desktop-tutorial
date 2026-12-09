// 수주 미팅용 제안 덱. 분석 덱(build_deck.js)과 같은 브랜드 테마를 쓰되,
// 청중이 원장님이므로 내용은 「진단 → 전략 → 타이밍 → 투자 → 다음 단계」로 다시 짰다.
const pptxgen = require('pptxgenjs');
const D = require(process.argv[2]);
const OUT = process.argv[3];
const K = D.keywords;
const f = n => n.toFixed(1);
const pct = n => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1) + '%';

const THEME = {
  name: '대구 피부과 마케팅 제안',
  headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: { dk1: '11211C', lt1: 'FFFFFF', dk2: '0F5F52', lt2: 'F1F5F2',
    accent1: '0F5F52', accent2: '2A78D6', accent3: 'A8332F',
    accent4: 'EB6834', accent5: '1BAF7A', accent6: '6D7A75',
    hlink: '0F5F52', folHlink: '6D7A75' },
};
const INK='11211C', TEAL='0F5F52', MIST='F1F5F2', MUTE='6D7A75',
      UP='256ABF', DOWN='A8332F', LINE='D8DFDA', CREAM='FFFFFF', WARN='EB6834';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.author = 'VENOM'; pres.title = '대구 피부과 마케팅 제안';
const W = 13.3, H = 7.5, M = 0.72;
const FOOT = 'VENOM · 네이버 데이터랩 36개월 실측(2023.09–2026.08) 기반 · 수치는 상대지수';

pres.defineSlideMaster({ title: 'DARK', background: { color: INK }, objects: [
  { text: { text: FOOT, options: { x: M, y: H-0.56, w: 10.6, h: 0.3, fontSize: 9.5,
    color: '7D8A84', isTextBox: true, margin: 0 } } } ] });
const contentObjs = extra => [
  { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.46, w: W-2*M, h: 0.82,
    fontSize: 30, bold: true, color: INK, valign: 'middle', align: 'left' }, text: ' ' } },
  ...extra,
  { text: { text: FOOT, options: { x: M, y: H-0.5, w: 10.6, h: 0.28, fontSize: 8.5,
    color: MUTE, isTextBox: true, margin: 0 } } } ];
pres.defineSlideMaster({ title: 'CONTENT', background: { color: CREAM },
  objects: contentObjs([]),
  slideNumber: { x: W-M-0.5, y: H-0.5, w: 0.5, h: 0.28, fontSize: 9.5, color: MUTE, align: 'right' } });
pres.defineSlideMaster({ title: 'CHART', background: { color: CREAM },
  objects: contentObjs([{ placeholder: { options: { name: 'chart', type: 'chart',
    x: M, y: 1.66, w: 7.9, h: 4.9, color: INK }, text: ' ' } }]),
  slideNumber: { x: W-M-0.5, y: H-0.5, w: 0.5, h: 0.28, fontSize: 9.5, color: MUTE, align: 'right' } });

const lede = (s, t, y=1.4) => s.addText(t, { x: M, y, w: W-2*M, h: 0.44, fontSize: 13.5,
  color: MUTE, isTextBox: true, margin: 0, lineSpacing: 19 });
function card(s, o) {
  s.addShape(pres.ShapeType.roundRect, { x: o.x, y: o.y, w: o.w, h: o.h, rectRadius: 0.08,
    fill: { color: o.fill || MIST }, line: { color: o.fill || MIST, width: 0 }, objectName: o.name });
  if (o.head) s.addText(o.head, { x: o.x+0.26, y: o.y+0.2, w: o.w-0.52, h: 0.34,
    fontSize: o.headSize || 15, bold: true, color: o.headColor || INK, isTextBox: true, margin: 0 });
  if (o.body) s.addText(o.body, { x: o.x+0.26, y: o.y+(o.head ? 0.6 : 0.2), w: o.w-0.52,
    h: o.h-(o.head ? 0.8 : 0.4), fontSize: o.bodySize || 12, color: '44524C',
    isTextBox: true, margin: 0, lineSpacing: 17 });
}
const chartBase = {
  showLegend: false, showTitle: false, barGapWidthPct: 44,
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 11,
  dataLabelColor: INK, dataLabelFontFace: '+mn-lt',
  catAxisLabelColor: INK, catAxisLabelFontSize: 13, catAxisLabelFontFace: '+mn-lt',
  valAxisLabelColor: MUTE, valAxisLabelFontSize: 9.5, valAxisLabelFontFace: '+mn-lt',
  valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: 'none' },
};

/* 1. 표지 */
pres.addSection({ title: '제안' });
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: '제안' });
  s.addText('마케팅 제안', { x: M, y: 2.0, w: 10, h: 0.34, fontSize: 13, bold: true,
    color: '5CC0A8', charSpacing: 3, isTextBox: true, margin: 0 });
  s.addText('대구 피부과', { x: M, y: 2.5, w: 11.4, h: 1.2, fontSize: 54, bold: true,
    color: CREAM, isTextBox: true, margin: 0 });
  s.addText('파이는 전국 2위인데, 늘어난 몫은 꼴찌였습니다', { x: M, y: 3.84, w: 11, h: 0.46,
    fontSize: 19, color: 'B9C7C1', isTextBox: true, margin: 0 });
  [['월 400만원','스케일업 · 3개월 단위'],['3개월','기반 → 생산 → 피크 대비'],
   ['36개월','네이버 데이터랩 직접 수집']].forEach(([a,b],i)=>{
    const x = M + i*3.6;
    s.addText(a, { x, y: 4.9, w: 3.4, h: 0.36, fontSize: 19, bold: true, color: '5CC0A8',
      isTextBox: true, margin: 0 });
    s.addText(b, { x, y: 5.3, w: 3.4, h: 0.3, fontSize: 11.5, color: '8D9C96',
      isTextBox: true, margin: 0 });
  });
  s.addNotes('오늘 20분 안에 세 가지만 말씀드리겠습니다. 대구 시장이 지금 어떤 상태인지, 왜 지금이어야 하는지, 월 400만원을 어디에 쓸 것인지입니다.');
}

/* 2. 한 장 요약 */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '제안' });
  s.addText('오늘 드릴 말씀', { placeholder: 'title' });
  const rows = [
    ['진단','대구 피부과 검색 수요는 전국 2위(지수 161)인데, 3년 성장률은 비수도권 5개 도시 중 꼴찌(+12.6%)입니다. 시장이 없는 게 아니라 늘어난 몫을 남이 가져갔습니다.', DOWN],
    ['전략','「대구 피부과」 전체가 아니라 생활권 단위로 1등을 만듭니다. 서울·부산에선 상권명 키워드가 광역시명의 2배였는데, 대구는 아직 아무도 재지 않았습니다.', TEAL],
    ['타이밍','12월은 연중 두 번째 바닥(지수 87)입니다. 지금 시작하면 1~2월에 기반을 깔고 4월 피크(124)를 정면으로 받습니다.', WARN],
    ['투자','월 400만원 — 광고 45% · 콘텐츠 28% · SEO 17% · 전략 10%. 3~4월엔 130%, 11~12월엔 70%로 가중합니다.', TEAL],
  ];
  let y = 1.52;
  rows.forEach(([tag, body, col])=>{
    card(s, { x: M, y, w: W-2*M, h: 1.22, fill: MIST, name: `sum-${tag}` });
    s.addShape(pres.ShapeType.roundRect, { x: M+0.3, y: y+0.34, w: 1.12, h: 0.54,
      rectRadius: 0.06, fill: { color: col }, line: { color: col, width: 0 },
      objectName: `tag-${tag}` });
    s.addText(tag, { x: M+0.3, y: y+0.34, w: 1.12, h: 0.54, fontSize: 14, bold: true,
      color: CREAM, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(body, { x: M+1.66, y: y+0.26, w: W-2*M-2.0, h: 0.74, fontSize: 13.5,
      color: INK, isTextBox: true, margin: 0, lineSpacing: 19, valign: 'middle' });
    y += 1.38;
  });
  s.addNotes('이 네 줄이 오늘 제안의 전부입니다. 나머지는 근거입니다.');
}

/* 3. 진단 ① 성장률 꼴찌 */
pres.addSection({ title: '현황 진단' });
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '현황 진단' });
  s.addText('파이는 2위, 늘어난 몫은 꼴찌', { placeholder: 'title' });
  const cities = ['대전','울산','광주','부산','대구','서울','인천'];
  const vals = cities.map(c => K[c+'피부과'].g31);
  s.addChart(pres.ChartType.bar, [{ name: '3년 성장률', labels: cities.slice().reverse(),
      values: vals.slice().reverse() }], {
    ...chartBase, placeholder: 'chart', barDir: 'bar', catAxisLabelPos: 'low',
    chartColors: cities.slice().reverse().map(c => c==='대구' ? WARN : (K[c+'피부과'].g31>=0 ? '9FB3AB' : 'D4C3BE')),
    dataLabelFormatCode: '+0.0"%";−0.0"%"',
    valAxisMinVal: -25, valAxisMaxVal: 35,
  });
  card(s, { x: 8.9, y: 1.66, w: W-M-8.9, h: 2.5, fill: 'FFF4EC',
    head: '대구만 한 자릿수에 가깝습니다', headColor: WARN,
    body: '대전 +29.6 · 울산 +29.2\n광주 +27.1 · 부산 +26.6\n\n대구 +12.6 — 절반 이하입니다.',
    name: 'gap' });
  card(s, { x: 8.9, y: 4.38, w: W-M-8.9, h: 2.18, fill: MIST,
    head: '규모는 2위입니다',
    body: '대전 233.8에 이어 대구 161.0.\n서울(100.0)보다도 큽니다.\n\n시장이 없는 게 아닙니다.',
    name: 'size' });
  s.addNotes('이 한 장이 제안의 출발점입니다. 수요는 충분한데 증가분을 못 가져왔다는 뜻입니다.');
}

/* 4. 진단 ② 최근 1년 하강 */
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '현황 진단' });
  s.addText('게다가 최근 1년은 꺾였습니다', { placeholder: 'title' });
  const k = K['대구피부과'];
  s.addChart(pres.ChartType.bar, [{ name: '대구피부과 지수',
      labels: ['1년차\n23.9–24.8','2년차\n24.9–25.8','3년차\n25.9–26.8'],
      values: [k.y1, k.y2, k.y3] }], {
    ...chartBase, placeholder: 'chart', barDir: 'col', barGapWidthPct: 60,
    chartColors: ['9FB3AB','2A78D6','EB6834'], dataLabelFormatCode: '0.0',
    dataLabelPosition: 'outEnd', valAxisMaxVal: 200,
    catAxisLabelFontSize: 12,
  });
  card(s, { x: 8.9, y: 1.66, w: W-M-8.9, h: 2.5, fill: 'FFF4EC',
    head: '2년차에 올랐다가 되돌렸습니다', headColor: WARN,
    body: `146.0 → 172.6 (+18%)\n172.6 → ${f(k.y3)} (−4.7%)\n\n3년 전체로는 플러스지만\n최근 흐름은 하강입니다.`,
    name: 'trend' });
  card(s, { x: 8.9, y: 4.38, w: W-M-8.9, h: 2.18, fill: MIST,
    head: '그래서 지금이 분기점입니다',
    body: '아무것도 하지 않으면\n다음 1년도 같은 방향입니다.\n\n숨기지 않고 말씀드립니다.',
    name: 'fork' });
  s.addNotes('좋은 숫자만 보여드리지 않습니다. 최근 1년이 꺾인 것은 사실이고, 그래서 지금 손을 대야 한다는 게 저희 판단입니다.');
}

/* 5. 진단 ③ 측정 안 된 수요 */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '현황 진단' });
  s.addText('가장 큰 수요가 측정조차 안 됐습니다', { placeholder: 'title' });
  lede(s, '서울과 부산에서는 상권명 키워드가 광역시명의 2배였습니다. 광역시명만 잡으면 시장의 절반 이하만 보는 셈입니다.');
  const pairs = [['서울피부과','강남피부과'],['부산피부과','서면피부과']];
  pairs.forEach(([a,b],i)=>{
    const x = M + i*4.1;
    card(s, { x, y: 2.1, w: 3.8, h: 2.5, fill: MIST, name: `p-${i}` });
    s.addText(a, { x: x+0.26, y: 2.3, w: 3.28, h: 0.3, fontSize: 13, color: MUTE,
      isTextBox: true, margin: 0 });
    s.addText(f(K[a].avg), { x: x+0.26, y: 2.6, w: 3.28, h: 0.5, fontSize: 24, bold: true,
      color: MUTE, isTextBox: true, margin: 0 });
    s.addText('▼', { x: x+0.26, y: 3.14, w: 3.28, h: 0.26, fontSize: 11, color: '9FB3AB',
      isTextBox: true, margin: 0 });
    s.addText(b, { x: x+0.26, y: 3.42, w: 3.28, h: 0.3, fontSize: 13, bold: true, color: TEAL,
      isTextBox: true, margin: 0 });
    s.addText(f(K[b].avg), { x: x+0.26, y: 3.72, w: 3.28, h: 0.6, fontSize: 34, bold: true,
      color: TEAL, isTextBox: true, margin: 0 });
    s.addText((K[b].avg/K[a].avg).toFixed(1)+'배', { x: x+0.26, y: 4.3, w: 3.28, h: 0.3,
      fontSize: 14, bold: true, color: INK, isTextBox: true, margin: 0 });
  });
  card(s, { x: M+8.2, y: 2.1, w: W-M-(M+8.2), h: 2.5, fill: 'FFF4EC',
    head: '대구는?', headColor: WARN,
    body: '동성로 · 들안길 · 범어동 —\n아직 재지 않았습니다.\n\n서울·부산이 2배였다고\n대구도 2배라고 말씀드리지\n않겠습니다. 재보면 압니다.',
    name: 'daegu-unknown' });
  card(s, { x: M, y: 4.84, w: W-2*M, h: 1.5, fill: 'E3EFE9',
    head: '그래서 이것이 1개월차 첫 과제입니다',
    body: '동성로·들안길 등 상권 키워드 10~15개를 데이터랩 + 검색광고 키워드도구로 동시 측정합니다.\n'
        + '상대지수뿐 아니라 절대 월간검색수와 예상 CPC까지 한 표로 드립니다. 먼저 재는 쪽이 먼저 붙입니다.',
    name: 'task1' });
  s.antiAlias = true;
  s.addNotes('저희가 모르는 것은 모른다고 말씀드립니다. 대신 2주 안에 재서 가져오겠습니다.');
}

/* 6. 전략 */
pres.addSection({ title: '전략과 타이밍' });
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '전략과 타이밍' });
  s.addText('생활권 단위로 1등을 만듭니다', { placeholder: 'title' });
  card(s, { x: M, y: 1.52, w: W-2*M, h: 1.1, fill: INK, name: 'positioning' });
  s.addText('「대구 피부과」 전체를 먹으려 하지 않습니다', { x: M+0.36, y: 1.7, w: W-2*M-0.72,
    h: 0.36, fontSize: 14, color: '8D9C96', isTextBox: true, margin: 0 });
  s.addText('생활권 안에서 「여기가 제일 낫다」를 만듭니다', { x: M+0.36, y: 2.04, w: W-2*M-0.72,
    h: 0.44, fontSize: 22, bold: true, color: CREAM, isTextBox: true, margin: 0 });
  const why = [
    ['예측이 통하는 시장','대구 피부과는 변동계수 18.8%로 7개 도시 중 가장 안정적입니다.\n(부산 41% · 대전 38%)\n\n달마다 크게 튀지 않으니 계획대로 태울 수 있습니다.'],
    ['타이밍이 돈이 됩니다','4월 지수 124, 11월 83 — 진폭이 1.5배입니다.\n\n연중 똑같이 쓰면 손해입니다. 같은 돈으로 더 받을 수 있습니다.'],
    ['공백이 남아 있습니다','상권 키워드는 아직 아무도 재지 않았습니다.\n\n경쟁이 붙기 전에 선점할 수 있는 거의 유일한 구간입니다.'],
  ];
  const cw = (W-2*M-0.34*2)/3;
  why.forEach(([h,b],i)=>{
    card(s, { x: M+i*(cw+0.34), y: 2.92, w: cw, h: 2.6, fill: MIST,
      head: h, body: b, name: `why-${i}` });
  });
  card(s, { x: M, y: 5.74, w: W-2*M, h: 0.72, fill: 'E3EFE9',
    body: '타겟 — 대구 거주 20~40대, 생활권 내 피부과를 찾는 사람. 검색 시작점이 「지역명 + 피부과」인 층입니다.',
    name: 'target' });
  s.addNotes('전면전을 하지 않겠다는 말씀입니다. 이길 수 있는 범위를 좁혀서 확실히 이기는 쪽을 택합니다.');
}

/* 7. 타이밍 — 계절 */
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '전략과 타이밍' });
  s.addText('왜 지금이어야 하는가', { placeholder: 'title' });
  const sea = K['대구피부과'].seasonal;
  s.addChart(pres.ChartType.bar, [{ name: '계절지수',
      labels: Array.from({length:12},(_,i)=>(i+1)+'월'), values: sea.map(v=>Math.round(v)) }], {
    ...chartBase, placeholder: 'chart', barDir: 'col', barGapWidthPct: 36,
    chartColors: sea.map((v,i)=> i===11 ? WARN : v>=112 ? '2A78D6' : v<=90 ? 'D4C3BE' : '9FB3AB'),
    dataLabelFormatCode: '0', valAxisMinVal: 60, valAxisMaxVal: 140,
    catAxisLabelFontSize: 11,
  });
  card(s, { x: 8.9, y: 1.66, w: W-M-8.9, h: 2.5, fill: 'FFF4EC',
    head: '지금은 12월 — 바닥입니다', headColor: WARN,
    body: '지수 87. 연중 두 번째로 낮습니다.\n\n수요가 없는 달에 광고를 태우는 건\n돈을 버리는 일입니다.',
    name: 'now' });
  card(s, { x: 8.9, y: 4.38, w: W-M-8.9, h: 2.18, fill: 'EAF1FA',
    head: '4월이 피크입니다 (124)', headColor: UP,
    body: '지금 계약하면 1~2월에 깔고\n3~4월을 정면으로 받습니다.\n\n3월에 시작하면 준비하는 사이\n피크가 지나갑니다.',
    name: 'peak' });
  s.addNotes('이 슬라이드가 오늘의 클로징입니다. 12월에 계약하는 것과 3월에 계약하는 것은 1년 성과가 다릅니다.');
}

/* 8. 실행 계획 */
pres.addSection({ title: '실행과 투자' });
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '실행과 투자' });
  s.addText('3개월 실행 계획', { placeholder: 'title' });
  const months = [
    ['1개월차','측정과 기반','· 상권 키워드 10~15개 실측\n  (절대 검색수 · CPC 포함)\n· 경쟁사 5곳 실사\n· 네이버 플레이스 전면 정비\n· 블로그 키워드 맵 수립', TEAL],
    ['2개월차','생산과 테스트','· 블로그 월 12편\n· 인스타 릴스 4편 + 피드 8건\n· 플레이스 광고 · 파워링크 A/B\n· 메타 지역 타겟 테스트', UP],
    ['3개월차','피크 대비','· 키워드군별 CPA로 예산 재배분\n· 3~4월 증액분 사전 확보\n· 연간 캘린더 확정\n· 성과 리포트', WARN],
  ];
  const cw = (W-2*M-0.36*2)/3;
  months.forEach(([m,h,b,col],i)=>{
    const x = M + i*(cw+0.36);
    card(s, { x, y: 1.56, w: cw, h: 4.3, fill: MIST, name: `m-${i}` });
    s.addShape(pres.ShapeType.roundRect, { x: x+0.26, y: 1.78, w: 1.3, h: 0.46,
      rectRadius: 0.06, fill: { color: col }, line: { color: col, width: 0 },
      objectName: `mtag-${i}` });
    s.addText(m, { x: x+0.26, y: 1.78, w: 1.3, h: 0.46, fontSize: 13, bold: true,
      color: CREAM, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(h, { x: x+0.26, y: 2.4, w: cw-0.52, h: 0.4, fontSize: 18, bold: true,
      color: INK, isTextBox: true, margin: 0 });
    s.addText(b, { x: x+0.26, y: 2.88, w: cw-0.52, h: 2.8, fontSize: 12.5, color: '44524C',
      isTextBox: true, margin: 0, lineSpacing: 20 });
  });
  card(s, { x: M, y: 6.08, w: W-2*M, h: 0.68, fill: 'E3EFE9',
    body: '성과 목표 수치는 1개월차 실측 후 확정합니다. 지금 데이터는 상대지수여서 절대 건수를 예측할 근거가 없습니다. 근거 없는 숫자를 먼저 약속하지 않겠습니다.',
    name: 'kpi-note' });
  s.addNotes('1개월차에 돈 쓰는 일보다 재는 일을 먼저 합니다. 12월이 바닥이라 그게 맞습니다.');
}

/* 9. 예산 */
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '실행과 투자' });
  s.addText('월 400만원, 어디에 쓰는가', { placeholder: 'title' });
  const items = [['네이버 플레이스 광고',100],['파워링크',50],['메타 지역광고',30],
                 ['콘텐츠 제작',112],['블로그 SEO',68],['전략·분석·보고',40]];
  s.addChart(pres.ChartType.bar, [{ name: '월 집행액(만원)',
      labels: items.map(i=>i[0]).reverse(), values: items.map(i=>i[1]).reverse() }], {
    ...chartBase, placeholder: 'chart', barDir: 'bar', catAxisLabelPos: 'low',
    chartColors: ['6D7A75','1BAF7A','0F5F52','2A78D6','2A78D6','2A78D6'],
    dataLabelFormatCode: '0"만"', valAxisMinVal: 0, valAxisMaxVal: 130, catAxisLabelFontSize: 12,
  });
  card(s, { x: 8.9, y: 1.66, w: W-M-8.9, h: 2.0, fill: MIST,
    head: '광고 45% · 콘텐츠 28%\nSEO 17% · 전략 10%',
    body: '표준 스케일업(광고 40%)보다\n광고를 5%p 올렸습니다.\n목표가 「즉시 예약·문의」이기 때문입니다.',
    name: 'ratio' });
  card(s, { x: 8.9, y: 3.84, w: W-M-8.9, h: 2.72, fill: 'EAF1FA',
    head: '계절 가중 — 총액은 같게', headColor: UP,
    body: '3~4월 (피크)      130%\n1~2월, 7~8월     100%\n11~12월 (바닥)    70%\n\n'
        + '11~12월에 아낀 돈을 3~4월로 옮기는 것만으로 같은 연간 비용에서 더 많은 전환을 받습니다.',
    name: 'weight' });
  s.addNotes('총액을 늘리자는 게 아니라 같은 돈의 배치를 바꾸자는 제안입니다.');
}

/* 10. 하지 말아야 할 것 */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '실행과 투자' });
  s.addText('저희가 하지 않을 것', { placeholder: 'title' });
  lede(s, '제안서에 쓴 것보다 쓰지 않은 것이 중요할 때가 있습니다.');
  const donts = [
    ['전국 단위 시술 키워드에 예산 태우기',
     '「여드름치료」는 전국 기준 3년 −25.5%입니다. 수요가 빠지는 풀에서 경쟁하면 돈만 씁니다.\n대신 지역+시술 조합으로 좁힙니다.'],
    ['연중 균등 집행',
     '4월과 11월의 수요 차이가 1.5배인데 같은 돈을 쓰면 손해입니다.\n달마다 다르게 태웁니다.'],
    ['근거 없는 목표 수치 약속',
     '지금 데이터는 상대지수입니다. 「월 문의 N건」을 지금 말씀드릴 근거가 없습니다.\n1개월차 실측 후 함께 정합니다.'],
    ['효과 보장·전후 비교·최상급 표현',
     '의료광고법상 쓸 수 없습니다. 모든 콘텐츠는 정보 전달형으로 제작합니다.\n리스크를 만들지 않는 것도 대행사의 일입니다.'],
  ];
  const cw = (W-2*M-0.34)/2;
  donts.forEach(([h,b],i)=>{
    card(s, { x: M+(i%2)*(cw+0.34), y: 2.08+Math.floor(i/2)*2.3, w: cw, h: 2.08,
      fill: i<2 ? 'FFF4EC' : MIST, head: '✕  '+h, headColor: i<2 ? WARN : INK,
      body: b, name: `dont-${i}` });
  });
  s.addNotes('하지 않을 것을 먼저 말씀드리는 게 신뢰를 만든다고 봅니다.');
}

/* 11. 왜 VENOM인가 */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '실행과 투자' });
  s.addText('왜 저희인가', { placeholder: 'title' });
  const reasons = [
    ['36개월을 직접 쟀습니다',
     '이 제안서의 모든 숫자는 네이버 데이터랩 API로 83개 키워드를 직접 수집해 산출한 것입니다.\n'
   + '원자료 CSV · 변환 스크립트 · 전체 보고서를 그대로 드립니다. 검증하실 수 있습니다.'],
    ['모르는 것을 모른다고 씁니다',
     '대구 상권 키워드는 아직 안 쟀고, 경쟁사 실사도 안 끝났습니다.\n'
   + '그래서 추정으로 채우지 않고 1개월차 과제로 넣었습니다.'],
    ['계절을 돈으로 번역합니다',
     '4월 124 / 11월 83이라는 숫자를 월별 예산 가중치로 바로 옮깁니다.\n'
   + '감이 아니라 달력으로 집행합니다.'],
  ];
  let y = 1.56;
  reasons.forEach(([h,b],i)=>{
    card(s, { x: M, y, w: W-2*M, h: 1.52, fill: MIST, name: `r-${i}` });
    s.addShape(pres.ShapeType.ellipse, { x: M+0.32, y: y+0.42, w: 0.66, h: 0.66,
      fill: { color: TEAL }, line: { color: TEAL, width: 0 }, objectName: `rdot-${i}` });
    s.addText(String(i+1), { x: M+0.32, y: y+0.42, w: 0.66, h: 0.66, fontSize: 22, bold: true,
      color: CREAM, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(h, { x: M+1.22, y: y+0.26, w: W-2*M-1.6, h: 0.38, fontSize: 18, bold: true,
      color: INK, isTextBox: true, margin: 0 });
    s.addText(b, { x: M+1.22, y: y+0.66, w: W-2*M-1.6, h: 0.76, fontSize: 12.5,
      color: '44524C', isTextBox: true, margin: 0, lineSpacing: 18 });
    y += 1.7;
  });
  s.addNotes('저희가 파는 것은 콘텐츠가 아니라 판단 근거입니다.');
}

/* 12. 다음 단계 */
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: '실행과 투자' });
  s.addText('다음 단계', { x: M, y: 1.46, w: 11, h: 0.8, fontSize: 40, bold: true,
    color: CREAM, isTextBox: true, margin: 0 });
  s.addText('계약하시면 첫 2주에 이것부터 합니다', { x: M, y: 2.34, w: 11, h: 0.44,
    fontSize: 18, color: '5CC0A8', isTextBox: true, margin: 0 });
  const steps = [['3영업일','상권 키워드 실측 착수\n동성로·들안길·범어동 등 10~15개'],
                 ['5영업일','경쟁사 5곳 실사 착수\n플레이스·블로그·광고 전수 확인'],
                 ['1주차','네이버 플레이스 정비 완료\n블로그 키워드 맵 공유'],
                 ['2주차','측정 리포트 → KPI 목표 확정\n절대 검색수·CPC 포함']];
  steps.forEach(([t,b],i)=>{
    const x = M + i*2.95;
    s.addShape(pres.ShapeType.roundRect, { x, y: 3.1, w: 2.6, h: 0.46, rectRadius: 0.06,
      fill: { color: '0F5F52' }, line: { color: '0F5F52', width: 0 }, objectName: `st-${i}` });
    s.addText(t, { x, y: 3.1, w: 2.6, h: 0.46, fontSize: 13, bold: true, color: CREAM,
      align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(b, { x, y: 3.74, w: 2.7, h: 1.0, fontSize: 12, color: 'B9C7C1',
      isTextBox: true, margin: 0, lineSpacing: 17 });
  });
  s.addText('월 400만원 (부가세 별도) · 3개월 단위 계약 · 1개월차 측정 리포트 포함',
    { x: M, y: 5.1, w: 11.2, h: 0.4, fontSize: 16, bold: true, color: CREAM,
      isTextBox: true, margin: 0 });
  s.addText('본 제안의 모든 콘텐츠는 의료광고법에 따라 치료 효과 보장·전후 비교 사진·최상급 표현을 사용하지 않습니다.\n'
    + '데이터 출처 — 네이버 데이터랩 검색어트렌드 API, 83개 키워드 × 36개월(2023.09–2026.08), 2026-09-09 수집.\n'
    + '수치는 상대지수이며 월간 검색량(회)이 아닙니다. 2026년 9~11월은 반영되지 않았습니다.',
    { x: M, y: 5.72, w: 11.4, h: 0.9, fontSize: 10.5, color: '7D8A84', isTextBox: true,
      margin: 0, lineSpacing: 16 });
  s.addNotes('질문 받겠습니다.');
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');
  await applyTheme(OUT, THEME);
  console.log('proposal deck written:', OUT);
})();
