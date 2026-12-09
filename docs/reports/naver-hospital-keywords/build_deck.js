// index-series.json → 발표용 PPTX. 보고서(report.html)와 같은 색·같은 수치를 쓴다.
const pptxgen = require('pptxgenjs');
const path = require('path');
const DATA = process.argv[2];
const OUT  = process.argv[3];
const D = require(DATA);

const DEPTS  = ['치과','한의원','피부과','정형외과','안과','내과','성형외과'];
const METROS = ['서울','부산','대구','인천','광주','대전','울산'];
const K = D.keywords;
const pct = n => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1) + '%';

// ── 테마: 보고서의 딥틸 정체성 + 검증된 차트 팔레트
const THEME = {
  name: '지역 진료과 키워드 수요지도',
  headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: {
    dk1: '11211C', lt1: 'FFFFFF', dk2: '0F5F52', lt2: 'F1F5F2',
    accent1: '0F5F52', accent2: '2A78D6', accent3: 'A8332F',
    accent4: 'EB6834', accent5: '1BAF7A', accent6: '6D7A75',
    hlink: '0F5F52', folHlink: '6D7A75',
  },
};
const INK='11211C', TEAL='0F5F52', TEAL_D='0A4038', MIST='F1F5F2',
      MUTE='6D7A75', UP='256ABF', DOWN='A8332F', LINE='D8DFDA', CREAM='FFFFFF';
const SER = ['2A78D6','EB6834','1BAF7A','EDA100','E87BA4','008300','4A3AA7'];

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';            // 13.3 × 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.author = 'VENOM'; pres.title = '지역 진료과 키워드 수요지도';
const W = 13.3, H = 7.5, M = 0.72;

const FOOT = '네이버 데이터랩 검색어트렌드 · 2023.09–2026.08 · 상대지수(서울피부과 36개월 평균 = 100)';

pres.defineSlideMaster({
  title: 'DARK', background: { color: INK },
  objects: [
    { text: { text: FOOT, options: { x: M, y: H-0.56, w: 10.4, h: 0.3, fontSize: 9.5,
      color: '7D8A84', isTextBox: true, margin: 0 } } },
  ],
});
pres.defineSlideMaster({
  title: 'CONTENT', background: { color: CREAM },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.46, w: W-2*M, h: 0.82,
      fontSize: 30, bold: true, color: INK, valign: 'middle', align: 'left' }, text: ' ' } },
    { text: { text: FOOT, options: { x: M, y: H-0.5, w: 10.6, h: 0.28, fontSize: 8.5,
      color: MUTE, isTextBox: true, margin: 0 } } },
  ],
  slideNumber: { x: W-M-0.5, y: H-0.5, w: 0.5, h: 0.28, fontSize: 9.5, color: MUTE, align: 'right' },
});
pres.defineSlideMaster({
  title: 'CHART', background: { color: CREAM },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.46, w: W-2*M, h: 0.82,
      fontSize: 30, bold: true, color: INK, valign: 'middle', align: 'left' }, text: ' ' } },
    { placeholder: { options: { name: 'chart', type: 'chart', x: M, y: 1.66, w: 8.0, h: 4.9,
      color: INK }, text: ' ' } },
    { text: { text: FOOT, options: { x: M, y: H-0.5, w: 10.6, h: 0.28, fontSize: 8.5,
      color: MUTE, isTextBox: true, margin: 0 } } },
  ],
  slideNumber: { x: W-M-0.5, y: H-0.5, w: 0.5, h: 0.28, fontSize: 9.5, color: MUTE, align: 'right' },
});

// ── 공통 조각
const eyebrow = (s, t, y=1.36) => s.addText(t, { x: M, y, w: W-2*M, h: 0.26, fontSize: 10.5,
  bold: true, color: TEAL, charSpacing: 2, isTextBox: true, margin: 0 });
const note = (s, t, y) => s.addText(t, { x: M, y, w: W-2*M, h: 0.5, fontSize: 12.5,
  color: MUTE, isTextBox: true, margin: 0, lineSpacing: 18 });
function card(s, o) {               // 모티프: 둥근 카드 + 큰 수치 (테두리 줄 없음)
  s.addShape(pres.ShapeType.roundRect, { x: o.x, y: o.y, w: o.w, h: o.h, rectRadius: 0.08,
    fill: { color: o.fill || MIST }, line: { color: o.fill || MIST, width: 0 },
    objectName: o.name });
  if (o.stat) s.addText(o.stat, { x: o.x+0.26, y: o.y+0.16, w: o.w-0.5, h: 0.72,
    fontSize: o.statSize || 34, bold: true, color: o.statColor || TEAL,
    isTextBox: true, margin: 0, valign: 'middle' });
  if (o.head) s.addText(o.head, { x: o.x+0.26, y: o.y + (o.stat ? 0.92 : 0.18), w: o.w-0.5, h: 0.3,
    fontSize: 14, bold: true, color: INK, isTextBox: true, margin: 0 });
  if (o.body) s.addText(o.body, { x: o.x+0.26, y: o.y + (o.stat ? 1.24 : 0.54), w: o.w-0.5,
    h: o.h - (o.stat ? 1.4 : 0.72), fontSize: 11.5, color: '44524C', isTextBox: true,
    margin: 0, lineSpacing: 16 });
}

