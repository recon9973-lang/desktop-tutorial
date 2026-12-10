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
        r['level'] = '시도' if r['region'] in TX.SIDO else '시군구'
        r['parent'] = r['region'] if r['level'] == '시도' else PARENT.get(r['region'])
    return rows

def pack(rows, n=None, key=lambda r: -r['total']):
    s = sorted(rows, key=key)
    if n: s = s[:n]
    return [{'k': r['keyword'], 'r': r['region'], 'a': r['axis'], 't': r['term'],
             'v': r['total'], 'pc': r['pc'], 'mo': r['mobile'], 'c': r['comp']} for r in s]

def main(src, out):
    rows = load(src)
    sido = [r for r in rows if r['level'] == '시도']
    sgg  = [r for r in rows if r['level'] == '시군구']
    T = sum(r['total'] for r in rows)

    D = {'meta': {
            'n': len(rows), 'total': T,
            'n_sido': len(sido), 'n_sgg': len(sgg),
            'regions_sido': len(TX.SIDO), 'regions_sgg': len(PARENT),
            'terms': {k: len(v) for k, v in TX.AXES.items()},
            'fetched': rows[0]['fetched_at'] if rows else None,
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

    json.dump(D, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    m = D['meta']
    print(f"{m['n']:,}개 키워드 · 월 {m['total']:,}회 → {out}")
    for a in D['axis']:
        print(f"  {a['name']:4s} {a['n']:6,}개  {a['share']:5.1f}%  월1000회이상 {a['ge1000']:4,}개")

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'census-raw.csv',
         sys.argv[2] if len(sys.argv) > 2 else 'census-full.json')
