# -*- coding: utf-8 -*-
"""읍면동(법정동) 이름 목록을 만든다 → emd.json

출처
  공공데이터포털 「법정동코드 전체자료」 (data.go.kr/data/15123287).
  수집 컨테이너에서 data.go.kr 이 프록시에 막혀 있어, 같은 자료를 묶어 배포하는
  npm 패키지 `cronozen-region-codes@0.1.0` 의 src/data/legal-dong.json 에서 받았다.
  (code, sido, sigungu, umd, isActive — 10자리 법정동코드)

추리는 규칙 — 왜 이렇게 했는지
  1) isActive 만. 폐지된 동 이름은 검색되지 않는다.
  2) 코드 뒤 2자리(리 코드)가 '00' 인 것만. 그게 읍면동 단위다.
     나머지는 리(里) 단위이고, 리 이름으로 병원을 찾지는 않는다.
  3) 「원대동3가」처럼 뒤에 숫자+가 가 붙은 것은 떼서 「원대동」으로 합친다.
     실제로 「원대동3가피부과」로 검색하지 않는다.
  4) 이미 잰 지명(시도 17 + 시군구)은 뺀다. 두 번 세면 안 된다.
  5) 맨 이름만 쓴다. 같은 이름이 여러 시군구에 있어도 앞에 상위 지명을 붙이지
     않는다 — 「정자동피부과」로 검색하지 「성남정자동피부과」로 검색하지 않기
     때문이다. 그 대신 같은 이름의 여러 곳이 한 숫자로 합쳐진다(보고서에 명시).

쓰는 법
  python3 build_emd.py <legal-dong.json 경로>
"""
import json, re, sys, collections, datetime
import taxonomy as t

SRC_NOTE = ('공공데이터포털 법정동코드 전체자료 (data.go.kr/data/15123287) — '
            'npm cronozen-region-codes@0.1.0 에 묶여 배포된 사본에서 추출')

def base(name: str) -> str:
    return re.sub(r'\d+가$', '', name)

def build(rows):
    emd = [r for r in rows
           if r.get('isActive') and r['code'][-2:] == '00' and (r.get('umd') or '').strip()]
    names = collections.Counter(base(r['umd']) for r in emd)
    already = set(t.SIDO) | set(t.sigungu_flat()) | {g for v in t.SIGUNGU.values() for g in v}
    cand = sorted(n for n in names if n not in already and len(n) >= 2)
    # 같은 이름이 몇 곳에 있는지 — 보고서에서 「합쳐진 이름」을 설명할 때 쓴다
    places = collections.defaultdict(list)
    for r in emd:
        b = base(r['umd'])
        if b in set(cand):
            places[b].append(f"{r['sido']} {r['sigungu']}")
    dup = {n: sorted(set(v)) for n, v in places.items() if len(set(v)) > 1}
    return cand, dup, len(emd)

if __name__ == '__main__':
    src = sys.argv[1]
    rows = json.load(open(src, encoding='utf-8'))
    cand, dup, n_emd = build(rows)
    out = {
        'built': datetime.date.today().isoformat(),
        'source': SRC_NOTE,
        'emd_units': n_emd,
        'n': len(cand),
        'duplicated_names': len(dup),
        'names': cand,
        # 이름 → 몇 곳인지. 보고서가 상위 동네 표에 「여러 곳 합계」를 표시할 때 읽는다.
        'dup_counts': {n: len(v) for n, v in sorted(dup.items())},
        'dup_sample': {k: dup[k] for k in sorted(dup, key=lambda x: -len(dup[x]))[:20]},
    }
    json.dump(out, open('emd.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'emd.json · 읍면동 단위 {n_emd:,} → 쓸 이름 {len(cand):,}개 '
          f'(같은 이름이 여러 곳인 것 {len(dup):,}개)')
