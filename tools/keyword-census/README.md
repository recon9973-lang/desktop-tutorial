# 병의원 키워드 전수조사 수집기

전국 **지역 × (진료과 · 증상 · 병명)** 조합의 **절대 월간 검색수**를 모은다.

## 왜 검색광고 API인가

데이터랩 검색어트렌드는 요청 안의 최댓값을 100으로 둔 **상대지수**만 준다.
요청이 다르면 값을 비교할 수 없어 수만 개 키워드를 한 자로 재려면 모든 요청에
앵커를 끼우고 사후 보정해야 하고, 그래도 **「월 몇 회」는 끝내 알 수 없다.**
광고 예산을 붙이려면 절대 검색수가 있어야 하므로 검색광고 키워드도구가 본선이고,
데이터랩은 상위 키워드의 추이·계절성을 덧입히는 2차 수집에 쓴다.

## 파일

| 파일 | 역할 |
|---|---|
| `taxonomy.py` | 지역·진료과·증상·병명 축 정의, 조합 생성, 규모 계산 |
| `collect.py` | 검색광고 키워드도구 수집기 (체크포인트·백오프·SQLite) |

## 실행

```bash
# manage.searchad.naver.com → 도구 → API 사용 관리 에서 발급
export NAVER_AD_API_KEY=...
export NAVER_AD_SECRET=...
export NAVER_AD_CUSTOMER=...

python3 taxonomy.py                         # 조합 규모 확인
python3 collect.py "1단계 · 시도"             # 1,887조합 · 378배치 · 약 11분
python3 collect.py "2단계 · 7대도시 자치구"
python3 collect.py "3단계 · 주요 상권"
```

중단돼도 `census.db`의 체크포인트에서 이어서 돈다.

## 실행 전 반드시 할 일

`collect.py`의 **`SPEC` 블록 한 곳**을 공식 문서와 대조할 것.
엔드포인트 경로와 응답 필드명은 자동 확인에 실패했다 — 공식 스펙 사이트가
JavaScript 렌더링 SPA이고 개발자 문서 도메인은 이 환경에서 접근이 막혀 있다.

**검증된 것** (naver/searchad-apidoc 공식 샘플에서 직접 확인)

- 기준 주소 `https://api.searchad.naver.com`
- 서명 `base64(HMAC-SHA256("{timestamp}.{method}.{uri}", secret_key))`
- 헤더 `X-Timestamp` · `X-API-KEY` · `X-Customer` · `X-Signature`
- 재시도 대상 에러코드 `1014`(최대 허용개수 초과) · `1016`(Too many connections)

## 씨앗 데이터 주의

`taxonomy.py`의 시군구·상권·증상·병명 목록은 **코드 동작 확인용 씨앗이지 전국 전수가 아니다.**

- 지역: 행정안전부 행정표준코드에서 법정동·행정동 목록을 받아 교체할 것
- 증상·병명: 각 40개는 출발점이다. 1단계 수집 결과의 연관키워드를 역으로 읽어 넓히는 것이 가장 빠르다

## 설계 문서

`docs/reports/naver-hospital-keywords/census.html` — 규모 산정, 2단 수집 구조,
AI 검색(AEO·GEO) 연결, 파일럿 검증 결과.
