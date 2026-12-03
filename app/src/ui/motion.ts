/** 움직임 표시(v2 디자인: 오로라·런웨이·스티치).
 *  화면 엔진은 바뀔 때마다 #view를 통째로 다시 그린다. 그래서 CSS 등장 애니메이션을 그냥 걸면
 *  체크 한 번에도 전부 다시 움직인다. 여기서는 다시 그리기 전후를 비교해
 *  "이번에 새로 생긴 것"에만 fx-in을 붙이고, 고른 버튼 표시는 이전 자리에서 미끄러져 오게 한다.
 *  디자인이 --fx: 1 을 켰을 때만 동작하고, 기존 디자인과 모션 줄이기 설정에서는 아무것도 하지 않는다. */

type Rule = [selector: string, key: (el: Element) => string | null, kind?: "acc" | "pop"];

const attrKey = (el: Element | null, names: string[]) => {
  if (!el) return null;
  for (const n of names) { const v = el.getAttribute(n); if (v != null) return `${n}=${v}`; }
  return null;
};
const ROW_IDS = ["data-oclo", "data-ofac", "data-tclo", "data-tfac"];

const RULES: Rule[] = [
  // 목록에서 펼친 상세(아코디언)
  [".list > div > .detail", el => { const k = attrKey(el.parentElement?.querySelector("[data-oclo],[data-ofac]") ?? null, ROW_IDS); return k && `det:${k}`; }, "acc"],
  // 그 밖에 엔진이 직접 이름 붙인 것
  ["[data-fx]", el => `fx:${el.getAttribute("data-fx")}`, undefined],
  ["[data-fxacc]", el => `fxa:${el.getAttribute("data-fxacc")}`, "acc"],
  // 완료 체크
  ["[data-tclo][aria-pressed='true'] .ck, .row.done > [data-tfac] .ck, .ck.on", el => { const k = attrKey(el.closest("[data-tclo],[data-tfac]"), ROW_IDS); return k && `ck:${k}`; }, "pop"],
  // 떠 있는 창
  [".comodal", () => "comodal", "pop"],
  [".qpanel", () => "qpanel", "pop"],
  ["#recentPanel > *", () => "recent", "pop"],
  ["#sheet > *", () => "sheet", "pop"],
  [".setpop", () => "setpop", "pop"],
  // 패션 체크 카드·시설에 넣은 아이템
  [".facility-catalog > .fccard", el => `fc:${el.querySelector(".fcnum")?.textContent ?? ""}`, undefined],
  [".pill[aria-pressed='true']", el => `put:${el.getAttribute("data-put")}`, "pop"],
];

/** 고른 버튼이 하나뿐인 묶음: 표시가 이전 자리에서 미끄러져 온다 */
const SLIDERS = "nav.tabs .in, .seg, .pillseg";

/** 저장 직후 동기화로 화면이 한 번 더 그려져도 움직임이 끊기지 않게, 방금 시작한 것을 잠깐 기억한다 */
let HOLD = 650;
let K = 1;  // 움직임 길이 배수(--fx-k, 화면 설정 "움직임 짧게"면 .5)
const recent = new Map<string, number>();
let navAt = 0;
const slideAt = new Map<number, { dx: number; dy: number; sx: number; t: number }>();
let ready = false;
let prevKeys = new Set<string>();
let prevNav = "";
let prevOn: { sig: string; rect: DOMRect; who: string }[] = [];
const reduce = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

function enabled() {
  if (reduce?.matches) return false;
  return getComputedStyle(document.documentElement).getPropertyValue("--fx").trim() === "1";
}
function navKey() {
  const on = (sel: string, names: string[]) => attrKey(document.querySelector(sel), names) ?? "";
  return [on("nav.tabs [data-tab].on", ["data-tab"]), on("#view .subnav .on, #view .toolnav .on, #view [data-rsub].on", ["data-csub", "data-rsub"]), on("#view .facmode .on", ["data-facmode"])].join("/");
}
function collectKeys() {
  const keys = new Set<string>();
  for (const [sel, key] of RULES) document.querySelectorAll(sel).forEach(el => { const k = key(el); if (k) keys.add(k); });
  return keys;
}
function collectOn() {
  return [...document.querySelectorAll(SLIDERS)].map(box => {
    const ons = box.querySelectorAll(":scope > .on");
    return { sig: `${box.className}|${box.children.length}`, rect: ons.length === 1 ? ons[0].getBoundingClientRect() : null as unknown as DOMRect, who: ons.length === 1 ? ons[0].textContent ?? "" : "" };
  });
}

