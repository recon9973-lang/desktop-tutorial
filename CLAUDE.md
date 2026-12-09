# VENOM 프로젝트 지침

> 🧠 **무엇이 어디 있는지 모르겠으면 먼저 [`핵심두뇌_MASTER.md`](핵심두뇌_MASTER.md)** — 저장소·배포·기능·지식·비밀키 위치를 한 곳에 모은 전체 지도.

## 🔄 세션 시작·인계 시스템 (토큰 절약 · MUST)
1. **세션 시작 시 먼저 읽어라**: **이 방 인계본** → **`PROJECT_STATE.md`**(자동 생성 현황). 이 둘로 재탐색 없이 즉시 오리엔테이션(grep/read 남발 금지 = 토큰 절약).
   - **인계는 방마다 따로다.** 방 하나에 파일 하나(`RESUME-<방>.md`). 훅(`load-resume.sh`)이 파일 머리의 **`<!-- 가지: claude/... -->`** 를 보고 **지금 가지에 맞는 것 하나만** 펴 준다.
   - 짝이 없으면 훅이 **목록**을 준다. 제 방 것을 찾아 그 파일 머리에 가지 표시를 **한 줄** 달아라 — 다음 세션부터 자동으로 펴진다.
   - **남의 방 인계본은 고치지 않는다.** 루트 `RESUME.md` 는 **안내판**이다 — 방 인계가 아니라 「인계는 방마다 갈렸다」를 알리는 짧은 글이다(2026-09-18 · 마지막 한 방이 제 것을 `RESUME-diag-interval.md` 로 옮기며 세웠다). **그 이름에 방 인계를 쓰지 않는다.**
2. **컨텍스트 관리**: 세션이 길어지면 **`/compact`**(연속성 유지·압축)를 사용자에게 권한다. 질문/오더 **20건 도달** 시 **`checkpoint` 스킬** 실행(문서화→TODO→**이 방 인계본**(`RESUME-<방>.md`) 생성→커밋) 후 사용자에게 **`/clear`** 입력을 안내한다.
   - **훅(`UserPromptSubmit`)이 10·20건에서 자동 알림**하지만, **웹/원격 환경에선 훅이 안 돌 수 있다**(`/hooks` 미지원). 그 경우 **에이전트가 스스로 세션의 질문/오더 수를 세어** 20건에 도달하면 사용자 지시 없이 **자동으로 checkpoint를 실행**하고(문서화·TODO·**이 방 인계본** 저장·커밋까지 전부 완료) **그다음 "`/clear` 입력하세요"만 안내**한다. 즉 트리거가 훅이든 자기 카운트든, 사용자가 별도 오더하지 않아도 20건에서 인계가 준비돼야 한다.
3. **상태는 반드시 git에** — 컨테이너는 세션마다 초기화된다. `PROJECT_STATE.md`는 자동 생성물이니 손대지 말고 `node scripts/gen-project-state.mjs`(또는 CI)로 갱신.
4. **사람 손을 빌리는 인계 항목은 「Aside 에게 하는 말」로 적는다**(2026-12-09 · 기획서 `docs/ANSEO-Aside-활용-업그레이드-기획서.md` §5 ⑤). 인계본에 「화면에서 한 번 봐 주십시오」 대신 **Aside 에게 그대로 줄 문장 한 줄**을 적고, 그 결과는 `docs/aside-runs/`(규격은 그 폴더 `README.md`)에 둔다. 방은 코드·판정, Aside 는 눈·손.


## 어느 사이트인지 먼저 확인한다 (고정 · MUST)

사장님 지시 2026-09-17: **"같은 저장소에 있어서 헷갈리나본데, ANSEO 즉 veo.seokorea.org에서
작업하는거와 분리해야 겠다"**

- **사장님이 「진단」·「돌려봤다」·「화면이 이상하다」고 하시면 기본값은 ANSEO(`veo.seokorea.org`)다.**
  이 저장소(`desktop-tutorial`)는 **베놈 마케팅 사이트**(`venom-new-site.vercel.app`)다. 다른 물건이다.
- **고치기 전에 어느 사이트인지 한 줄로 확인한다.** 넘겨짚지 않는다.
  ✓ "veo.seokorea.org(ANSEO) 말씀이신가요, 아니면 베놈 사이트인가요?"
- ANSEO 를 고치려면 `veo-platform` 을 `add_repo` 로 붙여야 한다. 이 저장소에는 ANSEO 코드가 없다
  (문서에만 나온다). **이 저장소를 고쳐서 ANSEO 가 바뀌는 일은 없다.**
- 주소·저장소 대조표는 `핵심두뇌_MASTER.md` 맨 앞에 있다.

> 왜 규칙이 됐나: 2026-09-17. 사장님이 「진단 돌려보니 링이 멈춘다」고 하셔서 내가 이 저장소의
> 링을 한 세션 내내 고치고 여러 번 배포했다. 사장님이 보시던 것은 ANSEO 였다. 고칠수록
> 그대로였고, 내가 원인을 네 번 잘못 짚은 것도 전부 **다른 물건을 재고 있었기 때문**이다.

## 말하기 규칙 (고정 · MUST)

사장님 지시 2026-09-11: **"앞으로 쉬운말 써"**

