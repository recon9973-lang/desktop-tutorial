# 병의원 키워드 전수조사 수집기

전국 **지역 × (진료과 · 증상 · 병명)** 조합의 **절대 월간 검색수**와 **입찰가**를 모은다.

## 인증·호출은 새로 쓰지 않았다

`venom-wordpress/preview/lib/naver-searchad.js` — 저장소에서 이미 운영 중인
검색광고 연동 **단일 소스**를 `require`해서 쓴다. HMAC 서명, `/keywordstool`,
`hintKeywords` 5개 제한과 공백 제거(11001 오류 회피), `"< 10"` 환산이 전부 거기 있다.
이 저장소는 같은 호출이 세 벌로 중복됐던 것을 한 곳으로 통합한 이력이 있어 다시 늘리지 않는다.

그 모듈 덕분에 공식 스펙 문서(SPA 렌더링 + 도메인 차단으로 열리지 않음)를
볼 필요가 없어졌다. 추측으로 남긴 항목이 없다.

## 왜 검색광고 API인가

데이터랩 검색어트렌드는 요청 안의 최댓값을 100으로 둔 **상대지수**만 준다.
요청이 다르면 값을 비교할 수 없고, 앵커로 보정해도 **「월 몇 회」는 끝내 알 수 없다.**
광고 예산을 붙이려면 절대 검색수가 있어야 하므로 키워드도구가 본선이고,
데이터랩은 상위 키워드의 추이·계절성을 덧입히는 2차 수집에 쓴다.

## 파일

| 파일 | 역할 |
|---|---|
| `taxonomy.py` | 지역·진료과·증상·병명 축 정의, 조합 생성, 규모 계산 → `taxonomy.json` |
| `collect.cjs` | 수집기 — 배치·레이트리밋·백오프·체크포인트·SQLite 저장 |

## 실행

```bash
# 기존 프로젝트와 같은 이름의 환경변수를 읽는다 (구 이름도 허용)
export NAVER_AD_API_KEY=...        # 또는 NAVER_ACCESS_LICENSE
export NAVER_AD_SECRET=...         # 또는 NAVER_SECRET_KEY
export NAVER_AD_CUSTOMER_ID=...    # 또는 NAVER_CUSTOMER_ID

python3 taxonomy.py                        # 조합 생성 + 규모 확인
node collect.cjs "1단계 · 시도"              # 1,887조합 · 378배치
node collect.cjs "2단계 · 7대도시 자치구"
node collect.cjs --bids --top 2000         # 상위 2,000개 입찰가 보강
node collect.cjs --stats                   # 축별 분포 · 검색수 0 비율 · 상위 20
```

중단돼도 `census.db`의 체크포인트에서 이어서 돈다. 같은 단계를 다시 돌리면 0회 호출로 끝난다.

## 검증

API를 때리지 않고 모듈을 스텁으로 갈아끼워 전 구간을 확인했다.

- 1단계 1,887조합 → **정확히 378회 호출** (배치 5 상한 준수)
- 키워드 공백 제거 확인 (네이버 11001 오류 회피)
- 응답에 섞여 오는 **연관키워드 확장분 폐기** — 1,887행만 저장
- 재실행 시 **0회 호출** (체크포인트 재개)
- `--stats` 집계 정상

## 씨앗 데이터 주의

`taxonomy.py`의 시군구·상권·증상·병명 목록은 **코드 동작 확인용 씨앗이지 전국 전수가 아니다.**

- 지역: 행정안전부 행정표준코드에서 법정동·행정동 목록을 받아 교체할 것
- 증상·병명: 각 40개는 출발점이다. 1단계 결과의 연관키워드를 역으로 읽어 넓히는 것이 가장 빠르다

## 설계 문서

`docs/reports/naver-hospital-keywords/census.html` — 규모 산정, 2단 수집 구조,
AI 검색(AEO·GEO) 연결, 파일럿 검증 결과.

---

## 키(검색광고 API) 를 어디에 넣는가

키 값은 **이 저장소의 코드·문서·커밋에 절대 넣지 않는다.** 아래 두 자리 중 하나에만 둔다.

### A. GitHub Secrets — 수집을 Actions 에서 돌릴 때 (권장)

`Settings → Secrets and variables → Actions → New repository secret` 에서 셋을 등록한다.

| Secret 이름 | 네이버 검색광고 화면의 항목 |
|---|---|
| `NAVER_AD_API_KEY` | 액세스라이선스 |
| `NAVER_AD_SECRET` | 비밀키 |
| `NAVER_AD_CUSTOMER_ID` | CUSTOMER_ID |

> 발급: 네이버 검색광고 → 도구 → **API 사용관리**.

등록 후 `Actions → Keyword census (SearchAd) → Run workflow` 로 단계를 골라 실행한다.
결과는 `docs/reports/naver-hospital-keywords/census-raw.csv` 로 커밋된다.

### B. 로컬 `.env` — 본인 PC 에서 직접 돌릴 때

저장소 루트 `.env` 또는 `venom-wordpress/preview/.env` 에 적는다.
둘 다 루트 `.gitignore` 가 막고 있어 커밋되지 않는다.

```
NAVER_AD_API_KEY=발급받은_액세스라이선스
NAVER_AD_SECRET=발급받은_비밀키
NAVER_AD_CUSTOMER_ID=발급받은_CUSTOMER_ID
```

```bash
cd tools/keyword-census
python3 taxonomy.py
node --env-file=../../.env collect.cjs "1단계 · 시도"   # node 22.5+ 필요
node --env-file=../../.env collect.cjs --stats
node collect.cjs --export census.csv
```

`node:sqlite` 를 쓰므로 **node 22.5 이상**이어야 한다(20 에서는 바로 깨진다).

### 쓰면 안 되는 자리

- **클라우드 세션 환경변수** — 평문으로 저장되고 승인창에 값이 그대로 보인다.
- **채팅에 붙여넣기** — 대화 기록에 남는다.
- 검색광고 API 는 요청마다 비밀키로 **HMAC-SHA256 서명**을 만들기 때문에,
  헤더에 토큰만 끼워 넣는 방식(에이전트 프록시의 자격증명 주입)으로는 호출되지 않는다.
