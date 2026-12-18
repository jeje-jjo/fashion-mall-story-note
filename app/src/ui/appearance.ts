/** 시각 디자인 선택만 담당한다. hybrid 화면 엔진·진행 데이터와 분리한다. */
export const SKINS = [
  { id: "classic", name: "현재 디자인", note: "익숙한 구성, 차분한 로즈", number: "01" },
  { id: "atelier", name: "아틀리에", note: "따뜻한 여백과 섬세한 깊이", number: "02" },
  { id: "paper", name: "페이퍼", note: "선명하고 담백한 기록의 표정", number: "03" },
  { id: "night", name: "나이트 부티크", note: "밤 영업 매장, 와인빛 검정과 샴페인 골드 · 다크 전용", number: "04" },
  { id: "scandi", name: "스칸디", note: "시원한 아침 작업실, 세이지 민트와 줄 노트 · 라이트 전용", number: "05" },
  { id: "arcade", name: "아케이드", note: "게임 화면처럼 굵은 선·픽셀 제목, 엄지로 누르기 쉬운 큰 체크", number: "06" },
  { id: "aurora", name: "오로라", note: "천천히 흐르는 빛 위에 뜬 유리 카드, 미끄러지는 선택 표시", number: "07" },
  { id: "runway", name: "런웨이", note: "패션 매거진 지면, 명조 제목과 가는 괘선, 그어지는 체크", number: "08" },
  { id: "stitch", name: "스티치", note: "린넨 바탕에 박음질한 패치, 단추 체크와 줄자 탭", number: "09" },
  { id: "fog", name: "안개", note: "눈이 편한 라이트 · 회녹색 바탕, 휴대폰은 탭이 왼쪽 세로 줄 · 목록은 조각", number: "10" },
  { id: "kraft", name: "크라프트", note: "눈이 편한 라이트 · 누런 종이 장부, 칩은 한 줄로 밀어 보기 · 옷 그림 크게", number: "11" },
  { id: "slate", name: "흐린 날", note: "눈이 편한 라이트 · 청회색 바탕, 옷 목록이 카드 격자", number: "12" },
  { id: "dusk", name: "저녁빛", note: "눈이 편한 라이트 · 밝기를 한 단계 더 낮춤, 휴대폰은 탭이 위쪽", number: "13" },
] as const;
/** 한쪽 모드 전용 디자인(제제 2026-12-02): 고르면 라이트·다크 설정과 상관없이 이 모드로 */
export const SKIN_MODE: Record<string, "light" | "dark"> = { night: "dark", scandi: "light" };

/** 글꼴(도구 > 화면 > 글꼴). auto = 디자인 기본, pixel = 제목·탭만 픽셀, 나머지는 화면 전체에 적용.
 *  css가 있는 글꼴은 골랐을 때만 스타일시트를 붙여 받는다(전부 OFL). */
export const FONTS: { id: string; name: string; css?: string }[] = [
  { id: "auto", name: "기본" },
  { id: "noto", name: "노토 산스" },
  { id: "pretendard", name: "프리텐다드" },
  { id: "suit", name: "SUIT" },
  { id: "wanted", name: "원티드 산스", css: "https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css" },
  { id: "plex", name: "IBM 플렉스", css: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" },
  { id: "gothic", name: "고딕 A1", css: "https://fonts.googleapis.com/css2?family=Gothic+A1:wght@400;500;600;700;800&display=swap" },
  { id: "pixel", name: "Neo둥근모" },
];
export function validFont(value: unknown): string {
  return FONTS.some(f => f.id === value) ? String(value) : "auto";
}
export function loadFontCss(id: string) {
  const css = FONTS.find(f => f.id === id)?.css; if (!css || document.querySelector(`link[data-fontcss="${id}"]`)) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = css; l.dataset.fontcss = id; document.head.appendChild(l);
}

export function validSkin(value: unknown): string {
  return SKINS.some(skin => skin.id === value) ? String(value) : "classic";
}

export function appearancePicker() {
  return `<div class="appearance-group"><div class="appearance-heading"><h3>디자인</h3><p>정보와 기능은 그대로, 분위기만 바꿔요.</p></div><div class="appearance-options" role="group" aria-label="화면 디자인">${SKINS.map(skin => `<button type="button" class="appearance-option" data-skin="${skin.id}" aria-pressed="false">
    <span class="appearance-preview preview-${skin.id}" aria-hidden="true"><span class="mini-rail"><i></i><i></i><i></i></span><span class="mini-main"><span class="mini-heading"></span><span class="mini-panel"><i></i><i></i><i></i></span><span class="mini-lines"><i></i><i></i><i></i></span></span><span class="preview-check">✓</span></span>
    <span class="appearance-label"><b>${skin.name}</b><span>${skin.number}</span></span><span class="appearance-note">${skin.note}</span>
  </button>`).join("")}</div></div>`;
}

/** 앱 시작 때도 적용해 로그인 게이트와 첫 화면의 디자인 깜박임을 줄인다. */
export function restoreAppearance() {
  try {
    const pref = JSON.parse(localStorage.getItem("fms-theme") || "{}");
    document.documentElement.dataset.skin = validSkin(pref.skin);
    document.documentElement.dataset.font = validFont(pref.font); loadFontCss(validFont(pref.font));
    document.documentElement.dataset.motion = pref.motion === "short" ? "short" : "normal";
    document.documentElement.dataset.segst = ["line", "stitch", "box"].includes(pref.segst) ? pref.segst : "auto";
    document.documentElement.dataset.btnst = ["round", "square", "line"].includes(pref.btnst) ? pref.btnst : "auto";
    const forced = SKIN_MODE[validSkin(pref.skin)];
    if (forced) document.documentElement.dataset.theme = forced;
    else if (pref.mode === "light" || pref.mode === "dark") document.documentElement.dataset.theme = pref.mode;
    if (["rose", "red", "taupe", "green", "dracula", "mauve", "clay", "olive", "charcoal"].includes(pref.pal)) document.documentElement.dataset.pal = pref.pal;
    else if (pref.pal === "blue") document.documentElement.removeAttribute("data-pal");
  } catch {
    document.documentElement.dataset.skin = "classic";
  }
}
