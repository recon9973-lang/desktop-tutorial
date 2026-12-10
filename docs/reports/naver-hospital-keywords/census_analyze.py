# -*- coding: utf-8 -*-
"""전수조사 CSV → 보고서용 집계(JSON).

입력  census-raw.csv   (검색광고 키워드도구 실측 · 월간 절대 검색수)
출력  census-full.json

지역 목록은 tools/keyword-census/taxonomy.py 를 그대로 import 한다.
227곳 목록을 여기 다시 적으면 둘이 어긋난다.
"""
import csv, json, sys, os, statistics as st
from collections import defaultdict, Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../tools/keyword-census'))
import taxonomy as TX

# 시군구 키워드 → 상위 시도. taxonomy 의 접두 규칙(중복 이름만 접두)을 되돌린다.
PARENT = {}
_cnt = Counter(g for v in TX.SIGUNGU.values() for g in v)
for sido, gus in TX.SIGUNGU.items():
    for g in gus:
        PARENT[sido + g if (_cnt[g] > 1 or g in TX.SIDO) else g] = sido

# 읍면동 이름 목록. 수집 때 쓴 것과 같은 파일을 읽는다 — 목록이 어긋나면 분류가 틀어진다.
_EMD_PATH = os.path.join(HERE, '../../../tools/keyword-census/emd.json')
EMD = json.load(open(_EMD_PATH, encoding='utf-8')) if os.path.exists(_EMD_PATH) else {
    'names': [], 'dup_counts': {}, 'n': 0, 'duplicated_names': 0, 'emd_units': 0, 'source': None}
EMD_NAMES = set(EMD['names'])
EMD_DUP = EMD.get('dup_counts', {})

# 2025 주민등록 인구(만명). 1인당 비교용 — 추정이 아니라 비교 분모로만 쓴다.
POP_SIDO = {'서울':932,'부산':327,'대구':237,'인천':300,'광주':141,'대전':144,'울산':110,
            '세종':39,'제주':67,'경기':1365,'강원':152,'충북':159,'충남':213,'전북':175,
            '전남':179,'경북':254,'경남':324}

def load(path):
    rows = list(csv.DictReader(open(path, encoding='utf-8')))
    for r in rows:
        for k in ('pc', 'mobile', 'total'):
            r[k] = int(r[k] or 0)
        r['bid_mobile'] = int(r['bid_mobile']) if r.get('bid_mobile') else None
        # 세 단계. 읍면동이 들어온 뒤로 '시도 아니면 시군구' 이분법은 못 쓴다.
        # EMD 이름 목록은 build_emd.py 가 시도·시군구 이름을 이미 뺐으므로 겹치지 않는다.
        reg = r['region']
        r['level'] = ('시도' if reg in TX.SIDO else
                      '시군구' if reg in PARENT else
                      '읍면동' if reg in EMD_NAMES else '미분류')
        r['parent'] = reg if r['level'] == '시도' else PARENT.get(reg)
    bad = sorted({r['region'] for r in rows if r['level'] == '미분류'})
    if bad:
        raise SystemExit(f'분류 못 한 지역명 {len(bad)}개: {bad[:10]} — '
                         'emd.json 이 수집 때와 다르다. build_emd.py 를 다시 돌려라.')
    return rows

def pack(rows, n=None, key=lambda r: -r['total']):
    s = sorted(rows, key=key)
    if n: s = s[:n]
    return [{'k': r['keyword'], 'r': r['region'], 'a': r['axis'], 't': r['term'],
             'v': r['total'], 'pc': r['pc'], 'mo': r['mobile'], 'c': r['comp']} for r in s]

