# -*- coding: utf-8 -*-
"""전수조사 수집기 — 네이버 검색광고 키워드도구(절대 검색량) 기준.

왜 데이터랩이 아니라 검색광고 API인가
  데이터랩 검색어트렌드는 요청 안의 최댓값을 100으로 둔 '상대지수'만 준다.
  요청이 다르면 값을 비교할 수 없어 수만 개 키워드를 한 자로 재려면
  앵커를 끼워 넣는 보정이 필요하고, 그래도 절대 검색량은 끝내 알 수 없다.
  전수조사의 1차 지표는 '월간 검색수(회)'여야 하므로 검색광고 API가 본선이다.
  데이터랩은 상위 키워드의 '추이·계절성'을 덧입히는 2차 수집에 쓴다.

인증 (naver/searchad-apidoc 공식 샘플에서 확인)
  서명 = base64( HMAC-SHA256( "{timestamp}.{method}.{uri}", secret_key ) )
  헤더 = X-Timestamp / X-API-KEY / X-Customer / X-Signature
  BASE = https://api.searchad.naver.com

※ 엔드포인트 경로와 응답 필드명은 공식 문서가 SPA로 렌더링돼 자동 확인이
  불가능했다. 아래 SPEC 블록은 실행 전 공식 문서와 1회 대조할 것.
"""
import base64, hashlib, hmac, json, os, sqlite3, sys, time
import urllib.parse, urllib.request

# ── 실행 전 대조가 필요한 유일한 블록 ──────────────────────
SPEC = {
    'uri': '/keywordstool',
    'hint_param': 'hintKeywords',
    'max_hints_per_call': 5,          # 요청당 입력 키워드 수
    'list_field': 'keywordList',
    'fields': {                        # 응답 필드 → 저장 컬럼
        'relKeyword': 'keyword',
        'monthlyPcQcCnt': 'pc',
        'monthlyMobileQcCnt': 'mobile',
        'compIdx': 'comp',             # 낮음/중간/높음
        'plAvgDepth': 'ad_depth',      # 월평균 노출 광고수
        'monthlyAvePcCtr': 'pc_ctr',
        'monthlyAveMobileCtr': 'mo_ctr',
    },
}
BASE = 'https://api.searchad.naver.com'
RETRY_CODES = {1014, 1016}   # 최대 허용개수 초과 / Too many connections

def sign(ts, method, uri, secret):
    msg = f'{ts}.{method}.{uri}'
    return base64.b64encode(hmac.new(secret.encode(), msg.encode(), hashlib.sha256).digest()).decode()

def headers(method, uri, key, secret, customer):
    ts = str(round(time.time() * 1000))
    return {'Content-Type': 'application/json; charset=UTF-8', 'X-Timestamp': ts,
            'X-API-KEY': key, 'X-Customer': str(customer),
            'X-Signature': sign(ts, method, uri, secret)}

def to_int(v):
    """검색수가 적으면 '< 10' 같은 문자열이 온다. 숫자가 아니면 보수적으로 5로 센다."""
    if isinstance(v, int): return v
    s = str(v).strip().replace(',', '')
    if s.startswith('<'):
        try: return max(0, int(s.lstrip('< ')) // 2)
        except ValueError: return 5
    try: return int(s)
    except ValueError: return 0

def db_open(path):
    c = sqlite3.connect(path)
    c.executescript('''
      CREATE TABLE IF NOT EXISTS kw(
        keyword TEXT PRIMARY KEY, region TEXT, axis TEXT, term TEXT,
        pc INTEGER, mobile INTEGER, total INTEGER, comp TEXT, ad_depth REAL,
        pc_ctr REAL, mo_ctr REAL, fetched_at TEXT);
      CREATE TABLE IF NOT EXISTS done(batch TEXT PRIMARY KEY, at TEXT);
      CREATE INDEX IF NOT EXISTS kw_total ON kw(total DESC);
      CREATE INDEX IF NOT EXISTS kw_axis ON kw(axis, region);''')
    return c

def fetch(hints, key, secret, customer, timeout=20):
    uri = SPEC['uri']
    q = urllib.parse.urlencode({SPEC['hint_param']: ','.join(h.replace(' ', '') for h in hints),
                                'showDetail': '1'})
    req = urllib.request.Request(f'{BASE}{uri}?{q}',
                                 headers=headers('GET', uri, key, secret, customer))
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())