/* ══ 1. 표지 ══════════════════════════════════════════════ */
pres.addSection({ title: '결론' });
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: '결론' });
  s.addText('네이버 데이터랩 36개월 실측', { x: M, y: 1.95, w: 10, h: 0.3, fontSize: 12,
    bold: true, color: '5CC0A8', charSpacing: 3, isTextBox: true, margin: 0 });
  s.addText('지역 진료과 키워드 수요지도', { x: M, y: 2.4, w: 11.4, h: 1.25, fontSize: 52,
    bold: true, color: CREAM, isTextBox: true, margin: 0 });
  s.addText('「대구피부과」「부산치과」로 검색하는 사람이 3년 동안 어떻게 움직였는가', {
    x: M, y: 3.78, w: 10.6, h: 0.44, fontSize: 17, color: 'B9C7C1', isTextBox: true, margin: 0 });
  const facts = [['7대 특·광역시','× 7개 진료과 = 49개 조합'],
                 ['83개 키워드','API 요청 21회 · 앵커 공유'],
                 ['36개월','2023.09 → 2026.08']];
  facts.forEach(([a,b],i)=>{
    const x = M + i*3.6;
    s.addText(a, { x, y: 4.78, w: 3.3, h: 0.34, fontSize: 18, bold: true, color: '5CC0A8',
      isTextBox: true, margin: 0 });
    s.addText(b, { x, y: 5.14, w: 3.3, h: 0.3, fontSize: 11.5, color: '8D9C96',
      isTextBox: true, margin: 0 });
  });
  s.addNotes('이 보고서는 네이버 데이터랩 검색어트렌드 API로 36개월치를 직접 수집해 만들었습니다. '
    + '수치는 전부 상대지수입니다 — 월간 검색량(회)이 아닙니다.');
}

/* ══ 2. 한 장 요약 ════════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '결론' });
  s.addText('먼저 여섯 줄', { placeholder: 'title' });
  const cw = (W-2*M-0.36*2)/3, ch = 2.26;
  const items = [
    ['962','피부과가 압도적 1위','2위 치과(628)의 1.5배다.\n3년간 +14.9% 성장까지 겹쳤다.',TEAL],
    ['+21%','성장률 1위는 성형외과','규모는 5위(402)지만 증가율은 1위.\n부산 +82% · 대전 +39% · 대구 +37%.',UP],
    ['−25%','한의원·내과는 구조적 축소','7개 과 중 유일하게 모든 도시에서\n같은 방향으로 무너졌다.',DOWN],
    ['−16%','서울만 크게 빠졌다','지방 광역시는 대부분 +6~+17%.\n서울 −16.2%, 인천 −26.6%.',DOWN],
    ['2.1배','돈은 「상권명」에 있다','강남피부과 215 vs 서울피부과 100.\n광역시명만 잡으면 절반을 놓친다.',TEAL],
    ['−43%','고가 시술은 확실히 줄었다','라식 −42.6%, 임플란트 −34.9%.\n반면 대조군은 일률적으로 줄지 않았다.',DOWN],
  ];
  items.forEach(([stat,head,body,col],i)=>{
    card(s, { x: M + (i%3)*(cw+0.36), y: 1.6 + Math.floor(i/3)*(ch+0.34), w: cw, h: ch,
      stat, head, body, statColor: col, name: `summary-${i}` });
  });
  s.addNotes('여섯 줄만 가져가셔도 됩니다. 이 중 마지막 줄이 사장님께서 물으신 「환자 검색량도 줄고 있는가」에 대한 답의 실마리입니다.');
}

/* ══ 3. 질문과 측정 설계 ══════════════════════════════════ */
pres.addSection({ title: '수요는 줄었나' });
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '수요는 줄었나' });
  s.addText('매출이 주는데, 검색도 주는가', { placeholder: 'title' });
  note(s, '지역명 키워드만으로는 답할 수 없다. 성격이 다른 네 묶음을 같은 자로 쟀다.', 1.42);
  const bw = (W-2*M-0.3*3)/4;
  const groups = [
    ['지역명 + 진료과','병원 탐색','대구피부과 · 부산치과\n49개 조합',TEAL],
    ['진료과 단독','전국 관심도','피부과 · 치과 · 내과\n병원 — 8개',TEAL],
    ['시술 · 질환','치료 의향','임플란트 · 라식\n도수치료 · 여드름치료',TEAL],
    ['대조군','측정 편향 확인','날씨 · 지하철\n환율 · 로또',DOWN],
  ];
  groups.forEach(([h,sub,body,col],i)=>{
    const x = M + i*(bw+0.3);
    card(s, { x, y: 2.12, w: bw, h: 2.0, fill: i===3 ? 'FBEDEA' : MIST, name:`grp-${i}` });
    s.addText(sub, { x: x+0.26, y: 2.3, w: bw-0.5, h: 0.26, fontSize: 10, bold: true,
      color: col, charSpacing: 1.5, isTextBox: true, margin: 0 });
    s.addText(h, { x: x+0.26, y: 2.6, w: bw-0.5, h: 0.4, fontSize: 17, bold: true, color: INK,
      isTextBox: true, margin: 0 });
    s.addText(body, { x: x+0.26, y: 3.06, w: bw-0.5, h: 0.9, fontSize: 11.5, color: '44524C',
      isTextBox: true, margin: 0, lineSpacing: 16 });
  });
  card(s, { x: M, y: 4.44, w: W-2*M, h: 1.5, fill: MIST,
    head: '대조군을 왜 넣었나',
    body: '네이버 검색 트래픽 자체가 줄고 있다면 모든 키워드가 같이 내려가 「의료 수요 감소」처럼 보인다.\n'
        + '의료와 아무 상관 없는 키워드를 같은 자로 재야 그 편향을 걸러낼 수 있다. 이것이 이 분석의 핵심 장치다.',
    name: 'why-control' });
  s.addNotes('대조군이 이 분석의 핵심입니다. 이게 없으면 「줄었다」는 관찰이 진짜 수요 감소인지 측정 착시인지 구분할 수 없습니다.');
}

