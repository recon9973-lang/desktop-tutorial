<!-- 가지: claude/naver-search-hospital-keywords-h8tp18 -->
# RESUME — 다음 세션 이어가기 (2026-12-10 · s21 마감 · 네이버 키워드 방)

> 이 방의 인계다. 상세는 `docs/session-logs/2026-12-10-s21.md`.
> 현황 `PROJECT_STATE.md`, 지도 `핵심두뇌_MASTER.md`.
>
> **주의** — main 은 인계를 방마다 `RESUME-<방>.md` 로 가른다(main 의 `RESUME.md` 참조).
> 이 가지는 그 규약 이전 판이라 훅이 `RESUME.md` 만 읽는다. **이 가지를 main 에 통째로
> 머지하지 말 것** — main 의 인계 안내판을 덮어쓴다. 지금까지도 좁은 가지로만 머지했다.

## 지금까지 (핵심만)

**끝났다.** 「지역+과 검색량 추이」에서 시작해 **전국 전수조사까지** 갔고 보고서를 냈다.

- **27,084개 키워드 / 월 3,274,780회 실측** (227개 시군구 + 17개 시도 × 111개 용어).
  네이버 검색광고 키워드도구 실값이다. 상대지수 아님.
- **보고서**: https://claude.ai/artifact/7vbBSnN9G8CvPn6MatMYEf (Version 2)
  소스 `docs/reports/naver-hospital-keywords/census-report.{tpl.,}html` · `302bf42`
- **원본 데이터**: `census-raw.csv` (27,084행 1.9MB) — **main 에도 있다** (`17299fb`).
- 수집은 **GitHub Actions 가 키 경계**다. `.github/workflows/keyword-census.yml` (main).
  Secret 3종(`NAVER_AD_API_KEY`/`_SECRET`/`_CUSTOMER_ID`)은 사장님이 직접 등록하셨고
  **세션은 값을 본 적이 없다.** 앞으로도 채팅으로 키를 받지 않는다.

핵심 수치 넷: 시군구명 **79.2%** · 수원(88,150) > 강남(83,900) ·
인구당 편차 **719배 → 3.4배** · 진료과 축 **86.1%**(증상은 5.0%뿐).

## 바로 이어갈 작업

**남은 코드 일감 없다.** 사장님이 새 오더를 주시면 그때부터다. 다만 바로 집을 수 있는 것:

1. **보고서 갱신** (한 달 뒤) — Actions 에서 `keyword-census` 를 `4단계 · 전국 시군구` 로
   돌리면 CSV 가 main 에 갱신된다. 그다음:
   ```
   cd docs/reports/naver-hospital-keywords
   python3 census_analyze.py && python3 build_census_report.py
   ```
   본문 수치는 전부 데이터에서 계산되므로 **문구를 손댈 필요 없다**. 그다음 같은
   `file_path` 로 아티팩트를 다시 발행하면 같은 링크가 갱신된다.
2. **읍면동 단계는 아직 없다.** 하려면 `taxonomy.py` 에 축을 더해야 하고 호출 수가
   한 자릿수 배로 뛴다. **사장님 승인 없이 시작하지 말 것.**
3. 지역별 제안서를 더 뽑으려면 `location-auto` 스킬 + 이 CSV 가 재료다.

## 대기/차단

- **아티팩트 공유** — 보고서는 아직 링크 공개가 아니다. 사장님이 페이지 **Share** 메뉴에서
  바꾸셔야 남이 연다. **에이전트는 공유 설정을 못 바꾼다**(도구가 없다).
- **임시 가지 `claude/keyword-census-workflow` 가 원격에 남아 있다.** 프록시가 ref 삭제
  (DELETE)를 막아 못 지웠다. 해롭지 않다. 사장님이 깃허브에서 지우시면 된다.
- Actions Secrets API 는 프록시가 403 으로 막는다. **값 확인은 영영 불가** — 워크플로가
  옛 이름(`NAVER_ACCESS_LICENSE` 등)도 함께 받도록 해 둔 것으로 갈음했다.

## 주의·제약

- 이 가지(`claude/naver-search-hospital-keywords-h8tp18`) 외로 푸시 금지.
  main 에 넣을 것이 생기면 **좁은 가지를 origin/main 에서 떠서** PR 로 간다
  (이 가지는 main 보다 2,000 커밋 앞서 있고 워크플로 둘을 **지운다**).
- 커밋 트레일러: `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>` +
  `Claude-Session: https://claude.ai/code/session_01XSQCm59xsvbY7rpinVZ2WG`.
  모델 ID 는 트레일러에만. 커밋·PR·코드 본문에 넣지 않는다.
- **지어낸 수치 금지.** 이번에 내가 한 번 틀렸다(585배 → 실제 719배). 수치는 데이터에서
  계산하게 만들고, 말할 때도 계산값을 쓴다.
- 의료광고법 준수 — 전후사진·효과 보장·최상급 표현 배제.
- 차트 만들 땐 `dataviz` 스킬 먼저. 기존 강조색 `#0f5f52` 는 **계열색으로 쓰면 검증에 걸린다**
  (채도 0.075). 라이트 `#0b8f74,#eb6834,#256abf,#a8332f` / 다크 `#2fae92,#e5763f,#5293de,#d96f6b`.

## 참고

- Playwright 는 **`.cjs` + `require('playwright')`** 로 써야 한다(ESM 은 해석 실패).
- `node:sqlite` 는 **Node 22.5+**. 저장소의 다른 워크플로는 Node 20 이라 그대로 쓰면 깨진다.
- 검색광고 서명: `base64(HMAC-SHA256("{ts}.{method}.{uri}", secret))`.
  **모듈은 하나뿐이다** — `venom-wordpress/preview/lib/naver-searchad.js`. 네 번째 사본 만들지 말 것.