def main(src, out):
    allrows = load(src)
    sido = [r for r in allrows if r['level'] == '시도']
    sgg  = [r for r in allrows if r['level'] == '시군구']
    emd  = [r for r in allrows if r['level'] == '읍면동']
    # 아래 집계는 전부 「시도+시군구」 묶음이다. 이 묶음만 111개 용어를 다 쟀다.
    # 읍면동은 진료과만 쟀으니 한 통에 섞으면 축 비중(진료과 86%)이 거짓이 된다.
    # 읍면동은 D['levels'] · D['emd'] 로 따로 낸다 — 거기서는 진료과끼리만 견준다.
    rows = sido + sgg
    T = sum(r['total'] for r in rows)

    D = {'meta': {
            'n': len(rows), 'total': T,
            'n_sido': len(sido), 'n_sgg': len(sgg),
            'regions_sido': len(TX.SIDO), 'regions_sgg': len(PARENT),
            'terms': {k: len(v) for k, v in TX.AXES.items()},
            'fetched': rows[0]['fetched_at'] if rows else None,
            # 읍면동까지 더한 전체. 한 줄이 한 키워드이므로 겹쳐 세는 일은 없다.
            'n_all': len(allrows), 'total_all': sum(r['total'] for r in allrows),
            'regions_emd': len(EMD_NAMES), 'emd_units': EMD.get('emd_units'),
            'emd_dup_names': EMD.get('duplicated_names'), 'emd_src': EMD.get('source'),
            'src': '네이버 검색광고 키워드도구 (monthlyPcQcCnt + monthlyMobileQcCnt)'}}

    # ── 축별 ──
    D['axis'] = []
    for ax in ('진료과', '증상', '병명'):
        s = [r for r in rows if r['axis'] == ax]
        v = [r['total'] for r in s]
        D['axis'].append({'name': ax, 'n': len(s), 'sum': sum(v),
                          'share': sum(v) / T * 100, 'median': st.median(v),
                          'ge100': sum(1 for x in v if x >= 100),
                          'ge1000': sum(1 for x in v if x >= 1000)})

    # ── 핵심: 시도 이름 vs 그 안의 시군구 이름 ──
    # 「경기피부과」와 「수원피부과+안산피부과+…」 중 수요가 어디 있는가.
    bysido = defaultdict(int); bysgg = defaultdict(int)
    for r in sido: bysido[r['region']] += r['total']
    for r in sgg:
        if r['parent']: bysgg[r['parent']] += r['total']
    D['sido_vs_sgg'] = []
    for s in TX.SIDO:
        a, b = bysido.get(s, 0), bysgg.get(s, 0)
        D['sido_vs_sgg'].append({
            'sido': s, 'sido_kw': a, 'sgg_kw': b, 'total': a + b,
            'sgg_ratio': (b / (a + b) * 100) if (a + b) else 0,
            'pop': POP_SIDO.get(s),
            'per10k': (a + b) / POP_SIDO[s] if POP_SIDO.get(s) else None,
            'sido_per10k': a / POP_SIDO[s] if POP_SIDO.get(s) else None})
    D['sido_vs_sgg'].sort(key=lambda x: -x['total'])

    # ── 진료과 ──
    dep = defaultdict(lambda: {'sum': 0, 'n': 0, 'top': []})
    for r in rows:
        if r['axis'] == '진료과':
            dep[r['term']]['sum'] += r['total']; dep[r['term']]['n'] += 1
    D['depts'] = sorted(({'name': k, 'sum': v['sum'], 'n': v['n'],
                          'share': v['sum'] / sum(x['sum'] for x in dep.values()) * 100,
                          'top': pack([r for r in rows if r['axis']=='진료과' and r['term']==k], 3)}
                         for k, v in dep.items()), key=lambda x: -x['sum'])

    # ── 도시 순위 (시군구 키워드 합산) ──
    city = defaultdict(int)
    for r in sgg: city[r['region']] += r['total']
    D['cities'] = [{'name': k, 'sum': v, 'parent': PARENT.get(k)}
                   for k, v in sorted(city.items(), key=lambda x: -x[1])]

    # ── 롱테일 집중도 ──
    v = sorted((r['total'] for r in rows), reverse=True)
    cum = 0; marks = {}
    for i, x in enumerate(v, 1):
        cum += x
        for p in (50, 80, 90):
            if p not in marks and cum >= T * p / 100:
                marks[p] = {'n': i, 'share_of_kw': i / len(v) * 100}
    # 누적 곡선 — 막대가 아니라 선으로 보여 주려고 60점으로 솎는다.
    # 앞쪽이 가파르므로 등간격이 아니라 로그 간격으로 뽑는다.
    import math
    n = len(v)
    idx = sorted({1, n} | {int(round(10 ** (math.log10(n) * i / 59))) for i in range(60)})
    idx = [i for i in idx if 1 <= i <= n]
    run, curve, j = 0, [], 0
    for i, x in enumerate(v, 1):
        run += x
        if j < len(idx) and i == idx[j]:
            curve.append({'n': i, 'kw_pct': i / n * 100, 'vol_pct': run / T * 100})
            j += 1
    D['longtail'] = {'marks': marks, 'curve': curve,
                     'zero_like': sum(1 for x in v if x <= 10),
                     'ge1000': sum(1 for x in v if x >= 1000)}

    # ── 경쟁도 ──
    comp = Counter(r['comp'] for r in rows if r['total'] >= 100)
    D['comp'] = {'base': sum(comp.values()), 'dist': dict(comp)}

    # ── PC/모바일 ──
    big = [r for r in rows if r['total'] >= 1000 and r['pc'] > 0]
    D['device'] = {
        'pc_share_all': sum(r['pc'] for r in rows) / T * 100,
        'median_mobile_x': st.median(r['mobile'] / r['pc'] for r in big) if big else None,
        'n_big': len(big),
        'pc_heavy': pack([r for r in big if r['pc'] / r['total'] > .5], 12,
                         key=lambda r: -r['pc'] / r['total'])}

    # ── 상위 목록 ──
    D['top'] = {
        'all': pack(rows, 40),
        '진료과': pack([r for r in rows if r['axis'] == '진료과'], 25),
        '증상': pack([r for r in rows if r['axis'] == '증상'], 25),
        '병명': pack([r for r in rows if r['axis'] == '병명'], 25)}

    # ── 세 단계를 한 기준으로: 진료과 검색만 ──
    # 읍면동에는 증상·병명을 붙이지 않았다(4단계 실측에서 둘이 14%뿐이었으므로).
    # 그래서 세 칸을 견주려면 세 칸 모두에서 잰 진료과만 써야 공평하다.
    dep_all = [r for r in allrows if r['axis'] == '진료과']
    TD = sum(r['total'] for r in dep_all)
    nreg = {'시도': len(TX.SIDO), '시군구': len(PARENT), '읍면동': len(EMD_NAMES)}
    D['levels'] = {'total': TD, 'rows': []}
    for lv in ('시도', '시군구', '읍면동'):
        g = [r for r in dep_all if r['level'] == lv]
        v = sum(r['total'] for r in g)
        D['levels']['rows'].append({
            'name': lv, 'n': len(g), 'sum': v, 'share': v / TD * 100 if TD else 0,
            'regions': nreg[lv], 'per_region': v / nreg[lv] if nreg[lv] else None})

    # ── 읍면동 ──
    if emd:
        ev = sorted((r['total'] for r in emd), reverse=True)
        ES = sum(ev)
        reg = defaultdict(int)
        for r in emd: reg[r['region']] += r['total']
        ranked = sorted(reg.items(), key=lambda x: -x[1])
        # 시군구 1곳당 진료과 검색량 — 「동네 하나는 작다」를 수치로 말하려고 쓴다
        sgg_dep = defaultdict(int)
        for r in sgg:
            if r['axis'] == '진료과': sgg_dep[r['region']] += r['total']
        sgg_med = st.median(sgg_dep.values()) if sgg_dep else 0
        dsum = sum(x for k, x in reg.items() if k in EMD_DUP)
        edep = defaultdict(int)
        for r in emd: edep[r['term']] += r['total']
        D['emd'] = {
            'n': len(emd), 'sum': ES,
            'share': next(x['share'] for x in D['levels']['rows'] if x['name'] == '읍면동'),
            'regions': len(EMD_NAMES), 'live': sum(1 for x in reg.values() if x > 0),
            'median': st.median(ev), 'le10': sum(1 for x in ev if x <= 10),
            'ge1000': sum(1 for x in ev if x >= 1000),
            'ge100': sum(1 for x in ev if x >= 100),
            # 시군구와 맞세운다 (양쪽 모두 진료과만)
            'vs_sgg': {'emd': ES, 'sgg': sum(sgg_dep.values()),
                       'emd_per': ES / len(EMD_NAMES) if EMD_NAMES else None,
                       'sgg_per': sum(sgg_dep.values()) / len(sgg_dep) if sgg_dep else None,
                       'sgg_median': sgg_med,
                       'beat_median': sum(1 for x in reg.values() if x > sgg_med)},
            # 같은 이름이 여러 곳인 것 — 한 숫자로 합쳐지므로 반드시 밝힌다
            'dup': {'names': EMD.get('duplicated_names'), 'sum': dsum,
                    'share': dsum / ES * 100 if ES else 0,
                    'in_top20': sum(1 for k, _ in ranked[:20] if k in EMD_DUP),
                    'sample': EMD.get('dup_sample', {})},
            'top': [{'name': k, 'sum': v, 'dup': EMD_DUP.get(k)} for k, v in ranked[:30]],
            'top_kw': pack(emd, 15),
            'depts': [{'name': k, 'sum': v, 'share': v / ES * 100}
                      for k, v in sorted(edep.items(), key=lambda x: -x[1])],
        }

    json.dump(D, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    m = D['meta']
    print(f"{m['n']:,}개 키워드 · 월 {m['total']:,}회 → {out}")
    for a in D['axis']:
        print(f"  {a['name']:4s} {a['n']:6,}개  {a['share']:5.1f}%  월1000회이상 {a['ge1000']:4,}개")
    print(f"진료과만 세 단계 (월 {D['levels']['total']:,}회):")
    for l in D['levels']['rows']:
        print(f"  {l['name']:4s} {l['n']:7,}개  {l['share']:5.1f}%  "
              f"{l['regions']:5,}곳  1곳당 {l['per_region']:,.0f}회")
    if D.get('emd'):
        e = D['emd']
        print(f"읍면동: 월 {e['sum']:,}회 · 월10회이하 {e['le10']:,}개"
              f"({e['le10']/e['n']*100:.1f}%) · 월1000회이상 {e['ge1000']:,}개 · "
              f"합쳐진 이름 {e['dup']['names']}개가 {e['dup']['share']:.1f}%")

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'census-raw.csv',
         sys.argv[2] if len(sys.argv) > 2 else 'census-full.json')