/* ══ 4. 묶음별 변화율 차트 ════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '수요는 줄었나' });
  s.addText('무엇이 얼마나 움직였나', { placeholder: 'title' });
  const rows = [
    ['로또 (대조군)', 123.8], ['환율 (대조군)', 77.5],
    ['지역명+진료과 49개 합산', -0.3], ['도수치료', -0.9], ['날씨 (대조군)', -5.7],
    ['진료과 단독 7개 합산', -13.9], ['여드름치료', -25.5], ['지하철 (대조군)', -26.4],
    ['「병원」 단독', -27.1], ['임플란트', -34.9], ['라식', -42.6],
  ].reverse();      // 가로 막대는 배열 끝이 위에 그려진다
  s.addChart(pres.ChartType.bar, [{ name: '3년 변화율', labels: rows.map(r=>r[0]),
      values: rows.map(r=>r[1]) }], {
    placeholder: 'chart', barDir: 'bar', barGapWidthPct: 42,
    chartColors: rows.map(r=>r[1] >= 0 ? UP : DOWN),
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '+0.0"%";−0.0"%"',
    dataLabelFontSize: 10.5, dataLabelColor: INK, dataLabelFontFace: '+mn-lt',
    showLegend: false, showTitle: false, catAxisLabelPos: 'low',
    catAxisLabelColor: INK, catAxisLabelFontSize: 11, catAxisLabelFontFace: '+mn-lt',
    valAxisLabelColor: MUTE, valAxisLabelFontSize: 9.5, valAxisLabelFontFace: '+mn-lt',
    valAxisLabelFormatCode: '0"%"', valAxisMinVal: -60, valAxisMaxVal: 140,
    valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: 'none' },
  });
  card(s, { x: 9.0, y: 1.66, w: W-M-9.0, h: 2.34, fill: 'EAF1FA',
    head: '대조군이 말해주는 것',
    body: '로또 +124%, 환율 +78%.\n일률적인 하향 편향은 없다.\n\n의료 키워드의 하락은 측정 아티팩트가 아니라 실제 신호다.',
    name: 'ctrl-note' });
  card(s, { x: 9.0, y: 4.22, w: W-M-9.0, h: 2.34, fill: 'FBEDEA',
    head: '단, 채널 이동도 섞여 있다',
    body: '지하철 −26.4%는 지도앱으로 옮겨간 조회형 수요다.\n\n「병원」 −27.1%가 이와 거의 같은 폭인 점은 눈여겨봐야 한다.',
    name: 'ch-note' });
  s.addNotes('파랑이 증가, 빨강이 감소입니다. 맨 위 두 줄이 대조군인데 오히려 크게 올랐습니다. 네이버 검색이 죽은 게 아니라는 뜻입니다.');
}

/* ══ 5. 결론 셋 ═══════════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '수요는 줄었나' });
  s.addText('답은 셋으로 갈린다', { placeholder: 'title' });
  const items = [
    ['1','시장 축소의 증거는 시술 키워드에 있다',
     '라식 −42.6% · 임플란트 −34.9% · 여드름치료 −25.5%.\n'
   + '이 키워드들은 지도앱으로 대체되지 않는다. 임플란트를 지도에서 찾지는 않는다.\n'
   + '고가 선택시술의 치료 의향 자체가 3년간 3~4할 빠졌다고 읽는 편이 자연스럽다.', DOWN],
    ['2','진료과 단독 관심도는 완만히 준다',
     '7개 진료과 합산 −13.9%.\n'
   + '피부과(−8.5%)가 가장 덜 빠지고 내과(−20.9%)·성형외과(−20.7%)가 가장 많이 빠졌다.', MUTE],
    ['3','그런데 지역 병원 탐색 총량은 그대로다',
     '49개 키워드를 다 더하면 −0.3%. 3년 전과 같은 크기다.\n'
   + '줄어든 게 아니라 자리가 바뀌었다 — 내과·한의원에서 피부과·성형외과로, 수도권에서 지방으로.', TEAL],
  ];
  let y = 1.56;
  items.forEach(([n,h,b,col])=>{
    card(s, { x: M, y, w: W-2*M, h: 1.46, fill: MIST, name: `concl-${n}` });
    s.addShape(pres.ShapeType.ellipse, { x: M+0.3, y: y+0.34, w: 0.62, h: 0.62,
      fill: { color: col }, line: { color: col, width: 0 }, objectName: `dot-${n}` });
    s.addText(n, { x: M+0.3, y: y+0.34, w: 0.62, h: 0.62, fontSize: 22, bold: true,
      color: CREAM, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(h, { x: M+1.16, y: y+0.2, w: W-2*M-1.5, h: 0.36, fontSize: 17, bold: true,
      color: INK, isTextBox: true, margin: 0 });
    s.addText(b, { x: M+1.16, y: y+0.58, w: W-2*M-1.5, h: 0.8, fontSize: 12, color: '44524C',
      isTextBox: true, margin: 0, lineSpacing: 16 });
    y += 1.66;
  });
  card(s, { x: M, y: 6.5, w: W-2*M, h: 0.56, fill: 'E3EFE9',
    body: '매출 설명에 쓸 문장 — 「탐색 수요 자체는 3년 전과 같다. 줄어든 것은 ① 고가 시술의 치료 의향과 ② 네이버 검색창을 거치는 비율이다.」',
    name: 'takeaway' });
  s.addNotes('세 번째가 중요합니다. 시장이 통째로 줄어든 게 아니라 재분배됐다는 것은, 특정 병원의 유입 감소가 점유율 문제일 수 있다는 뜻입니다.');
}

/* ══ 6. 진료과별 규모와 성장 ══════════════════════════════ */
pres.addSection({ title: '어디에 수요가 있나' });
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '어디에 수요가 있나' });
  s.addText('진료과별 수요 규모', { placeholder: 'title' });
  const dt = D.deptTotals;
  s.addChart(pres.ChartType.bar, [{ name: '3년 평균 지수', labels: dt.map(t=>t.dept),
      values: dt.map(t=>t.avg) }], {
    placeholder: 'chart', barDir: 'bar', barGapWidthPct: 44,
    chartColors: dt.map((t,i)=>SER[DEPTS.indexOf(t.dept)]),
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
    dataLabelFontSize: 11, dataLabelColor: INK, dataLabelFontFace: '+mn-lt',
    showLegend: false, showTitle: false,
    catAxisLabelColor: INK, catAxisLabelFontSize: 13, catAxisLabelFontFace: '+mn-lt',
    valAxisLabelColor: MUTE, valAxisLabelFontSize: 9.5, valAxisLabelFontFace: '+mn-lt',
    valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: 'none' },
  });
  s.addText('3년 변화율', { x: 9.1, y: 1.72, w: 3.4, h: 0.28, fontSize: 10.5, bold: true,
    color: TEAL, charSpacing: 2, isTextBox: true, margin: 0 });
  let y = 2.12;
  dt.forEach(t=>{
    const col = t.g31 > 3 ? UP : t.g31 < -3 ? DOWN : MUTE;
    s.addText(t.dept, { x: 9.1, y, w: 1.5, h: 0.42, fontSize: 14, color: INK,
      isTextBox: true, margin: 0, valign: 'middle' });
    s.addText(pct(t.g31), { x: 10.6, y, w: 1.9, h: 0.42, fontSize: 16, bold: true, color: col,
      align: 'right', isTextBox: true, margin: 0, valign: 'middle' });
    y += 0.62;
  });
  s.addNotes('피부과만 규모와 성장을 동시에 가졌습니다. 치과는 규모 2위지만 방향이 아래입니다.');
}

