# 다음 세션 인계 (2026-11-27 기준)

새 세션은 이 문서 → `CLAUDE.md` → `docs/plan.md` → `docs/layout-plan.md` 순서로 읽는다.

## 작업 방식
- 브랜치 `claude/intelligent-newton-3bbaqc`에서 작업하고, 같은 커밋을 `main`에도 push → GitHub Actions가 Pages 배포.
- 확인 순서
  1. `cd app && npm run build:preview`
  2. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off` → **33 passed**여야 한다(12-02에 night·scandi·arcade 화면 테스트 12개 추가)(경로는 세션마다 `ls /opt/pw-browsers`로 확인).
- 시험 화면: `cd app && VITE_MOCK=1 npx vite --port 5199` → `http://localhost:5199/fashion-mall-story-note/`. 기준 데이터는 `data/tables/*.json`(없으면 `python3 tools/sheets/pull_firestore.py`, firebase 로그인 필요).
  - 시험 화면 DB에 값 넣기: `window.__mockDb.doc('runs/r3/...').set({...})`. 회차별 경로는 `runs/r3/`, 공용은 `ui/optcnt`, `chkscore/k0`처럼 루트.
- Firestore 쓰기(REST): `FIRESTORE_API=https://firestore.mtls.googleapis.com/v1/ python3 tools/sheets/push_firestore.py <표이름>`.
- 커밋 메시지는 한국어. 개인 데이터(진행 데이터 json, 클릭 기록, 백업)는 저장소에 절대 넣지 않는다(스크래치 폴더에만).

## 코드 위치
- 화면·동작 거의 전부: `app/src/engine.js`(문자열 템플릿 + `render()` + `data-*` 클릭 위임, 상태 `S`, `remember()`는 localStorage `fms-ui`).
- 기준 데이터 조립: `app/src/buildData.ts` / 표 읽기: `app/src/data.ts` / 시작·그림 로딩: `app/src/startup.ts`.
- 스타일: `app/src/styles/design-system.css`(최신 규칙이 맨 아래, 선택자는 `:root:root`). 디자인 6종(classic/atelier/paper/night/scandi/arcade) × 강조색 10종(rose/red/taupe/green/dracula/mauve/clay/olive/charcoal/blue) × 라이트/다크를 같이 확인한다.
  - mauve(모브 라벤더)·clay(테라코타)·olive(올리브)·charcoal(차콜)(12-02): 채도 낮은 색. 강조색과 바탕 중립색을 디자인 3종 모두에 적용(atelier·paper 메뉴색도 맞춤).
  - night(나이트 부티크, 다크 전용)·scandi(스칸디, 라이트 전용)(12-02): 배치는 classic 그대로, 바탕·선·강조색(메인 색상보다 우선)·제목 글꼴(SUIT Variable, jsdelivr)·질감(night 결, scandi 줄 노트)만. 모드는 `SKIN_MODE`로 고정.
  - arcade(아케이드, 12-02): 라이트·다크 둘 다. 굵은 테두리(검정 아님: 메인 색상 강조색을 명도·채도 내린 `--ink`, 강조색도 메인 색상 따름) + 반투명 밀린 그림자, 점 격자 바탕, 제목 픽셀 글꼴(Neo둥근모 Pro, `app/src/assets/fonts/neodgm_pro.woff2`, OFL `public/licenses/NeoDunggeunmoPro-OFL.txt`), 체크 칸 30px 네모, 아래 탭 지금 탭은 잉크 블록·다음 달은 머스터드, 빠른 보기 버튼 두툼하게. 의류 필터 칩은 줄 색 유지.
  - 둥글기 맞춤(12-02): 겹친 묶음은 안쪽 모서리 = 바깥 − 여백(아케이드·페이퍼 버튼 묶음 9/6, 번호판 15, 디자인 고르기 카드 12·넓으면 16/미리보기 5, 페이퍼 안내창 버튼 3). 점검 스크립트 방식: 배경 있는 부모의 radius·padding과 배경 있는 자식 radius 비교.
  - 글꼴 고르기(12-02): 도구 > 화면 > 글꼴 [기본|Neo둥근모|프리텐다드|SUIT](기기별 `fms-theme.font`, html `data-font`). 기본=디자인마다 정한 글꼴, Neo둥근모=제목·아래 탭만 픽셀, 프리텐다드·SUIT=화면 전체.
  - 화면 글씨 영문 전환(12-02): 도구 > 화면 > 화면 글씨 [한글|English](기기별 `fms-theme.lang`, html `data-lang`). `applyLang()`이 render 끝에 `UI_LANG_SEL` 안의 글씨만 사전 `UI_EN`으로 정확히 같은 것만 바꿈(데이터 이름은 그대로). 새 화면 글씨를 영문으로 보이게 하려면 사전에 추가.
  - 앱 아이콘(12-02): 색상마다 `app/public/icons/{green,red,taupe,dracula,mauve,clay,olive,charcoal}/`(같은 옷걸이 모양, 색만 다름). 머리 로고(`.app-mark.app-{색}`)·파비콘·홈 화면 아이콘(apple-touch)이 고른 색상을 따라감(`ICON_PALS`). 로즈·기존 블루는 기본 light/dark.
  - dracula(12-02): 다크에서는 배경·글자까지 Dracula 색(디자인 3종 공통, `:root:root:root[data-pal="dracula"]`), 라이트는 보라 강조색만.