def run(targets, dbpath, key, secret, customer, qps=0.6, max_retry=5):
    """targets: [(keyword, region, axis, term)] — 체크포인트가 있어 중단 후 재개된다."""
    db = db_open(dbpath)
    done = {r[0] for r in db.execute('SELECT batch FROM done')}
    n = SPEC['max_hints_per_call']
    batches = [targets[i:i+n] for i in range(0, len(targets), n)]
    todo = [b for b in batches if b[0][0] not in done]
    print(f'전체 {len(batches):,}배치 · 남은 {len(todo):,}배치', file=sys.stderr)

    for i, batch in enumerate(todo, 1):
        hints = [t[0] for t in batch]
        meta = {t[0].replace(' ', ''): t for t in batch}
        delay, body = 1.0, None
        for attempt in range(max_retry):
            try:
                body = fetch(hints, key, secret, customer); break
            except urllib.error.HTTPError as e:
                raw = e.read().decode('utf-8', 'replace')
                try: code = json.loads(raw).get('code')
                except Exception: code = None
                if e.code in (429, 500, 502, 503) or code in RETRY_CODES:
                    time.sleep(delay); delay = min(delay * 2, 60); continue
                print(f'  [중단] HTTP {e.code} {raw[:200]}', file=sys.stderr); return
            except Exception as ex:
                time.sleep(delay); delay = min(delay * 2, 60)
                if attempt == max_retry - 1:
                    print(f'  [건너뜀] {hints} {ex}', file=sys.stderr)
        if body is None: continue

        rows, F = [], SPEC['fields']
        for item in body.get(SPEC['list_field'], []):
            kw = str(item.get('relKeyword', '')).replace(' ', '')
            if kw not in meta: continue          # 연관키워드 확장분은 버린다
            _, region, axis, term = meta[kw]
            pc, mo = to_int(item.get('monthlyPcQcCnt')), to_int(item.get('monthlyMobileQcCnt'))
            rows.append((kw, region, axis, term, pc, mo, pc + mo,
                         item.get('compIdx'), item.get('plAvgDepth'),
                         item.get('monthlyAvePcCtr'), item.get('monthlyAveMobileCtr'),
                         time.strftime('%Y-%m-%d')))
        db.executemany('INSERT OR REPLACE INTO kw VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', rows)
        db.execute('INSERT OR REPLACE INTO done VALUES(?,?)',
                   (batch[0][0], time.strftime('%Y-%m-%dT%H:%M:%S')))
        db.commit()
        if i % 50 == 0 or i == len(todo):
            print(f'  {i:,}/{len(todo):,} · 누적 {db.execute("SELECT COUNT(*) FROM kw").fetchone()[0]:,}행',
                  file=sys.stderr)
        time.sleep(1 / qps)
    db.close()

if __name__ == '__main__':
    import taxonomy as T
    key, secret, cust = (os.environ.get(k) for k in ('NAVER_AD_API_KEY','NAVER_AD_SECRET','NAVER_AD_CUSTOMER'))
    if not all([key, secret, cust]):
        print('환경변수 NAVER_AD_API_KEY / NAVER_AD_SECRET / NAVER_AD_CUSTOMER 가 필요하다.\n'
              '발급: manage.searchad.naver.com → 도구 → API 사용 관리', file=sys.stderr)
        sys.exit(2)
    level = sys.argv[1] if len(sys.argv) > 1 else '1단계 · 시도'
    regions = T.LEVELS[level]
    targets = [(r + t, r, axis, t) for axis, terms in T.AXES.items()
               for r in regions for t in terms]
    run(targets, 'census.db', key, secret, cust)