/* ══ 7. 진료과별 TOP3 ═════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어디에 수요가 있나' });
  s.addText('진료과별 대표 키워드 상위 3개', { placeholder: 'title' });
  note(s, '7대 특·광역시 안에서. 도시 후보 수가 같아 진료과끼리 공정하게 비교된다.', 1.4);
  const head = ['진료과','1위','2위','3위'].map(t=>({ text: t,
    options: { bold: true, color: MUTE, fontSize: 11, fill: { color: MIST } } }));
  const body = D.top3.map(g => {
    const cells = [{ text: g.dept, options: { bold: true, fontSize: 13.5, color: INK } }];
    g.rows.forEach(r=>{
      const col = r.g31 > 3 ? UP : r.g31 < -3 ? DOWN : MUTE;
      cells.push({ text: [
        { text: r.keyword + '  ', options: { fontSize: 13, color: INK } },
        { text: r.avg.toFixed(1), options: { fontSize: 13, bold: true, color: TEAL } },
        { text: '   ' + pct(r.g31), options: { fontSize: 11, color: col } },
      ] });
    });
    return cells;
  });
  s.addTable([head, ...body], { x: M, y: 1.9, w: W-2*M, colW: [1.5,3.46,3.46,3.44],
    rowH: 0.47, border: { type: 'solid', color: LINE, pt: 0.5 }, valign: 'middle',
    margin: [4, 10, 4, 10], objectName: 'top3' });
  card(s, { x: M, y: 5.86, w: W-2*M, h: 1.0, fill: 'FFF4EC',
    head: '7대 도시 밖에 더 큰 키워드가 있다',
    body: '치과 — 수원치과 155.8 · 강남치과 154.5 · 청주치과 149.1 (1위 대구치과 122.2보다 크다)   /   '
        + '피부과 — 서면피부과 219.4 · 강남피부과 215.2',
    name: 'outside' });
  s.addNotes('피부과와 성형외과는 상위 3개가 모두 비수도권이고 셋 다 증가합니다. 내과와 한의원은 상위 3개가 모두 감소입니다.');
}

/* ══ 8. 지역별 총량 ═══════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CHART', sectionTitle: '어디에 수요가 있나' });
  s.addText('서울이 빠지고 지방이 오른다', { placeholder: 'title' });
  const rt = D.regionTotals;
  s.addChart(pres.ChartType.bar, [{ name: '7개 진료과 합산', labels: rt.map(t=>t.region),
      values: rt.map(t=>t.avg) }], {
    placeholder: 'chart', barDir: 'bar', barGapWidthPct: 44,
    chartColors: rt.map(t=>t.g31 >= 0 ? TEAL : '9FB3AB'),
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
    dataLabelFontSize: 11, dataLabelColor: INK, dataLabelFontFace: '+mn-lt',
    showLegend: false, showTitle: false,
    catAxisLabelColor: INK, catAxisLabelFontSize: 13, catAxisLabelFontFace: '+mn-lt',
    valAxisLabelColor: MUTE, valAxisLabelFontSize: 9.5, valAxisLabelFontFace: '+mn-lt',
    valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: 'none' },
  });
  s.addText('3년 변화율', { x: 9.1, y: 1.72, w: 3.4, h: 0.28, fontSize: 10.5, bold: true,
    color: TEAL, charSpacing: 2, isTextBox: true, margin: 0 });
  let y = 2.12;
  rt.forEach(t=>{
    const col = t.g31 > 3 ? UP : t.g31 < -3 ? DOWN : MUTE;
    s.addText(t.region, { x: 9.1, y, w: 1.5, h: 0.42, fontSize: 14, color: INK,
      isTextBox: true, margin: 0, valign: 'middle' });
    s.addText(pct(t.g31), { x: 10.6, y, w: 1.9, h: 0.42, fontSize: 16, bold: true, color: col,
      align: 'right', isTextBox: true, margin: 0, valign: 'middle' });
    y += 0.62;
  });
  s.addText('서울 총량의 55%는 안과(214.5)와 정형외과(176.8) 두 과가 만든다. 서울의 하락은 사실상 이 두 과의 하락이다.',
    { x: 9.1, y: 6.14, w: 3.5, h: 0.8, fontSize: 11, color: '44524C', isTextBox: true,
      margin: 0, lineSpacing: 15 });
  s.addNotes('3년 전이라면 서울·수도권부터가 기본값이었지만, 지금 지역명 검색의 성장은 지방에 있습니다.');
}

/* ══ 9. 성장 시장 6칸 ═════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어디에 수요가 있나' });
  s.addText('규모와 성장이 동시에 양수인 여섯 칸', { placeholder: 'title' });
  note(s, '49칸 매트릭스에서 이 여섯이 「성장 시장」이다. 신규 수주 우선순위로 쓸 수 있다.', 1.4);
  const picks = [['대전피부과'],['대구성형외과'],['광주피부과'],['울산피부과'],['부산피부과'],['부산성형외과']]
    .map(([k])=>({ k, avg: K[k].avg, g: K[k].g31 }))
    .sort((a,b)=>b.avg-a.avg);
  const cw = (W-2*M-0.34*2)/3, ch = 1.92;
  picks.forEach((p,i)=>{
    const x = M + (i%3)*(cw+0.34), y = 2.0 + Math.floor(i/3)*(ch+0.36);
    card(s, { x, y, w: cw, h: ch, fill: MIST, name: `grow-${i}` });
    s.addText(p.k, { x: x+0.28, y: y+0.22, w: cw-0.56, h: 0.36, fontSize: 18, bold: true,
      color: INK, isTextBox: true, margin: 0 });
    s.addText(p.avg.toFixed(1), { x: x+0.28, y: y+0.66, w: (cw-0.56)/2, h: 0.62, fontSize: 30,
      bold: true, color: TEAL, isTextBox: true, margin: 0 });
    s.addText(pct(p.g), { x: x+0.28+(cw-0.56)/2, y: y+0.66, w: (cw-0.56)/2, h: 0.62,
      fontSize: 24, bold: true, color: UP, align: 'right', isTextBox: true, margin: 0 });
    s.addText('3년 평균 지수', { x: x+0.28, y: y+1.32, w: (cw-0.56)/2, h: 0.26, fontSize: 10,
      color: MUTE, isTextBox: true, margin: 0 });
    s.addText('3년 변화', { x: x+0.28+(cw-0.56)/2, y: y+1.32, w: (cw-0.56)/2, h: 0.26,
      fontSize: 10, color: MUTE, align: 'right', isTextBox: true, margin: 0 });
  });
  s.addNotes('이 여섯 칸이 제안 우선순위입니다. 반대로 내과와 한의원 광고주는 전 도시에서 수요가 줄고 있어 방어 전략이 필요합니다.');
}

/* ══ 10. 상권명 ═══════════════════════════════════════════ */
pres.addSection({ title: '어떻게 쓸 것인가' });
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어떻게 쓸 것인가' });
  s.addText('「서울피부과」를 사는 사람은 없다', { placeholder: 'title' });
  note(s, '광역시명 키워드만 잡으면 같은 도시 수요의 절반 이하만 본다.', 1.4);
  const pairs = [['서울피부과','강남피부과'],['부산피부과','서면피부과'],
                 ['서울치과','강남치과'],['인천치과','부평치과']];
  const rw = (W-2*M-0.3*3)/4;
  pairs.forEach(([a,b],i)=>{
    const x = M + i*(rw+0.3);
    card(s, { x, y: 2.0, w: rw, h: 2.5, fill: MIST, name: `pair-${i}` });
    s.addText(a, { x: x+0.24, y: 2.18, w: rw-0.48, h: 0.3, fontSize: 12.5, color: MUTE,
      isTextBox: true, margin: 0 });
    s.addText(K[a].avg.toFixed(1), { x: x+0.24, y: 2.46, w: rw-0.48, h: 0.46, fontSize: 22,
      bold: true, color: MUTE, isTextBox: true, margin: 0 });
    s.addText('▼', { x: x+0.24, y: 2.98, w: rw-0.48, h: 0.26, fontSize: 11, color: '9FB3AB',
      isTextBox: true, margin: 0 });
    s.addText(b, { x: x+0.24, y: 3.26, w: rw-0.48, h: 0.3, fontSize: 12.5, bold: true,
      color: TEAL, isTextBox: true, margin: 0 });
    s.addText(K[b].avg.toFixed(1), { x: x+0.24, y: 3.54, w: rw-0.48, h: 0.56, fontSize: 32,
      bold: true, color: TEAL, isTextBox: true, margin: 0 });
    s.addText((K[b].avg/K[a].avg).toFixed(1) + '배', { x: x+0.24, y: 4.1, w: rw-0.48, h: 0.3,
      fontSize: 13, bold: true, color: INK, isTextBox: true, margin: 0 });
  });
  card(s, { x: M, y: 4.8, w: (W-2*M-0.3)/2, h: 1.56, fill: 'E3EFE9',
    head: '그래서 할 일',
    body: '광역시명만 잡은 계정에 상권명을 반드시 추가한다.\n강남 · 서면 · 부평 · 수원 — 같은 도시에서 2배 규모의 수요가 거기 있다.',
    name: 'todo' });
  card(s, { x: M+(W-2*M-0.3)/2+0.3, y: 4.8, w: (W-2*M-0.3)/2, h: 1.56, fill: 'FBEDEA',
    head: '단, 「상권으로 이동해서」는 아니다',
    body: '강남피부과도 −18.6%로 서울피부과(−18.2%)와 똑같이 빠졌다.\n수도권은 지역명 검색 자체가 줄고 있다.',
    name: 'caveat' });
  s.addNotes('규모는 상권명이 2배입니다. 다만 서울이 준 이유가 상권으로의 이동은 아니라는 점은 분명히 해야 합니다.');
}