function before() {
  if (!enabled()) { ready = false; return; }
  K = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fx-k")) || 1; HOLD = 650 * K;
  prevKeys = collectKeys(); prevNav = navKey(); prevOn = collectOn(); ready = true;
}

function after() {
  if (!ready || !enabled()) return;
  ready = false;
  const now = performance.now();
  const nav = navKey(), moved = nav !== prevNav;
  // 탭·하위 탭이 바뀌면 화면 덩어리가 차례로 올라온다
  if (moved) navAt = now;
  if (now - navAt < HOLD) { const st = document.querySelector<HTMLElement>("#view > .stack"); if (st) { st.classList.add("fx-nav"); if (!moved) st.style.setProperty("--fx-t", `${Math.round(navAt - now)}ms`); } }
  // 큰 탭이 바뀌면 머리줄 제목도 다시 올라온다
  if (nav.split("/")[0] !== prevNav.split("/")[0]) { const t = document.getElementById("ttl"); if (t) { t.classList.remove("fx-in"); void t.offsetWidth; t.classList.add("fx-in"); } }
  // 새로 생긴 것만 등장
  for (const [sel, key, kind] of RULES) document.querySelectorAll(sel).forEach(el => {
    const k = key(el); if (!k) return;
    let gone = 0;
    if (prevKeys.has(k)) { const t = recent.get(k); if (t == null || now - t >= HOLD) return; gone = now - t; }  // 이어서 재생
    else { if (moved && kind !== "pop") return; recent.set(k, now); }
    el.classList.add("fx-in");
    if (gone) (el as HTMLElement).style.setProperty("--fx-t", `${-Math.round(gone)}ms`);
    if (kind === "acc") grow(el as HTMLElement, gone);
  });
  for (const [k, t] of recent) if (now - t > HOLD) recent.delete(k);
  // 고른 버튼 표시 미끄러짐
  const boxes = [...document.querySelectorAll(SLIDERS)], t0 = now;
  if (boxes.length === prevOn.length) boxes.forEach((box, i) => {
    const was = prevOn[i]; if (!was?.rect || was.sig !== `${box.className}|${box.children.length}`) return;
    const ons = box.querySelectorAll<HTMLElement>(":scope > .on"); if (ons.length !== 1) return;
    const now = ons[0].getBoundingClientRect(); if (!now.width || !was.rect.width) return;  // 이 안에서 now는 지금 자리
    let dx = was.rect.left - now.left, dy = was.rect.top - now.top, sx = was.rect.width / now.width, gone = 0;
    if (was.who === (ons[0].textContent ?? "")) {  // 고른 버튼이 그대로면(자리만 밀린 것) 새로 움직이지 않는다
      const r = slideAt.get(i); if (!r || t0 - r.t >= HOLD) return;  // 방금 미끄러지던 것이면 이어서
      ({ dx, dy, sx } = r); gone = t0 - r.t;
    } else {
      if (Math.abs(dy) > 80) return;  // 스크롤이 튄 경우는 건너뜀
      slideAt.set(i, { dx, dy, sx, t: t0 });
    }
    const el = ons[0];
    el.style.setProperty("--fx-dx", `${dx}px`); el.style.setProperty("--fx-dy", `${dy}px`); el.style.setProperty("--fx-sx", String(sx));
    if (gone) el.style.setProperty("--fx-t", `${-Math.round(gone)}ms`);
    el.classList.add("fx-slide");
  });
}

/** 아코디언: 높이 0에서 제 높이까지. 아래 줄이 툭 밀리지 않고 같이 내려간다 */
function grow(el: HTMLElement, gone = 0) {
  const h = el.getBoundingClientRect().height; if (!h || typeof el.animate !== "function") return;
  const cs = getComputedStyle(el);
  el.animate([
    { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", marginBottom: "0px", opacity: 0, overflow: "hidden" },
    { height: `${h}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1, overflow: "hidden" },
  ], { duration: 300 * K, delay: -gone, easing: "cubic-bezier(.2,.85,.25,1)" });
}

export function installMotion() {
  (window as any).__fx = { before, after };
}