## 최근에 바뀐 것(2026-11-26~27)
- 의류 탭: 순서 = 필터 카드(장르·옷본·재료·옵션) → **특수옵션 별도 카드(한 줄 전체)** → 보기·검색 → 목록 → **필요한 옵션(접힌 작은 줄)** → **랭크 안내 카드**. '다음에 만들 옷' 카드는 없앰(함수 `nextMakeCard`는 남아 있지만 안 씀).
- 줄 색 고정: 장르 #C9664C · 옷본 #8C6FA6 · 재료 #3F8F86 · 옵션 #B58A33(강조색과 무관).
- 검색 칸 작게(휴대폰 32px·12.5px, 그 외 34px·13px), viewport `maximum-scale=1`(아이폰 입력 확대 방지).
- 일반 옷 '만든 것' 판정 `cloHave`: 완료 체크 OR (체크 대상 아님 AND 장르~옵션 다 열림 AND 열린 체크 대상 옷(특수옵션 옷 제외)이 전부 완료 AND 필요한 옵션 '만들 옷'에 없음).
- 마네킹: 시트 15개 + 추가 93개 = 198개(`ref/mannequin_recs`, 생성 `tools/sheets/mannequin_extra.py`, 시트를 다시 가져오면 이 스크립트도 다시 돌린다). 카드 4상태(완성 가능 → 만듦·액세서리 아직 → 만듦 → 옷 모자람). 장르 칩 아래 액세서리 이름 버튼(산 것 체크, `${RUN}/ui/mqacc`). 이름 누르면 "장르 N" 복사. 새로 완성 가능해지면 "마네킹 완성" 알림.
- 옷 그림: Firestore `ref/clo_img`(비공개), 의류 목록·마네킹·코디 팝업·목표치 추천 세트(줄 누르면 펼침)에 사용.
- 패션 체크: 패드·데스크탑에서 카드 좌우 배치(`.fc-cols`), 번호판에 지금 할 차례 강조(`.fcnext`). 시설 탭으로 돌아오거나 [체크] 보기를 누르거나 앱을 새로 열면 지금 할 차례를 자동 선택(`fcAutoSel`, 12-02).
- 랭크를 올리거나 보상(옷본·재료·옵션) 체크 시 바로 넘어가지 않고 아래 안내에 [이동] 버튼(10초) → 누르면 의류 목록 위치로(`goCloSoon` → `#toastGo` → `scrollCloList`, 11-27 변경).
- 특수옵션 경로: 직접 체크 칸을 켜면 그 특수옵션이 의류 옵션 선택에 자동 추가.
- 빠른 보기(오른쪽 아래): [날짜|목표치|개량 옵션|자격시험]. 자격시험 = 14장르 × 중급·상급(`${RUN}/ui/exams`), 상급 체크 시 중급 자동, 28칸 다 하면 탭 숨김. 오리지널리티·사이버 상급은 특수옵션 경로 자동 체크.
- 저장 실패 안내 뒤에 `(오류 코드 · 경로)`가 붙는다(원인 확인용). 아이패드 홈 화면 앱 저장 실패는 홈 화면 재추가로 해결됨(기기 캐시 문제).