/* ══ 11. 계절 캘린더 ══════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어떻게 쓸 것인가' });
  s.addText('언제 예산을 태울 것인가', { placeholder: 'title' });
  note(s, '월별 3년 평균을 각 진료과의 연평균 100 기준으로 환산했다. 100보다 크면 성수기다.', 1.4);
  const tone = v => v >= 112 ? ['2A78D6','FFFFFF'] : v >= 104 ? ['C6DCF6', INK]
    : v <= 88 ? ['A8332F','FFFFFF'] : v <= 96 ? ['F3D4D2', INK] : [MIST, '44524C'];
  const head = [{ text: '진료과', options: { bold: true, color: MUTE, fontSize: 10.5,
    fill: { color: CREAM } } }].concat(
    Array.from({length:12},(_,i)=>({ text: (i+1)+'월', options: { bold: true, color: MUTE,
      fontSize: 10.5, align: 'center', fill: { color: CREAM } } })));
  const rows = D.deptSeasonal.map(d => [{ text: d.dept, options: { bold: true, fontSize: 12.5,
      color: INK, fill: { color: CREAM } } }].concat(
    d.seasonal.map(v => { const [bg,fg] = tone(v);
      return { text: String(Math.round(v)), options: { fontSize: 11.5, bold: true, color: fg,
        align: 'center', fill: { color: bg } } }; })));
  s.addTable([head, ...rows], { x: M, y: 1.98, w: W-2*M,
    colW: [1.5].concat(Array(12).fill((W-2*M-1.5)/12)), rowH: 0.42,
    border: { type: 'solid', color: CREAM, pt: 1.5 }, valign: 'middle',
    margin: [2, 3, 2, 3], objectName: 'season' });
  const notes = [
    ['미용 (피부과·성형외과)','2~4월 + 7~8월 이중 피크, 11월 바닥(74). 11월은 CPC가 싸고 수요가 없는 달이다.'],
    ['치과·정형외과','3월 단일 피크(치과 123). 신학기·연초 검진 수요와 맞물린다.'],
    ['내과','정반대 겨울형 — 12~1월 성수기(118·120), 6~7월 비수기(84·85).'],
  ];
  let y = 5.52;
  notes.forEach(([h,b],i)=>{
    const x = M + i*((W-2*M-0.3*2)/3 + 0.3), cw = (W-2*M-0.3*2)/3;
    card(s, { x, y, w: cw, h: 1.3, fill: MIST, head: h, body: b, name: `season-${i}` });
  });
  s.addNotes('같은 예산이면 미용 계열은 11월에서 1월 말~3월로 당기는 편이 낫습니다. 내과는 반대입니다.');
}

/* ══ 12. 신뢰도 경고 ══════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어떻게 쓸 것인가' });
  s.addText('이 표에서 믿으면 안 되는 칸', { placeholder: 'title' });
  note(s, '지역명 키워드는 검색량이 작아 병원 한 곳의 이벤트·보도·커뮤니티 글 하나로 월 지수가 몇 배씩 튄다.', 1.4);
  const warns = [
    ['「광주」는 두 지역이 섞인다',
     '광주광역시와 경기 광주시가 혼입된다. 광주안과(132.1)가 인구 두 배인 대구안과(66.5)의 2배로 나오는 것은 '
   + '이 혼입이나 특정 브랜드 검색 때문일 수 있다. 광주 수치는 별도 검증 후 쓰기를 권한다.'],
    ['단발 급등이 평균을 끌어올린 키워드',
     '천안치과(변동계수 78%)·청주치과(69%)는 2025년 7~8월 한 달 급등이 3년 평균을 만든 값이다. '
   + '도수치료는 실손보험 이슈로 2026년 6월 지수가 100까지 튀었다.'],
    ['이 수치가 말해주지 않는 것',
     '검색은 수요의 대리지표일 뿐 실제 내원·매출이 아니다. AI 검색·유튜브·인스타·지도앱으로 옮겨간 몫은 '
   + '이 데이터로 측정할 수 없다. 경쟁 강도·입찰가·전환율도 포함하지 않는다.'],
  ];
  let y = 2.0;
  warns.forEach(([h,b],i)=>{
    card(s, { x: M, y, w: W-2*M, h: 1.38, fill: i===2 ? MIST : 'FFF4EC',
      head: h, body: b, name: `warn-${i}` });
    y += 1.56;
  });
  s.addNotes('클라이언트에게 숫자를 그대로 넘기기 전에 이 세 가지는 반드시 같이 전달해야 합니다.');
}

/* ══ 13. 실행 제안 ════════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: '어떻게 쓸 것인가' });
  s.addText('이 데이터로 할 수 있는 것', { placeholder: 'title' });
  const steps = [
    ['신규 수주 우선순위','규모·성장이 동시에 양수인 여섯 칸을 타깃 리스트로. 대전·대구·광주·울산·부산.'],
    ['방어가 필요한 계정','내과·한의원은 전 도시 하락. 지역명 의존을 낮추고 질환·증상 키워드로 축을 옮긴다.'],
    ['키워드 세트 재설계','광역시명만 잡은 계정에 상권명을 추가한다. 같은 도시에서 2배 규모가 거기 있다.'],
    ['미디어 플랜 캘린더','미용 1월말~4월·7~8월 집중 / 11월 축소. 치과·정형외과 3월. 내과 12~1월.'],
    ['다음 단계','검색광고 키워드도구의 월간검색수·CPC를 붙여 상대지수를 시장 규모(원)로 환산한다.'],
  ];
  const cw = (W-2*M-0.3*2)/3;
  steps.forEach(([h,b],i)=>{
    const col = i % 3, row = Math.floor(i/3);
    const x = M + col*(cw+0.3), y = 1.66 + row*2.4;
    card(s, { x, y, w: cw, h: 2.06, fill: MIST, name: `step-${i}` });
    s.addShape(pres.ShapeType.ellipse, { x: x+0.26, y: y+0.26, w: 0.5, h: 0.5,
      fill: { color: TEAL }, line: { color: TEAL, width: 0 }, objectName: `stepdot-${i}` });
    s.addText(String(i+1), { x: x+0.26, y: y+0.26, w: 0.5, h: 0.5, fontSize: 17, bold: true,
      color: CREAM, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
    s.addText(h, { x: x+0.26, y: y+0.86, w: cw-0.52, h: 0.36, fontSize: 15.5, bold: true,
      color: INK, isTextBox: true, margin: 0 });
    s.addText(b, { x: x+0.26, y: y+1.24, w: cw-0.52, h: 0.66, fontSize: 11.5, color: '44524C',
      isTextBox: true, margin: 0, lineSpacing: 15 });
  });
  s.addNotes('다섯 번째가 다음 과제입니다. 지금은 상대지수라 「얼마짜리 시장인가」를 말할 수 없습니다.');
}

/* ══ 14. 마지막 ═══════════════════════════════════════════ */
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: '어떻게 쓸 것인가' });
  s.addText('마지막으로, 단위', { x: M, y: 1.5, w: 11, h: 0.8, fontSize: 38, bold: true,
    color: CREAM, isTextBox: true, margin: 0 });
  s.addText('이 보고서의 모든 수치는 「월간 검색량(회)」이 아니다', { x: M, y: 2.44, w: 11, h: 0.44,
    fontSize: 19, color: '5CC0A8', isTextBox: true, margin: 0 });
  s.addText(
    '네이버 데이터랩은 절대 검색 횟수를 공개하지 않고 상대 비율만 준다. 따라서 모든 값은\n'
  + '앵커 「서울피부과」의 36개월 평균을 100으로 둔 상대지수다. 지수 200이면 서울피부과의 약 2배라는 뜻이고,\n'
  + '「월 몇 회」로 환산할 수는 없다. 절대 조회수와 입찰가가 필요하면 네이버 검색광고 키워드도구를 따로 붙여야 한다.',
    { x: M, y: 3.1, w: 11.2, h: 1.3, fontSize: 13.5, color: 'B9C7C1', isTextBox: true,
      margin: 0, lineSpacing: 22 });
  const files = [['웹 보고서','인터랙티브 · 호버·필터'],['PDF','A4 25쪽 · 배포용'],
                 ['엑셀','11시트 · 수식 살아 있음'],['이 덱','발표용 14장']];
  files.forEach(([a,b],i)=>{
    const x = M + i*2.9;
    s.addText(a, { x, y: 4.84, w: 2.7, h: 0.32, fontSize: 15, bold: true, color: CREAM,
      isTextBox: true, margin: 0 });
    s.addText(b, { x, y: 5.18, w: 2.7, h: 0.3, fontSize: 11, color: '8D9C96',
      isTextBox: true, margin: 0 });
  });
  s.addText('출처 — 네이버 데이터랩 검색어트렌드 API · 2026-09-09 조회 · 83개 키워드 × 36개월\n'
    + '이 문서는 검색 수요 통계만 다루며, 의료광고법에 따라 치료 효과·전후 비교·최상급 표현을 포함하지 않는다.',
    { x: M, y: 6.0, w: 11.2, h: 0.7, fontSize: 10.5, color: '7D8A84', isTextBox: true,
      margin: 0, lineSpacing: 16 });
  s.addNotes('질문 받겠습니다.');
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');
  await applyTheme(OUT, THEME);
  console.log('deck written:', OUT);
})();