- **개발자 말·화면 용어를 그대로 쓰지 않는다.** 「카드」·「패널」·「엔드포인트」·「페이로드」
  같은 말은 **무엇이 어디에 있는지**로 풀어 쓴다.
  - ✗ "엔진 상태 카드를 보여 주십시오"
  - ✓ "AEO 화면 맨 아래 「설정 — 엔진 상태 · 정기 진단」이라고 적힌 줄을 누르면 펼쳐집니다.
       그 안을 사진 찍어 주십시오"
- **무언가를 봐 달라고 할 때는 ① 어느 탭 ② 어디쯤 ③ 뭐라고 적혀 있는지** 셋을 다 적는다.
- 영어 낱말은 화면에 실제로 그렇게 적혀 있을 때만 쓴다.
- 이미 있던 규칙은 그대로다 — 「커밋」·「배포」 두 낱말만, 못 잰 값은 «—», 지어낸 수치 금지.

> 왜 규칙이 됐나: 2026-09-11 에 내가 *"엔진 상태 카드를 한 장 주십시오"* 라고 했는데
> 화면에는 「카드」라는 글자가 없었다. 사장님이 *"무슨 카드를 달라는거지? 앞으로 쉬운말 써"*.
> 말로만 한 약속은 안 지켜지므로 규칙으로 박는다.

## 블로그 이미지 생성 규칙 (고정 · MUST)

블로그(정적 글·개념 글)의 이미지는 **반드시** 아래 규칙을 따른다. 이 규칙은 사용자 지시로 고정되었다.

1. **GitHub 저장소 내 관련 사진을 참고(베이스) 이미지로 사용한다.**
   - 소스: `venom-wordpress/preview/images/photos/*`(진료과별 실사진), `venom-wordpress/preview/images/dept/*`(마케팅·의료진 사진).
   - 폴더 사진을 **그대로 쓰지 않는다.** 반드시 AI(image-to-image)로 재가공한다.
2. **인물은 원본을 유지한다.** 얼굴·정체성을 보존한다. **모든 인물은 한국인**이므로 인종·외형을 바꾸지 않는다. 인물을 새로 지어내지 않는다.
3. **움직임·배경·무드만 변형한다.** (모델: `nano_banana_2`, 참고 이미지를 `medias`로 전달)
4. **콘텐츠 내용에 적합한(주제 매칭) 사진을 고른다.** 글 주제와 이미지 내용이 어긋나면 안 된다.
5. **중복 이미지 사용 금지.** 글마다 서로 다른 이미지를 쓴다. (참고: `dept/`에는 파일명만 다른 동일 이미지가 다수 존재 — 예: `online_youtube=channel_mgmt`, `naver_ads=google_ads=shimui`, `online_sns=online_naver`. 실제로 서로 다른 이미지만 골라 쓸 것.)
6. 생성물은 `venom-wordpress/preview/images/blog-ai/<postId>.webp`에 **자체 저장**한다.
7. 프롬프트에 **텍스트·글자·숫자·로고·워터마크 없음**을 명시하고, **의료광고법을 준수**한다(전후사진·효과 보장·최상급 표현 배제).

### 겉·속 통일
- `index.html`의 `_AI_HERO` 맵이 정적 글의 **썸네일(`_postThumbOf`)과 본문 히어로(`openBlogPost`)를 동시에 구동**한다. 따라서 한 이미지로 겉(썸네일)·속(본문)이 자동 통일된다.
- 자동포스트는 크론 생성 이미지(`content/images/`)를 본문·썸네일에 공용으로 사용한다.
- **자동포스트 이미지 = 볼드 카드뉴스**(AI 사진 아님). 크론(`lib/image-generator.js`)은 `BLOG_IMAGE_MODE=card`(기본)로 DALL-E를 호출하지 않고 `<postId>-card.jpg` 경로만 지정하고, 발행 직후 `.github/workflows/render-blog-cards.yml`가 `tools/cardgen`(Playwright+Pretendard)으로 렌더·커밋한다. AI 사진 거부감·깨진 글자 제거 + 비용 0 + 그리드 통일. 되돌리려면 `BLOG_IMAGE_MODE=dalle`.

### 자체저장 파이프라인 (샌드박스 egress 차단 우회)
작업 컨테이너는 외부 CDN 다운로드가 막혀 있어, 생성 이미지를 저장소로 커밋하려면 GitHub Actions를 쓴다.
1. Higgsfield MCP(`nano_banana_2`)로 참고 이미지를 image-to-image 재가공 → CDN URL 확보.
2. `venom-wordpress/preview/content/blog-ai-manifest.json`(전체) 또는 소형 매니페스트(`blog-ai-manifest-<대상>.json`)에 `{id, out, url}` 기록.
3. `.github/workflows/fetch-blog-ai.yml`을 `workflow_dispatch`(입력 `manifest`)로 실행 → CDN 이미지를 내려받아 webp(폭 1600, q82) 변환 후 `/images/blog-ai/`에 커밋.

## 배포 파이프라인 (사전 승인)
모든 수정은 `implement → 검증(JS 구문 + Playwright) → commit → PR 생성 → 즉시 squash-merge → 브랜치를 origin/main으로 리셋`으로 즉시 반영한다.
- 작업 브랜치: `claude/session-review-prep-an0to9`
- 배포 타깃: venom-new-site.vercel.app (main 자동 배포)
- 커밋 트레일러(필수):
  ```
  Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_019LE9CVMNiehQWEAmqwUtsK
  ```
- 커밋/PR/코드에 모델 ID를 넣지 않는다. 실제 통계·인용을 지어내지 않는다.