## 11-27 추가
- 자격시험: 세로로 먼저 읽기(왼쪽·오른쪽 칸 따로 쌓음 `.excol`), 열린 장르(의류 장르 칩 `S.cloCat` 기준) → 안 열린 장르(흐리게) → 완료(상급까지). 장르 이름 누르면 중급·상급 파라미터·품질(최대 네 자리 숫자) 입력, [저장] 버튼으로만 저장(적는 중 값은 `S.examDraft`), 저장 뒤 파라미터·품질이 둘 다 있으면 그 급 시험 자동 체크(`setExam`), 마지막 값만 `ui/examreq {req:{"장르|중":{p,q,t}}}`(회차 공용).
- 코디 요청 팝업: 지금 할 요청 → '예정 N' → '완료한 요청 N'.
- 개량 옵션 빠른 보기: 다중선택 대신 [직원|재료] 스위치(`S.upQMode`, fms-ui에 기억).
- 목표치 빠른 보기: 점원 챌린지 승리 체크 시 0.3초 뒤 '전체'로.
- 코디 세트 별(12-02): 세트 이름 옆 ☆/★를 누르면 그 세트 옷이 의류 '코디 추천'에 들어감. 회차 공용 `ui/setstar {ids}`(처음 한 번 `${RUN}/ui/setstar`에서 옮겨 옴), `starCloIds`, 목록 태그 '★ 코디 세트', 코디 세트 머리에 [★ N 초기화](확인·되돌리기).
- 코디 세트·전투 세트 옷 정보는 카드 안 펼침(`.setinl`, 12-02 팝업에서 다시 바꿈, 완료 체크 시 접힘).
- 의류 특수옵션 카드: [접기] [해제] [전체] — 해제는 고른 특수옵션만 빼기(`spnone`).
- 액세서리(12-02): 옷본 '액세서리' 37벌을 전부 체크 대상(`isAcc` → `tracked`). 옷본 줄 칩에서 빼고 보기 줄에 [액세서리] 버튼(`cloKind`에 "액세서리"), 옷본 선택과 상관없이 나옴. 어느 보기든(전체 옷 포함) 버튼을 켰을 때만 나옴, [전체 옷]을 눌러도 액세서리 켜짐은 유지. 일반 옷 판정(`optLeft`)에서는 제외.
- 모든 옷 체크(12-02): 일반 옷도 체크 칸, '만든 것' 판정은 완료 체크만(`cloHave = cloDone`, 예전 판정은 `cloHaveInfer`로 남김). `tracked`는 보기 종류·옵션기준 숫자용으로 그대로.
  - 옮기기: 19회차에서 예전 판정으로 만든 것이던 일반 옷 60벌을 `done:true`로 저장. 바꾸기 전 clo는 Firestore `backup/clo-r19-20261202`(clo JSON·added ids).
  - 시험 화면에서만 `window.__fmsDbg`(inferIds·sel)가 열림(`__mockDb`가 있을 때).
- 필요한 옵션(12-02 새로): 완료 안 한 옷 전부의 옵션 개수 합계(없음·특수옵션 제외, 순서는 옵션 줄 칩과 같음, 고른 옵션은 옅은 강조색 칸 `.npill.on`, 액세서리는 [액세서리] 켰을 때만). 접으면 위 6개만 한 줄. 예전 직접 세기(`ui/optcnt`)·만들 옷 고르기는 화면에서 뺌(데이터는 남음).
- 의류 보기 줄(12-02): [전체 옷]은 보기 종류(추천 종류를 다 끔, 상태는 안 바꿈), 상태는 [미완료|완료|전체] 셋 중 하나. 전체 옷 + 미완료 = 모든 옷 중 미완료.
- 의류 보기 종류(12-02): [추가옵션|손님 요청|즐겨찾기](+[액세서리]). 전투 추천 → 즐겨찾기, 코디 추천 → 손님 요청으로 바뀜(`normKinds`가 예전 값 변환). 즐겨찾기 = 코디 세트 ★의 옷 + 옷 상세 오른쪽 위 ☆로 붙인 옷(분홍 별 #D9567A, 세트 별은 노랑, `ui/clostar {ids}`, 회차 공용, `isFavKind`). 손님 요청 = `isReqKind`.
- 의류 목록 정렬: 추가옵션 → 손님 요청 → 즐겨찾기 → 일반(`tier`). 같은 묶음 안에서는 예전 순서.
- 필요한 옵션 [전체|다음](`S.needMode`): 다음 = 고른 장르의 미완료 옷 + 고른 장르 중 가장 뒤의 다음 장르 옷. 고른 장르가 마지막이면 [다음] 숨김.
- 시설 아이템 [전체|체크](12-02, `S.itemCnt`): 체크 = 미완료 패션 체크의 필요 시설(`checkMain`, 열린 매장만) 기준, 숫자 = 남은 필요 / 그 시설들 전체 필요(시설당 2개). 필요 없는 아이템은 숨김.
- 세트 별 → 옷 즐겨찾기(12-02): 세트에 ★를 붙이면 그 카드에 '옷도 각각 즐겨찾기할까요? [예|아니요]'(`S.setAsk`), 예면 그 세트 옷을 `ui/clostar`에 더함. 12-02에 그때까지 ★ 세트 9개의 옷 23벌을 `ui/clostar`에 옮겨 넣음(전 상태 `backup/clostar-20261202`).
- 전투 세트(12-02): 코디 세트 머리 [＋ 전투 세트] → 세부 장르 → 그 장르 즐겨찾기 옷(세트 별로 들어온 옷 포함, `isFavKind`) 골라 만들기. `ui/btsets {list:[{n,g,clothes,t}]}`(회차 공용), 이름 '전투 N', 붉은 별, ×로 지우기(확인). 보기 [★ 즐겨찾기|전체 세트|⚔ 전투 세트](`S.setView`).
- 코디 세트: 기본은 즐겨찾기(★)한 세트만, [전체 세트]에서 별 붙임. 별 붙인 세트는 맨 위 '★ 즐겨찾기' 묶음, 장르 칩이 전체일 때 카드 앞에 기본·세부 장르 태그(`.setg`). 묶음·즐겨찾기 순서는 의류 세부 장르 순서(`subRank`).
- 자격시험: 펼친 장르를 중급·상급 체크하면 입력창 닫힘(적던 값은 남음).

## Firestore 읽기 한도(2026-11-27)
- 11-27 오전에 하루 무료 읽기 5만 건을 다 써서 429 `Quota exceeded`가 남(한국 시각 오후 5시쯤 풀림).
- 원인: 앱을 열 때마다 기준 표 40여 개를 서버에서 통째로 다시 받음(`data.ts`의 뒤 새로 고침) + 변경 기록 500건 구독.
- 고침: 표 정보 문서 `ref/{표}`만 읽어 서명(`ver` 또는 [행 수, 열])이 바뀐 표만 다시 받음, 같아도 3일마다 한 번(localStorage `fms-refsig-v1`). `push_firestore.py`가 `ver`를 넣는다. 변경 기록은 평소 80건, 도구 > 관리·전체 기록 보기에서만 500건.
- 리스너는 30분 넘게 끊겼다 다시 열면 전체를 다시 읽는다(Firestore 과금 규칙). 그 외 큰 구독: `${RUN}/clo`, `${RUN}/fac`.

## 지금 상태
- 진행 중 회차: 19회차(`runs/r19`, 12-02 기준).
- 사용자 확인 대기: 자격시험 탭, 의류 화면 새 배치, 다음 회차의 일반 옷 판정·마네킹 완성 알림.
- 남은 아이디어(요청 오면): 자격시험 중급을 풀 때 상급도 같이 풀지, 모바일 글씨 전반 추가 축소.
