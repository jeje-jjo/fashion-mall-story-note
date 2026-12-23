import { appearancePicker, validSkin, validFont, loadFontCss, FONTS } from "./ui/appearance.ts";
const FONT_OPTS = FONTS.map(f => [f.id, f.name]);
import { metricStrip, factRows, infoSection, textList, usageRow, referenceBlock, installReferenceState } from "./ui/information.js";
installReferenceState();
/* 패션몰스토리 노트 화면 엔진 — legacy/app/post.html에서 옮겨 옴(2026-11-06). 이제 이 파일이 원본이다. */
const DATA = window.__FMS_DATA__;

/* 저장소 구조 (2026-10-28 이전)
   runs/{회차}/fac/f{id}  {done, put}            회차별 시설 진행
   runs/{회차}/clo/c{id}  {done, opt}            회차별 옷 진행 (추가옵션·특수 옵션 체크 통합)
   runs/{회차}/misc/coord {list}                 회차별 코디 최종 완료 손님
   names/all              {fac, clo, people}     번역·수정 이름 (회차 무관)
   checks/k{oi}           {name, main, alt}      패션 체크 이름·대상 시설 수정
   clofix / coordfix / cbattle                   옷 기본정보 수정 · 코디 요청 수정 · 전투 추천
   contest / chkscore / cyear / log / ui         기록 (그대로)
   예전 r2*, r3* 컬렉션은 보관용으로 남겨 둠 */
const R = "r3";
/* 회차 진행 저장 위치. meta/round {n, run}에 적힌 run을 씀(없으면 runs/r3). 새 회차 시작 = 새 run 경로 */
/* 회차 정보를 늦게 받으면 예전 회차 칸에 저장되던 문제(2026-11-16 클릭 기록) → 마지막으로 확인한 회차 경로를 기기에 기억해 기본값으로 쓴다 */
let RUN = (() => { try{ return localStorage.getItem("fms-run") || `runs/${R}`; }catch(e){ return `runs/${R}`; } })();
/* 화면에 보이는 회차 번호. 저장소 경로(R)와 별개로 meta/round {n}에 저장, "새 회차 시작" 때 1 올림 */
const roundNo = () => S.roundNo || (() => { try{ return +localStorage.getItem("fms-roundn") || 0; }catch(e){ return 0; } })() || +R.replace(/^r/, "");
const roundLabel = () => roundNo() + "회차";
const ITEMS = DATA.items;
/* 예전 이름 → 사이트 이름(buildData의 DATA.alias). 저장된 진행 데이터가 예전 이름을 키로 쓰는 곳은 읽을 때 바꾼다 */
const AL = DATA.alias || {};
const al = (k, v) => (v != null && AL[k] && AL[k][v]) || v;
const alArr = (k, a) => Array.isArray(a) ? [...new Set(a.map(v => al(k, v)))] : a;
const alSlash = (k, v) => v ? String(v).split("/").map(x => { const t = x.trim(), m = t.match(/^(.*?)(\s*외)$/); return m ? al(k, m[1]) + m[2] : al(k, t); }).join("/") : v;
/* 색 체계: 장르(옷 14·시설 7)는 연한 채움, 상태·추가옵션 태그는 테두리형 */
const CAT_COLOR = {"캐주얼":"#0369A1","스트리트":"#1E3A8A","파스텔":"#F472B6","엘리건트":"#A21CAF","US레트로":"#F97316","록":"#B91C1C","코스프레":"#D946EF","포크로어":"#92400E","모드":"#4338CA","팝":"#CA8A04","고저스":"#BE185D","80년대레트로":"#65A30D","오리지널리티":"#15803D","사이버":"#14B8A6"};
const SEM_COLOR = {guest:"#2563EB", shop:"#059669", item:"#D97706", battle:"#DC2626", sp:"#7C3AED", fc:"#EA580C", done:"#0D9488", part:"#4F46E5", fix:"#0891B2", wrong:"#E11D48", req:"#DB2777", set:"#0F766E", mq:"#A16207", fav:"#D9567A"};
const semTag = (k, label) => `<span class="tag sem" style="--c:${SEM_COLOR[k]}">${label}</span>`;
const typeTag = t => `<span class="tag cat" style="--c:${TYPE_COLOR[t]||"#6B7280"}">${esc(t)}</span>`;
const catTag = k => `<span class="tag cat" style="--c:${CAT_COLOR[k]||"#6B7280"}">${esc(k)}</span>`;
const TYPE_COLOR = {"내추럴":"#D97706","쿨":"#3B82F6","큐트":"#EC4899","성숙":"#8B5CF6","레트로":"#EA580C","하드":"#475569","서브컬쳐":"#0891B2"};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ICON = {
  tool:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M14.5 5.5a4 4 0 00-5.2 5.2L4 16l4 4 5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/></svg>',
  upg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18V6M6.5 11.5L12 6l5.5 5.5M5 20.5h14"/></svg>',
  warn:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5L2.8 19.5h18.4L12 3.5z"/><path d="M12 10v4.2"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>`,
  carry:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0113.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 01-13.7 5.6L4 15.3M4 20v-4.7h4.7"/></svg>`,
  dots:`<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`,
  pen:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  tagic:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>`,
  sword:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 17.5 3 3 3-3-3-3"/><path d="M3 3l11 11"/><path d="m13 19 6-6"/><path d="M5 21l-2-2 4-4"/></svg>`,
  spark:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>`,
  star:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z"/></svg>`,
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev:'<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  fac:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 10l1.4-5h13.2L20 10M4 10v9h16v-9M4 10h16M9.5 19v-5h5v5"/></svg>',
  clo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 4l3 2 3-2 5 3-2 4-2-1v10H8V10l-2 1-2-4 5-3z"/></svg>',
  coord:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/></svg>',
  log:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8.5"/></svg>',
  up:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/></svg>',
  note:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  x:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z"/></svg>',
  search:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  ok:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};

Object.assign(ICON, window.__FMS_ICONS__ || {});

/* ---------- state ---------- */
const S = {
  tab:"clo", recSub:"contest", homeQ:"", homeOpen:"", homeCt:false, facType:"전체", facSt:"전체", facSort:"기본순", facQ:"", facOpen:null,
  people:{}, contests:[], itemPick:"", itemAlt:"", resetAsk:false, sheet:null, cp:{}, ih:{}, memo:null, memoEdit:false, battleRec:{}, btDraft:{}, btListAll:false, cloBt:null, cloBtView:false, btOpen:true, btNote:false, fcMode:"single", fcNoteOpen:false, fcDraft:{}, coordFixOpen:{}, upHl:null, facFcSel:[], facFcOpen:false, cEdit:null, cScore:"", cRes:"실패", cMsg:"", cMsgErr:false, cReset:false,
  rnKind:"시설", rnOld:"", rnNew:"", rnErr:"",
  cloCat:[], cloPat:[], cloMat:[], cloOpt:[], cloSlot:{}, cloExp:{}, cloMulti:false, cloRowMulti:{}, cloKind:["전체 옷"], cloSt:"미완료", cloQ:"", cloOpen:null, cloSp:false, names:{fac:{}, clo:{}, people:{}}, optDraft:{}, chkname:{}, chkscore:{}, scErr:"", scErr2:"", cbattle:{}, cyears:[], cyPick:{}, cyErr:"", cyAsk:null, cyEdit:null, coordDone:[], slotOpen:null, upMulti:false, upStaffs:[], cfxPart:{}, clofix:{}, cloField:{}, fcEdit:{}, facExp:{genre:true}, cloEdit:{}, optKind:{}, cfix:{}, cfxPick:{}, cfxKind:{},
  coordQ:"", coordOpen:[], coordSub:"req", setF:"전체", setG:"전체", setQ:"", setOpen:null, own:{pat:[],mat:[],opt:[]}, nmOpen:false, nmEdit:false, nmAll:false, logAll:false, confirmSync:false,
  fac:{}, clo:{}, logs:[], live:false
};
try{ const m = JSON.parse(localStorage.getItem("fms-ui")||"{}"); Object.assign(S, m); }catch(e){}
/* 의류 보기: cloKind = 겹쳐 고르는 [추가옵션, 전투 추천], cloSt = 전체|미완료|완료 */
if (!Array.isArray(S.cloKind)) S.cloKind = [];
if (S.cloSt==="추가옵션"){ S.cloKind = ["추가옵션"]; S.cloSt = "전체"; }
else if (S.cloSt==="전투 추천"){ S.cloKind = ["전투 추천"]; S.cloSt = "전체"; }
else if (S.cloSt==="전체 옷" || !["전체","미완료","완료"].includes(S.cloSt)) S.cloSt = "전체";
/* 보기 종류 이름 바꿈(제제 2026-12-02): 전투 추천 → 즐겨찾기, 코디 추천 → 손님 요청 */
const normKinds = L => [...new Set((L || []).map(k => ({"전투 추천":"즐겨찾기","코디 추천":"손님 요청"})[k] || k))];
S.cloKind = normKinds(S.cloKind);
/* 12-02 [전체 옷]이 켜고 끄는 버튼이 되면서, 예전 '전체 옷 + 액세서리'(["액세서리"])는 ["전체 옷","액세서리"]로 한 번만 옮김(기기마다) */
const KIND_V2 = (() => { try { return localStorage.getItem("fms-kindv2") === "1"; } catch(e){ return true; } })();
const kindV2 = L => (!KIND_V2 && L.length === 1 && L[0] === "액세서리") ? ["전체 옷", "액세서리"] : L;
let kindSrvFirst = true;  /* 서버 값은 처음 한 번만 옮김(그 뒤에는 '액세서리만'을 고른 그대로) */
S.cloKind = kindV2(S.cloKind); try { localStorage.setItem("fms-kindv2", "1"); } catch(e){}
/* ★ 특수 탭은 없앰(옵션 줄 "★ 특수 전체"로 대신) */
S.cloSp = false;
/* 특수 옵션 이름 변경: 호피 → 레오파드 */
["cloPat","cloMat","cloOpt"].forEach(k => { if (Array.isArray(S[k])) S[k] = alArr("recipe", S[k]); });
if (S.itemPick) S.itemPick = al("item", S.itemPick);
if (Array.isArray(S.cloOpt)){ const RN = {"호피":"레오파드","와펜":"자수 패치","고블랭직":"고블랭"}; S.cloOpt = S.cloOpt.map(x => RN[x] || x); }
/* 메인 클리어 포인트·회차 연계는 항상 접힌 상태로 시작 */
S.homeCp = false; S.homeIh = false; S.cpCapOpen = false; S.ihStaffOpen = false;
const facSts = () => Array.isArray(S.facSt) ? S.facSt : (S.facSt && S.facSt!=="전체" ? [S.facSt] : []);
/* 의류 선택 자동 저장(제제 2026-11-09): 장르·옷본·재료·옵션 선택이 바뀌면 ui/slots의 slot.all에 바로 저장, 다른 기기 변경은 바로 반영.
   selSig = 마지막으로 저장/반영한 선택. 서버 첫 응답 전(null)에는 저장하지 않음 */
let selSig = null, selTimer = null, selPending = false;
const curSel = () => ({cat:[...S.cloCat], pat:[...S.cloPat], mat:[...S.cloMat], opt:[...S.cloOpt]});
function autoSaveSel(){
  if (!db || selSig === null) return;
  if (S.peek) return;   /* 잠깐 보기 중에는 저장하지 않음: 원래 선택이 서버·다른 기기에 그대로 남는다 */
  const sig = JSON.stringify(curSel()); if (sig === selSig) return;
  selSig = sig; selPending = true; clearTimeout(selTimer);
  selTimer = setTimeout(() => { const all = curSel(); S.cloSlot = {...S.cloSlot, all, ...all};
    writeSerial("ui/slots", {slot:S.cloSlot}).catch(() => showNotice("선택을 저장하지 못했어요. 도구 > 저장에서 수동 저장해 주세요.")).finally(() => { selPending = false; }); }, 400);
}
const remember = () => { autoSaveSel(); try{ localStorage.setItem("fms-ui", JSON.stringify({spAuto:S.spAuto,cloSort:S.cloSort, peek:S.peek, needPick:S.needPick, needCk:S.needCk, pickAllOnce:S.pickAllOnce,reqX:S.reqX,mqG:S.mqG,tab:S.tab,facType:S.facType,facSt:S.facSt,facSort:S.facSort,facFcSel:S.facFcSel,facFcOpen:S.facFcOpen,facMode:S.facMode,coordHideDone:S.coordHideDone,cloBt:S.cloBt,cloBtView:S.cloBtView,btOpen:S.btOpen,facExpPin:S.facExpPin,...(S.facExpPin?{facExp:S.facExp,facFcOpen:S.facFcOpen}:{}),itemAlt:S.itemAlt,fcMode:S.fcMode,upMode:S.upMode,upQMode:S.upQMode,needMode:S.needMode,needSort:S.needSort,needRanks:S.needRanks,optCntOpen:S.optCntOpen,dvMore:S.dvMore,itemCnt:S.itemCnt,itemSort:S.itemSort,subPopSec:S.subPopSec,uflCardOpen:S.uflCardOpen,rowLock:S.rowLock,setView:S.setView,setAll:S.setAll,upStaff:S.upStaff,upOpt:S.upOpt,upMulti:S.upMulti,upStaffs:S.upStaffs,goalSt:S.goalSt,guTab:S.guTab,guLast:S.guLast,coModal:S.coModal,itemPick:S.itemPick,cloCat:S.cloCat,cloPat:S.cloPat,cloMat:S.cloMat,cloOpt:S.cloOpt,cloSlot:S.cloSlot,cloExp:S.cloExp,cloExpV2:S.cloExpV2,cloMulti:S.cloMulti,cloAllShow:S.cloAllShow,spFold:S.spFold,cloRowMulti:S.cloRowMulti,cloSt:S.cloSt,cloKind:S.cloKind,cntMode:S.cntMode,recSub:S.recSub,coordSub:S.coordSub,setF:S.setF,setG:S.setG})); }catch(e){} };
if (S.facType!=="전체" && S.facType!=="우선개량" && !(S.facType in TYPE_COLOR)) S.facType = "전체";
if (!Array.isArray(S.cloCat)) S.cloCat = S.cloCat && S.cloCat!=="전체" ? [S.cloCat] : [];
if (!Array.isArray(S.cloPat)) S.cloPat = S.cloPat && S.cloPat!=="전체" ? [S.cloPat] : [];
S.cloPat = S.cloPat.filter(k => k !== "액세서리");  /* 옷본 줄에서 액세서리 뺌(2026-12-02) */
S.cloCat = S.cloCat.map(k => k==="포클로어" ? "포크로어" : k).filter(k => DATA.clo.some(c => c.c===k));
if (!Array.isArray(S.upStaffs)) S.upStaffs = [];
/* 2026-11-06 제제 결정: 의류 칩 줄은 모두 다중 선택이 기본(한 번만 켬, 이후엔 고른 대로) */
try{ if (localStorage.getItem("fms-v2-multi") !== "1"){ S.cloMulti = true; localStorage.setItem("fms-v2-multi", "1"); } }catch(e){}
/* 의류 필터는 열 때마다 전부 접힌 상태로 시작(선택은 유지) */
/* 의류 장르·옷본·재료·옵션 줄: 기본은 전체 펼침, 접으면 그 상태를 기억(제제 2026-11-19). 예전엔 열 때마다 접혔음 → 한 번만 펼침으로 바꿔 줌 */
if (!S.cloExpV2 || !S.cloExp || typeof S.cloExp !== "object"){ S.cloExp = {cat:true, pat:true, mat:true, opt:true}; S.cloExpV2 = true; }
if (innerWidth < 740) S.cloExp = {}; /* 휴대폰은 앱을 열 때 칩 줄 접힘(제제 2026-12-23) */
S.btOpen = false;
if (S.facSort==="타입순") S.facSort = "장르순";
if (S.facSort==="필요 적은순") S.facSort = "좋음 적은순";
const tabFromHash = location.hash.replace("#","");
const OLD_TAB = {contest:"contest", info:"contest", log:"log"};
if (S.recSub==="info" || S.recSub==="battle") S.recSub = "contest";
/* 2026-11-06 개편: 메인·기록 탭을 없애고 도구 탭으로. 예전 주소·저장값은 새 탭으로 넘김 */
const TAB_MAP = {home:"clo", rec:"tool"};
const TAB_KEYS = ["clo","fac","coord","tool"];
if (OLD_TAB[S.tab]){ S.recSub = OLD_TAB[S.tab]; S.tab = "tool"; }
if (TAB_MAP[S.tab]) S.tab = TAB_MAP[S.tab];
if (TAB_KEYS.includes(tabFromHash)) S.tab = tabFromHash;
else if (TAB_MAP[tabFromHash]) S.tab = TAB_MAP[tabFromHash];
else if (OLD_TAB[tabFromHash]){ S.tab = "tool"; S.recSub = OLD_TAB[tabFromHash]; }
if (!TAB_KEYS.includes(S.tab)) S.tab = "clo";

/* 인물: 코디 요청 이름에서 ①②③④ 번호를 떼어 기본 이름으로 묶음. people = {원래 기본이름: 현재 이름} */
const NUM_RE = /\s*[①②③④⑤⑥⑦⑧⑨⑩]+\s*$/;
DATA.coord.forEach(c => { const m = c.p.match(NUM_RE); c.pb = c.p.replace(NUM_RE, "").trim(); c.ps = m ? m[0].trim() : ""; });
const BASE_PEOPLE = [...new Set(DATA.coord.map(c => c.pb))];
const curPerson = base => S.people[base] ?? base;
const peopleNow = () => [...new Set(BASE_PEOPLE.map(curPerson))];
const coordName = c => curPerson(c.pb) + (c.ps ? c.ps : "");
const withNames = text => { let t = text || ""; for (const [b, n] of Object.entries(S.people)) if (b !== n) t = t.split(b).join(n); return t; };
const facName = f => S.names.fac[f.id] ?? f.name;
const facDone = f => S.fac[f.id]?.done ?? f.done;
/* 40P 우선개량 체크(새 노트): 태그 옆 작은 체크. 회차별 runs/rN/fac/f{id}.p40 */
const p40Done = f => !!S.fac[f.id]?.p40;
const p40Tag = f => `<span class="tag p40${p40Done(f)?" on":""}" title="40P로 포인트 2 업그레이드">40P<span class="p40ck" role="checkbox" tabindex="0" aria-checked="${p40Done(f)}" aria-label="${esc(facName(f))} 40P 업그레이드 했음" data-p40ck="${f.id}">${p40Done(f)?"✓":""}</span></span>`;
function toggleP40(id){ const f = DATA.fac.find(x => x.id===id); if (!f) return; const on = !p40Done(f);
  persist("fac", id, {p40: on}); toast(on?"40P 업그레이드 체크":"40P 체크 해제"); }
/* 앱 버전(제제 2026-12-17): 화면 맨 아래 출처 밑에 작게. 배포할 때마다 마지막 자리를 올리고, 배포했다고 알릴 때 이 번호를 같이 말한다 */
const APP_VER = "1.0.90";
{ const e = document.getElementById("appVer"); if (e) e.textContent = `v${APP_VER}`; const h = document.getElementById("hdrVer"); if (h) h.textContent = `v${APP_VER}`; }
const SP_OPTS = ["카모플라주","폼폼","자수","레오파드","보타이","스터드","고블랭","게리코튼","하네스","자수 패치","크로스","나사와 볼트","찐빵"];
const isSp = c => SP_OPTS.includes(c.o);
/* 체크 대상: 추가옵션이 있는 옷(시트 반영) + 특수 옵션 옷(노트 전용). 예전 특수옵션 체크(sp)는 읽기만 하고 clo로 합쳐 씀 */
const isOptKind = c => c.done !== null || isSp(c);
const isBtKind = c => battleOf(c) >= 0;
/* 액세서리(제제 2026-12-02): 전부 체크 대상. 옷본 줄에서 빼고 보기 줄의 [액세서리] 버튼으로 봄(옷본 선택과 상관없이 나옴) */
const isAcc = c => c.p === "액세서리";
/* 코디 추천: 코디 요청(수정 반영)에 들어 있는 옷. "A/B", "A 외" 같은 표기는 나눠서 비교 */
let _coSet = null, _coKey = "";
/* 이름이 같은 옷(예: 코튼 팬츠 #136 갈색·#144 파랑)이 있어서, 직접 고치지 않은 칸은 표의 옷 번호(c.ids)로 비교하고
   번호가 없거나 직접 고친 칸만 이름으로 비교(2026-11-09) */
const coordPartIds = (c, k) => (!S.cfix[c.id]?.["p"+k] && c.ids?.[k]?.length) ? c.ids[k] : null;
const coordPartNames = (c, k) => String(cPart(c, k) || "").split("/").map(v => v.replace(/\s*외$/,"").trim()).filter(Boolean);
const coordHasClo = (r, c) => { const names = [c.n, cloName(c)];
  return ["t","b","o","a"].some(k => { const ids = coordPartIds(r, k); return ids ? ids.includes(c.id) : coordPartNames(r, k).some(v => names.includes(v)); }); };
const coordCloSet = () => {
  const key = JSON.stringify(S.cfix) + JSON.stringify(S.names.clo);
  if (_coSet && _coKey === key) return _coSet;
  const set = new Set(), ids = new Set();
  DATA.coord.forEach(c => ["t","b","o","a"].forEach(k => { const pi = coordPartIds(c, k); if (pi) pi.forEach(x => ids.add(x)); else coordPartNames(c, k).forEach(v => set.add(v)); }));
  set.ids = ids; _coSet = set; _coKey = key; return set;
};
/* 별 붙인 코디 세트(제제 2026-12-02, ${RUN}/ui/setstar {ids}): 그 세트 옷도 '코디 추천'에 넣음 */
let _stSet = new Set(), _stKey = "";
const starCloIds = () => { const L = S.setStar || [], k = L.join(","); if (k === _stKey) return _stSet;
  _stKey = k; _stSet = new Set((DATA.sets || []).filter(x => L.includes(x.id)).flatMap(x => x.clothes || [])); return _stSet; };
const isReqKind = c => { const st = coordCloSet(); return st.ids.has(c.id) || st.has(c.n) || st.has(cloName(c)); };
/* 즐겨찾기 = 코디 세트 즐겨찾기(★)의 옷 + 옷마다 직접 붙인 별(ui/clostar {ids}, 회차 공용) */
const isFavKind = c => starCloIds().has(c.id) || (S.cloStar || []).includes(c.id);
const isCoKind = c => isReqKind(c) || isFavKind(c);
/* 실제 전투 슬롯에 등록된 옷인지 */
const btWorn = c => { const nm = [c.n, cloName(c)]; return Object.values(S.battleRec || {}).some(r => Object.values(r.slots || {}).some(v => v && nm.includes(v.n))); };
/* 체크 대상: 추가옵션·특수 옵션 옷 + 전투 추천 옷 */
const tracked = c => isOptKind(c) || isReqKind(c) || isFavKind(c) || isAcc(c);
const cloDone = c => S.clo[c.id]?.done ?? c.done ?? false;
const needOf = f => ITEMS.filter((_,i) => f.m[i] === "◎");
const badOf = f => ITEMS.filter((_,i) => f.m[i] === "×");
const putOf = f => S.fac[f.id]?.put || [];
/* 화면 표시용: 완료된 시설은 상성 좋음 항목을 전부 넣은 것으로 보여줌 */
const putShown = f => facDone(f) ? [...new Set([...putOf(f), ...needOf(f)])] : putOf(f);
const facPartial = f => !facDone(f) && putOf(f).some(i => needOf(f).includes(i));
const goodOf = f => ITEMS.filter((_,i) => f.m[i] === "◯");

/* ---------- db ---------- */
let db = null;
/* 변경 기록 구독(2026-11-27 읽기 한도 초과): 열 때마다 500건을 다시 읽어서, 평소엔 최근 80건만 받고
   도구 > 관리나 '전체 기록 보기'를 열 때만 500건으로 늘린다 */
const LOG_SMALL = 80, LOG_FULL = 500;
let logUnsub = null, logLimit = 0;
function subLog(n){
  if (!db || n <= logLimit) return;
  logLimit = n; const prev = logUnsub;
  logUnsub = db.collection("log").orderBy("t","desc").limit(n).onSnapshot(s => { S.logs = s.docs.map(d => ({_id:d.id, ...d.data()})); render(); }, () => setSync(false, "연결 끊김"));
  if (prev) setTimeout(prev, 0);
}
/* 클릭 기록 상태(아래 "클릭 기록" 참고). 시작할 때 도구 > 화면을 바로 그릴 수 있어서 맨 위에 둠 */
const CLK_KEY = "fms-clicklog-off";
const clkOff = () => { try{ return localStorage.getItem(CLK_KEY) === "1"; }catch(e){ return false; } };
/* 클릭 기록은 서버에 보내지 않고 이 기기에만 모은다(제제 2026-11-11: 기기를 바꿀 때 파일로 받아 Claude에게 전달).
   체크 같은 진행 데이터는 지금처럼 서버에 저장. 기기 저장 공간을 생각해 최근 6,000건까지만 둔다 */
const CLK_LOCAL = "fms-clicklog-local-v1", CLK_CAP = 6000;
const clkLoad = () => { try{ return JSON.parse(localStorage.getItem(CLK_LOCAL) || "[]"); }catch(e){ return []; } };
const clkStore = docs => { let n = docs.reduce((a, d) => a + (d.ev?.length || 0), 0); while (n > CLK_CAP && docs.length > 1){ n -= docs.shift().ev?.length || 0; }
  try{ localStorage.setItem(CLK_LOCAL, JSON.stringify(docs)); return true; }catch(e){ return false; } };
const clkCount = () => clkLoad().reduce((a, d) => a + (d.ev?.length || 0), 0);
const CLK = { sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), seq: 0, buf: [], sent: 0 };
const queue = {};
/* 저장 실패 원인 보기(2026-11-26): 마지막 실패한 경로와 오류 코드를 기억해 두고 안내 뒤에 붙인다 */
let lastWErr = null;
function writeSerial(path, data){
  const prev = queue[path] || Promise.resolve();
  const p = prev.catch(()=>{}).then(() => db.doc(path).set(data)).catch(e => { lastWErr = {path, code: e?.code || e?.name || "?", msg: String(e?.message || e).slice(0, 120), t: Date.now()}; try{ console.error("write fail", path, e); }catch(_){} throw e; });
  queue[path] = p; return p;
}
async function persist(kind, id, patch, logEntry){
  const store = kind === "fac" ? S.fac : S.clo;
  store[id] = {...(store[id]||{}), ...patch};
  /* 펼쳐 둔 줄에서 상태를 바꾸면(옷 완료, 시설 완료·넣은 아이템·40P 등) 그 줄은 다시 접음(제제 2026-12-10) */
  if (kind === "clo" && S.cloOpen === id) S.cloOpen = null;
  if (kind === "fac" && S.facOpen === id) S.facOpen = null;
  render();
  if (!db) return;
  try{
    await writeSerial(`${RUN}/${kind}/${kind[0]}${id}`, store[id]);
    if (logEntry) await db.collection("log").add({...logEntry, t:Date.now(), synced: logEntry.synced ?? false, by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 의류 보기(전체 옷·추가옵션·전투 추천·코디 추천 / 미완료·완료)는 기기 사이에서 같게(ui/cloview, 2026-11-18 제제).
   새 회차를 시작하면 기본값(추가옵션·전투 추천·코디 추천 + 미완료)으로 */
/* 새 회차·처음 열 때 의류 보기 기본값: 전체 옷(제제 2026-12-16, 예전엔 추가옵션·손님 요청·즐겨찾기) */
const CLOVIEW_DEFAULT = { kind:["전체 옷"], st:"미완료" };
function saveCloView(){ if (db) writeSerial("ui/cloview", {kind:S.cloKind || [], st:S.cloSt, t:Date.now()}).catch(() => {}); }
function saveCoordOpen(){ if (db) writeSerial("ui/coordopen", {list:S.coordOpen, hide:!!S.coordHideDone, t:Date.now()}).catch(()=>{}); }
function showNotice(msg){ const n=$("#notice");
  if (msg && /저장하지 못했/.test(msg) && lastWErr && Date.now() - lastWErr.t < 15000) msg += ` (${lastWErr.code} · ${lastWErr.path.replace(/^runs\/r\d+\//, "")}${lastWErr.code === "invalid-argument" || lastWErr.code === "?" ? ` · ${lastWErr.msg}` : ""})`;
  n.textContent=msg; n.hidden=!msg; }

(async () => {
  const cl = window.claude;
  db = cl && cl.use ? await cl.use("db") : null;
  if (!db){
    setSync(false, "이 화면에서는 저장 안 됨");
    showNotice("저장소에 연결하지 못했어요. 로그인 상태를 확인하고 새로 고쳐 주세요.");
    return;
  }
  setSync(true, "저장됨");
  const fail = () => setSync(false, "연결 끊김");
  /* 회차 정보를 먼저 받고(첫 응답) 그 run 경로로 나머지를 구독. 이후 다른 기기에서 run이 바뀌면 새로고침 */
  let runReady = false;
  let gotMeta = false;
  const keepRun = md => { try{ if (md?.run) localStorage.setItem("fms-run", md.run); if (md?.n) localStorage.setItem("fms-roundn", String(md.n)); }catch(e){} };
  await new Promise(res => { let first = true; const fin = () => { if (first){ first = false; res(); } };
    db.doc("meta/round").onSnapshot(s => { const md = s.exists ? s.data() : null;
      if (!gotMeta){ gotMeta = true; keepRun(md);
        /* 5초 안에 못 받아 기억한 경로로 먼저 열었는데 실제 회차가 다르면, 바로 새로 고쳐 맞는 회차로 */
        if (!first && md?.run && md.run !== RUN){ location.reload(); return; }
        if (md?.run) RUN = md.run; if (md?.n) S.roundNo = +md.n; S.prevRun = md?.prevRun || null; runReady = true; fin(); render(); return; }
      keepRun(md);
      if (runReady && md?.run && md.run !== RUN){ location.reload(); return; }
      if (md?.n){ S.roundNo = +md.n; render(); } }, () => fin());
    setTimeout(() => { if (!gotMeta) runReady = true; fin(); }, 5000); });
  db.collection(`${RUN}/fac`).onSnapshot(s => { S.fac = Object.fromEntries(s.docs.map(d => { const v = {...d.data()}; if (v.put) v.put = alArr("item", v.put); return [+d.id.slice(1), v]; })); render(); }, fail);
  db.collection(`${RUN}/clo`).onSnapshot(s => { S.clo = Object.fromEntries(s.docs.map(d => { const v = {...d.data()};
    if (v.opt){ const o = {...v.opt}; if (o.guest) o.guest = o.guest.replace(/^(.*?)(\s*\(.*\))?$/, (m, a, b) => al("person", a) + (b || "")); if (o.likeDetail) o.likeDetail = alSlash("fac", o.likeDetail); v.opt = o; }
    return [+d.id.slice(1), v]; })); render(); }, fail);
  /* 선택 저장 칸: 기기 간 공유 (예전엔 브라우저에만 저장했으므로, 서버가 비어 있으면 이 기기 것을 올림) */
  let slotFirst = true;
  db.doc("ui/slots").onSnapshot(s => {
    const remote = s.exists ? (s.data().slot || {}) : null;
    if (slotFirst && !remote && Object.keys(S.cloSlot||{}).length){ writeSerial("ui/slots", {slot:S.cloSlot}).catch(()=>{}); }
    else if (remote) { S.cloSlot = slotAlias(remote);
      const a = S.cloSlot.all;
      if (a && typeof a === "object" && !selPending){ const sig = JSON.stringify({cat:a.cat||[], pat:a.pat||[], mat:a.mat||[], opt:a.opt||[]});
        if (S.peek){ Object.keys(ROWF).forEach(k => { S.peek[k] = [...(a[k]||[])]; }); }   /* 잠깐 보기 중: 돌아갈 선택만 서버 값으로 맞춤 */
        else if (sig !== JSON.stringify(curSel())){ Object.entries(ROWF).forEach(([k,f]) => { S[f] = [...(a[k]||[])]; if (S[f].length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, [k]:true}; }); }
        selSig = sig; }
      render(); }
    if (selSig === null) selSig = JSON.stringify(curSel());
    slotFirst = false;
  }, fail);
  db.collection("battles").onSnapshot(s => { S.battleRec = Object.fromEntries(s.docs.map(d => { const v = {...d.data()}; const k = d.id.slice(1), i = /^\d+$/.test(k) ? +k : k;
    /* 예전 조건(스프레드시트 표기)을 그대로 저장한 것은 버리고 사이트 조건을 씀 */
    if (v.cond && DATA.battles[i] && v.cond === DATA.battles[i].legacyCond) delete v.cond;
    if (v.slots) v.slots = Object.fromEntries(Object.entries(v.slots).map(([k, x]) => [k, x && x.n ? {...x, n: al("clo", x.n)} : x]));
    const wear = t => t && t.wear ? {...t, wear: t.wear.map(w => ({...w, n: al("clo", w.n)}))} : t;
    if (v.tries) v.tries = v.tries.map(wear); if (v.prev) v.prev = v.prev.map(wear);
    return [i, v]; })); render(); }, fail);
  db.collection("cbattle").onSnapshot(s => { S.cbattle = Object.fromEntries(s.docs.map(d => { const v = {...d.data()}; if (v.name) v.name = al("battle", v.name); return [+d.id.slice(1), v]; })); render(); }, fail);
  db.collection("cyear").onSnapshot(s => { S.cyears = s.docs.map(d => ({_id:d.id, ...d.data()})); render(); }, fail);
  [1,2,3,4,5].forEach(n => db.doc(`layslots/s${n}`).onSnapshot(s => { S.laySlots = {...(S.laySlots||{}), [n]: s.exists ? s.data() : null}; render(); }, () => {}));
  db.doc("ui/cloview").onSnapshot(s => { if (!s.exists){ kindSrvFirst = false; return; } const v = s.data(); if (Array.isArray(v.kind)){ S.cloKind = kindSrvFirst ? kindV2(normKinds(v.kind)) : normKinds(v.kind); kindSrvFirst = false; } if (v.st) S.cloSt = v.st; remember(); render(); }, () => {});
  db.doc("ui/clopin").onSnapshot(s => { if (!s.exists){ const m = cloPin(); /* 동기화 전에 이 기기에서 고정해 둔 것이 있으면 올림 */ if (m.top.length || m.bot.length || m.step.length) writeSerial("ui/clopin", {top: m.top, bot: m.bot, step: m.step, t: Date.now()}).catch(() => {}); return; } const v = s.data(); try{ localStorage.setItem("fms-clopin", JSON.stringify({run: RUN, top: v.top || [], bot: v.bot || [], step: v.step || []})); }catch(e){} render(); }, () => {});
  db.doc("ui/coordopen").onSnapshot(s => { if (!s.exists) return; const v = s.data(); S.coordOpen = v.list || []; S.coordHideDone = !!v.hide; render(); }, () => {});
  db.doc("ui/layout").onSnapshot(s => { S.layout = {rects: (s.exists && s.data().rects) || []}; render(); }, () => {});
  /* 칩 순서는 해금 순서로 고정(순서 수정 기능을 뺐으므로 ui/chiporder는 읽지 않음, 문서는 그대로 둠) */
  db.doc("ui/optcnt").onSnapshot(s => { const dd = (s.exists && s.data()) || {}, c = dd.counts || {}; S.optCnt = Object.fromEntries(Object.entries(c).map(([k, v]) => [al("recipe", k), v])); S.optPicks = (dd.picks || []).filter(id => CLO_BY_ID.has(id)); render(); }, () => {});
  db.doc("meta/verify").onSnapshot(s => { S.verifyDone = (s.exists && s.data().done) || {}; render(); }, () => {});
  db.doc(`${RUN}/ui/recipes`).onSnapshot(s => { const d = (s.exists && s.data()) || {}; S.own = {pat:alArr("recipe", d.pat||[]), mat:alArr("recipe", d.mat||[]), opt:alArr("recipe", d.opt||[])}; render(); }, () => {});
  db.collection(`${RUN}/mannequins`).onSnapshot(s => { S.mq = Object.fromEntries(s.docs.filter(d => /^m\d+$/.test(d.id)).map(d => [+d.id.slice(1), d.data()])); S.mqBuilt = Object.fromEntries(s.docs.filter(d => /^r\d+k\d+$/.test(d.id)).map(d => [d.id, d.data()])); render(); }, () => {});
  db.doc(`${RUN}/ui/goals`).onSnapshot(s => { S.goals = (s.exists && s.data()) || null; render(); }, () => {});
  db.doc(`${RUN}/ui/now`).onSnapshot(s => { S.now = (s.exists && s.data()) || null; render(); }, () => {});
  db.doc(`${RUN}/ui/mqcfg`).onSnapshot(s => { S.mqCfg = (s.exists && s.data()) || null; render(); }, () => {});
  /* 달별 진행 기록(제제 2026-11-24): 달을 넘길 때마다 그때 상태를 남김. 지난 회차 기록과 비교 */
  db.doc(`${RUN}/ui/months`).onSnapshot(s => { S.months = ((s.exists && s.data()) || {}).m || {}; render(); }, () => {});
  if (S.prevRun) db.doc(`${S.prevRun}/ui/months`).onSnapshot(s => { S.monthsPrev = ((s.exists && s.data()) || {}).m || {}; render(); }, () => {});
  db.doc("ui/examreq").onSnapshot(s => { S.examReq = ((s.exists && s.data()) || {}).req || {}; render(); }, () => {});
  db.doc(`${RUN}/ui/snapidx`).onSnapshot(s => { S.snapIdx = ((s.exists && s.data()) || {}).list || []; render(); }, () => {});
  db.doc(`${RUN}/ui/exams`).onSnapshot(s => { S.exams = ((s.exists && s.data()) || {}).done || []; render(); }, () => {});
  db.doc("ui/btsets").onSnapshot(s => { S.btSets = ((s.exists && s.data()) || {}).list || []; render(); }, () => {});
  db.doc(`${RUN}/ui/trendcol`).onSnapshot(s => { S.trendCol = ((s.exists && s.data()) || {}).m || {}; render(); }, () => {});
  db.doc("ui/clostar").onSnapshot(s => { S.cloStar = ((s.exists && s.data()) || {}).ids || []; render(); }, () => {});
  /* 별 세트는 회차가 바뀌어도 이어감(제제 2026-12-02) → 공용 ui/setstar. 처음엔 이번 회차 칸(runs/rN/ui/setstar)에 붙인 별을 옮겨 옴 */
  { let runIds = null, common = undefined; const merge = () => { if (common !== null || !runIds?.length) return; common = runIds; S.setStar = runIds; render(); writeSerial("ui/setstar", {ids:runIds, t:Date.now()}).catch(() => {}); };
    db.doc("ui/setstar").onSnapshot(s => { common = s.exists ? (s.data().ids || []) : null; if (common) { S.setStar = common; render(); } else merge(); }, () => {});
    db.doc(`${RUN}/ui/setstar`).onSnapshot(s => { runIds = ((s.exists && s.data()) || {}).ids || []; merge(); }, () => {}); }
  db.doc(`${RUN}/ui/mqacc`).onSnapshot(s => { S.mqAcc = ((s.exists && s.data()) || {}).ids || []; render(); }, () => {});
  db.doc(`${RUN}/ui/sppath`).onSnapshot(s => { S.spDone = ((s.exists && s.data()) || {}).done || []; render(); }, () => {});
  db.doc(`${RUN}/misc/coord`).onSnapshot(s => { S.coordDone = (s.exists && s.data().list) || []; S.coordStep = (s.exists && s.data().step) || {}; render(); }, fail);
  db.collection("coordfix").onSnapshot(s => { S.cfix = Object.fromEntries(s.docs.map(d => { const v = {...d.data()}; ["pt","pb","po","pa"].forEach(k => { if (v[k]) v[k] = alSlash("clo", v[k]); }); return [+d.id.slice(1), v]; })); render(); }, fail);
  let fcFirst = true;
  db.collection("chkscore").onSnapshot(s => { S.chkscore = Object.fromEntries(s.docs.map(d => [+d.id.slice(1), d.data()]));
    if (fcFirst){ fcFirst = false; if (S.tab === "fac" && S.facMode === "fc") fcAutoSel(); } render(); }, fail);
  db.collection("checks").onSnapshot(s => { S.chkname = Object.fromEntries(s.docs.map(d => [+d.id.slice(1), d.data()])); render(); }, fail);
  db.collection("clofix").onSnapshot(s => { S.clofix = Object.fromEntries(s.docs.map(d => { const v = {...d.data()}; ["p","m","o"].forEach(k => { if (v[k]) v[k] = al("recipe", v[k]); }); return [+d.id.slice(1), v]; })); applyCloFix(); render(); }, fail);
  subLog(LOG_SMALL);
  db.doc("names/all").onSnapshot(s => { const d = (s.exists && s.data()) || {}; S.names = {fac:{}, clo:{}, people:{}, ...d}; S.people = S.names.people; render(); }, fail);
  db.collection("contest").onSnapshot(s => { S.contests = s.docs.map(d => ({_id:d.id, ...d.data()})); render(); }, fail);
  db.doc("calc/clear").onSnapshot(s => { if (document.activeElement?.id?.startsWith("cp-")) return; S.cp = (s.exists && s.data()) || {}; render(); }, fail);
  db.doc("memo/reset").onSnapshot(s => { S.memo = (s.exists && s.data()) || null; render(); }, fail);
  db.doc("calc/carry").onSnapshot(s => { if (document.activeElement?.id?.startsWith("ih-")) return; S.ih = (s.exists && s.data()) || {}; render(); }, fail);
})();

async function saveNames(patch){ S.names = {...S.names, ...patch}; S.people = S.names.people; render(); if (db) await writeSerial("names/all", S.names); }
async function renamePerson(oldName, nn){
  nn = nn.trim();
  const bases = BASE_PEOPLE.filter(b => curPerson(b) === oldName);
  if (!bases.length || !nn || nn === oldName) return;
  const map = {...S.people}; bases.forEach(b => map[b] = nn);
  const n = DATA.coord.filter(c => bases.includes(c.pb)).length;
  toast(`${oldName} → ${nn} · 코디 ${n}건 함께 바꿨어요`);
  try{
    await saveNames({people:map});
    if (!db) return;
    await db.collection("log").add({kind:"person", id:bases.join(","), name:nn, from:oldName, to:nn, t:Date.now(), synced:false, by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}

const GRADES = ["초급","중급","상급","우주급"];
const CONTESTS = [["charm","매력 그랑프리"],["staff","직원 페스티벌"],["shop","숍 어워드"],["model","모델 쇼"],["quality","품질 콘테스트"]];
const cKey = (c, gi) => `${c}-g${gi+1}`;
const cRec = key => S.contests.find(r => r._id === key);
/* 규칙: 성공은 실패를 덮어씀. 실패끼리는 더 높은 점수만 갱신. 이미 성공이면 실패는 무시, 성공 점수는 새 값으로 */
function contestDecide(cur, score, result){
  if (!cur) return {ok:true};
  if (result === "성공") return cur.result === "성공" && cur.score === score ? {ok:false, why:"같은 기록이 이미 있어요"} : {ok:true};
  if (cur.result === "성공") return {ok:false, why:`이미 ${cur.score.toLocaleString("ko-KR")}점으로 성공한 기록이 있어서 그대로 뒀어요`};
  if (score <= cur.score) return {ok:false, why:`기존 실패 점수 ${cur.score.toLocaleString("ko-KR")}점보다 높지 않아서 그대로 뒀어요`};
  return {ok:true};
}
async function saveContest(key){
  const score = Number(String(S.cScore).replace(/[^\d]/g, ""));
  if (!S.cScore.trim() || !Number.isFinite(score) || score <= 0){ S.cMsg = "점수를 숫자로 입력해 주세요"; S.cMsgErr = true; render(); return; }
  const cur = cRec(key);
  const dec = contestDecide(cur, score, S.cRes);
  if (!dec.ok){ S.cMsg = dec.why; S.cMsgErr = false; render(); return; }
  const [c, g] = key.split("-g");
  const rec = {contest:c, grade:GRADES[+g-1], score, result:S.cRes, t:Date.now(), by:"app", prev: cur ? {score:cur.score, result:cur.result} : null, hist: cHistNext(cur), ...(S.cFrom && S.cFrom.score === score ? {from:S.cFrom.from} : {})};
  S.contests = [...S.contests.filter(r => r._id !== key), {_id:key, ...rec}];
  S.cEdit = null; S.cScore = ""; S.cFrom = null; S.cMsg = ""; render();
  toast(`${CONTESTS.find(x=>x[0]===c)[1]} ${rec.grade} ${score.toLocaleString("ko-KR")}점 ${rec.result} 저장`);
  if (db) try{ await writeSerial("contest/"+key, rec); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function resetContest(key){
  S.contests = S.contests.filter(r => r._id !== key); S.cEdit = null; S.cReset = false; S.sheet = null; render();
  if (db) try{ await db.doc("contest/"+key).delete(); }catch(e){}
}
/* 지금 저장: 앱 상태를 저장소에 다시 전부 써서 혹시 빠진 변경이 없게 함 */
async function saveAll(){
  if (!db){ showNotice("미리보기에서는 저장할 수 없어요."); return; }
  const btn = document.querySelector('[data-act="saveall"]') || $("#saveAll"); btn.disabled = true; btn.textContent = "저장 중…";
  const w = []; const put = (path, data) => w.push(writeSerial(path, data));
  Object.entries(S.fac).forEach(([id,v]) => put(`${RUN}/fac/f${id}`, v));
  Object.entries(S.clo).forEach(([id,v]) => put(`${RUN}/clo/c${id}`, v));
  Object.entries(S.clofix).forEach(([id,v]) => { if (Object.keys(v).length) put(`clofix/c${id}`, v); });
  Object.entries(S.chkname).forEach(([id,v]) => put(`checks/k${id}`, v));
  Object.entries(S.chkscore).forEach(([id,v]) => put(`chkscore/k${id}`, v));
  Object.entries(S.cbattle).forEach(([id,v]) => put(`cbattle/c${id}`, v));
  Object.entries(S.cfix).forEach(([id,v]) => put(`coordfix/k${id}`, v));
  put(`${RUN}/misc/coord`, {list:S.coordDone, step:S.coordStep || {}}); put("names/all", S.names);
  /* 기기에는 바로 저장되고(Firestore 기기 캐시), 서버 확인은 네트워크에 따라 늦을 수 있다 → 6초 넘으면 안내하고 버튼을 풀어 준다 */
  let slow = setTimeout(() => { slow = null; btn.disabled = false; btn.textContent = "지금 저장"; toast("이 기기에는 저장됐어요. 서버로 보내는 중이라 조금 걸려요(연결되면 자동으로 올라가요)"); }, 6000);
  const r = await Promise.allSettled(w); const bad = r.filter(x => x.status==="rejected").length;
  if (!slow){ if (bad) showNotice(`${bad}건을 서버에 저장하지 못했어요. 도구 > 저장 > 진행 데이터 백업으로 파일을 받아 두세요.`); else toast(`${w.length}건 모두 서버에 올렸어요`); return; }
  clearTimeout(slow);
  btn.disabled = false; btn.textContent = "지금 저장";
  if (bad) showNotice(`${bad}건을 저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.`); else toast(`${w.length}건 모두 저장했어요`);
}
function setSync(on, txt){ if (window.__FMS_PREVIEW__) txt = "미리보기"; const el=$("#sync"); el.classList.toggle("on", on); el.classList.toggle("quiet", txt === "저장됨"); el.title = txt; el.querySelector("span").textContent=txt; }

/* ---------- actions ---------- */
let undoFn = null, toastT = null;
/* 안내 글은 " · "로 나뉜 토막마다 한 덩어리(제제 2026-12-17): 길어서 두 줄이 되면 토막 사이에서만 줄이 바뀌고, 낱말 중간에서 안 끊긴다. 줄 길이는 CSS가 고르게 맞춤 */
function toastSet(msg){ const m = $("#toastMsg"); m.textContent = ""; String(msg ?? "").split(" · ").forEach(t => toastAdd(t)); }
function toastAdd(t){ const m = $("#toastMsg"), last = [...m.querySelectorAll(".tseg")].pop(); if (last) last.insertAdjacentHTML("beforeend", `<i class="tsep"> ·</i>`);
  /* 특수옵션을 가리키는 ★ 글자는 특수옵션 아이콘으로(제제 2026-12-17) */
  const e = document.createElement("span"); e.className = "tseg"; String(t).split(/★\s*/).forEach((x, i) => { if (i) e.insertAdjacentHTML("beforeend", spIc()); e.append(x); }); m.insertBefore(e, m.querySelector(".toast-rk")); }
const spIc = () => `<i class="bi bi-sp spi" aria-label="특수옵션">${BI.sp}</i>`;
/* 부가 알림은 글 대신 아이콘 하나씩(제제 2026-12-17): 칼 = 전투 세트 완료, 반짝 = 특수옵션 선택 자동 해제, 트로피 = 마네킹 완성, R = 랭크의 만든 옷 조건 */
/* 랭크 아이콘도 다른 아이콘처럼 선 그림(제제 2026-12-17): 둥근 네모 안의 R */
const EXAM_IC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6V16c1.4 1.4 3.3 2 5.5 2s4.1-.6 5.5-2v-4.4"/><path d="M21.5 9.5v5"/></svg>`;
const RK_IC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M9.5 16.5v-9h3.2a2.6 2.6 0 0 1 0 5.2H9.5m3.4 0 2.3 3.8"/></svg>`;
function toastIc(k, html, title){ const m = $("#toastMsg"); if (m.querySelector(`.toast-ic.ti-${k}`)) return; const e = document.createElement("i"); e.className = `toast-ic ti-${k}`; e.innerHTML = html; e.title = title; m.insertBefore(e, m.querySelector(".toast-rk")); }
function toast(msg, undo){
  if (S.sheet && S.sheet.kind!=="fc" && S.sheet.kind!=="clo" && S.sheet.kind!=="coord"){ S.sheet = null; render(); }
  toastSet(msg); undoFn = undo; $("#toast").classList.remove("cheer", "tri", "ch-rk", "ch-set", "ch-exam");
  $("#toastUndo").hidden = !undo; goFn = null; $("#toastGo").hidden = true; altFn = null; $("#toastAlt").hidden = true;
  const t=$("#toast"); t.classList.toggle("solo", !undo); t.classList.add("show");  /* 되돌리기 없는 안내는 글 길이에 맞춘 작은 알약(제제 2026-11-25) */
  /* 되돌리기가 있는 안내는 10초(제제 2026-11-19). 새 안내가 오면 앞 것은 바로 바뀜 */
  clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove("show"), undo ? 10000 : 3200);
  monthNudge();
}
/* 월 넘기기 알림(제제 2026-12-23): '자신 있는 챌린지 승리'를 체크한 뒤로는 달을 자주 넘기므로, 뭔가 해서 안내가 뜰 때 달력 버튼을 같이 띄운다.
   한 번 띄우거나 달을 넘기면 N분(도구 > 화면: 없음·2분·5분, 기기별) 동안은 안 띄움 */
const MN_KEY = "fms-mnudge", mnMin = () => { try{ const v = localStorage.getItem(MN_KEY); return v == null ? 2 : +v; }catch(e){ return 2; } };
let mnLast = 0;
const mnTouch = () => { mnLast = Date.now(); };
const confWon = () => (S.spDone || []).some(k => k.includes("자신 있는 챌린지 승리")) || (() => { const i = DATA.battles.findIndex((_, j) => bShort(j) === "자신 있는"); return i >= 0 && btDone(i); })();
function monthNudge(){
  try{ const n = mnMin(); if (!n || Date.now() - mnLast < n * 60000 || !confWon()) return; const g = gameDate(); if (g && g.y >= 10 && (g.m || 0) >= 3 && g.m < 4) return;
    mnTouch(); const b = document.createElement("button"); b.type = "button"; b.className = "toast-cal"; b.dataset.act = "gdnext"; b.title = "다음 달로"; b.setAttribute("aria-label", "다음 달로 넘기기"); b.innerHTML = ICON.cal;
    $("#toastMsg").append(b); $("#toast").classList.remove("solo"); }catch(e){}
}
/* 보상(옷본·재료·옵션·특수옵션)을 얻는 완료·승리를 체크하면 1초 뒤 의류 탭으로(제제 2026-11-19). 그 사이 취소하면 안 감 */
let goCloT = null;
/* 넘어가면 의류 목록이 보이게 목록 위치로 내림(제제 2026-11-27). 랭크를 올릴 때도 같은 동작 */
function scrollCloList(){
  /* 시설 탭이면 시설 목록 위(상태·정렬 줄)로(제제 2026-12-10) */
  const tab0 = S.tab;
  const go = smooth => { const el = tab0 === "fac" ? document.querySelector(".facview-below") : document.querySelector(".cloview-below") || document.getElementById("clothesList"); if (!el || S.tab !== tab0) return;
    /* 움직임(위치 옮김 애니메이션) 도중에는 화면상 위치가 어긋나므로 문서 기준 위치(offsetTop)로 잰다 */
    let top = -10; for (let e = el; e; e = e.offsetParent) top += e.offsetTop;
    scrollTo({top: Math.max(0, top), behavior: smooth ? "smooth" : "instant"}); };
  go(true); setTimeout(() => go(false), 600); }
/* 바로 넘어가지 않고, 방금 뜬 안내에 [이동] 버튼을 붙임 → 누르면 의류 목록으로(제제 2026-11-27). 안내는 10초 동안 보임 */
let goFn = null;
function goCloSoon(still){ clearTimeout(goCloT);
  goFn = () => { if (!still()) return; if (S.tab !== "clo"){ S.tab = "clo"; S.quick = null; remember(); render(); } requestAnimationFrame(scrollCloList); };
  const t = $("#toast"); $("#toastGo").textContent = "이동"; $("#toastGo").hidden = false; t.classList.remove("solo"); t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 10000); }
/* 안내창 오른쪽 버튼 하나(이동·옵션 해제 등). 방금 뜬 안내에 붙이고 10초 보임 */
function toastAct(label, fn){ goFn = fn; const g = $("#toastGo"); g.textContent = label; g.hidden = false;
  const t = $("#toast"); t.classList.remove("solo"); t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 10000); }
/* 둘째 버튼(제제 2026-12-04): 전투 세트 완료 + 특수옵션일 때 [옵션 해제]를 [코디로 이동] 옆에 같이. 눌러도 안내는 남아서 이어서 이동할 수 있음 */
let altFn = null;
function toastAlt(label, fn){ altFn = fn; const g = $("#toastAlt"); g.textContent = label; g.hidden = false; $("#toast").classList.add("tri"); }
$("#toastAlt").onclick = () => { const f = altFn; altFn = null; $("#toastAlt").hidden = true; f && f();
  clearTimeout(toastT); toastT = setTimeout(() => $("#toast").classList.remove("show"), 10000); };
$("#toastGo").onclick = () => { $("#toast").classList.remove("show"); const f = goFn; goFn = null; f && f(); };
$("#toastUndo").onclick = () => { $("#toast").classList.remove("show"); undoFn && undoFn(); };

function togglePut(id, it, noUndo){
  const undo = noUndo ? undefined : () => { togglePut(id, it, true); toast("되돌렸어요"); };
  const f = DATA.fac.find(x => x.id === id);
  const base = putShown(f);
  const put = base.includes(it) ? base.filter(x => x !== it) : [...base, it];
  const all = needOf(f).every(x => put.includes(x));
  if (!all && facDone(f)){
    persist("fac", id, {put, done:false}, {kind:"fac", id, name:facName(f), from:true, to:false});
    toast(`${facName(f)} ${it} 넣음 취소 · 완료를 풀었어요`, undo);
  } else if (all && !facDone(f)){
    persist("fac", id, {put, done:true}, {kind:"fac", id, name:facName(f), from:false, to:true});
    toast(`${facName(f)} 상성 좋음을 다 넣어서 완료로 바꿨어요`, undo);
  } else {
    persist("fac", id, {put}, null);
    toast(`${facName(f)} ${it} ${put.includes(it)?"넣음":"넣음 취소"}`, undo);
  }
}
/* 항목으로 찾기에서 보이는 시설 전부에 한 번에 넣기(되돌리기 가능) */
function bulkPut(ids, it){
  const before = {}, changed = [];
  ids.forEach(id => { const f = DATA.fac.find(x => x.id===id); if (!f || putShown(f).includes(it)) return;
    before[id] = {put: putOf(f).slice(), done: facDone(f)};
    const put = [...putShown(f), it], all = needOf(f).every(x => put.includes(x));
    changed.push(f.id);
    persist("fac", id, all ? {put, done:true} : {put}, all ? {kind:"fac", id, name:facName(f), from:false, to:true} : null); });
  if (!changed.length){ toast("이미 다 넣었어요"); return; }
  const doneN = changed.filter(id => facDone(DATA.fac.find(x => x.id===id))).length;
  toast(`${changed.length}곳에 ${it} 넣음${doneN?` · ${doneN}곳 완료`:""}`, () => {
    changed.forEach(id => { const f = DATA.fac.find(x => x.id===id), b = before[id];
      persist("fac", id, {put:b.put, done:b.done}, b.done !== facDone(f) ? {kind:"fac", id, name:facName(f), from:facDone(f), to:b.done} : null); });
    toast("되돌렸어요");
  });
}
function toggleFac(id, silent){
  const f = DATA.fac.find(x => x.id === id); const from = facDone(f), to = !from;
  persist("fac", id, {done:to}, {kind:"fac", id, name:facName(f), from, to});
  if (!silent) toast(`${facName(f)} ${to?"완료":"미완료"}`, () => toggleFac(id, true));
}
const SP = DATA.clo.filter(isSp);
/* 장르·옷본·재료 필터: 기본은 하나만 선택, 다중선택을 켜면 여러 개. 접힌 상태에선 전체+선택된 것만 */
/* 의류 필터는 언제나 다중선택(제제 2026-12-03: 한 번도 단일로 쓴 적이 없음 → [전체 다중선택]·줄마다 [다중] 버튼을 없앰) */
const isMulti = () => true;
/* 옵션 줄 [전체]는 특수옵션을 빼고 고른다(제제 2026-12-16: 특수옵션은 따로 갈라진 줄). 이미 고른 특수옵션은 건드리지 않음 */
const rowAllList = key => (S.rowAvail?.[key] || []).filter(x => !(key === "opt" && SP_OPTS.includes(x)) && !chipLocked(key, x));
/* 열린 것만 고르기(제제 2026-12-16): 자물쇠 스위치를 켜면 현재 랭크까지 열 수 있는 장르·옷본·재료·옵션만 고를 수 있고 나머지는 흐리게.
   칩의 랭크 = 필요한 옵션 [랭크]와 같은 규칙(옷본·재료·옵션은 칩 순서에서 각 랭크 단계가 처음 여는 것부터 그 랭크, 장르는 랭크 계획표).
   '없음'·특수옵션·이미 고른 칩은 잠그지 않는다. 랭크를 안 정했으면 잠그지 않음 */
function buildChipRk(){
  const steps = (DATA.rankPlan || []).filter(p => p.rank != null), maps = {};
  for (const key of ["pat", "mat", "opt"]){ const av = S.rowAvail[key] || [], cut = [];
    steps.forEach(st => { const ix = nextTargets(st, S.rowAvail)[key].map(k => av.indexOf(k)).filter(i => i >= 0); if (ix.length) cut.push([Math.min(...ix), gRank(st.rank)]); });
    maps[key] = new Map(av.map((k, i) => [k, Math.max(0, ...cut.filter(([j]) => j <= i).map(([, r]) => r))])); }
  maps.cat = new Map((DATA.rankPlan || []).map(p => [p.genre, p.rank != null ? gRank(p.rank) : RANK_MAX]));
  return maps;
}
function chipLocked(key, k){
  if (!S.rowLock || k === "전체" || k === "없음" || (key === "opt" && SP_OPTS.includes(k))) return false;
  const R = curRank(); if (R == null || !S.chipRk) return false;
  return (S.chipRk[key]?.get(k) ?? 0) > R;
}
const allSel = (cur, key) => { const av = rowAllList(key); return av.length > 0 && av.every(x => cur.includes(x)); };
const pickChip = (cur, k, key) => { if (k !== "전체") return cur.includes(k) ? cur.filter(x => x!==k) : (isMulti(key) ? [...cur, k] : [k]);
  const sp = key === "opt" ? cur.filter(x => SP_OPTS.includes(x)) : [];
  if (allSel(cur, key)) return sp;
  if (!S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, [key]:true};
  return [...rowAllList(key), ...sp]; };
const ROWF = {cat:"cloCat", pat:"cloPat", mat:"cloMat", opt:"cloOpt"};
/* 선택 저장 칸 값도 예전 표기를 사이트 이름으로 */
const slotAlias = sl => { const f = v => Array.isArray(v) ? alArr("recipe", v) : v; const o = {}; for (const [k, v] of Object.entries(sl || {})) o[k] = (k==="all" && v && typeof v==="object") ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, f(b)])) : f(v); return o; };
if (S.cloSlot) S.cloSlot = slotAlias(S.cloSlot);
const slotBtns = key => { const has = S.cloSlot[key] != null;
  return `<button class="chip sm ghostchip" data-slot="save|${key}">${key==="all"?"전체 저장":"저장"}</button><button class="chip sm ghostchip" data-slot="load|${key}" ${has?"":'aria-disabled="true"'} style="${has?"":"opacity:.45"}">불러오기</button>${has?`<button class="chip sm ghostchip" data-slot="del|${key}" aria-label="저장 삭제">×</button>`:""}`; };
const rowHead = (label, key, attr, cur, total) => { label = `<i class="rdot r-${key}" aria-hidden="true"></i>${label}`; const open = S.slotOpen===key, has = S.cloSlot[key] != null, exp = !!S.cloExp[key];
  /* [전체]는 오른쪽 [해제] 옆에 모아 둔다(제제 12-03) */
  return `<div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">${label}</span><button class="chip sm fold" data-cfold="${key}" aria-expanded="${exp}">${exp?`<span class="ph-x">접기 </span>▴`:`<span class="ph-x">펼치기 </span>▾${cur.length?` <b>${cur.length}</b>`:""}`}</button></span><span class="fh-act"><button class="chip sm ${allSel(cur, key)?"on":""}" data-${attr}="전체" aria-pressed="${allSel(cur, key)}" title="${allSel(cur, key)?"전체 해제":"이 줄 전체 선택"}">전체${total!=null?`<b>${total}</b>`:""}</button>${cur.length?`<button class="chip sm" data-cclear="${key}"><span class="ph-x">전체</span>해제</button>`:""}</span></div>
  `; };
/* 접힘: 칩을 모두 숨김(선택은 유지, 머리에 선택 개수 표시). 펼침: 전체 칩 */
const ORDER_KEYS = ["pat","mat","opt"];
/* 기존 노트에서 정해 둔 칩 순서(2026-11-06 기존 노트 ui/chiporder). 새 노트에 순서가 저장돼 있지 않으면 이 순서를 씀.
   예전 표기는 사이트 이름으로 바꿔서 쓰고, 노트에 없던 새 값은 뒤에 붙는다 */
const NOTE_CHIP_ORDER = {"pat": ["없음", "컷앤소", "팬츠", "스커트", "앞트임", "재킷", "원피스", "민소매", "카디건", "오버올", "베스트", "셋업", "코트", "판초", "기모노", "액세서리"], "mat": ["없음", "라운드넥", "스트레이트", "브이넥", "롤업", "A라인", "플레어", "스키니", "칼라", "플리츠", "와이드", "슬릿", "오프숄더", "센터프레스", "암커버", "타이트", "카고", "랩", "스탠드칼라", "퍼프소매", "슬릿넥", "크롭", "하이넥", "사루엘", "후드", "홀터넥", "세일러칼라", "벌룬", "원숄더", "나팔바지", "티어드", "세퍼레이트", "머메이드"], "opt": ["없음", "프린트", "데미지", "프릴", "라인", "넥타이", "리본", "스트라이프", "체크", "벨트", "체인", "보더", "퍼", "꽃·식물", "지퍼", "링거넥", "셔링", "기하학", "레이스업", "물방울", "레이스", "아가일", "오로라", "카모플라주", "폼폼", "자수", "레오파드", "보타이", "스터드", "고블랭", "게리코튼", "하네스", "자수 패치", "크로스", "나사와 볼트", "찐빵"]};
/* 해금 순서로 다시 줄 세움(제제 2026-11-09): 옷본은 랭크업 순서, 재료·옵션은 스터디 → 패션 체크 보상(만든 옷 개수 기준, DATA.unlockOrder).
   해금 순서에 없는 값(처음부터 있는 것·재킷 등)은 기존 노트 순서에서 바로 앞 값 뒤에 붙어 다님 */
function unlockSorted(list){
  const nk2 = x => String(x || "").replace(/\s/g, ""), U = (DATA.unlockOrder || []).map(nk2);
  const groups = [{i:-1, items:[]}];
  list.forEach(v => { const i = U.indexOf(nk2(v)); if (i >= 0) groups.push({i, items:[v]}); else groups[groups.length-1].items.push(v); });
  return groups.sort((a,b) => a.i - b.i).flatMap(g => g.items);
}
const noteChipOrder = () => ({pat:unlockSorted(alArr("recipe", NOTE_CHIP_ORDER.pat)), mat:unlockSorted(alArr("recipe", NOTE_CHIP_ORDER.mat)), opt:(l => [...l.filter(k => !SP_OPTS.includes(k)), ...l.filter(k => SP_OPTS.includes(k))])(unlockSorted(alArr("recipe", NOTE_CHIP_ORDER.opt)))});
S.chipOrder = noteChipOrder();
/* 옷본·재료·옵션 칩 순서: ui/chiporder {pat:[],mat:[],opt:[]}. 목록에 없는 새 값은 기본 순서대로 뒤에 */
const chipOrdered = (key, keys) => { const o = S.chipOrder?.[key]; if (!o || !o.length) return keys; const idx = new Map(o.map((k,i) => [k,i])); return [...keys].sort((a,b) => (idx.has(a) ? idx.get(a) : 1e6 + keys.indexOf(a)) - (idx.has(b) ? idx.get(b) : 1e6 + keys.indexOf(b))); };
async function saveChipOrder(order){
  S.chipOrder = order; render();
  if (db) try{ await writeSerial("ui/chiporder", {...order, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
const foldChips = (list, cur, attr, key) => {
  if (S.orderEdit && ORDER_KEYS.includes(key)) return `<div class="chips cfoldchips dragwrap" data-dwrap="${key}">${list.filter(([k]) => k!=="전체").map(([k,label]) => `<span class="chip dragchip" data-dk="${key}" data-dv="${esc(k)}"><i aria-hidden="true">⋮⋮</i>${label}</span>`).join("")}</div>`;
  const L = list.filter(([k]) => k!=="전체" && !(key==="opt" && SP_OPTS.includes(k)));  /* 특수옵션은 따로 카드(제제 2026-11-27) */
  return `<div class="chips cfoldchips ${S.cloExp[key]?"is-expanded":"is-strip"}" aria-label="${({cat:"장르",pat:"옷본",mat:"재료",opt:"옵션"})[key]} 선택">${L.map(x => chipBtn(x, cur, attr, key)).join("")}</div>`;
};
/* 그 특수옵션의 옷을 전부 만들었는지(고른 장르·옷본과 상관없이 전체 기준). 다 만든 칩은 색을 다르게(제제 2026-12-17) */
const spAllDone = k => { const L = DATA.clo.filter(c => c.o === k); return L.length > 0 && L.every(cloDone); };
/* 풀리는 중인 특수옵션(S.spOut)은 칩부터 바로 꺼진 모양으로: 옷 줄이 사라지는 0.5초 동안 점선(고름)이었다가 실선으로 바뀌어 보이지 않게(제제 2026-12-17) */
const chipBtn = ([k,label,meta], cur, attr, key) => `<button class="chip ${isOn(k,cur) && !(attr==="copt" && S.spOut?.o === k)?"on":""} ${!isOn(k,cur) && chipLocked(key, k) ? "lk" : ""} ${attr==="copt" && SP_OPTS.includes(k)?`spchip ${spAllDone(k) ? "spdone" : ""}`:""} ${meta===0?"zero":""}" data-${attr}="${esc(k)}" aria-pressed="${isOn(k,cur) && !(attr==="copt" && S.spOut?.o === k)}" ${S.nextTgt?.[key]?.includes(k)&&!isOn(k,cur)?'data-next="1" title="다음 랭크에서 열려요"':""}>${label}${meta!==""&&meta!=null?`<b>${meta}</b>`:""}</button>`;
/* 특수옵션은 옵션 줄 안에서 따로 묶음(제제 2026-11-19). 몇 개 안 돼서 늘 펼쳐 둔다 */
const spBlock = (list, cur) => { const sp = list.filter(([k]) => SP_OPTS.includes(k)); if (!sp.length) return "";
  const all = sp.every(([k]) => cur.includes(k)), n = sp.filter(([k]) => cur.includes(k)).length;
  const fo = !!S.spFold;
  return `<div class="optsp ${fo?"is-folded":""}"><div class="optsp-h"><span class="sublbl" style="margin:0">${biIcon("sp")}특수옵션</span><span class="hint">${n}/${sp.length} 선택</span><button class="chip sm fold" data-act="spfold" aria-expanded="${!fo}">${fo?`<span class="ph-x">펼치기 </span>▾`:`<span class="ph-x">접기 </span>▴`}</button><button class="chip sm spauto ${S.spAuto ? "on" : ""}" data-act="spauto" aria-pressed="${!!S.spAuto}" title="${S.spAuto ? "자동: 특수옵션 경로에서 체크된 수만큼 그 옵션 옷을 만들면 선택이 저절로 풀려요" : "수동: 선택은 직접 풀어요"}">${S.spAuto ? "자동" : "수동"}</button><button class="chip sm" data-act="spnone" ${n ? "" : "disabled"}>해제</button><button class="chip sm spchip ${all?"on":""}" data-act="spall" aria-pressed="${all}">전체</button></div>${fo ? "" : `<div class="chips cfoldchips is-expanded" aria-label="특수옵션 선택">${sp.map(x => chipBtn(x, cur, "copt", "opt")).join("")}</div>`}</div>`; };

const cloName = c => S.names.clo[c.id] || c.n;
const cloRenamed = () => { const m = {}; DATA.clo.forEach(c => { const nn = S.names.clo[c.id]; if (nn && nn !== c.n) m[c.n] = nn; }); return m; };
const withClo = (v, m) => (v && m[v]) ? m[v] : v;
async function saveCheckTargets(oi, main, alt){
  const rec = {...(S.chkname[oi]||{})};
  const dm = CHECK_BY_OI[oi]?.main.map(f=>f.id) || [], da = CHECK_BY_OI[oi]?.alt.map(f=>f.id) || [];
  const same = (a,b) => a.length===b.length && a.every((x,i)=>x===b[i]);
  if (same(main, dm)) delete rec.main; else rec.main = main;
  if (same(alt, da)) delete rec.alt; else rec.alt = alt;
  S.chkname = {...S.chkname, [oi]:rec}; buildFC(); render();
  toast("패션 체크 대상 시설을 저장했어요");
  if (db) try{ await writeSerial(`checks/k${oi}`, rec); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function renameCheck(oi, nn){
  const from = checkName(oi); nn = nn.trim(); if (!nn || nn === from) return;
  S.chkname = {...S.chkname, [oi]:{...(S.chkname[oi]||{}), name:nn}}; delete S.optDraft["ck-"+oi]; render();
  toast(`패션 체크 이름을 ${nn}(으)로 바꿨어요`);
  if (db) try{
    await writeSerial(`checks/k${oi}`, S.chkname[oi]);
    await db.collection("log").add({kind:"chkname", id:oi, name:nn, from, to:nn, t:Date.now(), synced:false, by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function renameClo(id, nn){
  const c = DATA.clo.find(x => x.id === id); const from = cloName(c);
  nn = nn.trim(); if (!nn || nn === from) return;
  delete S.optDraft["cn-"+id];
  toast(`옷 이름을 ${nn}(으)로 바꿨어요`);
  try{
    await saveNames({clo:{...S.names.clo, [id]:nn}});
    if (db)
    await db.collection("log").add({kind:"cloname", id, name:nn, from, to:nn, t:Date.now(), synced:false, by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 추가옵션: 기준 데이터(g,l,lt,ld)가 기본, 앱에서 고치면 옷 문서의 opt가 덮어씀 */
const optOf = c => S.clo[c.id]?.opt || {guest:c.g||"", like:c.l||"", likeType:c.lt||"", likeDetail:c.ld||""};
/* 의류 수정창: 이름 / 추가옵션(손님·선호 토글) / 전투 추천 — 한 벌의 에디터 스타일 */
function cloEditor(c){
  const o = optOf(c), mode = S.cloEdit[c.id] || "";
  const kind = S.optKind[c.id] || (o.guest ? "손님" : o.likeType==="아이템" ? "아이템" : o.like ? "매장" : "손님");
  const bn = S.cbattle[c.id]?.name || "";
  const pick = `<div class="edl-h"><span class="fl">수정</span><div class="opts mini">${[["name","옷 이름"],["info","기본정보"],["opt","추가옵션"],["battle","전투 추천"]].map(([k,l]) => `<button type="button" class="opt ${mode===k?"on":""}" data-cled="${c.id}|${k}" aria-pressed="${mode===k}">${l}</button>`).join("")}</div></div>`;
  let line = "";
  if (mode==="name") line = `<form class="inl" data-cnform="${c.id}"><input class="field" id="cn-${c.id}" value="${esc(S.optDraft["cn-"+c.id] ?? cloName(c))}" aria-label="새 옷 이름"><button class="btn" type="submit">저장</button></form>`;
  if (mode==="opt"){
    const nameVal = kind==="손님" ? (S.optDraft["og-"+c.id] ?? o.guest ?? "") : (S.optDraft["ol-"+c.id] ?? o.like ?? "");
    line = `<form class="inl" data-optform="${c.id}">
      <select class="field kind" id="ok-${c.id}" aria-label="종류">${["손님","매장","아이템"].map(k => `<option ${k===kind?"selected":""}>${k}</option>`).join("")}</select>
      <input class="field" id="${kind==="손님"?"og":"ol"}-${c.id}" value="${esc(nameVal)}" placeholder="${kind==="손님"?"손님 이름":"선호 손님 이름"}" aria-label="이름">
      ${kind==="매장" ? `<input class="field" id="od-${c.id}" value="${esc(S.optDraft["od-"+c.id] ?? (o.likeType==="신규 매장" ? o.likeDetail : "") ?? "")}" placeholder="매장 이름" aria-label="매장 이름">` : ""}
      <button class="btn" type="submit">저장</button></form>
      <div class="hint">${kind==="아이템" ? "아이템은 인기 UP 씨앗으로 저장돼요. " : ""}이름을 비우고 저장하면 지워져요.</div>`;
  }
  if (mode==="info"){ const fk = S.cloField[c.id] || "p"; const cur = c[fk] || "";
    const vals = [...new Set(DATA.clo.map(x => x._o[fk]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
    line = `<form class="inl" data-cfform="${c.id}">
      <select class="field kind" id="cf-${c.id}" aria-label="항목">${CLO_FIELDS.map(([k,l]) => `<option value="${k}" ${k===fk?"selected":""}>${l}</option>`).join("")}</select>
      ${CLO_SELECT.includes(fk) ? cloSelect(`cv-${c.id}`, fk, S.optDraft["cv-"+c.id] ?? cur)
        : `<input class="field" id="cv-${c.id}" list="dl-${fk}" value="${esc(S.optDraft["cv-"+c.id] ?? cur)}" placeholder="${CLO_FIELDS.find(x=>x[0]===fk)[1]}" aria-label="값"><datalist id="dl-${fk}">${vals.map(v => `<option value="${esc(v)}">`).join("")}</datalist>`}
      <button class="btn" type="submit">저장</button></form>
      <div class="hint">${S.clofix[c.id]?.[fk] ? `원래 ${esc(c._o[fk]||"-")} · 비우고 저장하면 원래대로` : "원래 값과 다르게 저장하면 수정됨으로 기록돼요"}</div>`; }
  if (mode==="battle") line = `<form class="inl" data-btform="${c.id}"><select class="field" id="bn-${c.id}" aria-label="전투"><option value="">추천 안 함</option>${DATA.battles.map(x => `<option ${x.name===bn?"selected":""}>${esc(x.name)}</option>`).join("")}</select><button class="btn" type="submit">저장</button></form>`;
  return `<div class="edl">${pick}${line}</div>`;
}
const battleForm = c => { const b = S.cbattle[c.id] || {}; const on = S.optDraft["bo-"+c.id] ?? !!b.on; const nm = S.optDraft["bn-"+c.id] ?? b.name ?? "";
  return `<form class="ed" data-btform="${c.id}">
    <div class="ed-h"><span class="ed-ic">${ICON.sword}</span><b>전투 추천</b></div>
    <div class="opts"><button type="button" class="opt ${on?"on":""}" data-btog="${c.id}" aria-pressed="${on}"><i class="lg-red"></i>전투에 추천</button></div>
    ${on?`<label class="fld"><span class="fl">전투</span><select class="field" id="bn-${c.id}"><option value="">전투 선택</option>${DATA.battles.map(x => `<option ${x.name===nm?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label>`:""}
    <div class="ed-act"><button class="btn" type="submit">저장</button></div>
  </form>`; };
async function saveBattleValue(id, name){
  const on = !!name; S.cbattle = {...S.cbattle, [id]:{on, name}}; delete S.optDraft["bo-"+id]; delete S.optDraft["bn-"+id]; render();
  toast(on ? `전투 추천 저장 · ${name}` : "전투 추천을 해제했어요");
  if (db) try{ await writeSerial(`cbattle/c${id}`, {on, name, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function saveBattle(id){
  const b = S.cbattle[id] || {}; const on = S.optDraft["bo-"+id] ?? !!b.on; const name = on ? (document.getElementById("bn-"+id)?.value ?? b.name ?? "") : "";
  S.cbattle = {...S.cbattle, [id]:{on, name}}; delete S.optDraft["bo-"+id]; delete S.optDraft["bn-"+id]; render();
  toast(on ? `전투 추천 저장${name?" · "+name:""}` : "전투 추천을 해제했어요");
  if (db) try{ await writeSerial(`cbattle/c${id}`, {on, name, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 전투(챌린지): 개량 옵션 표의 장르 순서 = 전투 순서 (마지막 특기는 장르 없음)
   조건은 "/"로 나뉘고, 옷의 분류·옷본·재료·옵션·색·계절·태그 중 하나와 같으면 맞음.
   COND_ALIAS: 전투 조건 단어 → 옷 데이터에 쓰인 단어 (확인 필요한 임시값)
   전투 추천: cbattle(손으로 켠/끈 것)이 있으면 그대로, 없으면 장르+조건이 모두 맞을 때 자동 */
const BATTLE_GENRE = DATA.up.staff.map(x => (x.match(/\(([^)]*)\)\s*$/)||[])[1] || "");
const COND_ALIAS = {"바지":["팬츠"]};
const BT_SLOTS = [["t","상의"],["b","하의"],["o","아우터"],["a","액세서리"]];
const bShort = i => DATA.battles[i].name.replace(/\s*챌린지.*$/,"");
const bRec = i => S.battleRec[i] || {};
/* 전투 완료(제제 2026-11-10): battles/b{번호}.doneRun = 그 회차 run. 다른 가게 직원은 사이트 번호로 battles/bx{id}. 회차가 바뀌면 저절로 미완료 */
const btKeyX = b => `x${b.site?.id}`;
/* 다른 가게 직원은 항상 이기니(제제 2026-11-17) 그 직원이 여는 장르를 의류 장르 줄에서 고르면 승리로 본다(랭크 진행 표: 배틀 → 캐릭터 → 장르) */
const btAuto = k => { if (typeof k !== "string") return false; const b = (DATA.battlesExtra || []).find(x => btKeyX(x) === k); if (!b) return false;
  const nk = x => String(x || "").replace(/\s/g, ""); return (DATA.rankPlan || []).some(p => nk(p.battle) === nk(b.name) && (S.cloCat || []).includes(p.genre)); };
const btDone = k => bRec(k).doneRun === RUN || btAuto(k);
/* 챌린지 승리 보상의 특수옵션(제제 2026-11-17: 패션 체크처럼 승리하면 의류 옵션 줄에 자동 선택) */
/* 보상 글의 옵션 이름 맞추기(제제 2026-11-19): 빈칸 무시, 사이트 표기 → 노트 표기(게리 코튼 = 게리코튼, 카무플라주 패턴 = 카모플라주) */
const SP_ALIAS = {"카무플라주패턴":"카모플라주", "카무플라주":"카모플라주", "카모플라주패턴":"카모플라주"};
const spNorm = x => { const k = String(x || "").replace(/\s+/g, ""); return SP_ALIAS[k] || k; };
const spFind = toks => { const n = toks.map(spNorm); return SP_OPTS.find(o => n.includes(spNorm(o))) || ""; };
function btRewardOpt(k){
  const b = typeof k === "number" ? DATA.battles[k] : (DATA.battlesExtra || []).find(x => btKeyX(x) === k); if (!b) return "";
  const toks = String(b.site?.win || "").split(/[\/,:·]/).map(x => x.replace(/^(새\s*)?옵션\s*/, "").trim());
  return spFind(toks);
}
function applyBtReward(k, on){
  const o = btRewardOpt(k); if (!o) return "";
  const cur = S.cloOpt || [];
  if (on){ if (cur.includes(o)) return o; S.cloOpt = isMulti("opt") ? [...cur, o] : [o]; }
  else { if (!cur.includes(o)) return ""; S.cloOpt = cur.filter(x => x !== o); }
  remember(); return o;
}
async function toggleBtDone(k){
  const on = !btDone(k), rec = {...bRec(k)};
  if (on) rec.doneRun = RUN; else delete rec.doneRun;
  const rw = applyBtReward(k, on);
  /* 승리 체크하면 펼쳐 둔 전투 카드와 전투 줄을 자동으로 접는다(제제 2026-11-18) */
  if (on && S.cloBt === k){ S.cloBt = null; S.cloBtView = false; S.btOpen = false; S.btNote = false; remember(); }
  S.battleRec = {...S.battleRec, [k]:rec}; render();
  const nm = typeof k === "number" ? DATA.battles[k]?.name : (DATA.battlesExtra||[]).find(b => btKeyX(b)===k)?.name;
  toast(on ? `${nm || "전투"} 승리로 체크${rw ? ` · 의류 필터에 ★ ${rw} 선택` : ""}` : `${nm || "전투"} 체크 취소${rw ? ` · ★ ${rw} 선택 해제` : ""}`, on ? () => { if (btDone(k)) toggleBtDone(k); } : null);
  if (on && rw) goCloSoon(() => btDone(k)); else clearTimeout(goCloT);
  if (db) try{ await writeSerial(`battles/b${k}`, {...rec, t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
const btDoneBtn = (k, label) => `<button class="iconbtn act ${btDone(k)?"on":""}" data-btdone="${k}" aria-label="${esc(label)} ${btDone(k)?"승리 체크 취소":"승리 체크"}" aria-pressed="${btDone(k)}">${ICON.ok}</button>`;
const bCond = i => String(bRec(i).cond ?? DATA.battles[i].cond).split("/").map(x => x.trim()).filter(x => x && x!=="-");
/* 조건 단어(사이트 의류 조건): 세부 장르·옷본(베이스)·재료·옵션·색·계절·태그, "셋업"은 옷 종류 */
const termHit = (c, t) => (COND_ALIAS[t] || [t]).some(a => ["c","p","m","o","col","s"].some(f => c[f]===a) || (c.tgs || String(c.tg||"").split(/\s+/)).includes(a) || (a==="셋업" && c.site?.kind==="셋업"));
const bGenreIdx = c => { const i = BATTLE_GENRE.indexOf(c.c); return i >= 0 && DATA.battles[i] ? i : -1; };
const autoBattle = c => { const i = bGenreIdx(c); if (i < 0) return -1; const cs = bCond(i); return cs.length && cs.every(t => termHit(c, t)) ? i : -1; };
const battleOf = c => { const m = S.cbattle[c.id]; if (m) return m.on ? DATA.battles.findIndex(b => b.name===m.name) : -1; return autoBattle(c); };
const bRate = (c, i) => { const cs = bCond(i); return cs.length ? `${cs.filter(t => termHit(c, t)).length}/${cs.length}` : ""; };
const optLine = c => { const o = optOf(c); const bi = battleOf(c); const bt = bi >= 0 ? semTag("battle", btWorn(c) ? `전투 · ${ICON.sword}` : `전투${bRate(c, bi) ? " · " + bRate(c, bi) : ""}`) : "";
  if (!o || (!o.guest && !o.like && !o.likeType)) return bt ? `<div class="optline">${bt}</div>` : "";
  const likeTag = o.like ? (o.likeType==="아이템" ? semTag("item", `${esc(o.likeDetail||SEED)}(${esc(o.like)})`)
    : o.likeType==="신규 매장" ? semTag("shop", `${esc(o.likeDetail||"매장 미정")}(${esc(o.like)})`)
    : `<span class="tag">${esc(o.like)}</span>`) : "";
  return `<div class="optline">${o.guest?semTag("guest", esc(o.guest)):""}${likeTag}${bt}</div>`; };
/* 목록 행용 추가옵션 태그: 손님·매장·아이템만(전투 태그는 챌린지 태그로 합침, 제제 2026-11-09) */
const rowOptTags = c => { const o = optOf(c); if (!o || (!o.guest && !o.like && !o.likeType)) return "";
  /* 추가옵션 태그는 앞에 작은 종류 글자(손님·매장·아이템)를 붙여 다른 태그와 구분 */
  const kt = k => `<span class="tk">${k}</span>`;
  const likeTag = o.like ? (o.likeType==="아이템" ? semTag("item", `${kt("아이템")}${esc(o.likeDetail||SEED)}(${esc(o.like)})`)
    : o.likeType==="신규 매장" ? semTag("shop", `${kt("매장")}${esc(o.likeDetail||"매장 미정")}(${esc(o.like)})`)
    : `<span class="tag">${kt("선호")}${esc(o.like)}</span>`) : "";
  return `${o.guest?semTag("guest", `${kt("손님")}${esc(o.guest)}`):""}${likeTag}`; };
const optTags = c => { const h = optLine(c); return h ? h.replace(/^<div class="optline">/,"").replace(/<\/div>$/,"") : ""; };
/* 새 추가옵션 요약: 상세의 '신규' 행 */
const newLines = c => { const o = optOf(c), out = [];
  if (o.guest) out.push(["손님", o.guest]);
  if (o.like){ if (o.likeType==="아이템") out.push(["아이템", `${o.likeDetail||SEED}(${o.like})`]);
    else if (o.likeType==="신규 매장") out.push(["매장", `${o.likeDetail||"매장 미정"}(${o.like})`]);
    else out.push(["선호", o.like]); }
  return out; };
/* 옷 줄 아이콘 4종(제제 2026-12-02): 신규 손님 · 시설 잠금 해제(매장·아이템) · 손님 요청 · 전투 마네킹(내가 저장한 전투 세트에 든 옷) */
const BI = {
  guest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="8" r="3.5"/><path d="M3.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/><path d="M19 7.5v6M16 10.5h6"/></svg>`,
  unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 6.9-.9"/><path d="M12 15v2"/></svg>`,
  req: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/></svg>`,
  mq: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3.5h6l1.2 4.5L14.5 14h-5L7.8 8z"/><path d="M12 14v6M8.5 20.5h7"/></svg>`,
  /* 특수옵션(제제 2026-12-04): 칩의 ★ 글자 대신, 옷 줄에 다른 표시들과 나란히 붙는 반짝이 아이콘 */
  sp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18.5 15.5v5M16 18h5"/></svg>`,
};
/* 랭크 조건 글자 → 칩. 전체 랭크 조건 펼치기(제제 2026-12-17)에서도 같이 씀 */
const rnCondChips = cond => String(cond || "").split(",").map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)\s*([\d,]+)$/); return `<span class="rn-c">${m ? `${esc(m[1])} <b>${nf0(+m[2].replace(/,/g, ""))}</b>` : esc(x)}</span>`; }).join("");
const LOCK_IC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>`;
const BI_C = {guest:"var(--bi-guest)", guestn:"var(--bi-guestn)", unlock:"var(--bi-unlock)", req:"var(--bi-req)", mq:"var(--bi-mq)", sp:"var(--bi-sp)"};
const biIcon = k => `<i class="bi bi-${k}" style="color:${BI_C[k]}">${BI[k === "guestn" ? "guest" : k]}</i>`;
/* 신규 손님 두 종류(제제 2026-12-16): 코디 요청이 있는 손님 = 파랑(guest), 요청이 없는 손님 = 회색(guestn). 이름은 괄호 꼬리를 떼고 코디 요청 목록의 사람과 견줌 */
let reqPeople = null, reqPeopleSig = "";
const guestHasReq = nm => { const sig = JSON.stringify(S.people || {}); if (!reqPeople || sig !== reqPeopleSig){ reqPeopleSig = sig; reqPeople = new Set(DATA.coord.map(r => curPerson(r.pb))); }
  return reqPeople.has(String(nm || "").replace(/\s*\(.*\)\s*$/, "").trim()); };
/* 아이콘 설명은 버튼 하나로 접고, 누르면 떠 있는 설명(제제 2026-12-17: 패드에서 줄이 길다). 옷 개수 · [아이콘 설명] · 장르 색 보기 */
const LEGEND_ITEMS = [["guest", "신규 손님(요청 있음)"], ["guestn", "신규 손님(요청 없음)"], ["unlock", "시설 잠금 해제"], ["req", "손님 요청"], ["mq", "전투 마네킹"], ["sp", "특수옵션"]];
/* 의류 정렬 기준(제제 2026-12-18). 화면의 순서 = 견주는 순서 */
const CLO_SORT = [["tier","묶음(추가옵션·손님 요청·즐겨찾기 먼저)"],["sp","특수옵션 먼저"],["badge","아이콘(신규 손님·해금 먼저)"],["genre","장르 순서"],["pop","인기 높은 순"],["id","번호 순"],["name","이름 순"]];
const CLO_SORT_DEF = CLO_SORT.map(x => x[0]);
const cloSortKeys = () => { const L = (Array.isArray(S.cloSort) ? S.cloSort : []).filter((k, i, a) => CLO_SORT_DEF.includes(k) && a.indexOf(k) === i); return [...L, ...CLO_SORT_DEF.filter(k => !L.includes(k))]; };
const SORT_IC = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 13V3M2.5 5l2-2 2 2M11.5 3v10M9.5 11l2 2 2-2"/></svg>`;
const sortBtn = () => { const ks = cloSortKeys(), mod = ks.join() !== CLO_SORT_DEF.join();
  return `<span class="lg-w srt-w"><button type="button" class="chip sm lg-btn srt-btn ${S.sortOpen || mod ? "on" : ""}" data-act="sortpop" aria-expanded="${!!S.sortOpen}" aria-label="정렬 순서" title="정렬 순서">${SORT_IC}</button>${S.sortOpen ? `<div class="lg-pop srt-pop" role="dialog" aria-label="정렬 순서"><div class="srt-h"><b>정렬 순서</b><button type="button" class="chip sm" data-act="sortreset" ${mod ? "" : "disabled"}>초기화</button></div>${ks.map((k, i) => `<div class="srt-r"><span class="srt-i">${i + 1}</span><span class="srt-l">${CLO_SORT.find(x => x[0] === k)[1]}</span><button type="button" class="chip sm" data-act="sortmv" data-k="${k}" data-dir="-1" aria-label="위로" ${i ? "" : "disabled"}>▲</button><button type="button" class="chip sm" data-act="sortmv" data-k="${k}" data-dir="1" aria-label="아래로" ${i < ks.length - 1 ? "" : "disabled"}>▼</button></div>`).join("")}${(() => { const m = cloPin(), n = m.top.length + m.bot.length + m.step.length; return n ? `<div class="srt-r srt-pin"><span class="srt-l">손으로 옮긴 옷 ${n}벌</span><button type="button" class="chip sm" data-act="pinclear">제자리로</button></div>` : ""; })()}</div>` : ""}</span>`; };
/* 잠깐 보기(제제 2026-12-22): 지금 선택은 따로 보관해 두고, 칩을 마음대로 바꿔 가며 본다. 다시 누르면 보관한 선택으로 돌아감.
   보는 동안 바꾼 것은 저장·동기화하지 않음(이 기기에서만). S.peek = {cat,pat,mat,opt, rm:줄별 다중, as:선택 카드 펼침} */
const PIN_IC = (() => { const v = d => `<svg viewBox="0 0 12 12" width="10" height="10" fill="currentColor" aria-hidden="true">${d}</svg>`;
  return {up: v('<path d="M6 2.5 10.5 9h-9z"/>'), dn: v('<path d="M6 9.5 1.5 3h9z"/>'), top: v('<path d="M1.5 1.5h9v1.6h-9z"/><path d="M6 4.5 10.5 10.5h-9z"/>'), bot: v('<path d="M1.5 8.9h9v1.6h-9z"/><path d="M6 7.5 1.5 1.5h9z"/>')}; })();
const RELOAD_IC = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>`;
const PEEK_IC = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const peekBtn = () => `<button type="button" class="chip sm lg-btn pk-btn ${S.peek ? "on" : ""}" data-act="peek" aria-pressed="${!!S.peek}" aria-label="잠깐 보기" title="${S.peek ? "원래 선택으로 돌아가기" : "잠깐 보기: 지금 선택은 그대로 두고 칩을 바꿔 가며 보기"}">${PEEK_IC}</button>`;
function togglePeek(){
  if (!S.peek){ S.peek = {...curSel(), rm: {...S.cloRowMulti}, as: !!S.cloAllShow}; S.cloAllShow = true; }
  else { const k = S.peek; S.cloCat = [...(k.cat||[])]; S.cloPat = [...(k.pat||[])]; S.cloMat = [...(k.mat||[])]; S.cloOpt = [...(k.opt||[])]; S.cloRowMulti = {...(k.rm||{})}; S.cloAllShow = !!k.as; S.peek = null; S.spOut = null; }
  remember(); render(); }
const legendRow = ([todo, done, cur]) => `<div class="legend bilegend"><span class="clo-n">미완료 <b>${cur}</b>${cur !== todo ? `<i class="clo-all" title="안 고른 특수옵션까지 치면">(${todo})</i>` : ""} <i class="clo-sl">/</i> 완료 <b>${done}</b></span><span class="lg-w"><button type="button" class="chip sm lg-btn ${S.legendOpen ? "on" : ""}" data-act="legendpop" aria-expanded="${!!S.legendOpen}" aria-label="아이콘 설명" title="아이콘 설명">${biIcon("guest")}${biIcon("unlock")}${biIcon("sp")}<span class="lg-q">?</span></button>${S.legendOpen ? `<div class="lg-pop" role="dialog" aria-label="아이콘 설명">${LEGEND_ITEMS.map(([k, t]) => `<span>${biIcon(k)}${t}</span>`).join("")}</div>` : ""}</span><span class="lg-grp">${sortBtn()}${peekBtn()}</span><button class="linkbtn" data-act="golegend" style="margin-left:auto;font-size:11.5px">장르 색 보기</button></div>`;
/* 접힌 줄: 둘째 줄에 아이콘만. 펼치면 아이콘 + 원래 태그 내용(제제 2026-12-02) */
function cloBadgeData(c){
  const o = optOf(c) || {}, out = [], kt = k => `<span class="tk">${k}</span>`;
  if (o.guest){ const rq = guestHasReq(o.guest); out.push([rq ? "guest" : "guestn", rq ? "신규 손님 · 코디 요청 있음" : "신규 손님 · 코디 요청 없음", semTag("guest", `${kt("손님")}${esc(o.guest)}`)]); }
  if (o.like && (o.likeType === "아이템" || o.likeType === "신규 매장"))
    out.push(["unlock", "시설 잠금 해제", o.likeType === "아이템" ? semTag("item", `${kt("아이템")}${esc(o.likeDetail || SEED)}(${esc(o.like)})`) : semTag("shop", `${kt("매장")}${esc(o.likeDetail || "매장 미정")}(${esc(o.like)})`)]);
  const guests = [...new Set(DATA.coord.filter(r => coordHasClo(r, c)).map(coordName))];
  if (guests.length) out.push(["req", "손님 요청", guests.map(g => semTag("req", esc(g))).join("")]);
  /* 전투 마네킹 아이콘 = 내가 저장한 전투 세트(코디 → 코디 세트 → ⚔ 전투 세트, ui/btsets)에 넣은 옷만(제제 12-03). 추천 마네킹 [만듦]은 세지 않는다 */
  const mqs = (S.btSets || []).filter(b => (b.clothes || []).some(id => String(id) === String(c.id))).map(b => `${btLb(b.n)} · ${b.g}`);
  if (mqs.length) out.push(["mq", "전투 마네킹", mqs.map(m => semTag("mq", esc(m))).join("")]);
  if (isSp(c)) out.push(["sp", "특수옵션", semTag("sp", esc(c.o))]);
  return out;
}
const cloIcons = L => L.length ? `<span class="biicons">${L.map(([k, l]) => `<span title="${l}" aria-label="${l}">${biIcon(k)}</span>`).join("")}</span>` : "";
const cloBadgeRows = L => L.map(([k, l, tags]) => `<div class="birow">${biIcon(k)}<span class="birow-l">${l}</span><span class="birow-t">${tags}</span></div>`).join("");
const LIKE_TYPES = ["신규 매장","아이템"];
const SEED = "인기 UP 씨앗";
/* 기본정보 수정: clofix/c{id} = {c?,p?,m?,o?,col?,s?,tg?}. 원본은 c._o에 보관, 스냅샷마다 원본 복원 후 덮어씀 */
const CLO_FIELDS = [["c","분류"],["p","옷본"],["m","재료"],["o","옵션"],["col","색"],["s","계절"],["tg","태그"]];
/* 옷 수정: 분류·옷본·재료·옵션·계절은 입력 대신 선택 칸(항상 전체 목록이 보이게) */
const CLO_SELECT = ["c","p","m","o","s"];
const cloAllVals = (k, cur) => [...new Set([...DATA.clo.map(x => x._o[k]), ...DATA.clo.map(x => x[k]), cur].filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
const cloSelect = (id, k, cur) => `<select class="field" id="${id}">${k==="c" ? "" : `<option value="" ${!cur?"selected":""}>없음</option>`}${cloAllVals(k, cur).map(v => `<option ${v===cur?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
DATA.clo.forEach(c => { c._o = {c:c.c,p:c.p,m:c.m,o:c.o,col:c.col,s:c.s,tg:c.tg}; });
function applyCloFix(){ DATA.clo.forEach(c => { Object.assign(c, c._o); const f = S.clofix[c.id]; if (f) CLO_FIELDS.forEach(([k]) => { if (f[k]) c[k] = f[k]; }); }); }
async function saveCloFix(id, key, val){
  const c = DATA.clo.find(x => x.id===id); val = val.trim(); const from = c[key];
  const rec = {...(S.clofix[id]||{})}; if (!val || val===c._o[key]) delete rec[key]; else rec[key] = val;
  S.clofix = {...S.clofix, [id]:rec}; applyCloFix(); delete S.optDraft["cv-"+id]; render();
  const label = CLO_FIELDS.find(x => x[0]===key)[1];
  toast(`${cloName(c)} ${label}: ${from||"-"} → ${c[key]||"-"}`);
  if (!db) return;
  try{ await writeSerial(`clofix/c${id}`, rec);
    await db.collection("log").add({kind:"clofix", id, name:cloName(c), from:`${label} ${from||"-"}`, to:`${label} ${c[key]||"-"}`, t:Date.now(), synced:false, by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 기존 추가옵션에서 이름/내용 꺼내기: "이름[마을]" → shop, "[원함]이름→내용" → want, target */
const oldOpt = c => {
  const X = withNames(c.x || "").trim();
  const w = X.match(/^\[원함\]([^→]+?)\s*(?:→\s*(.*))?$/);
  if (w) return {want:w[1].trim(), target:(w[2]||"").trim()};
  const sh = X.match(/^([^\[\]→]+)\[[^\]]*\]\s*$/);
  return sh ? {shop:sh[1].trim()} : {};
};
async function saveOpt(id, guest, like, likeType, likeDetail){
  guest = guest.trim(); like = like.trim(); likeDetail = likeType ? likeDetail.trim() : "";
  if (likeType==="아이템" && !likeDetail) likeDetail = SEED;
  const c = DATA.clo.find(x => x.id === id);
  const rec = {guest, like, likeType, likeDetail};
  S.clo[id] = {...(S.clo[id]||{}), opt:{...rec, t:Date.now()}}; ["og-","ol-","ot-","od-"].forEach(k => delete S.optDraft[k+id]); render();
  /* 규칙: 신규 손님을 넣었고 기존 추가옵션이 "이름[마을]" 형태면 그 이름을 모두 신규 손님 이름으로 바꿈 */
  const m = (c.x || "").match(/^([^\[\]→]+)\[[^\]]*\]\s*$/);
  const base = m ? m[1].trim() : "";
  const cur = base ? (S.people[base] ?? base) : "";
  if (guest && base && cur !== guest){
    const map = {...S.people};
    Object.keys(map).forEach(k => { if (map[k] === cur) map[k] = guest; });
    map[base] = guest;
    toast(`${cloName(c)} 저장 · ${cur} → ${guest} 이름도 모두 바꿨어요`);
    try{
      await saveNames({people:map});
      if (db)
      await db.collection("log").add({kind:"person", id:base, name:guest, from:cur, to:guest, t:Date.now(), synced:false, by:"app"});
    }catch(e){}
  } else toast(`${cloName(c)} 새 추가옵션 저장`);
  if (db) try{ await writeSerial(`${RUN}/clo/c${id}`, S.clo[id]); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 다음 랭크 조건의 '만든 옷 개수' (랭크를 안 정했거나 최고 랭크면 0) */
function rankCloNeed(){ const R = curRank(); if (R == null) return 0;
  const p = (DATA.rankPlan || []).filter(p => p.rank != null && gRank(p.rank) > R).sort((a, b) => a.rank - b.rank)[0];
  const m = String(p?.cond || "").match(/만든\s*옷\s*개수\s*([\d,]+)/); return m ? +m[1].replace(/,/g, "") : 0; }
/* 특수옵션 선택이 풀릴 때 그 옵션 옷 줄이 한꺼번에 툭 사라지지 않게(제제 2026-12-17): 잠깐 옅어지며 접힌 뒤에 선택을 푼다.
   화면이 중간에 다시 그려져도 이어지도록, 시작 시각을 두고 줄마다 animation-delay를 음수로 줘서 지난 만큼 건너뛴다 */
const SP_OUT_MS = 480;
const spOutOn = c => !!S.spOut && c.o === S.spOut.o;
function spRelease(o){
  const drop = () => { S.cloOpt = (S.cloOpt || []).filter(x => x !== o); };
  /* 그 옵션만 골라 둔 상태면 풀어도 줄이 사라지지 않으니 바로 */
  if ((S.cloOpt || []).length <= 1 || S.tab !== "clo" || matchMedia("(prefers-reduced-motion: reduce)").matches){ drop(); S.spOut = null; remember(); render(); return; }
  S.spOut = {o, t: Date.now()}; render();
  setTimeout(() => { if (S.spOut?.o !== o) return; S.spOut = null; drop(); remember(); render(); }, SP_OUT_MS);
}
function toggleClo(id, silent){
  const c = DATA.clo.find(x => x.id === id); const from = cloDone(c), to = !from;
  /* 추가옵션이 없는 특수 옵션 옷은 노트 전용: 시트 반영 목록에 안 올림 */
  persist("clo", id, {done:to}, {kind:"clo", id, name:cloName(c), from, to, synced: c.done===null});
  /* 전투 세트 완료 알림(제제 2026-12-03): 이 옷을 완료해서 내가 저장한 전투 세트(ui/btsets)의 옷이 액세서리 빼고 전부 완료되면 "[장르] 전투 세트 N 완료"를 같이 알린다 */
  const setsDone = !to ? [] : (S.btSets || []).filter(b => { const L = (b.clothes || []).map(x => DATA.clo.find(k => String(k.id) === String(x))).filter(k => k && k.site?.kind !== "액세서리");
    return L.some(k => k.id === c.id) && L.every(cloDone); }).map(b => `${setNm(`b${b.n}`) || `${b.g} 전투 세트 ${b.n}`} 완료`);  /* 멘트는 짧게(제제 2026-12-17) */
  if (!silent){ toast(`${cloName(c)} ${to?"완료":"미완료"}`, () => toggleClo(id, true)); if (setsDone.length) toastIc("set", ICON.sword, setsDone.join(", ")); }
  /* 만든 옷 수가 다음 랭크 조건(만든 옷 개수 N)을 채웠으면 안내 끝에 랭크 아이콘 하나(제제 2026-12-17). 다른 조건(매출·품질·점원)은 노트가 알 수 없음 */
  /* 랭크당 처음 한 번만(제제 2026-12-18): 채운 순간에만 아이콘 + 통통·테두리 반짝. 그 뒤로는 같은 랭크에서 다시 안 띄움(기기별 기억, 회차·현재 랭크 기준) */
  if (!silent && to){ const need = rankCloNeed(); /* 게임의 "만든 옷 개수"는 액세서리를 빼고 센다(제제 2026-12-18) */ const n = DATA.clo.filter(k => cloDone(k) && !isAcc(k) && k.site?.kind !== "액세서리").length, key = `${RUN}:${curRank()}`;
    let seen = {}; try { seen = JSON.parse(localStorage.getItem("fms-rkclo") || "{}"); } catch(e){}
    if (need && n >= need && !seen[key]){ try { localStorage.setItem("fms-rkclo", JSON.stringify({[key]: 1})); } catch(e){}
      const i = document.createElement("i"); $("#toast").classList.add("cheer", "ch-rk"); i.className = "toast-ic toast-rk"; i.innerHTML = RK_IC; i.title = `다음 랭크 조건: 만든 옷 ${need}벌 채움`; $("#toastMsg").append(i); } }
  /* 자격시험 예고(제제 2026-12-22): 장르마다 옷(액세서리 제외) 10벌째에 중급, 20벌째에 고급 시험 → 9벌째·19벌째를 만든 순간 안내 끝에 시험 아이콘 하나.
     장르·단계마다 한 번만(기기별 기억, 회차 기준). 이미 시험을 체크한 단계는 안 띄움 */
  if (!silent && to && !isAcc(c) && c.site?.kind !== "액세서리"){ const g = c.c, n = DATA.clo.filter(k => k.c === g && cloDone(k) && !isAcc(k) && k.site?.kind !== "액세서리").length, lv = n === 9 ? "중" : n === 19 ? "상" : null;
    if (lv && !examDone(g, lv)){ let seen = {}; try { seen = JSON.parse(localStorage.getItem("fms-examclo") || "{}"); } catch(e){}
      if (seen.run !== RUN) seen = {run: RUN}; const key = `${g}:${lv}`;
      if (!seen[key]){ seen[key] = 1; try { localStorage.setItem("fms-examclo", JSON.stringify(seen)); } catch(e){}
        const i = document.createElement("i"); $("#toast").classList.add("cheer", "ch-exam"); /* 랭크 알림처럼 통통·테두리 반짝(제제 2026-12-22) */ i.className = "toast-ic toast-exam"; i.innerHTML = EXAM_IC; i.title = `${g} 다음 옷이 ${n + 1}벌째 · 자격시험 ${lv === "중" ? "중급" : "고급"}`; $("#toastMsg").append(i); } } }
  /* 제작 완료 안내에 [옵션 해제](제제 2026-12-02): 이 옷의 옵션이 의류 옵션 줄에서 골라져 있으면 바로 빼기 */
  const o = c.o;
  /* 특수옵션을 [전체]로 다 골라 둔 동안에는 [옵션 해제]를 안 붙임(제제 2026-12-17: 막바지엔 전부 켜 놓고 봄) */
  const spAllOn = (() => { const sp = (S.rowAvail?.opt || []).filter(k => SP_OPTS.includes(k)); return sp.length > 0 && sp.every(k => (S.cloOpt || []).includes(k)); })();
  /* 특수옵션 자동 해제(제제 2026-12-17): [자동]이면, 고른 특수옵션의 옷을 칩에 보이던 수만큼 다 만든 순간(= 지금 고른 장르·옷본·재료 안에서 그 옵션의 미완료 옷이 0) 그 칩 선택을 저절로 푼다.
     [수동]이면 예전처럼 안내의 [옵션 해제]를 직접 누름. 특수옵션을 [전체]로 켜 둔 동안에는 자동으로도 안 품 */
  if (to && o && S.spAuto && !spAllOn && SP_OPTS.includes(o) && (S.cloOpt || []).includes(o)){
    const inSel = k => (!(S.cloCat || []).length || S.cloCat.includes(k.c)) && (isAcc(k) || !(S.cloPat || []).length || S.cloPat.includes(k.p || "없음")) && (!(S.cloMat || []).length || S.cloMat.includes(k.m || "없음"));
    /* 수량 기준(제제 2026-12-17 정정): 특수옵션 경로에서 체크된 곳 수(직접 체크 + 패션 체크·챌린지 자동 체크) = 그 옵션을 얻은 개수. 그 옵션으로 만든 옷 수가 그만큼 되면 품.
       체크된 곳이 하나도 없으면 셀 기준이 없으니, 남은 옷이 없을 때만 품 */
    const got = optSources(o).filter(x => spSrcDone(o, x)).length, made = DATA.clo.filter(k => k.o === o && cloDone(k)).length;
    if ((got > 0 && made >= got) || !DATA.clo.some(k => k.o === o && !cloDone(k) && inSel(k))){ spRelease(o);
      if (!silent) toastIc("sp", BI.sp, `${o} 선택 해제${got > 0 ? ` (${made}/${got})` : ""}`); } }
  /* 특수옵션일 때만(제제 2026-12-03): 일반 옵션은 이 버튼 없이 완료 안내만 */
  /* 전투 세트를 다 채운 안내는 눈에 띄게(동동 + 테두리 반짝) + [코디로 이동] → 코디 > 코디 세트 > ⚔ 전투 세트(제제 2026-12-03) */
  if (!silent && setsDone.length){ $("#toast").classList.add("cheer", "ch-set");
    toastAct("코디", () => { S.tab = "coord"; S.coordSub = "set"; S.setView = "bt"; S.setAll = false; S.setG = "전체"; S.quick = null; remember(); render(); scrollTo({top: 0}); });
    if (to && o && !spAllOn && !S.spAuto && SP_OPTS.includes(o) && (S.cloOpt || []).includes(o)) toastAlt("해제", () => spRelease(o)); }
  else if (!silent && to && o && !spAllOn && !S.spAuto && SP_OPTS.includes(o) && (S.cloOpt || []).includes(o))
    toastAct("해제", () => { spRelease(o); toast(`★${o} 해제`); });
}
function renameFac(id, nn){
  const f = DATA.fac.find(x => x.id === id); const from = facName(f);
  nn = nn.trim(); if (!nn || nn === from) return;
  toast(`이름을 ${nn}(으)로 바꿨어요`);
  saveNames({fac:{...S.names.fac, [id]:nn}}).then(() => db && db.collection("log").add({kind:"rename", id, name:nn, from, to:nn, t:Date.now(), synced:false, by:"app"})).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."));
}

/* 머리줄용: 목표치를 채운 것의 다음 챌린지. on = 캐주얼 챌린지를 이겼는지, t = "장르(점원) · 능력 점수"(전부 채웠으면 빈 값) */
function goalNext(){
  try{
    const L = DATA.up.staff.map((x, i) => { const m = x.match(/^(.*) \((.*)\)$/); return {i, name: m ? m[1] : x, g: m ? m[2] : "", b: DATA.battles[i]}; }).filter(x => (x.b?.site?.values || []).length);
    const cas = L.find(x => x.g.replace(/\s/g, "") === "캐주얼") || L[0];
    if (!cas || !btDone(cas.i)) return {on: false};
    const open = x => !btDone(x.i) && !btReady(x.i); let li = -1; L.forEach((x, n) => { if (btReady(x.i) || btDone(x.i)) li = n; });
    const nx = L.slice(li + 1).find(open) || L.find(open); if (!nx) return {on: true, t: ""};
    const sn = !nx.b.stat || nx.b.stat === "-" ? "특기" : nx.b.stat;
    return {on: true, i: nx.i, t: `${nx.g}${nx.name ? `(${nx.name})` : ""} · ${sn} ${nf0(nx.b.site.values[2])}`};
  }catch(e){ return {on: false}; }
}

/* ---------- counts ---------- */
function counts(){
  buildFC();
  const fd = DATA.fac.filter(facDone).length, ft = DATA.fac.length;
  const tracked = DATA.clo.filter(c => c.done !== null);
  const cd = tracked.filter(cloDone).length, ct = tracked.length;
  /* 머리줄(제제 2026-12-23): 캐주얼 챌린지를 이긴 뒤에는 시설·옷 % 대신 '다음에 채울 목표치'(장르(점원) · 능력 점수).
     목표치를 전부 채우면 회차·월만 */
  const hd = `${roundLabel()}${gameDate() ? ` · ${gameDate().y}년${gameDate().m ? ` ${gameDate().m}월` : ""}` : ""}`, gn = goalNext();
  if (!gn.on) $("#sub").textContent = `${hd} · 시설 ${Math.round(fd/ft*100)}% · 신규 손님 옷 ${Math.round(cd/ct*100)}%`;
  else $("#sub").innerHTML = esc(hd) + (gn.t ? ` · <button type="button" class="sub-goal" data-act="goalnext" data-k="${gn.i}" title="누르면 목표치 채움으로 표시하고 다음 것을 보여 줘요" aria-label="${esc(gn.t)} 목표치 채움 체크">${ICON.sword}${esc(gn.t)}</button>` : "");
  $("#ttl").textContent = ({clo:"의류",fac:"시설",coord:"코디",tool:"도구"})[S.tab] || "";
  $("#saveAll").hidden = true;  /* 머리줄 버튼은 숨김, 도구 > 저장으로 옮김(제제 2026-11-19) */
}
const pendingList = () => {
  const net = new Map();
  const lastReset = Math.max(0, ...S.logs.filter(l => l.kind==="reset" && !l.synced).map(l => l.t));
  [...S.logs].filter(l => !l.synced && !(lastReset && (l.kind==="fac"||l.kind==="clo") && l.t < lastReset)).sort((a,b)=>a.t-b.t).forEach(l => {
    const key = l.kind + ":" + l.id;
    const cur = net.get(key);
    net.set(key, cur ? {...cur, to:l.to, name:(l.kind==="rename"||l.kind==="person"||l.kind==="cloname")?l.to:cur.name, t:l.t, ids:[...cur.ids,l._id]} : {...l, ids:[l._id]});
  });
  return [...net.values()].filter(x => x.from !== x.to).sort((a,b)=>b.t-a.t);
};

/* ---------- 디자인: 기존(인라인 편집) / 하이브리드(폼은 시트) ---------- */
const hybrid = () => document.documentElement.getAttribute("data-design")==="hybrid";
const editSlot = (kind, id, html, label="수정") => hybrid() ? `<div class="editslot"><button class="btn sm ghost" data-sheet="${kind}|${esc(String(id))}">${ICON.pen}${label}</button></div>` : html;
const SHEET_TITLE = {coordreq:"코디 요청 수정",fac:"시설 이름 수정", clo:"옷 수정", coord:"손님 이름 수정", fc:"패션 체크 수정", contest:"콘테스트 기록", battle:"전투 추천", bt:"전투 기록 수정"};
const battleFor = c => DATA.battles[bGenreIdx(c)]?.name || DATA.battles[0]?.name || "";
/* PC·패드는 가운데 모달, 핸드폰은 바텀 시트. 설정이 auto면 화면 너비로 */
/* 2026-11-06: 아래에서 올라오는 시트는 쓰지 않고 항상 가운데 창으로(제제: 올라오는 창은 불편) */
const isDesk = () => true;
const fld = (label, inner) => {
  const id = inner.match(/\bid="([^"]+)"/)?.[1];
  return `<div class="fld">${id ? `<label class="fl" for="${id}">${label}</label>` : `<span class="fl">${label}</span>`}${inner}</div>`;
};
const dl = (id, vals) => `<datalist id="${id}">${vals.map(v => `<option value="${esc(v)}">`).join("")}</datalist>`;
/* 옷 수정 전체 폼: 이름 · 기본정보 · 추가옵션 · 전투 추천을 한 번에, 저장하면 바뀐 것만 반영 */
function cloFullForm(c){
  const o = optOf(c), kind = S.optKind[c.id] || (o.guest ? "손님" : o.likeType==="아이템" ? "아이템" : o.like ? "매장" : "손님");
  const vals = k => [...new Set(DATA.clo.map(x => x._o[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
  const bi0 = battleOf(c), bn = bi0 >= 0 ? DATA.battles[bi0].name : "";
  return `<form class="ed full" data-clofull="${c.id}">
    ${fld("옷 이름", `<input class="field" id="cn-${c.id}" value="${esc(cloName(c))}"${cloName(c)!==c.n?` placeholder="원래 ${esc(c.n)}"`:""}>`)}
    <div class="ed-sec"><div class="ed-h"><b>기본정보</b><span>원래와 다르게 저장하면 수정됨으로 표시</span></div>
      <div class="fld-row g2">${CLO_FIELDS.map(([k,l]) => CLO_SELECT.includes(k)
        ? fld(l, cloSelect(`cf-${k}-${c.id}`, k, c[k]||""))
        : fld(l, `<input class="field" id="cf-${k}-${c.id}" list="dl-${k}" value="${esc(c[k]||"")}" placeholder="${c._o[k]?`원래 ${esc(c._o[k])}`:"-"}">${dl("dl-"+k, vals(k))}`)).join("")}</div></div>
    <div class="ed-sec"><div class="ed-h"><b>추가옵션</b><span>이름을 비우면 지워져요</span></div>
      <div class="fld-row"><select class="field kind" id="ok-${c.id}" aria-label="종류">${["손님","매장","아이템"].map(k => `<option ${k===kind?"selected":""}>${k}</option>`).join("")}</select>
      <input class="field" id="on-${c.id}" value="${esc(kind==="손님" ? o.guest : o.like)}" placeholder="${kind==="손님"?"손님 이름":"선호 손님 이름"}" aria-label="이름">
      ${kind==="매장" ? `<input class="field" id="od-${c.id}" value="${esc(o.likeType==="신규 매장" ? o.likeDetail : "")}" placeholder="매장 이름" aria-label="매장 이름">` : kind==="아이템" ? `<span class="hint" style="align-self:center">${SEED}</span>` : ""}</div></div>
    ${fld("전투 추천", `<select class="field" id="bn-${c.id}"><option value="">추천 안 함</option>${DATA.battles.map(x => `<option ${x.name===bn?"selected":""}>${esc(x.name)}</option>`).join("")}</select>`)}
    <div class="ed-act"><button class="btn ghost" type="button" data-sheet="close">취소</button><button class="btn" type="submit">변경사항 저장</button></div>
  </form>`;
}
function saveCloFull(id){
  const c = DATA.clo.find(x => x.id===id); const vals = {}; document.querySelectorAll("form[data-clofull] input, form[data-clofull] select").forEach(el => { if (el.id) vals[el.id] = el.value; });
  const v = i => (vals[i] ?? "").trim(); let n = 0;
  const nn = v("cn-"+id); if (nn && nn !== cloName(c)){ renameClo(id, nn); n++; }
  CLO_FIELDS.forEach(([k]) => { const x = v(`cf-${k}-${id}`); if (x !== (c[k]||"")){ saveCloFix(id, k, x); n++; } });
  const o = optOf(c), kind = v("ok-"+id) || "손님", nm = v("on-"+id);
  if (kind==="손님"){ if (nm !== (o.guest||"")){ saveOpt(id, nm, o.like, o.likeType, o.likeDetail); n++; } }
  else { const det = kind==="매장" ? v("od-"+id) : SEED, lt = nm ? (kind==="매장" ? "신규 매장" : "아이템") : "";
    if (nm !== (o.like||"") || lt !== (o.likeType||"") || (nm && det !== (o.likeDetail||""))){ saveOpt(id, o.guest, nm, lt, det); n++; } }
  const bn = v("bn-"+id), bc = battleOf(c), cur = bc >= 0 ? DATA.battles[bc].name : "";
  if (bn !== cur){ saveBattleValue(id, bn); n++; }
  S.sheet = null; delete S.optKind[id]; render();
  if (!n) toast("바뀐 내용이 없어요");
}
/* 코디 수정 전체 폼: 손님의 요청을 모두 펼쳐 놓고 바뀐 것만 저장 */
function coordFullForm(n, list, mode){
  mode = mode || {};
  const cloNames = [...new Set(DATA.clo.map(cloName))].sort((a,b)=>a.localeCompare(b,"ko"));
  return `<form class="ed full" data-cofull="${esc(n)}">
    ${mode.one ? "" : fld("손님 이름", `<input class="field" id="pn-${esc(n)}" value="${esc(n)}">`)}
    ${mode.nameOnly ? "" : list.map(c => { const fx = S.cfix[c.id]||{}; return `<div class="ed-sec"><div class="ed-h"><b>${mode.one ? "" : `${esc(c.ps||"-")} ${esc(c.r)}`}</b><label class="chk"><input type="checkbox" id="cw-${c.id}" ${fx.wrong?"checked":""}> 잘못된 정보</label></div>
      ${fld("제목", `<input class="field" id="ct-${c.id}" value="${esc(cTitle(c))}" placeholder="원래 ${esc(c.r)}">`)}
      <div class="fld-row g2">${PARTS.map(([k,l]) => fld(l, `<input class="field" id="cp-${k}-${c.id}" list="dl-clo" value="${esc(cPart(c,k)||"")}" placeholder="${c[k]?`원래 ${esc(c[k])}`:"-"}">`)).join("")}</div>
    </div>`; }).join("")}${dl("dl-clo", cloNames)}
    <div class="ed-act"><button class="btn ghost" type="button" data-sheet="close">취소</button><button class="btn" type="submit">변경사항 저장</button></div>
  </form>`;
}
function saveCoordFull(n){
  const list = DATA.coord.filter(c => curPerson(c.pb)===n); const vals = {}, chk = {}; document.querySelectorAll("form[data-cofull] input").forEach(el => { if (el.type==="checkbox") chk[el.id] = el.checked; else if (el.id) vals[el.id] = el.value; });
  const v = i => (vals[i] ?? "").trim(); let k = 0;
  const nn = v("pn-"+n); if (("pn-"+n) in vals && nn && nn !== n){ renamePerson(n, nn); k++; }
  list.filter(c => ("ct-"+c.id) in vals).forEach(c => {
    const patch = {}, logs = [];
    const t = v("ct-"+c.id); if (t !== cTitle(c)){ patch.title = (!t || t===c.r) ? "" : t; logs.push({kind:"coordreq", from:cTitle(c), to:t||c.r, synced:false}); }
    PARTS.forEach(([pk, l]) => { const x = v(`cp-${pk}-${c.id}`); if (x !== (cPart(c,pk)||"")){ patch[PK(pk)] = (!x || x===c[pk]) ? "" : x; logs.push({kind:"coordreq", from:`${l} ${cPart(c,pk)||"-"}`, to:`${l} ${(x||c[pk])||"-"}`, synced:false}); } });
    const w = !!chk["cw-"+c.id]; if (w !== !!(S.cfix[c.id]?.wrong)){ patch.wrong = w; logs.push({kind:"coordwrong", from:cTitle(c), to:w?"잘못된 정보 표시":"표시 해제", synced:true}); }
    if (Object.keys(patch).length){ saveCfix(c, patch, logs[0]); k++; }
  });
  S.sheet = null; render(); toast(k ? `코디 ${k}건 저장했어요` : "바뀐 내용이 없어요");
}
/* 패션 체크 수정 전체 폼: 이름 · 통과 기록 · 코디 기록 · 대상 시설 · 대신 가능 */
function fcFullForm(oi){
  const r = S.chkscore[oi]||{}; const main = checkMain(oi), alt = checkAlt(oi);
  const facOpts = (sel) => `<option value="">+ 시설 추가</option>${DATA.fac.filter(f => !sel.includes(f.id)).map(f => `<option value="${f.id}">${esc(facName(f))}</option>`).join("")}`;
  const picked = (ids, key) => `<div class="pills">${ids.map(id => `<span class="pill must">${esc(facName(facById(id)))}<button type="button" class="pillx" data-fcrm="${key}|${id}" aria-label="빼기">×</button></span>`).join("")||`<span class="hint">없음</span>`}</div>`;
  const dm = S.fcDraft?.[oi]?.main ?? main.map(f=>f.id), da = S.fcDraft?.[oi]?.alt ?? alt.map(f=>f.id);
  return `<form class="ed full" data-fcfull="${oi}">
    ${fld("이름", `<input class="field" id="ck-${oi}" value="${esc(checkName(oi))}" placeholder="원래 ${esc(DATA.checks[oi].name)}">`)}
    <div class="fld-row g2">${fld("통과 · 인기도", `<input class="field" id="sp-${oi}" inputmode="numeric" value="${esc(r.pop ?? "")}">`)}${fld("통과 · 점수 /25", `<input class="field" id="ss-${oi}" inputmode="numeric" value="${esc(r.score ?? "")}">`)}
    ${fld("코디 · 매력", `<input class="field" id="cm-${oi}" inputmode="numeric" value="${esc(r.charm ?? "")}">`)}${fld("코디 · 점수 /25", `<input class="field" id="cs-${oi}" inputmode="numeric" value="${esc(r.cscore ?? "")}">`)}</div>
    ${S.scErr?`<div class="err">${esc(S.scErr)}</div>`:""}${S.scErr2?`<div class="err">${esc(S.scErr2)}</div>`:""}
    <div class="ed-sec"><div class="ed-h"><b>대상 시설</b></div>${picked(dm,"main")}<select class="field" id="fa-main-${oi}" data-fcadd="main">${facOpts([...dm,...da])}</select></div>
    <div class="ed-sec"><div class="ed-h"><b>대신 가능</b></div>${picked(da,"alt")}<select class="field" id="fa-alt-${oi}" data-fcadd="alt">${facOpts([...dm,...da])}</select></div>
    <div class="ed-act"><button class="btn ghost" type="button" data-sheet="close">취소</button><button class="btn ghost" type="button" data-fctemp="${oi}">임시저장</button><button class="btn" type="submit">변경사항 저장</button></div>
  </form>`;
}
function saveFcFull(oi){
  const vals = {}; document.querySelectorAll("form[data-fcfull] input").forEach(el => { if (el.id) vals[el.id] = el.value; });
  const v = i => (vals[i+"-"+oi] ?? "").trim(); let n = 0;
  const r = S.chkscore[oi]||{};
  const doPass = (v("sp")||v("ss")) && (String(r.pop??"")!==v("sp") || String(r.score??"")!==v("ss"));
  const doCoord = (v("cm")||v("cs")) && (String(r.charm??"")!==v("cm") || String(r.cscore??"")!==v("cs"));
  if (doPass){ saveScore(oi, v("sp"), v("ss")); n++; if (S.scErr) return; }
  if (doCoord){ saveCoordScore(oi, v("cm"), v("cs")); n++; if (S.scErr2) return; }
  const nm = v("ck"); if (nm && nm !== checkName(oi)){ renameCheck(oi, nm); n++; }
  const d = S.fcDraft?.[oi]; if (d){ const cm = checkMain(oi).map(f=>f.id), ca = checkAlt(oi).map(f=>f.id);
    if (JSON.stringify(d.main||cm)!==JSON.stringify(cm) || JSON.stringify(d.alt||ca)!==JSON.stringify(ca)){ saveCheckTargets(oi, d.main||cm, d.alt||ca); n++; } }
  S.sheet = null; S.fcDraft = {}; render(); if (!n) toast("바뀐 내용이 없어요");
}
/* 수정 팝업: 폰·PC 모두 가운데 모달.
   저장소 변경 등으로 다시 그려질 때 같은 팝업이면 입력 중인 값·커서·스크롤을 그대로 살리고, 열릴 때만 애니메이션 */
let sheetKey = "";
function renderSheet(){
  const box = $("#sheet"), key = S.sheet && hybrid() ? `${S.sheet.kind}|${S.sheet.id}` : "";
  const same = key && key === sheetKey, keep = {};
  let sc = 0, fid = "", caret = null;
  if (same){
    box.querySelectorAll("input[id],textarea[id],select[id]").forEach(el => { keep[el.id] = el.type==="checkbox" ? el.checked : el.value; });
    sc = box.querySelector(".sheet")?.scrollTop || 0;
    const ae = document.activeElement; if (ae && box.contains(ae) && ae.id){ fid = ae.id; try{ caret = ae.selectionStart; }catch(e){} }
  }
  box.innerHTML = sheetHtml();
  sheetKey = key;
  document.documentElement.classList.toggle("sheet-open", !!key);
  if (!key) return;
  const sh = box.querySelector(".sheet"), scrim = box.querySelector(".scrim");
  if (!same){ scrim?.classList.add("enter"); return; }
  Object.entries(keep).forEach(([id, v]) => { const el = document.getElementById(id); if (!el || !box.contains(el)) return; if (el.type==="checkbox") el.checked = v; else if (el.value !== v) el.value = v; });
  if (sh) sh.scrollTop = sc;
  if (fid){ const el = document.getElementById(fid); if (el && box.contains(el) && el.tagName!=="SELECT"){ el.focus({preventScroll:true}); try{ if (caret != null) el.setSelectionRange(caret, caret); }catch(e){} } }
}
function sheetHtml(){
  const sh = S.sheet; if (!sh || !hybrid()) return "";
  let sub = "", body = "";
  if (sh.kind==="fac"){ const f = DATA.fac.find(x => x.id===+sh.id); if (!f) return ""; sub = f.name !== facName(f) ? `원래 ${esc(f.name)}` : esc(f.name); body = facRenameForm(f); }
  if (sh.kind==="clo"){ const c = DATA.clo.find(x => x.id===+sh.id); if (!c) return ""; sub = `${esc(cloName(c))} · ${esc(c.c)}`; body = cloFullForm(c); }
  if (sh.kind==="coord"){ const n = sh.id; const list = DATA.coord.filter(c => curPerson(c.pb)===n); if (!list.length) return ""; sub = `${esc(n)} · 손님 이름`; body = coordFullForm(n, list, {nameOnly:true}); }
  if (sh.kind==="coordreq"){ const c = DATA.coord.find(x => x.id===+sh.id); if (!c) return ""; const n = curPerson(c.pb); sub = `${esc(n)} ${esc(c.ps||"")} · ${esc(cTitle(c))}`; body = coordFullForm(n, [c], {one:true}); }
  if (sh.kind==="fc"){ const oi = +sh.id; sub = `${oi+1}. ${esc(checkName(oi))}`; body = fcFullForm(oi); }
  if (sh.kind==="contest"){ const key = sh.id; const [c, g] = key.split("-g"); sub = `${CONTESTS.find(x=>x[0]===c)[1]} · ${GRADES[+g-1]}`; body = contestForm(key); }
  if (sh.kind==="bt"){ const i = +sh.id; if (!DATA.battles[i]) return ""; sub = esc(DATA.battles[i].name); body = btForm(i); }
  if (sh.kind==="battle"){ const c = DATA.clo.find(x => x.id===+sh.id); if (!c) return ""; const on = battleOf(c) >= 0; sub = esc(cloName(c));
    body = `<p class="confirm-p">${on ? `전투 추천을 해제할까요?` : `<b>${esc(battleFor(c))}</b>에 추천할까요?`}</p><div class="ed-act"><button class="btn ghost" type="button" data-sheet="close">취소</button><button class="btn" type="button" data-battle="${c.id}">${on?"해제":"추천"}</button></div>`; }
  return `<div class="scrim modal" data-sheet="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="${SHEET_TITLE[sh.kind]}">
    <div class="sh-t"><div><h3>${SHEET_TITLE[sh.kind]}</h3><div class="ss">${sub}</div></div><button class="close" data-sheet="close" aria-label="닫기">${ICON.x}</button></div>${body}</div></div>`;
}
const facRenameForm = f => { const nm = facName(f); return `<div class="edl"><div class="edl-h"><span class="fl">번역 이름 수정${nm!==f.name?` · 원래 ${esc(f.name)}`:""}</span></div>
            <form class="inl" data-rfac="${f.id}"><input class="field" id="rn-${f.id}" value="${esc(nm)}" aria-label="새 이름"><button class="btn" type="submit">저장</button></form></div>`; };

/* ---------- views ---------- */
const isOn = (k, cur) => Array.isArray(cur) ? (k==="전체" ? cur.length===0 : cur.includes(k)) : k===cur;
const chips = (list, cur, attr) => `<div class="chips" role="${Array.isArray(cur)?"group":"tablist"}">${list.map(([k,label,meta]) =>
  `<button class="chip ${isOn(k,cur)?"on":""}" data-${attr}="${esc(k)}" ${Array.isArray(cur)?`aria-pressed="${isOn(k,cur)}"`:`role="tab" aria-selected="${isOn(k,cur)}"`}>${label}${meta?`<b>${meta}</b>`:""}</button>`).join("")}</div>`;
const seg = (list, cur, attr) => `<div class="seg">${list.map(k => `<button class="${k===cur?"on":""}" data-${attr}="${k}">${k}</button>`).join("")}</div>`;
const ck = on => `<span class="ck ${on?"on":""}" aria-hidden="true">${ICON.check}</span>`;
const ckFac = f => { const d = facDone(f), p = putOf(f).filter(x => needOf(f).includes(x)).length;
  return !d && p ? `<span class="ck part" aria-hidden="true">${p}/${needOf(f).length}</span>` : ck(d); };
const stTag = f => facDone(f) ? semTag("done","완료") : facPartial(f) ? semTag("part","일부완료") : "";
const needLine = f => needOf(f).map(i => putShown(f).includes(i) ? `<span class="putdone">${i} ✓</span>` : i).join(" · ") || "상성 좋음 항목 없음";

/* 아이템 조건: 모아야 할 항목. 고르면 아래 시설 목록이 그 항목 기준으로 걸러짐 */
/* 아이템 숫자(제제 2026-11-19): 열린 매장 기준 / 전체 기준 두 숫자. 색은 세 단계
   - 미완료: 열린 매장에 아직 넣을 곳이 있음(필요 숫자 많은 3개는 진하게, 기존 그대로)
   - 열린 곳 완료: 열린 매장은 다 넣었고 아직 없는 매장에만 남음
   - 완전 완료: 남은 곳 없음 */
function itemRow(){
  const ns = missingShopSet();
  const openF = DATA.fac.filter(f => !facDone(f));
  const need = {}, needO = {};
  openF.forEach(f => needOf(f).filter(i => !putOf(f).includes(i)).forEach(i => { need[i] = (need[i]||0) + 1; if (!ns(f)) needO[i] = (needO[i]||0) + 1; }));
  /* [전체 | 체크](제제 2026-12-02): 체크 = 미완료 패션 체크의 필요 시설(열린 매장만) 기준. 숫자는 남은 필요 수 / 그 시설들 전체 필요 수 */
  const im = S.itemCnt === "fc" ? "fc" : "all", isAll = im === "all" && S.itemSort === "all";
  const fcF = new Set(); DATA.checks.forEach((_, oi) => { if (!fcDone(oi)) checkMain(oi).forEach(f => fcF.add(f.id)); });
  const cF = DATA.fac.filter(f => fcF.has(f.id) && !ns(f));
  const cLeft = {}, cAll = {};
  cF.forEach(f => needOf(f).forEach(i => { cAll[i] = (cAll[i]||0) + 1; if (!facDone(f) && !putOf(f).includes(i)) cLeft[i] = (cLeft[i]||0) + 1; }));
  const st = k => im === "fc" ? (cLeft[k] ? "todo" : cAll[k] ? "alldone" : "opendone") : needO[k] ? "todo" : need[k] ? "opendone" : "alldone";
  const keys = [...new Set([...Object.keys(need), ...ITEMS])];
  const sorted = im === "fc"
    ? keys.sort((a,b) => (cLeft[b]||0) - (cLeft[a]||0) || (cAll[b]||0) - (cAll[a]||0) || ITEMS.indexOf(a) - ITEMS.indexOf(b))
    /* 순서 [열림 | 전체](제제 2026-12-10): 열림 = 열린 매장에서 많이 필요한 순, 전체 = 안 연 매장까지 합쳐 많이 필요한 순 */
    : isAll ? keys.sort((a,b) => (need[b]||0) - (need[a]||0) || (needO[b]||0) - (needO[a]||0) || ITEMS.indexOf(a) - ITEMS.indexOf(b))
    : keys.sort((a,b) => (needO[b]||0) - (needO[a]||0) || (need[b]||0) - (need[a]||0) || ITEMS.indexOf(a) - ITEMS.indexOf(b));
  const top = new Set(sorted.filter(k => im === "fc" ? cLeft[k] : isAll ? need[k] : needO[k]).slice(0, 3));
  const it = S.itemPick, o = !!S.facExp.item, rel = S.itemAlt || "좋음";
  const openN = openF.filter(f => !ns(f)).length;
  const pill = k => { const s2 = st(k), cls = k===it ? "need" : s2==="todo" ? (top.has(k) ? "must" : "") : s2;
    return `<button class="pill ip-${s2} ${cls}" data-pick="${esc(k)}" aria-pressed="${k===it}" title="${im === "fc" ? `패션 체크 시설 남은 ${(cLeft[k]||0)*2} / 전체 ${(cAll[k]||0)*2}` : `열린 매장 ${(needO[k]||0)*2} / 전체 ${(need[k]||0)*2}`}">${s2==="alldone" ? `<span class="ip-ok" aria-hidden="true">✓</span>` : ""}${esc(k)}<b>${im === "fc" ? `${(cLeft[k]||0)*2}<small>/${(cAll[k]||0)*2}</small>` : `${(needO[k]||0)*2}<small>/${(need[k]||0)*2}</small>`}</b></button>`; };
  return `<div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">아이템</span><button class="chip sm fold" data-fexp="item" aria-expanded="${o}">${o?"접기 ▴":"펼치기 ▾"}</button></span>
    <span class="fh-act" style="gap:6px">${o && im === "all" ? `<span class="seg mini" role="group" aria-label="순서 기준">${[["open","열림"],["all","전체"]].map(([k,l])=>`<button class="${(isAll?"all":"open")===k?"on":""}" data-isort="${k}" aria-pressed="${(isAll?"all":"open")===k}">${l}<span class="ph-x">순</span></button>`).join("")}</span>` : ""}${o || it ? `<span class="seg mini">${[["all","전체"],["fc","체크"]].map(([k,l])=>`<button class="${im===k?"on":""}" data-icnt="${k}" aria-pressed="${im===k}">${l}</button>`).join("")}</span>` : ""}${it ? `<span class="seg mini">${["좋음","보통","나쁨"].map(k=>`<button class="${rel===k?"on":""}" data-ialt="${k}" aria-pressed="${rel===k}">${k}</button>`).join("")}</span>` : ""}</span></div>
  ${o ? `<div class="hint" style="margin:-2px 0 8px">${im === "fc" ? `숫자는 <b>남은 필요 / 전체 필요</b> · 미완료 패션 체크의 필요 시설 ${cF.length}곳(열린 매장만, 대신 가능 시설 제외) · 시설당 2개 기준</div>` : `숫자는 <b>열린 매장 / 전체</b> · 완료 안 된 ${openF.length}곳(열린 매장 ${openN}곳) · 시설당 2개 기준 · 좋음은 상태 '전체'면 아직 안 넣은 미완료 시설, 상태를 고르면 그 상태 전부 · 보통·나쁨은 완료 포함 전체</div>`}
  <div class="pills">${(im === "fc" ? sorted.filter(k => cAll[k] || k === it) : sorted).map(pill).join("")}</div>
  <div class="ip-legend">${im === "fc" ? `<span class="ip-k ip-todo">남음</span><span class="ip-k ip-alldone">✓ 다 넣음</span>` : `<span class="ip-k ip-todo">남음</span><span class="ip-k ip-opendone">열린 곳 완료</span><span class="ip-k ip-alldone">✓ 전부 완료</span>`}</div>` : ""}`;
}
/* 장르 조건 */
function genreRow(typeChips){
  const o = !!S.facExp.genre, cur = S.facType;
  return `<div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">장르</span><button class="chip sm fold" data-fexp="genre" aria-expanded="${o}">${o?"접기 ▴":"펼치기 ▾"}</button></span>
    <span class="fh-act"><button class="chip sm" data-act="ffoldall">전체 접기</button><button class="chip sm" data-act="fopenall">전체 펼치기</button><button class="chip sm ${S.facExpPin?"on":""}" data-act="fpin" aria-pressed="${!!S.facExpPin}" title="지금 접힘 상태를 다음에도 유지">${S.facExpPin?"고정됨":"고정"}</button></span></div>
  ${o ? chips(typeChips, cur, "ftype") : ""}`;
}
/* 요구·보상 태그: "서브컬쳐 계열" → 장르 태그 + 계열, "자수 & 50000엔" → 특수 옵션 태그 + 상금 */
/* 요구 문구 정리: 일본어 직역은 한국어로, 장르는 시설 장르 태그로 (어른→성숙, 서브컬처→서브컬쳐, 그루메→음식) */
const REQ_WORD = {"어른":"성숙","어른스러운":"성숙","성숙한":"성숙","서브컬처":"서브컬쳐","서브컬쳐":"서브컬쳐","그루메":"미식","구루메":"미식"};
function reqTags(req){
  const words = String(req||"").split(/\s+/).filter(Boolean); if (!words.length) return "";
  const TYPES = Object.keys(TYPE_COLOR);
  return words.filter(w => w!=="계열").map(w => { const base = (REQ_WORD[w] || w).replace(/(스러운|한)$/,""); const g = TYPES.find(t => base===t) || TYPES.find(t => REQ_WORD[base]===t);
    return g ? typeTag(g) : `<span class="tag plain">${esc(REQ_WORD[w] || w)}</span>`; }).join("");
}
function rewardTags(rw){
  const parts = String(rw||"").split("&").map(x=>x.trim()).filter(Boolean); if (!parts.length) return "";
  return parts.map(x => /엔$|원$|G$|^\d/.test(x) ? `<span class="tag plain">${esc(x.replace(/(엔|원)$/,"G"))}</span>` : semTag("sp", esc(x))).join("");
}
/* 패션 체크 보기: 읽기 전용. 시설 탭의 완료/일부완료 상태를 그대로 보여줌 */
const FAC_BY_NAME = Object.fromEntries(DATA.fac.map(f => [f.name, f]));
const checkName = oi => S.chkname[oi]?.name || DATA.checks[oi].name;
const CHECKS = DATA.checks.map((c,oi) => ({...c, oi})).filter(c => c.b.some(x => FAC_BY_NAME[x])).map(c => {
  const m = (c.note || "").match(/^(.*?)도 가능/);
  const alt = (c.altB && c.altB.length) ? c.altB.map(x => FAC_BY_NAME[x]).filter(Boolean) : m ? m[1].split("·").map(x => x.trim().replace(/\s*등$/, "")).map(x => FAC_BY_NAME[al("fac", x)]).filter(Boolean) : [];
  return {...c, main:c.b.map(x => FAC_BY_NAME[x]).filter(Boolean), alt};
});
/* 패션 체크는 1~20번만 시설과 관련(21번부터는 모델 체크). 대상·대신 가능은 chkname 문서의 main/alt(시설 id 배열)로 덮어쓸 수 있음 */
const FC_MAX = Math.min(20, DATA.checks.length);
const CHECK_BY_OI = Object.fromEntries(CHECKS.map(c => [c.oi, c]));
const facById = id => DATA.fac.find(f => f.id===id);
const checkMain = oi => { const o = S.chkname[oi]?.main; return (o ? o.map(facById) : (CHECK_BY_OI[oi]?.main || [])).filter(Boolean); };
const checkAlt = oi => { const o = S.chkname[oi]?.alt; return (o ? o.map(facById) : (CHECK_BY_OI[oi]?.alt || [])).filter(Boolean); };
/* 시설별 패션 체크 번호(1부터), 대신 가능 포함. 상태가 바뀌면 다시 계산 */
let FC_OF = {}, FC_ALT = {};
function buildFC(){
  FC_OF = {}; FC_ALT = {};
  for (let oi = 0; oi < FC_MAX; oi++){
    checkMain(oi).forEach(f => { (FC_OF[f.id] ||= []); if (!FC_OF[f.id].includes(oi+1)) FC_OF[f.id].push(oi+1); });
    checkAlt(oi).forEach(f => { (FC_OF[f.id] ||= []); if (!FC_OF[f.id].includes(oi+1)) FC_OF[f.id].push(oi+1); (FC_ALT[f.id] ||= []).push(oi+1); });
  }
  Object.values(FC_OF).forEach(a => a.sort((x,y) => x-y));
}
buildFC();
const scVal = (v, out) => v ? `<b>${v}</b>${out?` <span>/ 25</span>`:""}` : `<span class="pend">결과 대기</span>`;
const scoreLine = oi => { const r = S.chkscore[oi]; if (!r) return "";
  return `${r.pop?`<div class="scline">인기도 <b>${r.pop}</b> · 점수 ${scVal(r.score, true)}</div>`:""}${r.charm?`<div class="scline">코디 · 매력 <b>${r.charm}</b> · 점수 ${scVal(r.cscore, true)}</div>`:""}`; };
/* 임시저장: 인기도·매력만 먼저 적어 두고 점수는 나중에. 적은 칸만 저장 */
async function saveFcTemp(oi){
  const vals = {}; document.querySelectorAll("form[data-fcfull] input").forEach(el => { if (el.id) vals[el.id] = el.value; });
  const num = k => { const x = String(vals[k+"-"+oi] ?? "").replace(/[^\d]/g,""); return x ? +x : null; };
  const rec = {...(S.chkscore[oi]||{})}; let n = 0;
  for (const [k, f] of [["sp","pop"],["ss","score"],["cm","charm"],["cs","cscore"]]){ const v = num(k); if (v != null && v !== rec[f]){ if ((f==="score"||f==="cscore") && v > 25){ S.scErr = "점수는 25점 만점이에요"; render(); return; } rec[f] = v; n++; } }
  const nm = String(vals["ck-"+oi] ?? "").trim(); if (nm && nm !== checkName(oi)){ renameCheck(oi, nm); n++; }
  S.sheet = null; S.scErr = ""; S.scErr2 = ""; S.fcDraft = {};
  if (!n){ render(); toast("바뀐 내용이 없어요"); return; }
  S.chkscore = {...S.chkscore, [oi]:rec}; render(); toast("임시저장했어요 · 점수는 나오면 채워 주세요");
  if (db) try{ await writeSerial(`chkscore/k${oi}`, {...rec, t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function saveCoordScore(oi, cv, sv){
  const charm = Number(String(cv ?? document.getElementById("cm-"+oi).value).replace(/[^\d]/g,""));
  const cscore = Number(String(sv ?? document.getElementById("cs-"+oi).value).replace(/[^\d]/g,""));
  if (!charm || !cscore){ S.scErr2 = "매력과 점수를 숫자로 넣어 주세요"; render(); return; }
  if (cscore > 25){ S.scErr2 = "점수는 25점 만점이에요"; render(); return; }
  S.scErr2 = ""; const rec = {...(S.chkscore[oi]||{}), charm, cscore};
  S.chkscore = {...S.chkscore, [oi]:rec}; delete S.optDraft["cm-"+oi]; delete S.optDraft["cs-"+oi]; render();
  toast(`코디 매력 ${charm} · 점수 ${cscore} 저장`);
  if (db) try{ await writeSerial(`chkscore/k${oi}`, {...rec, t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function saveScore(oi, pv, sv){
  const pop = Number(String(pv ?? document.getElementById("sp-"+oi).value).replace(/[^\d]/g,""));
  const score = Number(String(sv ?? document.getElementById("ss-"+oi).value).replace(/[^\d]/g,""));
  if (!pop || !score){ S.scErr = "인기도와 점수를 숫자로 넣어 주세요"; render(); return; }
  if (score > 25){ S.scErr = "점수는 25점 만점이에요"; render(); return; }
  S.scErr = ""; S.chkscore = {...S.chkscore, [oi]:{...(S.chkscore[oi]||{}), pop, score}}; delete S.optDraft["sp-"+oi]; delete S.optDraft["ss-"+oi]; render();
  toast(`인기도 ${pop} · 점수 ${score} 저장`);
  if (db) try{ await writeSerial(`chkscore/k${oi}`, {...S.chkscore[oi], t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 시설 관리의 패션 체크 필터: 전체 + 선택한 번호, 펼치면 1~19 번호판(다중선택) */
function fcFilterRow(){
  const sel = S.facFcSel, open = !!S.facFcOpen, multi = S.fcMode==="multi";
  const nums = Array.from({length:FC_MAX}, (_,i) => i+1);
  return `<div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">패션 체크</span>${sel.map(n => `<button class="chip sm on ${fcDone(n-1)?"fcdone":""}" data-fcn="${n}" title="${esc(checkName(n-1))}${fcDone(n-1)?" · 완료":""}">${n}</button>`).join("")}${!multi && sel.length===1 ? `<button class="chip sm ghostchip" data-act="fcprev" ${sel[0]<=1?'disabled style="opacity:.4"':""} aria-label="이전 패션 체크">‹ ${sel[0]>1?sel[0]-1:""}</button><button class="chip sm ghostchip" data-act="fcnext" ${sel[0]>=FC_MAX?'disabled style="opacity:.4"':""} aria-label="다음 패션 체크">${sel[0]<FC_MAX?sel[0]+1:""} ›</button>` : ""}<button class="chip sm fold" data-fexp="fc" aria-expanded="${open}">${open?"접기 ▴":"펼치기 ▾"}</button></span>
    <span class="fh-act"><button class="chip sm" data-act="fcreset" ${sel.length||open?"":'disabled style="opacity:.5"'}>초기화</button><button class="chip sm ${multi?"":"on"}" data-act="fcsingle" aria-pressed="${!multi}">단일</button><button class="chip sm ${multi?"on":""}" data-act="fcmulti" aria-pressed="${multi}">다중</button></span></div>
  ${open ? (() => { const nx = fcNextNo();  /* 지금 해야 할 번호 강조(제제 2026-11-27): 고른 번호와 따로 */
    return `<div class="numpad">${nums.map(n => `<button class="${sel.includes(n)?"on":""} ${fcDone(n-1)?"fcdone":""} ${n===nx?"fcnext":""}" data-fcn="${n}" aria-pressed="${sel.includes(n)}" title="${esc(checkName(n-1))}${fcDone(n-1)?" · 완료":n===nx?" · 지금 할 차례":""}">${n}</button>`).join("")}</div>`; })() : ""}`;
}
/* 패션 체크 완료(제제 2026-11-09): chkscore/k{oi}.doneRun = 그 회차 run 경로. 회차가 바뀌면 자연히 미완료로 */
const fcDone = oi => S.chkscore[oi]?.doneRun === RUN;
/* 시설에 걸린 패션 체크(대신 가능 포함)가 전부 완료면 목록 아래로. 하나라도 남으면 그대로 */
const facFcAllDone = f => { const l = FC_OF[f.id]; return !!(l && l.length && l.every(n => fcDone(n-1))); };
/* 패션 체크 보상(옷본·재료·옵션)을 의류 필터 칩으로: 완료하면 그 칩을 선택, 취소하면 선택에서 뺌(제제 2026-11-09) */
function fcRewardChip(oi){
  const c = DATA.checks[oi]; if (!c) return null;
  const raw = c.site?.option && c.site.option !== "—" ? c.site.option : String(c.reward || "").split("&")[0];
  const nk2 = x => String(x || "").replace(/\s/g, "");
  const v = nk2(al("recipe", String(raw).trim())); if (!v) return null;
  for (const [key, f] of [["pat","p"],["mat","m"],["opt","o"]]){
    const hit = DATA.clo.find(x => nk2(x[f]) === v); if (hit) return [key, hit[f]];
  }
  return null;
}
function applyFcReward(oi, on){
  const r = fcRewardChip(oi); if (!r) return "";
  const [key, val] = r, f = ROWF[key], cur = S[f] || [];
  if (on){ if (cur.includes(val)) return val; S[f] = isMulti(key) ? [...cur, val] : [val]; }
  else { if (!cur.includes(val)) return ""; S[f] = cur.filter(x => x !== val); }
  remember(); return val;
}
async function toggleFcDone(oi){
  const on = !fcDone(oi), rec = {...(S.chkscore[oi]||{})};
  if (on) rec.doneRun = RUN; else delete rec.doneRun;
  let rw = applyFcReward(oi, on);
  /* 마지막 패션 체크(20)를 완료하는 순간(제제 2026-12-17): 의류 목록을 특수옵션 옷만 보이게(특수옵션 [전체]를 누른 것과 같게, 다른 줄에서 고른 것은 풂) 하고, 특수옵션 자동을 수동으로 */
  /* 정정(제제 2026-12-18): 특수옵션만이 아니라 장르·옷본·재료·옵션·특수옵션 전부 체크 + 액세서리도 보이게 */
  const last = on && oi + 1 === FC_MAX;
  if (last){ S.spOut = null; S.spAuto = false; S.pickAllOnce = 3; const cur = S.cloKind || []; if (!cur.includes("액세서리")) S.cloKind = [...(cur.length ? cur : ["전체 옷"]), "액세서리"]; pickAllRows(); remember(); saveCloView(); }
  /* 완료하면 시설 탭에서 골라 둔 그 패션 체크를 빼고 번호판을 접는다(제제 2026-11-18) */
  /* 완료하면 다음 번호(아직 안 한 것)를 골라 둠(제제 2026-11-19) */
  if (on && (S.facFcSel || []).includes(oi + 1)){ let nx = null; for (let n = oi + 2; n <= FC_MAX; n++) if (!fcDone(n-1)){ nx = n; break; }
    S.facFcSel = [...S.facFcSel.filter(n => n !== oi + 1), ...(nx && !S.facFcSel.includes(nx) ? [nx] : [])]; remember(); }  /* 목록(1~20)은 접지 않음(제제 2026-11-19) */
  S.chkscore = {...S.chkscore, [oi]:rec}; render(); toast(last ? `패션 체크 ${oi+1} 완료 · 옵션 전체 · ★수동` : on ? `패션 체크 ${oi+1} 완료${rw ? ` · 의류 필터에 ${rw} 선택` : ""}` : `패션 체크 ${oi+1} 완료 취소${rw ? ` · ${rw} 선택 해제` : ""}`, on ? () => { if (fcDone(oi)) toggleFcDone(oi); } : null);
  /* 패션 체크는 [이동]을 거의 항상 눌러서(클릭 기록 12-23: 88건 중 81건) 바로 의류 목록으로(제제 2026-12-23). 잘못 눌렀으면 알림의 [되돌리기] */
  clearTimeout(goCloT); if (on && rw){ if (S.tab !== "clo"){ S.tab = "clo"; S.quick = null; if (innerWidth < 740) S.cloExp = {}; remember(); render(); } requestAnimationFrame(scrollCloList); }
  if (db) try{ await writeSerial(`chkscore/k${oi}`, {...rec, t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 지금 할 패션 체크 = 완료한 것 중 가장 큰 번호 + 1(제제 2026-11-19). 그 체크에 걸린 시설 태그에 경고 표시 */
/* 패션 체크 보기로 돌아오면 지금 할 차례(점 찍힌 번호)를 선택(제제 2026-12-02) */
const fcAutoSel = () => { const nx = fcNextNo(); if (nx){ S.facFcSel = [nx]; S.fcNoteOpen = false; } };
const fcNextNo = () => { let m = 0; for (let n = 1; n <= FC_MAX; n++) if (fcDone(n-1)) m = n; return m < FC_MAX ? m + 1 : null; };
const fcTag = f => FC_OF[f.id] ? (() => { const nx = fcNextNo(), hot = !facFcAllDone(f) && nx != null && FC_OF[f.id].includes(nx);
  return semTag(facFcAllDone(f) ? "done" : "fc", `패션 체크 ${FC_OF[f.id].join("·")}${facFcAllDone(f) ? " 완료" : ""}${hot ? `<i class="fc-pin" title="지금 할 패션 체크 ${nx}" aria-label="지금 할 패션 체크">${ICON.warn}</i>` : ""}`); })() + (S.facFcSel.length && S.facFcSel.every(n => (FC_ALT[f.id]||[]).includes(n)) ? `<span class="tag">대신 가능</span>` : "") : "";
const dotFac = f => facDone(f) ? `<span class="fdot on" aria-label="완료">${ICON.check}</span>` : facPartial(f) ? `<span class="fdot part" aria-label="일부완료">${putOf(f).filter(x => needOf(f).includes(x)).length}/${needOf(f).length}</span>` : `<span class="fdot" aria-label="미완료"></span>`;
/* 패션 체크 수정 폼(기존 디자인 인라인용): 이름 / 통과 기록 / 코디 기록 */
function fcEditForm(oi){
  const ed = S.fcEdit; const any = ed.name||ed.pass||ed.coord;
  return `<form class="edl" data-fcall="${oi}">
      <div class="edl-h"><span class="fl">수정</span><div class="opts mini">${[["name","이름"],["pass","통과 기록"],["coord","코디 기록"]].map(([k,l]) => `<button type="button" class="opt ${ed[k]?"on":""}" data-fced="${k}" aria-pressed="${!!ed[k]}">${l}</button>`).join("")}</div>${any?`<button class="btn sm" type="submit" style="margin-left:auto">일괄 저장</button>`:""}</div>
      ${ed.name?`<div class="inl"><span class="fl" style="width:64px">이름</span><input class="field" id="ck-${oi}" value="${esc(S.optDraft["ck-"+oi] ?? checkName(oi))}" aria-label="새 패션 체크 이름"></div>`:""}
      ${ed.pass?`<div class="inl"><span class="fl" style="width:64px">통과 기록</span><input class="field" id="sp-${oi}" inputmode="numeric" value="${esc(S.optDraft["sp-"+oi] ?? S.chkscore[oi]?.pop ?? "")}" placeholder="인기도"><input class="field" id="ss-${oi}" inputmode="numeric" value="${esc(S.optDraft["ss-"+oi] ?? S.chkscore[oi]?.score ?? "")}" placeholder="점수 /25"></div>${S.scErr?`<div class="err">${esc(S.scErr)}</div>`:""}`:""}
      ${ed.coord?`<div class="inl"><span class="fl" style="width:64px">코디 기록</span><input class="field" id="cm-${oi}" inputmode="numeric" value="${esc(S.optDraft["cm-"+oi] ?? S.chkscore[oi]?.charm ?? "")}" placeholder="매력"><input class="field" id="cs-${oi}" inputmode="numeric" value="${esc(S.optDraft["cs-"+oi] ?? S.chkscore[oi]?.cscore ?? "")}" placeholder="점수 /25"></div>${S.scErr2?`<div class="err">${esc(S.scErr2)}</div>`:""}`:""}
      ${any?`<div class="hint">비워 둔 칸은 그대로 두고, 적은 것만 한 번에 저장해요.</div>`:`<div class="hint">바꿀 것을 고르면 입력 칸이 열려요.</div>`}
    </form>`;
}
/* 패션 체크 사이트 기준: 평론가·상금·보상 옵션·등장 조건 */
const fcSiteLine = st => !st ? "" : `<div class="check-facts">${factRows([["평론가", st.critic], ["상금", st.prize == null ? null : nf0(st.prize) + " G"], ["보상", st.option && st.option !== "—" ? st.option : st.win && st.win.replace(/\s*\/\s*/g, " · ").replace(/(액세서리|옷):\s*(\d+)/g, (m,k,id) => { const c = CLO_BY_ID.get(+id); return c ? `${k}: ${cloName(c)}` : m; })], ["등장 조건", st.appear && st.appear.replace(/^조건:\s*/, "").replace(/['‘’]/g, "")]])}</div>`;
function fcExtraList(){
  return `<div class="btextra">${(DATA.checksExtra||[]).map(c => `<div class="fccard"><div class="fc-h"><span class="fcnum">${c.site?.id ?? ""}</span><b class="fc-n">${esc(c.name)}</b></div>${fcSiteLine(c.site)}</div>`).join("")}<div class="hint">모델 체크는 사이트에만 있어요(필요 시설 없음) · 출처: KairoHistory 패션 체크</div></div>`;
}
/* 패션 체크 정보 카드: 이름 옆에 수정·주석 아이콘, 아래는 요구·보상 태그 */
/* 조건 줄이기(제제 2026-12-18): "큐트한 취미 계열" → [큐트][취미], "어른스러운 오락/서비스 계열" → [어른][오락/서비스]. "계열"이 없는 말(자랑하는 시설 등)은 그대로 */
const fcShort = t => { t = String(t || "").trim(); if (!t) return []; if (!/계열/.test(t)) return [t];
  return t.replace(/\s*계열/g, "").split(/\s+/).map(w => w.replace(/(스러운|한)$/, "")).filter(Boolean); };
/* 의류 탭의 네 줄을 전부 고른 상태로(잠긴 칸 제외) + 특수옵션 전부. 줄 목록(S.rowAvail)은 의류 탭을 한 번 그려야 생기므로, 없으면 다음에 그릴 때 한다 */
function pickAllRows(){ if (!S.rowAvail?.opt?.length) return false;
  S.cloCat = rowAllList("cat"); S.cloPat = rowAllList("pat"); S.cloMat = rowAllList("mat"); S.cloOpt = [...rowAllList("opt"), ...SP_OPTS];
  if (!S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, cat:true, pat:true, mat:true, opt:true};
  return true; }
/* 옷 줄 손으로 올리기/내리기(제제 2026-12-22): 목록에서 ▲ = 맨 위에 고정, ▼ = 맨 아래에 고정, 다시 누르면 풂.
   정렬 순서보다 먼저 적용. 이 회차 동안만, 이 기기에만 기억(localStorage fms-clopin, 회차가 바뀌면 비움) */
const cloPin = () => { try{ const m = JSON.parse(localStorage.getItem("fms-clopin") || "null"); if (m && m.run === RUN) return {top: m.top || [], bot: m.bot || [], step: m.step || []}; }catch(e){} return {top: [], bot: [], step: []}; };
function saveCloPin(m){ try{ localStorage.setItem("fms-clopin", JSON.stringify({run: RUN, ...m})); }catch(e){}
  /* 기기끼리 같게(제제 2026-12-22): 회차 폴더의 ui/clopin. 회차가 바뀌면 새 폴더라 저절로 비어 있음 */
  if (db) writeSerial("ui/clopin", {top: m.top, bot: m.bot, step: m.step, t: Date.now()}).catch(() => {}); }
function setCloPin(id, where){ const m = cloPin(), was = m[where].includes(id);
  m.top = m.top.filter(x => x !== id); m.bot = m.bot.filter(x => x !== id); m.step = m.step.filter(x => x.i !== id);
  if (!was){ if (where === "top") m.top.unshift(id); else m.bot.push(id); }
  saveCloPin(m); }
/* 한 칸씩 옮기기(제제 2026-12-22): 정렬된 자리에서 몇 칸 옮겼는지(step = [{i:옷 id, n:칸 수}])만 기억한다.
   정렬·선택이 바뀌어도 "제자리에서 n칸"으로 따라감. 적은 순서대로 차례로 적용. 반대로 눌러 제자리가 되면 기록을 지움.
   맨 위·맨 아래에 고정된 옷은 그 묶음 안에서 순서를 바꾸고, 묶음 밖으로 나가면 고정을 푼다 */
let cloMidBase = [];   /* 지금 목록에서 고정 안 된 옷 id(정렬만 된 순서). viewClo가 채움 */
const applySteps = (ids, steps) => { const L = [...ids]; for (const {i, n} of steps){ const x = L.indexOf(i); if (x < 0 || !n) continue; L.splice(x, 1); L.splice(Math.max(0, Math.min(L.length, x + n)), 0, i); } return L; };
function stepCloPin(id, dir){ const m = cloPin();
  for (const w of ["top", "bot"]){ const a = m[w], x = a.indexOf(id); if (x < 0) continue;
    const y = x + dir; if (y >= 0 && y < a.length){ a[x] = a[y]; a[y] = id; } else if ((w === "top" && dir > 0) || (w === "bot" && dir < 0)) m[w] = a.filter(v => v !== id); else return;
    return saveCloPin(m); }
  const others = m.step.filter(v => v.i !== id), base = applySteps(cloMidBase, others), cur = applySteps(cloMidBase, m.step).indexOf(id), x0 = base.indexOf(id);
  if (cur < 0 || x0 < 0) return;
  const to = Math.max(0, Math.min(base.length - 1, cur + dir)); if (to === cur) return;
  m.step = to === x0 ? others : [...others, {i: id, n: to - x0}];
  saveCloPin(m); }
function clearCloPin(){ saveCloPin({top: [], bot: [], step: []}); }
function fcInfoCard(oi){
  const c = DATA.checks[oi]; if (!c) return "";
  const main = checkMain(oi), alt = checkAlt(oi), n = main.filter(facDone).length;
  const noteOpen = !!S.fcNoteOpen, hasNote = !!(alt.length || c.note);
  return `<div class="fccard">
    <div class="fc-h"><span class="fcnum">${oi+1}</span><b class="fc-n">${esc(checkName(oi))}</b>
      ${(() => { /* 한 줄로(제제 2026-12-18): 시설 [조건] 점수 · 코디 [조건] 점수 · 보상. 조건은 "계열"·"~한"을 떼고 칸으로 */
      const r = c.site?.req, tg = L => L.map(x => `<span class="fc-tg">${esc(x)}</span>`).join("");
      const cond = (r?.conds || []).flatMap(x => fcShort(x.replace(/^[^:]+:\s*/, "")));
      const rw = String(c.reward||"").replace(/\s*[&+,·]\s*[\d,?]+\s*(G|엔|원)\b/gi,"").replace(/^[\d,?]+\s*(G|엔|원)$/i,"").trim();
      const it = [
        (c.req || r?.facN != null) && `<span class="fc-it"><em>시설</em>${tg(fcShort(c.req))}${r?.facN != null ? `<b class="fc-sc">${nf0(r.facN)}</b>` : ""}</span>`,
        (cond.length || r?.cv != null) && `<span class="fc-it"><em>코디</em>${tg(cond)}${r?.cv != null ? `<b class="fc-sc">${nf0(r.cv)}</b>` : ""}</span>`,
        rw && `<span class="fc-it"><em>보상</em><b>${esc(rw)}</b></span>`,
        scoreLine(oi) && `<button type="button" class="linkbtn" data-fcrec="${oi}" aria-expanded="${S.fcRecOpen===oi}">${S.fcRecOpen===oi?"기록 접기":"기록 보기"}</button>`].filter(Boolean);
      return it.length ? `<div class="fc-line">${it.join("")}</div>` : ""; })()}
      ${hybrid()?`<button class="iconbtn act" data-sheet="fc|${oi}" aria-label="이름·기록 수정">${ICON.pen}</button>`:""}<button class="iconbtn act ${fcDone(oi)?"on":""}" data-fcdone="${oi}" aria-label="패션 체크 ${oi+1} ${fcDone(oi)?"완료 취소":"완료"}" aria-pressed="${fcDone(oi)}">${ICON.ok}</button>${hasNote?`<button class="iconbtn act ${noteOpen?"on":""}" data-act="fcnote" aria-label="주석 보기" aria-expanded="${noteOpen}">${ICON.note}</button>`:""}
      <span class="fc-c">${main.length?`${n} / ${main.length}`:"대상 없음"}</span></div>
    ${scoreLine(oi) && S.fcRecOpen===oi ? scoreLine(oi) : ""}
    ${noteOpen ? `${alt.length?`<div class="altline">대신 가능: ${alt.map(f => `<span class="${facDone(f)?"altdone":""}">${esc(facName(f))}${facDone(f)?" ✓":""}</span>`).join(" · ")}</div>`:""}${c.note?`<div class="note-bar" style="margin-top:8px">${esc(c.note)}</div>`:""}` : ""}
    ${!hybrid() ? fcEditForm(oi) : ""}
  </div>`;
}

/* 신규 매장: 그 매장을 여는 옷이 있고 전부 미완료면 아직 없는 매장 (매장 이름과 시설 이름은 같게 맞춰 둠) */
const nk = x => x.replace(/\s/g,"");
function missingShopSet(){
  const ref = {};
  DATA.clo.forEach(c => { if (c.done===null) return; const o = optOf(c); if (o.likeType!=="신규 매장" || !o.likeDetail) return;
    o.likeDetail.split("/").forEach(n => { const k = nk(n); (ref[k] ||= []).push(c); }); });
  return f => { const l = ref[nk(facName(f))] || ref[nk(f.name)]; return !!l && l.every(c => !cloDone(c)); };
}
if (S.facType === "우선개량"){ S.facType = "전체"; S.facMode = "p40"; }
const facModeOf = () => S.facMode || (S.facFcSel?.length ? "fc" : S.itemPick ? "item" : S.facType && S.facType!=="전체" ? "genre" : "all");
/* 고른 보기의 줄은 늘 펼쳐서(접기 버튼 없이) 보여 준다 */
function facModeRow(fm, typeChips){
  const keep = S.facExp, keepFc = S.facFcOpen;
  S.facExp = {...keep, genre:true, item:true}; S.facFcOpen = true;
  const h = fm==="genre" ? genreRow(typeChips) : fm==="fc" ? fcFilterRow() : itemRow();
  S.facExp = keep; S.facFcOpen = keepFc;
  return h.replace(/<button class="chip sm fold" data-fexp="[^"]*"[^>]*>[\s\S]*?<\/button>/g, "")
    .replace(/<button class="chip sm[^"]*" data-act="(?:ffoldall|fopenall|fpin|fcopen)"[^>]*>[\s\S]*?<\/button>/g, "");
}
function viewFac(){
  const types = ["전체", ...Object.keys(TYPE_COLOR)];
  const typeChips = types.map(t => { const g = DATA.fac.filter(f => t==="전체" || f.type===t); return [t, t, `${g.filter(facDone).length}/${g.length}`]; });
  /* 우선개량은 보기 줄로 옮김(제제 2026-11-19) */
  /* 보기 나누기(제제 2026-11-19): 전체 보기 | 장르 | 패션 체크 | 아이템. 고른 보기의 조건만 걸고, 다른 보기의 선택은 그대로 둔다 */
  const fm = facModeOf(), fType = fm==="p40" ? "우선개량" : fm==="genre" && S.facType !== "우선개량" ? S.facType : "전체", fFc = fm==="fc" ? S.facFcSel : [], fIt = fm==="item" ? S.itemPick : "";
  let rows = DATA.fac.filter(f => fType==="전체" || (fType==="우선개량" ? f.p40 : f.type===fType));
  const stOf = f => facDone(f) ? "완료" : facPartial(f) ? "일부완료" : "미완료";
  if (facSts().length) rows = rows.filter(f => facSts().includes(stOf(f)));
  if (fFc.length) rows = rows.filter(f => (FC_OF[f.id]||[]).some(n => fFc.includes(n)));
  /* 항목으로 찾기: 좋음은 상태가 '전체'일 때만 아직 안 넣은 미완료 시설로 좁힘.
     미완료·일부완료·완료를 고르면 그 상태에서 상성 좋음인 시설을 전부 보여 줌(넣고 완료한 시설이 완료 탭에서 사라지던 문제, 2026-11-09) */
  const it = fIt, idx = ITEMS.indexOf(it), rel = S.itemAlt || "좋음";
  const notPut = f => !facDone(f) && !putOf(f).includes(it);
  if (idx >= 0) rows = rows.filter(f => rel==="좋음" ? f.m[idx]==="◎" : rel==="보통" ? f.m[idx]==="◯" : f.m[idx]==="×");
  const q = S.facQ.trim();
  if (q) rows = rows.filter(f => facName(f).includes(q) || f.name.includes(q) || needOf(f).some(i => i.includes(q)));
  const TYPES = Object.keys(TYPE_COLOR);
  const baseSort = (a,b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || needOf(a).length - needOf(b).length || a.id - b.id;
  /* 정렬 버튼: 아이템 보기에서는 [기본순|패션 체크순|우선개량순|장르순](제제 2026-12-02), 그 외는 예전 그대로 */
  const sortOpts = fm==="item" ? ["기본순","패션 체크순","우선개량순","장르순"] : ["기본순","좋음 적은순","패션 체크순","장르순","이름순"];
  const curSort = sortOpts.includes(S.facSort) ? S.facSort : "기본순";
  /* 우선개량순: 우선개량 시설 중 40P 아직 → 40P 함 → 그 밖의 시설 */
  const p40Key = f => f.p40 ? (p40Done(f) ? 1 : 0) : 2;
  const first = {
    "우선개량순": (a,b) => p40Key(a) - p40Key(b),
    "이름순": (a,b) => facName(a).localeCompare(facName(b), "ko"),
    "장르순": (a,b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.id - b.id,
    "좋음 적은순": (a,b) => needOf(a).length - needOf(b).length,
    /* 높은 패션 체크 번호(레벨)부터, 걸린 체크가 없는 시설은 뒤(제제 2026-11-10) */
    "패션 체크순": (a,b) => Math.max(0, ...(FC_OF[b.id]||[])) - Math.max(0, ...(FC_OF[a.id]||[])) || (FC_OF[b.id]?.length||0) - (FC_OF[a.id]?.length||0),
  }[curSort];
  const noStore = missingShopSet();
  /* 아직 안 연 매장이 맨 아래. 패션 체크 완료 시설은 '패션 체크순'일 때만, 안 연 매장보다는 위로 내림(제제 2026-11-09) */
  const fcSink = curSort==="패션 체크순" ? facFcAllDone : () => false;
  /* 아이템 모드(좋음): 그 아이템을 넣은 시설(완료 포함)은 아래로, 안 연 매장보다는 위(제제 2026-11-10) */
  const putSink = idx >= 0 && rel==="좋음" ? f => !notPut(f) : () => false;
  /* 우선개량 보기: 40P 체크한 시설은 아래로, 안 연 매장보다는 위(제제 2026-11-11) */
  const p40Sink = fType==="우선개량" ? f => p40Done(f) : () => false;
  rows = [...rows].sort((a,b) => (noStore(a)?1:0) - (noStore(b)?1:0) || (p40Sink(a)?1:0) - (p40Sink(b)?1:0) || (putSink(a)?1:0) - (putSink(b)?1:0) || (fcSink(a)?1:0) - (fcSink(b)?1:0) || (first ? first(a,b) : 0) || baseSort(a,b));
  const pc = rows.filter(facPartial).length;
  const fcOne = fFc.length===1 && fFc[0] <= FC_MAX ? fFc[0]-1 : null;
  const canPut = idx >= 0 && rel==="좋음";
  return `<section class="card facility-catalog">
    <div class="seg wide facmode" role="group" aria-label="시설 보기">${[["all","전체<span class=\"ph-x\"> 보기</span>"],["genre","장르"],["fc","<span class=\"ph-x\">패션 </span>체크"],["item","아이템"],["p40","우선<span class=\"ph-x\">개량</span>"]].map(([k,l]) => `<button type="button" class="${fm===k?"on":""}" data-facmode="${k}" aria-pressed="${fm===k}">${l}</button>`).join("")}</div>
    ${fm==="all" || fm==="p40" ? "" : `<div class="facmode-b">${facModeRow(fm, typeChips)}</div>`}
    ${fcOne!=null ? fcInfoCard(fcOne) : ""}
    <div class="tools toolsgap facview-below"><div class="seg">${["전체","미완료","일부완료","완료"].map(k => { const on = k==="전체" ? !facSts().length : facSts().includes(k); return `<button class="${on?"on":""}" data-fst="${k}" aria-pressed="${on}">${k}</button>`; }).join("")}</div></div>
    <div class="tools" style="margin-top:8px">${seg(sortOpts, curSort, "fsort")}<input class="search" id="facQ" placeholder="시설이나 항목 검색" value="${esc(S.facQ)}" aria-label="시설 검색"></div>
    ${(() => { const bp = rows.filter(f => notPut(f) && !noStore(f)); /* 아직 없는 매장은 빼고(제제 2026-11-19) */ return canPut && bp.length ? `<div class="bulkput"><span>열린 매장 ${bp.length}곳에 <b>${esc(it)}</b>을(를) 넣었다면</span><button class="btn sm" data-putall="${bp.map(f=>f.id).join(",")}|${esc(it)}">모두 넣었어요</button></div>` : ""; })()}
    <div class="filterline"><span>${rows.filter(facDone).length} / ${rows.length} 완료${pc?` · 일부 ${pc}`:""}${it?` · ${esc(it)} 상성 ${rel}`:""}${fcOne!=null?` · 패션 체크 ${fcOne+1}`:fFc.length?` · 패션 체크 ${fFc.join("·")}`:""}</span></div>
    <div class="list">${rows.length ? rows.map(f => {
      const d = facDone(f), opened = S.facOpen===f.id, nm = facName(f), put = putShown(f);
      return `<div class="${opened?"open":""}">
        <div class="row ${d?"done":""} ${noStore(f)?"nostore":""}">
          ${canPut ? `<button data-put="${f.id}|${esc(it)}" aria-label="${esc(nm)}에 ${esc(it)} ${put.includes(it)?"넣음 취소":"넣음"}" title="${esc(it)}만 체크해요. 좋음 항목을 다 넣으면 시설 완료">${ck(d || put.includes(it))}</button>`
            : fType==="우선개량" ? `<button class="p40row" data-p40ck="${f.id}" aria-pressed="${p40Done(f)}" aria-label="${esc(nm)} 40P 업그레이드 ${p40Done(f)?"체크 해제":"했음"}" title="우선개량 보기에서는 40P만 체크해요">${ck(p40Done(f))}</button>`
            : `<button data-tfac="${f.id}" aria-label="${esc(nm)} ${d?"미완료로":"전체 완료로"} 바꾸기">${ckFac(f)}</button>`}
          <button class="body" data-ofac="${f.id}" style="text-align:left">
            <div class="t"><span class="n">${esc(nm)}</span>${noStore(f)?`<span class="tag nostore">아직 없는 매장</span>`:""}${typeTag(f.type)}${facPartial(f)?semTag("part","일부완료"):""}${fcTag(f)}${f.p40?p40Tag(f):""}</div>
          </button>
          ${opened && hybrid() ? `<button class="iconbtn act" data-sheet="fac|${f.id}" aria-label="${esc(nm)} 이름 수정">${ICON.pen}</button>` : ""}
          <button class="iconbtn" data-ofac="${f.id}" aria-label="자세히">${ICON.chev}</button>
        </div>
        <div class="rowpills pills">${needOf(f).map(i=>`<button class="pill ${put.includes(i)?"need":"must"}" data-put="${f.id}|${esc(i)}" aria-pressed="${put.includes(i)}">${put.includes(i)?"✓ ":""}${i}</button>`).join("")||'<span class="hint">상성 좋음 항목 없음</span>'}</div>
        ${opened ? `<div class="detail item-detail dv-host">${facDetail(f)}${hybrid() ? "" : facRenameForm(f)}</div>` : ""}
      </div>`; }).join("") : `<div class="empty">조건에 맞는 시설이 없어요</div>`}</div>
  </section>`;
}

/* 시설 상세(2026-11-07): 옷 상세와 같은 틀. 사이트 값 → 상성 보통·나쁨 · 패션 체크 · 효과 · 40P. 상성 좋음은 행 아래 칩에 이미 있어서 뺌 */
function facDetail(f){
  /* 시설 상세(제제 2026-12-02): 아이템 상성(보통·나쁨)만. 상성 좋음은 줄 아래 칩에 있음. 옷 상세와 같은 새 틀 */
  const line = L => L.length ? `<p class="dv-line">${L.map(x => `<span class="dvi">${esc(x)}</span>`).join(`<i class="dvsep"> · </i>`)}</p>` : `<p class="dv-empty" style="margin:0">없음</p>`;
  return `<div class="dv">
    <section class="dv-sec" style="padding-top:0"><h4>상성 보통 ◯</h4>${line(goodOf(f))}</section>
    <section class="dv-sec dv-sep"><h4>상성 나쁨 ×</h4>${line(badOf(f))}</section>
    <div class="dv-foot"><span>${f.site?.preview ? "화면 검토용 예시 수치" : f.site ? "기준값: KairoHistory" : "기준값: 기존 노트"}</span></div>
  </div>`;
}
/* 게임에서 확인할 것: 경고 아이콘 → 펼침. 확인한 항목은 meta/verify {done:{k:true}}에 저장 */
const verifyLeft = () => (DATA.verify||[]).filter(v => !S.verifyDone?.[v.k]);
function verifyBtn(){ const n = verifyLeft().length, o = !!S.verifyOpen;
  return `<button class="iconbtn warnbtn ${n?"has":""} ${o?"on":""}" data-act="verify" aria-expanded="${o}" aria-label="게임에서 확인할 것 ${n}건" title="게임에서 확인할 것">${ICON.warn}${n?`<b>${n}</b>`:""}</button>`; }
function verifyBox(){
  const list = DATA.verify||[], done = S.verifyDone||{};
  const nm = (id, sh) => { const c = DATA.clo.find(x => x.id===id); return c ? `<button class="pill vchip" data-sheet="clo|${id}">${esc(cloName(c))}${sh?`<span class="hint">${esc(c[sh]||"-")}</span>`:""}</button>` : ""; };
  return `<div class="vbox"><div class="vbox-h">${ICON.warn}<b>게임에서 확인할 것</b><span class="hint">${verifyLeft().length} / ${list.length}</span></div>
    ${list.map(v => { const on = !!done[v.k]; return `<div class="vrow ${on?"done":""}"><button class="ck ${on?"on":""}" data-vdone="${v.k}" aria-pressed="${on}" aria-label="${esc(v.t)} 확인함">${on?ICON.check:""}</button>
      <div class="vbody"><div class="vt">${esc(v.t)}</div>${v.n?`<div class="hint">${esc(v.n)}</div>`:""}<div class="pills">${(v.ids||[]).map(id => nm(id, v.sh)).join("")}${(v.names||[]).map(x => `<span class="pill">${esc(x)}</span>`).join("")}</div></div></div>`; }).join("")}
  </div>`;
}
/* 필요한 옵션: counts{옵션: 개수} + picks[옷 번호](2026-11-09 추가, 제제 승인). picks가 없는 예전 문서도 그대로 읽힘 */
async function saveOptCnt(cnt, picks = S.optPicks || []){
  S.optCnt = cnt; S.optPicks = picks; render();
  if (db) try{ await writeSerial("ui/optcnt", {counts:cnt, picks, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function toggleVerify(k){
  S.verifyDone = {...(S.verifyDone||{}), [k]: !S.verifyDone?.[k]}; render();
  if (db) try{ await writeSerial("meta/verify", {done:S.verifyDone, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 다른 가게 직원 배틀(사이트에만 있음, 노트 기록 없음): 참가비·등장 조건·보상만 */
function btExtraList(){
  /* 작은 카드로: 이름 · 참가비 · ✓, 아래에 보상·등장(·의류 조건) 두 줄(제제 2026-11-10: 제목이 크고 오른쪽이 비어 정렬이 이상함) */
  const btxCard = b => { const st = b.site || {}, cond = (st.clothCond || "").split(";").map(x => x.trim().replace(/^[^:]+:\s*/, "")).filter(Boolean).join(" · ");
    const rows = [["보상", fmtWin(st.win)], ["등장", btAppear(st.appear)], ...(cond ? [["의류 조건", cond]] : [])].filter(([, v]) => v);
    return `<div class="btx ${btDone(btKeyX(b))?"btdone":""}"><div class="btx-h"><b class="btx-n">${esc(b.name)}</b>${st.fee!=null?`<span class="btx-fee">${nf0(st.fee)}G</span>`:""}${btAuto(btKeyX(b)) ? `<span class="btx-auto">${ICON.ok}승리</span>` : btDoneBtn(btKeyX(b), b.name)}</div><dl class="btx-dl">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>`; };
  return `<div class="btextra"><div class="btx-list">${(DATA.battlesExtra||[]).map(btxCard).join("")}</div><div class="hint">다른 가게 직원은 항상 이기니, 그 직원이 여는 장르를 의류 장르 줄에서 고르면 자동으로 승리 처리돼요(장르를 아직 안 골랐으면 ✓로 직접) · 출처: KairoHistory 배틀</div></div>`;
}
function battleRow(){
  const sel = S.cloBt, o = S.btOpen !== false, on = !!S.cloBtView;
  return `<div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0"><i class="rdot r-bt" aria-hidden="true"></i>전투</span><span class="hint">승리 ${DATA.battles.filter((b,i) => btDone(i)).length}/${DATA.battles.length}</span>${sel!=null&&DATA.battles[sel]?`<button class="chip sm on" data-cbt="${sel}">${esc(bShort(sel))} ×</button>`:""}<button class="chip sm fold" data-act="btopen" aria-expanded="${o}">${o?"접기 ▴":"펼치기 ▾"}</button></span>
    <span class="fh-act">${verifyBtn()}<button class="switch ${on?"on":""}" data-act="btview" role="switch" aria-checked="${on}" ${sel==null?'disabled':''}><i aria-hidden="true"></i>전투 리스트</button></span></div>
  ${o ? `<div class="chips cfoldchips">${DATA.battles.map((b,i) => `<button class="chip ${sel===i?"on":""} ${btDone(i)?"fcdone":""}" data-cbt="${i}" aria-pressed="${sel===i}" title="${btDone(i)?"승리":""}">${btDone(i)?ICON.ok:""}${esc(bShort(i))}</button>`).join("")}${(DATA.battlesExtra||[]).length?`<button class="chip ${S.btExtra?"on":""}" data-act="btextra" aria-pressed="${!!S.btExtra}">다른 가게 직원 ${(DATA.battlesExtra||[]).filter(b => btDone(btKeyX(b))).length}/${(DATA.battlesExtra||[]).length}</button>`:""}</div>` : ""}
  ${o && S.btExtra ? btExtraList() : ""}`;
}
const gsOf = name => { const c = DATA.clo.find(x => cloName(x)===name || x.n===name); const g = c && GS_BY[c.id]; return g ? {q:g[1], charm:g[2]} : null; };
const btOverall = res => { const v = ["q","c","s"].map(k => res[k]).filter(Boolean); if (!v.length) return null;
  const ok = v.filter(x => x==="성공").length; if (ok===3) return {cls:"green", t:"전체 성공"}; if (ok) return {cls:"amber", t:`부분 성공 ${ok}/3`}; return {cls:"red", t:"실패"}; };
async function btSave(i, rec){ S.battleRec = {...S.battleRec, [i]:rec}; render(); if (db) try{ await writeSerial(`battles/b${i}`, rec); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); } }
function btTotals(i){ const r = bRec(i), b = DATA.battles[i]; const sl = btSlots(i).map(([k]) => r.slots?.[k] || {});
  const sum = f => { const v = sl.reduce((a,x) => a + (Number(x[f])||0), 0); return v || null; }; return {q:sum("q"), c:sum("charm"), s:r.stat ?? null}; }
const btTryRow = (t, n, b) => `<div class="bttry-row"><span class="k">${n+1}차</span><span class="btres">${[["q","품질"],["c","매력"],["s",esc(b.stat)]].map(([k,l]) => `<span class="v">${l} <b>${t[k]!=null?nf0(+t[k]):"-"}</b>${t.res?.[k]?`<i class="${t.res[k]==="성공"?"ok":"ng"}">${t.res[k]}</i>`:""}</span>`).join("")}</span><span class="d">${fmtT(t.t)}</span></div>${t.wear?.length ? `<div class="bttry-wear">${t.wear.map(x => `<div><span class="k">${(BT_SLOTS.find(s => s[0]===x.k)||[])[1]||""}</span><span class="n">${esc(x.n||"-")}</span><span class="v">품질 <b>${x.q!=null?nf0(+x.q):"-"}</b></span><span class="v">매력 <b>${x.charm!=null?nf0(+x.charm):"-"}</b></span></div>`).join("")}</div>` : ""}`;
/* 전투 사이트 기준(제제 원칙: 기준값 먼저): 요청·의류 조건·기준값(품질·매력·능력치, 코디 합계)·참가비·보상, 일치 의류·추천 세트 */
/* 보상 글 정리: "해금 캐릭터: / 오립우 / 해금 시설: / 현관 / 해금 시설: / 귀여운 바닥" → 해금 캐릭터 오립우 · 해금 시설 현관, 귀여운 바닥 */
function fmtWin(w){
  if (!w) return null; const out = []; let cur = null;
  String(w).split(/\s*\/\s*/).filter(Boolean).forEach(t => { const m = t.match(/^([^:]+):\s*(.*)$/);
    if (m){ const k = m[1].trim(); cur = out.find(x => x.k === k) || (out.push({k, v:[]}), out[out.length-1]); if (m[2]) cur.v.push(m[2].trim()); }
    else if (cur) cur.v.push(t.trim()); else out.push({k:"", v:[t.trim()]}); });
  return out.map(x => (x.k ? `${x.k} ` : "") + x.v.join(", ")).join(" · ");
}
const btAppear = a => a ? String(a).replace(/^조건:\s*/, "").replace(/^배틀:\s*(.+)$/, "$1 승리 후") : null;
const btStatName = (st, fb) => fb || (String(st?.request || "").match(/(\S+)\s*능력도/) || [])[1] || "능력치";
/* 전투 상세(제제 2026-11-10 정리): 조건·보상 한 칸 / 맞는 의류·추천 세트·상대 코디 / 상대 기준과 내 기록(결과 버튼 포함).
   예전 '내 전투 준비'(노트 조건·보상 옵션·점원 능력)와 합계 줄은 위와 겹쳐서 없앰. 요청 문장도 조건+능력과 같은 말이라 뺌 */
function btSiteBlock(st, o = {}){
  if (!st) return "";
  const {mine, stat, res, i, noSrc, my = ""} = o, rec = mine != null;
  const values = st.values || [], sn = btStatName(st, stat);
  const keys = ["q","c","s"], labels = ["품질", "매력", sn];
  const rsBtn = (k, l) => { const v = res?.[k]; return `<button class="rs ${v==="성공"?"ok":v==="실패"?"ng":""}" data-btres="${i}|${k}" aria-label="${l} 결과: ${v||"미정"}">${v||"결과"}</button>`; };
  const comparisons = values.map((v,n) => v == null ? "" : `<div class="comparison-row ${rec?"":"norec"}"><span>${labels[n]}</span><strong>${nf0(v)}</strong>${rec ? `<span>${mine[n] == null ? "-" : nf0(mine[n])}</span>${mine[n] == null ? "<span></span>" : `<span class="${mine[n]>=v?"bt-ok":"bt-ng"}">${mine[n]>=v?"+":"−"}${nf0(Math.abs(mine[n]-v))}</span>`}<span>${rsBtn(keys[n], labels[n])}</span>` : ""}</div>`).join("");
  const cond = (st.clothCond || "").split(";").map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^([^:]+):\s*(.*)$/); return m ? [m[1], m[2]] : ["조건", x]; });
  const facts = factRows([...(cond.length ? [["의류 조건", cond.map(x => x[1]).join(" · ")]] : []), ...(values[2] != null || stat ? [["능력", sn]] : []), ["보상", fmtWin(st.win)], ["참가비", st.fee == null ? null : nf0(st.fee) + " G"], ["등장", btAppear(st.appear)]]);
  const clothes = [...new Map((st.clothes || []).map(x => ({x,c:CLO_BY_ID.get(x.id)})).filter(x => x.c).map(x => [x.c.id,x])).values()].sort((a,b) => cloDone(b.c)-cloDone(a.c));
  /* 추천 세트: 같은 번호의 코디 세트가 있으면 구성 옷과 완료 상태까지, 누르면 코디 > 코디 세트의 그 세트로(2026-11-09) */
  const sets = (st.sets || []).map(x => { const set = (DATA.sets || []).find(s => s.id===x.setId), inf = set && setInfo(set);
    if (!inf) return `<li>${esc(setLb(x.setId))} · ${esc(x.result || "")}</li>`;
    return `<li class="btset ${inf.left?"":"is-done"}"><button type="button" class="btset-h" data-gset="${x.setId}" title="코디 세트에서 보기"><strong>${esc(setLb(x.setId))}</strong><span>${esc([set.genre, set.sub].filter(Boolean).join(" · "))}</span><span>${esc(x.result || "")}</span><span class="btset-c">${inf.left?`${inf.done}/${inf.total} 완료`:"완성"} ›</span></button>
      <ul class="btset-items">${inf.items.map(it => it.c ? `<li><span class="inline-state ${cloHave(it.c)?"is-done":""}">${cloHave(it.c)?"✓":"○"}</span>${esc(cloName(it.c))}</li>` : `<li><span class="inline-state">·</span>${esc(it.name || "#"+it.id)}</li>`).join("")}</ul></li>`; });
  return `<div class="battle-detail"><div class="detail-layout"><div class="detail-column">${infoSection("조건과 보상", facts)}${comparisons?`<div class="btcompare">${infoSection(rec?"상대 기준과 내 기록":"상대 기준",`<div class="comparison-table ${rec?"":"norec"}"><div class="comparison-label ${rec?"":"norec"}"><span>항목</span><span>상대</span>${rec?"<span>내 기록</span><span>차이</span><span>결과</span>":""}</div>${comparisons}</div>`)}</div>`:""}</div><div class="detail-column">${clothes.length?infoSection(`조건에 맞는 의류 · ${clothes.filter(x=>cloDone(x.c)).length}/${clothes.length} 완료`,`<ul class="info-list">${clothes.map(({c})=>`<li><span class="inline-state ${cloDone(c)?"is-done":""}">${cloDone(c)?"✓":"○"}</span>${esc(cloName(c))}</li>`).join("")}</ul>`):""}${(() => { const rq = st.req; if (!rq?.rec?.length) return ""; const {recOk, alt} = recAlt(rq); const li = id => { const x = CLO_BY_ID.get(id), d = x && cloDone(x); return `<li><span class="inline-state ${d?"is-done":""}">${d?"✓":"○"}</span>${esc(x ? cloName(x) : "#" + id)}</li>`; };
      return recOk ? infoSection("사이트 추천 코디", `<ul class="btset-items">${rq.rec.map(li).join("")}</ul>`) : alt.length ? `<div class="reqmatch-g alt">${infoSection("대체 추천", `<ul class="btset-items">${alt.map(li).join("")}</ul>${recAltNote(rq)}`)}</div>` : ""; })()}${sets.length ? (() => { const k = String(i ?? st.id ?? st.name ?? ""), op = !!S.btSetOpen?.[k];
      /* 추천 세트는 처음엔 접힘(제제 2026-11-11): 제목 줄을 눌러 펼친다 */
      return `<section class="info-section btsets-sec"><button type="button" class="foldh" data-btsets="${esc(k)}" aria-expanded="${op}"><h3>추천 세트</h3><span class="foldh-n">${sets.length}</span><span class="foldh-a">${op ? "접기 ▴" : "펼치기 ▾"}</span></button>${op ? `<ul class="info-list btsets">${sets.join("")}</ul><p class="section-note">사이트 추천입니다. 세트 조건 결합은 미확정이에요. 세트를 누르면 코디 세트로 가요.</p>` : ""}</section>`; })() : ""}${my}${st.opponentOutfit?referenceBlock(`opponent-${st.id}`,"상대 코디",`<p>${esc(st.opponentOutfit.replace(/\s*#\d+/g,""))}</p>`):""}</div></div>${noSrc?"":`<p class="source-caption">${st.preview?"화면 검토용 예시 수치":"기준값: KairoHistory 배틀·코디 세트"}</p>`}</div>`;
}
function battleCard(i){
  const b = DATA.battles[i], r = bRec(i), cs = bCond(i), noteOpen = !!S.btNote;
  const rec = DATA.clo.filter(c => battleOf(c)===i).length;
  const slots = btSlots(i).map(([k,l,j]) => { const v = r.slots?.[k] || {}; const n = v.n ?? (b.ex[j]||""); return {k, l, n, charm:v.charm, q:v.q}; }).filter(x => x.n || x.charm || x.q);
  const sum = slots.reduce((a,x) => a + (Number(x.charm)||0), 0), qsum = slots.reduce((a,x) => a + (Number(x.q)||0), 0);
  const res = r.res || {}, ov = btOverall(res) || (r.result ? {cls:r.result==="성공"?"green":"red", t:r.result} : null);
  const tries = r.tries || [], prev = r.prev || [];
  /* 내 코디(제제 2026-11-10): 추천 세트처럼 옷 이름만 주르륵. 부위별 품질·매력은 수정 창에서 */
  const my = `<section class="info-section btmy"><h3>내 코디</h3>${slots.length ? `<ul class="btset-items">${slots.map(x => `<li><span class="inline-state is-done" title="${x.l}">·</span>${esc(x.n||"-")}</li>`).join("")}</ul>` : `<p class="section-note">연필 버튼으로 입은 옷을 넣어요.</p>`}
    <div class="btmy-act">${tries.length || prev.length ? `<button type="button" class="linkbtn" data-btrec="${i}" aria-expanded="${!!S.btRecOpen?.[i]}">${S.btRecOpen?.[i]?"기록 접기":`시도 기록 보기 ${tries.length + prev.length}건`}</button>` : ""}<button class="btn sm ghost bttry" data-bttry="${i}" title="지금 합계와 결과를 시도 기록에 남기고 결과를 비워요">재시도</button></div></section>`;
  return `<div class="fccard btcard">
    <div class="fc-h"><b class="fc-n">${esc(b.name)}</b>
      <button class="iconbtn act" data-sheet="bt|${i}" aria-label="전투 기록 수정">${ICON.pen}</button>${btDoneBtn(i, b.name)}${b.note?`<button class="iconbtn act ${noteOpen?"on":""}" data-act="btnote" aria-label="코멘트 보기" aria-expanded="${noteOpen}">${ICON.note}</button>`:""}
      ${ov?`<span class="tag ${ov.cls}">${ov.t}</span>`:""}<span class="fc-c">추천 ${rec}벌</span></div>
    ${btSiteBlock(b.site, {mine:[qsum||null, sum||null, r.stat ?? null], stat:b.stat, res, i, my})}
    ${(tries.length || prev.length) && S.btRecOpen?.[i] ? `<div class="bttries">${tries.map((t,n) => btTryRow(t, n, b)).join("")}${prev.length ? `<div class="prevfold"><button type="button" class="prevbtn" data-btprev="${i}" aria-expanded="${!!S.btPrevOpen?.[i]}">이전 회차 기록 ${prev.length}건 ${S.btPrevOpen?.[i]?"접기 ▴":"보기 ▾"}</button></div>${S.btPrevOpen?.[i] ? prev.map((t,n) => btTryRow(t, n, b)).join("") : ""}` : ""}</div>` : ""}
    ${noteOpen && b.note ? `<div class="note-bar" style="margin-top:8px">${esc(b.note)}</div>` : ""}
    ${!hybrid() ? `<div class="edl" style="margin-top:10px">${btForm(i)}</div>` : ""}
  </div>`;
}
/* 조건에 셋업이 있으면 하의는 쓰지 않음 */
/* 부위: 사이트 옷 종류로 나눔(상의·셋업 / 하의 / 아우터 / 액세서리) */
const SLOT_KIND = {t:["상의","셋업"], b:["하의"], o:["아우터"], a:["액세서리"]};
const btSlots = i => BT_SLOTS.map(([k,l],j) => [k,l,j]).filter(([k]) => !(k==="b" && (bCond(i).includes("셋업") || bCond(i).includes("원세트"))));
/* 고를 수 있는 옷: 추천 모드는 이 전투 장르(또는 이 전투로 추천한 옷) 중 조건이 하나 이상 맞는 것, 전체 모드는 부위만 맞으면 전부 */
function btOptions(i, k){
  const cs = bCond(i), all = !!S.btListAll;
  /* 장르는 항상 전투 장르와 같아야 함(특기는 장르 없음 → 전부). 전체 모드는 조건만 안 봄 */
  const inGenre = c => BATTLE_GENRE[i] ? (bGenreIdx(c)===i || battleOf(c)===i) : true;
  return DATA.clo.filter(c => SLOT_KIND[k].includes(c.site?.kind) && inGenre(c) && (all || !cs.length || cs.some(t => termHit(c, t))))
    .sort((a,b) => cs.filter(t => termHit(b,t)).length - cs.filter(t => termHit(a,t)).length || a.id - b.id);
}
function btForm(i){
  const b = DATA.battles[i], r = bRec(i), dr = S.btDraft?.[i] || {};
  const val = (id, base) => dr[id] ?? base;
  return `<form class="ed full btform" data-btfull="${i}">
    <div class="btf-top">
      <label class="btf-c"><span>조건</span><input class="field sm" id="bc-${i}" value="${esc(val(`bc-${i}`, bCond(i).join("/")))}" placeholder="${esc(b.cond)}"></label>
      <label class="btf-s"><span>${esc(b.stat)}</span><input class="field sm num" id="bs-${i}" inputmode="numeric" value="${esc(val(`bs-${i}`, r.stat ?? ""))}" placeholder="수치"></label>
    </div>
    <div class="btf-h"><span class="sublbl" style="margin:0">옷</span><span class="seg mini"><button type="button" class="${S.btListAll?"":"on"}" data-btlist="0">전투 추천</button><button type="button" class="${S.btListAll?"on":""}" data-btlist="1">전체</button></span><span class="btf-cols"><span>품질</span><span>매력</span></span></div>
    ${btSlots(i).map(([k,l,j]) => { const v = r.slots?.[k] || {}; const n = val(`btn-${k}-${i}`, v.n ?? (b.ex[j]||"")); const opts = btOptions(i, k); const g = gsOf(n);
      const names = opts.map(c => cloName(c)); const has = !n || names.includes(n);
      return `<div class="btf-row"><span class="btf-k">${l}</span>
        <select class="field sm" id="btn-${k}-${i}" aria-label="${l}"><option value="">선택 안 함</option>${has?"":`<option selected>${esc(n)}</option>`}${opts.map(c => { const nm = cloName(c), h = bCond(i).filter(t => termHit(c,t)).length; return `<option value="${esc(nm)}" ${nm===n?"selected":""}>${esc(nm)}${bCond(i).length?` · ${h}/${bCond(i).length}`:""}</option>`; }).join("")}</select>
        <input class="field sm num" id="btq-${k}-${i}" inputmode="numeric" maxlength="5" value="${esc(val(`btq-${k}-${i}`, v.q ?? ""))}" placeholder="${g?g.q:""}" aria-label="${l} 품질">
        <input class="field sm num" id="btc-${k}-${i}" inputmode="numeric" maxlength="5" value="${esc(val(`btc-${k}-${i}`, v.charm ?? ""))}" placeholder="${g?g.charm:""}" aria-label="${l} 매력"></div>`; }).join("")}
    <div class="hint">흐린 숫자는 노트의 옷 매력 현황 값이에요. ${S.btListAll?"전체: 이 전투 장르의 옷이 조건과 상관없이 모두 나와요.":"전투 추천: 이 전투 장르 중 조건이 하나 이상 맞는 옷만 나와요."}</div>
    <div class="ed-act">${hybrid()?`<button class="btn ghost" type="button" data-sheet="close">취소</button>`:""}<button class="btn" type="submit">변경사항 저장</button></div>
  </form>`;
}
/* 목록 전환 전에 입력 중인 값을 잡아 둠 */
function btKeepDraft(i){ const f = document.querySelector(`form[data-btfull="${i}"]`); if (!f) return; const dr = {};
  f.querySelectorAll("input,select").forEach(el => { if (el.type==="radio"){ if (el.checked) dr[el.name] = el.value; } else if (el.id) dr[el.id] = el.value; });
  S.btDraft = {...(S.btDraft||{}), [i]:dr}; }
async function saveBtFull(i){
  const f = document.querySelector(`form[data-btfull="${i}"]`); const vals = {};
  f.querySelectorAll("input,select").forEach(el => { if (el.type==="radio"){ if (el.checked) vals[el.name] = el.value; } else if (el.id) vals[el.id] = el.value.trim(); });
  const num = v => { const x = String(v||"").replace(/[^\d]/g,""); return x ? +x : null; };
  const b = DATA.battles[i], old = bRec(i), rec = {}; ["res","tries","result"].forEach(k => { if (old[k] !== undefined) rec[k] = old[k]; });
  const cond = vals["bc-"+i]; if (cond && cond !== b.cond) rec.cond = cond;
  const st = num(vals["bs-"+i]); if (st != null) rec.stat = st;
  const slots = {}; BT_SLOTS.forEach(([k],j) => { if (vals[`btn-${k}-${i}`] === undefined) return; const n = vals[`btn-${k}-${i}`] || "", ch = num(vals[`btc-${k}-${i}`]), q = num(vals[`btq-${k}-${i}`]);
    if (n || ch != null || q != null){ slots[k] = {n}; if (ch != null) slots[k].charm = ch; if (q != null) slots[k].q = q; } else if (b.ex[j]) slots[k] = {n:""}; });
  if (Object.keys(slots).length) rec.slots = slots;
  S.sheet = null; if (S.btDraft) delete S.btDraft[i];
  if (JSON.stringify(bRec(i)) === JSON.stringify(rec)){ render(); toast("바뀐 내용이 없어요"); return; }
  S.battleRec = {...S.battleRec, [i]:rec}; render(); toast(`${b.name} 기록을 저장했어요`);
  if (db) try{ await writeSerial(`battles/b${i}`, rec); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* 옷 상세 맨 위: 사이트 기준값 먼저(제제 원칙), 기록한 품질·매력(2026-10-30 영상)은 "기록 보기"로 연다 */
/* ===== 옷 상세 새 틀(제제 2026-12-02): 안쪽 카드 없이 구분선·작은 제목. 수치 + 만드는 법만(새로 열리는 것~더 보기는 필요 없다고 해서 뺌).
   동작(즐겨찾기·정보 수정·전투 추천)은 위 오른쪽 한곳, 누를 수 없는 건 글자로만 ===== */
function cloDetailV2(c){
  const st = c.site || {}, g = GS_BY[c.id], recordOpen = S.cloRecOpen === c.id;
  const nf = v => v == null || v === "" ? null : (typeof v === "number" || /^\d+$/.test(String(v)) ? Number(v).toLocaleString("ko-KR") : String(v));
  const stats = [["품질", nf(st.q)], ["인기", nf(st.pop)], ["가격", st.price != null ? `${nf(st.price)}G` : null], ["재고", nf(st.stock)], ["Tier", nf(st.tier)]].filter(([,v]) => v != null);
  const on = (S.cloStar || []).includes(c.id), bi = battleOf(c);
  const kv = rows => rows.filter(([,v]) => v != null && v !== "").map(([k, v]) => `<div class="dv-kv"><span>${esc(k)}</span><b>${v}</b></div>`).join("");
  const sec = (title, body, cls = "") => body ? `<section class="dv-sec ${cls}"><h4>${esc(title)}</h4>${body}</section>` : "";
  /* 만드는 법: 옷본·재료·옵션을 의류 필터 줄 색 글자 칩으로 */
  const rc = (k, v, ok) => `<span class="dv-rc r-${k} ${ok ? "" : "off"}" title="${ok ? "열림" : "아직 안 고른 값"}">${esc(v || "없음")}</span>`;
  const has = (v, L) => !v || v === "없음" || v === "???" || (L || []).includes(v);
  const recipe = `<div class="dv-recipe">${rc("pat", c.p, has(c.p, S.cloPat))}${rc("mat", c.m, has(c.m, S.cloMat))}${rc("opt", c.o, has(c.o, S.cloOpt))}</div>`;
  const acts = `<div class="dv-acts"><button type="button" class="dv-ic clostar ${on ? "on" : ""}" data-clostar="${c.id}" aria-pressed="${on}" aria-label="${on ? "즐겨찾기 빼기" : "즐겨찾기"}" title="즐겨찾기">${on ? "★" : "☆"}</button></div>`;  /* 정보 수정·전투 추천 버튼은 뺌(제제 2026-12-02) */
  const records = g ? `<button class="text-action" data-clorec="${c.id}" aria-expanded="${recordOpen}">${recordOpen ? "내 기록 접기" : "내 기록 보기"}</button>` : "";
  return `<div class="dv">
    <div class="dv-top"><div class="dv-stats">${stats.map(([k, v]) => `<span>${k === "Tier" ? "T" : `${k} `}<b>${v}</b></span>`).join("")}</div>${acts}</div>
    <div class="dv-grid">
      <div class="dv-main">${sec("만드는 법", recipe)}</div>
    </div>
    ${recordOpen && g ? `<div class="dv-rec">${kv([["품질", esc(g[1])], ["매력", esc(g[2])], ["확인일", "2026-10-30 게임 화면"]])}</div>` : ""}
    <div class="dv-foot"><span>${c.site?.preview ? "화면 검토용 예시 수치" : c.site ? "기준값: KairoHistory" : "기준값: 기존 노트"}</span>${records}</div>
    ${c.x ? referenceBlock(`clo-${c.id}-notes`, "기존 추가옵션 메모", `<p>${esc(withNames(c.x))}</p>`) : ""}
  </div>`;
}
function cloSiteBlock(c){
  const st = c.site || {};
  const money = v => v == null ? null : Number(v).toLocaleString("ko-KR") + " G";
  const rev = positive => DATA.clo.filter(x => (positive ? x.site?.goodIds : x.site?.badIds)?.includes(c.id)).map(x => x.id);
  const related = positive => [...new Set([...(positive ? st.goodIds || [] : st.badIds || []), ...rev(positive)])].map(id => CLO_BY_ID.get(id)).filter(Boolean);
  const pairing = (title, list, tone) => list.length ? `<div class="pair-group ${tone}"><h4>${title}<span>${list.length}벌</span></h4><ul>${list.map(x => `<li><span class="inline-state ${cloDone(x)?"is-done":""}" aria-label="${cloDone(x)?"완료":"미완료"}">${cloDone(x)?"✓":"○"}</span><span>${esc(cloName(x))}</span></li>`).join("")}</ul></div>` : "";
  const styleRows = Object.entries(st.styles || {}).sort((a,b) => b[1]-a[1]);
  const g = GS_BY[c.id], recordOpen = S.cloRecOpen === c.id;
  const recipe = factRows([["옷본", c.p || "없음"], ["재료", c.m || "없음"], ["옵션", c.o || "없음"]]);
  const basic = factRows([["종류", [st.kind, st.genre && layGName(st.genre), st.sub].filter(Boolean).join(" · ")], ["색", c.col || "미확인"], ["계절", c.s || "미확인"], ["손님 성향", st.cust], ["태그", c.tg]]);
  const newInfo = newLines(c);
  const battle = battleOf(c) >= 0 ? factRows([["전투 추천", DATA.battles[battleOf(c)].name + (S.cbattle[c.id] ? "" : " · 자동")]]) : "";
  const good = related(true), bad = related(false);
  const metrics = metricStrip([["품질", st.q], ["인기", st.pop], ["가격", money(st.price)], ["재고", st.stock], ["Tier", st.tier]], "의류 기준 수치");
  const records = g ? `<button class="text-action" data-clorec="${c.id}" aria-expanded="${recordOpen}">${recordOpen?"내 기록 접기":"내 기록 보기"}</button>${recordOpen ? factRows([["품질", g[1]], ["매력", g[2]], ["확인일", "2026-10-30 게임 화면"]]) : ""}` : "";
  return `${metrics}<div class="detail-layout clothing-layout">
    <div class="detail-column">${infoSection("만드는 법", recipe)}${newInfo.length ? infoSection("새로 열리는 것", factRows(newInfo)) : ""}${battle ? infoSection("전투", battle) : ""}</div>
    <div class="detail-column">${cloNeedBlock(c) || '<p class="info-empty">연결된 손님 요청이나 코디 세트가 없어요.</p>'}</div>
    <div class="detail-column">${infoSection("의류 정보", basic)}${styleRows.length ? infoSection("스타일 점수", `<div class="style-scores">${styleRows.map(([k,v]) => `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("")}</div>`) : ""}</div>
  </div>${good.length || bad.length ? `<div class="detail-secondary">${infoSection("상의·하의 궁합", `<div class="pair-grid">${pairing("잘 어울리는 옷",good,"positive")}${pairing("피해야 할 조합",bad,"negative")}</div>${st.pairCut?'<p class="section-note">위키에서 일부 조합이 생략되어 있어요.</p>':""}`)}</div>` : ""}<div class="detail-footer"><span class="source-caption">${c.site?.preview ? "화면 검토용 예시 수치" : c.site ? "기준값: KairoHistory 옷 목록" : "기준값: 기존 노트"}</span>${records}</div>${c.x ? referenceBlock(`clo-${c.id}-notes`, "기존 추가옵션 메모", `<p>${esc(withNames(c.x))}</p>`) : ""}`;
}
/* 옷 상세: 이 옷이 필요한 곳 · 옵션 얻는 곳(2026-11-06 개편). 기준 표와 진행 상태를 이어서 보여 주기만 하고 따로 저장하지 않음 */
const optToks = v => String(v||"").split(/[,、·\/]/).map(x => x.replace(/^★\s*/,"").trim()).filter(Boolean);
const _optSrc = {};
function optSources(o){
  if (!o || o==="없음") return [];
  if (_optSrc[o]) return _optSrc[o];
  const has = v => optToks(v).includes(o), out = [];
  (DATA.checks||[]).forEach((k, i) => { if (has(k.site?.option)) out.push(`패션 체크 ${i+1}`); });
  (DATA.checksExtra||[]).forEach(k => { if (has(k.site?.option)) out.push(`모델 체크 ${k.site.id}`); });
  [...(DATA.contests||[])].sort((a, b) => ctRank(a.name) - ctRank(b.name) || 0).forEach(k => { if (has(k.option)) out.push(String(k.name||"콘테스트").replace(/\s+/g," ")); });
  /* 전투 보상(제제 2026-11-12): 보상 문구에 옵션 이름이 있으면 그 전투 승리로 얻음 */
  const winHas = w => String(w||"").split(/[\/,:·]/).map(x => spNorm(x.replace(/^(새\s*)?옵션\s*/,"").trim())).includes(spNorm(o));
  (DATA.battles||[]).forEach((b, i) => { if (winHas(b.site?.win)) out.push(`${bShort(i)} 챌린지 승리`); });
  (DATA.battlesExtra||[]).forEach(b => { if (winHas(b.site?.win)) out.push(`다른 가게 ${b.name} 승리`); });
  const ref = key => ((DATA.refTables||[]).find(t => t.key===key)?.rows || []);
  ref("site_exams").forEach(r => { if (has(r.c3)) out.push(`자격시험 ${r.c1||""}`.trim()); });
  ref("site_studies").forEach(r => { if (has(r.c2)) out.push(`스터디 ${r.c0||""}`.trim()); });
  /* 사이트에 없는 경로(제제가 게임에서 확인, 2026-11-12) */
  const MANUAL = { "찐빵": ["모든 옷을 다 만들면 이벤트로 1개"] };
  (MANUAL[o] || []).forEach(x => out.push(x));
  return (_optSrc[o] = [...new Set(out)]);
}
/* 특수옵션 경로(제제 2026-11-12): 특수옵션마다 얻는 곳(전투·패션 체크·콘테스트·자격시험 등)을 글로만 */
/* 경로 칩 상태: 패션 체크·챌린지·다른 가게 직원은 완료/승리를 따라 자동, 콘테스트·찐빵 등은 직접 체크(${RUN}/ui/sppath) */
/* 자격시험(제제 2026-11-27): 캐주얼~사이버 14장르 × 중급·상급 체크만. ${RUN}/ui/exams {done:["캐주얼|중", ...]}. 전부 체크하면 빠른 보기 탭에서 사라짐 */
const EXAM_G = () => [...new Set(DATA.clo.map(c => c.c))];
const examKey = (g, lv) => `${g}|${lv}`;
const examDone = (g, lv) => (S.exams || []).includes(examKey(g, lv));
const examAllDone = () => EXAM_G().every(g => examDone(g, "중") && examDone(g, "상"));
function examPanel(){
  const G = EXAM_G(), n = (S.exams || []).filter(k => G.some(g => k.startsWith(g + "|"))).length;
  const btn = (g, lv) => { const d = examDone(g, lv); return `<button type="button" class="chip sm exbtn ${d ? "on" : ""}" data-exam="${esc(examKey(g, lv))}" aria-pressed="${d}">${d ? ICON.ok : ""}${lv}급</button>`; };
  /* 의류 장르 칩에서 고른 장르 = 열린 장르(제제 2026-11-27). 안 열린 장르는 아래에 흐리게 따로. 시험을 이미 체크한 장르는 열린 쪽
     순서는 세로로 먼저 읽기(캐주얼 아래 스트리트) */
  const cats = S.cloCat || [], isOpen = g => !cats.length || cats.includes(g) || examDone(g, "중") || examDone(g, "상");
  /* 상급까지 끝낸 장르는 맨 아래 '완료'로 따로(제제 2026-11-27) */
  const fin = g => examDone(g, "중") && examDone(g, "상");
  const open = G.filter(g => isOpen(g) && !fin(g)), shut = G.filter(g => !isOpen(g) && !fin(g)), done = G.filter(fin);
  /* 장르 이름을 누르면 펼쳐서 중급·상급 조건(파라미터·품질)을 적음(제제 2026-11-27, 사이트에 상세 조건이 없음).
     칸은 비워 두고, 아래 작은 글씨로 마지막에 적은 값만 보여 줌. 저장은 회차와 무관하게 ui/examreq {req:{"코스프레|중":{p,q,t}}} */
  const fmtN = v => v ? (/^\d+$/.test(String(v)) ? (+v).toLocaleString("ko-KR") : String(v)) : "-";
  const det = g => { const R = S.examReq || {};
    const line = lv => { const k = examKey(g, lv), r = R[k] || {}, D = (S.examDraft || {})[k] || {}, id = `exq-${G.indexOf(g)}-${lv === "중" ? "m" : "h"}`;
      const last = r.p || r.q ? `지난 값 · 파라미터 ${esc(fmtN(r.p))} · 품질 ${esc(fmtN(r.q))}${r.t ? ` · ${new Date(r.t).toLocaleDateString("ko-KR", {month:"numeric", day:"numeric"})}` : ""}` : "아직 적은 값 없음";
      return `<div class="exin"><span class="exlv">${lv}급</span><label>파라미터<input class="field sm num exf" id="${id}-p" data-exreq="${esc(k)}" data-exf="p" inputmode="numeric" maxlength="5" autocomplete="off" enterkeyhint="next" value="${esc(D.p || "")}"></label><span class="exsep">/</span><label>품질<input class="field sm num exf" id="${id}-q" data-exreq="${esc(k)}" data-exf="q" inputmode="numeric" maxlength="5" autocomplete="off" enterkeyhint="done" value="${esc(D.q || "")}"></label></div><div class="exlast">${last}</div>`; };
    return `<div class="exdet">${line("중")}${line("상")}<div class="exsave"><button type="button" class="chip sm on" data-exsave="${esc(g)}">저장</button></div></div>`; };
  /* 기준 점수는 줄마다 주석처럼 늘 보이게(제제 2026-12-04): 거의 다 적어서 입력칸(장르 이름 눌러 펼치기)은 화면에서 뺌. 값은 ui/examreq 그대로 */
  const note = g => { const R = S.examReq || {}, one = lv => { const r = R[examKey(g, lv)] || {}; return `<span class="exn ${examDone(g, lv) ? "done" : ""}"><i>${lv}</i>${r.p || r.q ? `${esc(fmtN(r.p))}<em>/</em>${esc(fmtN(r.q))}` : "-"}</span>`; };
    return `<div class="exnote">${one("중")}${one("상")}</div>`; };
  const cell = g => `<div class="excell"><div class="exrow ${examDone(g, "중") && examDone(g, "상") ? "done" : ""}"><span class="exg">${esc(g)}</span>${btn(g, "중")}${btn(g, "상")}</div>${note(g)}</div>`;
  /* 왼쪽 칸·오른쪽 칸을 따로 쌓아서, 한쪽을 펼쳐도 다른 쪽 줄이 벌어지지 않게. 휴대폰은 두 칸이 위아래로 이어짐 */
  const grid = (L, cls = "") => { if (!L.length) return ""; const h = Math.ceil(L.length / 2);
    return `<div class="exgrid ${cls}"><div class="excol">${L.slice(0, h).map(cell).join("")}</div><div class="excol">${L.slice(h).map(cell).join("")}</div></div>`; };
  return `<div class="exampanel"><div class="fhead" style="margin:0 0 8px"><span class="sublbl" style="margin:0">자격시험</span><span class="hint">${n} / ${G.length * 2} · 기준 = 파라미터 / 품질</span></div>
    ${grid(open)}${shut.length ? `<div class="exshut-h">아직 안 열린 장르 · 의류 장르에서 고르면 위로 올라가요</div>${grid(shut, "shut")}` : ""}${done.length ? `<div class="exshut-h">완료 ${done.length}</div>${grid(done, "fin")}` : ""}</div>`;
}
function setExam(k, on){ const cur = S.exams || []; if (on === cur.includes(k)) return; S.exams = on ? [...cur, k] : cur.filter(x => x !== k);
    /* 상급을 체크하면 중급도 같이(제제 2026-11-27) */
    if (on && k.endsWith("|상")){ const mid = k.replace(/\|상$/, "|중"); if (!S.exams.includes(mid)) S.exams = [...S.exams, mid]; }
    /* 상급 자격시험 보상 특수옵션(오리지널리티·사이버)은 체크하면 의류 옵션 선택에도 */
    const sp = Object.entries(EXAM_SP).find(([, v]) => examKey(...v) === k);
    if (sp){ const o = SP_OPTS.find(x => optSources(x).includes(sp[0])); const sel = S.cloOpt || [];
      if (o && on && !sel.includes(o)){ S.cloOpt = [...sel, o]; if (S.cloOpt.length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, opt:true}; remember(); toast(`★ ${o} 옵션 선택`); }
      else if (o && !on && sel.includes(o) && !optSources(o).some(x => spSrcDone(o, x))){ S.cloOpt = sel.filter(x => x !== o); remember(); } }
    if (examAllDone()){ S.guTab = "goal"; toast("자격시험을 모두 체크했어요"); }
    render(); if (db) writeSerial(`${RUN}/ui/exams`, {done:S.exams, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
/* 자격시험 조건 저장: [저장] 버튼을 누를 때만, 그 장르의 중급·상급을 한꺼번에(제제 2026-11-27). 마지막 값 하나만 남김.
   적는 중인 값은 S.examDraft에 둬서 칸을 옮기거나 화면이 다시 그려져도 남음. 저장하면 칸은 비우고 '지난 값'으로 보임 */
/* 도구 > 더 보기 > 자격시험(제제 2026-12-22): 기준 점수(파라미터/품질)를 고치는 곳. 빠른 보기 창은 체크·보기만 그대로.
   칸에는 지금 값이 흐리게 보이고, 새 값을 적은 칸만 바뀜. 여기서 저장할 때는 시험 체크를 건드리지 않음. 체크 버튼도 같이 둬서 잘못 누른 체크를 고칠 수 있음 */
function viewExamEdit(){
  const G = EXAM_G(), R = S.examReq || {}, D = S.examDraft || {};
  const inp = (g, lv, f, lb) => { const k = examKey(g, lv), cur = (R[k] || {})[f]; return `<label>${lb}<input class="field sm num exf" data-exreq="${esc(k)}" data-exf="${f}" inputmode="numeric" maxlength="5" autocomplete="off" enterkeyhint="${f === "p" ? "next" : "done"}" placeholder="${esc(cur || "-")}" value="${esc((D[k] || {})[f] || "")}" aria-label="${esc(g)} ${lv}급 ${lb}"></label>`; };
  const line = (g, lv) => { const d = examDone(g, lv); return `<div class="exin"><button type="button" class="chip sm exbtn ${d ? "on" : ""}" data-exam="${esc(examKey(g, lv))}" aria-pressed="${d}">${d ? ICON.ok : ""}${lv}급</button>${inp(g, lv, "p", "파라미터")}<span class="exsep">/</span>${inp(g, lv, "q", "품질")}</div>`; };
  return `<section class="card exedit"><div class="fhead" style="margin:0 0 8px"><span class="sublbl" style="margin:0">자격시험 기준 고치기</span><span class="hint">흐린 숫자 = 지금 값 · 바꿀 칸만 적고 저장</span></div>
    <div class="exedit-g">${G.map(g => `<div class="exedit-c"><div class="exedit-h"><b>${esc(g)}</b><button type="button" class="chip sm" data-exsave="${esc(g)}" data-exnock="1">저장</button></div>${line(g, "중")}${line(g, "상")}</div>`).join("")}</div>
    <div class="hint" style="margin-top:8px">기준 값은 회차와 상관없이 남아요. 중급·상급 버튼은 이번 회차 시험 체크예요.</div></section>`;
}
function commitExamReq(g, noCheck){
  const R = {...(S.examReq || {})}, dr = {...(S.examDraft || {})}, toCheck = []; let n = 0;
  ["중", "상"].forEach(lv => { const k = examKey(g, lv), d = dr[k]; if (!d) return; delete dr[k];
    const p = (d.p || "").trim(), q = (d.q || "").trim(); if (!p && !q) return;
    const cur = {...(R[k] || {})}; /* 두 값 다 최대 네 자리 숫자(제제 2026-11-27) */
    if (p) cur.p = p.replace(/\D/g, "") || p; if (q) cur.q = q.replace(/\D/g, "") || q; cur.t = Date.now(); R[k] = cur; n++;
    /* 파라미터·품질이 둘 다 있으면 그 급 시험도 체크(제제 2026-11-27) */
    if (cur.p && cur.q && !noCheck) toCheck.push(k); });
  S.examDraft = dr;
  if (!n){ toast("적은 값이 없어요"); render(); return; }
  S.examReq = R; const newly = toCheck.filter(k => !(S.exams || []).includes(k));
  toast(`${g} 조건 저장${newly.length ? ` · ${newly.map(k => k.split("|")[1] + "급").join("·")} 체크` : ""}`);
  /* 저장으로 체크가 되면 펼친 입력칸도 닫음(제제 2026-11-27) */
  if (toCheck.length && S.examOpen === g) S.examOpen = null;
  toCheck.forEach(k => setExam(k, true)); render();
  if (db) writeSerial("ui/examreq", {req:R, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."));
}
document.addEventListener("input", e => { const el = e.target; if (!el.dataset?.exreq) return;
  const k = el.dataset.exreq; S.examDraft = {...(S.examDraft || {}), [k]: {...((S.examDraft || {})[k] || {}), [el.dataset.exf]: el.value}}; });
/* 엔터: 파라미터 → 품질 칸으로, 품질에서는 키보드만 닫음(저장은 버튼) */
document.addEventListener("keydown", e => { const el = e.target; if (e.key !== "Enter" || !el.dataset?.exreq) return; e.preventDefault();
  if (el.dataset.exf === "p"){ el.closest(".exin")?.querySelector('[data-exf="q"]')?.focus(); return; }
  el.blur(); });
/* 특수옵션 경로의 상급 자격시험 → 위 체크를 따라 자동 */
const EXAM_SP = {"자격시험 12": ["오리지널리티", "상"], "자격시험 13": ["사이버", "상"]};
function spSrcAuto(src){
  if (EXAM_SP[src]) return examDone(...EXAM_SP[src]);
  let m = src.match(/^패션 체크 (\d+)$/); if (m) return fcDone(+m[1] - 1);
  m = src.match(/^(.+) 챌린지 승리$/); if (m){ const i = DATA.battles.findIndex((_, j) => bShort(j) === m[1]);
    /* '자신 있는' 챌린지는 목표치에 없어 승리 체크할 곳이 없음 → 여기서 직접 체크(제제 2026-11-24). 승리 체크돼 있으면 자동 완료 */
    if (m[1] === "자신 있는") return i >= 0 && btDone(i) ? true : null;
    return i >= 0 ? btDone(i) : null; }
  m = src.match(/^다른 가게 (.+) 승리$/); if (m){ const b = (DATA.battlesExtra || []).find(x => x.name === m[1]); return b ? btDone(btKeyX(b)) : null; }
  return null;
}
const spKey = (o, src) => `${o}|${src}`;
const spSrcDone = (o, src) => { const a = spSrcAuto(src); return a === null ? (S.spDone || []).includes(spKey(o, src)) : a; };
/* 직접 체크하는 곳만 모은 표(제제 2026-11-18): 콘테스트 종류 × Lv.1~4 칸에 그 보상 특수옵션. 기타(자격시험·찐빵 등)는 한 줄 */
/* 경로 이름 보이는 글(제제 2026-11-19): 저장 키는 그대로 두고 화면 글만 바꿈 */
const SP_LABEL = {"자격시험 12":"오리지널리티 상급 자격시험", "자격시험 13":"사이버 상급 자격시험", "모든 옷을 다 만들면 이벤트로 1개":"옷 전부 만들면"};
const spLabel = x => SP_LABEL[x] || x;
/* 콘테스트 순서(제제 2026-12-02): 품질 > 직원 > 숍 > 모델 > 매력 */
const CT_ORDER = ["품질", "직원", "숍", "모델", "매력"];
const ctRank = name => { const n = String(name || "").replace(/\s+/g, ""), i = CT_ORDER.findIndex(k => n.startsWith(k)); return i < 0 ? 99 : i; };
function spManualTable(){
  const cells = {}, other = [];
  SP_OPTS.forEach(o => optSources(o).forEach(x => { if (spSrcAuto(x) !== null) return; const m = x.match(/^(.+?)\s*Lv\.?\s*(\d)$/);
    if (m) ((cells[m[1].trim()] ||= {})[+m[2]] ||= []).push([o, x]); else other.push([o, x]); }));
  /* 콘테스트 칸에는 통과 점수도(사이트 값, 제제 2026-11-19) */
  const nk = v => String(v || "").replace(/\s+/g, ""), scoreOf = x => (DATA.contests || []).find(k => nk(k.name) === nk(x))?.score;
  const types = Object.keys(cells).sort((a, b) => ctRank(a) - ctRank(b)), chip = ([o, x], lab, withScore) => { const d = spSrcDone(o, x), sc = withScore ? scoreOf(x) : null;
    return `<button type="button" class="chip sm spsrc ${d?"on":""} ${sc != null ? "has-sc" : ""}" data-spsrc="${esc(spKey(o, x))}" aria-pressed="${d}" title="${esc(x)}"><span class="sp-o">${d?ICON.ok:""}${esc(lab)}</span>${sc != null ? `<small class="sp-sc">${nf0(sc)}점</small>` : ""}</button>`; };
  return `<div class="spman"><div class="sublbl" style="margin:0 0 6px">직접 체크하는 곳</div>
    <div class="spman-t" role="table"><div class="spman-r spman-h" role="row"><span role="columnheader"></span>${[1,2,3,4].map(l => `<span role="columnheader">Lv.${l}</span>`).join("")}</div>
    ${types.map(t => `<div class="spman-r" role="row"><span class="spman-k" role="rowheader">${esc(t)}</span>${[1,2,3,4].map(l => `<span role="cell">${(cells[t][l] || []).map(it => chip(it, it[0], true)).join("") || `<i class="spman-e">–</i>`}</span>`).join("")}</div>`).join("")}
    ${other.length ? `<div class="spman-r spman-or" role="row"><span class="spman-k" role="rowheader">기타</span><span class="spman-oc" role="cell">${other.map(it => chip(it, `${spLabel(it[1])} · ${it[0]}`)).join("")}</span></div>` : ""}</div></div>`;
}
function spPathBox(){
  const rows = SP_OPTS.map(o => { const src = optSources(o), got = src.some(x => spSrcDone(o, x));
    const chips = src.length ? src.map(x => { const a = spSrcAuto(x), d = spSrcDone(o, x);
      return a === null ? `<button type="button" class="chip sm spsrc ${d?"on":""}" data-spsrc="${esc(spKey(o, x))}" aria-pressed="${d}">${d?ICON.ok:""}${esc(spLabel(x))}</button>`
                        : `<span class="chip sm spsrc auto ${d?"on":""}" title="완료·승리를 따라 자동">${d?ICON.ok:""}${esc(spLabel(x))}</span>`; }).join("") : `<span class="hint">확인된 경로 없음</span>`;
    return `<li class="${got?"got":""}"><b>${got?ICON.ok:""}${esc(o)}</b><span class="spsrcs">${chips}</span></li>`; }).join("");
  return `<div class="sppath"><div class="fhead" style="margin:0"><span class="sublbl" style="margin:0">특수옵션 얻는 곳</span><button class="chip sm fold" data-act="sppath" aria-expanded="true">접기 ▴</button></div>${spManualTable()}<div class="sublbl" style="margin:12px 0 0">옵션별 얻는 곳</div><ul>${rows}</ul><p class="hint" style="margin:6px 0 0">패션 체크·챌린지는 완료·승리하면 자동으로 체크돼요. 콘테스트·찐빵 등은 눌러서 직접 체크해요. 출처: KairoHistory(전투·패션 체크·콘테스트·자격시험·스터디 보상) · 찐빵은 게임에서 직접 확인</p></div>`;
}
function cloNeedBlock(c){
  const names = new Set([c.n, cloName(c)]);
  const sets = (c.site?.sets || []).map(id => (DATA.sets || []).find(x => x.id === id)).filter(Boolean).map(setInfo).sort((a,b) => (a.left || 99) - (b.left || 99));
  const groups = [];
  groups.push(usageRow("코디 세트", sets.map(x => `<span>${esc(setLb(x.s.id))}</span><span class="inline-progress ${x.left === 0 ? "is-done" : ""}">${x.done}/${x.total} 완료${x.left === 1 ? " · 1벌 남음" : ""}</span>`)));
  const battles = DATA.battles.flatMap((b,i) => (b.site?.clothes || []).some(x => x.id === c.id) ? [esc(bShort(i))] : []);
  groups.push(usageRow("챌린지", battles));
  const guests = [...new Set(DATA.coord.filter(r => coordHasClo(r, c)).map(coordName))];
  groups.push(usageRow("손님 요청", guests.map(esc)));
  const mannequins = [];
  Object.entries(S.mqBuilt || {}).forEach(([k, v]) => { if (v?.built && Object.values(v.outfits || {}).some(o => Object.values(o || {}).includes(c.id))) mannequins.push(`${layGName(v.genre)} ${+k.split("k")[1] + 1}`); });
  groups.push(usageRow("세운 코디", mannequins));
  const uses = groups.filter(Boolean).join("");
  const sources = optSources(c.o);
  return `${uses ? infoSection("이 옷이 필요한 곳", uses) : ""}${sources.length ? infoSection(`${c.o} 얻는 곳`, textList(sources)) : ""}`;
}
/* 랭크 진행 다음 대상(제제 2026-11-09): 장르 줄에서 고른(=연) 장르를 기준으로, 랭크 순서상 아직 안 연 첫 장르의 단계.
   그 단계의 장르·새 옷 베이스(옷본)·새 스터디 재료/옵션을 칩에서 은은하게 표시. 패션 체크 보상은 완료하면 자동 선택이라 제외 */
/* 현재 랭크: runs/rN/ui/now.rank (제제 2026-11-09). 정하면 랭크+1 단계부터, 안 정했으면 장르 줄 기준.
   그 단계의 점선 칩(장르·옷본·재료·옵션)을 전부 선택하면 다음 단계로 넘어감 */
/* 게임 랭크는 0부터 10까지(제제 2026-11-09). 사이트 진행 표는 1부터 11까지라 사이트 번호 = 게임 랭크 + 1.
   저장(ui/now.rank)과 화면 표시는 게임 랭크, 진행 표를 찾을 때만 +1 */
const RANK_MAX = 10;
const curRank = () => { const v = S.now?.rank; return v === 0 || v ? +v : null; };
const gRank = siteRank => siteRank - 1;
/* 그 랭크 단계에 열리는 옵션(스터디 항목 중 옵션 줄에 있는 것). rkOptRaw는 스터디 항목 원래 글자 */
const rkOptRaw = st => (st?.studyItems || []).filter(v => { const t = nextTargets({studyItems:[v]}, S.rowAvail || {}); return t.opt.length > 0; });
const rkOpts = st => nextTargets({studyItems: st?.studyItems || []}, S.rowAvail || {}).opt;
function nextRankStep(avail){
  const steps = (DATA.rankPlan || []).filter(p => p.rank != null).sort((a,b) => a.rank - b.rank), R = curRank(), opened = S.cloCat || [];
  let list;
  if (R != null) list = steps.filter(p => gRank(p.rank) > R);
  else { if (!opened.length) return null; const i = steps.findIndex(p => !opened.includes(p.genre)); list = i < 0 ? [] : steps.slice(i); }
  const allSel = st => { const t = nextTargets(st, avail); return Object.entries(t).every(([k, l]) => l.every(v => (S[ROWF[k]] || []).includes(v))); };
  return list.find(st => !allSel(st)) || null;
}
/* 자격시험 예측(제제 2026-12-23): 장르마다 옷(액세서리·특수옵션 옷 제외)이 열리는 랭크를 순서대로 세어
   10벌째가 열리는 랭크 = 중급, 20벌째가 열리는 랭크 = 상급을 볼 수 있게 되는 랭크. 옷의 랭크 규칙은 필요한 옵션 [랭크]와 같음.
   돌려주는 값: [{g, lv:"중"|"상", r}] */
function examForecast(){
  try{ if (!S.rowAvail) return []; const maps = buildChipRk(), gk = (key, v) => !v || v === "없음" ? 0 : (maps[key].get(v) ?? 0), out = [];
    const rk = c => Math.min(RANK_MAX, Math.max(maps.cat.get(c.c) ?? 0, gk("pat", c.p), gk("mat", c.m), gk("opt", c.o)));
    for (const g of EXAM_G()){ const L = DATA.clo.filter(c => c.c === g && !isAcc(c) && c.site?.kind !== "액세서리" && !SP_OPTS.includes(c.o)).map(rk).sort((a, b) => a - b);
      if (L.length >= 10) out.push({g, lv: "중", r: L[9]}); if (L.length >= 20) out.push({g, lv: "상", r: L[19]}); }
    return out; }catch(e){ return []; }
}
/* 중급·상급 글자는 뺌(제제 2026-12-23: 외우고 있음). 한 장르가 둘 다 해당하면 태그는 한 번만 */
const examTags = L => [...new Set(L.map(x => x.g))].map(g => `<span class="extag">${catTag(g)}</span>`).join("");
function rankPanel(){
  const R = curRank();
  const F = R != null ? examForecast().filter(x => !examDone(x.g, x.lv)) : [], fNow = F.filter(x => x.r <= R), fNext = F.filter(x => x.r === R + 1);
  const exLine = (k, L) => L.length ? `<div class="rk-exam"><span class="k">${EXAM_IC}${k}</span><span class="v">${examTags(L)}</span></div>` : "";
  return `<div class="rankpick"><div class="sublbl" style="margin:0 0 8px">현재 랭크 <span class="hint">${R != null ? `${R}랭크` : "아직 안 정함"} · 게임 화면 숫자(0~10)</span></div>
    <div class="numpad rankpad">${Array.from({length: RANK_MAX + 1}, (_, i) => i).map(n => `<button type="button" class="${n===R?"on":""}" data-rankset="${n}" aria-pressed="${n===R}">${n}</button>`).join("")}</div>
    ${exLine(`자격시험 · 지금`, fNow)}${exLine(`자격시험 · ${R + 1}랭크`, fNext)}
    ${R != null ? `<button type="button" class="linkbtn" data-rankclr="1" style="margin-top:8px">랭크 지우기</button>` : ""}</div>`;
}
function nextTargets(step, avail){
  const out = {cat:[], pat:[], mat:[], opt:[]}; if (!step) return out;
  const nk2 = x => String(x || "").replace(/\s/g, "");
  const find = (key, v) => (avail[key] || []).find(k => nk2(k) === nk2(al("recipe", v)));
  if ((avail.cat || []).includes(step.genre)) out.cat.push(step.genre);
  const b = find("pat", step.base); if (b) out.pat.push(b);
  (step.studyItems || []).forEach(v => { for (const key of ["mat","opt"]){ const k = find(key, v); if (k){ out[key].push(k); break; } } });
  return out;
}
/* 목록 행 태그 순서(제제 2026-11-09): [장르] [추가옵션] [챌린지 = 전투 추천] [코디 추천: 손님 요청·마네킹·코디 세트] */
const isChal = c => isBtKind(c) || DATA.battles.some(b => (b.site?.clothes || []).some(x => x.id === c.id));
function cloUseTags(c){
  const names = new Set([c.n, cloName(c)]), out = [];
  const um = (k, l) => `<span class="usemark" style="--c:${SEM_COLOR[k]}"><i aria-hidden="true"></i>${l}</span>`;
  if (DATA.coord.some(r => coordHasClo(r, c))) out.push(um("req", "손님 요청"));
  if (mqBuiltIds().has(c.id)) out.push(um("mq", "마네킹"));
  if ((c.site?.sets || []).length || starCloIds().has(c.id)) out.push(um("set", starCloIds().has(c.id) ? "★ 코디 세트" : "코디 세트"));
  if ((S.cloStar || []).includes(c.id)) out.push(um("fav", "★ 즐겨찾기"));
  return out.join("");
}
function viewClo(){
  needCloImg();  /* 의류 목록 옷 그림(제제 2026-11-26) */
  const cats = ["전체", ...new Set(DATA.clo.map(c => c.c))];
  const kinds = S.cloKind || [];
  /* 액세서리는 [액세서리] 버튼을 켰을 때만(추가옵션·코디 추천에 걸려도 안 나옴, 제제 2026-12-02). 전체 옷 보기에서는 다른 옷처럼 나옴 */
  /* 액세서리는 따로 노는 분류(제제 2026-12-02): 어느 보기든 [액세서리]를 켰을 때만 나옴. 추천 종류가 하나도 없으면 '전체 옷' 보기 */
  /* [전체 옷]도 켜고 끄는 버튼(제제 2026-12-02: 액세서리만 보기). 아무것도 안 켜졌으면 전체 옷으로 봄 */
  const rec = kinds.filter(k => k !== "액세서리" && k !== "전체 옷");
  const allOn = kinds.includes("전체 옷") || !kinds.length;
  const base = c => isAcc(c) ? kinds.includes("액세서리") : allOn ? true : ((kinds.includes("추가옵션") && isOptKind(c)) || (kinds.includes("손님 요청") && isReqKind(c)) || (kinds.includes("즐겨찾기") && isFavKind(c)));
  /* 칩 숫자 = 완성/전체(제제 2026-11-09). 옵션기준: 체크가 필요한 옷만. 전체기준: 모든 옷, 일반 옷은 만든 걸로 보되 필요한 옵션에 넣은 옷은 안 만든 걸로.
     장르 → 옷본 → 재료 → 옵션 순서로 앞 줄 선택을 걸어서 셈(상태·보기 버튼과는 상관없이) */
  const cntMode = S.cntMode === "all" ? "all" : "opt";
  const cntDone = c => cloDone(c);
  const frac = l => l.length ? `${l.filter(cntDone).length}/${l.length}` : 0;
  const cnt0 = DATA.clo.filter(c => cntMode==="all" || tracked(c));
  const cnt1 = cnt0.filter(c => !S.cloCat.length || S.cloCat.includes(c.c));
  const cnt2 = cnt1.filter(c => !S.cloPat.length || S.cloPat.includes(c.p || "없음") || isAcc(c));
  const cnt3 = cnt2.filter(c => !S.cloMat.length || S.cloMat.includes(c.m || "없음"));
  const catChips = cats.map(k => { const r = frac(cnt0.filter(c => k==="전체" || c.c===k)); return [k, k, r || ""]; });
  let rows = DATA.clo.filter(c => (!S.cloCat.length || S.cloCat.includes(c.c)) && base(c) && (!S.cloSp || isSp(c)));
  const patCount = {}; rows.forEach(c => { const k = c.p || "없음"; patCount[k] = (patCount[k]||0) + 1; });
  /* 옷본·재료·옵션 칩은 앞 조건과 상관없이 항상 전부 보여 줌(선택도 유지). 숫자는 지금 조건에서 남는 벌 수, 0이면 흐리게 */
  const gCount = f => { const m = {}; DATA.clo.forEach(c => { const k = f(c); if (k) m[k] = (m[k]||0) + 1; }); return m; };
  const patName = c => c.p || "없음", matName = c => c.m || "없음";
  const allPat = gCount(patName), allMat = gCount(matName), allOpt = gCount(c => c.o || "없음");
  const pats = chipOrdered("pat", Object.keys(allPat).filter(k => k !== "액세서리").sort((a,b) => allPat[b]-allPat[a])).map(k => [k, frac(cnt1.filter(c => (c.p || "없음")===k))]);
  const patChips = [["전체","전체 옷본",rows.length], ...pats.map(([k,v]) => [k,k,v])];
  if (S.cloPat.length) rows = rows.filter(c => S.cloPat.includes(patName(c)) || isAcc(c));
  const matCount = {}; rows.forEach(c => { const k = matName(c); matCount[k] = (matCount[k]||0) + 1; });
  const mats = chipOrdered("mat", Object.keys(allMat).sort((a,b) => allMat[b]-allMat[a])).map(k => [k, frac(cnt2.filter(c => (c.m || "없음")===k))]);
  const matChips = [["전체","전체 재료",rows.length], ...mats.map(([k,v]) => [k,k,v])];
  if (S.cloMat.length) rows = rows.filter(c => S.cloMat.includes(matName(c)));
  const optName = c => c.o || "없음";
  const optCount = {}; rows.forEach(c => { const k = optName(c); optCount[k] = (optCount[k]||0) + 1; });
  /* 순서: 개량 옵션 표 순서 → 표에 없는 일반 옵션(많은 순) → 없음 → ★ 특수 옵션(정해진 순서) */
  const UP_ORDER = Object.keys(DATA.up.rows);
  const optRank = k => SP_OPTS.includes(k) ? 3000 + SP_OPTS.indexOf(k) : k==="없음" ? 2000 : UP_ORDER.includes(k) ? UP_ORDER.indexOf(k) : 1000;
  const opts = chipOrdered("opt", Object.keys(allOpt).sort((a,b) => optRank(a) - optRank(b) || allOpt[b]-allOpt[a])).map(k => [k, frac(cnt3.filter(c => (c.o || "없음")===k))]);
  S.spAvail = opts.map(([k]) => k).filter(k => SP_OPTS.includes(k));
  S.rowAvail = {cat: cats.filter(k => k!=="전체"), pat: pats.map(([k]) => k), mat: mats.map(([k]) => k), opt: opts.map(([k]) => k)};
  const rankStep = nextRankStep(S.rowAvail); S.nextTgt = nextTargets(rankStep, S.rowAvail); S.chipRk = buildChipRk();
  /* 줄 목록은 앞 줄 선택에 따라 달라지므로(장르 → 옷본 → 재료 → 옵션) 몇 번 다시 그리며 전부 고른다 */
  if (S.pickAllOnce > 0 && pickAllRows()){ S.pickAllOnce = (+S.pickAllOnce || 1) - 1; remember(); return viewClo(); }
  /* 전부 골랐는지: 장르 전부, 옷본은 액세서리 빼고, 재료, 옵션은 특수옵션 빼고('없음'은 안 골라도 됨) */
  const needAll = (key, cur, skip) => { const av = (S.rowAvail[key] || []).filter(k => k!=="없음" && !skip(k)); return av.length > 0 && av.every(k => cur.includes(k)); };
  const allPicked = needAll("cat", S.cloCat, () => false) && needAll("pat", S.cloPat, k => k==="액세서리") && needAll("mat", S.cloMat, () => false) && needAll("opt", S.cloOpt, k => SP_OPTS.includes(k));
  const optChips = [["전체","전체 옵션",rows.length], ...opts.map(([k,v]) => [k, k, v])];
  /* 개수 기준(제제 2026-12-18): 일반 옵션은 고른 것을 그대로 따르고, 특수옵션은 전부 고른 것으로 치고 센다. 목록에는 고른 것만 나옴 */
  const cntRows = rows.filter(c => SP_OPTS.includes(c.o) || S.cloOpt.includes(optName(c)));
  const q = S.cloQ.trim();
  /* 옵션 줄에서 아무것도 안 골랐으면 목록은 비움(제제 2026-12-18: "안 나오는 게 맞음"). 검색 중에는 옵션과 상관없이 찾을 수 있게 그대로 둠 */
  const noOpt = !S.cloOpt.length && !q;
  if (S.cloOpt.length) rows = rows.filter(c => S.cloOpt.includes(optName(c))); else if (noOpt) rows = [];
  const qHit = c => [c.n,cloName(c),c.p,c.m,c.o,withNames(c.x),c.tg,c.col,optOf(c).guest,optOf(c).like,optOf(c).likeDetail].some(v => (v||"").includes(q));
  /* 목록 위 개수(제제 2026-12-18): 지금 고른 것(검색 포함) 안에서 미완료·완료 수. 미완료/완료/전체 보기와 상관없이 둘 다 */
  /* 미완료는 "지금 목록에 있는 것(안 고른 특수옵션까지 다 친 것)" 두 수로(제제 2026-12-18). 둘이 같으면 괄호는 생략 */
  let cloCnt = (() => { const L = q ? cntRows.filter(qHit) : cntRows, d = L.filter(cloDone).length, cur = (q ? rows.filter(qHit) : rows).filter(c => !cloDone(c)).length; return [L.length - d, d, cur]; })();
  if (S.cloSt==="미완료") rows = rows.filter(c => !cloDone(c));
  if (S.cloSt==="완료") rows = rows.filter(c => cloDone(c));
  if (q) rows = rows.filter(c => [c.n,cloName(c),c.p,c.m,c.o,withNames(c.x),c.tg,c.col,optOf(c).guest,optOf(c).like,optOf(c).likeDetail].some(v => (v||"").includes(q)));
  /* 정렬: 신규 손님 있는 옷 먼저 > 장르 순서 > 원래 순서 */
  const catOrder = Object.fromEntries(cats.map((k,i) => [k,i]));
  /* 특수옵션 옷은 언제나 일반 옷보다 위(제제 2026-11-19). 특수옵션 안에서는 매장·신규 손님·챌린지·손님 요청이 붙은 옷 먼저(많은 순), 그다음 특수옵션별 */
  /* 묶음 순서(제제 2026-12-02): 추가옵션 → 손님 요청 → 코디 세트 즐겨찾기(★) → 전투 추천 → 일반. 보기 버튼은 보일지 말지만 정함 */
  const tier = c => isOptKind(c) ? 0 : isReqKind(c) ? 1 : isFavKind(c) ? 2 : 3;
/* 묶음 안 순서(제제 2026-12-04): 아이콘 순서 그대로 신규 손님 → 시설 잠금 해제 → 손님 요청 → 전투 마네킹 → 일반.
     특수옵션을 여러 개 골라도 이 순서가 먼저고(전에는 붙은 표시 '개수'가 많은 순이라 어긋났음), 그다음 특수옵션별 → 장르 → 번호 */
  const bRank = new Map(rows.map(c => { const ks = cloBadgeData(c).map(x => x[0]); return [c.id, ks.includes("guest") ? 0 : ks.includes("guestn") ? 0.5 /* 코디 요청 있는 손님 먼저(제제 2026-12-16) */ : ks.includes("unlock") ? 1 : ks.includes("req") ? 2 : ks.includes("mq") ? 3 : 4]; }));
  /* 정렬 기준을 직접 순서대로(제제 2026-12-18): 위에 있는 기준부터 견주고, 같으면 다음 기준으로. 기본 순서는 CLO_SORT_DEF */
  const SORTF = { tier: (a, b) => tier(a) - tier(b), sp: (a, b) => isSp(b) - isSp(a), badge: (a, b) => bRank.get(a.id) - bRank.get(b.id),
    genre: (a, b) => isSp(a) && isSp(b) ? SP_OPTS.indexOf(a.o) - SP_OPTS.indexOf(b.o) : catOrder[a.c] - catOrder[b.c],
    pop: (a, b) => (+b.site?.pop || 0) - (+a.site?.pop || 0)  /* 기본 인기 높은 옷 먼저(제제 2026-12-16) */, id: (a, b) => a.id - b.id, name: (a, b) => cloName(a).localeCompare(cloName(b), "ko") };
  const sortKeys = cloSortKeys();
  const pin = cloPin(), pinV = c => { const t = pin.top.indexOf(c.id); if (t >= 0) return -1e6 + t; const b = pin.bot.indexOf(c.id); return b >= 0 ? 1e6 + b : 0; };
  rows = [...rows].sort((a, b) => { const pv = pinV(a) - pinV(b); if (pv) return pv; for (const k of sortKeys){ const v = SORTF[k](a, b); if (v) return v; } return a.id - b.id; });
  { const isP = c => pin.top.includes(c.id) || pin.bot.includes(c.id), mid = rows.filter(c => !isP(c)); cloMidBase = mid.map(c => c.id);
    if (pin.step.length){ const by = new Map(mid.map(c => [c.id, c])); rows = [...rows.filter(c => pin.top.includes(c.id)), ...applySteps(cloMidBase, pin.step).map(i => by.get(i)), ...rows.filter(c => pin.bot.includes(c.id))]; } }
  /* 전투 리스트: 다른 조건은 그대로 두고 목록만 바꿔 보여 줌. 장르가 같은 옷 + 이 전투로 추천한 옷, 추천 → 맞는 조건 많은 순 */
  const btOn = false;  /* 전투는 도구 > 자료 > 전투로 옮김(제제 2026-11-19) */
  const btCs = btOn ? bCond(S.cloBt) : [], btHits = c => btCs.filter(t => termHit(c, t)).length;
  const btMatchTag = c => { if (!btCs.length || battleOf(c)===S.cloBt) return ""; const h = btHits(c); return h===btCs.length ? `<span class="tag plain">조건 ${h}/${btCs.length}</span>` : `<span class="tag plain">조건 ${h}/${btCs.length}</span>`; };
  if (btOn){ const bi = S.cloBt, cs = bCond(bi), hits = c => cs.filter(t => termHit(c, t)).length;
    rows = DATA.clo.filter(c => (bGenreIdx(c)===bi || battleOf(c)===bi) && (!q || [c.n,cloName(c),c.p,c.m,c.o,c.tg,c.col,c.s].some(v => String(v||"").includes(q))))
      .sort((a,b) => (battleOf(b)===bi) - (battleOf(a)===bi) || hits(b) - hits(a) || a.id - b.id); }
  const shown = rows.slice(0, 200);
  /* 전투 아래 '필요한 옵션'(미완료 옷 기준 옵션 개수)은 목록에서 바로 보이니 없앰(제제 2026-11-12). 위쪽 필요한 옵션 상자만 둔다 */

  /* 모든 보기에서 항상: 옵션 줄에서 고른 옵션마다 필요한 개수를 직접 세는 칸(ui/optcnt에 저장) */
  /* 필요한 옵션(제제 2026-12-02 새로): 모든 옷을 체크하게 되면서, 앞으로 만들 옷(완료 안 한 옷 전부)에 붙은 옵션 개수 합계.
     지금 고른 옵션은 진하게. 액세서리는 [액세서리]를 켰을 때만 셈. 예전 직접 세는 칸(ui/optcnt)은 화면에서 뺌(데이터는 그대로) */
  let cntBox = "";
  {
    const o = S.optCntOpen !== false, sel = S.cloOpt || [], accOn = kinds.includes("액세서리");
    /* [전체 | 현재 | 다음](제제 2026-12-03 다시): 랭크 기준.
       현재 = 지금 열려 있는 것(장르·옷본·재료 줄에서 고른 것) + 현재 랭크까지 열 수 있는 것(랭크 계획의 장르·옷본·재료)으로 만들 수 있는 옷 중 아직 안 만든 옷.
       다음 = 현재 + 다음 랭크에서 열 수 있는 것. 장르·옷본·재료·옵션 네 줄 모두 같은 규칙(제제 2026-12-03): 옵션도 열린 것(고른 것)·열릴 것만 센다.
       줄에서 아무것도 안 골랐으면 그 줄은 '전부 열림'으로 본다(목록 필터와 같은 규칙) */
    const R = curRank(), steps = (DATA.rankPlan || []).filter(p => p.rank != null);
    const tgtOf = L => { const t = {cat: [], pat: [], mat: [], opt: []}; L.forEach(st => { const x = nextTargets(st, S.rowAvail); for (const k of ["cat", "pat", "mat", "opt"]) t[k].push(...x[k]); }); return t; };
    const curT = tgtOf(R != null ? steps.filter(p => gRank(p.rank) <= R) : []), nextT = tgtOf(rankStep ? [rankStep] : []);
    /* 옷본·재료·옵션은 '칩 순서 = 열리는 순서'라서(랭크 사이에 패션 체크 보상으로 열리는 스키니 같은 것이 끼어 있음),
       현재 = 다음 랭크에서 처음 열리는 것 바로 앞까지 전부, 다음 = 그다음 랭크에서 처음 열리는 것 바로 앞까지 전부(제제 2026-12-04) */
    { const sorted = [...steps].sort((a, b) => a.rank - b.rank), after = rankStep ? sorted.find(p => p.rank > rankStep.rank) : null;
      const prefix = (key, st) => { const av = (S.rowAvail[key] || []).filter(k => !(key === "opt" && SP_OPTS.includes(k))); if (!st) return av;
        const ix = nextTargets(st, S.rowAvail)[key].map(k => av.indexOf(k)).filter(i => i >= 0); return ix.length ? av.slice(0, Math.min(...ix)) : []; };
      if (R != null) for (const key of ["pat", "mat", "opt"]){ curT[key].push(...prefix(key, rankStep)); if (rankStep) nextT[key].push(...prefix(key, after)); } }
    const hasCur = R != null || (S.cloCat || []).length > 0 || (S.cloPat || []).length > 0 || (S.cloMat || []).length > 0 || sel.length > 0, nextG = rankStep ? rankStep.genre : null;
    const nm = S.needMode === "next" && rankStep ? "next" : S.needMode === "cur" && hasCur ? "cur" : "all";
    const openSet = (key, sel) => { if (!(sel || []).length) return null; return new Set([...sel, ...curT[key], ...(nm === "next" ? nextT[key] : [])]); };
    const oc = openSet("cat", S.cloCat), op = openSet("pat", S.cloPat), om = openSet("mat", S.cloMat), oo = openSet("opt", sel);
    const canMake = c => (!oc || oc.has(c.c)) && (!op || op.has(c.p || "없음") || isAcc(c)) && (!om || om.has(c.m || "없음")) && (!oo || oo.has(c.o || "없음"));
    /* [랭크] 0~10 여러 개 고르기(제제 2026-12-10): 그 랭크에 '처음 만들 수 있게 되는' 옷만 센다.
       옷의 랭크 = 장르·옷본·재료·옵션이 각각 열리는 랭크 중 가장 높은 것.
       옷본·재료·옵션은 칩 순서에서 각 랭크 단계가 처음 여는 것부터 그 랭크(그 앞은 0), 장르는 랭크 계획표의 랭크(표에 없으면 0, 랭크 미정이면 ${RANK_MAX}) */
    const rkSel = (S.needRanks || []).filter(n => n >= 0 && n <= RANK_MAX).sort((a, b) => a - b), rkOn = rkSel.length > 0;
    const rkOf = (() => { const maps = {};
      for (const key of ["pat", "mat", "opt"]){ const av = S.rowAvail[key] || [], cut = [];
        steps.forEach(st => { const ix = nextTargets(st, S.rowAvail)[key].map(k => av.indexOf(k)).filter(i => i >= 0); if (ix.length) cut.push([Math.min(...ix), gRank(st.rank)]); });
        maps[key] = new Map(av.map((k, i) => [k, Math.max(0, ...cut.filter(([j]) => j <= i).map(([, r]) => r))])); }
      const cm = new Map((DATA.rankPlan || []).map(p => [p.genre, p.rank != null ? gRank(p.rank) : RANK_MAX]));
      const g = (key, v) => !v || v === "없음" ? 0 : (maps[key].get(v) ?? 0);
      return c => Math.min(RANK_MAX, Math.max(cm.get(c.c) ?? 0, isAcc(c) ? 0 : g("pat", c.p), g("mat", c.m), g("opt", c.o))); })();
    const todo = DATA.clo.filter(c => !cloDone(c) && (accOn || !isAcc(c)) && (rkOn ? rkSel.includes(rkOf(c)) : nm === "all" || canMake(c)));
    const rkRow = S.needRkOpen ? `<div class="needrk" role="group" aria-label="랭크 고르기">${/* 현재 랭크(그때까지 전부)가 기본, 그 뒤 +1~+3만 고름(제제 2026-12-23). 랭크를 안 정했으면 예전처럼 0~끝 */ (() => { const one = n => `<button type="button" class="chip sm ${rkSel.includes(n) ? "on" : ""}" data-needrk="${n}" aria-pressed="${rkSel.includes(n)}">${n}</button>`;
      if (R == null) return Array.from({length: RANK_MAX + 1}, (_, n) => one(n)).join("");
      const top = rkSel.length ? Math.max(...rkSel) : -1; /* 고른 랭크'까지' 전부(제제 2026-12-23) */
      return [0, 1, 2, 3].map(k => R + k).filter(n => n <= RANK_MAX).map(n => `<button type="button" class="chip sm ${top === n ? "on" : ""}" data-needrk="${n}" data-upto="1" aria-pressed="${top === n}" title="${n}랭크까지">${n === R ? `현재 ${n}` : `~${n}`}</button>`).join(""); })()}<button type="button" class="chip sm needrk-clr" data-act="needrkclr" ${rkOn ? "" : "disabled"}>초기화</button></div>` : "";
    const rkTxt = R == null ? rkSel.join("·") : (() => { const t = Math.max(-1, ...rkSel); return t > 0 ? `~${t}` : "0"; })();
    const nmHint = rkOn ? `랭크 ${rkTxt}` : nm === "next" ? `다음 랭크${rankStep?.rank != null ? ` ${gRank(rankStep.rank)}` : ""}까지` : nm === "cur" ? (R != null ? `현재 ${R}랭크까지` : "지금 열린 것") : "";
    const cnt = {}; todo.forEach(c => { const k = c.o; if (!k || k === "없음" || k === "???") return; cnt[k] = (cnt[k] || 0) + 1; });
    /* 순서는 옵션 줄 칩과 같게(opts), 특수옵션은 안 보여 줌(제제 2026-12-02) */
    const ks = opts.map(([k]) => k).filter(k => cnt[k] && !SP_OPTS.includes(k));
    /* 안 쓰는 옵션(제제 2026-12-17): 열린 옵션(현재 랭크까지; 랭크 미정이면 고른 것) 중 위 '필요한 옵션'에 없는 것. 안 열린 것·특수옵션은 아예 안 보임 */
    const optRk = buildChipRk().opt, isOpenOpt = k => R != null ? (optRk.get(k) ?? 0) <= R : sel.includes(k);
    const unused = opts.map(([k]) => k).filter(k => k && k !== "없음" && k !== "???" && !SP_OPTS.includes(k) && !cnt[k] && isOpenOpt(k));
    /* 정렬 [기본 | 수량](제제 2026-12-03): 수량 = 많이 필요한 옵션부터, 같으면 기본 순서 */
    const byCnt = S.needSort === "cnt";
    const nor = byCnt ? [...ks].sort((a, b) => cnt[b] - cnt[a]) : ks, sp = [];
    const total = ks.reduce((a, k) => a + cnt[k], 0);
    const pk = S.needPick || [];   /* 임시 체크(제제 2026-12-18): 누르면 강조, 다시 누르면 풀림. 기기에만 기억 */
    const pill = k => `<button type="button" class="npill ${sel.includes(k) ? "on" : ""} ${pk.includes(k) ? "pk" : ""}" data-act="${S.needCk ? "needpick" : "needshow"}" data-k="${esc(k)}" aria-pressed="${S.needCk ? pk.includes(k) : S.needShow === k}">${esc(k)}<b>${cnt[k]}</b></button>`.replace('class="npill ', `class="npill ${!S.needCk && S.needShow === k ? "sh" : ""} `);
    /* 옵션을 누르면 그 옵션이 쓰이는 옷 이름을 장르 색 태그로 아래에(제제 2026-12-23). 임시 체크는 [체크]를 켰을 때만 */
    const useList = (() => { const k = S.needShow; if (S.needCk || !k || !cnt[k]) return "";
      const L = todo.filter(c => c.o === k), tg = c => `<span class="tag cat" style="--c:${CAT_COLOR[c.c] || "#6B7280"}">${esc(cloName(c))}</span>`, grp = (lb, A) => A.length ? `<div class="nuse-g"><span class="k">${lb} ${A.length}</span><span class="v">${A.map(tg).join("")}</span></div>` : "";
      /* 우선 = 신규 손님·시설 해제·손님 요청·전투 마네킹 표시가 붙은 옷(제제 2026-12-23), 나머지는 일반 */
      const MK = ["guest", "guestn", "unlock", "req", "mq"], spL = L.filter(c => cloBadgeData(c).some(x => MK.includes(x[0]))), noL = L.filter(c => !spL.includes(c));
      return `<div class="nuse"><div class="nuse-h"><b>${esc(k)}</b> 쓰는 옷</div>${grp("우선", spL)}${grp("일반", noL)}</div>`; })();
    /* 특수옵션을 뺀 옷을 전부 만들면 상자를 숨김(제제 2026-12-03). [다음]으로 좁혀서 0이 된 것과 구분하려고 전체 기준으로 셈 */
    const anyLeft = DATA.clo.some(c => !cloDone(c) && (accOn || !isAcc(c)) && c.o && c.o !== "없음" && c.o !== "???" && !SP_OPTS.includes(c.o));
    cntBox = !anyLeft ? "" : `<div class="needopt optcnt ${o ? "is-open" : "is-closed"}"><div class="fhead" style="margin:0;flex-wrap:wrap;gap:6px"><span class="fh-l"><span class="sublbl" style="margin:0">필요한 옵션</span><span class="hint">${nmHint ? `${nmHint} · ` : ""}${total}개 · 옵션 ${ks.length}종</span></span><span class="fh-act" style="gap:6px"><button type="button" class="chip sm ${S.needCk ? "on" : ""}" data-act="needck" aria-pressed="${!!S.needCk}" title="켜면 옵션을 눌러 임시 체크, 끄면 눌러서 쓰는 옷 보기">체크</button><button type="button" class="chip sm ${rkOn ? "on" : ""}" data-act="needrank" aria-expanded="${!!S.needRkOpen}">랭크${rkOn ? ` ${rkTxt}` : ""}</button>${rankStep || hasCur ? seg(["전체", ...(hasCur ? ["현재"] : []), ...(rankStep ? ["다음"] : [])], rkOn ? "" : nm === "next" ? "다음" : nm === "cur" ? "현재" : "전체", "needmode") : ""}${o && ks.length > 1 ? seg(["기본", "수량"], byCnt ? "수량" : "기본", "needsort") : ""}<button class="chip sm fold" data-act="optcnt" aria-expanded="${o}">${o ? "접기" : "펼치기"}</button></span></div>
      ${rkRow}
      ${o ? (ks.length ? `<div class="npills">${nor.map(pill).join("")}</div>${useList}
        <div class="hint" style="margin-top:8px">${rkOn ? `랭크 ${rkTxt}에 처음 만들 수 있게 되는 옷 · ` : nm === "next" ? `지금 열린 것 + 현재 랭크 + 다음 랭크${nextG ? `(${esc(nextG)})` : ""}에서 열 수 있는 것 · ` : nm === "cur" ? "지금 열린 것 + 현재 랭크에서 열 수 있는 것 · " : ""}완료 안 한 옷 ${todo.length}벌 기준 · 색 칸 = 옵션 줄에서 고른 옵션 · 특수옵션 제외${accOn ? "" : " · 액세서리 제외"}</div>` : `<div class="hint" style="margin-top:8px">남은 옷에 필요한 옵션이 없어요</div>`)
        : (ks.length ? `<div class="hint" style="margin-top:6px">${nor.slice(0, 6).map(k => `${esc(k)} ${cnt[k]}`).join(" · ")}${nor.length > 6 ? " …" : ""}</div>` : "")}
      ${/* 안 쓰는 옵션은 [전체]를 골랐을 때만(제제 2026-12-22) */ o && unused.length && nm === "all" && !rkOn ? `<div class="needun"><span class="sublbl" style="margin:0">안 쓰는 옵션</span><span class="hint">${unused.length}종 · 열린 것 중 위에 없는 것</span><div class="npills">${unused.map(k => `<span class="npill un ${sel.includes(k) ? "on" : ""}">${esc(k)}</span>`).join("")}</div></div>` : ""}
    </div>`;
  }
  const spAll = SP.length, spDoneN = SP.filter(cloDone).length;
  return `<section class="card wardrobe-card">
    <div class="filter-toolbar fhead"><span class="fh-l">${(() => { const allExp = ["cat","pat","mat","opt"].every(k => S.cloExp[k]); return `<button class="chip sm" data-act="${allExp?"foldall":"openall"}" aria-expanded="${allExp}">${allExp?"전체 접기":"전체 펼치기"}</button>`; })()}<button type="button" class="chip sm rowlock ${S.rowLock ? "on" : ""}" data-act="rowlock" aria-pressed="${!!S.rowLock}" title="${S.rowLock ? "현재 랭크까지 열린 것만 고를 수 있음 · 누르면 전체" : "전체를 고를 수 있음 · 누르면 현재 랭크까지 열린 것만"}" aria-label="${S.rowLock ? "열린 것만 고르기 켜짐" : "열린 것만 고르기 꺼짐"}">${S.rowLock ? LOCK_IC : BI.unlock}</button><span class="seg mini cntseg" role="group" aria-label="숫자 기준">${[["opt","옵션<span class=\"ph-x\">기준</span>"],["all","전체<span class=\"ph-x\">기준</span>"]].map(([v,l]) => `<button type="button" class="${cntMode===v?"on":""}" data-cntmode="${v}" aria-pressed="${cntMode===v}">${l}</button>`).join("")}</span></span><span class="fh-act"><button type="button" class="chip sm ${S.spPath?"on":""}" data-act="sppath" aria-expanded="${!!S.spPath}"><span class="ph-x">특수옵션 </span>경로</button><a href="#clothesList" class="catalog-jump"><span class="cj-w">목록</span> <b>${rows.length}벌</b> ↓</a></span></div>
    ${S.spPath ? spPathBox() : ""}
    ${S.peek ? `<div class="peekbar">${PEEK_IC}<span><b>잠깐 보기</b> · 원래 선택은 그대로 있어요</span><button type="button" class="chip sm" data-act="peek">돌아가기</button></div>` : ""}
    ${(() => { const hide = allPicked && !S.cloAllShow;
      const bar = allPicked ? `<div class="allpick"><span class="allpick-t">${ICON.ok}장르·옷본·재료·옵션 전부 선택됨<span class="hint">액세서리·특수옵션 제외</span></span><button type="button" class="chip sm" data-act="allpickshow" aria-expanded="${!hide}">${hide?"선택 카드 보기 ▾":"다시 숨기기 ▴"}</button></div>` : "";
      if (hide) return `${bar}<div class="filter-grid fg-solo"><div class="filter-row">${spBlock(optChips, S.cloOpt)}</div></div>`;
      return `${bar}<div class="filter-grid">
    <div class="filter-row">${rowHead("장르","cat","ccat",S.cloCat)}${foldChips(catChips, S.cloCat, "ccat", "cat")}</div>
    <div class="filter-row">${rowHead("옷본","pat","cpat",S.cloPat,rows.length)}${foldChips(patChips, S.cloPat, "cpat", "pat")}</div>
    <div class="filter-row">${rowHead("재료","mat","cmat",S.cloMat)}${foldChips(matChips, S.cloMat, "cmat", "mat")}</div>
    <div class="filter-row">${rowHead("옵션","opt","copt",S.cloOpt)}${foldChips(optChips, S.cloOpt, "copt", "opt")}</div>
    ${spBlock(optChips, S.cloOpt) ? `<div class="filter-row sp-row">${spBlock(optChips, S.cloOpt)}</div>` : ""}
    </div>`; })()}
    <div class="tools ctools toolsgap cloview-below"><div class="cloview">${(() => { const qo = !!(S.cloQOpen || S.cloQ.trim()); return `<button type="button" class="iconbtn cloq-btn ${qo?"on":""}" data-act="cloqopen" aria-expanded="${qo}" aria-label="${qo?"검색 닫기":"옷 검색"}" title="옷 검색">${ICON.search}</button>`; })()}<div class="pillseg ck-acc" role="group" aria-label="의류·액세서리"><button type="button" class="${allOn?"on":""}" aria-pressed="${allOn}" data-cst="전체 옷" title="옷 전체. 액세서리와 같이 켤 수 있어요">의류</button><button type="button" class="${kinds.includes("액세서리")?"on":""}" data-ckind="액세서리" aria-pressed="${kinds.includes("액세서리")}">액세서리</button></div>${(S.cloQOpen || S.cloQ.trim()) ? (() => { return `<div class="pillseg ck-desk" role="group" aria-label="보기">${["추가옵션","손님 요청","즐겨찾기"].map(k => `<button type="button" class="${kinds.includes(k)?"on":""}" data-ckind="${k}" aria-pressed="${kinds.includes(k)}">${k}</button>`).join("")}</div><div class="pillseg ck-phone" role="group" aria-label="보기">${(() => { const on = rec.length > 0; return `<button type="button" class="${on?"on":""}" data-ckall="1" aria-pressed="${on}">추천</button>`; })()}</div>`; })() : ""}<div class="pillseg" role="group" aria-label="완료 상태">${["미완료","완료","전체"].map(k => `<button type="button" class="${S.cloSt===k?"on":""}" data-cst="${k}" aria-pressed="${S.cloSt===k}">${k}</button>`).join("")}</div></div>${S.cloQOpen || S.cloQ.trim() ? `<input class="search" id="cloQ" placeholder="옷 이름, 옵션, 인물 검색" value="${esc(S.cloQ)}" aria-label="옷 검색">` : ""}</div>

    ${legendRow(cloCnt)}
    <div class="list" id="clothesList" tabindex="-1">${shown.length ? shown.map(c => {
      /* 모든 옷 체크(제제 2026-12-02): 일반 옷도 완료 체크 칸. 보기 구분(옵션기준/전체기준, 추천 종류)은 그대로 */
      const tr = true, d = cloDone(c), bdg = cloBadgeData(c), opened = S.cloOpen===c.id && bdg.length > 0;
      const X = withNames(c.x);
      const want = X.match(/\[원함\]([^→\s]+(?: [^→\s\[]+)?)/);
      const shop = X.match(/^([^\[]+)\[([^\]]+)\]/);
      return `<div class="${opened?"open":""} ${spOutOn(c)?"sp-out":""}"${spOutOn(c)?` style="animation-delay:-${Math.min(SP_OUT_MS, Date.now() - S.spOut.t)}ms"`:""}>
        <div class="row ${d?"done":""} ${btOn && btHits(c)===btCs.length && btCs.length ? "btfull" : ""}">
          ${tr ? `<button data-tclo="${c.id}" aria-pressed="${!!d}" aria-label="${esc(cloName(c))} 완료 바꾸기">${ck(d)}</button>` : `<span style="width:26px;flex:none"></span>`}
          <button class="body" data-oclo="${c.id}" aria-expanded="${opened}" style="text-align:left">
            <div class="t">${S.cloImg?.[String(c.id)] ? `<img class="li-img" src="${S.cloImg[String(c.id)]}" alt="" width="28" height="28" loading="lazy">` : ""}<span class="item-number">#${String(c.id).padStart(3,"0")}</span><span class="n">${esc(cloName(c))}</span>${catTag(c.c)}${/* 첫 줄 태그는 장르 하나만(제제 2026-12-02) */ ""}${false?`<span class="tag blue">원함</span>`:shop?`<span class="tag amber">상점</span>`:""}</div>
            <div class="s"><span class="sspec">${[c.p,c.m,c.o].filter(Boolean).map(esc).join(" · ")}</span>${cloIcons(bdg)}</div>
          </button>

          ${c.site ? `<span class="rowvals" aria-hidden="true"><span>품질 ${c.site.q ?? "-"}</span><span>인기 ${c.site.pop ?? "-"}</span><span>${c.site.price!=null ? Number(c.site.price).toLocaleString("ko-KR")+"G" : "-"}</span></span>` : ""}
          ${/* 넓은 화면(패드·PC)은 펼치지 않고 줄 끝에 동작만(제제 2026-12-02). 휴대폰은 펼침 */ (() => { const on = (S.cloStar || []).includes(c.id); const pt = pin.top.includes(c.id), pb = pin.bot.includes(c.id); return `<span class="row-acts"><span class="clopin">${(() => { const sn = pin.step.find(v => v.i === c.id)?.n || 0; const B = (act, on, lb, ic) => `<button type="button" class="${on ? "on" : ""}" ${act} aria-pressed="${!!on}" aria-label="${lb}" title="${lb}">${ic}</button>`;
            return B(`data-clostep="${c.id}|-1"`, sn < 0, "한 칸 위로", PIN_IC.up) + B(`data-clopin="${c.id}|top"`, pt, pt ? "맨 위 고정 풀기" : "맨 위로", PIN_IC.top) + B(`data-clostep="${c.id}|1"`, sn > 0, "한 칸 아래로", PIN_IC.dn) + B(`data-clopin="${c.id}|bot"`, pb, pb ? "맨 아래 고정 풀기" : "맨 아래로", PIN_IC.bot); })()}</span><button type="button" class="dv-ic clostar ${on ? "on" : ""}" data-clostar="${c.id}" aria-pressed="${on}" aria-label="${on ? "즐겨찾기 빼기" : "즐겨찾기"}" title="즐겨찾기">${on ? "★" : "☆"}</button></span>`; })()}
          ${bdg.length ? `<button class="iconbtn row-chev" data-oclo="${c.id}" aria-label="자세히">${ICON.chev}</button>` : `<span class="row-chev-sp" aria-hidden="true"></span>`}
        </div>
        ${opened ? `<div class="detail item-detail dv-host clotags">${cloBadgeRows(bdg)}</div>` : ""}
      </div>`; }).join("") : `<div class="empty">${noOpt ? "옵션을 고르면 옷이 나와요" : "조건에 맞는 옷이 없어요"}</div>`}</div>
    ${rows.length>200?`<div class="empty" style="padding:12px">200벌까지 보여요. 검색으로 좁혀 주세요.</div>`:""}
    <div class="optcnt-sub">${cntBox}</div>
  </section>
  ${/* 랭크 안내는 목록 아래 따로(제제 2026-11-27). '다음에 만들 옷' 카드는 안 써서 없앰 */ rankStep ? `<section class="card rankcard"><div class="ranknext"><button type="button" class="rn-k" data-act="quick" data-q="rank" title="현재 랭크 고르기">${curRank()!=null?`현재 ${curRank()} · `:""}다음 랭크 ${gRank(rankStep.rank)} <span class="rn-tri" aria-hidden="true">▾</span></button><span class="rn-v">${/* 짧게(제제 2026-12-23): 직원 이름(장르) · 재료 · 옵션 + 그 랭크에 열리는 자격시험 장르 태그. 배틀 이름·스터디 이름은 뺌 */ (() => { const op = rkOpts(rankStep), rest = (rankStep.studyItems || []).filter(v => !rkOptRaw(rankStep).includes(v));
      const ex = examForecast().filter(x => x.r === gRank(rankStep.rank) && !examDone(x.g, x.lv));
      return `직원 <b>${esc(rankStep.char)}</b>(${esc(rankStep.genre)})${rest.length ? ` · 재료 <b>${rest.map(esc).join("·")}</b>` : ""}${op.length ? ` · 옵션 <b>${op.map(esc).join("·")}</b>` : ""}${ex.length ? ` <span class="rn-ex" title="이 랭크에서 볼 수 있게 되는 자격시험">${EXAM_IC}${examTags(ex)}</span>` : ""}`; })()}</span><span class="rn-h">'다음' 점선 칩이 다음에 열리는 것 · 모두 고르면 다음 단계</span></div>${/* 다음 랭크 조건(제제 2026-12-10): 사이트 랭크 표의 조건만 아래 줄에 */ rankStep.cond && rankStep.cond !== "—" ? `<button type="button" class="rn-cond rn-condbtn" data-act="rncond" aria-expanded="${!!S.rnCondAll}" title="누르면 전체 랭크 조건"><span class="rn-ck">랭크 ${gRank(rankStep.rank)} 조건</span>${rnCondChips(rankStep.cond)}<span class="rn-tri" aria-hidden="true">${S.rnCondAll ? "▴" : "▾"}</span></button>${S.rnCondAll ? `<div class="rn-all">${(DATA.rankPlan || []).filter(p => p.rank != null && p.cond && p.cond !== "—").sort((a, b) => a.rank - b.rank).map(p => { const k = gRank(p.rank), cur = k === curRank(); return `<div class="rn-ar ${cur ? "cur" : ""} ${curRank() != null && k < curRank() ? "past" : ""}"><span class="rn-ak">${k}${cur ? `<em>현재</em>` : ""}</span><span class="rn-av">${p.genre ? `<span class="rn-u">${esc(p.genre)}</span>` : ""}${rkOpts(p).map(o => `<span class="rn-u rn-ub">${esc(o)}</span>`).join("")}${rnCondChips(p.cond)}</span></div>`; }).join("")}</div>` : ""}` : ""}</section>` : ""}`;
}

/* 코디 요청 수정: 제목이 바뀐 경우(새 제목 저장) / 잘못된 정보(표시만, 노트 전용). coordfix/k{id} */
/* 요청 제목 = 사이트 조건 값(제제 2026-11-10: 노트 제목은 임의로 넣은 게 많아 사이트 기준으로). 지정 옷은 제목 아래 줄로 */
const cTitle = c => { const cd = (c.req?.conds || []).filter(x => !x.startsWith("지정 옷")).map(x => x.replace(/^[^:]+:\s*/, "")); return cd.length ? cd.join(" · ") : (S.cfix[c.id]?.title || c.r); };
const PARTS = [["t","상의"],["b","하의"],["o","아우터"],["a","액세서리"]];
/* 저장 키는 부위 앞에 p를 붙임(pt/pb/po/pa). t는 저장 시각이라 겹치면 안 됨 */
const PK = k => "p"+k;
const cPart = (c, k) => S.cfix[c.id]?.[PK(k)] ?? c[k];
const hasPartFix = c => PARTS.some(([k]) => S.cfix[c.id]?.[PK(k)]);
async function saveCfix(c, patch, logEntry){
  const rec = {...(S.cfix[c.id]||{}), ...patch, t:Date.now()};
  if (!rec.title) delete rec.title; if (!rec.wrong) delete rec.wrong; PARTS.forEach(([k]) => { if (!rec[PK(k)]) delete rec[PK(k)]; });
  const empty = !rec.title && !rec.wrong && !PARTS.some(([k]) => rec[PK(k)]);
  const next = {...S.cfix}; if (empty) delete next[c.id]; else next[c.id] = rec; S.cfix = next; render();
  if (!db) return;
  try{
    if (empty) await db.doc(`coordfix/k${c.id}`).delete(); else await writeSerial(`coordfix/k${c.id}`, rec);
    if (logEntry) await db.collection("log").add({...logEntry, id:c.id, name:coordName(c), t:Date.now(), by:"app"});
  }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
function coordFixBox(n, list){
  const pick = list.find(c => c.id===S.cfxPick[n]);
  const kind = pick ? S.cfxKind[n] : "";
  const fx = pick ? (S.cfix[pick.id]||{}) : {};
  const pk = pick ? (S.cfxPart[pick.id] || "t") : "t";
  const cloNames = [...new Set(DATA.clo.map(cloName))].sort((a,b)=>a.localeCompare(b,"ko"));
  return `<div class="edl cfxbox">
    <div class="edl-h"><span class="fl">수정</span><div class="opts mini">${list.map((c,i) => `<button type="button" class="opt num ${pick && pick.id===c.id?"on":""}" data-cfxn="${esc(n)}|${c.id}">${esc(c.ps || String(i+1))}</button>`).join("")}</div>
    ${pick ? `<div class="opts mini"><button type="button" class="opt ${kind==="title"?"on":""}" data-cfxk="${esc(n)}|title" aria-pressed="${kind==="title"}">제목</button><button type="button" class="opt ${kind==="part"?"on":""}" data-cfxk="${esc(n)}|part" aria-pressed="${kind==="part"}">옷</button><button type="button" class="opt wrong ${fx.wrong?"on":""}" data-cfxwrong="${pick.id}" aria-pressed="${!!fx.wrong}">${fx.wrong?"잘못된 정보 ✓":"잘못된 정보로 표시"}</button></div>` : ""}</div>
    ${pick && kind==="title" ? `<form class="inl" data-cfxform="${pick.id}"><input class="field" id="cfx-${pick.id}" value="${esc(S.optDraft["cfx-"+pick.id] ?? cTitle(pick))}" aria-label="새 제목"><button class="btn" type="submit">저장</button></form>${fx.title?`<div class="hint">원래 ${esc(pick.r)} · <button type="button" class="linkbtn" data-cfxreset="${pick.id}">원래대로</button></div>`:""}` : ""}
    ${pick && kind==="part" ? `<form class="inl" data-cfpform="${pick.id}"><select class="field kind" id="cfp-${pick.id}" aria-label="부위">${PARTS.map(([k,l]) => `<option value="${k}" ${k===pk?"selected":""}>${l}</option>`).join("")}</select><input class="field" id="cfv-${pick.id}" list="dl-clo" value="${esc(S.optDraft["cfv-"+pick.id] ?? cPart(pick,pk) ?? "")}" placeholder="옷 이름" aria-label="옷 이름"><datalist id="dl-clo">${cloNames.map(v => `<option value="${esc(v)}">`).join("")}</datalist><button class="btn" type="submit">저장</button></form><div class="hint">${fx[PK(pk)]?`원래 ${esc(pick[pk]||"-")} · 비우고 저장하면 원래대로`:"원래 값과 다르면 수정됨으로 표시돼요"}</div>` : ""}
  </div>`;
}
/* 손님 등장 순서(제제 2026-11-09): 정춘자(처음부터 있음) → 그 손님이 등장하는 옷(옷 "손님" 칸)이 옷 목록에서 앞선 순서 → 정보 없는 손님은 뒤 */
const GUEST_PLAY_ORDER = ["정춘자","유신사","임휘영","홍대한","고양인","신효승","구승당","매옥준","명동우","모열매","판일호","전미호","도가을","임성산","현대희","모대상","도찬배","원호연","제무령","마중현","백은태","영등호","원의상","고석준","노하나","남태운","우정진","무명순"];
function guestRank(){
  const m = new Map([["정춘자", -1], [curPerson("정춘자"), -1]]);
  DATA.clo.forEach((c, i) => { const g = String(optOf(c).guest || "").replace(/\s*\(.*\)\s*$/, "").trim(); if (!g) return;
    [g, curPerson(g)].forEach(k => { if (!m.has(k)) m.set(k, i); }); });
  return m;
}
/* 펼친 손님 칩을 다시 누르면 그 카드로 이동하고 테두리를 깜빡임 */
function coordJump(n){
  const el = [...document.querySelectorAll(".cocard")].find(x => x.dataset.coname === n); if (!el) return;
  el.scrollIntoView({behavior:"smooth", block:"start"});
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1700);
}
/* 사이트 요청 정보(전체 정보 xlsx, 2026-11-10): 요청 문장·조건은 위에, 맞는 옷은 펼쳐서.
   손님 요청은 제제가 통과한 옷(노트 기록)이 먼저, 그 아래에 사이트에서 조건에 맞는 옷 */
/* 사이트 추천 코디가 조건에 맞는 옷을 하나도 안 담고 있으면 '사이트 정보 이상'으로 보고 대체 추천(제제 2026-11-10).
   조건에 다 맞는 옷 중 종류별 한 벌(셋업 또는 상의+하의, 아우터, 액세서리), 만든 옷 → 통과한 옷 → 인기·품질 순 */
function recAlt(rq, mine = new Set()){
  const full = (rq?.full || []).filter(id => CLO_BY_ID.get(id));
  const recOk = !rq?.rec?.length || !full.length || rq.rec.some(id => full.includes(id));
  const alt = [];
  if (!recOk){
    const rank = id => { const x = CLO_BY_ID.get(id); return (cloMade(x) ? 1e7 : 0) + (mine.has(id) ? 1e6 : 0) + mqPop(x); };
    const bestK = k => full.filter(id => CLO_BY_ID.get(id)?.site?.kind === k).sort((a, b) => rank(b) - rank(a))[0];
    const su = bestK("셋업"), t = bestK("상의"), b = bestK("하의");
    if (su != null && (t == null || b == null || rank(su) >= rank(t))) alt.push(su); else { if (t != null) alt.push(t); if (b != null) alt.push(b); }
    ["아우터", "액세서리"].forEach(k => { const x = bestK(k); if (x != null) alt.push(x); });
  }
  return {recOk, alt};
}
const recAltNote = rq => `<p class="section-note alt-note">${ICON.warn}사이트 정보 이상: 사이트 추천 코디(${esc(rq.rec.map(id => { const x = CLO_BY_ID.get(id); return x ? cloName(x) : "#" + id; }).join(" + "))})가 조건에 안 맞아서, 조건에 다 맞는 옷으로 대신 골랐어요(만든 옷 → 통과한 옷 → 인기·품질 순).</p>`;
const RQ_KIND = [["상의","상의"],["셋업","셋업"],["하의","하의"],["아우터","아우터"],["액세서리","액세서리"]];
function reqMatchBlock(rq, key, c){
  if (!rq || !(rq.full.length || rq.part.length || rq.rec.length)) return "";
  const open = !!S.reqOpen?.[key], all = !!S.reqAll?.[key], mine = new Set(c ? Object.values(c.ids || {}).flat() : []);
  const nm = id => { const x = CLO_BY_ID.get(id); return x ? cloName(x) : `#${id}`; };
  const item = id => { const x = CLO_BY_ID.get(id), d = x && cloDone(x); return `<li class="${mine.has(id)?"mine":""}"><span class="inline-state ${d?"is-done":""}">${d?"✓":"○"}</span>${esc(nm(id))}</li>`; };
  const full = rq.full.filter(id => CLO_BY_ID.get(id));
  const doneN = full.filter(id => cloDone(CLO_BY_ID.get(id))).length;
  const groups = RQ_KIND.map(([k,l]) => [l, full.filter(id => CLO_BY_ID.get(id)?.site?.kind === k)]).filter(([,l]) => l.length);
  const {recOk, alt} = recAlt(rq, mine);
  const best = rq.part.length ? Math.max(...rq.part.map(x => x.k)) : 0;
  const part = rq.part.filter(x => x.k === best && CLO_BY_ID.get(x.id)).map(x => x.id);
  return `<div class="reqmatch">
    <button type="button" class="linkbtn reqmatch-btn" data-reqopen="${key}" aria-expanded="${open}">${open ? "추천 옷 접기 ▴" : `추천 옷 ${full.length}벌 · 만든 옷 ${doneN} ▾`}</button>
    ${open ? `<div class="reqmatch-body">
      ${rq.rec.length && recOk ? `<div class="reqmatch-g"><span class="k">사이트 추천 코디</span><ul class="btset-items">${rq.rec.map(item).join("")}</ul></div>` : ""}
      ${alt.length ? `<div class="reqmatch-g alt"><span class="k">대체 추천</span><ul class="btset-items">${alt.map(item).join("")}</ul>${recAltNote(rq)}</div>` : ""}
      ${groups.map(([l, ids]) => { const srt = ids.sort((a,b) => mine.has(b) - mine.has(a) || cloDone(CLO_BY_ID.get(b)) - cloDone(CLO_BY_ID.get(a))), cap = all ? srt : srt.slice(0, 12);
        return `<div class="reqmatch-g"><span class="k">${l} ${ids.length}${ids.length > 12 ? ` · 만든 옷 ${ids.filter(id => cloDone(CLO_BY_ID.get(id))).length}` : ""}</span><ul class="btset-items">${cap.map(item).join("")}</ul></div>`; }).join("")}
      ${!all && groups.some(([, ids]) => ids.length > 12) ? `<button type="button" class="linkbtn" data-reqall="${key}">나머지 ${groups.reduce((n, [, ids]) => n + Math.max(0, ids.length - 12), 0)}벌 더 보기</button>` : ""}
      ${!full.length && part.length ? `<div class="reqmatch-g"><span class="k">일부 일치(조건 ${best}개)</span><ul class="btset-items">${part.slice(0, 20).map(item).join("")}</ul></div>` : ""}
      <p class="section-note">조건에 모두 맞는 옷이에요(사이트 기준, 게임에서는 한 벌만 맞아도 될 수 있어요)${c ? ". 굵은 글씨는 내가 통과한 옷" : ""} · 출처: KairoHistory 요청 맞추기</p>
    </div>` : ""}
  </div>`;
}
function viewCoordReq(){
  const q = S.coordQ.trim();
  const cm = cloRenamed();
  const rows = DATA.coord.filter(c => !q || coordName(c).includes(q) || [c.r,cTitle(c),c.t,c.b,c.o,c.a,cPart(c,"t"),cPart(c,"b"),cPart(c,"o"),cPart(c,"a"),c.e,withClo(c.t,cm),withClo(c.b,cm),withClo(c.o,cm),withClo(c.a,cm)].some(v => String(v).includes(q)));
  const groups = {};
  rows.forEach(c => { const n = curPerson(c.pb); (groups[n] = groups[n] || []).push(c); });
  const cdone = n => S.coordDone.includes(n);
  /* 손님 순서(제제 2026-11-18): 9~11회차 클릭 기록에서 실제로 손님을 처음 연 순서의 평균. 목록에 없는 손님은 옷 순서 기준으로 뒤에 */
  const gr = guestRank(), rk = n => { const i = GUEST_PLAY_ORDER.indexOf(n) >= 0 ? GUEST_PLAY_ORDER.indexOf(n) : GUEST_PLAY_ORDER.indexOf(curPerson(n)); return i >= 0 ? i : 1000 + (gr.get(n) ?? 9999); };
  const byAppear = (a,b) => rk(a) - rk(b) || a.localeCompare(b, "ko");
  const names = Object.keys(groups).sort(byAppear);  // 완료한 손님도 제자리(제제 2026-11-19)
  const open = n => q ? true : S.coordOpen.includes(n);
  const allOpen = names.length && names.every(n => S.coordOpen.includes(n));
  /* 패드·폰(제제 2026-11-10): 요청을 한 줄(번호·제목·통과한 옷)로 접어 두고 눌러서 펼침. 넓은 화면은 그대로 다 펼침 */
  const compact = matchMedia("(max-width: 1199px)").matches;
  const head = c => `${c.ps?`<span class="request-stage">${esc(c.ps)}</span>`:""}<span class="request-title">${esc(cTitle(c))}</span>${(!c.req && S.cfix[c.id]?.title)||hasPartFix(c)?semTag("fix","직접 수정"):""}${S.cfix[c.id]?.wrong?semTag("wrong","잘못된 정보"):""}`;
  const body = c => `${c.e?`<p class="request-note">${esc(c.e)}</p>`:""}
    ${c.req?.text ? `<p class="req-text">“${esc(c.req.text.replace(/\s+/g, " "))}”</p>` : ""}
    ${(c.req?.conds || []).filter(x => x.startsWith("지정 옷")).map(x => `<p class="req-text">${esc(x.replace(/\s*\(#\d+\)/g, ""))}</p>`).join("")}
    ${factRows(PARTS.map(([k,l]) => [l,withClo(cPart(c,k),cm)]))}
    ${reqMatchBlock(c.req, `c${c.id}`, c)}`;
  const entry = (c, full) => { if (full || !compact || q) return `<article class="coord sub request-entry">
    <div class="request-heading"><h3>${head(c)}</h3></div>
    ${body(c)}
  </article>`;
    const op = !!S.reqX?.[c.id], sum = PARTS.map(([k]) => withClo(cPart(c,k),cm)).filter(Boolean).join(" · ");
    return `<article class="coord sub request-entry compact ${op?"open":""}">
    <div class="request-heading"><button type="button" class="reqrow" data-reqx="${c.id}" aria-expanded="${op}"><span class="reqrow-t">${head(c)}</span>${sum && !op ? `<span class="reqrow-s">${esc(sum)}</span>` : ""}<span class="reqrow-c" aria-hidden="true">${op ? "▴" : "▾"}</span></button></div>
    ${op ? body(c) : ""}
  </article>`; };
  const all = Object.keys(groups).sort(byAppear);
  const shownCards = q ? names : names.filter(n => S.coordOpen.includes(n));
  const card = n => { const dn = cdone(n), fo = !!S.coordFixOpen[n]; return `<div class="fccard cocard ${dn?"cdone":""}" data-coname="${esc(n)}">
    <div class="fc-h"><b class="fc-n">${esc(n)}</b>
      <span class="fc-c">${groups[n].length}건</span>
      <span class="fc-gap" aria-hidden="true"></span>
      ${coDoneBtn(n, groups[n].length)}
      <button class="iconbtn" data-coordp="${esc(n)}" aria-label="닫기">${ICON.x}</button></div>
    <div class="request-grid">${groups[n].map(c => entry(c)).join("")}</div>${!hybrid() && fo ? coordFixBox(n, groups[n]) : ""}
  </div>`; };
  return `<section class="card customer-catalog">
    <div class="tools toolsgap"><input class="search" id="coordQ" placeholder="인물, 요청, 옷 이름 검색" value="${esc(q)}" aria-label="코디 검색"></div>
    <div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">손님</span><span class="hint">${all.length}명 · 완료 ${all.filter(cdone).length}명</span></span>
      <span class="fh-act">${S.coordOpen.length?`<button class="chip sm ${S.coordUnsel?"on":""}" data-act="coord-unsel" aria-pressed="${!!S.coordUnsel}" title="켜고 손님을 누르면 그 손님만 닫혀요">${S.coordUnsel?"선택 해제 끝":"선택 해제"}</button><button class="chip sm" data-act="coord-close">전체 해제</button>`:""}<button class="chip sm ${S.coordHideDone?"on":""}" data-act="coord-hidedone" aria-pressed="${!!S.coordHideDone}">완료 숨기기</button></span></div>
    <div class="chips cfoldchips cochips">${all.filter(n => !S.coordHideDone || !cdone(n) || S.coordOpen.includes(n)).map(n => `<button class="chip ${S.coordOpen.includes(n)?"on":""} ${cdone(n)?"done":""}" data-cochip="${esc(n)}" aria-pressed="${S.coordOpen.includes(n)}">${cdone(n)?ICON.ok:""}${esc(n)}${!cdone(n) && S.coordStep?.[n] ? ` <small class="co-st">${S.coordStep[n]}/${(groups[n] || []).length}</small>` : ""}${S.coordUnsel && S.coordOpen.includes(n)?` <span class="cox" aria-hidden="true">×</span>`:""}</button>`).join("") || `<span class="hint">검색 결과가 없어요</span>`}</div>

  </section>
  ${q ? (shownCards.length ? `<div class="cogrid">${shownCards.map(card).join("")}</div>` : `<section class="card"><div class="empty">검색 결과가 없어요</div></section>`)
      : (S.coModal && groups[S.coModal] ? coModal(S.coModal) : "")}`;
  /* 손님 요청 팝업(제제 2026-11-19): 아이폰에서 다른 앱에 갔다 오면 맨 위로 가던 문제 → 목록은 그대로 두고 가운데 창으로.
     [선택 취소] = 칩 선택도 풀고 닫기, [최종 완료] = 완료 표시(창 닫힘), [×] = 선택은 남기고 닫기. 열린 창은 기기에 기억해 다시 열려도 그대로 */
  function coModal(n){ const dn = cdone(n);
    return `<div class="comodal-back" data-comodal-back="1"><div class="comodal" role="dialog" aria-modal="true" aria-label="${esc(n)} 요청">
      <div class="comodal-h"><b class="fc-n">${esc(n)}</b><span class="fc-c">${groups[n].length}건${dn ? " · 완료" : ""}</span><span class="fc-gap" aria-hidden="true"></span>
        <button type="button" class="chip sm" data-act="comodal-unsel">선택 취소</button>
        ${coDoneBtn(n, groups[n].length)}
        <button type="button" class="iconbtn" data-act="comodal-x" aria-label="창 닫기">${ICON.x}</button></div>
      ${(() => { /* 완료한 요청은 아래로(제제 2026-11-24): 완료는 ①부터 순서대로 쌓인다고 보고, 앞의 N개를 흐리게 아래로 */
        const L = groups[n], st = dn ? L.length : Math.min(S.coordStep?.[n] || 0, L.length);
        needCloImg();
        const todo = L.slice(st).map(c => imgifyDD(entry(c, true))), got = L.slice(0, st).map(c => imgifyDD(entry(c, true)).replace('class="coord sub request-entry', 'class="coord sub request-entry req-got'));
        /* 지금 할 요청(맨 앞) 뒤에 '예정 N' 구분(제제 2026-11-27) */
        return `<div class="comodal-b"><div class="request-grid">${todo[0] || ""}${todo.length > 1 ? `<div class="req-got-h">예정 ${todo.length - 1}</div>${todo.slice(1).join("")}` : ""}${got.length ? `<div class="req-got-h">완료한 요청 ${got.length}</div>${got.join("")}` : ""}</div></div>`; })()}
    </div></div>`; }
}

/* ---------- 코디 탭: [손님 요청 | 코디 세트] ---------- */
/* 코디 요청 하나씩 완료(제제 2026-11-24): 버튼을 누를 때마다 완료 1/4 → 2/4 → 3/4, 마지막 하나는 '최종 완료'. 회차별 runs/rN/misc/coord.step */
function coDoneBtn(n, len){
  const dn = (S.coordDone || []).includes(n), st = Math.min(S.coordStep?.[n] || 0, Math.max(0, len - 1));
  if (dn) return `<button type="button" class="chip sm codone on" data-cdone="${esc(n)}" aria-pressed="true" aria-label="${esc(n)} 완료 취소">${ICON.ok}완료됨</button>`;
  if (len <= 1 || st >= len - 1) return `<button type="button" class="chip sm codone" data-cdone="${esc(n)}" aria-pressed="false" aria-label="${esc(n)} 최종 완료">${ICON.ok}최종 완료</button>`;
  return `<button type="button" class="chip sm codone costep" data-cstep="${esc(n)}" aria-label="${esc(n)} 요청 하나 완료(지금 ${st}/${len})">${ICON.ok}완료 <b>${st}/${len}</b></button>`;
}
function saveCoord(){ if (db) writeSerial(`${RUN}/misc/coord`, {list:S.coordDone, step:S.coordStep || {}}).catch(()=>{}); }
function viewCoord(){
  const subs = [["req","손님 요청"],["set","코디 세트"],["mq","마네킹"]];
  return `<section class="card subnav"><div class="seg wide">${subs.map(([k,l]) => `<button class="${S.coordSub===k?"on":""}" data-csub="${k}" aria-pressed="${S.coordSub===k}">${l}</button>`).join("")}</div></section>
  ${S.coordSub==="set" ? viewSets() : S.coordSub==="mq" ? viewMannequin() : viewCoordReq()}`;
}
/* 코디 세트(사이트 207개 중 2파츠 이상 유효 세트): 구성 옷을 다 만들면 완성.
   세트 상태 = 노트에 있는 구성 옷의 완료 체크로 계산(따로 저장하지 않음). 노트에 없는 옷은 회색 표시, 계산에서는 남은 옷으로 셈 */
const SET_GENRES = ["내추럴","쿨","큐트","성숙","레트로","하드","서브컬쳐"];
const CLO_BY_ID = new Map(DATA.clo.map(c => [c.id, c]));
/* 코디 세트·마네킹에서 '있는 옷'(제제 2026-11-25): 체크하는 옷은 완료 체크, 일반 옷은 장르·옷본·재료·옵션이 의류 필터에서 전부 골라져 있으면 만든 걸로 */
const recipeOwned = c => { const has = (v, L) => !v || v === "없음" || v === "???" || (L || []).includes(v);
  return (S.cloCat || []).includes(c.c) && has(c.p, S.cloPat) && has(c.m, S.cloMat) && has(c.o, S.cloOpt); };
/* 일반 옷은 옵션 옷을 먼저 만든 뒤에 만든다(제제 2026-11-26): 장르~옵션이 열린 체크 대상 옷(옵션·전투·코디 추천 옷)을 전부 완료해야
   열린 일반 옷을 만든 걸로 본다. 필요한 옵션 '만들 옷'에 골라 둔 일반 옷은 아직 안 만든 것(목록에서 빼면 만든 것) */
let _optAll = null;
/* 특수옵션 옷은 빼고 셈(제제 2026-11-26): 특수옵션을 의류 필터에서 골라 두면 안 만든 특수옵션 옷 때문에 일반 옷이 전부 회색이 되던 것 */
const optLeft = () => DATA.clo.filter(c => tracked(c) && !isSp(c) && !isAcc(c) && recipeOwned(c) && !cloDone(c));
const optAllDone = () => _optAll ?? (_optAll = !optLeft().length);
/* 예전 판정(일반 옷은 조건이 다 열리면 만든 걸로) → 12-02부터 모든 옷을 직접 체크하므로 완료 체크만 봄. 예전 판정은 옮기기용으로 남김 */
const cloHaveInfer = c => !!c && (cloDone(c) || (!tracked(c) && recipeOwned(c) && optAllDone() && !(S.optPicks || []).includes(c.id)));
const cloHave = c => !!c && cloDone(c);
if (window.__mockDb) window.__fmsDbg = { inferIds: () => DATA.clo.filter(c => !cloDone(c) && cloHaveInfer(c)).map(c => c.id), sel: () => curSel() };
function setInfo(s){
  const items = (s.clothes || []).map((id, i) => ({ id, c: CLO_BY_ID.get(id) || null, name: s.names?.[i] }));
  const done = items.filter(x => x.c && cloHave(x.c)).length;
  return { s, items, done, total: items.length, left: items.length - done };
}
/* 코디 세트 이름(제제 2026-12-10): 세트·전투 세트에 내 이름을 붙임. names/all 의 sets {"세트 id": 이름}(전투 세트는 "b번호") */
/* 다른 화면에서도 내 이름으로(제제 2026-12-10): 이름이 있으면 이름, 없으면 "세트 N"·"전투 N" */
const setLb = id => setNm(id) || `세트 ${id}`, btLb = n => setNm(`b${n}`) || `전투 ${n}`;
const setNm = id => (S.names.sets || {})[String(id)] || "";
function setRenSave(id, v){ const m = {...(S.names.sets || {})}; v = String(v || "").trim().slice(0, 30); if (v) m[String(id)] = v; else delete m[String(id)];
  S.setRen = null; toast(v ? `이름을 ${v}(으)로 바꿨어요` : "이름을 지웠어요");
  saveNames({sets: m}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
document.addEventListener("keydown", e => { const el = e.target; if (!el.dataset?.setrenin) return; if (e.key === "Enter"){ e.preventDefault(); setRenSave(el.dataset.setrenin, el.value); } else if (e.key === "Escape"){ S.setRen = null; render(); } });
/* 세트 카드 머리의 이름 칸: 보통은 [이름(없으면 세트 N)] + 연필, 고치는 중이면 입력칸 + 저장·취소 */
function setTitle(id, base){ const nm = setNm(id);
  if (String(S.setRen) === String(id)) return `<span class="setren"><input class="setren-in" data-setrenin="${id}" value="${esc(nm)}" placeholder="${esc(base)}" maxlength="30" aria-label="${esc(base)} 이름" enterkeyhint="done"><button type="button" class="chip sm on" data-setrenok="${id}">저장</button><button type="button" class="chip sm" data-act="setrenno">취소</button></span>`;
  return `<b class="fc-n">${esc(nm || base)}</b>${nm ? `<small class="setbase">${esc(base)}</small>` : ""}<button type="button" class="iconbtn setren-btn" data-setren="${id}" aria-label="${esc(base)} 이름 고치기" title="이름 고치기">${ICON.pen}</button>`; }
function viewSets(){
  const q = S.setQ.trim();
  const all = (DATA.sets || []).filter(s => s.valid).map(setInfo);
  const stOn = x => (S.setStar || []).includes(x.s.id) ? 1 : 0;
  const SUBS = [...new Set(DATA.clo.map(c => c.c))], subRank = x => { const i = SUBS.indexOf(x.s.sub); return i < 0 ? 99 : i; };
  const fs = { "전체": () => true, "1벌 남음": x => x.left===1, "완성": x => x.left===0, "미완성": x => x.left>0 };
  const inG = x => S.setG==="전체" || x.s.genre===S.setG;
  const hit = x => !q || [setNm(x.s.id), x.s.sub, x.s.genre, ...x.items.map(it => it.c ? cloName(it.c) : it.name)].some(v => String(v||"").includes(q));
  /* 기본은 즐겨찾기(★)한 세트만, [전체]에서 별을 붙임(제제 2026-12-02) */
  /* 보기 [★ 즐겨찾기 | 전체 세트 | ⚔ 전투 세트](제제 2026-12-02). 전투 세트 = 즐겨찾기 옷으로 직접 만든 세트(ui/btsets) */
  const view = ["fav","all","bt"].includes(S.setView) ? S.setView : (S.setAll ? "all" : "fav");
  const favOnly = view === "fav";
  const BT = (S.btSets || []).map(b => ({...setInfo({id:`b${b.n}`, clothes:b.clothes, genre:SUB_GENRE[String(b.g).replace(/\s/g,"")] || "", sub:b.g}), bn:b.n}));
  const rows = (view === "bt" ? BT : all).filter(x => (!favOnly || stOn(x)) && inG(x) && (fs[S.setF] || fs["전체"])(x) && hit(x))
    /* 별 붙인 세트가 맨 위(제제 2026-12-02) */
    /* 묶음·즐겨찾기 순서는 의류 장르 순서(세부 장르)와 같게(제제 2026-12-02) */
    .sort((a,b) => (stOn(b) - stOn(a)) || (subRank(a) - subRank(b)) || (a.left===0) - (b.left===0) || a.left - b.left || b.done - a.done || a.s.id - b.s.id);
  const nDone = all.filter(x => !x.left).length, nOne = all.filter(x => x.left===1).length;
  const gChips = [["전체","전체", `${nDone}/${all.length}`], ...SET_GENRES.map(g => { const l = all.filter(x => x.s.genre===g); return [g, g, `${l.filter(x=>!x.left).length}/${l.length}`]; })];
  const groups = {};
  rows.forEach(x => { const k = view === "bt" ? "⚔ 전투 세트" : stOn(x) ? "★ 즐겨찾기" : `${x.s.genre} · ${x.s.sub}`; (groups[k] = groups[k] || []).push(x); });
  const pill = (x, it) => {
    const key = `${x.s.id}:${it.id}`, d = it.c && cloHave(it.c);
    if (!it.c) return `<span class="pill off" title="노트에 없는 옷">${esc(it.name || "#"+it.id)}</span>`;
    return `<button type="button" class="pill ${d?"must":""}" data-setpill="${key}" aria-expanded="${S.setOpen===key}">${d?"✓ ":""}${esc(cloName(it.c))}</button>`;
  };
  /* 옷 상세는 카드 안에 펼치지 않고 팝업으로(제제 2026-12-02). 바깥·× 누르면 닫힘, 완료 체크하면 닫힘 */
  const detail = (only) => { if (!S.setOpen) return ""; needCloImg(); const [sidS, cidS] = S.setOpen.split(":"), cid = +cidS; if (only && String(only.s.id) !== sidS) return "";
    const x = [...all, ...BT].find(v => String(v.s.id) === sidS), it = x?.items.find(v => v.id === cid); if (!it || !it.c) return "";
    const c = it.c, st = c.site || {}, d = cloDone(c);
    const facts = [["옷본", c.p], ["재료", c.m], ["옵션", c.o], ["계절", c.s], ["품질", st.q], ["인기", st.pop], ["가격", st.price], ["Tier", st.tier]].filter(([,v]) => v!=null && v!=="");
    /* 팝업 대신 카드 안에 펼침(제제 2026-12-02 다시): 그림·이름·완료 버튼 한 줄 + 정보 두 칸씩 */
    return `<div class="setinl"><div class="setinl-h">${cloImgTag(c)}<span class="setpop-t"><b>${esc(cloName(c))}</b><small>${esc(c.c || "")}</small></span><span class="fc-gap" aria-hidden="true"></span>
        <button type="button" class="iconbtn" data-act="setpop-x" aria-label="접기">${ICON.x}</button></div>
      <dl class="setpop-facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(typeof v === "number" ? nf0(v) : v)}</dd>`).join("")}</dl></div>`; };
  const card = x => `<div class="fccard setcard ${x.left?"":"cdone"} ${S.setFocus===x.s.id?"focus":""}" id="set-${x.s.id}">
    <div class="fc-h">${S.setG === "전체" && stOn(x) ? `<span class="setg">${typeTag(x.s.genre)}${catTag(x.s.sub)}</span>` : ""}${setTitle(x.s.id, `세트 ${x.s.id}`)}${(() => { const on = (S.setStar || []).includes(x.s.id); return `<button type="button" class="setstar ${on ? "on" : ""}" data-setstar="${x.s.id}" aria-pressed="${on}" aria-label="세트 ${x.s.id} ${on ? "별 빼기" : "별 붙이기(코디 추천에 넣기)"}">${on ? "★" : "☆"}</button>`; })()}${x.left===1?semTag("part","1벌 남음"):""}${x.left===0?semTag("done","완성"):""}<span class="fc-c">${x.done}/${x.total}</span></div>
    <div class="pills">${x.items.map(it => pill(x, it)).join("")}</div>${detail(x)}${S.setAsk === x.s.id ? `<div class="setask"><span>옷도 각각 즐겨찾기할까요?</span><button type="button" class="chip sm on" data-setask="${x.s.id}|1">예</button><button type="button" class="chip sm" data-setask="${x.s.id}|0">아니요</button></div>` : ""}</div>`;
  /* 전투 세트 카드: 장르 태그 + 전투 N + 붉은 별(지우기는 확인 한 번 더) */
  const bcard = x => `<div class="fccard setcard btset ${x.left?"":"cdone"}" id="set-${x.s.id}">
    <div class="fc-h"><span class="setg">${x.s.genre ? typeTag(x.s.genre) : ""}${catTag(x.s.sub)}</span>${setTitle(x.s.id, `전투 ${x.bn}`)}<span class="btstar" aria-hidden="true">★</span>${x.left===1?semTag("part","1벌 남음"):""}${x.left===0?semTag("done","완성"):""}<span class="fc-c">${x.done}/${x.total}</span>
      ${S.btsDel === x.bn ? `<button type="button" class="chip sm danger" data-btsdel="${x.bn}|1">지우기</button><button type="button" class="chip sm" data-btsdel="${x.bn}|0">취소</button>` : `<button type="button" class="iconbtn btsx" data-btsdel="${x.bn}" aria-label="전투 ${x.bn} 지우기">${ICON.x}</button>`}</div>
    <div class="pills">${x.items.map(it => pill(x, it)).join("")}</div>${detail(x)}</div>`;
  /* 전투 세트 만들기: 1) 장르(의류 세부 장르) → 2) 그 장르 즐겨찾기 옷(코디 세트 별로 들어온 옷 포함) 고르기 → 3) 만들기 */
  const newBox = () => { if (!S.btsNew) return ""; needCloImg(); const g = S.btsG, pick = S.btsPick || [];
    const favs = g ? DATA.clo.filter(c => c.c === g && isFavKind(c)) : [];
    return `<div class="btsnew"><div class="btsnew-h"><b>전투 세트 만들기</b><span class="hint">1. 장르 → 2. 즐겨찾기 옷 고르기</span></div>
      <div class="chips">${SUBS.map(k => `<button type="button" class="chip sm ${g===k?"on":""}" data-btsg="${esc(k)}" aria-pressed="${g===k}">${esc(k)}</button>`).join("")}</div>
      ${g ? (favs.length ? `<div class="pills btspick">${favs.map(c => { const on = pick.includes(c.id); return `<button type="button" class="pill ${on?"need":""}" data-btspick="${c.id}" aria-pressed="${on}">${on?"✓ ":""}${cloImgTag(c)}${esc(cloName(c))}</button>`; }).join("")}</div>` : `<div class="hint" style="margin-top:8px">${esc(g)} 즐겨찾기 옷이 없어요 · 의류에서 옷 상세의 ☆를 눌러 추가해요</div>`) : ""}
      <div class="btsnew-a"><button type="button" class="chip sm on" data-act="btsmake" ${pick.length ? "" : "disabled"}>만들기${pick.length ? ` (${pick.length}벌)` : ""}</button><button type="button" class="chip sm" data-act="btsno">취소</button></div></div>`; };
  const keys = Object.keys(groups);
  return `<section class="card">
    <div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">코디 세트</span><span class="hint">${all.length}개 · 완성 ${nDone} · 1벌 남음 ${nOne}</span></span><span class="fh-act" style="gap:6px"><button type="button" class="chip sm ${S.btsNew?"on":""}" data-act="btsnew" aria-expanded="${!!S.btsNew}">＋ 전투 세트</button>${(S.setStar || []).length ? (S.starAsk
      ? `<span class="starclr"><button type="button" class="chip sm danger" data-act="starok">별 ${S.setStar.length}개 지우기</button><button type="button" class="chip sm" data-act="starno">취소</button></span>`
      : `<button type="button" class="chip sm" data-act="starclr">★ ${S.setStar.length} 초기화</button>`) : ""}</span></div>${newBox()}
    ${chips(gChips, S.setG, "setg")}
    <div class="tools toolsgap">${seg(["★ 즐겨찾기","전체 세트","⚔ 전투 세트"], view === "bt" ? "⚔ 전투 세트" : favOnly ? "★ 즐겨찾기" : "전체 세트", "setall")}${seg(["전체","1벌 남음","미완성","완성"], S.setF, "setf")}<input class="search" id="setQ" placeholder="옷 이름, 세부 장르 검색" value="${esc(q)}" aria-label="코디 세트 검색"></div>
    <div class="hint" style="margin-top:8px">구성 옷을 모두 완료하면 세트 완성 · 옷을 누르면 정보 · 출처: KairoHistory 코디 세트</div>
  </section>
  ${keys.length ? keys.map(k => `<section class="card"><div class="fhead rowhead"><span class="sublbl" style="margin:0">${esc(k)}</span><span class="hint">${groups[k].filter(x=>!x.left).length}/${groups[k].length}</span></div><div class="cardgrid">${groups[k].map(x => x.bn ? bcard(x) : card(x)).join("")}</div></section>`).join("")
    : `<section class="card"><div class="empty">${q?"검색 결과가 없어요":view === "bt" && !BT.length ? "전투 세트가 없어요 · 위 [＋ 전투 세트]로 즐겨찾기 옷을 묶어 만들어요" : favOnly && !(S.setStar || []).length ? "즐겨찾기한 세트가 없어요 · [전체 세트]에서 ☆를 눌러 추가해요" : "조건에 맞는 세트가 없어요"}</div></section>`}`;
}

/* ---------- 마네킹 플래너 (코디 탭 [마네킹]) ----------
   완료한 옷으로 마네킹 코디를 추천한다. 상의+하의 또는 셋업에 아우터·액세서리까지 넣는다(제제 결정).
   구매 확률은 사이트 빌더의 게임 식(AppData.MannequinPercent: 상의·셋업+하의만 봄)을 쓰고,
   손님이 좋아하는 색(+10/벌)은 손님마다 달라 뺀다. 아우터·액세서리는 확률 식에 없고 세트·장르·계절에만 쓴다.
   정렬: 반대 계절 옷 제외 → 마네킹 장르 옷 수 → 세트 완성 → 확률 → 장르 스타일 점수 → 인기+품질(사이트 값).
   저장: 지금 상태 runs/rN/ui/now {season, trend} · 마네킹 runs/rN/mannequins/m1..m5 {genre, season, outfit, t} · 칸 수 runs/rN/ui/mqcfg {n} */
const MQ_SEASONS = ["봄·가을","여름","겨울"];
const MQ_SLOTS = [["t","상의"],["b","하의"],["o","아우터"],["a","액세서리"]];
const MQ_KIND = {"상의":"t","셋업":"t","하의":"b","아우터":"o","액세서리":"a"};
const SUB_GENRE = (() => { const m = {}; DATA.clo.forEach(c => { if (c.site?.sub) m[c.site.sub.replace(/\s/g,"")] = c.site.genre; }); return m; })();
const MQ_COLORS = (() => { const n = {}; DATA.clo.forEach(c => (c.site?.cols||[]).forEach(x => { if (x !== "혼합색") n[x] = (n[x]||0) + 1; })); return Object.keys(n).sort((a,b) => n[b]-n[a]); })();
const MQ_PAIR = (() => { const m = new Map(); const put = (a, b, v) => { m.set(a+":"+b, v); m.set(b+":"+a, v); };
  DATA.clo.forEach(c => { (c.site?.goodIds||[]).forEach(x => put(c.id, x, 1)); (c.site?.badIds||[]).forEach(x => put(c.id, x, -1)); }); return m; })();
const mqPair = (a, b) => MQ_PAIR.get(a.id+":"+b.id) ?? 0;
const mqNow = () => ({season:"봄·가을", trend:"", ...(S.now||{})});
const TREND_HEX = {"검정":"#222","흰색":"#fff","파랑":"#3B82F6","빨강":"#E11D48","분홍":"#F9A8D4","갈색":"#92400E","초록":"#16A34A","보라":"#8B5CF6","주황":"#F97316","노랑":"#FACC15","회색":"#9CA3AF"};
const mqSeasonOf = m => m.season || mqNow().season;
/* 옷 계절과 목표 계절의 궁합(AppData.GetMatchSeason): 봄·가을 옷은 봄·가을에 +1, 여름·겨울 옷은 제 계절 +1 · 반대 계절 −1 */
const mqMatch = (c, now) => { const se = c.s; if (!MQ_SEASONS.includes(se)) return 0;
  if (se==="봄·가을") return now==="봄·가을" ? 1 : 0;
  if (se===now) return 1; return (now==="봄·가을" || now===se) ? 0 : -1; };
const mqStyle = (c, g) => Object.entries(c.site?.styles||{}).reduce((a,[k,v]) => a + (SUB_GENRE[k.replace(/\s/g,"")]===g ? v : 0), 0);
const mqPop = c => (c.site?.pop||0) + (c.site?.q||0);
const MQ_SETS = (DATA.sets||[]).filter(s => s.valid && (s.clothes||[]).every(id => CLO_BY_ID.get(id)));
const MQ_SETS_OF = (() => { const m = new Map(); MQ_SETS.forEach(s => s.clothes.forEach(id => m.set(id, [...(m.get(id)||[]), s]))); return m; })();
function mqEval(o, m){
  const now = mqSeasonOf(m), trend = mqNow().trend, g = m.genre;
  const pcs = MQ_SLOTS.map(([k]) => o[k]).filter(Boolean);
  const top = o.t, bot = o.b, base = [top, bot].filter(Boolean);
  const ms = base.reduce((a,c) => a + mqMatch(c, now), 0), hasSe = base.some(c => MQ_SEASONS.includes(c.s));
  const setup = top?.site?.kind==="셋업";
  const pair = setup ? 1 : (top && bot ? mqPair(top, bot) : 0);
  const trendN = trend ? base.reduce((a,c) => a + (c.site?.cols||[]).filter(x => x===trend).length, 0) : 0;
  const parts = [["계절", !hasSe ? 0 : ms>0 ? 30 : ms<0 ? -10 : 10], ["유행색", 20*trendN], ["셋업", setup ? 15 : 0], ["궁합", pair>=1 ? 10 : pair<0 ? -10 : 0]];
  const pct = Math.max(5, Math.min(95, parts.reduce((a,p) => a + p[1], 0)));
  const ids = new Set(pcs.map(c => c.id));
  const sets = [...new Set(pcs.flatMap(c => MQ_SETS_OF.get(c.id) || []))].filter(s => s.clothes.every(id => ids.has(id)));
  return { o, pcs, pct, parts, pair, setup, trendN, sets,
    gN: pcs.filter(c => c.site?.genre===g).length, style: pcs.reduce((a,c) => a + mqStyle(c, g), 0), pop: pcs.reduce((a,c) => a + mqPop(c), 0),
    bad: pcs.some(c => mqMatch(c, now) < 0), key: MQ_SLOTS.map(([k]) => o[k]?.id||"").join("-") };
}
const mqCmp = (a, b) => b.gN - a.gN || b.sets.length - a.sets.length || b.pct - a.pct || b.style - a.style || b.pop - a.pop;
let _mqCache = {};
function mqRank(m){
  const doneKey = DATA.clo.filter(cloDone).map(c => c.id).join(",");
  const ck = [m.genre, mqSeasonOf(m), mqNow().trend, doneKey].join("|");
  if (_mqCache[ck]) return _mqCache[ck];
  const now = mqSeasonOf(m), g = m.genre;
  const ok = c => cloDone(c) && mqMatch(c, now) >= 0;
  const by = {t:[], b:[], o:[], a:[]};
  DATA.clo.forEach(c => { const k = MQ_KIND[c.site?.kind]; if (k && ok(c)) by[k].push(c); });
  /* 바탕(상의+하의 / 셋업)을 먼저 고르고, 아우터·액세서리는 바탕마다 가장 좋은 것으로 채운다 */
  const bases = [];
  by.t.forEach(t => { if (t.site.kind==="셋업") bases.push({t}); else by.b.forEach(b => bases.push({t, b})); });
  const quick = o => mqEval(o, m);
  /* 바탕 2만여 개는 가벼운 점수(같은 정렬 순서를 숫자 하나로)로 먼저 120개만 남긴다 */
  const trend = mqNow().trend;
  const pre = c => ({g: c.site?.genre===g ? 1 : 0, se: MQ_SEASONS.includes(c.s), ms: mqMatch(c, now), tr: trend ? (c.site?.cols||[]).filter(x => x===trend).length : 0, st: mqStyle(c, g), pop: mqPop(c)});
  const P = new Map(); [...by.t, ...by.b].forEach(c => P.set(c.id, pre(c)));
  const score = o => { const a = P.get(o.t.id), b = o.b ? P.get(o.b.id) : null, setup = !o.b;
    const ms = a.ms + (b ? b.ms : 0), hasSe = a.se || (b && b.se);
    const pair = setup ? 1 : mqPair(o.t, o.b);
    const pct = Math.max(5, Math.min(95, (!hasSe ? 0 : ms>0 ? 30 : ms<0 ? -10 : 10) + 20*(a.tr + (b ? b.tr : 0)) + (setup ? 15 : 0) + (pair>=1 ? 10 : pair<0 ? -10 : 0)));
    const set2 = b && (MQ_SETS_OF.get(o.t.id)||[]).some(s => s.clothes.length===2 && s.clothes.includes(o.b.id)) ? 1 : 0;
    return (a.g + (b ? b.g : 0))*1e12 + set2*1e10 + pct*1e7 + (a.st + (b ? b.st : 0))*1e4 + a.pop + (b ? b.pop : 0); };
  const top = bases.map(o => [score(o), o]).sort((x, y) => y[0] - x[0]).slice(0, 120).map(x => x[1]);
  /* 구성 옷이 다 완료된 세트는 그 조합을 바탕으로 넣는다(빠진 칸은 채움) */
  MQ_SETS.forEach(s => { const o = {}; let fine = true;
    s.clothes.forEach(id => { const c = CLO_BY_ID.get(id), k = MQ_KIND[c.site?.kind]; if (!k || !ok(c) || o[k]) fine = false; else o[k] = c; });
    if (!fine) return;
    if (o.t?.site.kind==="셋업") delete o.b;
    if (!o.t && o.b) { const best = by.t.filter(t => t.site.kind!=="셋업").map(t => quick({...o, t})).sort(mqCmp)[0]; if (best) o.t = best.o.t; }
    if (o.t && o.t.site.kind!=="셋업" && !o.b) { const best = by.b.map(b => quick({...o, b})).sort(mqCmp)[0]; if (best) o.b = best.o.b; }
    if (o.t) top.push(o); });
  /* 아우터·액세서리 후보: 장르·스타일·인기로 앞선 12벌 + 바탕 옷과 같은 세트에 든 옷 */
  const indiv = c => (c.site?.genre===g ? 1e8 : 0) + mqStyle(c, g)*1e4 + mqPop(c);
  const head = {o: [...by.o].sort((x, y) => indiv(y) - indiv(x)).slice(0, 12), a: [...by.a].sort((x, y) => indiv(y) - indiv(x)).slice(0, 12)};
  const okSet = {o: new Set(by.o.map(c => c.id)), a: new Set(by.a.map(c => c.id))};
  const cands = (o, k) => { const ex = []; MQ_SLOTS.forEach(([j]) => { if (o[j]) (MQ_SETS_OF.get(o[j].id)||[]).forEach(st => st.clothes.forEach(id => { if (okSet[k].has(id)) ex.push(CLO_BY_ID.get(id)); })); });
    return [...new Set([...head[k], ...ex])]; };
  const fill = (o, k) => { if (o[k]) return o; const best = cands(o, k).map(c => quick({...o, [k]:c})).sort(mqCmp)[0]; return best ? best.o : o; };
  const seen = new Set(), out = [];
  top.map(o => fill(fill(o, "o"), "a")).map(quick).sort(mqCmp).forEach(x => { if (!seen.has(x.key)){ seen.add(x.key); out.push(x); } });
  if (Object.keys(_mqCache).length > 20) _mqCache = {};
  return (_mqCache[ck] = out);
}
const mqN = () => Math.max(1, Math.min(5, +(S.mqCfg?.n) || 5));
const mqOf = i => ({genre: LAY_G[i % LAY_G.length], season: "", outfit: null, ...(S.mq?.[i+1]||{})});
const mqOutfit = m => { const o = {}; if (!m.outfit) return null; for (const [k] of MQ_SLOTS) { const id = m.outfit[k]; if (id != null){ const c = CLO_BY_ID.get(id); if (c) o[k] = c; } } return o; };
const mqUsedElse = i => { const s = new Set(); for (let j = 0; j < mqN(); j++) if (j !== i) Object.values(mqOf(j).outfit||{}).forEach(id => s.add(id)); return s; };
function mqSave(i, patch){ const cur = mqOf(i), next = {...cur, ...patch, t:Date.now()}; S.mq = {...(S.mq||{}), [i+1]: next}; render();
  if (db) writeSerial(`${RUN}/mannequins/m${i+1}`, next).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
function mqNowSave(patch){ S.now = {...mqNow(), ...patch, t:Date.now()}; render();
  if (db) writeSerial(`${RUN}/ui/now`, S.now).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
function mqTags(x, m){
  const now = mqSeasonOf(m), t = [];
  const sv = x.parts[0][1]; t.push(`<span class="tag ${sv>=30?"mq-ok":sv<0?"mq-ng":""}" title="상의·하의 기준">상하 계절 ${sv>=30?"✓":sv<0?"✕":"보통"}</span>`);
  if (x.setup) t.push(`<span class="tag mq-ok">셋업</span>`);
  else if (x.o.t && x.o.b && x.pair) t.push(`<span class="tag ${x.pair>0?"mq-ok":"mq-ng"}">궁합 ${x.pair>0?"+1":"−1"}</span>`);
  if (x.trendN) t.push(`<span class="tag mq-ok">유행색 ${x.trendN}</span>`);
  x.sets.forEach(s => t.push(semTag("done", `${esc(setLb(s.id))} 완성`)));
  t.push(`<span class="tag">${esc(layGName(m.genre))} ${x.gN}/${x.pcs.length}벌</span>`);
  if (x.pcs.some(c => mqMatch(c, now) < 0)) t.push(`<span class="tag mq-ng">반대 계절 옷</span>`);
  return t.join("");
}
const mqPcs = (x, used) => MQ_SLOTS.map(([k,l]) => x.o[k] ? `<span class="mq-pc ${used?.has(x.o[k].id)?"dim":""}"><small>${x.o[k].site?.kind==="셋업"?"셋업":l}</small>${esc(cloName(x.o[k]))}</span>` : "").join("");
const catTagG = g => `<span class="tag cat" style="--c:${TYPE_COLOR[g]||"#6B7280"}">${esc(layGName(g))}</span>`;
/* ---------- 마네킹 세트(제제 2026-11-10) ----------
   마네킹 하나 = 봄·가을·여름·겨울 세 계절 풀세트(상의+하의 또는 셋업, 아우터, 액세서리). 세 계절끼리 옷이 겹치지 않음.
   장르마다 10개, 옷은 전부 그 장르의 완료한 옷. 다른 마네킹끼리는 겹쳐도 되지만 덜 쓴 옷을 먼저 고름.
   계절에 맞는 옷(그 계절 > 봄·가을) > 판매 점수 평균(full_sales, 추정) > 확률 식 순으로 고름.
   저장: 만든 마네킹만 runs/rN/mannequins/g{장르 순번}k{0~9} {built, genre, outfits:{sa|su|wi:{t,b,o,a}}, t} → 만든 것은 조합 고정 */
/* 마네킹: 제제 시트 추천(장르마다 15개, 2026-11-26)이 있으면 그것을 쓴다. 만듦 체크는 새 키(r)로 저장해서 예전 체크(g)는 다 비워짐 */
const MQ_PER = (DATA.mqRecs || []).length ? 15 : 10, MQ_SK = [["sa","봄·가을"],["su","여름"],["wi","겨울"]];
const mqBKey = (gi, k) => `r${gi}k${k}`;
const mqBuiltOf = (gi, k) => { const v = S.mqBuilt?.[mqBKey(gi, k)]; return v && v.built ? v : null; };
const mqBuiltIds = () => { const s = new Set(); Object.values(S.mqBuilt || {}).forEach(v => { if (v?.built) Object.values(v.outfits || {}).forEach(o => Object.values(o || {}).forEach(id => s.add(id))); }); return s; };
let _mqPlanCache = {};
function mqPlan(gi){
  const g = LAY_G[gi];
  const recs = (DATA.mqRecs || []).filter(r => r.genre === g).sort((a, b) => a.k - b.k);
  if (recs.length){
    const list = recs.map(r => { const b = mqBuiltOf(gi, r.k); return { k: r.k, outfits: r.outfits, built: !!b, rec: r }; });
    const pool = new Set(); recs.forEach(r => Object.values(r.outfits).forEach(o => Object.values(o).forEach(id => pool.add(id))));
    return { g, gi, list, reason: "", poolN: pool.size, builtN: list.filter(m => m.built).length, okN: list.length };
  }
  /* 만든 옷만이 아니라 그 장르 옷 전부로 짠다(제제 2026-11-19): 체크할 옷을 미리 알 수 있게. 체크해도 구성이 바뀌지 않게 완료 여부는 점수에 안 넣음 */
  const doneKey = JSON.stringify(S.mqBuilt || {});
  const ck = gi + "|" + doneKey; if (_mqPlanCache[ck]) return _mqPlanCache[ck];
  const pool = DATA.clo.filter(c => c.site?.genre === g && MQ_KIND[c.site?.kind]);
  const U = new Map(), use = id => U.set(id, (U.get(id) || 0) + 1);
  const ok = (c, se) => mqMatch(c, se) >= 0;
  const cs = (c, sk, se) => -10000 * (U.get(c.id) || 0) + (c.s === se ? 100 : 0) + (c.site?.sales?.[sk] || 0) * 0.2 + mqPop(c) * 0.01;
  const by = (k, se) => pool.filter(c => MQ_KIND[c.site.kind] === k && ok(c, se));
  /* 한 계절 후보: 바탕 점수 순 상위 30개. 아우터·액세서리는 고를 때 붙임 */
  /* 바탕 조합과 확률은 마네킹마다 같아서 한 번만 만든다(확률 = 계절·셋업·상하 궁합, 유행색 제외) */
  const BASE = Object.fromEntries(MQ_SK.map(([sk, se]) => { const t = by("t", se), b = by("b", se), out = [];
    const pct = o => { const base = [o.t, o.b].filter(Boolean), ms = base.reduce((a, c) => a + mqMatch(c, se), 0), setup = !o.b, pair = setup ? 1 : mqPair(o.t, o.b);
      return Math.max(5, Math.min(95, (ms > 0 ? 30 : ms < 0 ? -10 : 10) + (setup ? 15 : 0) + (pair >= 1 ? 10 : pair < 0 ? -10 : 0))); };
    t.forEach(x => { if (x.site.kind === "셋업") out.push({t:x}); else b.forEach(y => out.push({t:x, b:y})); });
    out.forEach(o => { o.p = pct(o) * 2; }); return [sk, out]; }));
  const bases = (sk, se) => BASE[sk].map(o => [o.p + cs(o.t, sk, se) + (o.b ? cs(o.b, sk, se) : 0), o]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  const bestOf = (k, sk, se, X) => by(k, se).filter(c => !X.has(c.id)).sort((x, y) => cs(y, sk, se) - cs(x, sk, se))[0];
  function one(){
    const B = Object.fromEntries(MQ_SK.map(([sk, se]) => [sk, bases(sk, se)]));
    const order = [...MQ_SK].sort((a, b) => B[a[0]].length - B[b[0]].length);
    const res = {}, X = new Set();
    const dfs = n => { if (n === order.length) return true; const [sk, se] = order[n];
      for (const o of B[sk].filter(o => !X.has(o.t.id) && !(o.b && X.has(o.b.id))).slice(0, 30)){
        const add = [o.t, o.b].filter(Boolean); add.forEach(c => X.add(c.id));
        const oo = bestOf("o", sk, se, X); if (oo) X.add(oo.id);
        const aa = oo && bestOf("a", sk, se, X); if (aa) X.add(aa.id);
        if (oo && aa){ res[sk] = {t:o.t.id, ...(o.b ? {b:o.b.id} : {}), o:oo.id, a:aa.id}; if (dfs(n + 1)) return true; }
        [...add, oo, aa].filter(Boolean).forEach(c => X.delete(c.id));
      }
      return false; };
    return dfs(0) ? res : null;
  }
  const list = []; let fail = null;
  for (let k = 0; k < MQ_PER; k++){ const b = mqBuiltOf(gi, k); if (b) Object.values(b.outfits || {}).forEach(o => Object.values(o).forEach(use)); }
  for (let k = 0; k < MQ_PER; k++){
    const b = mqBuiltOf(gi, k);
    if (b){ list.push({k, outfits:b.outfits, built:true}); continue; }
    const r = fail ? null : one();
    if (!r){ fail = fail || true; list.push({k, outfits:null}); continue; }
    Object.values(r).forEach(o => Object.values(o).forEach(use)); list.push({k, outfits:r});
  }
  /* 못 만들 때 이유: 계절마다 쓸 수 있는 옷 수 → 없는 칸, 아우터·액세서리 3벌 미만 */
  let reason = "";
  if (list.some(m => !m.outfits)){
    const miss = [];
    MQ_SK.forEach(([, se]) => { const t = by("t", se), b = by("b", se), su = t.filter(c => c.site.kind === "셋업");
      if (!su.length && (!t.length || !b.length)) miss.push(`${se} ${!t.length ? "상의" : "하의"}`);
      if (!by("o", se).length) miss.push(`${se} 아우터`); if (!by("a", se).length) miss.push(`${se} 액세서리`); });
    const no = new Set(pool.filter(c => MQ_KIND[c.site.kind] === "o").map(c => c.id)).size, na = pool.filter(c => MQ_KIND[c.site.kind] === "a").length;
    reason = miss.length ? `없음: ${miss.join(", ")}` : no < 3 ? `아우터 3벌 필요(지금 ${no}벌)` : na < 3 ? `액세서리 3벌 필요(지금 ${na}벌)` : "세 계절을 겹치지 않게 채울 옷이 모자라요";
  }
  if (Object.keys(_mqPlanCache).length > 30) _mqPlanCache = {};
  return (_mqPlanCache[ck] = {g, gi, list, reason, poolN: pool.length, builtN: list.filter(m => m.built).length, okN: list.filter(m => m.outfits).length});
}
async function mqToggleBuilt(gi, k){
  const p = mqPlan(gi), m = p.list[k]; if (!m || !m.outfits) return;
  const key = mqBKey(gi, k), on = !m.built;
  const rec = on ? {built:true, genre:p.g, outfits:m.outfits, t:Date.now(), by:"app"} : {built:false, t:Date.now(), by:"app"};
  S.mqBuilt = {...(S.mqBuilt || {}), [key]: rec}; render();
  toast(on ? `${layGName(p.g)} ${k+1} 만듦` : `${layGName(p.g)} ${k+1} 만듦 취소`);
  if (db) try{ await writeSerial(`${RUN}/mannequins/${key}`, rec); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
function mqSetCard(p, m){
  /* 회색 = 아직 안 됨(제제 2026-11-19): 옷은 완료 체크 전, 액세서리는 산 걸 직접 눌러 표시(${RUN}/ui/mqacc) */
  const pcs = o => MQ_SLOTS.map(([k, l]) => { const c = o && o[k] != null ? CLO_BY_ID.get(o[k]) : null; if (!c) return "";
    const lab = `${cloImgTag(c)}<span class="mq-t"><small>${c.site?.kind==="셋업"?"셋업":l}</small>${esc(cloName(c))}</span>`;
    if (k === "a"){ const own = (S.mqAcc || []).includes(c.id); return `<button type="button" class="mq-pc mq-acc ${own?"":"dim"}" data-mqacc="${c.id}" aria-pressed="${own}" title="${own?"샀음 · 누르면 취소":"누르면 산 걸로"}">${lab}</button>`; }
    return `<span class="mq-pc ${cloHave(c)?"":"dim"}">${lab}</span>`; }).join("");
  const st = mqState(m);
  return `<div class="fccard mqset ${st === "acc" ? "built acc" : st}">
    <div class="fc-h">${(() => { const nm = `${layGName(p.g)} ${m.k+1}`; return `<button type="button" class="fc-n mq-name" data-mqcopy="${esc(nm)}" title="눌러서 이름 복사">${esc(nm)}</button>`; })()}${/* 체크는 완성 가능·만듦 카드에만, 상태 뱃지 자체가 버튼(제제 2026-11-26: 누르는 범위 넓게) */
      m.built || mqReady(m) ? `<button type="button" class="mq-btn ${m.built ? "on" : ""} ${st === "acc" ? "acc" : ""}" data-mqbuilt="${p.gi}|${m.k}" aria-pressed="${!!m.built}" aria-label="마네킹 ${m.k+1} ${m.built ? "만듦 취소" : "만듦 체크"}${st === "acc" ? " · 액세서리 아직" : ""}">${st === "acc" ? `${ACC_IC}액세서리 추가` : `${ICON.ok}${m.built ? "만듦" : "완성 가능"}`}</button>`
      : `<span class="fc-c mq-st">${!m.outfits ? "못 만듦" : "옷 모자람"}</span>`}</div>
    ${m.outfits ? MQ_SK.map(([sk, se]) => `<div class="mqset-row"><span class="mqset-s">${se}${m.rec?.fav?.[sk] != null ? `<small class="mq-fav" title="호감 손님(72명 중)">호감 ${m.rec.fav[sk]}</small>` : ""}</span><div class="mq-pcs">${pcs(m.outfits[sk])}</div></div>`).join("") : `<div class="empty">${esc(p.reason)}</div>`}
  </div>`;
}
/* 고른 장르 마네킹에 들어가는 액세서리(사는 것)를 이름 버튼으로. 누르면 산 걸로(${RUN}/ui/mqacc, 카드 안 액세서리와 같은 값) (제제 2026-11-26) */
function mqAccRow(p){
  const n = new Map(); p.list.forEach(m => m.outfits && Object.values(m.outfits).forEach(o => { if (o?.a != null) n.set(o.a, (n.get(o.a) || 0) + 1); }));
  const ids = [...n.keys()].filter(id => CLO_BY_ID.has(id)).sort((a, b) => n.get(b) - n.get(a) || a - b);
  if (!ids.length) return "";
  const own = S.mqAcc || [];
  return `<div class="chips mq-accrow" aria-label="${esc(layGName(p.g))} 액세서리">${ids.map(id => { const on = own.includes(id);
    return `<button type="button" class="chip sm mq-accchip ${on ? "on" : ""}" data-mqacc="${id}" aria-pressed="${on}" title="${on ? "샀음 · 누르면 취소" : "누르면 산 걸로"}">${on ? ICON.ok : ""}${esc(cloName(CLO_BY_ID.get(id)))}</button>`; }).join("")}</div>`;
}
/* 마네킹 카드 네 가지(제제 2026-11-26): 완성 가능 → 만듦·액세서리 아직(안 산 액세서리가 있는데 만듦) → 만듦 → 옷 모자람 */
const mqAccLack = m => !!m.outfits && Object.values(m.outfits).some(o => o?.a != null && !(S.mqAcc || []).includes(o.a));
const mqState = m => m.built ? (mqAccLack(m) ? "acc" : "built") : mqReady(m) ? "ready" : "lack";
const ACC_IC = `<svg class="ui-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 8 2.5 4.5v7zM8 8l5.5-3.5v7z" fill="currentColor"/><circle cx="8" cy="8" r="1.8" fill="currentColor"/></svg>`;
/* 마네킹이 '완성 가능'인지(제제 2026-11-25): 액세서리 빼고 세 계절 옷이 전부 있는 옷 */
const mqReady = m => !!m.outfits && Object.values(m.outfits).every(o => Object.entries(o || {}).every(([k, id]) => k === "a" || cloHave(CLO_BY_ID.get(id))));
/* 옷 그림(마네킹용): 처음 마네킹을 열 때 한 번 받아 둠 */
function needCloImg(){ if (S.cloImg || S._imgLoad || !window.__fmsLoadImgs) return; S._imgLoad = true;
  window.__fmsLoadImgs().then(t => { S.cloImg = Object.assign({}, ...((t.clo_img || []).map(r => r.imgs || {}))); render(); }).catch(() => { S._imgLoad = false; }); }
const CLO_BY_NAME = new Map(); DATA.clo.forEach(c => { [c.n, c.site?.name].filter(Boolean).forEach(n => { if (!CLO_BY_NAME.has(n)) CLO_BY_NAME.set(n, c); }); });
const cloByName = n => CLO_BY_NAME.get(n) || DATA.clo.find(c => cloName(c) === n);
/* 코디 팝업(2): 상의·하의 등 옷 이름 칸(dd) 앞에 그림. 없는 옷은 흑백 */
const imgifyDD = html => S.cloImg ? html.replace(/<dd>([^<]+)<\/dd>/g, (m, t) => { const c = cloByName(t.replace(/&amp;/g, "&")); const u = c && S.cloImg[String(c.id)]; return u ? `<dd class="dd-img ${cloHave(c) ? "" : "dim"}"><img class="mq-img" src="${u}" alt="" width="28" height="28" loading="lazy">${t}</dd>` : m; }) : html;
const cloImgTag = c => { const u = S.cloImg?.[String(c.id)]; return u ? `<img class="mq-img" src="${u}" alt="" width="32" height="32" loading="lazy" decoding="async">` : ""; };
function viewMannequin(){
  needCloImg();
  const plans = LAY_G.map((_, gi) => mqPlan(gi)), gi = Math.max(0, LAY_G.indexOf(S.mqG)), p = plans[gi];
  /* 칩 숫자 = 만듦 체크 / 완성 가능(액세서리 제외). 전체 10개는 아는 값이라 분모로 안 씀 */
  const rdy = q => q.list.filter(m => m.built || mqReady(m)).length;
  const chip = q => `<button class="chip ${q.gi===gi?"on":""}" data-mqg2="${esc(q.g)}" aria-pressed="${q.gi===gi}">${esc(layGName(q.g))} <span class="cnt">${q.okN ? `${q.builtN}/${rdy(q)}` : "✕"}</span></button>`;
  const sameN = (() => { const c = new Map(); p.list.forEach(m => m.outfits && Object.values(m.outfits).forEach(o => Object.values(o).forEach(id => c.set(id, (c.get(id)||0) + 1)))); return [...c.values()].filter(v => v > 1).length; })();
  return `<section class="card">
    <div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">마네킹</span><span class="hint">${plans.reduce((a, q) => a + q.list.length, 0)}개 · 만듦 ${plans.reduce((a, q) => a + q.builtN, 0)} / 완성 가능 ${plans.reduce((a, q) => a + rdy(q), 0)}(액세서리 제외)</span></span></div>
    <div class="chips">${plans.map(chip).join("")}</div>
    ${mqAccRow(p)}
    <div class="hint" style="margin-top:10px">${(DATA.mqRecs || []).length ? `제제 시트 추천 15개 + 남는 옷을 올린 추가 마네킹(16번부터)이에요. 마네킹 하나에 봄·가을·여름·겨울 코디(상의+하의 또는 셋업, 아우터·액세서리는 있는 것만). 계절 옆 숫자는 호감 손님 수(72명 중, 선호 점수 100 이상). <b>회색</b>은 아직 없는 옷(체크하는 옷은 완료 전, 일반 옷은 의류 필터에서 장르~옵션을 다 고르기 전)·안 산 액세서리예요. 사이트 판매·빌더 공식 기반 추정 · 출처: KairoHistory` : "마네킹 하나에 봄·가을·여름·겨울 풀세트를 입혀요."}</div>
  </section>
  <section class="card"><div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">${esc(layGName(p.g))}</span><span class="hint">옷 ${p.poolN}벌 · 만든 옷 ${DATA.clo.filter(c => c.site?.genre === p.g && MQ_KIND[c.site?.kind] && cloHave(c)).length}벌${p.okN ? ` · 다른 마네킹과 겹치는 옷 ${sameN}벌` : ""}</span></span></div>
    ${p.okN ? "" : `<div class="mq-warn">${ICON.warn}지금은 만들 수 없어요 · ${esc(p.reason)}</div>`}
    ${p.okN ? `<div class="cardgrid mqgrid">${[...p.list].sort((a, b) => { const R = {ready:0, acc:1, built:2, lack:3}; return R[mqState(a)] - R[mqState(b)] || a.k - b.k; }).map(m => mqSetCard(p, m)).join("")}</div>` : ""}</section>`;
}

/* ---------- 다음에 만들 옷 (의류 탭 맨 위) ----------
   가진 옷본·재료·옵션(회차별 runs/rN/ui/recipes)으로 만들 수 있는 미완료 옷을 이유 태그와 함께 보여 준다.
   이름은 노트 옷 목록의 표기(c.p·c.m·c.o)를 그대로 쓴다. 옵션이 없는 옷은 옵션 조건 없음. */
const NM_KEYS = [["pat","옷본","p"],["mat","재료","m"],["opt","옵션","o"]];
const nmVals = k => { const f = NM_KEYS.find(x => x[0]===k)[2]; const cnt = {}; DATA.clo.forEach(c => { const v = c[f]; if (v && v!=="???") cnt[v] = (cnt[v]||0) + 1; }); return chipOrdered(k, Object.keys(cnt).sort((a,b) => cnt[b]-cnt[a])); };
const nmNeed = c => NM_KEYS.map(([k,l,f]) => [k, l, c[f]]).filter(([,,v]) => v && v!=="???");
/* 가진 옷본·재료·옵션은 자동(제제 2026-11-09): 만든 옷(체크가 필요한 옷은 완료 체크, 일반 옷은 만든 걸로 보되 필요한 옵션에 넣은 옷은 제외)에 쓰인 값 */
const cloMade = c => cloDone(c);  /* 12-02부터 모든 옷 완료 체크 기준 */
function autoOwn(){
  const own = {pat:new Set(), mat:new Set(), opt:new Set()};
  DATA.clo.forEach(c => { if (!cloMade(c)) return; NM_KEYS.forEach(([k,,f]) => { const v = c[f]; if (v && v!=="???") own[k].add(v); }); });
  return own;
}
let _own = null;
const nmMissing = c => nmNeed(c).filter(([k,,v]) => !_own[k].has(v));
function nmLastOfSet(){   /* 유효 세트에서 이 옷만 남은 경우 */
  const m = new Map();
  (DATA.sets||[]).filter(s => s.valid).forEach(s => { const left = (s.clothes||[]).filter(id => { const c = CLO_BY_ID.get(id); return !c || !cloDone(c); });
    if (left.length===1 && CLO_BY_ID.get(left[0])) m.set(left[0], [...(m.get(left[0])||[]), s.id]); });
  return m;
}
function nextMakeCard(){
  _own = autoOwn();
  const ownN = NM_KEYS.reduce((a,[k]) => a + _own[k].size, 0);
  const todo = DATA.clo.filter(c => !cloMade(c) && c.done !== undefined);
  const last = nmLastOfSet();
  const tags = c => [last.has(c.id) && semTag("part", `세트 1벌 남음`), isOptKind(c) && c.done!==null && `<span class="tag">추가옵션</span>`, isReqKind(c) && `<span class="tag">손님 요청</span>`, isFavKind(c) && `<span class="tag">즐겨찾기</span>`].filter(Boolean);
  const can = todo.filter(c => nmNeed(c).length && !nmMissing(c).length).map(c => ({c, t:tags(c)})).sort((a,b) => b.t.length - a.t.length || cloName(a.c).localeCompare(cloName(b.c),"ko"));
  /* 하나만 더 있으면 만들 수 있는 옷이 많은 옷본·재료·옵션 */
  const unlock = {};
  todo.forEach(c => { const ms = nmMissing(c); if (ms.length===1){ const key = `${ms[0][1]} ${ms[0][2]}`; unlock[key] = (unlock[key]||0) + 1; } });
  const unl = Object.entries(unlock).sort((a,b) => b[1]-a[1]).slice(0, 6);
  const shown = S.nmAll ? can : can.slice(0, 8);
  const row = ({c, t}) => `<div class="nmrow"><button type="button" class="iconbtn act" data-nmdone="${c.id}" aria-label="${esc(cloName(c))} 완료">${ICON.ok}</button>
    <span class="nm-n">${esc(cloName(c))}<small class="desc">${esc([c.p, c.m, c.o].filter(Boolean).join(" · "))}</small></span><span class="nm-t">${t.join("")}</span></div>`;
  const ownLine = NM_KEYS.map(([k,l]) => `${l} ${_own[k].size}/${nmVals(k).length}`).join(" · ");
  const body = !S.nmOpen ? "" : `
    <div class="hint" style="margin:2px 0 8px">가진 것은 만든 옷 기준으로 자동 계산해요(${ownLine}). 일반 옷은 만든 걸로 보고, 필요한 옵션에 넣은 옷은 빼요.</div>
    ${ownN ? (can.length ? `<div class="nmlist">${shown.map(row).join("")}</div>${can.length>8?`<button class="linkbtn" data-nm="all">${S.nmAll?"접기":`${can.length-8}벌 더 보기`}</button>`:""}` : `<div class="empty">지금 가진 것으로 만들 수 있는 미완료 옷이 없어요</div>`) : ""}
    ${ownN && unl.length ? `<div class="sublbl" style="margin:12px 0 6px">하나만 더 열면</div><div class="pills">${unl.map(([k,n]) => `<span class="pill">${esc(k)} <b>+${n}벌</b></span>`).join("")}</div>` : ""}`;
  return `<section class="card nmcard"><div class="fhead rowhead"><button class="fh-l linkhead" data-nm="open" aria-expanded="${S.nmOpen}"><span class="sublbl" style="margin:0">다음에 만들 옷</span><span class="hint">${`만들 수 있음 ${can.length}벌`}${last.size?` · 세트 1벌 남음 ${last.size}`:""}</span></button><span class="fh-act"><button class="chip sm" data-nm="open">${S.nmOpen?"접기":"열기"}</button></span></div>${body}</section>`;
}

/* 개량 옵션 찾기: 직원별 / 옵션별. +2 이상만 묶어서 보여주고 +1은 개수만 */
function upFinder(bare, staffOnly){
  const staff = DATA.up.staff.map(x => { const m = x.match(/^(.*) \((.*)\)$/); return {name:m?m[1]:x, g:m?m[2]:""}; });
  /* 오른쪽 아래 빠른 보기(staffOnly)에서는 특수 옵션을 뺌(제제 2026-11-09) */
  const opts = Object.keys(DATA.up.rows).filter(o => !staffOnly || !SP_OPTS.includes(o));
  const val = (o,i) => parseInt(DATA.up.rows[o][i]) || 0;
  /* 빠른 보기 팝업: 다중선택 대신 [직원|재료] 스위치(제제 2026-11-27). 재료 = 옵션별 보기, 고른 값은 기기에 기억 */
  const mode = staffOnly ? (S.upQMode === "재료" ? "옵션별" : "직원별") : (S.upMode || "직원별");
  const multi = !staffOnly && S.upMulti;
  const groupLine = (items) => [4,3,2].map(n => { const xs = items.filter(x => x.v===n); return xs.length ? `<div class="upg"><span class="upv v${n}">+${n}</span><div class="pills">${xs.map(x => `<span class="pill ${n>=3?"must":""}">${esc(x.label)}</span>`).join("")}</div></div>` : ""; }).join("");
  let body = "";
  if (mode==="직원별"){
    const si = S.upStaff ?? 0;
    const sel = multi ? (S.upStaffs.length ? S.upStaffs : [si]) : [si];
    const block = i => { const items = opts.map(o => ({label:o, v:val(o,i)})); return `<div class="upblk">${multi?`<div class="upname"><b>${esc(staff[i].name)}</b><span>${esc(staff[i].g)}</span></div>`:""}${groupLine(items)}<div class="hint" style="margin-top:4px">나머지 ${items.filter(x => x.v<=1).length}개 옵션은 +1</div></div>`; };
    body = `<div class="chips" style="margin-top:10px">${staff.map((x,i) => `<button class="chip ${staffOnly?"sm":""} ${sel.includes(i)?"on":""}" data-upstaff="${i}" aria-pressed="${sel.includes(i)}">${esc(x.g)}<b>${esc(x.name)}</b></button>`).join("")}</div>
      <div style="margin-top:12px;display:flex;flex-direction:column;gap:${multi?14:0}px">${sel.map(block).join("")}</div>`;
  } else {
    const o = S.upOpt && DATA.up.rows[S.upOpt] ? S.upOpt : opts[0];
    const items = staff.map((x,i) => ({label:`${x.name} (${x.g})`, v:val(o,i)}));
    body = `<div class="chips" style="margin-top:10px">${opts.map(k => `<button class="chip ${staffOnly?"sm":""} ${k===o?"on":""}" data-upopt="${esc(k)}">${esc(k)}</button>`).join("")}</div>
      <div style="margin-top:12px">${groupLine(items) || `<div class="hint">모든 직원이 +1이에요</div>`}<div class="hint" style="margin-top:6px">나머지 직원 ${items.filter(x => x.v<=1).length}명은 +1</div></div>`;
  }
  if (staffOnly) return `<div class="qup"><div class="fhead" style="margin:0;gap:8px"><span class="hint">${mode==="직원별" ? "직원을 골라요" : "재료를 골라요"}</span>${seg(["직원","재료"], mode==="직원별" ? "직원" : "재료", "upqmode")}</div>${body}</div>`;
  return `<div class="uppad ${bare?"":"uptop"}">
    <div class="sec-h" style="margin:14px 0 8px"><h2 style="font-size:16px">개량 옵션 찾기</h2></div>
    <div class="fhead" style="margin:0;gap:8px">${seg(["직원별","옵션별"], mode, "upmode")}${mode==="직원별"?`<button class="chip sm ${S.upMulti?"on":""}" data-act="upmulti" aria-pressed="${!!S.upMulti}">다중선택</button>`:""}</div>
    ${body}
  </div>`;
}
function upTable(note){
  const hl = S.upHl;
  return `<div class="uppad2"><div class="tbl-wrap"><table class="up"><thead><tr><th>옵션</th>${DATA.up.staff.map((s,i)=>{const m=s.match(/^(.*) \((.*)\)$/);return `<th class="${hl===i?"hl":""}"><button class="thbtn" data-uphl="${i}" aria-pressed="${hl===i}">${m?esc(m[2]):esc(s)}<br><span style="opacity:.7">${m?esc(m[1]):""}</span></button></th>`}).join("")}</tr></thead>
      <tbody>${Object.entries(DATA.up.rows).map(([k,vs])=>`<tr><td>${esc(k)}</td>${vs.map((v,i)=>{const n=parseInt(v);return `<td class="${hl===i?"hl":""}"><i class="uv v${Math.min(n,4)}">${esc(v)}</i></td>`}).join("")}</tr>`).join("")}</tbody></table></div>
      <p style="font-size:12px;color:var(--fg3);margin:10px 0 0">+3 이상만 색으로 표시했어요. 표는 옆으로 밀어서 볼 수 있어요.</p></div>`;
}
/* 메인 화면 개량 옵션 카드: 찾기는 항상 보이고, 표는 펼쳐서 봄 */
function homeLegend(){
  const o = !!S.homeLegend;
  return `<section class="card fold-card ${o?"open":""}">
    <button class="fold-h" data-act="hlegend" aria-expanded="${o}"><span class="fold-ic lgic">${ICON.tagic}</span><span class="fold-t"><b>태그 색 안내</b><span>장르는 채움, 상태는 테두리</span></span>${ICON.chev}</button>
    ${o ? `<div class="fold-b">
      <div class="sublbl" style="margin:0 0 8px">옷 장르</div>
      <div class="pills">${Object.keys(CAT_COLOR).map(catTag).join("")}</div>
      <div class="sublbl" style="margin:14px 0 8px">시설 장르</div>
      <div class="pills">${Object.keys(TYPE_COLOR).map(typeTag).join("")}</div>
      <div class="sublbl" style="margin:14px 0 8px">상태 · 추가옵션</div>
      <div class="pills">${semTag("guest","손님 이름")}${semTag("shop","매장(선호 손님)")}${semTag("item","인기 UP 씨앗(선호 손님)")}${semTag("battle","전투 추천")}${semTag("sp",`${spIc()}특수 옵션`)}${semTag("fc","패션 체크 번호")}${semTag("done","완료")}${semTag("part","일부완료")}${semTag("fix","수정됨")}${semTag("wrong","잘못된 정보")}<span class="tag nostore">아직 없는 매장</span></div>
    </div>` : ""}
  </section>`;
}
function homeUp(){
  return `<section class="card flush">
    ${upFinder(true)}
    <button class="upfold" data-act="huptbl" aria-expanded="${!!S.homeUpTbl}">개량 옵션 표 ${S.homeUpTbl?"접기 ▴":"펼치기 ▾"}</button>
    ${S.homeUpTbl ? upTable() : ""}
  </section>`;
}
function viewBattle(){
  return `<section class="card flush">${DATA.battles.map(b => `<div class="coord">
      <div class="who">${esc(b.name)} <span class="tag blue">${esc(b.stat)}</span></div>
      <div class="req">조건 ${esc(b.cond)} · 보상 ${esc(b.reward)}</div>
      ${b.ex.filter(Boolean).length?`<div class="pills">${b.ex.filter(Boolean).map(x=>`<span class="pill">${esc(x)}</span>`).join("")}</div>`:""}
      ${b.note?`<div class="note">${esc(b.note)}</div>`:""}</div>`).join("")}</section>`;
}
function viewUp(){ return `<section class="card flush">${upTable(true)}${upFinder()}</section>`; }

const fmtT = t => { const d=new Date(t); return `${d.getMonth()+1}.${d.getDate()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; };
const kindLabel = {fac:"시설", clo:"의류", rename:"시설 이름", person:"인물 이름", type:"시설 장르", genre:"장르 이름", battle:"전투 비고", reset:"전체", staff:"직원 이름", pattern:"옷본 이름", cloname:"옷 이름", clofix:"옷 정보", coordreq:"코디 요청", coordwrong:"코디 정보 확인", chkname:"패션 체크 이름"};
const valLabel = (l,v) => (l.kind==="rename"||l.kind==="person"||l.kind==="type"||l.kind==="genre"||l.kind==="battle"||l.kind==="reset"||l.kind==="staff"||l.kind==="pattern"||l.kind==="cloname"||l.kind==="coordreq"||l.kind==="coordwrong"||l.kind==="chkname"||l.kind==="clofix") ? v : (v ? "완료" : "미완료");
/* 콘테스트 출현 년도 + 출현 당시 점수
   다음 출현 기록에서 등급이 올라갔거나(건너뛰기 포함) 콘테스트가 사라졌으면,
   올라간 년도에 입력한 점수를 "새 등급 바로 아래 등급"의 통과 점수로 쓸지 물어봄(보수적). 그 점수가 없으면(사라진 경우 포함) 묻지 않음.
   물어본 결과는 다음 년도 기록의 promo에 남겨서 다시 묻지 않음 */
const cyNum = v => Number(String(v ?? "").replace(/[^\d]/g,"")) || 0;
const cyRound = x => x.round || "";
const cyPrev = x => S.cyears.filter(o => o.picks && o.year != null && cyRound(o)===cyRound(x) && o.year < x.year && o.t !== x.t).sort((a,b) => b.year - a.year)[0];
const cyNext = x => S.cyears.filter(o => o.picks && o.year != null && cyRound(o)===cyRound(x) && o.year > x.year && o.t !== x.t).sort((a,b) => a.year - b.year)[0];
function cyPromos(from, to){
  if (!from || !to || !from.picks || !to.picks) return [];
  const out = [];
  CONTESTS.forEach(([k, n]) => {
    const g0 = GRADES.indexOf(from.picks[k]); if (g0 < 0) return;
    const g1 = to.picks[k] ? GRADES.indexOf(to.picks[k]) : GRADES.length;   /* 없어졌으면 우주급 다음 단계로 취급 */
    if (g1 <= g0) return;
    if ((to.promo||{})[k]) return;
    const gi = g1 - 1, score = cyNum(to.scores?.[k]), cur = cRec(cKey(k, gi));
    if (!score) return;   /* 올라간 년도에 점수를 안 넣었으면 묻지 않음(넣으면 그때 다시 물어봄) */
    out.push({k, n, gi, score, cur, fromY:from.year, toY:to.year, fromG:GRADES[g0], toG:to.picks[k] || "없어짐", toT:to.t, round:cyRound(from)});
  });
  return out;
}
function cyCheck(rec){
  const items = [...cyPromos(cyPrev(rec), rec), ...cyPromos(rec, cyNext(rec))];
  if (!items.length) return;
  S.cyAsk = {items, sel:Object.fromEntries(items.filter(x => x.score).map(x => [x.toT+"|"+x.k, true]))};
}
async function cyPromoMark(marks){   /* marks: [{toT,k,v}] */
  const byT = {}; marks.forEach(m => (byT[m.toT] = byT[m.toT] || {})[m.k] = m.v);
  for (const [t, pm] of Object.entries(byT)){
    const r = S.cyears.find(x => String(x.t) === String(t)); if (!r) continue;
    r.promo = {...(r.promo||{}), ...pm};
    if (db){ const {_id, ...data} = r; try{ await writeSerial("cyear/"+_id, data); }catch(e){} }
  }
}
async function cyApply(apply){
  const a = S.cyAsk; if (!a) return; S.cyAsk = null;
  const ok = a.items.filter(x => x.score), use = apply ? ok.filter(x => a.sel[x.toT+"|"+x.k]) : [];
  const recs = use.map(x => { const key = cKey(x.k, x.gi), cur = cRec(key);
    return [key, {contest:x.k, grade:GRADES[x.gi], score:x.score, result:"성공", t:Date.now(), by:"app", from:`${x.round} ${x.toY}년 입력 점수`, prev: cur ? {score:cur.score, result:cur.result} : null, hist: cHistNext(cur)}]; });
  S.contests = [...S.contests.filter(r => !recs.some(([k]) => k===r._id)), ...recs.map(([k,r]) => ({_id:k, ...r}))];
  render();
  if (use.length) toast(`${use.map(x => `${x.n} ${GRADES[x.gi]}`).join(", ")} 성공으로 바꿨어요`);
  if (db) for (const [k, r] of recs){ try{ await writeSerial("contest/"+k, r); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); } }
  await cyPromoMark(ok.map(x => ({toT:x.toT, k:x.k, v: use.includes(x) ? "ok" : "skip"})));
  render();
}
function cyAskBox(){
  const a = S.cyAsk; if (!a) return "";
  const ok = a.items.filter(x => x.score), miss = a.items.filter(x => !x.score);
  const line = x => { const cur = x.cur ? `지금 ${GRADES[x.gi]} 기록 ${nf(x.cur.score)}점 ${x.cur.result}` : `${GRADES[x.gi]} 기록 없음`;
    return `<b>${x.n}</b> ${x.fromY}년 ${x.fromG} → ${x.toY}년 ${x.toG}<br><span class="hint">${x.toY}년 입력 점수 ${nf(x.score)}점을 <b>${GRADES[x.gi]}</b> 통과 점수로 · ${cur}</span>`; };
  return `<div class="cyask" role="group" aria-label="입력 점수로 통과 처리">
    <div class="cyask-h">${ICON.spark}<b>등급이 올라간 콘테스트가 있어요</b></div>
    <p class="hint" style="margin:2px 0 10px">지금 년도에 입력한 점수를 아래 등급 통과 점수로 쓰고 성공으로 바꿀까요? 건너뛴 경우는 새 등급 바로 아래 등급에만 넣어요.</p>
    ${ok.map(x => { const id = x.toT+"|"+x.k, on = !!a.sel[id]; return `<button type="button" class="cyask-it ${on?"on":""}" data-cyasel="${id}" aria-pressed="${on}"><span class="ck">${on?ICON.ok:""}</span><span>${line(x)}</span></button>`; }).join("")}
    ${miss.length ? `<div class="hint" style="margin-top:8px">${miss.map(x => `${x.n} ${x.fromY}년 ${x.fromG} → ${x.toY}년 ${x.toG}`).join(" · ")} — ${miss.length>1?"이 콘테스트들은 ":""}${miss[0].fromY}년 점수가 없어요. 그 년도 기록에 점수를 넣으면 다시 물어볼게요.</div>` : ""}
    <div class="frow" style="margin-top:12px">${ok.length ? `<button class="btn ghost" type="button" data-act="cya-no">안 바꿀래요</button><button class="btn" type="button" data-act="cya-ok" style="flex:1">고른 것 성공으로 바꾸기</button>` : `<button class="btn ghost" type="button" data-act="cya-close" style="flex:1">확인</button>`}</div>
  </div>`;
}
/* 이번 회차 출현 기록 다음 년도(없으면 1년) */
const cyThisRound = () => roundLabel();
const cyNextYear = () => { const ys = S.cyears.filter(x => cyRound(x) === cyThisRound() && x.year != null).map(x => +x.year); return ys.length ? Math.max(...ys) + 1 : 1; };
/* 콘테스트 칸(예: charm-g1)에 맞는 출현 년도 점수: 그 등급으로 나온 기록 중 가장 최근 것 */
const cyScoreFor = key => { const [c, g] = key.split("-g"), gname = GRADES[+g-1];
  const xs = S.cyears.filter(x => x.picks?.[c] === gname && cyNum(x.scores?.[c])).sort((a,b) => cyRound(b).localeCompare(cyRound(a)) || (b.year ?? 0) - (a.year ?? 0) || b.t - a.t);
  return xs[0] ? {score: cyNum(xs[0].scores[c]), from: `${cyRound(xs[0])} ${xs[0].year}년 출현 점수`, t: xs[0].t || 0} : null; };
/* 콘테스트 기록의 이전 기록 목록(최신이 위). 예전 기록은 prev 하나만 있음 */
const cHist = r => !r ? [] : (r.hist || (r.prev ? [{score:r.prev.score, result:r.prev.result}] : []));
const cHistNext = cur => cur ? [...cHist(cur), {score:cur.score, result:cur.result, t:cur.t ?? null, from:cur.from || ""}].slice(-30) : [];
function yearCard(){
  const list = [...S.cyears].sort((a,b) => (cyRound(b)).localeCompare(cyRound(a)) || (b.year ?? 0) - (a.year ?? 0) || b.t - a.t);
  const byRound = {}; list.forEach(x => (byRound[x.round] = byRound[x.round] || []).push(x));
  const pick = S.cyPick || {};
  const showText = x => x.picks ? CONTESTS.filter(([k]) => x.picks[k]).map(([k,n]) => `${n} ${x.picks[k]}${x.scores?.[k]?` <b class="cysc">${nf(cyNum(x.scores[k]))}</b>`:""}`).join(" · ") : esc((x.text||"").split(",").slice(1).map(t => t.trim().replace("모델 그랑프리","모델 쇼")).filter(Boolean).join(" · "));
  const showYear = x => x.year != null ? `${x.year}년` : ((x.text||"").split(",")[0] || "-").trim();
  const edit = x => `<form class="ed soft cyedit" data-cyeform="${x._id}">
      ${CONTESTS.filter(([k]) => x.picks[k]).map(([k,n]) => `<label class="cyline cyl2"><span class="cyname">${n} <span class="hint">${x.picks[k]}</span></span><input class="field cysin" id="cye-${k}" inputmode="numeric" autocomplete="off" value="${esc(S.optDraft["cye-"+k] ?? x.scores?.[k] ?? "")}" placeholder="점수"></label>`).join("")}
      <div class="frow"><button class="btn ghost" type="button" data-cyedit="">취소</button><button class="btn" type="submit" style="flex:1">점수 저장</button></div>
    </form>`;
  return `<section class="card">
    <div class="sec-h"><h2>콘테스트 출현 년도</h2><span>${list.length}건</span></div>
    <form class="ed soft" id="cyForm">
      <label class="fld" style="max-width:160px"><span class="fl">년도</span><div class="inl"><input class="field" id="cyYear" inputmode="numeric" value="${esc(S.optDraft.cyYear ?? cyNextYear())}" placeholder="1"><span class="hint" style="align-self:center">년</span></div></label>
      <div class="cyhead"><span>콘테스트 · 등급</span><span>당시 점수</span></div>
      ${CONTESTS.map(([k,n]) => `<div class="cyline cyl3"><span class="cyname">${n}</span><div class="seg cyseg">${GRADES.map(g => `<button type="button" class="${pick[k]===g?"on":""}" data-cypick="${k}|${g}">${g}</button>`).join("")}</div><input class="field cysin" id="cys-${k}" inputmode="numeric" autocomplete="off" value="${esc(S.optDraft["cys-"+k] ?? "")}" placeholder="점수" aria-label="${n} 당시 점수"></div>`).join("")}
      ${S.cyErr?`<div class="err">${esc(S.cyErr)}</div>`:""}
      <div class="ed-act"><button class="btn" type="submit" style="flex:1">추가</button></div>
    </form>
    ${cyAskBox()}
    ${(() => { const cur = cyThisRound(), rows = ([r, xs]) => `<div class="sublbl" style="margin-top:14px">${esc(r)}</div>
      ${xs.map(x => `<div class="cyrow"><span class="fcnum" style="background:var(--blue-soft);color:var(--blue-ink)">${esc(showYear(x))}</span><span style="flex:1;min-width:0">${showText(x)}</span>${x.picks?`<button class="iconbtn" data-cyedit="${x._id}" aria-label="${esc(showYear(x))} 점수 입력" aria-pressed="${S.cyEdit===x._id}">${ICON.pen}</button>`:""}<button class="iconbtn" data-cydel="${x._id}" aria-label="기록 삭제">${ICON.x}</button></div>
      ${S.cyEdit===x._id && x.picks ? edit(x) : ""}`).join("")}`;
      const all = Object.entries(byRound), now = all.filter(([r]) => r === cur), old = all.filter(([r]) => r !== cur), o = !!S.cyPrevOpen;
      const oldN = old.reduce((a, [, xs]) => a + xs.length, 0);
      return (now.map(rows).join("") || `<div class="hint" style="margin-top:10px;text-align:center">${esc(cur)} 기록은 아직 없어요</div>`)
        + (old.length ? `<div class="prevfold"><button type="button" class="prevbtn" data-act="cyprev" aria-expanded="${o}">이전 회차 기록 ${oldN}건 ${o?"접기 ▴":"보기 ▾"}</button></div>${o ? old.map(rows).join("") : ""}` : ""); })()}
  </section>`;
}
async function addYear(){
  const y = Number(String(document.getElementById("cyYear")?.value || "").replace(/[^\d]/g,""));
  const picks = {...(S.cyPick||{})}, scores = {};
  CONTESTS.forEach(([k]) => { const v = cyNum(document.getElementById("cys-"+k)?.value); if (v) scores[k] = v; });
  if (!y){ S.cyErr = "년도를 숫자로 넣어 주세요"; render(); return; }
  if (!Object.keys(picks).length){ S.cyErr = "등급을 하나 이상 골라 주세요"; render(); return; }
  const noG = Object.keys(scores).filter(k => !picks[k]);
  if (noG.length){ S.cyErr = `${noG.map(k => CONTESTS.find(c => c[0]===k)[1]).join(", ")}는 점수만 있고 등급이 없어요`; render(); return; }
  const round = roundLabel();
  const rec = {year:y, picks, round, t:Date.now(), ...(Object.keys(scores).length ? {scores} : {})};
  S.cyErr = ""; S.cyPick = {}; delete S.optDraft.cyYear; CONTESTS.forEach(([k]) => delete S.optDraft["cys-"+k]);
  const local = {_id:"l"+rec.t, ...rec};
  S.cyears = [...S.cyears, local]; cyCheck(local); render();
  if (!db) return;
  try{ const ref = await db.collection("cyear").add(rec); if (ref?.id) local._id = ref.id; toast(`${y}년 출현 기록을 추가했어요`); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
async function saveYearScores(id){
  const r = S.cyears.find(x => x._id === id); if (!r) return;
  const scores = {};
  CONTESTS.filter(([k]) => r.picks[k]).forEach(([k]) => { const v = cyNum(document.getElementById("cye-"+k)?.value); if (v) scores[k] = v; });
  r.scores = scores; S.cyEdit = null; CONTESTS.forEach(([k]) => delete S.optDraft["cye-"+k]);
  cyCheck(r); render(); toast(`${r.year}년 점수를 저장했어요`);
  if (db){ const {_id, ...data} = r; try{ await writeSerial("cyear/"+_id, data); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); } }
}
function charmCard(){
  const gs = DATA.gs; if (!gs || !gs.items.length) return "";
  const nm = id => { const c = DATA.clo.find(o => o.id === id); return c ? cloName(c) : "#"+id; };
  const its = gs.items, n = its.length;
  const avg = its.reduce((a,x) => a + x[2], 0) / n, avgQ = its.reduce((a,x) => a + x[1], 0) / n;
  const goal = 350, over = its.filter(x => x[2] >= goal).length;
  const low = [...its].sort((a,b) => a[2]-b[2]).slice(0,8);
  const pct = Math.min(100, Math.round(avg/goal*100));
  return `<section class="card">
    <div class="sec-h"><h2>옷 매력 현황</h2><span>${esc(gs.date)} 게임 기준 · ${n}벌</span></div>
    <div class="frow" style="gap:18px;flex-wrap:wrap">
      <div><div class="hint">평균 매력</div><div style="font-size:24px;font-weight:800">${avg.toFixed(1)}</div></div>
      <div><div class="hint">평균 품질</div><div style="font-size:24px;font-weight:800">${avgQ.toFixed(1)}</div></div>
      <div><div class="hint">매력 ${goal} 이상</div><div style="font-size:24px;font-weight:800">${over}벌</div></div>
    </div>
    <div class="bar" style="margin-top:10px;height:8px;border-radius:4px;background:var(--line);overflow:hidden"><div style="width:${pct}%;height:100%;background:var(--blue)"></div></div>
    <div class="hint" style="margin-top:6px">일본 위키 게시판에 매력 그랑프리 우주급은 옷 전체 평균 매력 ${goal} 이상이라는 제보가 있어요 (검증 안 됨).</div>
    <div class="sublbl" style="margin-top:12px">매력 낮은 옷</div>
    ${low.map(x => `<div class="cyrow"><span style="flex:1;min-width:0">${esc(nm(x[0]))}</span><span class="hint">품질 ${x[1]}</span><b style="margin-left:10px">${x[2]}</b></div>`).join("")}
  </section>`;
}
const nf = n => n.toLocaleString("ko-KR");
function contestForm(key, inline){
  const r = cRec(key);
  const hint = S.cMsg ? `<div class="${S.cMsgErr?"err":"hint"}">${esc(S.cMsg)}</div>`
    : S.cFrom && cyNum(S.cScore)===S.cFrom.score ? `<div class="hint">${esc(S.cFrom.from)}를 넣어 뒀어요 · 고쳐서 저장해도 돼요</div>`
    : !r ? `<div class="hint">실패는 더 높은 점수일 때만 바뀌고, 성공하면 그 점수로 바뀌어요.</div>` : "";
  const hist = r ? [{...r, now:true}, ...cHist(r).slice().reverse()] : [];
  return `<form class="ed cform ${inline?"detail":""}" id="cEditForm" data-key="${key}">
          <div class="cform-row"><input class="field" id="cScore" inputmode="numeric" placeholder="${r?nf(r.score)+"점보다 높게":"점수"}" value="${esc(S.cScore)}" aria-label="점수"><div class="opts">${[["실패","lg-red"],["성공","lg-green"]].map(([k,cl]) => `<button type="button" class="opt ${S.cRes===k?"on":""}" data-cres="${k}" aria-pressed="${S.cRes===k}"><i class="${cl}"></i>${k}</button>`).join("")}</div><button class="btn" type="submit">저장</button></div>
          ${hint}
          ${hist.length ? `<div class="chist"><div class="chist-h"><span>점수 기록 ${hist.length}건</span>${S.cReset?`<span class="chist-act"><button class="linkbtn" type="button" data-creset="0">취소</button><button class="linkbtn danger" type="button" data-cresetok="${key}">정말 지우기</button></span>`:`<button class="linkbtn" type="button" data-creset="1">기록 지우기</button>`}</div><div class="chist-list">${hist.map(x => `<div class="chist-row"><span class="tag ${x.result==="성공"?"green":"red"}">${x.result}</span><b>${nf(x.score)}점</b><span class="hint">${x.now?"지금 기록":""}${x.t?`${x.now?" · ":""}${fmtT(x.t)}`:x.now?"":"날짜 없음"}${x.by==="chat"?" · 대화":""}${x.from?` · ${esc(x.from)}`:""}</span></div>`).join("")}</div></div>` : ""}
        </form>`;
}
/* 사이트 콘테스트 20개: 이름 "숍 어워드 Lv.2" → 노트 칸(Lv.1~4 = 초급~우주급으로 봄) */
const siteContest = (cname, gi) => (DATA.contests||[]).find(x => String(x.name||"").replace(/\s/g,"") === `${cname}Lv.${gi+1}`.replace(/\s/g,""));
const contestSiteLine = sc => !sc ? "" : [sc.score!=null ? `통과 ${nf(sc.score)}점` : "", sc.prize!=null ? `${nf(sc.prize)}G` : "", sc.option ? `보상 ${sc.option}` : ""].filter(Boolean).join(" · ");
function viewContest(){
  const filled = S.contests.length;
  /* 콘테스트 출현 년도 카드는 뺌(제제 2026-11-17: 점수 기준을 찾으려 모으던 것, 이제 사이트 기준이 보임). 기록(cyear)은 그대로 둠 */
  return `<section class="card">
    <div class="sec-h"><h2>콘테스트 통과 기준</h2><span>${filled} / ${CONTESTS.length*GRADES.length} 기록</span></div>
    <p style="margin:0;color:var(--fg2);font-size:14px">칸마다 사이트 통과 점수·상금·보상 옵션을 먼저 보여 줘요. 칸을 누르면 내 점수 기록을 보고 남길 수 있어요(실패는 더 높은 점수일 때만, 성공은 그 점수로 바뀌어요).</p>
    <div class="hint" style="margin-top:6px">Lv.1~4를 초급~우주급으로 맞췄어요 · 출처: KairoHistory 콘테스트</div>
  </section>
  ${CONTESTS.map(([c, cname]) => {
    const done = GRADES.filter((_, gi) => cRec(cKey(c, gi))?.result === "성공").length;
    return `<section class="card">
    <div class="sec-h"><h2>${cname}</h2><span>통과 ${done} / ${GRADES.length}</span></div>
    <div class="flushlist" style="margin-bottom:-8px">${GRADES.map((g, gi) => {
      const key = cKey(c, gi), r = cRec(key), ed = S.cEdit === key;
      const line = !r ? "내 기록 없음" : r.result === "성공" ? `내 기록 ${nf(r.score)}점 통과${r.from?` · ${r.from}`:""}` : `내 기록 ${nf(r.score)}점 부족`;
      const sc = siteContest(cname, gi), sl = contestSiteLine(sc);
      return `<div class="${ed?"open":""}">
        <button class="row" data-cedit="${key}">
          <span class="grade-dot g${gi+1}" aria-hidden="true">${g[0]}</span>
          <div class="body"><div class="t">${g} ${r?`<span class="tag ${r.result==="성공"?"green":"red"}">${r.result}</span>`:""}</div>${sl?`<div class="s cs-site">${esc(sl)}</div>`:""}<div class="s">${line}</div></div>
          ${r?`<span class="cscore">${nf(r.score)}</span>`:""}
          ${ICON.chev}
        </button>
        ${ed ? (sc?.appear && sc.appear!=="항상" ? `<div class="hint" style="padding:0 0 6px 44px">등장: ${esc(sc.appear.replace(/^조건:\s*/,""))}</div>` : "") + contestForm(key, true) : ""}
      </div>`; }).join("")}</div>
  </section>`; }).join("")}`;
}

function renameCard(){
  const isFac = S.rnKind === "시설";
  const opts = isFac ? DATA.fac.map(facName) : peopleNow().sort((a,b)=>a.localeCompare(b,"ko"));
  const cur = opts.includes(S.rnOld) ? S.rnOld : "";
  let hint = "";
  if (cur && !isFac){
    const bases = BASE_PEOPLE.filter(b => curPerson(b) === cur);
    const nc = DATA.coord.filter(c => bases.includes(c.pb)).length;
    const nx = DATA.clo.filter(c => bases.some(b => (c.x||"").includes(b))).length;
    hint = `코디 요청 ${nc}건${nx?`, 옷 목록 추가옵션 ${nx}건`:""}이 함께 바뀌어요.`;
  } else if (cur) hint = "시설 정리 원본 이름이 바뀌어요.";
  return `<section class="card">
    <div class="sec-h"><h2>번역 이름 수정</h2></div>
    <form id="rnForm" class="ed soft">
      <div class="fld"><span class="fl">무엇을 바꾸나요?</span><div class="opts">${["시설","인물"].map(k => `<button type="button" class="opt ${S.rnKind===k?"on":""}" data-rnkind="${k}" aria-pressed="${S.rnKind===k}">${k}</button>`).join("")}</div></div>
      <label class="fld"><span class="fl">현재 이름</span><select class="field" id="rnOld" aria-label="현재 이름"><option value="">${isFac?"시설":"인물"} 선택</option>${opts.map(o=>`<option ${o===cur?"selected":""}>${esc(o)}</option>`).join("")}</select></label>
      <label class="fld"><span class="fl">새 이름</span><div class="inl"><input class="field" id="rnNew" placeholder="새 한국어 이름" value="${esc(S.rnNew)}" aria-label="새 이름"><button class="btn" type="submit">바꾸기</button></div></label>
      ${S.rnErr?`<div class="err">${esc(S.rnErr)}</div>`:hint?`<div class="hint">${hint}</div>`:""}
    </form>
  </section>`;
}

function resetCard(){
  const nf = DATA.fac.filter(f => facDone(f) || facPartial(f)).length;
  const nc = DATA.clo.filter(c => c.done !== null && cloDone(c)).length;
  const ns = SP.filter(c => c.done===null && cloDone(c)).length;
  return `<section class="card">
    <div class="sec-h"><h2>새 회차 시작</h2></div>
    <p style="margin:0;color:var(--fg2);font-size:14px">시설 완료·일부완료 ${nf}곳, 추가옵션 의류 ${nc}벌, 특수 옵션 ${ns}벌, 코디 최종 완료 ${S.coordDone.length}명이 미완료가 돼요. 전투 결과와 재시도 기록은 "이전 회차 기록" 아래로 옮겨져요. 이름 수정, 패션 체크 기록, 콘테스트 기록은 그대로예요. 의류 선택은 처음 값(모든 줄의 없음, 캐주얼·스트리트, 컷앤소·팬츠, 라운드넥·스트레이트)으로 돌아가요.</p>
    ${S.resetAsk ? `<div class="confirm"><span style="flex:1;min-width:160px">정말 전부 해제할까요? 되돌릴 수 없어요.</span><button class="btn sm ghost" data-act="reset-no">취소</button><button class="btn sm danger" data-act="reset-ok">초기화</button></div>`
      : `<div style="margin-top:12px"><button class="btn ghost" data-act="reset-ask" style="width:100%">체크 전부 해제</button></div>`}
  </section>`;
}
async function resetAll(){
  S.resetAsk = false;
  /* 전투: 지금 결과까지 기록으로 넘긴 뒤 이번 회차 기록 전체를 "이전 회차"로 옮김. 옷·능력 수치는 다음 시도의 출발점으로 남김 */
  const btNew = {};
  Object.entries(S.battleRec).forEach(([i, r]) => { const cur = (r.tries||[]).slice();
    if (r.res && Object.keys(r.res).length){ const t = btTotals(+i); cur.push({...t, res:r.res, t:Date.now()}); }
    if (!cur.length) return;
    btNew[i] = {...r, res:{}, tries:[], prev:[...(r.prev||[]), ...cur]}; delete btNew[i].result; });
  const nextRound = roundNo() + 1, newRun = `runs/r${nextRound}`;
  /* 새 추가옵션(opt)은 회차와 상관없는 노트 내용이라 새 위치로 옮김 */
  const carry = Object.entries(S.clo).filter(([, v]) => v && v.opt).map(([id, v]) => [id, {done:false, opt:v.opt}]);
  /* 새 회차 의류 선택 초기값(제제 2026-11-09): 처음부터 가진 장르·옷본·재료와 모든 줄의 [없음] */
  const selInit = {cat:["캐주얼","스트리트"], pat:["없음","컷앤소","팬츠"], mat:["없음","라운드넥","스트레이트"], opt:["없음"]};
  Object.entries(ROWF).forEach(([k,f]) => { S[f] = [...selInit[k]]; if (S[f].length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, [k]:true}; });
  selSig = JSON.stringify(curSel()); S.cloSlot = {...S.cloSlot, all:selInit, ...selInit}; remember();
  S.cloKind = [...CLOVIEW_DEFAULT.kind]; S.cloSt = CLOVIEW_DEFAULT.st; S.spFold = true; /* 새 회차는 특수옵션 줄을 접은 채로(제제 2026-12-23) */ remember();
  if (!db){ S.now = {rank:0, year:1, month:4, t:Date.now()}; S.fac = {}; S.clo = Object.fromEntries(carry); S.coordDone = []; S.battleRec = {...S.battleRec, ...btNew}; S.roundNo = nextRound; render(); toast("새 회차를 시작했어요"); return; }
  try{
    for (const [id, v] of carry) await writeSerial(`${newRun}/clo/c${id}`, v);
    for (const [i, v] of Object.entries(btNew)) await writeSerial(`battles/b${i}`, v);
    await writeSerial("ui/slots", {slot:S.cloSlot});
    await writeSerial("ui/cloview", {...CLOVIEW_DEFAULT, t:Date.now()});
    /* 새 회차는 0랭크부터(제제 2026-11-17) */
    await writeSerial(`${newRun}/ui/now`, {rank:0, year:1, month:4, t:Date.now()});
    await db.collection("log").add({kind:"reset", id:"all", name:"회차 초기화", from:`${roundNo()}회차 (${RUN})`, to:`${nextRound}회차 (${newRun})`, t:Date.now(), synced:false, by:"app"});
    await writeSerial("meta/round", {n: nextRound, run: newRun, prevRun: RUN, t: Date.now(), by: "app"});
    toast("새 회차를 시작했어요"); setTimeout(() => location.reload(), 600);
  }catch(e){ showNotice("새 회차 시작 중 일부를 저장하지 못했어요. 다시 눌러 주세요."); }
}

/* ---------- 기존 노트에서 가져오기 (기록 탭 [관리]) ----------
   Claude가 기존 노트 저장소를 읽어 만든 가져오기 파일(fms-import JSON)을 골라, 로그인한 본인 계정으로 저장소에 쓴다.
   토큰 없이 아이패드에서도 된다(파일 앱 → 구글 드라이브). 경로는 정해진 것만 받고, 회차 정보(meta/round)는 마지막에 쓴다. */
const IMP_OK = /^(runs\/r\d+\/(fac\/f\d+|clo\/c\d+|misc\/coord|ui\/(recipes|goals|now|mqcfg)|mannequins\/m\d)|calc\/(clear|carry)|meta\/(round|verify)|memo\/reset|names\/(all|people)|checks\/k\d+|coordfix\/k\d+|cbattle\/c\d+|battles\/b\d+|contest\/[\w-]+|chkscore\/k\d+|cyear\/[\w-]+|layslots\/s\d|ui\/(slots|chiporder|coordopen|layout|optcnt)|log\/[\w-]+)$/;
const IMP_LABEL = {fac:"시설 체크", clo:"의류 체크·추가옵션", misc:"코디 완료", ui:"화면·가진 재료", calc:"클리어 포인트·회차 연계", meta:"회차 정보", memo:"메모", names:"이름", checks:"패션 체크 대상", coordfix:"코디 수정", cbattle:"추천 전투", battles:"전투 기록", contest:"콘테스트", chkscore:"패션 체크 점수", cyear:"출현 년도", layslots:"내 배치", log:"기록 로그", mannequins:"마네킹"};
const impKind = p => { const a = p.split("/"); return a[0]==="runs" ? a[2] : a[0]; };
function importCard(){
  const m = S.imp || {};
  const groups = {}; Object.keys(m.docs||{}).forEach(p => { const k = impKind(p); groups[k] = (groups[k]||0) + 1; });
  const total = Object.keys(m.docs||{}).length;
  return `<section class="card">
    <div class="sec-h"><h2>기존 노트에서 가져오기</h2><span>${total ? `${total}건` : ""}</span></div>
    <p style="margin:0;color:var(--fg2);font-size:14px">Claude가 만든 가져오기 파일(.json)을 고르면, 무엇을 넣을지 보여 준 뒤 이 계정으로 저장해요. 같은 칸은 파일 내용으로 바뀌어요.</p>
    <label class="btn ghost" style="width:100%;margin-top:12px;justify-content:center;cursor:pointer">파일 고르기<input type="file" id="impFile" accept=".json,application/json" hidden></label>
    ${m.err ? `<div class="err" style="margin-top:8px">${esc(m.err)}</div>` : ""}
    ${total ? `<div class="cs-line"><small>${esc(m.name||"")}${m.made?` · 만든 때 ${esc(m.made)}`:""}${m.note?` · ${esc(m.note)}`:""}</small>${Object.entries(groups).map(([k,n]) => `<span class="tag plain">${esc(IMP_LABEL[k]||k)} ${n}</span>`).join("")}</div>
      ${m.skip ? `<div class="hint" style="margin-top:6px">받지 않는 경로 ${m.skip}건은 뺐어요</div>` : ""}
      ${m.done ? `<div class="hint" style="margin-top:8px;color:var(--green)">${m.done}건 저장했어요${m.reload?" · 회차가 바뀌어 곧 새로 고쳐져요":""}</div>`
        : m.busy ? `<div class="hint" style="margin-top:8px">저장하는 중… ${m.prog||0}/${total}</div>`
        : `<div class="ed-act" style="margin-top:10px"><button class="btn ghost" data-act="impclear">취소</button><button class="btn" data-act="impgo" style="flex:1">${total}건 가져오기</button></div>`}` : ""}
  </section>`;
}
async function importRead(file){
  S.imp = {err:""}; render();
  try{
    const j = JSON.parse(await file.text());
    if (j?.format !== "fms-import" || !j.docs || typeof j.docs !== "object") throw new Error("가져오기 파일이 아니에요(format: fms-import)");
    const docs = {}; let skip = 0;
    for (const [p, d] of Object.entries(j.docs)) { if (IMP_OK.test(p) && d && typeof d === "object" && !Array.isArray(d)) docs[p] = d; else skip++; }
    if (!Object.keys(docs).length) throw new Error("넣을 수 있는 내용이 없어요");
    S.imp = {name:file.name, made:j.made||"", note:j.note||"", docs, skip};
  }catch(e){ S.imp = {err: e.message || "파일을 읽지 못했어요"}; }
  render();
}
async function importGo(){
  const m = S.imp; if (!m?.docs || m.busy) return;
  if (!db){ m.err = "저장소에 연결되지 않았어요"; render(); return; }
  const list = Object.entries(m.docs).sort(([a],[b]) => (a==="meta/round") - (b==="meta/round"));
  m.busy = true; m.prog = 0; render();
  try{
    for (const [p, d] of list){
      if (p === "meta/round" && d.run && d.run !== RUN) m.reload = true;
      await db.doc(p).set(d); m.prog++; if (m.prog % 20 === 0) render();
    }
    m.done = m.prog; m.busy = false; toast(`기존 노트 데이터 ${m.done}건을 가져왔어요`);
    if (db.collection) db.collection("log").add({kind:"reset", name:"기존 노트에서 가져오기", from:"", to:`${m.done}건`, t:Date.now(), synced:true, by:"app"}).catch(()=>{});
  }catch(e){ m.busy = false; m.err = `저장하다 멈췄어요(${m.prog}/${list.length}). 다시 누르면 처음부터 다시 써요.`; }
  render();
}
/* 파일 내보내기(제제 2026-11-11): 공유 창(아이폰·아이패드·맥)으로 Google Drive 등에 바로 보내거나, 기기에 내려받기.
   공유 창은 버튼을 누른 그 순간에만 열 수 있어서(사파리 규칙) 파일을 먼저 만들고 → 두 번째 버튼으로 보낸다 */
const OUT = { file:null };
const outCanShare = f => { try{ return !!(navigator.canShare && navigator.share && navigator.canShare({ files:[f] })); }catch(e){ return false; } };
const outMake = (text, name) => { OUT.file = new File([text], name, { type:"application/json" }); return OUT.file; };
function outSave(){ const f = OUT.file; if (!f) return; const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast("기기에 내려받았어요"); }
function outShare(){ const f = OUT.file; if (!f) return; navigator.share({ files:[f] }).then(() => toast("보냈어요")).catch(e => { if (e?.name !== "AbortError") { toast("공유 창을 열지 못해 내려받기로 저장할게요"); outSave(); } }); }
const outButtons = (f, tag) => `<div class="outbtns" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">${outCanShare(f) ? `<button type="button" class="btn sm" data-act="outshare">공유로 보내기 (Google Drive 등)</button>` : ""}<button type="button" class="btn ghost sm" data-act="outsave">기기에 내려받기</button><button type="button" class="btn ghost sm" data-act="outclose" data-tag="${tag}">닫기</button></div><p class="hint" style="margin:6px 0 0">${esc(f.name)}${outCanShare(f) ? " · 공유 창에서 Drive를 고르면 바로 올라가요" : ""}</p>`;
/* 진행 데이터 백업(제제 2026-11-11): 체크·기록 전부를 JSON 파일로 받기 / 파일로 되돌리기.
   이 기기 캐시에서 읽어 아직 서버에 못 올라간 변경까지 담는다. 클릭 기록(uilog)은 빼고, 경로 그대로 저장 */
const BK_COLS = () => ["checks","chkscore","battles","cbattle","clofix","coordfix","cyear","contest","layslots","log","ui","names","meta","memo","calc",
  `${RUN}/clo`,`${RUN}/fac`,`${RUN}/mannequins`,`${RUN}/ui`,`${RUN}/misc`];
async function backupDownload(){
  if (!db){ toast("로그인한 상태에서 받을 수 있어요"); return; }
  S.bk = { busy:"받는 중…" }; render();
  try{
    const out = {};
    for (const c of BK_COLS()){ const col = db.collection(c); const s = col.getLocal ? await col.getLocal() : { docs:[] }; s.docs.forEach(d => { if (d.exists !== false) out[`${c}/${d.id}`] = d.data(); }); }
    const n = Object.keys(out).length; if (!n) throw new Error("empty");
    const ts = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/^(\d{8})/, "$1-");
    outMake(JSON.stringify({ kind:"fms-progress", v:1, exported:new Date().toISOString(), run:RUN, round:roundNo(), count:n, docs:out }), `fms-progress-${ts}.json`);
    S.clkOut = false; S.bk = { ready:true, msg:`${n}건 파일을 만들었어요 (${roundNo()}회차). 아래에서 보내거나 내려받으세요` };
  }catch(e){ S.bk = { msg:"백업 파일을 만들지 못했어요. 잠시 뒤 다시 해 주세요" }; }
  render();
}
function backupPick(file){
  const rd = new FileReader();
  rd.onload = () => { try{ const j = JSON.parse(rd.result); if (j.kind !== "fms-progress" || !j.docs) throw 0;
      S.bk = { pending:j, msg:`${new Date(j.exported).toLocaleString("ko-KR")}에 받은 ${j.round || "?"}회차 백업 · ${j.count}건` }; }
    catch(e){ S.bk = { msg:"진행 데이터 백업 파일이 아니에요" }; } render(); };
  rd.readAsText(file);
}
async function backupRestore(){
  const j = S.bk?.pending; if (!j || !db) return;
  S.bk = { busy:"되돌리는 중…" }; render();
  const w = Object.entries(j.docs).filter(([p]) => !/^uilog\//.test(p)).map(([p, d]) => writeSerial(p, d));
  let slow = setTimeout(() => { slow = null; S.bk = { msg:`${w.length}건을 이 기기에 되돌렸어요. 서버로 보내는 중이에요` }; render(); }, 6000);
  const r = await Promise.allSettled(w), bad = r.filter(x => x.status === "rejected").length;
  if (slow) clearTimeout(slow);
  S.bk = { msg: bad ? `${bad}건을 되돌리지 못했어요` : `${w.length}건을 되돌렸어요` }; render();
}
/* ---------- 달 기점으로 되돌리기(제제 2026-12-17) ----------
   게임을 예전 저장으로 돌렸을 때 노트도 그 달 시작 상태로. 날짜를 다른 달로 넘길 때마다(monthSnap) 이번 회차 진행 전체를 한 문서에 담아 둔다.
   담는 것: 회차 폴더의 옷·시설·마네킹·화면 값(ui)·코디(misc) 전부 + 챌린지 승리/목표 채움·패션 체크 완료 표시(공용 문서라 표시만).
   저장: ${RUN}/snap/m{년}-{월} {kind, y, m, t, j: JSON 글자}. 목록은 ${RUN}/ui/snapidx(되돌려도 안 바뀌게 묶음에서는 뺌).
   되돌리기 직전 상태는 ${RUN}/snap/before 에 한 번 더 저장 → 잘못 되돌렸으면 다시 올 수 있음 */
const SNAP_COLS = () => [`${RUN}/clo`, `${RUN}/fac`, `${RUN}/mannequins`, `${RUN}/ui`, `${RUN}/misc`];
const snapSkip = p => p === `${RUN}/ui/snapidx`;
async function snapCollect(){
  const docs = {};
  for (const c of SNAP_COLS()){ const s = await db.collection(c).getLocal(); s.docs.forEach(d => { const q = `${c}/${d.id}`; if (d.exists !== false && !snapSkip(q)) docs[q] = d.data(); }); }
  const bt = {}, fc = {};
  Object.entries(S.battleRec || {}).forEach(([k, r]) => { if (r && (r.doneRun === RUN || r.readyRun === RUN)) bt[k] = {d: r.doneRun === RUN, r: r.readyRun === RUN}; });
  Object.entries(S.chkscore || {}).forEach(([k, r]) => { if (r && r.doneRun === RUN) fc[k] = 1; });
  /* 의류 선택 줄에서 골라 둔 칩(장르·옷본·재료·옵션)도 같이(제제 2026-12-17). 공용 문서 ui/slots의 all 칸이라 따로 담음 */
  return {run: RUN, docs, bt, fc, sel: curSel()};
}
async function snapSave(key, meta){
  if (!db) return false;
  try{ const data = await snapCollect(), t = Date.now();
    const list = [...(S.snapIdx || []).filter(x => x.k !== key), {k: key, ...meta, t}]; S.snapIdx = list;
    await Promise.all([writeSerial(`${RUN}/snap/${key}`, {...meta, key, t, j: JSON.stringify(data)}), writeSerial(`${RUN}/ui/snapidx`, {list, t})]);
    return true; }catch(e){ return false; }
}
const docOnce = path => new Promise((res, rej) => { let off = null, done = false; off = db.doc(path).onSnapshot(x => { if (done) return; done = true; setTimeout(() => off?.(), 0); res(x); }, rej); });
async function snapRestore(key){
  if (!db) return;
  S.rb = {busy: "되돌리는 중…"}; render();
  try{
    const sn = await docOnce(`${RUN}/snap/${key}`); if (!sn.exists) throw new Error("none");
    const data = JSON.parse(sn.data().j); if (data.run !== RUN) throw new Error("run");
    if (key !== "before") await Promise.race([snapSave("before", {kind: "before", from: key, g: gameDate()}), new Promise(r => setTimeout(r, 8000))]);
    const w = [];
    for (const c of SNAP_COLS()){ const cur = await db.collection(c).getLocal(); cur.docs.forEach(d => { const q = `${c}/${d.id}`; if (!snapSkip(q) && !(q in data.docs)) w.push(db.collection(c).doc(d.id).delete()); }); }
    Object.entries(data.docs).forEach(([q, d]) => { if (q.startsWith(RUN + "/") && !snapSkip(q)) w.push(writeSerial(q, d)); });
    new Set([...Object.keys(S.battleRec || {}), ...Object.keys(data.bt || {})]).forEach(k => { const r = {...(S.battleRec[k] || {})}, want = data.bt?.[k] || {}, hadD = r.doneRun === RUN, hadR = r.readyRun === RUN;
      if (hadD === !!want.d && hadR === !!want.r) return;
      if (want.d) r.doneRun = RUN; else if (hadD) delete r.doneRun;
      if (want.r) r.readyRun = RUN; else if (hadR) delete r.readyRun;
      w.push(writeSerial(`battles/b${k}`, {...r, t: Date.now(), by: "app"})); });
    new Set([...Object.keys(S.chkscore || {}), ...Object.keys(data.fc || {})]).forEach(k => { const r = {...(S.chkscore[k] || {})}, had = r.doneRun === RUN, want = !!data.fc?.[k];
      if (had === want) return; if (want) r.doneRun = RUN; else delete r.doneRun;
      w.push(writeSerial(`chkscore/k${k}`, {...r, t: Date.now(), by: "app"})); });
    if (data.sel){ const a = {cat: data.sel.cat || [], pat: data.sel.pat || [], mat: data.sel.mat || [], opt: data.sel.opt || []};
      clearTimeout(selTimer); selPending = false; Object.entries(ROWF).forEach(([k, f]) => { S[f] = [...a[k]]; }); selSig = JSON.stringify(curSel());
      S.cloSlot = {...S.cloSlot, all: a, ...a}; w.push(writeSerial("ui/slots", {slot: S.cloSlot})); }
    let slow = setTimeout(() => { slow = null; S.rb = {busy: `${w.length}건을 이 기기에 되돌렸어요. 서버로 보내는 중이에요`}; render(); }, 6000);
    const res = await Promise.allSettled(w), bad = res.filter(x => x.status === "rejected").length; if (slow) clearTimeout(slow);
    if (bad){ S.rb = {msg: `${bad}건을 되돌리지 못했어요. 다시 눌러 주세요`}; render(); return; }
    toast("되돌렸어요"); setTimeout(() => location.reload(), 700);
  }catch(e){ S.rb = {msg: "되돌리지 못했어요. 잠시 뒤 다시 해 주세요"}; render(); }
}
/* 통째 저장이 없는 지난 달(이 기능 전에 넘긴 달): 변경 기록(log)을 거꾸로 되감아 옷·시설 완료 체크만. 날짜·랭크는 그 달 기록 값으로 */
async function logRewind(k){
  if (!db) return; const rec = S.months?.[k]; if (!rec?.t) return;
  S.rb = {busy: "되감는 중…"}; render();
  try{
    await Promise.race([snapSave("before", {kind: "before", from: `log:${k}`, g: gameDate()}), new Promise(r => setTimeout(r, 8000))]);
    let L; try{ L = (await db.collection("log").orderBy("t", "desc").limit(3000).getServer()).docs.map(d => d.data()); }catch(e){ L = S.logs || []; }
    const first = {}; L.filter(l => (l.kind === "fac" || l.kind === "clo") && l.t > rec.t && typeof l.from === "boolean").sort((a, b) => b.t - a.t).forEach(l => { first[`${l.kind}|${l.id}`] = l.from; });
    const w = []; Object.entries(first).forEach(([key, from]) => { const [kind, id] = key.split("|"), store = kind === "fac" ? S.fac : S.clo, cur = store[id] || {};
      if (!!cur.done !== from) w.push(writeSerial(`${RUN}/${kind}/${kind[0]}${id}`, {...cur, done: from})); });
    const [y, m] = k.split("-").map(Number), M = Object.fromEntries(Object.entries(S.months).filter(([q]) => mOrd(q) <= mOrd(k)));
    w.push(writeSerial(`${RUN}/ui/now`, {...mqNow(), year: y, month: m, ...(rec.rank != null ? {rank: rec.rank} : {}), t: Date.now()}), writeSerial(`${RUN}/ui/months`, {m: M, t: Date.now()}));
    const res = await Promise.allSettled(w), bad = res.filter(x => x.status === "rejected").length;
    if (bad){ S.rb = {msg: `${bad}건을 되돌리지 못했어요. 다시 눌러 주세요`}; render(); return; }
    toast(`옷·시설 ${w.length - 2}건을 되돌렸어요`); setTimeout(() => location.reload(), 700);
  }catch(e){ S.rb = {msg: "되돌리지 못했어요. 잠시 뒤 다시 해 주세요"}; render(); }
}
function rollbackCard(){
  const r = S.rb || {}, idx = S.snapIdx || [], has = new Set(idx.filter(x => x.kind === "month").map(x => x.k));
  const keys = Object.keys(S.months || {}).sort((a, b) => mOrd(b) - mOrd(a)), before = idx.find(x => x.k === "before");
  const when = t => t ? new Date(t).toLocaleString("ko-KR", {month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"}) : "";
  const row = (id, label, sub, full) => { const ask = S.rbAsk === id;
    return `<div class="rb-row ${ask ? "ask" : ""}"><span class="rb-l"><b>${label}</b><small>${sub}</small></span>${full ? `<span class="tag rb-full">전체</span>` : `<span class="tag plain">옷·시설만</span>`}${ask ? `<button type="button" class="chip sm" data-act="rbno">취소</button><button type="button" class="chip sm on rb-go" data-rbok="${id}">되돌리기</button>` : `<button type="button" class="chip sm" data-rbask="${id}" ${r.busy ? "disabled" : ""}>되돌리기</button>`}</div>`; };
  return `<section class="card rbcard">
    <div class="sec-h"><h2>달 기점으로 되돌리기</h2><button type="button" class="chip sm" data-act="rbfold" aria-expanded="${!!S.rbOpen}">${keys.length}달 ${S.rbOpen ? "접기 ▴" : "펼치기 ▾"}</button></div>
    ${!S.rbOpen ? "" : `<p class="hint" style="margin:0 0 8px">게임을 예전 저장으로 돌렸을 때, 노트도 그 달을 시작할 때의 상태로 되돌려요. <b>전체</b> = 옷·시설·아이템·코디·챌린지·패션 체크·랭크·날짜·의류 선택 칩까지 전부, <b>옷·시설만</b> = 통째 저장이 없던 달이라 옷·시설 완료 체크와 날짜·랭크만. 되돌리기 직전 상태는 따로 저장해 둬요.</p>
    ${r.busy ? `<p class="hint" style="margin:0 0 8px">${esc(r.busy)}</p>` : ""}${r.msg ? `<p class="hint" style="margin:0 0 8px">${esc(r.msg)}</p>` : ""}
    <div class="rb-list">${before ? row("s:before", "되돌리기 직전 상태", `${when(before.t)} 저장${before.g?.y ? ` · ${before.g.y}년 ${before.g.m || "?"}월` : ""}`, true) : ""}${keys.map(k => { const [y, m] = k.split("-"), full = has.has(`m${k}`); return row(full ? `s:m${k}` : `l:${k}`, `${y}년 ${m}월 시작`, when(S.months[k].t), full); }).join("") || `<div class="hint">아직 넘긴 달이 없어요</div>`}</div>`}
  </section>`;
}
function backupCard(){
  const b = S.bk || {};
  return `<section class="card">
    <div class="sec-h"><h2>진행 데이터 백업</h2><span>체크·기록 전부</span></div>
    <p class="hint" style="margin:0">서버 저장이 불안할 때 쓰는 비상용이에요. <b>파일로 받기</b>는 이 기기에 있는 최신 상태(아직 서버에 못 올라간 것 포함)를 JSON으로 받아요. <b>파일로 되돌리기</b>는 그 파일 내용으로 덮어써요. 파일 고르는 창에서 Google Drive에 둔 백업도 고를 수 있어요.</p>
    <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn ghost sm" data-act="bkdown" ${b.busy?"disabled":""}>파일로 받기</button>
      <label class="btn ghost sm">파일로 되돌리기<input type="file" id="bkFile" accept="application/json,.json" hidden></label>
    </div>
    ${b.busy ? `<p class="hint" style="margin:8px 0 0">${b.busy}</p>` : ""}
    ${b.msg ? `<p class="hint" style="margin:8px 0 0">${esc(b.msg)}</p>` : ""}
    ${b.ready && OUT.file ? outButtons(OUT.file, "bk") : ""}
    ${b.pending ? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-act="bkno">취소</button><button type="button" class="btn sm danger" data-act="bkok">이 파일로 덮어쓰기</button></div><p class="hint" style="margin:6px 0 0">지금 체크 상태가 파일 내용으로 바뀌어요. 덮어쓰기 전에 지금 상태도 '파일로 받기'로 받아 두면 안전해요.</p>` : ""}
  </section>`;
}
function viewLog(){
  const pend = pendingList();
  const hist = S.logs.slice(0, S.logAll ? 500 : 30);
  /* 번역 이름 수정 카드는 안 써서 숨김(제제 2026-12-16). 시트에 반영할 변경은 접힌 채로 시작(기억 안 함) */
  return `${importCard()}${resetCard()}<section class="card">
    <div class="sec-h"><h2>시트에 반영할 변경</h2><button type="button" class="chip sm" data-act="syncfold" aria-expanded="${!!S.syncOpen}">${pend.length}건 ${S.syncOpen ? "접기 ▴" : "펼치기 ▾"}</button></div>
    ${S.syncOpen ? `
    <p style="margin:0;color:var(--fg2);font-size:14px">여기 쌓인 변경은 아직 구글 시트에 들어가지 않았어요. 대화에서 "시트에 반영해줘"라고 하면 이 목록대로 넣어 드려요.</p>
    ${pend.length ? `<div class="flushlist" style="margin-top:12px">${pend.map(p => `<div class="log"><span class="ic">${ICON.up}</span><div class="body"><div class="t">${esc(p.kind==="rename"||p.kind==="person"||p.kind==="cloname"?p.from:p.name)}</div><div class="s">${kindLabel[p.kind]} · ${esc(valLabel(p,p.from))} → <b style="color:var(--fg)">${esc(valLabel(p,p.to))}</b></div></div><span class="s" style="font-size:12px;color:var(--fg3)">${fmtT(p.t)}</span></div>`).join("")}</div>
    ${S.confirmSync ? `<div class="confirm"><span style="flex:1;min-width:160px">시트에 직접 옮겼다면 반영 완료로 표시할게요.</span><button class="btn sm ghost" data-act="sync-cancel">취소</button><button class="btn sm" data-act="sync-ok">반영 완료</button></div>`
      : `<div style="margin-top:12px"><button class="btn ghost" data-act="sync-ask" style="width:100%">직접 반영했어요</button></div>`}`
    : `<div class="empty" style="padding:20px 0 4px">모두 시트와 같아요</div>`}` : ""}
  </section>
  <section class="card">
    <div class="sec-h"><h2>최근 기록</h2><button type="button" class="chip sm" data-act="logfold" aria-expanded="${!!S.logOpen}">${S.logs.length}건 ${S.logOpen ? "접기 ▴" : "펼치기 ▾"}</button></div>
    ${!S.logOpen ? "" : hist.length ? `<div class="flushlist">${hist.map(l => `<div class="log"><span class="ic ${l.synced?"ok":""}">${l.synced?ICON.ok:ICON.log.replace('viewBox','width="18" height="18" viewBox')}</span><div class="body"><div class="t">${esc(l.kind==="rename"||l.kind==="person"||l.kind==="cloname"?l.from:l.name)}</div><div class="s">${kindLabel[l.kind]} · ${esc(valLabel(l,l.from))} → ${esc(valLabel(l,l.to))}${l.by==="chat"?" · 대화":""}${l.synced?" · 시트 반영됨":""}</div></div><span class="s" style="font-size:12px;color:var(--fg3)">${fmtT(l.t)}</span></div>`).join("")}</div>` : `<div class="empty">아직 바꾼 내용이 없어요. 시설이나 옷을 체크하면 여기에 남아요.</div>`}
    ${S.logOpen&&S.logs.length>30&&!S.logAll?`<button class="more" data-act="log-all">전체 기록 보기</button>`:""}
  </section>`;
}

/* ---------- 메인 ---------- */
const nf0 = n => n.toLocaleString("ko-KR");
const GS_BY = Object.fromEntries(((DATA.gs||{}).items||[]).map(x => [x[0], x]));
const coordPieces = c => { const cm = cloRenamed(); return [["상의",withClo(c.t,cm)],["하의",withClo(c.b,cm)],["아우터",withClo(c.o,cm)],["액세서리",withClo(c.a,cm)]].filter(x => x[1]); };
function homeSearch(q){
  const ql = q.toLowerCase(), has = v => String(v||"").toLowerCase().includes(ql);
  const clo = DATA.clo.filter(c => [c.n,cloName(c),c.p,c.m,c.o,c.col,c.tg,optOf(c).guest,optOf(c).like,optOf(c).likeDetail].some(has))
    .sort((a,b) => (has(cloName(b))&&cloName(b).startsWith(q)) - (has(cloName(a))&&cloName(a).startsWith(q)) || (b.done!==null) - (a.done!==null) || a.id-b.id);
  const ppl = {}; DATA.coord.forEach(c => { const n = curPerson(c.pb); if (has(n) || has(c.r) || coordPieces(c).some(x => has(x[1]))) (ppl[n] = ppl[n] || []).push(c); });
  const fac = DATA.fac.filter(f => has(facName(f)) || needOf(f).some(has));
  const chk = DATA.checks.map((c,oi) => ({c,oi})).filter(({c,oi}) => has(checkName(oi)) || c.b.some(has));
  return {clo, ppl, fac, chk};
}
const moreBtn = (n, go, label) => n > 0 ? `<button class="hmore" data-hgo="${go}">${label} ${n}개 더 보기 ${ICON.chev}</button>` : "";
function homeResults(q){
  const r = homeSearch(q);
  const pNames = Object.keys(r.ppl);
  const total = r.clo.length + pNames.length + r.fac.length + r.chk.length;
  if (!total) return `<div class="hempty">'${esc(q)}'(으)로 찾은 게 없어요. 옷 이름, 손님 이름, 시설, 옵션으로 찾아보세요.</div>`;
  const grp = (title, n, body) => n ? `<div class="hgrp"><div class="hgrp-h"><span>${title}</span><b>${n}</b></div>${body}</div>` : "";
  const cloRow = c => { const tr = true, d = cloDone(c), o = S.homeOpen==="c"+c.id; const gg = GS_BY[c.id], g = gg ? [gg[1], gg[2]] : null;
    const inCoord = DATA.coord.filter(x => coordPieces(x).some(p => p[1]===cloName(c) || p[1]===c.n));
    return `<div class="hrow ${o?"open":""}">
      <div class="row ${d?"done":""}">
        ${tr ? `<button data-tclo="${c.id}" aria-pressed="${!!d}" aria-label="${esc(cloName(c))} 완료 바꾸기">${ck(d)}</button>` : `<span class="ck ghost" aria-hidden="true"></span>`}
        <button class="body" data-hopen="c${c.id}" style="text-align:left">
          <div class="t"><span class="item-number">#${String(c.id).padStart(3,"0")}</span><span class="n">${esc(cloName(c))}</span><span class="tag">${esc(c.c)}</span>${SP_OPTS.includes(c.o)?semTag("sp",spIc()+esc(c.o)):""}</div>
          <div class="s">${[c.p,c.m,c.o].filter(Boolean).map(esc).join(" · ")}</div>${optLine(c)}
        </button>${ICON.chev}
      </div>
      ${o ? `<div class="detail"><dl class="kv">
        <dt>색</dt><dd>${esc(c.col)||"-"}</dd><dt>계절</dt><dd>${esc(c.s)||"-"}</dd><dt>태그</dt><dd>${esc(c.tg)||"-"}</dd>
        ${g?`<dt>품질·매력</dt><dd>${g[0]} · ${g[1]}</dd>`:""}
        ${inCoord.length?`<dt>코디 요청</dt><dd>${inCoord.map(x => esc(coordName(x)+" "+x.r)).join("<br>")}</dd>`:""}
      </dl></div>` : ""}
    </div>`; };
  const pRow = n => { const dn = S.coordDone.includes(n), list = r.ppl[n], o = S.homeOpen==="p"+n;
    return `<div class="hrow ${o?"open":""}">
      <div class="row ${dn?"done":""}">
        <button data-cdone="${esc(n)}" aria-label="${esc(n)} ${dn?"완료 취소":"코디 완료"}">${ck(dn)}</button>
        <button class="body" data-hopen="p${esc(n)}" style="text-align:left">
          <div class="t"><span class="n">${esc(n)}</span><span class="tag blue">코디 ${list.length}건</span></div>
          <div class="s">${list.map(c => esc((c.ps?c.ps+" ":"")+c.r)).join(" · ")}</div>
        </button>${ICON.chev}
      </div>
      ${o ? `<div class="detail">${list.map(c => `<div class="hcoord"><div class="who"><span class="tag">${esc(c.ps||"-")}</span>${esc(c.r)}</div><div class="pills">${coordPieces(c).map(([k,v]) => `<span class="pill"><span class="pk">${k}</span>${esc(v)}</span>`).join("")}</div>${c.e?`<div class="note">${esc(c.e)}</div>`:""}</div>`).join("")}</div>` : ""}
    </div>`; };
  const fRow = f => { const d = facDone(f);
    return `<div class="hrow"><div class="row ${d?"done":""}">
      <button data-tfac="${f.id}" aria-label="${esc(facName(f))} 완료 바꾸기">${ckFac(f)}</button>
      <div class="body"><div class="t"><span class="n">${esc(facName(f))}</span>${typeTag(f.type)}${fcTag(f)}</div>
      <div class="s">${needLine(f)}</div></div></div></div>`; };
  const kRow = ({c,oi}) => `<div class="hrow"><button class="row" data-fcgo="${oi}" style="text-align:left"><span class="fcnum">${oi+1}</span><div class="body"><div class="t"><span class="n">${esc(checkName(oi))}</span><span class="tag blue">${esc(c.req)}</span></div><div class="s">${c.b.filter(x=>x&&x!=="-").map(esc).join(" · ")}${c.reward?" · 보상 "+esc(c.reward):""}</div>${scoreLine(oi)}</div>${ICON.chev}</button></div>`;
  return grp("옷", r.clo.length, r.clo.slice(0,5).map(cloRow).join("") + moreBtn(r.clo.length-5, "cloq", "의류 탭에서"))
    + grp("코디 손님", pNames.length, pNames.slice(0,4).map(pRow).join("") + moreBtn(pNames.length-4, "coordq", "코디 탭에서"))
    + grp("시설", r.fac.length, r.fac.slice(0,4).map(fRow).join("") + moreBtn(r.fac.length-4, "facq", "시설 탭에서"))
    + grp("패션 체크", r.chk.length, r.chk.slice(0,3).map(kRow).join(""));
}
function homeTodo(){
  const fOpen = DATA.fac.filter(f => !facDone(f)), fPart = fOpen.filter(facPartial).length;
  const tr = DATA.clo.filter(c => c.done !== null), cOpen = tr.filter(c => !cloDone(c)).length;
  const ppl = peopleNow(), pOpen = ppl.filter(n => !S.coordDone.includes(n)).length;
  const spOpen = SP.filter(c => !cloDone(c)).length;
  const tile = (go, label, left, total, sub) => { const pct = total ? Math.round((total-left)/total*100) : 100;
    return `<button class="tile" data-hgo="${go}"><span class="tk">${label}</span><span class="tv">${left}<small>${left?"남음":"끝"}</small></span><span class="ts">${sub}</span><span class="bar"><i style="width:${pct}%"></i></span></button>`; };
  return `<section class="card">
    <div class="sec-h"><h2>남은 할 일</h2><span>누르면 미완료만 모아서 열려요</span></div>
    <div class="tiles">
      ${tile("fac", "시설", fOpen.length, DATA.fac.length, `${DATA.fac.length}곳 중${fPart?` · 일부 ${fPart}`:""}`)}
      ${tile("clo", "신규 손님 옷", cOpen, tr.length, `${tr.length}벌 중`)}
      ${tile("coord", "코디 손님", pOpen, ppl.length, `${ppl.length}명 중`)}
      ${tile("sp", "특수 옵션", spOpen, SP.length, `${SP.length}벌 중`)}
    </div>
  </section>`;
}
/* 기억할 것: 펌프킨 숍 리셋(시작 월부터 4개월마다), 손님 활동 목록 리셋 월(직접 고름) */
const MEMO_DEF = {pumpkin:null, guest:[1,6,10]};
const memoNow = () => ({...MEMO_DEF, ...(S.memo||{})});
const pumpkinMonths = m => m ? [0,1,2].map(i => (m - 1 + i*4) % 12 + 1).sort((a,b)=>a-b) : [];
const monthsText = (ms, hot) => ms.length ? ms.map(m => `<span class="mchip ${m===hot?"hot":""}">${m}월</span>`).join("") : "";
function memoSave(patch){ S.memo = {...memoNow(), ...patch}; render(); if (db) writeSerial("memo/reset", S.memo).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
/* 게임 날짜(제제 2026-11-18, 월은 2026-11-19 다시 넣음): 1년 4월 ~ 10년 3월(시작 달은 2026-11-24 제제 확인). runs/rN/ui/now 의 year·month.
   진행도 = 지난 달 수 / 107. 월을 아직 안 고른 경우는 4월로 셈 */
const GAME_MONTHS = 107;
const gameDate = () => { const n = S.now || {}; return n.year ? { y:+n.year, m:n.month ? +n.month : null } : null; };
const gamePct = d => d ? Math.max(0, Math.min(100, Math.round(((d.y - 1) * 12 + ((d.m || 4) - 4)) / GAME_MONTHS * 100))) : null;
function gameDatePanel(){
  const d = gameDate() || { y:null, m:null }, pct = gamePct(gameDate());
  return `<div class="gdate"><div class="sublbl gd-ttl" style="margin:0 0 6px"><span>지금 게임 날짜 <span class="hint">${d.y ? `${d.y}년${d.m ? ` ${d.m}월` : ""} · 진행 ${pct}%` : "아직 안 정함"}</span></span><button type="button" class="chip sm gd-next" title="1년 4월 ~ 10년 3월" data-act="gdnext">다음 달 ▸</button></div>
    <div class="gd-row"><span class="gd-k">년</span><div class="numpad gd-pad">${Array.from({length:10}, (_, i) => i + 1).map(n => `<button type="button" class="${d.y===n?"on":""}" data-gdy="${n}" aria-pressed="${d.y===n}">${n}</button>`).join("")}</div></div>
    <div class="gd-row"><span class="gd-k">월</span><div class="numpad gd-pad">${Array.from({length:12}, (_, i) => i + 1).map(n => `<button type="button" class="${d.m===n?"on":""}" data-gdm="${n}" aria-pressed="${d.m===n}">${n}</button>`).join("")}</div></div>
    ${d.y ? `<div class="gd-bar"><span style="width:${pct}%"></span></div>` : ""}</div>`;
}
function homeMemo(view){
  const m = memoNow(), ed = !view && !!S.memoEdit, pk = pumpkinMonths(m.pumpkin), gs = [...(m.guest||[])].sort((a,b)=>a-b);
  const grid = (attr, on) => `<div class="mgrid">${Array.from({length:12}, (_,i) => i+1).map(n => `<button type="button" class="chip sm ${on(n)?"on":""}" data-${attr}="${n}" aria-pressed="${on(n)}">${n}월</button>`).join("")}</div>`;
  const rows = `<div class="memo">
      <div class="mrow ${S.mFlash?.pk ? "flash" : ""}"><div class="mh"><b>펌프킨 숍 리셋</b><span>4개월마다</span></div>
        <div class="mv">${pk.length ? monthsText(pk, S.mFlash?.pk) : `<span class="hint">아직 모름 · ${view?"메인 리셋 주기에서 고를 수 있어요":"수정에서 열린 월을 골라 주세요"}</span>`}</div>
        ${ed ? `<div class="hint" style="margin:8px 0 6px">열린 월 하나를 고르면 4개월 간격으로 채워요</div>${grid("mpk", n => pk.includes(n))}` : ""}</div>
      <div class="mrow ${S.mFlash?.gs ? "flash" : ""}"><div class="mh"><b>손님 활동 목록 리셋</b><span>회차마다 확인</span></div>
        <div class="mv">${gs.length ? monthsText(gs, S.mFlash?.gs) : `<span class="hint">고른 월 없음</span>`}</div>
        ${ed ? `<div class="hint" style="margin:8px 0 6px">리셋되는 월을 모두 골라요</div>${grid("mgs", n => gs.includes(n))}` : ""}</div>
    </div>`;
  if (view) return rows;
  return `<section class="card">
    <div class="sec-h"><h2>리셋 주기</h2><button class="chip sm ${ed?"on":""}" data-act="memoedit" aria-pressed="${ed}">${ed?"완료":`${ICON.pen}수정`}</button></div>
    ${rows}
  </section>`;
}
function homeRecent(){
  const list = S.logs.filter(l => ["fac","clo","rename","person","cloname","clofix","coordreq"].includes(l.kind)).slice(0, 6);
  const canUndo = l => { if (l.kind==="fac"){ const f = DATA.fac.find(x => x.id===l.id); return f && facDone(f)===l.to; } if (l.kind==="clo"){ const c = DATA.clo.find(x => x.id===l.id); return c && cloDone(c)===l.to; } return false; };
  const o = !!S.homeRc, last = list[0];
  return `<section class="card fold-card ${o?"open":""}">
    <button class="fold-h" data-act="hrc" aria-expanded="${o}"><span class="fold-ic rcic">${ICON.ok}</span><span class="fold-t"><b>최근에 바꾼 것</b><span>${last ? `${esc(last.kind==="rename"||last.kind==="person"||last.kind==="cloname"?last.to:last.name)} · ${fmtT(last.t)}` : "아직 없음"}</span></span>${ICON.chev}</button>
    ${o ? `<div class="fold-b">${list.length ? `<div class="rlist">${list.map(l => `<div class="rrow">
      <span class="rdot ${l.to===true?"on":""}" aria-hidden="true">${l.to===true?ICON.ok:""}</span>
      <div class="body"><div class="t">${esc(l.kind==="rename"||l.kind==="person"||l.kind==="cloname"?l.from+" → "+l.to:l.name)}</div><div class="s">${kindLabel[l.kind]} · ${l.kind==="fac"||l.kind==="clo" ? (l.to?"완료로 체크":"미완료로 되돌림") : l.kind==="clofix"||l.kind==="coordreq" ? `${esc(l.from)} → ${esc(l.to)}` : "이름 변경"} · ${fmtT(l.t)}</div></div>
      ${canUndo(l) ? `<button class="btn sm ghost" data-hundo="${l._id}">되돌리기</button>` : ""}
    </div>`).join("")}</div>` : `<div class="hempty">체크하거나 이름을 바꾸면 여기에 최근 6개가 남아요.</div>`}<button class="linkbtn" data-hgo="log" style="display:block;margin:10px auto 0">전체 기록 보기</button></div>` : ""}
  </section>`;
}
/* 클리어 포인트 계산기 — 3회차 10년 점수 발표(합계 23,465)로 맞춰 본 공식
   최종 자금÷5,000 · 팔로워×1 · 옷 파라미터×3÷1,000 · 손님 파라미터×3÷100 · 시설 업그레이드×5 (모두 소수점 버림)
   옷 파라미터 = 만든 옷 전부의 (품질+매력) 합계 ≈ 만든 옷 수 × (평균 품질 + 평균 매력) */
const CP_FREE = [
  ["money", "최종 자금", v => Math.floor(v/5000), "5,000G = 1점"],
  ["follow", "가게 팔로워", v => v, "1명 = 1점"],
  ["cloParam", "옷 파라미터", v => Math.floor(v*3/1000), "1,000 = 3점"],
  ["guestParam", "손님 파라미터", v => Math.floor(v*3/100), "100 = 3점"],
  ["upg", "시설 업그레이드", v => v*5, "2회 = 10점"],
];
const CP_CAP = [
  ["made", "만든 옷 개수", 5, () => 391],
  ["rank", "가게 랭크", 30, () => 10],
  ["guests", "발견한 손님 수", 15, () => new Set(DATA.clo.map(c => optOf(c).guest).filter(Boolean)).size],
  ["trophy", "트로피 획득", 50, () => 33],
  ["bld", "획득한 건물", 8, () => DATA.fac.length],
  ["battle", "클리어한 배틀", 40, () => DATA.battles.length + (DATA.battlesExtra||[]).length],
  ["fc", "클리어한 패션 체크", 25, () => DATA.checks.length + (DATA.checksExtra||[]).length],
  ["wish", "대성공한 요청", 5, () => Math.max(0, peopleNow().length*4 - 10)],
  ["exam", "합격한 자격시험", 35, () => DATA.up.staff.length*2],
];
const CP_SRC = {made:"가게 정보", rank:"가게 정보", trophy:"가게 정보", guests:"신규 손님 수", bld:"노트 시설 수", battle:"사이트 배틀 수(챌린지+다른 가게)", fc:"사이트 체크 수(모델 체크 포함)", wish:"코디 인원×4−10", exam:"직원 14명×2"};
const cpRaw = k => { const v = S.cp?.[k]; if (v !== undefined && v !== "") return v; const d = CP_CAP.find(x => x[0]===k)?.[3]; return d ? d() : ""; };
const cpNum = k => Number(String(cpRaw(k)).replace(/[^\d]/g,"")) || 0;
function cpCalc(){
  const free = Object.fromEntries(CP_FREE.map(([k,,f]) => [k, f(cpNum(k))]));
  const cap = Object.fromEntries(CP_CAP.map(([k,,m]) => [k, cpNum(k)*m]));
  const fs = Object.values(free).reduce((a,b)=>a+b,0), cs = Object.values(cap).reduce((a,b)=>a+b,0);
  return {free, cap, fs, cs, total: fs+cs, missing: CP_CAP.filter(([k]) => cpRaw(k)==="").length};
}
/* 옷 파라미터 추정: 만든 옷 수 × (평균 품질 + 평균 매력). 평균은 회차 연계 칸 값 */
function cpEstText(){
  const n = cpNum("made"), q = ihNum("q"), c = ihNum("c");
  if (!n || !(q || c)) return "파라미터는 옷 전체·손님 전체 합계예요. 회차 연계에 옷 평균 품질·매력을 넣으면 옷 파라미터를 추정해 드려요.";
  const v = n*(q+c);
  return `옷 파라미터 추정: 만든 옷 ${nf0(n)}벌 × (품질 ${nf0(q)} + 매력 ${nf0(c)}) ≈ ${nf0(v)} → ${nf0(Math.floor(v*3/1000))}점 · 평균이 소수점 아래를 버린 값이라 실제는 조금 더 높아요`;
}
function cpRefresh(){
  const est = document.getElementById("cpEst"); if (est) est.textContent = cpEstText();
  const r = cpCalc();
  Object.entries({...r.free, ...r.cap}).forEach(([k,v]) => { const el = document.getElementById("cpv-"+k); if (el) el.textContent = nf0(v); });
  const t = document.getElementById("cpTotal"); if (t) t.textContent = nf0(r.total);
  const sp = document.getElementById("cpSplit"); if (sp) sp.textContent = `올릴 항목 ${nf0(r.fs)} · 천장 항목 ${nf0(r.cs)}${r.missing?` · 천장 ${r.missing}칸 비어 있음`:""}`;
}
let cpT = null;
function cpSave(){ clearTimeout(cpT); cpT = setTimeout(() => { if (db) writeSerial("calc/clear", S.cp).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }, 600); }
function homeClear(){
  const o = !!S.homeCp, r = cpCalc(), co = !!S.cpCapOpen;
  const row = (k, label, hint, pts) => `<div class="cprow"><label for="cp-${k}"><b>${label}</b><span>${hint}</span></label><input class="field" id="cp-${k}" inputmode="numeric" autocomplete="off" value="${esc(cpRaw(k))}" placeholder="0"><span class="cpv" id="cpv-${k}">${nf0(pts)}</span></div>`;
  return `<section class="card fold-card ${o?"open":""}">
    <button class="fold-h" data-act="hcp" aria-expanded="${o}">
      <span class="fold-ic">${ICON.spark}</span>
      <span class="fold-t"><b>클리어 포인트</b><span>합계 ${nf0(r.total)}점</span></span>${ICON.chev}
    </button>
    ${o ? `<div class="fold-b">
      <div class="cptot"><span class="cpt" id="cpTotal">${nf0(r.total)}</span><span class="hint" id="cpSplit">올릴 항목 ${nf0(r.fs)} · 천장 항목 ${nf0(r.cs)}${r.missing?` · 천장 ${r.missing}칸 비어 있음`:""}</span></div>
      <div class="sublbl">올릴 항목</div>
      <div class="cpgrid">${CP_FREE.map(([k,l,,h]) => row(k, l, h, r.free[k])).join("")}</div>
      <div class="hint" style="margin-top:6px" id="cpEst">${cpEstText()}</div>
      <div class="fhead" style="margin:16px 0 8px"><span class="sublbl" style="margin:0">천장 항목</span><button class="chip sm fold" data-act="cpcap" aria-expanded="${co}">${co?"접기 ▴":"펼치기 ▾"}</button></div>
      ${co ? `<div class="cpgrid">${CP_CAP.map(([k,l,m,d]) => row(k, l, `×${m}${d?` · ${CP_SRC[k]||"노트 기준"}`:""}`, r.cap[k])).join("")}</div>
      <div class="hint" style="margin-top:6px">한 번 넣어 두면 저장돼요. "노트 기준"은 노트에 있는 목록 수로 채워 둔 값이라 게임과 다르면 고쳐 주세요.</div>` : ""}
    </div>` : ""}
  </section>`;
}
/* 회차 연계(인계) 계산 — 클리어 포인트와는 별개
   돈·포인트는 100점마다 20%씩 최대 3회(60%), 옷·점원 파라미터는 50점에 20%. 이어지는 값은 소수점 아래 버림 */
const IH_ITEMS = [
  ["money", "돈 20%", 100, 3], ["pts", "포인트 20%", 100, 3],
  ["clo", "옷 파라미터 20%", 50, 1], ["staff", "점원 파라미터 20%", 50, 1],
  ["rnd", "랜덤 옵션", 30, 1], ["facSeed", "시설 인기 UP 씨앗", 30, 1], ["cloSeed", "옷 매력 UP 씨앗", 30, 1],
];
const IH_ST = [["a","접객"],["b","속도"],["c","솜씨"]];
const ihStaffName = i => DATA.up.staff[i].replace(/\s*\(.*\)$/, "");
const ihNum = k => Number(String(S.ih?.[k] ?? "").replace(/[^\d]/g,"")) || 0;
const ihBuy = k => Math.max(0, Math.min(IH_ITEMS.find(x => x[0]===k)[3], Number(S.ih?.["b_"+k]) || 0));
function ihCalc(){
  const cost = IH_ITEMS.reduce((a,[k,,c]) => a + ihBuy(k)*c, 0), picked = IH_ITEMS.filter(([k]) => ihBuy(k)).length;
  const st = DATA.up.staff.flatMap((_,i) => IH_ST.map(([k]) => S.ih?.[`s${i}${k}`])).filter(v => v !== undefined && v !== "").map(v => Number(String(v).replace(/[^\d]/g,"")) || 0);
  const staffAvg = st.length ? st.reduce((a,b)=>a+b,0)/st.length : ihNum("sa");
  const pct = k => ihBuy(k)*20, carry = (v, k) => Math.floor(v * pct(k) / 100);
  const out = {money: carry(ihNum("money"), "money"), pts: carry(ihNum("pts"), "pts"), q: carry(ihNum("q"), "clo"), c: carry(ihNum("c"), "clo"), sa: carry(staffAvg, "staff")};
  DATA.up.staff.forEach((_,i) => IH_ST.forEach(([k]) => out[`s${i}${k}`] = carry(ihNum(`s${i}${k}`), "staff")));
  return {cost, picked, staffAvg, stN: st.length, out, pct};
}
const ihVal = (r, k, buyKey) => r.pct(buyKey) ? `+${nf0(r.out[k])}` : "미선택";
function ihRefresh(){
  IHN.forEach(it => { const el = document.getElementById("ihn-" + it[0]); if (el){ const [a, b] = ihnText(it); el.innerHTML = `<b${a ? "" : ' class="none"'}>${a || "—"}</b><small>${b}</small>`; } });
  const r = ihCalc(), keys = {money:"money", pts:"pts", q:"clo", c:"clo", sa:"staff"};
  Object.entries(keys).forEach(([k,b]) => { const el = document.getElementById("ihv-"+k); if (el){ el.textContent = ihVal(r, k, b); el.classList.toggle("off", !r.pct(b)); } });
  DATA.up.staff.forEach((_,i) => IH_ST.forEach(([k]) => { const el = document.getElementById(`ihv-s${i}${k}`); if (el){ el.textContent = r.pct("staff") ? `→ +${nf0(r.out[`s${i}${k}`])}` : ""; } }));
  const est = document.getElementById("cpEst"); if (est) est.textContent = cpEstText();
  const a = document.getElementById("ihSA"); if (a) a.textContent = r.stN ? `점원별 ${r.stN}칸 평균 ${nf0(Math.floor(r.staffAvg))}` : "미션 화면 평균";
}
let ihT = null;
function ihSave(){ clearTimeout(ihT); ihT = setTimeout(() => { if (db) writeSerial("calc/carry", S.ih).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }, 600); }
function homeCarry(){
  const o = !!S.homeIh, r = ihCalc(), so = !!S.ihStaffOpen;
  const buyRow = ([k, l, c, max]) => { const n = ihBuy(k);
    return `<div class="ihbuy ${n?"on":""}"><span class="ihl"><b>${l}</b><span>${c}점${max>1?` · 최대 ${max}번`:""}</span></span>
      ${max>1 ? `<span class="seg ihseg">${[0,1,2,3].map(v => `<button class="${n===v?"on":""}" data-ihb="${k}" data-v="${v}" aria-pressed="${n===v}">${v?v*20+"%":"안 함"}</button>`).join("")}</span>`
              : `<button class="chip sm ${n?"on":""}" data-ihb="${k}" data-v="${n?0:1}" aria-pressed="${!!n}">${n?"선택함":"선택"}</button>`}</div>`; };
  const row = (k, label, hint, b) => `<div class="cprow ihrow"><label for="ih-${k}"><b>${label}</b><span${k==="sa"?' id="ihSA"':""}>${hint}</span></label><input class="field" id="ih-${k}" inputmode="numeric" autocomplete="off" value="${esc(S.ih?.[k] ?? "")}" placeholder="0"><span class="cpv ihv ${r.pct(b)?"":"off"}" id="ihv-${k}">${ihVal(r, k, b)}</span></div>`;
  return `<section class="card fold-card ${o?"open":""}">
    <button class="fold-h" data-act="hih" aria-expanded="${o}">
      <span class="fold-ic">${ICON.carry}</span>
      <span class="fold-t"><b>회차 연계</b><span>${r.picked ? `${r.picked}개 선택 · 필요 ${nf0(r.cost)}점` : "고른 항목 없음"}</span></span>${ICON.chev}
    </button>
    ${o ? `<div class="fold-b">
      <div class="cptot"><span class="cpt">${nf0(r.cost)}<small>점</small></span><span class="hint">고른 연계 항목에 필요한 포인트 · 클리어 포인트 계산과는 따로예요</span></div>
      <div class="sublbl">연계 항목</div>
      <div class="ihlist">${IH_ITEMS.map(buyRow).join("")}</div>
      <div class="sublbl" style="margin-top:18px">지금 값 → 다음 회차로 이어지는 값</div>
      <div class="cpgrid">
        ${row("money", "소지금", "돈 연계", "money")}
        ${row("pts", "포인트", "포인트 연계", "pts")}
        ${row("q", "옷 평균 품질", "미션 화면 · 옷 파라미터", "clo")}
        ${row("c", "옷 평균 매력", "미션 화면 · 옷 파라미터", "clo")}
        ${row("sa", "점원 평균 능력", r.stN ? `점원별 ${r.stN}칸 평균 ${nf0(Math.floor(r.staffAvg))}` : "미션 화면 평균", "staff")}
      </div>
      <div class="fhead" style="margin:16px 0 8px"><span class="sublbl" style="margin:0">점원별 능력</span><button class="chip sm fold" data-act="ihstaff" aria-expanded="${so}">${so?"접기 ▴":"펼치기 ▾"}</button></div>
      ${so ? `<div class="ihst"><div class="ihst-h"><span></span>${IH_ST.map(([,l]) => `<span>${l}</span>`).join("")}</div>
        ${DATA.up.staff.map((n,i) => `<div class="ihst-r"><span class="ihst-n"><b>${esc(ihStaffName(i))}</b><span>${esc((n.match(/\((.*)\)/)||[])[1]||"")}</span></span>${IH_ST.map(([k,l]) => `<span class="ihst-c"><input class="field" id="ih-s${i}${k}" inputmode="numeric" autocomplete="off" value="${esc(S.ih?.[`s${i}${k}`] ?? "")}" placeholder="0" aria-label="${esc(ihStaffName(i))} ${l}"><i id="ihv-s${i}${k}">${r.pct("staff") ? `→ +${nf0(r.out[`s${i}${k}`])}` : ""}</i></span>`).join("")}</div>`).join("")}</div>
      <div class="hint" style="margin-top:6px">점원 평균 능력은 세 능력을 모두 더해 나눈 값이에요(미션 화면과 같음).</div>` : ""}
      <div class="hint" style="margin-top:10px">캡처나 영상을 보내 주시면 대신 넣어 둘게요. 이어지는 값은 소수점 아래를 버려요.</div>
    </div>` : ""}
  </section>`;
}
function homeContest(){
  const gs = DATA.gs, avg = gs && gs.items.length ? gs.items.reduce((a,x) => a+x[2], 0)/gs.items.length : 0;
  return `<section class="card fold-card ${S.homeCt?"open":""}">
    <button class="fold-h" data-act="hct" aria-expanded="${S.homeCt}">
      <span class="fold-ic">${ICON.trophy}</span>
      <span class="fold-t"><b>12월 콘테스트</b><span>평균 매력 ${avg.toFixed(1)} · 기록 ${S.contests.length}건</span></span>${ICON.chev}
    </button>
    ${S.homeCt ? `<div class="fold-b">${charmCard().replace('<section class="card">','<div>').replace(/<\/section>\s*$/,'</div>')}<button class="btn" data-hgo="contest" style="width:100%;margin-top:14px">콘테스트 기록하러 가기</button></div>` : ""}
  </section>`;
}
function viewHome(){
  const q = S.homeQ.trim();
  return `<section class="card hsearch-card">
    <form id="homeForm" class="hsearch" role="search">${ICON.search}<input class="search" id="homeQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="옷, 손님, 시설, 옵션 한 번에 찾기" value="${esc(S.homeQ)}" aria-label="통합 검색">${q?`<button type="button" class="iconbtn" data-act="hclear" aria-label="검색어 지우기">${ICON.x}</button>`:""}</form>
    ${q ? `<div class="hres">${homeResults(q)}</div>` : `<div class="hint" style="margin-top:10px">예: 크롭 · 도찬배 · 카페 · 폼폼 · 고딕</div>`}
  </section>
  ${q ? "" : homeToday() + homeTodo() + homeMemo() + homeUp() + homeRecent() + homeLegend() + homeClear() + homeCarry()}`;
}
function homeGo(go){
  if (go==="fac"){ S.tab="fac"; S.facMode="all"; S.itemPick=""; S.facType="전체"; S.facSt=["미완료","일부완료"]; S.facFcSel=[]; S.facFcOpen=false; S.facQ=""; }
  else if (go==="clo"){ S.tab="clo"; S.cloSp=false; S.cloSt="미완료"; S.cloKind=["추가옵션"]; S.cloCat=[]; S.cloPat=[]; S.cloMat=[]; S.cloOpt=[]; S.cloQ=""; }
  else if (go==="sp"){ S.tab="clo"; S.cloSp=false; S.cloSt="미완료"; S.cloKind=["추가옵션"]; S.cloCat=[]; S.cloPat=[]; S.cloMat=[]; S.cloOpt=[...SP_OPTS]; S.cloRowMulti={...S.cloRowMulti, opt:true}; S.cloQ=""; }
  else if (go==="coord"){ S.tab="coord"; S.coordQ=""; }
  else if (go==="cloq"){ S.tab="clo"; S.cloSp=false; S.cloSt="전체"; S.cloKind=[]; S.cloCat=[]; S.cloPat=[]; S.cloMat=[]; S.cloOpt=[]; S.cloQ=S.homeQ.trim(); }
  else if (go==="coordq"){ S.tab="coord"; S.coordQ=S.homeQ.trim(); }
  else if (go==="facq"){ S.tab="fac"; S.facMode="all"; S.itemPick=""; S.facType="전체"; S.facSt="전체"; S.facFcSel=[]; S.facFcOpen=false; S.facQ=S.homeQ.trim(); }
  else if (go==="log" || go==="contest"){ S.tab="tool"; S.recSub=go; }
  remember(); render(); scrollTo({top:0});
}
function homeUndo(id){
  const l = S.logs.find(x => x._id===id); if (!l) return;
  if (l.kind==="fac") toggleFac(l.id); else if (l.kind==="clo") toggleClo(l.id);
}
/* ---------- 배치 연습: 30×30 판, 전부 일반 격자 ---------- */
const LAY_N = 30, LAY_G = ["내추럴","쿨","큐트","성숙","레트로","하드","서브컬쳐"];
const layGName = g => g === "서브컬쳐" ? "서브컬처" : g;
const layRoad = i => i === 9 || i === 19 || i === 29;
const layRects = () => (S.layout && S.layout.rects) || [];
const layHit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const layOverlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const LAY_REC = [
  {n:"2단 · 위 4 아래 3", d:"가로 복도 3칸 하나, 매장 사이 2칸. 매장을 크게(88~99칸) 잡아 빈 곳이 가장 적음", z:[[0,0,6,16],[8,0,6,16],[16,0,6,16],[24,0,6,16],[0,19,9,11],[11,19,8,11],[21,19,9,11]]},
  {n:"2단 · 위 3 아래 4", d:"1번을 위아래로 뒤집은 배치. 입구가 위쪽이면 이쪽", z:[[0,0,9,11],[11,0,8,11],[21,0,9,11],[0,14,6,16],[8,14,6,16],[16,14,6,16],[24,14,6,16]]},
  {n:"세로 2단", d:"세로 복도 3칸 하나, 매장 사이 2칸. 1번을 옆으로 돌린 배치", z:[[0,0,16,6],[0,8,16,6],[0,16,16,6],[0,24,16,6],[19,0,11,9],[19,11,11,8],[19,21,11,9]]},
  {n:"3단 · 2-3-2", d:"가로 복도 3칸 두 줄. 위·아래 가운데 6×8 틈 두 곳에 시설", z:[[0,0,12,8],[18,0,12,8],[0,11,10,8],[10,11,10,8],[20,11,10,8],[0,22,12,8],[18,22,12,8]]},
  {n:"3단 · 3-1-3", d:"가로 복도 2칸 두 줄. 가운데 매장 양옆 9×8 두 곳에 시설", z:[[0,0,10,9],[10,0,10,9],[20,0,10,9],[9,11,12,8],[0,21,10,9],[10,21,10,9],[20,21,10,9]]},
  {n:"넓은 매장 · 2단 위 4 아래 3", d:"매장 104~117칸. 가로 복도 2칸, 위 가운데·아래 매장 사이 2칸", z:[[0,0,7,15],[7,0,7,15],[16,0,7,15],[23,0,7,15],[0,17,9,13],[11,17,8,13],[21,17,9,13]]},
  {n:"넓은 매장 · 3단 2-3-2", d:"매장 100~112칸. 가로 복도 2칸 두 줄, 위·아래 매장 사이 2칸", z:[[0,0,14,8],[16,0,14,8],[0,10,10,10],[10,10,10,10],[20,10,10,10],[0,22,14,8],[16,22,14,8]]},
  {n:"넓은 매장 · 세로 2단", d:"6번을 옆으로 돌린 배치. 세로 복도 2칸", z:[[0,0,15,7],[0,7,15,7],[0,16,15,7],[0,23,15,7],[17,0,13,9],[17,11,13,8],[17,21,13,9]]},
  {n:"넓은 매장 · 가운데 홀", d:"양옆 11×10 매장 3개씩, 위 가운데 8×13. 가운데 8×17 홀에 시설", z:[[0,0,11,10],[0,10,11,10],[0,20,11,10],[19,0,11,10],[19,10,11,10],[19,20,11,10],[11,0,8,13]]},
  {n:"넓은 매장 · 가운데 섬", d:"매장이 가장 큼(100~120칸). 가운데 10×10 섬을 2칸 복도가 둘러쌈, 시설 자리는 적음", z:[[0,0,15,8],[15,0,15,8],[0,22,15,8],[15,22,15,8],[0,8,8,14],[22,8,8,14],[10,10,10,10]]},
];
const layRecRects = i => LAY_REC[i].z.map(([x,y,w,h], k) => ({id:"r"+k, g:LAY_G[k], x, y, w, h}));
function viewLayout(){
  const rec = S.layRec != null ? LAY_REC[S.layRec] : null;
  const g = S.layG || LAY_G[0], rects = rec ? layRecRects(S.layRec) : layRects(), sel = rec ? null : S.laySel;
  const cells = [];
  const lines = []; for (let i = 0; i <= LAY_N; i++) lines.push(`M${i} 0V${LAY_N}M0 ${i}H${LAY_N}`);
  const rs = rects.map(r => `<g class="lay-r ${r.id===sel?"sel":""}" data-lid="${r.id}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${TYPE_COLOR[r.g]}" fill-opacity="${r.id===sel?0.75:0.5}" stroke="${TYPE_COLOR[r.g]}" stroke-width="${r.id===sel?0.18:0.08}"/>${r.w>=2&&r.h>=1?`<text x="${r.x + r.w/2}" y="${r.y + r.h/2}" text-anchor="middle" dominant-baseline="central" class="lay-t">${r.w}×${r.h}</text>`:""}${r.id===sel ? [["tl",r.x,r.y],["tr",r.x+r.w,r.y],["bl",r.x,r.y+r.h],["br",r.x+r.w,r.y+r.h]].map(([k,hx,hy]) => `<circle cx="${hx}" cy="${hy}" r="0.65" class="lay-h" data-lh="${k}" stroke="${TYPE_COLOR[r.g]}"/>`).join("") : ""}</g>`).join("");
  const tot = {}; rects.forEach(r => tot[r.g] = (tot[r.g]||0) + r.w*r.h);
  const sr = rects.find(r => r.id===sel);
  return `<section class="card">
    <div class="sec-h"><h2>배치 연습</h2><span>${rects.length}개 영역</span></div>
    <div class="laygs">${LAY_G.map(k => `<button type="button" class="laygbtn ${k===g?"on":""}" data-layg="${k}" aria-pressed="${k===g}" style="--c:${TYPE_COLOR[k]}"><i></i>${layGName(k)}${tot[k]?`<b>${tot[k]}</b>`:""}</button>`).join("")}</div>
    <div class="layrec">${S.layRecOpen ? `<span class="layrec-l">추천</span>${LAY_REC.map((r,i) => `<button type="button" class="laynum ${S.layRec===i?"on":""}" data-lrec="${i}" aria-pressed="${S.layRec===i}">${i+1}</button>`).join("")}<button type="button" class="chip sm" data-act="layrecx">닫기</button>` : `<button type="button" class="chip sm" data-act="layreco">추천 배치 보기</button>`}</div>
    <div class="layrec"><span class="layrec-l">내 배치</span>${[1,2,3,4,5].map(n => `<button type="button" class="laynum ${S.laySlot===n?"on":""} ${S.laySlots?.[n]?.rects?.length?"has":""}" data-lslot="${n}" aria-pressed="${S.laySlot===n}">${n}</button>`).join("")}</div>
    ${S.laySlot ? laySlotBox(S.laySlot) : ""}
    ${rec ? `<div class="layrecbox"><b>${S.layRec+1}. ${rec.n}</b> · 통로·시설 ${900 - rects.reduce((a,r)=>a+r.w*r.h,0)}칸<div class="hint">${rec.d}</div><div class="layact" style="margin-top:8px">${S.layAsk2 ? `<span class="hint">지금 그린 영역이 지워져요</span><button class="chip sm danger" data-act="layapplyok">덮어쓰기</button><button class="chip sm" data-act="layapplyno">취소</button>` : `<button class="chip sm" data-act="layapply">이 배치로 그리기</button>`}</div></div>` : ""}
    <div class="layinfo" id="layInfo">${rec ? "미리보기 중이에요. 장르 색은 순서대로 넣었어요" : sr ? `<b style="color:${TYPE_COLOR[sr.g]}">${layGName(sr.g)}</b> ${sr.w}×${sr.h} · ${sr.w*sr.h}칸 선택됨` : `판 위에서 끌면 <b style="color:${TYPE_COLOR[g]}">${layGName(g)}</b> 영역이 그려져요`}</div>
    <div class="laywrap"><svg id="laySvg" viewBox="-0.2 -0.2 ${LAY_N+0.4} ${LAY_N+0.4}" class="laysvg" role="img" aria-label="30×30 배치 판">${cells.join("")}<path d="${lines.join("")}" class="lay-l"/>${rs}<rect id="layPrev" x="0" y="0" width="0" height="0" fill="${TYPE_COLOR[g]}" fill-opacity="0.35" stroke="${TYPE_COLOR[g]}" stroke-width="0.12" stroke-dasharray="0.3 0.2"/><text id="layPrevT" class="lay-t big" text-anchor="middle" dominant-baseline="central"></text></svg></div>
    ${sr ? `<div class="layedit">
      <div class="layedit-r"><span class="layedit-l">이동</span><button class="laykey" data-lmv="-1,0" aria-label="왼쪽">←</button><button class="laykey" data-lmv="0,-1" aria-label="위">↑</button><button class="laykey" data-lmv="0,1" aria-label="아래">↓</button><button class="laykey" data-lmv="1,0" aria-label="오른쪽">→</button></div>
      <div class="layedit-r"><span class="layedit-l">가로</span><button class="laykey" data-lsz="-1,0" aria-label="가로 줄이기">−</button><b>${sr.w}</b><button class="laykey" data-lsz="1,0" aria-label="가로 늘리기">+</button><span class="layedit-l" style="margin-left:10px">세로</span><button class="laykey" data-lsz="0,-1" aria-label="세로 줄이기">−</button><b>${sr.h}</b><button class="laykey" data-lsz="0,1" aria-label="세로 늘리기">+</button></div>
      <div class="hint">영역 안을 끌면 이동, 모서리 동그라미를 끌면 크기 조절. 위 장르 버튼을 누르면 장르가 바뀌어요.</div>
    </div>` : ""}
    <div class="layact">${sr ? `<button class="chip sm" data-act="laydel">선택 영역 지우기</button><button class="chip sm" data-act="laysel0">선택 취소</button>` : ""}<button class="chip sm" data-act="laygclear">${layGName(g)} 초기화</button>${S.layAsk ? `<button class="chip sm danger" data-act="layallok">정말 전부 지우기</button><button class="chip sm" data-act="layallno">취소</button>` : `<button class="chip sm" data-act="layall">전체 삭제</button>`}</div>
    ${rects.length ? `<div class="laylist">${LAY_G.filter(k => tot[k]).map(k => `<div class="layrow"><span class="laydot" style="background:${TYPE_COLOR[k]}"></span><b>${layGName(k)}</b><span class="laysz">${rects.filter(r => r.g===k).map(r => `<button type="button" class="pill ${r.id===sel?"need":"must"}" data-lsel="${r.id}">${r.w}×${r.h}</button>`).join("")}</span><span class="hint">${tot[k]}칸</span></div>`).join("")}</div>` : ""}
    <div class="hint" style="margin-top:8px">영역을 누르면 선택돼요.</div>
  </section>`;
}
function layMini(rects){
  return `<svg viewBox="0 0 30 30" class="laymini">${rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${TYPE_COLOR[r.g]}" fill-opacity="0.7"/>`).join("")}</svg>`;
}
function laySlotBox(n){
  const sv = S.laySlots?.[n], has = sv?.rects?.length, cur = layRects().length;
  const when = has && sv.t ? new Date(sv.t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "";
  const ask = S.laySlotAsk;
  return `<div class="layrecbox laysbox">${has ? layMini(sv.rects) : `<div class="laymini empty">비어 있음</div>`}<div style="flex:1;min-width:0">
    <b>${n}번</b> ${has ? `· 영역 ${sv.rects.length}개 · ${when}` : "· 저장된 배치 없음"}
    <div class="layact" style="justify-content:flex-start;margin-top:8px">${
      ask==="save" ? `<span class="hint">${n}번에 저장된 배치를 덮어써요</span><button class="chip sm danger" data-act="layssaveok">덮어쓰기</button><button class="chip sm" data-act="laysno">취소</button>`
      : ask==="load" ? `<span class="hint">지금 판에 그린 영역이 바뀌어요</span><button class="chip sm danger" data-act="layloadok">불러오기</button><button class="chip sm" data-act="laysno">취소</button>`
      : `<button class="chip sm" data-act="layssave" ${cur?"":"disabled"}>지금 판 저장</button>${has ? `<button class="chip sm" data-act="layload">불러오기</button>` : ""}`}</div>
  </div></div>`;
}
async function saveLaySlot(n){
  const v = {rects: layRects(), t: Date.now()};
  S.laySlots = {...(S.laySlots||{}), [n]: v}; S.laySlotAsk = null; render(); toast(`${n}번에 저장했어요`);
  if (db) try{ await writeSerial(`layslots/s${n}`, v); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
function layEdit(id, f){
  const rs = layRects(), r = rs.find(x => x.id===id); if (!r) return;
  const n = f({...r});
  if (n.w < 1 || n.h < 1 || n.x < 0 || n.y < 0 || n.x + n.w > LAY_N || n.y + n.h > LAY_N){ toast("판 밖으로 나가요"); return; }
  if (rs.some(o => o.id!==id && layOverlap(o, n))){ toast("다른 영역과 겹쳐요"); render(); return; }
  saveLayout(rs.map(o => o.id===id ? n : o));
}
async function saveLayout(rects){
  S.layout = {rects}; render();
  if (db) try{ await writeSerial("ui/layout", {rects, t:Date.now()}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
/* ---------- 목표 (기록 탭 [목표]): 트로피·미션 체크, 랭크 조건표 ----------
   사이트 표(트로피 40·미션 71·랭크 11)의 행 번호(row)로 체크한다. 회차별 저장 runs/rN/ui/goals {tro:{row:true}, mis:{row:true}, rank}
   → 새 회차는 새 run 경로라 이전 회차 체크는 그대로 남는다. */
const GOAL_T = [...(DATA.trophies||[])].sort((a,b) => a.row - b.row);
const GOAL_M = [...(DATA.missions||[])].sort((a,b) => a.row - b.row);
const GOAL_R = [...(DATA.ranks||[])].sort((a,b) => a.row - b.row);
const goals = () => ({tro:{}, mis:{}, rank:0, ...(S.goals||{})});
function goalSave(patch){ S.goals = {...goals(), ...patch, t:Date.now()}; render();
  if (db) writeSerial(`${RUN}/ui/goals`, S.goals).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
const misGroups = () => { const g = {}; GOAL_M.forEach(m => (g[m.c0] = g[m.c0] || []).push(m)); return g; };
const misNext = list => list.find(m => !goals().mis[m.row]);
const rankNext = () => GOAL_R.find(r => +r.c0 === (+goals().rank || 0) + 1);
function viewGoals(){
  const G = goals(), sub = S.goalSub || "tro";
  const tDone = GOAL_T.filter(t => G.tro[t.row]).length, tPts = GOAL_T.filter(t => G.tro[t.row]).reduce((a,t) => a + (+t.c3||0), 0);
  const mDone = GOAL_M.filter(m => G.mis[m.row]).length;
  const head = `<section class="card"><div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">목표</span><span class="hint">${roundLabel()} · 트로피 ${tDone}/${GOAL_T.length} · 미션 ${mDone}/${GOAL_M.length}${G.rank?` · 랭크 ${G.rank}`:""}</span></span></div>
    ${seg(["트로피","미션","랭크"], {tro:"트로피",mis:"미션",rank:"랭크"}[sub], "goalsub")}
    <div class="hint" style="margin-top:8px">회차마다 따로 체크해요(이전 회차 체크는 그대로 남아요) · 출처: KairoHistory 진행</div></section>`;
  if (sub === "mis"){
    const gs = misGroups();
    return head + `<section class="card"><div class="cardgrid">${Object.entries(gs).map(([k, list]) => { const n = misNext(list), d = list.filter(m => G.mis[m.row]).length;
      return `<div class="fccard"><div class="fc-h"><b class="fc-n">${esc(k)}</b><span class="fc-c">${d}/${list.length}</span></div>
        ${n ? `<div class="cs-line" style="margin-top:6px"><small>다음</small><b>${esc(n.c2)}</b>${n.c3?`<span class="tag plain">보상 ${esc(n.c3)}</span>`:""}</div>` : `<div class="cs-line">${semTag("done","모두 달성")}</div>`}
        <div class="pills" style="margin-top:8px">${list.map(m => `<button type="button" class="pill ${G.mis[m.row]?"must":""}" data-gmis="${m.row}" aria-pressed="${!!G.mis[m.row]}" title="${esc(m.c2)} · ${esc(m.c3||"")}">${G.mis[m.row]?"✓ ":""}${esc(m.c1)}단계</button>`).join("")}</div></div>`; }).join("")}</div>
      <div class="hint" style="margin-top:8px">단계를 누르면 그 단계까지 한 번에 체크돼요. 체크된 단계를 다시 누르면 그 단계부터 해제돼요.</div></section>`;
  }
  if (sub === "rank"){
    const cur = +G.rank || 0;
    return head + `<section class="card"><div class="sublbl" style="margin:0 0 6px">지금 랭크</div>
      <div class="chips">${GOAL_R.map(r => `<button class="chip sm ${cur===+r.c0?"on":""}" data-grank="${esc(r.c0)}" aria-pressed="${cur===+r.c0}">${esc(r.c0)}</button>`).join("")}</div>
      <div class="cardgrid" style="margin-top:10px">${GOAL_R.map(r => { const n = +r.c0, st = n <= cur ? "done" : n === cur + 1 ? "next" : "";
        return `<div class="fccard ${st==="done"?"cdone":""}"><div class="fc-h"><b class="fc-n">랭크 ${esc(r.c0)}</b>${st==="done"?semTag("done","달성"):st==="next"?semTag("part","다음"):""}</div>
          ${r.c1 && r.c1!=="—" ? `<div class="cs-line"><small>조건</small>${r.c1.split(",").map(x => `<span class="tag plain">${esc(x.trim())}</span>`).join("")}</div>` : ""}
          ${r.c2 ? `<div class="cs-line"><small>랭크업 시</small>${esc(r.c2.replace(/\s*\/\s*/g, " · "))}</div>` : ""}</div>`; }).join("")}</div>
      <div class="hint" style="margin-top:8px">* 표시는 사이트 표기 그대로예요(평균값 등).</div></section>`;
  }
  return head + `<section class="card"><div class="fhead rowhead"><span class="fh-l"><span class="hint">점수 합 ${nf0(tPts)}</span></span></div><div class="list">${GOAL_T.map(t => { const d = !!G.tro[t.row];
    return `<div class="row ${d?"done":""}"><button data-gtro="${t.row}" aria-label="${esc(t.c0)} ${d?"해제":"달성"}">${ck(d)}</button>
      <div class="body"><div class="t"><span class="n">${esc(t.c0)}</span>${t.c3?`<span class="tag plain">${esc(t.c3)}점</span>`:""}</div><div class="s">${esc(t.c1||"")}${t.c2?` · ${esc(t.c2.replace(/^조건:\s*/,""))}`:""}</div></div></div>`; }).join("")}</div></section>`;
}

/* ---------- 메인 "오늘 할 일" 요약: 누르면 해당 화면으로 ---------- */
function homeToday(){
  const items = [];
  const last = nmLastOfSet();
  if (last.size) items.push(["set", "세트 1벌 남음", `${last.size}벌`, [...last.keys()].slice(0,3).map(id => cloName(CLO_BY_ID.get(id))).join(", ")]);
  _own = autoOwn(); const ownN = NM_KEYS.reduce((a,[k]) => a + _own[k].size, 0);
  if (ownN){ const can = DATA.clo.filter(c => !cloMade(c) && c.done !== undefined && nmNeed(c).length && !nmMissing(c).length); if (can.length) items.push(["make", "만들 수 있는 옷", `${can.length}벌`, can.slice(0,3).map(cloName).join(", ")]); }
  const fcOk = CHECKS.filter(c => { const m = checkMain(c.oi); return c.oi < FC_MAX && m.length && m.every(facDone) && !S.chkscore[c.oi]; });
  if (fcOk.length) items.push(["fc|"+(fcOk[0].oi+1), "도전 가능한 패션 체크", `${fcOk.length}개`, fcOk.slice(0,3).map(c => `${c.oi+1}. ${checkName(c.oi)}`).join(", ")]);
  const yr = S.cyears.filter(x => cyRound(x) === cyThisRound() && x.picks && x.year != null).sort((a,b) => b.year - a.year)[0];
  items.push(["contest", yr ? `최근 콘테스트(${yr.year}년)` : "콘테스트", yr ? `${Object.keys(yr.picks).length}개` : "기록 없음", yr ? CONTESTS.filter(([k]) => yr.picks[k]).map(([k,nm]) => `${nm} ${yr.picks[k]}`).join(", ") : "출현하면 기록 탭에 남겨 주세요"]);
  { const plans = LAY_G.map((_, gi) => mqPlan(gi)), no = plans.filter(q => !q.okN), left = plans.reduce((a, q) => a + (q.okN - q.builtN), 0);
    if (no.length) items.push(["mq", "마네킹 못 만드는 장르", `${no.length}개`, no.map(q => `${layGName(q.g)}(${q.reason})`).join(", ")]);
    if (left) items.push(["mq", "만들 수 있는 마네킹", `${left}개`, plans.filter(q => q.okN > q.builtN).map(q => `${layGName(q.g)} ${q.okN - q.builtN}`).join(", ")]); }
  const rn = rankNext(); if (rn && goals().rank) items.push(["rank", `다음 랭크 ${rn.c0}`, "", (rn.c1||"").split(",").slice(0,3).map(x => x.trim()).join(" · ")]);
  const vl = verifyLeft().length; if (vl) items.push(["verify", "게임에서 확인할 것", `${vl}개`, verifyLeft().slice(0,2).map(v => v.t).join(", ")]);
  if (!items.length) return "";
  return `<section class="card"><div class="sec-h"><h2>오늘 할 일</h2><span>누르면 그 화면으로 가요</span></div>
    <div class="list">${items.map(([go, k, v, s]) => `<button class="row today" data-today="${esc(go)}"><div class="body"><div class="t"><span class="n">${esc(k)}</span>${v?`<span class="tag plain">${esc(v)}</span>`:""}</div>${s?`<div class="s">${esc(s)}</div>`:""}</div>${ICON.chev}</button>`).join("")}</div></section>`;
}
function todayGo(go){
  const [k, a] = go.split("|");
  if (k==="set"){ S.tab="coord"; S.coordSub="set"; S.setF="1벌 남음"; S.setG="전체"; S.setAll=true; }
  else if (k==="make"){ S.tab="clo"; S.nmOpen=true; }
  else if (k==="fc"){ S.tab="fac"; S.facFcSel=[+a]; S.facMode="fc"; }
  else if (k==="contest"){ S.tab="tool"; S.recSub="contest"; }
  else if (k==="mq"){ S.tab="coord"; S.coordSub="mq"; }
  else if (k==="rank"){ S.tab="tool"; S.recSub="goal"; S.goalSub="rank"; }
  else if (k==="verify"){ S.tab="clo"; S.verifyOpen=true; }
  remember(); render(); scrollTo({top:0});
}

/* ---------- 자료 (기록 탭 [자료]): 사이트 표 그대로 보기 + 검색 ----------
   열 이름은 사이트 표기 그대로. 돈은 G로 바꿔 보여 준다. 출처: KairoHistory */
const TERM_RE = Object.keys(DATA.terms||{}).length ? new RegExp(Object.keys(DATA.terms).sort((a,b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g") : null;
const moneyG = v => { let t = String(v ?? "").replace(/¥\s?([\d,]+)/g, "$1G"); if (TERM_RE) t = t.replace(TERM_RE, m => DATA.terms[m]); return t; };
/* 자료 묶음(2026-11-10): 표가 29개라 휴대폰에서 칩이 화면을 다 덮어서 묶음 → 표 두 줄로 */
const REF_GROUPS = [["옷", ["x_clothes","x_recipes","x_sales_avg","x_sales_guests","site_grades","site_formulas"]], ["코디·요청", ["x_outfit_sets","x_coord_requests","x_fashion_checks","x_battles","x_codes"]],
  ["진행", ["x_unlock","site_exams","site_studies","site_skills","x_trophies","x_missions","site_clear_points","site_carryover_choices","site_fever","x_faq"]], ["가게·사람", ["x_chars","site_celebrities","site_uniforms","site_investments","site_sales_trips","site_items","site_goods","site_comment_replies","site_activities"]]];
/* 시설 해금 흐름(제제 2026-11-17): 장르별 섹션 정할 때 보는 요약. 비율 = 크기(가로×세로) 지분, 소파·의자·인테리어 제외 */
/* 해금 필요 포인트(제제 2026-12-10): 첫 시설 2P, 그다음부터 시설마다 1P씩 늘어남 → n번째 시설 = (n+1)P.
   uflPts(a, b) = a번째까지 연 뒤 b번째까지 여는 데 드는 포인트 */
const uflPts = (a, b) => b > a ? (b * (b + 3) - a * (a + 3)) / 2 : 0;
/* 포인트를 세는 시설: 거울·조명·식물은 포인트 없이 열려서 뺀다(제제 2026-12-10). 소파·의자·인테리어는 흐름에서 이미 빠져 있음. 흐름의 % 계산은 그대로 */
const uflIsPt = nm => !/(거울|조명|식물)\s*$/.test(String(nm || ""));
function unlockFlowCard(F){
  const dot = g => `<i class="ufl-dot" style="background:${TYPE_COLOR[g] || "var(--fg3)"}"></i>`;
  const open = !!S.unlockRaw;
  /* 지금 어디까지 열렸는지(제제 2026-11-17): 이번 회차에 그 시설을 여는 옷을 하나라도 만들었으면 '열림'(시설 탭의 '아직 없는 매장'과 같은 기준) */
  const ns = missingShopSet(), FBI = new Map(DATA.fac.map(f => [f.id, f]));
  const isOpen = id => { const f = FBI.get(id); return !!f && !ns(f); };
  const items = F.items || [], gotA = items.filter(([id]) => isOpen(id)).reduce((a, [, ar]) => a + ar, 0), gotN = items.filter(([id]) => isOpen(id)).length;
  const myPct = Math.round(gotA / (F.total || 1) * 100);
  const decDone = F.deciles.map(d => { const all = d.flatMap(([, , n]) => n || []); return [all.filter(([, id]) => isOpen(id)).length, all.length]; });
  /* 지금 구간 = 열린 크기 비율이 들어가는 10% 칸. 그보다 앞 구간에 아직 안 열린 시설은 따로 알려 줌 */
  /* 구간마다 포인트로 여는 시설 수, 내가 포인트로 연 시설 수 */
  const ptN = F.deciles.map(d => d.flatMap(([, , n]) => n || []).filter(([nm]) => uflIsPt(nm)).length);
  const ptAll = ptN.reduce((a, b) => a + b, 0), ptGot = items.filter(([id]) => isOpen(id) && uflIsPt(FBI.get(id)?.name)).length;
  const curDec = myPct >= 100 ? -1 : Math.min(9, Math.floor(myPct / 10));
  const behind = decDone.slice(0, curDec < 0 ? 10 : curDec).reduce((a, [x, y]) => a + (y - x), 0);
  const byG = {}; items.forEach(([id, ar, g]) => { const x = (byG[g] ||= [0, 0]); x[1] += ar; if (isOpen(id)) x[0] += ar; });
  return `<section class="card ufl">
    <div class="sec-h"><h2>해금 흐름</h2><span>9회차 기록 · ${F.count}곳 ${F.total}칸</span></div>
    <p class="hint" style="margin:0 0 8px">옷을 만들면 손님이 여는 시설 순서예요. 비율은 크기 지분(1×1 = 1칸, 2×1 = 2칸, 2×2 = 4칸)이고, 소파·의자·인테리어는 뺐어요. 흐름은 5%씩 묶어 가장 많이 열린 장르로 이었어요.</p>
    <div class="ufl-me"><div class="ufl-me-h"><b>지금 ${myPct}%</b><span class="hint">이번 회차 열린 시설 ${gotN}/${F.count}곳 · 크기 기준${curDec >= 0 ? ` · 지금 ${curDec * 10}~${curDec * 10 + 10}% 구간` : " · 다 열림"}${behind ? ` · 앞 구간에 아직 안 열린 시설 ${behind}곳` : ""}${ptGot < ptAll ? ` · 다음 시설 <b>${ptGot + 2}P</b>(지금까지 ${nf0(uflPts(0, ptGot))}P)` : ""}</span></div>
      <div class="ufl-me-bar"><span style="width:${myPct}%"></span></div>
      <div class="ufl-me-g">${Object.keys(TYPE_COLOR).filter(g => byG[g]).map(g => `<span>${dot(g)}${esc(g)} ${Math.round(byG[g][0] / byG[g][1] * 100)}%</span>`).join("")}</div></div>
    <div class="ufl-flow">${F.flow.map(([g, p], i) => `${i ? `<span class="ufl-arr">→</span>` : ""}<span class="ufl-step">${dot(g)}${esc(g)} <b>${p}%</b></span>`).join("")}</div>
    <div class="sublbl" style="margin:12px 0 6px">10% 구간별 장르 비중</div>
    <div class="ufl-dec">${F.deciles.map((d, k) => `<div class="ufl-row ${k === curDec ? "cur" : ""} ${decDone[k][0] === decDone[k][1] ? "done" : ""}"><span class="ufl-k">${k * 10}~${k * 10 + 10}%<small>${decDone[k][0]}/${decDone[k][1]}</small>${(() => { const c0 = ptN.slice(0, k).reduce((a, x) => a + x, 0), c1 = c0 + ptN[k]; return `<small class="ufl-p" title="이 구간에서 포인트로 여는 시설 ${ptN[k]}곳(거울·조명·식물 제외) · 여기까지 누적">+${nf0(uflPts(c0, c1))}P<i>누적 ${nf0(uflPts(0, c1))}</i></small>`; })()}</span><span class="ufl-bar">${d.map(([g, p]) => `<span style="flex:${p};background:${TYPE_COLOR[g] || "var(--fg3)"}" title="${esc(g)} ${p}%"></span>`).join("")}</span><span class="ufl-v">${d.map(([g, p]) => { const key = `${k}|${g}`, on = S.uflOpen === key; return `<button type="button" class="ufl-g ${on?"on":""}" data-ufl="${esc(key)}" aria-expanded="${on}">${esc(g)} ${p}% <span class="ufl-tri" aria-hidden="true">${on ? "▴" : "▾"}</span></button>`; }).join("")}</span>${(() => { const hit = d.find(([g]) => S.uflOpen === `${k}|${g}`); return hit ? `<div class="ufl-names">${dot(hit[0])}${(hit[2] || []).map(([n, id]) => `<span class="${isOpen(id) ? "op" : ""}">${isOpen(id) ? ICON.ok : ""}${esc(n)}</span>`).join("")}</div>` : ""; })()}</div>`).join("")}</div>
    ${F.rankGrid ? uflRankGrid(F.rankGrid, dot, isOpen) : ""}
    <button type="button" class="linkbtn" data-act="unlockraw" style="margin-top:10px" aria-expanded="${open}">${open ? "자세한 순서 접기" : "자세한 순서(묶지 않은 그대로) 보기"}</button>
    ${open ? `<div class="ufl-flow ufl-raw">${F.raw.map(([g, p], i) => `${i ? `<span class="ufl-arr">→</span>` : ""}<span class="ufl-step">${esc(g)} ${p}%</span>`).join("")}</div>` : ""}
  </section>`;
}
/* 랭크별 장르 해금률(제제 2026-11-19): 랭크 0~10 × 장르, 누적 크기 비율. 100%가 된 다음 줄부터 ✓. 칸을 누르면 그 랭크에 새로 열린 시설 */
const UFL_SHORT = {"서브컬쳐":"서브"};
function uflRankGrid(G, dot, isOpen){
  const n = G.genres.length, op = S.uflRk;
  const cell = (k, i, [p, names]) => { const prev = k ? G.rows[k - 1][1][i][0] : -1;
    if (prev >= 100) return `<span class="ufr-c ufr-ok" aria-label="완성">✓</span>`;
    const key = `${k}|${i}`, on = op === key, has = names.length > 0;
    return has ? `<button type="button" class="ufr-c ${on?"on":""} ${p>=100?"full":""}" data-uflrk="${key}" aria-expanded="${on}" aria-label="랭크 ${k} ${esc(G.genres[i])} ${p}%, 새로 열린 시설 ${names.length}곳">${p}<i class="ufr-new" aria-hidden="true"></i></button>`
      : `<span class="ufr-c ${p?"":"zero"} ${p>=100?"full":""}">${p}</span>`; };
  const hit = op ? (() => { const [k, i] = op.split("|").map(Number); const c = G.rows[k]?.[1]?.[i]; return c && c[1].length ? [k, i, c[1]] : null; })() : null;
  /* 랭크마다 새로 열리는 시설 수 → 그 랭크에 드는 포인트와 누적 */
  const cnt = G.rows.map(([, cs]) => cs.reduce((a, c) => a + c[1].filter(([nm]) => uflIsPt(nm)).length, 0)), cum = cnt.map((_, i) => cnt.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const pcell = i => `<span class="ufr-c ufr-p" title="포인트로 새로 여는 시설 ${cnt[i]}곳(거울·조명·식물 제외)">${cnt[i] ? `+${nf0(uflPts(cum[i] - cnt[i], cum[i]))}` : "—"}<small>${nf0(uflPts(0, cum[i]))}</small></span>`;
  return `<div class="sublbl" style="margin:14px 0 6px">랭크별 장르 해금률 <span class="hint" style="margin:0">누적 % · 포인트 = 그 랭크에 필요 / 누적</span></div>
    <div class="ufr has-p" style="--n:${n}">
      <div class="ufr-r ufr-h"><span class="ufr-k">랭크</span>${G.genres.map(g => `<span class="ufr-c">${dot(g)}<span class="ufr-g">${esc(UFL_SHORT[g] || g)}</span></span>`).join("")}<span class="ufr-c ufr-p">포인트</span></div>
      ${G.rows.map(([k, cs], ri) => `<div class="ufr-r ${+k === curRank() ? "cur" : ""}"><span class="ufr-k">${k}</span>${cs.map((c, i) => cell(k, i, c)).join("")}${pcell(ri)}</div>${hit && hit[0] === k ? `<div class="ufl-names ufr-names">${dot(G.genres[hit[1]])}<b>랭크 ${k} · ${esc(G.genres[hit[1]])}</b>${hit[2].map(([nm, id]) => `<span class="${isOpen(id) ? "op" : ""}">${isOpen(id) ? ICON.ok : ""}${esc(nm)}</span>`).join("")}</div>` : ""}`).join("")}
      <div class="ufr-r ufr-f"><span class="ufr-k">완성</span>${G.genres.map(g => `<span class="ufr-c">${G.full[g] ?? "—"}</span>`).join("")}<span class="ufr-c ufr-p">${nf0(uflPts(0, cum[cum.length - 1] || 0))}</span></div>
    </div>
    <p class="hint" style="margin:6px 0 0">9회차 기록 기준 추정이에요. 옷 레시피가 풀리는 랭크로 계산했고, 패션 체크 보상 옵션은 만든 옷 수로 대략 맞췄어요. 일찍 만들 수 있는 옷을 늦게 만들면 그 랭크로 잡혀요.${G.miss?.length ? ` 풀리는 랭크를 못 찾은 값(${G.miss.map(esc).join(", ")})은 계산에서 뺐어요.` : ""} 점 찍힌 칸을 누르면 그 랭크에 새로 열린 시설이 나와요. 포인트는 첫 시설 2P에서 시설마다 1P씩 늘어나는 것으로 계산했고, 거울·조명·식물은 세지 않았어요(이 기록의 순서대로 열 때).</p>`;
}
/* 도구 > 진행 맨 위 「시설 해금 포인트」(제제 2026-12-10): 접힌 채로 현재 랭크·다음 랭크에 필요한 포인트만, 펼치면 랭크별 장르 해금률 표 */
function rankUnlockCard(){
  const G = DATA.unlockFlow?.rankGrid; if (!G) return "";
  const cnt = G.rows.map(([, cs]) => cs.reduce((a, c) => a + c[1].filter(([nm]) => uflIsPt(nm)).length, 0)), cum = cnt.map((_, i) => cnt.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const R = curRank(), o = !!S.uflCardOpen, ix = k => G.rows.findIndex(([r]) => r === k);
  const box = (lab, k) => { const i = ix(k); if (i < 0) return "";
    return `<span class="rup-b" title="시설 ${cnt[i]}곳 · 누적 ${nf0(uflPts(0, cum[i]))}P"><span class="rup-k">${lab} ${k}</span><b class="rup-v">${cnt[i] ? `+${nf0(uflPts(cum[i] - cnt[i], cum[i]))}P` : "0P"}</b><span class="rup-s">누적 ${nf0(uflPts(0, cum[i]))}</span></span>`; };
  const ns = missingShopSet(), FBI = new Map(DATA.fac.map(f => [f.id, f])), isOpen = id => { const f = FBI.get(id); return !!f && !ns(f); };
  const dot = g => `<i class="ufl-dot" style="background:${TYPE_COLOR[g] || "var(--fg3)"}"></i>`;
  /* 작게(제제 2026-12-10): 접힌 상태는 한 줄 = 제목 · 현재 · 다음 · 펼치기 */
  return `<section class="card rup ${o ? "is-open" : ""}">
    <div class="rup-line"><span class="rup-t">해금 포인트</span>${R == null ? `<span class="hint" style="margin:0">랭크를 정하면 나와요</span>` : `${box("현재", R)}${R < RANK_MAX ? box("다음", R + 1) : ""}`}<button type="button" class="chip sm fold rup-f" data-act="rupfold" aria-expanded="${o}" aria-label="${o ? "랭크별 표 접기" : "랭크별 표 펼치기"}">${o ? "▴" : "▾"}</button></div>
    ${o ? uflRankGrid(G, dot, isOpen) : ""}
  </section>`;
}
function viewRef(){
  const all = DATA.refTables || [];
  const grpOf = k => (REF_GROUPS.find(([, ks]) => ks.includes(k)) || ["기타"])[0];
  const groups = [...[...REF_GROUPS.map(([g]) => g), ...(all.some(t => grpOf(t.key) === "기타") ? ["기타"] : [])].filter(g => all.some(t => grpOf(t.key) === g)), "전투"];
  const g = groups.includes(S.refG) ? S.refG : (all.find(t => t.key === S.refKey) ? grpOf(S.refKey) : groups[0]);
  /* 전투(제제 2026-11-19): 의류 탭에서 옮김. 승리 체크는 목표치 점원 상세에서도 */
  if (g === "전투") return `<section class="card">
    <div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">자료</span><span class="hint">공략 사이트 표 ${all.length}개</span></span></div>
    <div class="seg wide refgrp" style="margin-bottom:8px">${groups.map(x => `<button class="${x===g?"on":""}" data-refg="${x}" aria-pressed="${x===g}">${x}</button>`).join("")}</div>
    ${(() => { const k = S.btOpen; S.btOpen = true; const h = battleRow(); S.btOpen = k; return h.replace(/<button class="switch[^"]*" data-act="btview"[\s\S]*?<\/button>/, "").replace(/<button[^>]*data-act="btopen"[^>]*>[\s\S]*?<\/button>/, ""); })()}
    ${S.verifyOpen ? verifyBox() : ""}
    ${S.cloBt != null && DATA.battles[S.cloBt] ? battleCard(S.cloBt) : ""}
    <div class="hint" style="margin-top:8px">출처: KairoHistory(개인 참고용, 카이로소프트 공식 아님)</div></section>`;
  const tabs = all.filter(t => grpOf(t.key) === g), cur = tabs.find(t => t.key===S.refKey) || tabs[0]; if (!cur) return `<section class="card"><div class="empty">자료가 없어요</div></section>`;
  const cols = Object.keys(cur.rows[0] || {}).filter(k => /^c\d+$/.test(k)).sort((a,b) => +a.slice(1) - +b.slice(1));
  const lab = (DATA.refCols||{})[cur.key] || {};
  const q = (S.refQ||"").trim();
  const rows = cur.rows.filter(r => !q || cols.some(k => String(r[k]??"").includes(q)));
  const shown = rows.slice(0, S.refAll ? 1000 : 60);
  return `<section class="card">
    <div class="fhead rowhead"><span class="fh-l"><span class="sublbl" style="margin:0">자료</span><span class="hint">공략 사이트 표 ${all.length}개</span></span></div>
    <div class="seg wide refgrp" style="margin-bottom:8px">${groups.map(x => `<button class="${x===g?"on":""}" data-refg="${x}" aria-pressed="${x===g}">${x}</button>`).join("")}</div>
    <div class="chips">${tabs.map(t => `<button class="chip sm ${t.key===cur.key?"on":""}" data-refk="${t.key}" aria-pressed="${t.key===cur.key}">${esc(t.label)} <span class="hint" style="margin:0">${t.rows.length}</span></button>`).join("")}</div>
    <div class="tools toolsgap"><input class="search" id="refQ" placeholder="${esc(cur.label)} 안에서 검색" value="${esc(q)}" aria-label="자료 검색"></div>
    <div class="hint" style="margin-top:8px">출처: KairoHistory(개인 참고용, 카이로소프트 공식 아님)</div>
  </section>
  ${cur.key === "x_unlock" && DATA.unlockFlow ? unlockFlowCard(DATA.unlockFlow) : ""}
  <section class="card"><div class="list">${shown.map(r => `<div class="refrow"><div class="rh">${esc(moneyG(r[cols[0]]))}</div>${factRows(cols.slice(1).filter(k => r[k]!=null && r[k]!=="").map(k => [lab[k] || k, moneyG(r[k])]))}</div>`).join("") || `<div class="empty">검색 결과가 없어요</div>`}</div>
    ${rows.length > shown.length ? `<button class="linkbtn" data-act="refall">${rows.length - shown.length}개 더 보기</button>` : ""}</section>`;
}
function viewRec(){
  const pc = pendingList().length;
  const subs = [["contest","콘테스트"],["goal","목표"],["ref","자료"],["layout","배치"],["up","개량 옵션"],["log","관리"]];
  return `<section class="card subnav"><div class="seg wide">${subs.map(([k,l]) => `<button class="${S.recSub===k?"on":""}" data-rsub="${k}" aria-pressed="${S.recSub===k}">${l}${k==="log"&&pc?` <span class="badge-in">${pc}</span>`:""}</button>`).join("")}</div></section>
  ${(({contest:viewContest, goal:viewGoals, ref:viewRef, layout:viewLayout, up:viewUp, log:viewLog})[S.recSub] || viewContest)()}`;
}

/* ---------- 도구 탭(2026-11-06 개편): 콘테스트 · 계산기 · 자료 · 관리 · 화면 · 더 보기 ---------- */
const TOOL_SUBS = [["prog","진행"],["contest","콘테스트"],["calc","계산기"],["ref","자료"],["save","저장"],["log","관리"],["set","화면"],["more","더 보기"]];
const MORE_SUBS = [["todo","할 일·검색"],["goal","목표"],["layout","배치"],["up","개량 옵션 표"],["exam","자격시험"]];
/* 유행색 기록(제제 2026-12-10 다시): 계절 칸이 아니라 '바뀐 달'을 적는다. 년 → 월 → 색.
   한 번 적으면 다음에 적은 달 전까지 그 색이 유행. 이벤트로 바뀐 것은 [추천 영향] 표시.
   1년 4월 ~ 10년 3월(해는 1월에 넘어감). 저장: 회차별 ${RUN}/ui/trendcol {m:{"년-월":{c:"색", ev:true}}} */
const SC_HEX = {...TREND_HEX, "혼합색": "conic-gradient(#E11D48, #FACC15, #16A34A, #3B82F6, #8B5CF6, #E11D48)"};
const tcOrd = (y, m) => (y - 1) * 12 + (m - 4), tcOk = (y, m) => { const o = tcOrd(y, m); return o >= 0 && o <= GAME_MONTHS; };
const tcList = () => Object.entries(S.trendCol || {}).map(([k, v]) => { const [y, m] = k.split("-").map(Number); return {k, y, m, o: tcOrd(y, m), ...v}; }).filter(e => e.c && tcOk(e.y, e.m)).sort((a, b) => a.o - b.o);
/* 그 달에 유행인 색 = 그 달이나 그 전에 적은 것 중 가장 가까운 것 */
const tcAt = (y, m, L = tcList()) => { const o = tcOrd(y, m); let r = null; for (const e of L){ if (e.o <= o) r = e; else break; } return r; };
/* 유행색 기록은 이제 안 씀(제제 2026-12-15): 화면에서만 숨김. 저장된 기록(runs/rN/ui/trendcol)은 그대로 두고, true로 바꾸면 다시 나옴 */
const TREND_ON = false;
function seasonColCard(pop){
  if (!TREND_ON) return "";
  const M = S.trendCol || {}, L = tcList(), g = gameDate();
  const y = S.tcY || g?.y || 1, ms = Array.from({length: 12}, (_, i) => i + 1).filter(m => tcOk(y, m));
  const m = ms.includes(S.tcM) ? S.tcM : (g && g.y === y && ms.includes(g.m) ? g.m : ms[0]);
  const key = `${y}-${m}`, own = M[key]?.c ? M[key] : null, eff = tcAt(y, m, L);
  const dot = (c, cls = "") => `<i class="sc-dot ${cls}" style="background:${SC_HEX[c] || "transparent"}"></i>`;
  const now = g ? tcAt(g.y, g.m || 4, L) : null;
  return `<section class="${pop ? "" : "card "}seasoncol-card">
    <div class="sec-h"><h2>유행색 기록</h2><span>${now ? `지금 ${esc(now.c)}` : `${L.length}번 바뀜`}</span></div>
    <div class="gd-row"><span class="gd-k">년</span><div class="numpad gd-pad">${Array.from({length: 10}, (_, i) => i + 1).map(n => `<button type="button" class="${y === n ? "on" : ""} ${L.some(e => e.y === n) ? "tc-has" : ""}" data-tcy="${n}" aria-pressed="${y === n}">${n}</button>`).join("")}</div></div>
    <div class="gd-row"><span class="gd-k">월</span><div class="tc-months">${ms.map(n => { const e = tcAt(y, n, L), set = !!M[`${y}-${n}`]?.c;
      return `<button type="button" class="tc-m ${m === n ? "on" : ""} ${set ? "set" : ""} ${g && g.y === y && g.m === n ? "now" : ""}" data-tcm="${n}" aria-pressed="${m === n}" aria-label="${n}월 ${e ? e.c : "모름"}${set ? " (바뀐 달)" : ""}"><b>${n}</b>${e ? dot(e.c, set ? "" : "dim") : `<i class="sc-dot none"></i>`}${set && M[`${y}-${n}`].ev ? `<em>추천</em>` : ""}</button>`; }).join("")}</div></div>
    <div class="sc-pick"><div class="sublbl" style="margin:0 0 6px">${y}년 ${m}월 <span class="hint">${own ? `${esc(own.c)}(으)로 바뀜` : eff ? `${eff.y}년 ${eff.m}월부터 ${esc(eff.c)} 그대로` : "아직 모름"} · 색을 누르면 이 달부터 그 색</span></div>
      <div class="chips sc-cols">${Object.keys(SC_HEX).map(c => `<button type="button" class="chip sm ${own?.c === c ? "on" : ""}" data-tccol="${c}" aria-pressed="${own?.c === c}">${dot(c)}${c}</button>`).join("")}</div>
      <div class="chips sc-cols" style="margin-top:6px"><button type="button" class="chip sm tc-ev ${own?.ev ? "on" : ""}" data-act="tcev" aria-pressed="${!!own?.ev}" ${own ? "" : "disabled"}>추천 영향</button><button type="button" class="chip sm" data-tccol="" ${own ? "" : "disabled"}>이 달 기록 지우기</button></div></div>
    ${L.length ? `<div class="tc-list">${L.map(e => `<button type="button" class="tc-row ${e.k === key ? "on" : ""}" data-tcgo="${e.k}"><span class="tc-d">${e.y}년 ${e.m}월</span>${dot(e.c)}<span>${esc(e.c)}</span>${e.ev ? `<span class="tag tc-evtag">추천 영향</span>` : ""}</button>`).join("")}</div>` : ""}
    ${tcPrevBox(dot)}
    <div class="hint" style="margin-top:8px">바뀐 달만 적어요. 다음에 적은 달 전까지 그 색이 유행 · 진한 점 = 바뀐 달, 옅은 점 = 이어지는 달 · 이번 회차에만 저장</div>
  </section>`;
}
/* 이전 회차 유행색 보기(제제 2026-12-11): 앞 5개 회차 칩. 누르면 그 회차 기록을 한 번만 읽어 아래에 읽기 전용으로. 다시 누르면 닫힘 */
function tcPrevBox(dot){
  const curN = pgRunNo(RUN), ns = []; for (let n = curN - 1; n >= Math.max(1, curN - 5); n--) ns.push(n);
  if (!ns.length) return "";
  const sel = ns.includes(S.tcPrevN) ? S.tcPrevN : null, P = sel ? S.tcRuns?.[sel] : null;
  const L = P ? Object.entries(P).map(([k, v]) => { const [y, m] = k.split("-").map(Number); return {y, m, o: tcOrd(y, m), ...v}; }).filter(e => e.c && tcOk(e.y, e.m)).sort((a, b) => a.o - b.o) : [];
  return `<div class="tc-prev"><span class="tc-prev-k">이전 회차</span>${ns.map(n => `<button type="button" class="chip sm ${sel === n ? "on" : ""}" data-tcprev="${n}" aria-pressed="${sel === n}">${n}</button>`).join("")}</div>
    ${sel ? `<div class="tc-prevlist">${!P ? `<span class="hint">불러오는 중…</span>` : L.length ? L.map(e => `<span class="tc-pv"><span class="tc-d">${e.y}년 ${e.m}월</span>${dot(e.c)}<span>${esc(e.c)}</span>${e.ev ? `<span class="tag tc-evtag">추천 영향</span>` : ""}</span>`).join("") : `<span class="hint">${sel}회차에는 유행색 기록이 없어요</span>`}</div>` : ""}`;
}
function tcPrevPick(n){
  if (S.tcPrevN === n){ S.tcPrevN = null; render(); return; }
  S.tcPrevN = n;
  if (!S.tcRuns?.[n]){ if (db){ let off = null, got = false;
      off = db.doc(`runs/r${n}/ui/trendcol`).onSnapshot(sn => { S.tcRuns = {...(S.tcRuns || {}), [n]: ((sn.exists && sn.data()) || {}).m || {}}; got = true; off?.(); render(); }, () => { S.tcRuns = {...(S.tcRuns || {}), [n]: {}}; render(); }); if (got) off?.(); }
    else S.tcRuns = {...(S.tcRuns || {}), [n]: {}}; }
  render();
}
function tcSave(M){ S.trendCol = M; render(); if (db) writeSerial(`${RUN}/ui/trendcol`, {m: M, t: Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
const tcKey = () => { const el = document.querySelector(".tc-m.on"), yb = document.querySelector("[data-tcy].on"); return el && yb ? `${yb.dataset.tcy}-${el.dataset.tcm}` : null; };
function viewTool(){
  if (["goal","layout","up","home"].includes(S.recSub)){ S.moreSub = S.recSub==="home" ? "todo" : S.recSub; S.recSub = "more"; }
  const cur = TOOL_SUBS.some(([k]) => k===S.recSub) ? S.recSub : "contest";
  if (cur==="log") subLog(LOG_FULL);
  const pc = pendingList().length;
  return `<section class="card subnav"><div class="seg wide toolnav">${TOOL_SUBS.map(([k,l]) => `<button class="${cur===k?"on":""}" data-rsub="${k}" aria-pressed="${cur===k}">${l}</button>`).join("")}</div></section>
  ${({prog:() => rankUnlockCard() + viewProg() + seasonColCard(), contest:viewContest, calc:viewCalc, ref:viewRef, save:viewSave, log:viewLog, set:viewSet, more:viewMore})[cur]()}`;
}
/* 저장(제제 2026-11-19): 흩어져 있던 저장 기능을 한곳에. 진행 백업 파일 · 클릭 기록 · 의류 선택 · 서버에 지금 저장 */
function viewSave(){
  return `${rollbackCard()}${backupCard()}${clickLogCard()}${selSaveCard()}${saveNowCard()}`;
}
function saveNowCard(){
  return `<section class="card prefs-card">
    <div class="sec-h"><h2>서버에 지금 저장</h2><span>Firebase</span></div>
    <p class="hint" style="margin:0 0 10px">체크는 누를 때마다 자동으로 서버에 올라가요. 혹시 빠진 게 있을까 걱정될 때만 눌러서 이 기기 상태(시설·옷·패션 체크·코디·이름)를 서버에 전부 다시 써요.</p>
    <button type="button" class="btn ghost sm" data-act="saveall" ${db ? "" : "disabled"}>지금 저장</button>
  </section>`;
}
/* ---------- 진행 기록(제제 2026-11-24) ----------
   달을 넘길 때(아래 탭 '다음 달'·달력) 그 순간 상태를 ${RUN}/ui/months {m:{"년-월":{...}}}에 남긴다 = 그 달 시작 상태.
   랭크·패션 체크 완료 수·챌린지 승리 수·시설 완료 %·신규 손님 옷 %·코디 손님 완료 수 */
const mKey = (y, m) => `${y}-${m}`, mOrd = k => { const [y, m] = k.split("-").map(Number); return (y - 1) * 12 + (m - 4); };
function progNow(){
  const fd = DATA.fac.filter(facDone).length, tr = DATA.clo.filter(c => c.done !== null), cd = tr.filter(cloDone).length;
  let fc = 0; for (let n = 1; n <= FC_MAX; n++) if (fcDone(n-1)) fc++;
  return { rank: curRank(), fc, bt: DATA.battles.filter((b, i) => btDone(i)).length, gr: DATA.battles.filter((b, i) => btReady(i) || btDone(i)).length /* 목표치 채움(승리 포함, 제제 2026-12-22) */, fac: Math.round(fd / (DATA.fac.length || 1) * 100), clo: Math.round(cd / (tr.length || 1) * 100), ca: Math.round(DATA.clo.filter(cloDone).length / (DATA.clo.length || 1) * 100), co: (S.coordDone || []).length, cq: coordReqDone() };
}
/* 코디 요청 완료 수 = 최종 완료한 손님의 요청 전부 + 진행 중인 손님의 단계 수 */
function coordReqDone(){ const per = {}; DATA.coord.forEach(r => { const n = curPerson(r.pb); per[n] = (per[n] || 0) + 1; });
  return Object.entries(per).reduce((t, [n, k]) => t + ((S.coordDone || []).includes(n) ? k : Math.min(S.coordStep?.[n] || 0, k)), 0); }
function monthSnap(y, m){
  if (!y || !m) return;
  S.months = {...(S.months || {}), [mKey(y, m)]: {...progNow(), t: Date.now()}};
  if (db) writeSerial(`${RUN}/ui/months`, {m: S.months, t: Date.now()}).catch(() => {});
  /* 그 달 시작 상태를 통째로 저장(되돌리기용). 방금 쓴 날짜·달 기록이 기기 캐시에 들어간 뒤에 */
  if (db) setTimeout(() => snapSave(`m${y}-${m}`, {kind: "month", y, m}), 500);
}
/* 지난 회차에서 같은 달(없으면 그 전 가장 가까운 달) 기록 */
const prevAt = k => { const P = S.monthsPrev || {}, o = mOrd(k); const ks = Object.keys(P).filter(x => mOrd(x) <= o).sort((a, b) => mOrd(b) - mOrd(a)); return ks.length ? P[ks[0]] : null; };
function viewProg(){
  const g = gameDate(), pct = gamePct(g), now = progNow(), M = S.months || {};
  const keys = Object.keys(M).sort((a, b) => mOrd(a) - mOrd(b));
  const cur = g ? mKey(g.y, g.m || 4) : null, pv = cur ? prevAt(cur) : null;
  const F = [["rank","랭크","",""],["fc","패션 체크","","체크"],["bt","챌린지","","챌린지"],["gr","목표치 채움","","목표"],["fac","시설","%","시설"],["clo","신규 손님 옷","%","옷"],["ca","전체 옷","%","전체옷"],["co","코디 손님","","코디"],["cq","코디 요청","","요청"]];
  const dv = (a, b, unit, zero = true) => { if (a == null || b == null) return ""; const d = a - b; return d ? `<small class="pg-d ${d > 0 ? "up" : "down"}">${d > 0 ? "+" : ""}${d}${unit}</small>` : zero ? `<small class="pg-d">±0</small>` : ""; };
  const cmp = `<div class="pg-cmp">${F.map(([k, l, u]) => `<div class="pg-c"><span class="pg-k">${l}</span><b>${now[k] ?? "-"}${now[k] != null ? u : ""}</b>${pv ? `<span class="pg-p">지난 회차 ${pv[k] ?? "-"}${pv[k] != null ? u : ""} ${dv(now[k], pv[k], u)}</span>` : ""}</div>`).join("")}</div>`;
  /* 해마다 마지막 기록 */
  const years = {}; keys.forEach(k => { years[k.split("-")[0]] = k; });
  const yrows = Object.entries(years).map(([y, k], i, arr) => { const v = M[k], b = i ? M[arr[i-1][1]] : null;
    return `<tr><th>${y}년<small>${k.split("-")[1]}월</small></th>${F.map(([f, , u]) => `<td>${v[f] ?? "-"}${v[f] != null ? u : ""}${b ? dv(v[f], b[f], u, false) : ""}</td>`).join("")}</tr>`; }).join("");
  const recent = keys.slice(-6).reverse().map(k => { const v = M[k], i = keys.indexOf(k), b = i ? M[keys[i-1]] : null, ch = b ? F.filter(([f]) => v[f] != null && b[f] != null && v[f] !== b[f]).map(([f, l, u]) => `${l} ${v[f] - b[f] > 0 ? "+" : ""}${v[f] - b[f]}${u}`) : [];
    const [yy, mm] = k.split("-"); return `<li><b>${yy}년 ${mm}월</b><span>${ch.length ? ch.join(" · ") : b ? "변화 없음" : "첫 기록"}</span></li>`; }).join("");
  /* 그래프의 이번 달 점은 달 시작 때 기록이 아니라 지금 값으로(제제 2026-12-18: 체크하면 바로 그래프에 반영). 저장된 달 기록은 그대로 두고 그릴 때만 바꾼다 */
  const ML = cur ? {...M, [cur]: {...(M[cur] || {}), ...now}} : M;
  const chart = progChart(F, ML, Object.keys(ML).sort((a, b) => mOrd(a) - mOrd(b)));
  return `<section class="card prog">
    <div class="sec-h"><h2>지금 진행</h2><span>${g ? `${g.y}년 ${g.m || 4}월 · 진행 ${pct}%` : "날짜를 아직 안 정했어요"}</span></div>
    ${g ? `<div class="gd-bar"><span style="width:${pct}%"></span></div>` : ""}
    ${cmp}
    <p class="hint" style="margin:8px 0 0">${S.prevRun ? (Object.keys(S.monthsPrev || {}).length ? "지난 회차 값은 같은 달(없으면 그 전 달) 기록이에요." : "지난 회차 달별 기록은 없어요(이번 회차부터 쌓여요).") : ""} 아래 탭 줄 '다음 달'이나 달력으로 달을 넘길 때마다 자동으로 기록돼요.</p>
  </section>
  <section class="card prog">
    <div class="sec-h"><h2>해마다</h2><span>그해 마지막 기록 · 작은 숫자는 전년 대비</span></div>
    ${yrows ? `<div class="pg-tw"><table class="pg-t"><thead><tr><th></th>${F.map(([, l, , sh]) => `<th title="${l}">${sh || l}</th>`).join("")}</tr></thead><tbody>${yrows}</tbody></table></div>` : `<div class="hint">아직 기록이 없어요</div>`}
  </section>
  ${chart}
  <section class="card prog">
    <div class="sec-h"><h2>최근 달</h2><span>지난달보다 바뀐 것</span></div>
    ${recent ? `<ul class="pg-r">${recent}</ul>` : `<div class="hint">아직 기록이 없어요</div>`}
  </section>`;
}
/* 흐름 그래프(제제 2026-12-03): 달마다 남긴 기록을 항목별 작은 꺾은선으로. 값의 크기가 서로 달라 한 판에 겹치지 않고 항목마다 따로 그린다.
   진한 선 = 이번 회차, 점선 = 지난 회차. 그래프 위를 짚으면(끌면) 모든 그래프가 그 달 값으로 바뀐다(다시 그리지 않고 글자만 바꿈). */
let PGC = null;
/* 달 순번(1년 4월 = 0) → "N년 M월". 게임의 해는 1월에 바뀐다(1년은 4~12월) */
const pgLabel = o => `${Math.floor((o + 3) / 12) + 1}년 ${(o + 3) % 12 + 1}월`;
/* 기간(제제 12-03): 기록이 시작된 달부터 그린다. 전체 · 최근 12달 · 최근 6달 · 직접(시작 달~끝 달 고르기) */
const PG_AHEAD = 3;
const PG_MODES = [["all", "전체"], ["12", "12달"], ["6", "6달"], ["3", "3달"], ["pick", "직접"]];  /* 3달 추가(제제 2026-12-16) */
/* 이번 회차에 끝까지 채운 항목(랭크 10, 패션 체크 20, 시설 100% …). 흐름 그래프에서 맨 뒤로 빼고 흐리게(제제 2026-12-18) */
function progFull(){ const n = progNow(), ppl = new Set(DATA.coord.map(r => curPerson(r.pb))).size;
  const mx = {rank: RANK_MAX, fc: FC_MAX, bt: DATA.battles.length, gr: DATA.battles.length, fac: 100, clo: 100, ca: 100, co: ppl, cq: DATA.coord.length};
  /* % 항목은 반올림 때문에 99.6%도 100으로 보이니 실제 개수로 다시 본다 */
  const real = {fac: DATA.fac.every(facDone), clo: DATA.clo.filter(c => c.done !== null).every(cloDone), ca: DATA.clo.every(cloDone)};
  return Object.fromEntries(Object.keys(mx).map(k => [k, k in real ? real[k] : mx[k] > 0 && n[k] != null && n[k] >= mx[k]])); }
function progChart(F, M, keys){
  if (!keys.length) return "";
  const FULL = progFull(); F = [...F.filter(([f]) => !FULL[f]), ...F.filter(([f]) => FULL[f])];
  /* 견줄 지난 회차(제제 12-03: 여러 회차를 같이): 바로 앞 5개 회차 중 최대 3개를 골라 점선으로. 바로 앞 회차는 이미 받고 있고(monthsPrev), 나머지는 고를 때 한 번만 읽는다 */
  const curN = pgRunNo(RUN), prevN = pgRunNo(S.prevRun), cands = []; for (let n = curN - 1; n >= Math.max(1, curN - 5); n--) cands.push(n);
  /* 기본 세팅(제제 2026-12-17): 3달 + 직전 3회차 */
  if (!S.pgCmp){ S.pgCmp = cands.slice(0, 3); S.pgCmp.forEach(pgLoad); }
  const runData = n => n === prevN ? (S.monthsPrev || {}) : (S.pgRuns?.[n] || {});
  const cmp = S.pgCmp.filter(n => cands.includes(n) || n === prevN).map(n => { const P = runData(n); return { n, P, pkeys: Object.keys(P).sort((a, b) => mOrd(a) - mOrd(b)), dash: PG_DASH[(curN - 1 - n) % PG_DASH.length], col: pgCol(curN, n) }; });
  const pLast = Math.max(-1, ...cmp.filter(c => c.pkeys.length).map(c => mOrd(c.pkeys[c.pkeys.length - 1])));
  const all = [...new Set(keys.map(mOrd))].sort((a, b) => a - b), first = all[0], lastRec = all[all.length - 1];
  const R = S.pgRange || (S.pgRange = {mode: "3"}), mode = PG_MODES.some(m => m[0] === R.mode) ? R.mode : "3";
  let x0 = first, x1 = lastRec;
  /* 최근 N달 보기에서도 지난 회차는 지금 달보다 3달 앞까지 그린다(제제 2026-12-17: 앞으로 어떻게 따라가야 하는지 보려고) */
  if (mode === "12" || mode === "6" || mode === "3"){ x0 = Math.max(first, lastRec - (+mode - 1)); if (pLast > lastRec) x1 = Math.min(pLast, lastRec + PG_AHEAD); }
  else if (mode === "pick"){ const a = all.includes(R.a) ? R.a : first, b = all.includes(R.b) ? R.b : lastRec; x0 = Math.min(a, b); x1 = Math.max(a, b); }
  else if (pLast >= 0) x1 = Math.max(lastRec, pLast);  /* 전체: 지난 회차가 그 뒤로 어떻게 갔는지도 끝까지 */
  const inR = o => o >= x0 && o <= x1, span = Math.max(1, x1 - x0);
  const W = 300, H = 60, px = o => +((o - x0) / span * W).toFixed(1);
  /* 가로 눈금: 길면 해 단위, 짧으면 달 단위 */
  const ticks = [];
  if (span > 18){ const stepY = span > 78 ? 2 : 1; for (let o = x0; o <= x1; o++) { const y = Math.floor((o + 3) / 12); if ((o === x0 && (o + 3) % 12 < 9) || ((o + 3) % 12 === 0 && y % stepY === 0)) ticks.push([o, `${y + 1}년`]); } }
  else { const st = span <= 6 ? 1 : span <= 12 ? 2 : 3; for (let o = x0; o <= x1; o += st) ticks.push([o, `${(o + 3) % 12 + 1}월`]); }
  const grid = []; for (let o = x0 + 1; o < x1; o++) if ((o + 3) % 12 === 0) grid.push(o);
  const ownOrds = all.filter(inR);
  /* 짚어 볼 수 있는 달 = 내 기록 + 견주는 회차 기록(앞으로의 달 포함) */
  const ords = [...new Set([...ownOrds, ...cmp.flatMap(c => c.pkeys.map(mOrd).filter(inR))])].sort((a, b) => a - b);
  PGC = { x0, span, cur: {}, cmp: cmp.map(c => ({ n: c.n, v: {}, col: c.col })), units: {}, ords, last: ownOrds[ownOrds.length - 1] };
  const cards = F.map(([f, l, u]) => {
    const pts = keys.filter(k => M[k][f] != null && inR(mOrd(k))).map(k => [mOrd(k), M[k][f]]);
    const pps = cmp.map(c => c.pkeys.filter(k => c.P[k][f] != null && inR(mOrd(k))).map(k => [mOrd(k), c.P[k][f]]));
    PGC.cur[f] = Object.fromEntries(pts); pps.forEach((pp, i) => { PGC.cmp[i].v[f] = Object.fromEntries(pp); }); PGC.units[f] = u;
    /* 세로 눈금은 0부터가 아니라 보이는 구간의 가장 작은 값 ~ 가장 큰 값(제제 2026-12-17: 회차 차이가 1~2라 선이 붙어 보임 → 차이를 크게) */
    const vals = [...pts, ...pps.flat()].map(p => p[1]), lo = vals.length ? Math.min(...vals) : 0, top = vals.length ? Math.max(Math.max(...vals), lo + 1) : 1;
    const py = v => +(H - 3 - (v - lo) / (top - lo) * (H - 8)).toFixed(1);
    const line = a => a.map(([o, v], i) => `${i ? "L" : "M"}${px(o)} ${py(v)}`).join(" ");
    const end = pts[pts.length - 1];
    /* 랭크는 꺾은선 대신 띠(제제 2026-12-17): 실제 기록을 보면 모든 회차가 0→10 계단이고 차이는 '몇 월에 올랐나'뿐이라 선이 겹친다.
       회차마다 한 줄, 같은 랭크인 달을 한 칸으로 묶고 랭크가 높을수록 진하게 → 칸 경계가 위아래로 어긋난 만큼이 빠르고 늦은 정도 */
    if (f === "rank"){
      const pct = o => Math.max(0, Math.min(100, (o - x0) / span * 100));
      const strip = (a, col, lab) => { const segs = []; a.forEach(([o, v]) => { const L = segs[segs.length - 1]; if (L && L.v === v) L.b = o; else segs.push({v, a: o, b: o}); });
        return `<div class="pgr-row"><span class="pgr-n">${lab}</span>${segs.map((g, i) => { const l = pct(i ? g.a - .5 : g.a - .5), r = pct(i < segs.length - 1 ? g.b + .5 : g.b + .5), w = r - l, al = (.4 + g.v / RANK_MAX * .6).toFixed(2);
          return `<i class="pgr-s ${g.v / RANK_MAX > .5 ? "dk" : ""}" style="left:${l.toFixed(2)}%;width:calc(${w.toFixed(2)}% - 2px);background:color-mix(in srgb, ${col} ${Math.round(al * 100)}%, transparent)">${w > 5 ? `<b>${g.v}</b>` : ""}</i>`; }).join("")}</div>`; };
      return `<div class="pgc pgc-rank ${FULL[f] ? "pgc-full" : ""}" data-pgc="${f}">
      <div class="pgc-h"><span class="pgc-k">${l}</span><b class="pgc-v">${end ? end[1] + u : "-"}</b><small class="pgc-p">${pgcP(f, PGC.last)}</small></div>
      <div class="pgc-plot pgr ${1 + pps.filter(pp => pp.length).length <= 4 ? "few" : ""}">${pts.length ? strip(pts, "var(--pg-cur)", "이번") : ""}${pps.map((pp, i) => pp.length ? strip(pp, cmp[i].col, `${cmp[i].n}회`) : "").join("")}<i class="pgc-x"></i></div>
      <div class="pgc-ax">${ticks.filter(([o]) => (o - x0) / span <= .9).map(([o, t]) => `<span style="left:${((o - x0) / span * 100).toFixed(2)}%">${t}</span>`).join("")}</div>
    </div>`; }
    return `<div class="pgc ${FULL[f] ? "pgc-full" : ""}" data-pgc="${f}">
      <div class="pgc-h"><span class="pgc-k">${l}</span><b class="pgc-v">${end ? end[1] + u : "-"}</b><small class="pgc-p">${pgcP(f, PGC.last)}</small></div>
      <div class="pgc-plot"><span class="pgc-top">${top}${u}</span><span class="pgc-top pgc-bot">${lo}${u}</span>
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${grid.map(o => `<path class="pgc-g" d="M${px(o)} 0V${H}"/>`).join("")}<path class="pgc-b" d="M0 ${H - .5}H${W}"/>
          ${/* 가로 보조선: 최댓값·중간(12-17) */ [top, (top + lo) / 2].map(v => `<path class="pgc-hg" d="M0 ${py(v)}H${W}"/>`).join("")}
          ${/* 이번 회차 선 아래를 옅게 채움 */ pts.length > 1 ? `<path class="pgc-a" d="${line(pts)} L${px(end[0])} ${H} L${px(pts[0][0])} ${H} Z"/>` : ""}
          ${pps.map((pp, i) => pp.length > 1 ? `<path class="pgc-l prev" style="stroke:${cmp[i].col};stroke-dasharray:none;opacity:.5" d="${line(pp)}"/>${(() => { const e = pp[pp.length - 1]; return `<path class="pgc-dot" style="stroke:${cmp[i].col};stroke-width:4;opacity:.7" d="M${px(e[0])} ${py(e[1])}h0"/>`; })()}` : "").join("")}
          ${pts.length > 1 ? `<path class="pgc-l" d="${line(pts)}"/>` : ""}
          ${/* 달마다 점: 크게 볼 때만 보임 */ pps.map((pp, i) => pp.map(([o, v]) => `<path class="pgc-pt" style="stroke:${cmp[i].col}" d="M${px(o)} ${py(v)}h0"/>`).join("")).join("")}${pts.map(([o, v]) => `<path class="pgc-pt cur" d="M${px(o)} ${py(v)}h0"/>`).join("")}
          ${end ? `<path class="pgc-dot" d="M${px(end[0])} ${py(end[1])}h0"/>` : ""}
        </svg><i class="pgc-x"></i></div>
      <div class="pgc-ax">${ticks.filter(([o]) => (o - x0) / span <= .9).map(([o, t]) => `<span style="left:${((o - x0) / span * 100).toFixed(2)}%">${t}</span>`).join("")}</div>
    </div>`; }).join("");
  const lastOrd = ownOrds[ownOrds.length - 1], rest = (ownOrds.length > 1 ? `${pgLabel(ownOrds[0])} ~ ${pgLabel(lastOrd)}` : pgLabel(lastOrd)) + (x1 > lastOrd ? ` · 지난 회차는 ${pgLabel(x1)}까지` : "");
  const opts = sel => all.map(o => `<option value="${o}" ${o === sel ? "selected" : ""}>${pgLabel(o)}</option>`).join("");
  return `<section class="card prog">
    <div class="sec-h"><h2>흐름</h2><span class="pgc-when" data-rest="${rest}">${rest}</span></div>
    <div class="pgc-ctl"><div class="pillseg">${PG_MODES.map(([k, t]) => `<button class="${mode === k ? "on" : ""}" data-pgmode="${k}" aria-pressed="${mode === k}">${t}</button>`).join("")}</div>
      ${mode === "pick" ? `<span class="pgc-pick"><select data-pgsel="a" aria-label="시작 달">${opts(x0)}</select><i>~</i><select data-pgsel="b" aria-label="끝 달">${opts(x1)}</select></span>` : ""}</div>
    <div class="pgc-leg"><span><i></i>이번 회차</span>${cands.length ? `<span class="pgc-cmp"><em>견주기</em>${cands.map(n => { const on = S.pgCmp.includes(n); return `<button type="button" class="chip sm ${on ? "on" : ""}" data-pgcmp="${n}" aria-pressed="${on}"><svg viewBox="0 0 18 4" aria-hidden="true"><path d="M0 2H18" style="stroke:${pgCol(curN, n)};stroke-width:3"/></svg>${n}회차</button>`; }).join("")}</span>` : ""}<span class="pgc-tip">그래프를 짚으면 그 달 값을 보여줘요</span></div>
    <div class="pgc-grid">${cards}</div>
  </section>`;
}
document.addEventListener("click", e => { const b = e.target.closest?.("[data-pgmode]"); if (!b) return;
  const all = Object.keys(S.months || {}).map(mOrd); S.pgRange = {mode: b.dataset.pgmode, a: Math.min(...all), b: Math.max(...all)}; render(); });
const pgRunNo = p => { const m = /r(\d+)$/.exec(p || ""); return m ? +m[1] : 0; };
/* 견주는 회차는 점선 대신 색으로 구분(제제 2026-12-17: 점선으로는 어느 회차인지 알기 어려움). 색맹에도 구분되는 5색, 회차 번호에 고정 */
const PG_COL = ["#D99A2B", "#5AA9D6", "#3FA98A", "#C987AD", "#CF6B3A"];  /* 12-17: 테마에 맞게 채도를 조금 낮춤 */
const pgCol = (curN, n) => PG_COL[(((curN - 1 - n) % PG_COL.length) + PG_COL.length) % PG_COL.length];
const PG_LOADING = new Set();
function pgLoad(n){
  if (n === pgRunNo(S.prevRun) || S.pgRuns?.[n] || PG_LOADING.has(n) || !db) return; PG_LOADING.add(n);
  let off = null, got = false;  /* 한 번만 읽고 끊는다 */
  off = db.doc(`runs/r${n}/ui/months`).onSnapshot(sn => { S.pgRuns = {...(S.pgRuns || {}), [n]: ((sn.exists && sn.data()) || {}).m || {}}; got = true; off?.(); render(); }, () => { PG_LOADING.delete(n); }); if (got) off?.();
}
const PG_DASH = ["3 3", "1 3", "8 3", "8 3 1 3", "14 4"];
document.addEventListener("click", e => { const b = e.target.closest?.("[data-pgcmp]"); if (!b) return;
  const n = +b.dataset.pgcmp, cur = S.pgCmp || [];
  if (cur.includes(n)) S.pgCmp = cur.filter(x => x !== n);
  else { if (cur.length >= 3){ toast("견주는 회차는 3개까지예요"); return; } S.pgCmp = [...cur, n];
    pgLoad(n); }
  render(); });
document.addEventListener("change", e => { const k = e.target?.dataset?.pgsel; if (!k) return; S.pgRange = {...(S.pgRange || {}), mode: "pick", [k]: +e.target.value}; render(); });
/* 견주는 회차의 그 달 값. 마우스를 댈 때만 채우면 제목 줄이 넘쳐 카드 높이가 바뀌어서(제제 2026-12-17) 늘 한 줄을 차지하게 하고 평소에는 지금 달 값을 보여 준다 */
const pgcP = (f, o) => PGC.cmp.filter(x => x.v[f]?.[o] != null).map(x => `<span style="color:${x.col}">${x.n}회 <b>${x.v[f][o]}${PGC.units[f] ?? ""}</b></span>`).join("");
function pgcAt(e){
  const plot = e.target.closest?.(".pgc-plot"); if (!plot || !PGC) return false;
  const r = plot.getBoundingClientRect(), want = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * PGC.span + PGC.x0;
  const o = PGC.ords.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a, PGC.ords[0]);
  document.querySelectorAll(".pgc").forEach(c => { const f = c.dataset.pgc, u = PGC.units[f], v = PGC.cur[f][o];
    c.querySelector(".pgc-v").textContent = v != null ? v + u : "-";
    c.querySelector(".pgc-p").innerHTML = pgcP(f, o);
    const x = c.querySelector(".pgc-x"); x.style.left = `${(o - PGC.x0) / PGC.span * 100}%`; x.classList.add("on"); });
  const w = document.querySelector(".pgc-when"); if (w) w.textContent = pgLabel(o);
  return true;
}
function pgcRest(){
  if (!PGC || !document.querySelector(".pgc-x.on")) return;
  const o = PGC.last;
  document.querySelectorAll(".pgc").forEach(c => { const f = c.dataset.pgc, v = PGC.cur[f][o];
    c.querySelector(".pgc-v").textContent = v != null ? v + PGC.units[f] : "-"; c.querySelector(".pgc-p").innerHTML = pgcP(f, o); c.querySelector(".pgc-x").classList.remove("on"); });
  const w = document.querySelector(".pgc-when"); if (w) w.textContent = w.dataset.rest;
}
document.addEventListener("pointermove", e => { if (!pgcAt(e) && e.pointerType === "mouse") pgcRest(); });
document.addEventListener("pointerdown", e => { if (!pgcAt(e)) pgcRest(); });
/* 흐름 그래프 크게 보기(제제 2026-12-11): 작은 그래프를 누르면 그 카드를 그대로 큰 팝업에 띄운다(같은 .pgc라 짚어 보기도 그대로 됨). 바깥이나 X를 누르면 닫힘 */
const PG_ZOOM = (() => { const e = document.createElement("div"); e.id = "pgzoom"; e.hidden = true; document.body.appendChild(e); return e; })();
document.addEventListener("click", e => {
  if (!PG_ZOOM.hidden){ if (!e.target.closest?.(".pgz-box") || e.target.closest?.(".pgz-x")){ PG_ZOOM.hidden = true; PG_ZOOM.innerHTML = ""; pgcRest(); } return; }
  const c = e.target.closest?.("#view .pgc"); if (!c) return;
  pgcRest();
  /* 크게 볼 때는 짚지 않아도 달마다 값을 표로(제제 2026-12-17) */
  const f = c.dataset.pgc, u = PGC?.units[f] ?? "", fmt = v => v != null ? v + u : "·";
  const tbl = PGC ? `<div class="pgz-tblw"><table class="pgz-tbl"><thead><tr><th></th><th class="cur">이번</th>${PGC.cmp.map(x => `<th style="color:${x.col}">${x.n}회</th>`).join("")}</tr></thead><tbody>${PGC.ords.map(o => `<tr class="${o === PGC.last ? "now" : o > PGC.last ? "fut" : ""}"><td>${pgLabel(o)}</td><td class="cur">${fmt(PGC.cur[f]?.[o])}</td>${PGC.cmp.map(x => `<td style="color:${x.col}">${fmt(x.v[f]?.[o])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  PG_ZOOM.innerHTML = `<div class="pgz-box"><button type="button" class="pgz-x" aria-label="닫기">${ICON.x}</button>${c.outerHTML}${tbl}</div>`;
  PG_ZOOM.hidden = false;
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !PG_ZOOM.hidden){ PG_ZOOM.hidden = true; PG_ZOOM.innerHTML = ""; } });
function viewCalc(){ return homeClear() + homeCarry() + homeCarryNow(); }
/* 현재 인계 데이터(제제 2026-11-11): 이번에 이어받는 양을 넣으면, 다음 회차에 그보다 많이 받으려면 최소 얼마가 있어야 하는지.
   돈·포인트는 '가장 많이 가졌던 값'의 20%, 랜덤 옵션은 모은 옵션 수의 5%, 씨앗은 한 회차에 얻은 수의 33%. 이어지는 값은 소수점 아래 버림.
   그래서 '지금보다 1 많이' 받으려면 (지금+1) ÷ 비율을 올림한 값이 기준. 돈·포인트 말고는 쓴 것도 센다. */
const IHN = [
  ["nmoney", "돈 20%", "G", 0.2, "가장 많이 가졌던 소지금", "최고 소지금"],
  ["npts", "포인트 20%", "P", 0.2, "가장 많이 가졌던 포인트", "최고 포인트"],
  ["nrnd", "랜덤 옵션 수", "개", 0.05, "모은 장식 옵션 수의 5%", "모은 옵션"],
  ["nfac", "인기 UP 씨앗 수", "개", 0.33, "한 회차에 얻은 수의 33%", "얻은 씨앗"],
  ["nclo", "매력 UP 씨앗 수", "개", 0.33, "한 회차에 얻은 수의 33%", "얻은 씨앗"],
];
const IHN_SEED_P = { nfac: 30, nclo: 10 };
const ihnNeed = (v, rate) => ({ more: Math.ceil((v + 1) / rate - 1e-9), same: Math.ceil(v / rate - 1e-9) });
const ihnText = ([k, , unit, rate, , what]) => { const v = ihNum(k); if (!v) return ["", ""]; const n = ihnNeed(v, rate);
  return [`${what} ${nf0(n.more)}${unit} 이상`, `같은 양만: ${nf0(n.same)}${unit}${rate === 0.33 ? ` · 1/3이면 ${nf0((v + 1) * 3)}${unit}` : ""}`]; };
function homeCarryNow(){
  const o = S.homeIhn !== false, filled = IHN.filter(([k]) => ihNum(k)).length;
  const row = it => { const [k, l, unit, , hint] = it, [a, b] = ihnText(it);
    /* 씨앗은 1개당 포인트(인기 30P, 매력 10P): +10 → +30 → +50 → +10 … 눌러서 바꾸며 필요한 포인트를 본다(제제 2026-11-11) */
    const per = IHN_SEED_P[k], step = S.ihnStep?.[k] || 10;
    const chip = per ? `<button type="button" class="chip sm ihn-add" data-ihnstep="${k}" aria-label="씨앗 ${step}개 추가에 필요한 포인트, 눌러서 개수 바꾸기">+${step}개 <b>${nf0(step * per)}P</b></button>` : "";
    return `<div class="cprow ihrow ihn ${per ? "has-add" : ""}"><label for="ih-${k}"><b>${l}</b><span>${hint}${per ? `<span class="ph-x"> · 1개 ${per}P</span>` : ""}</span></label>${chip}<input class="field" id="ih-${k}" inputmode="numeric" autocomplete="off" value="${esc(S.ih?.[k] ?? "")}" placeholder="이번에 받는 ${unit}"><span class="ihn-v" id="ihn-${k}"><b${a ? "" : ' class="none"'}>${a || "—"}</b><small>${b}</small></span></div>`; };
  return `<section class="card fold-card ${o?"open":""}">
    <button class="fold-h" data-act="hihn" aria-expanded="${o}">
      <span class="fold-ic">${ICON.carry}</span>
      <span class="fold-t"><b>현재 인계 데이터</b><span>${filled ? `${filled}칸 입력 · 다음 회차 기준값` : "이번에 이어받는 양을 넣으면 다음 회차 기준값을 알려 줘요"}</span></span>${ICON.chev}
    </button>
    ${o ? `<div class="fold-b">
      <div class="hint" style="margin-bottom:10px">인계 화면의 숫자를 넣으면, 다음 회차에 <b>지금보다 많이</b> 받으려면 최소 얼마가 있어야 하는지 보여 줘요.</div>
      <div class="cpgrid">${IHN.map(row).join("")}</div>
      <div class="hint" style="margin-top:10px">돈·포인트는 그 회차에 가장 많이 가졌던 값이 기준이에요. 옵션·씨앗은 써도 얻은 수로 세요. 이어지는 값은 소수점 아래를 버린다고 보고 계산했어요.</div>
    </div>` : ""}
  </section>`;
}
function viewSet(){
  const row = (label, inner) => `<div class="setrow"><span class="setk">${label}</span>${inner}</div>`;
  const segB = (attr, list) => `<div class="seg">${list.map(([v,l]) => `<button type="button" data-${attr}="${v}">${l}</button>`).join("")}</div>`;
  return `<section class="card prefs-card">
    <div class="sec-h"><h2>화면</h2><span>이 기기에만 저장돼요</span></div>
    ${appearancePicker()}
    ${row("기기", segB("device", [["auto","자동"],["phone","핸드폰"],["desk","PC·패드"]]))}
    ${row("테마", segB("mode", [["system","시스템"],["light","라이트"],["dark","다크"]]))}
    ${row("글꼴", segB("font", FONT_OPTS))}
    ${row("움직임", segB("motion", [["normal","기본"],["short","짧게"]]))}
    ${row("월 넘기기 알림", `<div class="seg">${[[0,"없음"],[2,"2분"],[5,"5분"]].map(([v,l]) => `<button type="button" class="${mnMin() === v ? "on" : ""}" data-mnudge="${v}" aria-pressed="${mnMin() === v}">${l}</button>`).join("")}</div>`)}
    ${/* 모양 고르기(제제 2026-12-18): 고르는 줄(전체 옷/추가옵션…, 미완료/완료/전체)과 칩 버튼의 모양. 기본 = 디자인이 정한 모양 */ row("선택 줄", segB("segst", [["auto","기본"],["line","밑줄"],["stitch","박음질"],["box","칸"]]))}
    ${row("버튼", segB("btnst", [["auto","기본"],["round","둥글게"],["square","각지게"],["line","밑줄"]]))}
    ${row("탭 메뉴 말풍선", `<div class="seg">${[0, 2, 3, 4, 5].map(n => `<button type="button" class="${subPopSec() === n ? "on" : ""}" data-subsec="${n}" aria-pressed="${subPopSec() === n}">${n ? n + "초" : "없음"}</button>`).join("")}</div>`)}
    ${row("화면 글씨", segB("lang", [["ko","한글"],["en","English"]]))}
    ${row("메인 색상", `<div class="pals">${[["rose","#955F64","빈티지 로즈"],["red","#994F53","뮤트 레드"],["taupe","#8E706E","로즈 토프"],["green","#3D6E53","세이지 그린"],["dracula","#BD93F9","드라큘라"],["mauve","#86708F","모브 라벤더"],["clay","#A06B58","테라코타"],["olive","#6F7048","올리브"],["charcoal","#5F5B5E","차콜"],["blue","#3182F6","기존 블루"]].map(([k,c,l]) => `<button type="button" class="pal" data-pal="${k}" style="--p:${c}"><i aria-hidden="true"></i>${l}</button>`).join("")}</div>`)}
  </section><section class="card prefs-card"><div class="sec-h"><h2>현재 랭크</h2><span>오른쪽 아래 빠른 보기의 랭크 탭과 같아요</span></div>${rankPanel()}</section>${homeLegend()}`;
}
function viewMore(){
  const cur = MORE_SUBS.some(([k]) => k===S.moreSub) ? S.moreSub : "todo";
  const q = S.homeQ.trim();
  const todo = () => `<section class="card hsearch-card">
    <form id="homeForm" class="hsearch" role="search">${ICON.search}<input class="search" id="homeQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="옷, 손님, 시설, 옵션 한 번에 찾기" value="${esc(S.homeQ)}" aria-label="통합 검색">${q?`<button type="button" class="iconbtn" data-act="hclear" aria-label="검색어 지우기">${ICON.x}</button>`:""}</form>
    ${q ? `<div class="hres">${homeResults(q)}</div>` : `<div class="hint" style="margin-top:10px">예: 크롭 · 도찬배 · 카페 · 폼폼 · 고딕</div>`}
  </section>${q ? "" : homeToday() + homeTodo()}`;
  return `<section class="card subnav"><div class="hint" style="margin:0 0 8px">자주 안 쓰는 화면을 모아 뒀어요</div><div class="seg wide">${MORE_SUBS.map(([k,l]) => `<button class="${cur===k?"on":""}" data-msub="${k}" aria-pressed="${cur===k}">${l}</button>`).join("")}</div></section>
  ${({todo, goal:viewGoals, layout:viewLayout, up:viewUp, exam:viewExamEdit})[cur]()}`;
}
/* 머리줄 🕘: 최근에 바꾼 것(되돌리기)을 머리줄 아래로 펼침 */
function recentPanel(){
  const keep = S.homeRc; S.homeRc = true;
  const html = homeRecent().replace('<section class="card fold-card open">', '<section class="card recent-card">').replace(/<button class="fold-h"[\s\S]*?<\/button>/, '<div class="sec-h" style="margin:0 0 6px"><h2>최근에 바꾼 것</h2><button type="button" class="chip sm fold" data-act="recent">닫기</button></div>');
  S.homeRc = keep; return html;
}

const TABS = [["clo","의류",ICON.clo],["fac","시설",ICON.fac],["coord","코디",ICON.coord],["tool","도구",ICON.tool]];
/* 검색창은 다시 그리지 않고 그대로 둠: 아이폰·아이패드 한글 조합이 끊기지 않게 함 */
function patchKeep(oldEl, newEl, keep){
  const oc = [...oldEl.childNodes], nc = [...newEl.childNodes];
  const ki = oc.findIndex(n => n===keep || (n.nodeType===1 && n.contains(keep)));
  const nki = nc.findIndex(n => n.nodeType===1 && (n.id===keep.id || n.querySelector("#"+CSS.escape(keep.id))));
  if (ki < 0 || nki < 0){ oldEl.replaceChildren(...nc); return false; }
  const anchor = oc[ki];
  oc.forEach((n,i) => { if (i!==ki) n.remove(); });
  nc.slice(0, nki).forEach(n => oldEl.insertBefore(n, anchor));
  nc.slice(nki+1).forEach(n => oldEl.appendChild(n));
  if (anchor !== keep){
    const ne = nc[nki];
    [...anchor.attributes].forEach(a => { if (!ne.hasAttribute(a.name)) anchor.removeAttribute(a.name); });
    [...ne.attributes].forEach(a => { if (anchor.getAttribute(a.name) !== a.value) anchor.setAttribute(a.name, a.value); });
    return patchKeep(anchor, ne, keep);
  }
  return true;
}
/* 목표치 빠른 보기(제제 2026-11-10): 챌린지 배틀 + 패션 체크를 다 깨려면 필요한 최소값.
   배틀 품질·매력, 패션 체크 코디 점수는 입은 옷 합계, 직원 능력은 그 배틀의 능력(접객·속도·솜씨) 하나. 승리·완료 체크한 것은 '남은 것'에서 빠짐 */
/* 목표치 점원 상세(제제 2026-11-19): 이긴 코디(내 코디 기록)가 있으면 그것, 없으면 사이트 추천 세트. 옷 이름만 */
function goalSets(i){
  const r = bRec(i), b = DATA.battles[i];
  const mine = btSlots(i).map(([k, , j]) => r.slots?.[k]?.n ?? (b.ex?.[j] || "")).filter(Boolean);
  if (btDone(i) && mine.length) return `<div class="goal-sets"><div class="goal-sets-h">클리어한 코디</div><div class="goal-sets-n">${mine.map(esc).join(" · ")}</div></div>`;
  const sets = (b.site?.sets || []).map(x => { const set = (DATA.sets || []).find(s => s.id === x.setId); if (!set) return null; const inf = setInfo(set);
    return [x.setId, inf.items.map(it => it.c ? cloName(it.c) : (it.name || "#" + it.id)), inf.items]; }).filter(Boolean);
  if (!sets.length) return mine.length ? `<div class="goal-sets"><div class="goal-sets-h">내 코디</div><div class="goal-sets-n">${mine.map(esc).join(" · ")}</div></div>` : "";
  /* 추천 세트(제제 2026-11-26): 글 목록 그대로, 줄을 누르면 아래에 그림 */
  const tile = it => { const u = it.c && S.cloImg?.[String(it.c.id)]; return `<span class="gs-it ${it.c && cloHave(it.c) ? "" : "dim"}">${u ? `<img class="mq-img" src="${u}" alt="" width="40" height="40">` : ""}<span>${esc(it.c ? cloName(it.c) : (it.name || ""))}</span></span>`; };
  return `<div class="goal-sets"><div class="goal-sets-h">추천 세트 <span class="hint">눌러서 그림 보기</span></div>${sets.map(([id, ns, items]) => { const on = S.gsOpen === `${i}|${id}`;
    if (on) needCloImg();
    return `<button type="button" class="goal-sets-n gs-tog ${on ? "on" : ""}" data-gsimg="${i}|${id}" aria-expanded="${on}"><small>${esc(setLb(id))}</small>${ns.map(esc).join(" · ")} <span class="gs-tri" aria-hidden="true">${on ? "▴" : "▾"}</span></button>${on ? `<div class="gs-items">${items.map(tile).join("")}</div>` : ""}`; }).join("")}</div>`;
}
/* 목표치 채움(제제 2026-12-10): 승리 체크와 따로, "이 점원 목표치는 채웠다"를 내가 직접 표시(까먹지 않게).
   battles/b{번호}.readyRun = 그 회차 run(승리와 같은 문서, 회차가 바뀌면 저절로 풀림). 보상·이동 같은 다른 동작은 없음 */
const btReady = k => bRec(k).readyRun === RUN;
let goalRdyLast = null;   /* 목표치 목록에서 마지막으로 채운 줄(아직 안 이긴 것 중). 그 아래 선을 진하게 해서 다음 줄을 찾기 쉽게(제제 2026-12-22) */
/* 목표치 팝업에서 승리로 체크하면 팝업을 닫고 의류 목록으로(제제 2026-12-15) */
function goalWinGo(k){ if (!btDone(k)) return; S.quick = null; S.goalSt = null; if (S.tab !== "clo") S.tab = "clo"; remember(); render(); requestAnimationFrame(scrollCloList); }
const touchUi = () => { try{ return matchMedia("(pointer: coarse)").matches; }catch(e){ return false; } };
async function toggleBtReady(k){
  const on = !btReady(k), rec = {...bRec(k)};
  if (on) rec.readyRun = RUN; else delete rec.readyRun;
  S.battleRec = {...S.battleRec, [k]: rec}; render();
  toast(on ? `${bShort(k)} 목표치 채움으로 표시` : `${bShort(k)} 목표치 채움 취소`, on ? () => { if (btReady(k)) toggleBtReady(k); } : null);
  if (db) try{ await writeSerial(`battles/b${k}`, {...rec, t:Date.now(), by:"app"}); }catch(e){ showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
}
function goalPanel(){
  const bts = DATA.battles.map((b, i) => ({i, b, v: b.site?.values || [], done: btDone(i)})).filter(x => x.v.length);
  const fcs = DATA.checks.map((c, oi) => ({oi, c, cv: c.site?.req?.cv, done: fcDone(oi)})).filter(x => x.cv != null);
  const left = a => a.filter(x => !x.done);
  const row = (k, x, val, who) => `<div class="goal-row"><span class="k">${k}</span><b>${val != null ? nf0(val) : "-"}</b><span class="w">${x ? esc(who(x)) : "모두 끝"}</span></div>`;
  /* 점원별(제제 2026-11-10): 점원 장르의 챌린지 배틀 + 같은 큰 장르 조건의 패션 체크 */
  const staff = DATA.up.staff.map((x, i) => { const m = x.match(/^(.*) \((.*)\)$/); return {i, name: m ? m[1] : x, g: m ? m[2] : ""}; });
  const chips = `<div class="chips goal-st"><button class="chip sm ${S.goalSt == null ? "on" : ""}" data-goalst="" aria-pressed="${S.goalSt == null}">전체</button>${staff.map(x => `<button class="chip sm ${S.goalSt === x.i ? "on" : ""} ${btDone(x.i) ? "fcdone" : btReady(x.i) ? "gready" : ""}" data-goalst="${x.i}" aria-pressed="${S.goalSt === x.i}">${esc(x.name)}<small>${esc(x.g)}</small></button>`).join("")}</div>`;
  if (S.goalSt != null && staff[S.goalSt]){
    const st = staff[S.goalSt], bt = bts.find(x => x.i === st.i), main = SUB_GENRE[st.g.replace(/\s/g, "")] || "";
    const fl = fcs.filter(x => (x.c.site?.req?.conds || []).some(c => c === `장르: ${main}` || c === `장르: ${layGName(main)}`));
    const sn = bt && (!bt.b.stat || bt.b.stat === "-" ? "특기 능력" : bt.b.stat);
    return `<div class="goalpanel"><div class="sublbl" style="margin:0 0 8px">목표치 <span class="hint">점원 장르 기준 · 합계</span></div>${chips}
      <div class="goal-b"><div class="sublbl goal-ttl" style="margin:0 0 4px"><span>${esc(st.name)} · ${esc(st.g)}${main ? ` ${typeTag(layGName(main))}` : ""}</span>${bt ? `<button type="button" class="goal-win goal-rdy ${(btReady(bt.i) || bt.done)?"on":""}" data-btready="${bt.i}" aria-pressed="${(btReady(bt.i) || bt.done)}" aria-label="${esc(bShort(bt.i))} 목표치 ${(btReady(bt.i) || bt.done)?"채움 취소":"채움 체크"}">${ICON.ok}${(btReady(bt.i) || bt.done) ? "목표 채움" : "목표 체크"}</button><button type="button" class="goal-win ${bt.done?"on":""}" data-btdone="${bt.i}" aria-pressed="${bt.done}" aria-label="${esc(bShort(bt.i))} 챌린지 ${bt.done?"승리 취소":"승리 체크"}">${ICON.ok}${bt.done ? "승리함" : "승리 체크"}</button>` : ""}</div>
        ${bt ? `
          ${(() => { const rw = btRewardOpt(bt.i); return rw ? `<div class="goal-row goal-rw"><span class="k">보상</span><b class="goal-sp"><span>${spIc()}${esc(rw)}</span></b><span class="w"></span></div>` : ""; })()}
          ${row("품질 합계", bt, bt.v[0], () => "입은 옷 합계")}${row("매력 합계", bt, bt.v[1], () => "입은 옷 합계")}${row(`직원 ${sn}`, bt, bt.v[2], () => "출전 직원 한 명")}
          ${bt.b.note ? `<div class="hint" style="margin-top:4px">${esc(bt.b.note)}</div>` : ""}${goalSets(bt.i)}` : `<div class="hint">이 점원 장르의 챌린지가 없어요</div>`}</div>
      <div class="goal-b"><div class="sublbl" style="margin:0 0 4px">${esc(layGName(main) || "같은 장르")} 패션 체크</div>
        ${fl.length ? fl.map(x => `<div class="goal-row"><span class="k">패션 체크 ${x.oi+1}</span><b>${nf0(x.cv)}</b><span class="w">${esc(x.c.site.req.conds.map(c => c.replace(/^[^:]+:\s*/, "")).join(" + "))}${x.c.site.req.facN != null ? ` · 시설 점수 ${nf0(x.c.site.req.facN)}` : ""}${x.done ? " · 완료 ✓" : ""}</span></div>`).join("") : `<div class="hint">장르 조건이 이 장르인 패션 체크가 없어요</div>`}</div>
      <div class="hint">품질·매력·코디 점수는 입은 옷 합계 · 출처: KairoHistory 배틀·패션 체크</div></div>`;
  }
  return `<div class="goalpanel"><div class="sublbl" style="margin:0 0 8px">목표치 <span class="hint">챌린지 ${bts.filter(x => x.done).length}/${bts.length} · 패션 체크 ${fcs.filter(x => x.done).length}/${fcs.length} · 합계 기준</span></div>
    ${chips}<div class="goal-b goal-gl">${(() => { const L = [...staff].sort((a, b) => (btDone(a.i) ? 1 : 0) - (btDone(b.i) ? 1 : 0)); let last = null; L.forEach(st => { if (btReady(st.i) && !btDone(st.i)) last = st.i; }); goalRdyLast = last; return L; })().map(st => {  /* 이긴 장르는 아래로(제제 2026-11-23) */ const bt = bts.find(x => x.i === st.i); if (!bt) return "";
      const sn = !bt.b.stat || bt.b.stat === "-" ? "특기" : bt.b.stat;
      /* 전체 목록에서 바로 체크(제제 2026-12-11): 줄 끝에 [목표] [승리]. 줄 자체를 누르면 지금처럼 그 점원 자세히 */
      const rdy = btReady(st.i) || bt.done /* 승리하면 목표도 채운 것으로 표시(제제 2026-12-11) */, acts = touchUi() ? `<button type="button" class="goal-cyc ${bt.done ? "s2" : rdy ? "s1" : ""}" data-btcyc="${st.i}" aria-label="${esc(st.g)} ${bt.done ? "챌린지 승리함, 누르면 취소" : rdy ? "목표치 채움, 누르면 승리 체크" : "누르면 목표치 채움 체크"}"><i class="c1">${ICON.ok}</i><i class="c2">${ICON.ok}</i></button>` : `<span class="goal-acts"><button type="button" class="goal-win goal-rdy ${rdy?"on":""}" data-btready="${st.i}" aria-pressed="${rdy}" title="목표치 채움" aria-label="${esc(st.g)} 목표치 ${rdy?"채움 취소":"채움 체크"}">${ICON.ok}</button><button type="button" class="goal-win ${bt.done?"on":""}" data-btdone="${st.i}" aria-pressed="${bt.done}" title="챌린지 승리" aria-label="${esc(st.g)} 챌린지 ${bt.done?"승리 취소":"승리 체크"}">${ICON.ok}</button></span>`;
      return `<div class="goal-grw ${bt.done ? "done" : ""} ${goalRdyLast === st.i ? "rdy-last" : ""}"><button type="button" class="goal-gr ${bt.done ? "done" : ""}" data-goalst="${st.i}"><span class="k">${esc(st.g)}</span><span class="w"><span>품질&nbsp;<b>${nf0(bt.v[0])}</b></span> · <span>매력&nbsp;<b>${nf0(bt.v[1])}</b></span> · <span>${esc(sn)}&nbsp;<b>${nf0(bt.v[2])}</b></span></span></button>${acts}</div>`; }).join("")}</div>
    <div class="hint">장르를 누르면 그 점원 챌린지 자세히 · ${touchUi() ? `줄 끝 체크: 한 번 누르면 <span class="goal-lg rdy">목표치 채움</span>, 한 번 더 누르면 <span class="goal-lg win">챌린지 승리</span>` : `줄 끝 체크: <span class="goal-lg rdy">노랑</span> 목표치 채움, <span class="goal-lg win">색</span> 챌린지 승리`} · 품질·매력은 입은 옷 합계, 직원 능력은 출전 직원 한 명 기준 · 출처: KairoHistory 배틀</div></div>`;
}
/* 스크롤 위치 기억(제제 2026-11-10): 폰에서 게임과 오가면 페이지가 다시 열려 맨 위로 가던 문제.
   탭별 위치를 이 기기에 저장해 두고, 다시 열렸을 때(2시간 안) 같은 탭이면 데이터가 다 그려진 뒤 그 위치로 */
const SCR_KEY = "fms-scroll", SCR_BOOT = Date.now();
let scrPending = (() => { try{ const v = JSON.parse(localStorage.getItem(SCR_KEY) || "null"); return v && Date.now() - v.t < 2*3600e3 ? v : null; }catch(e){ return null; } })();
/* 2026-11-17: 코디에서 손님을 눌러 내려가 본 뒤 게임에 갔다 오면 맨 위로 가던 문제 →
   ① 손님 카드가 늦게 그려져도 맞춰지게 '보던 손님 카드'를 기준점으로 저장(위치 숫자는 예비)
   ② 화면을 톡 건드리기만 해도 복원이 취소되던 것 → 실제로 스크롤할 때만 취소, 기다리는 시간 20초 */
const scrAnchor = () => { const top = 70; const el = [...document.querySelectorAll("#view [data-coname]")].find(e => e.getBoundingClientRect().bottom > top);
  return el ? { anchor: el.dataset.coname, off: Math.round(el.getBoundingClientRect().top) } : {}; };
const scrSave = () => { if (scrPending) return; try{ localStorage.setItem(SCR_KEY, JSON.stringify({tab:S.tab, sub:S.coordSub, y:Math.round(scrollY), ...(S.tab === "coord" ? scrAnchor() : {}), t:Date.now()})); }catch(e){} };
{ let tm = null; addEventListener("scroll", () => { clearTimeout(tm); tm = setTimeout(scrSave, 250); }, {passive:true});
  addEventListener("pagehide", scrSave); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") scrSave(); }); }
function scrRestore(){
  const p = scrPending; if (!p) return;
  if (Date.now() - SCR_BOOT > 20000 || p.tab !== S.tab || (p.tab === "coord" && p.sub !== S.coordSub)){ scrLog("rs-end", p); scrPending = null; return; }
  let y = null;
  if (p.anchor){ const el = document.querySelector(`#view [data-coname="${CSS.escape(p.anchor)}"]`); if (el) y = Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - (p.off || 0))); }
  if (y == null && !p.anchor && document.documentElement.scrollHeight >= p.y + innerHeight * 0.6) y = p.y;
  if (y == null) return;
  if (Math.abs(scrollY - y) > 2){ p.mine = y; scrollTo(0, y); }
  if (!p.doneAt){ p.doneAt = Date.now(); scrLog("rs-ok", p); }
  if (Date.now() - p.doneAt > 2500) scrPending = null;
}
/* 2026-11-18: 아이폰은 앱 전환 제스처가 화면 터치로 들어와 복원이 바로 취소되던 것으로 보임 →
   복원이 한 번 된 뒤에 사용자가 크게(120px 넘게) 움직였을 때만 취소. 카드가 늦게 와도 맞추도록 20초 동안 0.3초마다 다시 시도 */
addEventListener("scroll", () => { const p = scrPending; if (p?.doneAt && p.mine != null && Math.abs(scrollY - p.mine) > 120){ scrLog("rs-user", p); scrPending = null; } }, {passive:true});
{ const iv = setInterval(() => { if (!scrPending){ clearInterval(iv); return; } scrRestore(); }, 300); }
setTimeout(() => scrLog("boot", scrPending || {}), 0);  // 다시 열렸을 때 저장된 위치가 있었는지(클릭 기록에 남김)
function scrLog(k, p){ try{ (window.__fmsClickPush || (() => {}))({ k, y:Math.round(scrollY), py:p?.y, an:p?.anchor || "", tab:S.tab }); }catch(e){} }
/* 마네킹 완성 알림(제제 2026-11-26): 내가 누른 직후에 새로 '완성 가능'이 된 마네킹을 장르별로 아래 알림에.
   불러오기·다른 기기 동기화로 바뀐 건 알리지 않고 기준만 맞춤. 되돌리기 알림이 떠 있으면 그 글 뒤에 붙임 */
let _mqPrev = null, _lastTap = 0;
document.addEventListener("click", () => { _lastTap = Date.now(); }, true);
function mqNotify(){
  if (!DATA.mqRecs?.length) return;
  const cur = new Set();
  LAY_G.forEach((g, gi) => mqPlan(gi).list.forEach(m => { if (m.built || mqReady(m)) cur.add(mqBKey(gi, m.k)); /* 만듦도 같이 세서 만듦 취소로는 알림 안 뜨게 */ }));
  const prev = _mqPrev; _mqPrev = cur;
  if (!prev || Date.now() - _lastTap > 3000) return;
  /* 장르·개수 없이 '마네킹 완성'만(제제 2026-11-26) */
  if (![...cur].some(k => !prev.has(k))) return;
  const t = $("#toast");
  if (undoFn && t.classList.contains("show")){ const el = $("#toastMsg"); toastIc("mq", BI.mq, "마네킹 완성"); }
  else toast("마네킹 완성");
}
/* 접기·펼치기 표시(제제 2026-12-04): 작은 삼각형 글자(▴▾) 대신 또렷한 화살괄호 아이콘. 글자는 코드에 그대로 두고 그릴 때 바꿈 */
const TRI_UP = '<svg class="tri-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
const TRI_DN = '<svg class="tri-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const triIc = h => h.replace(/▴/g, TRI_UP).replace(/▾/g, TRI_DN);
let _mqNT = null;
function render(){
  _optAll = null;
  clearTimeout(_mqNT); _mqNT = setTimeout(mqNotify, 0);
  counts();
  const ae = document.activeElement;
  /* 검색칸 ×는 그릴 때 HTML에 같이 넣음(제제 2026-12-02): 그린 뒤 DOM에서 감싸면 입력 중인 칸이 옮겨져 키보드가 내려가던 문제 */
  const html = triIc(`<div class="stack">${({fac:viewFac,clo:viewClo,coord:viewCoord,tool:viewTool})[S.tab]()}</div>`)
    .replace(/<input class="search"[^>]*>/g, m => `<span class="swrap">${m}<button type="button" class="sclear" data-act="sclear" aria-label="검색어 지우기">×</button></span>`);
  const view = $("#view");
  window.__fx?.before();  /* v2 디자인 움직임: 다시 그리기 전 상태 기억(ui/motion.ts) */
  /* 코디 팝업(제제 2026-11-23: 아이폰에서 스크롤이 안 내려감): 저장·동기화로 다시 그릴 때마다 팝업 안 스크롤이 맨 위로 돌아가던 것.
     내용이 같으면 다시 그리지 않고, 바뀌면 스크롤 위치를 이어 줌 */
  const mb0 = view.querySelector(".comodal-b"), mbTop = mb0 ? mb0.scrollTop : 0, mbKey = mb0 ? S.coModal : null;
  if (mb0 && html === render._last){ renderSheet(); return; }
  render._last = html;
  if (ae && ae.classList?.contains("search") && ae.id && view.contains(ae)){
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    if (!patchKeep(view, tmp, ae)) view.innerHTML = html;
  } else {
    const focusId = ae && (ae.tagName==="INPUT" || ae.tagName==="TEXTAREA") ? ae.id : "", caret = ae?.selectionStart;
    view.innerHTML = html;
    if (focusId){ const el=document.getElementById(focusId); if(el){ el.focus({preventScroll:true}); try{el.setSelectionRange(caret,caret)}catch(e){} } }
  }
  if (mbKey && mbKey === S.coModal){ const mb1 = view.querySelector(".comodal-b"); if (mb1) mb1.scrollTop = mbTop; }
  renderSheet();
  document.documentElement.classList.toggle("modal-open", S.tab === "coord" && S.coordSub === "req" && !!S.coModal && !!document.querySelector(".comodal"));
  if (scrPending) requestAnimationFrame(scrRestore);
  const qk = $("#quick");
  { const rb = document.querySelector('#fab [data-q="rank"]'); if (rb){ const R = curRank(); rb.hidden = R != null && R >= RANK_MAX; rb.querySelector(".fabrank").textContent = R != null ? `R${R}` : "R?"; if (rb.hidden && S.quick==="rank") S.quick = null; } }
  /* 목표치·개량 옵션은 한 버튼 안의 탭으로(제제 2026-11-18: 둘을 계속 오감). 마지막에 본 탭을 기억 */
  { const ub = document.querySelector('#fab [data-q="up"]'); if (ub) ub.hidden = true; if (S.quick === "up"){ S.quick = "goal"; S.guTab = "up"; } }
  /* 날짜·목표치·개량 옵션을 한 창의 탭으로(제제 2026-11-19: 달 바꾸고 바로 목표치·개량 옵션을 봄). 달력 버튼 = 날짜 탭, 과녁 버튼 = 목표치/개량 옵션 */
  /* 오른쪽 아래 버튼은 하나만(제제 2026-11-24): 날짜·랭크·목표치·개량 옵션을 한 창의 탭으로 */
  if (S.quick === "memo"){ S.quick = null; S.datePop = true; } else if (S.quick === "rank"){ S.quick = "rank"; } else if (S.quick === "goal"){ S.quick = "gu"; S.guTab = S.guTab || S.guLast || "goal"; }
  if (S.guTab === "rank" || S.guTab === "date") S.guTab = "goal";  /* 날짜는 팝업에서 빼고 달력 탭 길게 누르기로(제제 2026-12-04) */
  document.querySelectorAll('#fab [data-q="memo"], #fab [data-q="rank"]').forEach(b => { b.hidden = true; });
  if (S.guTab === "exam" && examAllDone()) S.guTab = "goal";
  const guTabs = () => `<div class="gutabs-wrap"><div class="seg wide gutabs">${[["goal","목표치"],["up","개량<span class=\"ph-x\"> 옵션</span>"], ...(examAllDone() ? [] : [["exam","자격<span class=\"ph-x\">시험</span>"]])].map(([k, l]) => `<button type="button" class="${(S.guTab || "goal") === k ? "on" : ""}" data-gutab="${k}" aria-pressed="${(S.guTab || "goal") === k}">${l}</button>`).join("")}</div></div>`;
  /* 넓은 화면 + 일반 옷(특수옵션·액세서리 제외) 100% 완료(제제 2026-12-03): 이 시점엔 개량하며 목표치를 계속 견줘 보므로,
     오른쪽 아래 버튼 대신 목표치 | 개량 옵션을 반반 나눈 창을 늘 띄운다(날짜 탭 없음). [접기]로 줄이면 버튼이 다시 나오고, 버튼을 누르면 다시 펼친다.
     아래 탭의 날짜·랭크를 누르면 그동안만 원래 팝업이 대신 보인다 */
  /* 자격시험은 반반 창 안에 그대로 둔다(제제 2026-12-03): 다 체크하기 전까지 왼쪽 칸 위에 [목표치 | 자격시험] */
  /* 12-04 다시: 늘 떠 있지 않고, 넓은 화면의 가운데 팝업 내용이 반반으로 바뀜(버튼으로 열고 닫음) */
  const dock = dockOk() && S.quick === "gu" && S.guTab !== "date";
  const dkExam = dock && !examAllDone(), dkLeft = dkExam && S.guTab === "exam" ? "exam" : "goal";
  document.documentElement.classList.toggle("dock-on", dock);
  if (qk) qk.classList.toggle("dock", dock);
  if (qk && dock){ const keep = [...qk.querySelectorAll(".qdock-c")].map(e => e.scrollTop);
    qk.innerHTML = `<div class="qpanel qdock">
      <div class="qdock-b"><section class="qdock-c" aria-label="${dkLeft === "exam" ? "자격시험" : "목표치"}">${dkExam ? `<div class="seg qdock-tabs">${[["goal","목표치"],["exam","자격시험"]].map(([k, l]) => `<button type="button" class="${dkLeft===k?"on":""}" data-gutab="${k}" aria-pressed="${dkLeft===k}">${l}</button>`).join("")}</div>` : ""}${dkLeft === "exam" ? examPanel() : goalPanel()}</section><section class="qdock-c" aria-label="개량 옵션">${upFinder(true, true)}</section></div></div>`;
    qk.hidden = false; qk.querySelectorAll(".qdock-c").forEach((e, i) => { e.scrollTop = keep[i] || 0; }); }
  else if (qk){ qk.innerHTML = S.quick ? `<div class="qpanel">${S.quick==="rank" ? rankPanel() : guTabs() + (S.guTab === "rank" ? rankPanel() : S.guTab === "date" ? gameDatePanel() + homeMemo(true) : S.guTab === "exam" ? examPanel() : (S.guTab || "goal") === "up" ? upFinder(true, true) : goalPanel())}</div>` : ""; qk.hidden = !S.quick; }
  document.querySelectorAll("#fab [data-q]").forEach(b => { const q = b.dataset.q, on = S.quick==="gu" ? q==="goal" : S.quick===q; b.classList.toggle("on", on); b.setAttribute("aria-expanded", on); });
  fabSync(); placeQuick(); datePopSync(); subPopSync();
  const rp = $("#recentPanel"); if (rp){ rp.innerHTML = S.recentOpen ? recentPanel() : ""; rp.hidden = !S.recentOpen; }
  $("#recentBtn")?.classList.toggle("on", !!S.recentOpen); $("#recentBtn")?.setAttribute("aria-expanded", !!S.recentOpen);
  window.__prefsApply?.();
  renderSum();
  const pc = pendingList().length;
  /* 탭 줄 맨 끝 '다음 달'(제제 2026-11-24): 탭을 바꾸지 않고 누르면 게임 달만 한 칸 넘김. 지금 달을 같이 보여 줌 */
  { const gd = gameDate(), mLab = gd ? `${gd.y}년 ${gd.m || 4}월` : "날짜";
    $("#tabs").style.setProperty("--tabn", TABS.length + 1 + (TREND_ON ? 1 : 0) + (curRank() != null && curRank() >= RANK_MAX ? 0 : 1)); $("#tabs").innerHTML = TABS.map(([k,l,ic]) => `<button class="${S.tab===k?"on":""}" data-tab="${k}" aria-current="${S.tab===k?"page":"false"}"><span class="tic">${ic}</span><span>${l}</span></button>`).join("")
      + (() => { const Rk = curRank(); if (Rk != null && Rk >= RANK_MAX) return "";
        /* 탭 줄 '다음 랭크'(제제 2026-11-24): 누르면 랭크 +1(그 랭크 옷본도 자동 선택), 10이 되면 사라짐 */
        const nx = Rk == null ? 0 : Rk + 1;
        return `<button type="button" class="tab-month tab-rank" data-rankset="${nx}" aria-label="지금 랭크 ${Rk ?? "안 정함"}, 누르면 랭크 ${nx}로"><span class="tic tm-ic"><b class="tr-k">R</b></span><span class="tm-l">${Rk == null ? "랭크" : `랭크 ${Rk}`} <b>▸</b></span></button>`; })()
      /* 탭 줄 '유행'(제제 2026-12-10): 누르면 유행색 기록 말풍선(도구 > 진행의 카드와 같은 것). 지금 유행색을 점으로 보여 줌 */
      + (() => { if (!TREND_ON) return ""; const e = gd ? tcAt(gd.y, gd.m || 4) : null, on = S.datePop === "trend";
        return `<button type="button" class="tab-month tab-trend ${on ? "on" : ""}" data-act="tcpop" aria-expanded="${on}" aria-label="유행색 기록${e ? `, 지금 ${esc(e.c)}` : ""}"><span class="tic tm-ic"><i class="sc-dot tt-dot ${e ? "" : "none"}" style="background:${e ? SC_HEX[e.c] : "transparent"}"></i></span><span class="tm-l">유행</span></button>`; })()
      + `<button type="button" class="tab-month" data-act="gdnext" aria-label="${esc(mLab)}, 누르면 다음 달로, 길게 누르면 날짜·메모"><span class="tic tm-ic">${ICON.cal}</span><span class="tm-l">${esc(gd ? `${gd.m || 4}월` : "날짜")} <b>▸</b></span></button>`; }
  /* 검색칸 오른쪽 끝 ×: 화면(#view) 밖의 검색칸만 여기서 감쌈(안은 위 html에서 이미 감쌈). 글씨가 있을 때만 보임 */
  document.querySelectorAll("input.search").forEach(el => { if (el.parentElement.classList.contains("swrap") || document.activeElement === el) return;
    const w = document.createElement("span"); w.className = "swrap"; el.replaceWith(w); w.appendChild(el);
    w.insertAdjacentHTML("beforeend", `<button type="button" class="sclear" data-act="sclear" aria-label="검색어 지우기">×</button>`); });
  applyLang();
  window.__fx?.after();  /* 새로 생긴 것만 등장 표시 */
}

/* 내려 볼 때 위에 붙는 요약줄(2026-11-06 제제: 고른 칩 요약만). 의류 = 고른 칩, 시설 = 장르·패션 체크(이전·다음)·아이템 */
function sumHtml(){
  const chip = (attr, v, label) => `<button class="chip sm on" data-${attr}="${esc(v)}" aria-label="${esc(label)} 빼기">${esc(label)} ×</button>`;
  /* 의류는 위에 붙는 요약줄 안 띄움(제제 2026-11-19: 정신없음) */
  if (S.tab==="clo" || S.tab==="fac") return "";  /* 시설도(제제 2026-11-19) */
  if (false){
    const cs = [...S.cloCat.map(v => chip("ccat", v, v)), ...S.cloPat.map(v => chip("cpat", v, v)), ...S.cloMat.map(v => chip("cmat", v, v)), ...S.cloOpt.map(v => chip("copt", v, v))];
    const bt = S.cloBt != null && DATA.battles[S.cloBt] ? `<button class="chip sm on" data-cbt="${S.cloBt}">${esc(bShort(S.cloBt))} ×</button>` : "";
    if (!cs.length && !bt) return "";
    return `<div class="sum-chips">${cs.join("")}${bt}</div><button class="chip sm" data-act="sumtop">조건 ▴</button>`;
  }
  if (S.tab==="fac"){
    const sel = S.facFcSel, one = sel.length===1 && S.fcMode!=="multi";
    const fc = sel.length ? `${one?`<button class="chip sm ghostchip" data-act="fcprev" aria-label="이전 패션 체크">‹</button>`:""}${sel.map(n => chip("fcn", n, `체크 ${n}`)).join("")}${one?`<button class="chip sm ghostchip" data-act="fcnext" aria-label="다음 패션 체크">›</button>`:""}` : "";
    const ty = S.facType && S.facType!=="전체" ? `<button class="chip sm on" data-ftype="전체">${esc(S.facType)} ×</button>` : "";
    const it = S.itemPick ? `<button class="chip sm on" data-pick="">${esc(S.itemPick)} ×</button>` : "";
    if (!ty && !fc && !it) return "";
    return `<div class="sum-chips">${ty}${fc}${it}</div><button class="chip sm" data-act="sumtop">조건 ▴</button>`;
  }
  return "";
}
function renderSum(){ const el = $("#sumBar"); if (!el) return; const h = sumHtml(); el.innerHTML = h; el.dataset.on = h ? "1" : ""; sumVis(); }
function sumVis(){ const el = $("#sumBar"); if (!el) return; const list = document.querySelector("#view .list"); const top = list ? list.getBoundingClientRect().top : 1e9; el.classList.toggle("show", !!el.dataset.on && top < 40 && !S.sheet); }
addEventListener("scroll", sumVis, {passive:true});
/* 반반 창을 띄울 조건: 넓은 화면(900px 이상) + 특수옵션·액세서리를 뺀 옷을 전부 완료 */
const dockWide = typeof matchMedia === "function" ? matchMedia("(min-width: 740px)") : null;
const dockOk = () => !!dockWide?.matches && DATA.clo.length > 0 && DATA.clo.every(c => isSp(c) || isAcc(c) || cloDone(c));
try{ S.dockMin = localStorage.getItem("fms-dockmin") === "1"; }catch(e){}
dockWide?.addEventListener?.("change", () => render());
/* 팝업·반반 창의 닫기 = 과녁 버튼 그 자리(제제 2026-12-04): 열려 있으면 과녁 버튼이 ×로 바뀌고(같은 버튼이라 위치가 똑같음),
   팝업은 그 버튼을 조금 넉넉히(8px) 감싸는 자리에 오른쪽 아래 모퉁이를 둔다. 버튼 위치는 디자인·기기마다 달라서 재서 맞춤 */
const FAB_GOAL = document.querySelector('#fab [data-q="goal"]'), FAB_GOAL_IC = FAB_GOAL ? FAB_GOAL.innerHTML : "";
const FAB_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const fabWide = () => document.documentElement.clientWidth >= 740;
function fabSync(){ if (!FAB_GOAL) return; const qk = $("#quick"), open = !!qk && !qk.hidden, x = open && !fabWide();
  if ((FAB_GOAL.dataset.x === "1") !== x){ FAB_GOAL.dataset.x = x ? "1" : ""; FAB_GOAL.innerHTML = x ? FAB_X : FAB_GOAL_IC; }
  FAB_GOAL.classList.toggle("on", open); FAB_GOAL.setAttribute("aria-expanded", open); FAB_GOAL.title = open ? "닫기" : "날짜 · 랭크 · 목표치 · 개량 옵션"; }
function placeQuick(){ const qk = $("#quick"); if (!qk || !FAB_GOAL) return;
  /* 넓은 화면(왼쪽 메뉴 바)은 가운데 팝업이라 CSS가 자리를 잡음 */
  if (fabWide()){ qk.style.left = qk.style.right = qk.style.bottom = ""; return; }
  if (qk.hidden) return;
  const r = FAB_GOAL.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight; if (!r.width) return;
  qk.style.bottom = Math.max(4, Math.round(H - (r.top + FAB_GOAL.offsetHeight) - 8)) + "px";
  qk.style.right = Math.max(4, Math.round(W - (r.left + FAB_GOAL.offsetWidth) - 8)) + "px"; qk.style.left = qk.style.right; }  /* 휴대폰은 좌우 여백을 같게 */
addEventListener("resize", () => { fabSync(); placeQuick(); });
/* 날짜 말풍선(제제 2026-12-04): 날짜·메모는 팝업에서 빼고, 메인 탭의 달력 버튼을 1초 이상 길게 누르면 그 버튼 옆에 말풍선으로 뜬다.
   짧게 누르면 전처럼 다음 달로. 내용은 예전 팝업의 날짜 탭 그대로(gameDatePanel + homeMemo). 바깥을 누르면 닫힘 */
const DATE_POP = (() => { const e = document.createElement("div"); e.id = "datepop"; e.hidden = true; document.body.appendChild(e); return e; })();
const dateBtn = () => document.querySelector(S.datePop === "trend" ? 'nav.tabs .tab-trend' : 'nav.tabs .tab-month[data-act="gdnext"]');
function datePopSync(){
  if (!S.datePop){ DATE_POP.hidden = true; DATE_POP.innerHTML = ""; return; }
  const ae = document.activeElement, typing = ae && DATE_POP.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName);
  if (!typing) DATE_POP.innerHTML = triIc(`<div class="qpanel">${S.datePop === "trend" ? seasonColCard(true) : gameDatePanel() + homeMemo(true)}</div>`);  /* 적는 중에는 다시 그리지 않음 */
  DATE_POP.hidden = false; datePopPlace(); }
function datePopPlace(){ const b = dateBtn(); if (DATE_POP.hidden || !b) return;
  const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, st = DATE_POP.style;
  st.left = st.right = st.top = st.bottom = "";
  if (W >= 740){ DATE_POP.dataset.side = "left"; st.left = Math.round(r.right + 14) + "px";
    const h = DATE_POP.offsetHeight, top = Math.max(12, Math.min(H - h - 12, r.top + r.height / 2 - h / 2)); st.top = Math.round(top) + "px";
    st.setProperty("--ar", Math.round(r.top + r.height / 2 - top) + "px"); }
  else { DATE_POP.dataset.side = "bottom"; st.left = "8px"; st.right = "8px"; st.bottom = Math.round(H - r.top + 12) + "px";
    st.setProperty("--ar", Math.round(r.left + r.width / 2 - 8) + "px"); } }
addEventListener("resize", datePopPlace);
{ let t = null, x0 = 0, y0 = 0, held = false;
  const stop = () => { clearTimeout(t); t = null; };
  document.addEventListener("pointerdown", e => { const b = e.target.closest?.('.tab-month[data-act="gdnext"]'); stop(); held = false; if (!b) return;
    x0 = e.clientX; y0 = e.clientY;
    t = setTimeout(() => { t = null; held = true; S.datePop = true; S.quick = null; try{ navigator.vibrate?.(12); }catch(_){ } render(); }, 500); }, true);
  document.addEventListener("pointermove", e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 12) stop(); }, true);
  ["pointerup", "pointercancel"].forEach(k => document.addEventListener(k, stop, true));
  /* 길게 눌러 말풍선을 띄운 손을 뗄 때 따라오는 클릭은 삼킨다(다음 달로 넘어가지 않게). 말풍선 바깥 클릭은 닫기 */
  document.addEventListener("click", e => {
    if (held){ held = false; if (e.target.closest?.('.tab-month[data-act="gdnext"]')){ e.stopPropagation(); e.preventDefault(); return; } }
    if (S.datePop && !e.target.closest?.("#datepop")){ const wasTrend = S.datePop === "trend"; S.datePop = false; datePopSync();
      const tb = e.target.closest?.(".tab-trend"); if (tb){ tb.classList.remove("on"); if (wasTrend){ e.stopPropagation(); e.preventDefault(); } } else document.querySelector(".tab-trend")?.classList.remove("on");
      popSwallow(e); }
  }, true);
  document.addEventListener("contextmenu", e => { if (e.target.closest?.('.tab-month[data-act="gdnext"]')) e.preventDefault(); }, true); }
/* 화면으로 돌아오면 실시간 연결을 다시 잡음(제제 2026-12-10: 다른 기기에서 만든 전투 세트가 새로고침해야 보임).
   15초 넘게 가려져 있다가 돌아왔을 때, 인터넷이 다시 붙었을 때만 */
{ let hidAt = 0;
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden"){ hidAt = Date.now(); return; }
    if (hidAt && Date.now() - hidAt > 15000) db?.resync?.(); hidAt = 0; });
  addEventListener("online", () => db?.resync?.()); }
/* 탭 2차 메뉴 말풍선(제제 2026-12-10): 아래(왼쪽) 탭의 시설·코디·도구를 누르면 평소처럼 바로 들어가고,
   동시에 그 탭 옆에 하위 메뉴가 2초 떠서 한 번 더 누르면 바로 그 화면으로. 화면 안의 메뉴는 그대로.
   바깥 클릭·스크롤(손가락 밀기·휠)·2초 뒤에 닫힘. 안의 버튼은 기존 data-facmode / data-csub / data-rsub 를 그대로 씀 */
const SUB_POP = (() => { const e = document.createElement("div"); e.id = "subpop"; e.hidden = true; document.body.appendChild(e); return e; })();
let subPopT = null;
/* 떠 있는 시간: 도구 > 화면에서 2~5초 고르기(기기별, 기본 2초) */
S.uflCardOpen = false;  /* 앱을 다시 열어도 접힌 채로 */
const subPopSec = () => [0, 2, 3, 4, 5].includes(+S.subPopSec) && S.subPopSec !== "" && S.subPopSec != null ? +S.subPopSec : 2;  /* 0 = 말풍선 없음(제제 2026-12-16) */
const subPopItems = t => t === "fac" ? [["all","전체"],["genre","장르"],["fc","패션 체크"],["item","아이템"],["p40","우선개량"]].map(([k, l]) => ["facmode", k, l, facModeOf() === k])
  : t === "coord" ? [["req","손님 요청"],["set","코디 세트"],["mq","마네킹"]].map(([k, l]) => ["csub", k, l, S.coordSub === k])
  : t === "tool" ? TOOL_SUBS.map(([k, l]) => ["rsub", k, l, (TOOL_SUBS.some(([x]) => x === S.recSub) ? S.recSub : "contest") === k]) : [];
function subPopSync(){
  const t = S.subPop, L = t && S.tab === t ? subPopItems(t) : [];
  if (!L.length){ S.subPop = null; SUB_POP.hidden = true; SUB_POP.innerHTML = ""; return; }
  SUB_POP.innerHTML = `<div class="subpop-in" role="group" aria-label="바로 가기">${L.map(([a, k, l, on]) => `<button type="button" class="chip sm ${on ? "on" : ""}" data-${a}="${k}" aria-pressed="${on}">${l}</button>`).join("")}</div>`;
  SUB_POP.hidden = false;
  const b = document.querySelector(`nav.tabs [data-tab="${t}"]`); if (!b) return;
  const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, st = SUB_POP.style;
  st.left = st.right = st.top = st.bottom = "";
  if (W >= 740){ SUB_POP.dataset.side = "left"; st.left = Math.round(r.right + 14) + "px";
    const h = SUB_POP.offsetHeight, top = Math.max(12, Math.min(H - h - 12, r.top + r.height / 2 - h / 2)); st.top = Math.round(top) + "px"; st.setProperty("--ar", Math.round(r.top + r.height / 2 - top) + "px"); }
  else { SUB_POP.dataset.side = "bottom"; st.bottom = Math.round(H - r.top + 12) + "px";
    /* 휴대폰: 말풍선을 누른 탭 가까이에 두되 화면 밖으로 안 나가게 */
    const w = SUB_POP.offsetWidth, left = Math.max(8, Math.min(W - w - 8, r.left + r.width / 2 - w / 2)); st.left = Math.round(left) + "px"; st.setProperty("--ar", Math.round(r.left + r.width / 2 - left) + "px"); } }
const subPopClose = () => { clearTimeout(subPopT); if (S.subPop){ S.subPop = null; subPopSync(); } };
document.addEventListener("click", e => {
  const tb = e.target.closest?.("nav.tabs [data-tab]"), inPop = e.target.closest?.("#subpop");
  if (tb && subPopSec() && ["fac","coord","tool"].includes(tb.dataset.tab)){ const t = tb.dataset.tab; clearTimeout(subPopT);
    setTimeout(() => { S.subPop = t; subPopSync(); subPopT = setTimeout(subPopClose, subPopSec() * 1000); }, 0); return; }
  if (inPop){ clearTimeout(subPopT); setTimeout(subPopClose, 0); return; }
  subPopClose();
}, true);
["touchmove", "wheel"].forEach(k => document.addEventListener(k, e => { if (S.subPop && !e.target.closest?.("#subpop")) subPopClose(); }, {passive: true, capture: true}));
addEventListener("resize", subPopClose);
/* 팝업을 끄려고 바깥을 누른 것은 '누르지 않은 것'으로(제제 2026-12-16): 뒤에 있던 내용이 같이 눌리지 않게 그 클릭을 삼킨다.
   아래 탭 줄·떠 있는 버튼·안내창·다른 팝업을 누른 것은 그대로 통과(바로 다른 곳으로 옮겨 갈 수 있게) */
function popSwallow(e){ if (e.target.closest?.("nav.tabs, #fab, #toast, #quick, #datepop, #subpop")) return; e.stopPropagation(); e.preventDefault(); }
/* 떠 있는 버튼 팝업: 바깥을 누르면 닫음(다시 그리지 않고 숨기기만) */
document.addEventListener("click", e => {
  if (!S.quick || e.target.closest("#quick,#fab")) return;
  document.documentElement.classList.remove("dock-on");
  S.quick = null; const qk = $("#quick"); if (qk) qk.hidden = true;
  document.querySelectorAll("#fab [data-q]").forEach(b => { b.classList.remove("on"); b.setAttribute("aria-expanded", "false"); });
  fabSync(); popSwallow(e);
}, true);
/* ---------- events ---------- */
document.addEventListener("click", e => {
  /* 목록 줄의 빈 곳(버튼 사이 여백, 항목 알약 옆 빈칸)을 눌러도 상세가 열리게(제제 2026-11-12 클릭 기록: 맥에서 빈 곳 클릭 4%) */
  if (!e.target.closest("button,a,input,select,textarea,label,summary,[role=button],.pill,.tag,.detail")){
    const wrap = e.target.closest("#view .list > div"), ob = wrap?.querySelector(":scope > .row [data-ofac]"); /* 옷 줄은 빈 곳으로는 안 열림(제제 2026-12-23: 열었다 바로 닫는 실수가 25%). > 화살표로만 */
    if (ob && !window.getSelection()?.toString()){ ob.click(); return; }
  }
  /* 아래 탭 줄 빈 곳(버튼 사이·아래 여백)을 눌러도 가장 가까운 탭으로(제제 2026-11-19) */
  if (e.target.matches?.("nav.tabs, nav.tabs .in")){ const bs = [...document.querySelectorAll("nav.tabs [data-tab]")]; const nb = bs.sort((a,b) => Math.abs(a.getBoundingClientRect().left + a.offsetWidth/2 - e.clientX) - Math.abs(b.getBoundingClientRect().left + b.offsetWidth/2 - e.clientX))[0]; if (nb){ nb.click(); return; } }
  if (e.target.dataset?.setpopBack){ S.setOpen = null; render(); return; }
  if (e.target.dataset?.comodalBack){ S.coModal = null; remember(); render(); return; }
  const pk = e.target.closest("[data-p40ck]"); if (pk){ e.preventDefault(); toggleP40(+pk.dataset.p40ck); return; }
  const b = e.target.closest("button"); if (!b) return;
  if (b.id==="saveAll" || b.dataset.act==="saveall"){ saveAll(); return; }
  const d = b.dataset;
  if (d.tab || d.go){ const t = TAB_MAP[d.tab || d.go] || d.tab || d.go; if (OLD_TAB[t]){ S.tab="tool"; S.recSub=OLD_TAB[t]; } else { if (t === "fac" && S.tab !== "fac" && S.facMode === "fc") fcAutoSel(); if (t === "clo" && S.tab !== "clo" && innerWidth < 740) S.cloExp = {}; /* 휴대폰은 의류에 들어오면 칩 줄을 접어 목록이 바로 보이게(제제 2026-12-23) */ S.tab = t; } S.confirmSync=false; S.uflCardOpen = false; /* 탭을 옮기면 해금 포인트 카드는 다시 접힘(제제 2026-12-16) */ remember(); render(); scrollTo({top:0}); return; }
  if (d.ihb){ S.ih = {...(S.ih||{}), ["b_"+d.ihb]: +d.v}; ihSave(); render(); return; }
  if (d.nm){ if (d.nm==="open") S.nmOpen = !S.nmOpen; if (d.nm==="edit") S.nmEdit = !S.nmEdit; if (d.nm==="all") S.nmAll = !S.nmAll; render(); return; }
  if (d.own){ const [k, v] = d.own.split("|"); const cur = S.own[k] || []; S.nmEdit = true; S.own = {...S.own, [k]: cur.includes(v) ? cur.filter(x => x!==v) : [...cur, v]}; render();
    if (db) writeSerial(`${RUN}/ui/recipes`, {...S.own, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  if (d.nmdone){ toggleClo(+d.nmdone); return; }
  if (d.csub){ S.coordSub = d.csub; S.setOpen = null; remember(); render(); return; }
  if (d.clostar !== undefined){ const id = +d.clostar, cur = S.cloStar || [], on = !cur.includes(id); S.cloStar = on ? [...cur, id] : cur.filter(x => x !== id);
    /* 별을 누르면 펼친 상세는 닫고, 목록 순서가 바뀌어도 화면 위치는 그대로(제제 2026-12-02) */
    const c = CLO_BY_ID.get(id), y = scrollY; if (S.cloOpen === id) S.cloOpen = null;
    toast(on ? `${cloName(c)} 즐겨찾기` : `${cloName(c)} 즐겨찾기 뺌`); render();
    scrollTo({top: y, behavior: "instant"}); requestAnimationFrame(() => scrollTo({top: y, behavior: "instant"}));
    if (db) writeSerial("ui/clostar", {ids:S.cloStar, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  /* 세트에 별을 붙이면 '옷도 각각 즐겨찾기할까요?'를 그 카드에 물어봄(제제 2026-12-02) */
  if (d.setask !== undefined){ const [id, yes] = d.setask.split("|"); S.setAsk = null;
    if (yes === "1"){ const set = (DATA.sets || []).find(x => x.id === +id), cur = S.cloStar || [];
      const add = (set?.clothes || []).filter(c => CLO_BY_ID.has(c) && !cur.includes(c)); S.cloStar = [...cur, ...add];
      toast(add.length ? `옷 ${add.length}벌을 즐겨찾기했어요` : "이미 모두 즐겨찾기예요");
      if (db && add.length) writeSerial("ui/clostar", {ids:S.cloStar, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
    render(); return; }
  if (d.setren !== undefined){ S.setRen = d.setren; render(); const el = document.querySelector(".setren-in"); if (el){ el.focus(); el.select(); } return; }
  if (d.setrenok !== undefined){ const el = document.querySelector(".setren-in"); setRenSave(d.setrenok, el ? el.value : ""); return; }
  if (d.act === "setrenno"){ S.setRen = null; render(); return; }
  if (d.setstar !== undefined){ const id = +d.setstar, cur = S.setStar || [], on = !cur.includes(id); S.setStar = on ? [...cur, id] : cur.filter(x => x !== id);
    S.setAsk = on && (DATA.sets || []).find(x => x.id === id)?.clothes?.some(c => CLO_BY_ID.has(c) && !(S.cloStar || []).includes(c)) ? id : null;
    toast(on ? `${setLb(id)}에 별 · 옷을 코디 추천에 넣었어요` : `${setLb(id)} 별 뺌`); render();
    if (db) writeSerial("ui/setstar", {ids:S.setStar, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  if (d.act==="starclr"){ S.starAsk = true; render(); return; }
  if (d.act==="starno"){ S.starAsk = false; render(); return; }
  if (d.act==="starok"){ S.starAsk = false; const prev = S.setStar || []; S.setStar = []; render();
    const save = ids => db && writeSerial("ui/setstar", {ids, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요."));
    save([]); toast(`별 ${prev.length}개를 지웠어요`, () => { S.setStar = prev; render(); save(prev); toast("되돌렸어요"); }); return; }
  if (d.setall){ S.setView = d.setall === "전체 세트" ? "all" : d.setall === "⚔ 전투 세트" ? "bt" : "fav"; S.setAll = S.setView === "all"; remember(); render(); return; }
  /* 전투 세트 만들기·지우기(ui/btsets {list:[{n,g,clothes,t}]}, 회차 공용) */
  if (d.act==="btsnew"){ S.btsNew = !S.btsNew; S.btsPick = []; render(); return; }
  if (d.act==="btsno"){ S.btsNew = false; S.btsPick = []; render(); return; }
  if (d.btsg !== undefined){ S.btsG = d.btsg; S.btsPick = []; render(); return; }
  if (d.btspick !== undefined){ const id = +d.btspick, cur = S.btsPick || []; S.btsPick = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]; render(); return; }
  if (d.act==="btsmake"){ const pick = S.btsPick || []; if (!pick.length || !S.btsG) return;
    const list = S.btSets || [], n = Math.max(0, ...list.map(b => b.n)) + 1;
    S.btSets = [...list, {n, g:S.btsG, clothes:pick, t:Date.now()}]; S.btsNew = false; S.btsPick = []; S.setView = "bt"; S.setAll = false; remember();
    toast(`전투 ${n}을 만들었어요`); render();
    if (db) writeSerial("ui/btsets", {list:S.btSets, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  if (d.btsdel !== undefined){ const [n, ok] = String(d.btsdel).split("|");
    if (ok === undefined){ S.btsDel = +n; render(); return; }
    S.btsDel = null; if (ok === "1"){ S.btSets = (S.btSets || []).filter(b => b.n !== +n); toast(`${btLb(n)}을 지웠어요`);
      /* 지운 전투 세트의 이름도 같이 지움(같은 번호로 새로 만들 때 옛 이름이 붙지 않게) */
      if (setNm(`b${n}`)){ const m = {...(S.names.sets || {})}; delete m[`b${n}`]; saveNames({sets: m}).catch(() => {}); }
      if (db) writeSerial("ui/btsets", {list:S.btSets, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); }
    render(); return; }
  if (d.setf){ S.setF = d.setf; remember(); render(); return; }
  if (d.setg){ S.setG = d.setg; remember(); render(); return; }
  if (d.gset){ const id = +d.gset; S.tab="coord"; S.coordSub="set"; S.setF="전체"; S.setG="전체"; S.setQ=""; S.setAll=true; S.setFocus=id; remember(); render(); setTimeout(() => document.getElementById("set-"+id)?.scrollIntoView({block:"center", behavior:"smooth"}), 60); return; }
  if (d.setpill){ S.setOpen = S.setOpen===d.setpill ? null : d.setpill; render(); return; }
  if (d.setdone){ const id = +d.setdone, was = cloDone(DATA.clo.find(c => c.id === id)); if (!was) S.setOpen = null; toggleClo(id); return; }
  if (d.act==="setpop-x"){ S.setOpen = null; render(); return; }
  if (d.act==="fcextra"){ S.fcExtra = !S.fcExtra; render(); return; }
  if (d.fcdone !== undefined){ toggleFcDone(+d.fcdone); return; }
  if (d.mqg2){ S.mqG = d.mqg2; remember(); render(); return; }
  if (d.mqbuilt){ const [g, k] = d.mqbuilt.split("|").map(Number); mqToggleBuilt(g, k); return; }
  if (d.goalst !== undefined){ S.goalSt = d.goalst === "" ? null : +d.goalst; remember(); render(); return; }
  if (d.refg){ S.refG = d.refg; S.refKey = null; S.refQ = ""; S.refAll = false; render(); return; }
  if (d.reqx){ S.reqX = {...(S.reqX||{}), [d.reqx]: !S.reqX?.[d.reqx]}; remember(); render(); return; }
  if (d.reqall){ S.reqAll = {...(S.reqAll||{}), [d.reqall]: true}; render(); return; }
  if (d.reqopen){ S.reqOpen = {...(S.reqOpen||{}), [d.reqopen]: !S.reqOpen?.[d.reqopen]}; render(); return; }
  if (d.btready !== undefined){ toggleBtReady(+d.btready); return; }
  /* 터치 기기용 한 버튼(제제 2026-12-15): 한 번 = 목표치 채움, 또 한 번 = 챌린지 승리, 승리한 것을 누르면 둘 다 취소 */
  if (d.btcyc !== undefined){ const k = +d.btcyc;
    if (btDone(k)){ toggleBtDone(k); if (btReady(k)) toggleBtReady(k); }
    else if (btReady(k)){ toggleBtDone(k); goalWinGo(k); }
    else toggleBtReady(k);
    return; }
  if (d.btdone !== undefined){ const k = /^\d+$/.test(d.btdone) ? +d.btdone : d.btdone, inGoal = !!b.closest(".goalpanel"); toggleBtDone(k);
    if (inGoal) goalWinGo(k);
    return; }
  if (d.fcrec){ S.fcRecOpen = S.fcRecOpen===+d.fcrec ? null : +d.fcrec; render(); return; }
  if (d.act==="btextra"){ S.btExtra = !S.btExtra; render(); return; }
  if (d.ihnstep){ const k = d.ihnstep, cur = S.ihnStep?.[k] || 10; S.ihnStep = {...(S.ihnStep||{}), [k]: cur === 10 ? 30 : cur === 30 ? 50 : 10}; render(); return; }
  if (d.act==="hihn"){ S.homeIhn = S.homeIhn === false; render(); return; }
  if (d.btsets != null){ S.btSetOpen = {...(S.btSetOpen||{}), [d.btsets]: !S.btSetOpen?.[d.btsets]}; render(); return; }
  if (d.btrec){ S.btRecOpen = {...(S.btRecOpen||{}), [d.btrec]: !S.btRecOpen?.[d.btrec]}; render(); return; }
  if (d.clorec){ S.cloRecOpen = S.cloRecOpen===+d.clorec ? null : +d.clorec; render(); return; }
  if (d.mqg){ const [i, g] = d.mqg.split("|"); mqSave(+i, {genre:g}); return; }
  if (d.mqs !== undefined){ const [i, v] = d.mqs.split("|"); mqSave(+i, {season:v}); return; }
  if (d.mqset){ const [i, key] = d.mqset.split("|"); const ids = key.split("-"); const outfit = {};
    MQ_SLOTS.forEach(([k], j) => { if (ids[j]) outfit[k] = +ids[j]; }); mqSave(+i, {outfit}); S.mqOpen = null; toast(`마네킹 ${+i+1}에 세웠어요`); return; }
  if (d.mqclear){ mqSave(+d.mqclear, {outfit:null}); return; }
  if (d.mqopen){ S.mqOpen = S.mqOpen===+d.mqopen ? null : +d.mqopen; render(); return; }
  if (d.mqmore){ S.mqMore = +d.mqmore; render(); return; }
  if (d.mqn){ S.mqCfg = {n:+d.mqn}; render(); if (db) writeSerial(`${RUN}/ui/mqcfg`, {n:+d.mqn, t:Date.now()}).catch(() => {}); return; }
  if (d.today){ todayGo(d.today); return; }
  if (d.act==="impgo"){ importGo(); return; }
  if (d.act==="impclear"){ S.imp = null; render(); return; }
  if (d.refk){ S.refKey = d.refk; S.refAll = false; render(); return; }
  if (d.act==="refall"){ S.refAll = true; render(); return; }
  if (d.goalsub){ S.goalSub = {"트로피":"tro","미션":"mis","랭크":"rank"}[d.goalsub]; render(); return; }
  if (d.gtro){ const G = goals(), tro = {...G.tro}; if (tro[d.gtro]) delete tro[d.gtro]; else tro[d.gtro] = true; goalSave({tro}); return; }
  if (d.gmis){ const G = goals(), mis = {...G.mis}, row = +d.gmis, m = GOAL_M.find(x => x.row===row); const list = misGroups()[m.c0];
    const idx = list.findIndex(x => x.row===row), on = !mis[row];
    list.forEach((x, j) => { if (on && j <= idx) mis[x.row] = true; if (!on && j >= idx) delete mis[x.row]; }); goalSave({mis}); return; }
  if (d.grank){ goalSave({rank: +d.grank === +goals().rank ? 0 : +d.grank}); return; }
  if (d.nows){ mqNowSave({season:d.nows}); return; }
  if (d.nowt !== undefined){ mqNowSave({trend:d.nowt}); return; }
  if (d.rsub){ S.recSub = d.rsub; S.confirmSync=false; S.uflCardOpen = false; remember(); render(); return; }
  if (d.act==="clkon" || d.act==="clkoff"){ try{ localStorage.setItem(CLK_KEY, d.act==="clkoff" ? "1" : "0"); }catch(e){} render(); return; }
  if (d.act==="clkdown"){ clickLogDownload(); return; }
  if (d.act==="clklast"){ clickLogLast(); return; }
  if (d.act==="bkdown"){ backupDownload(); return; }
  if (d.spsrc){ const k = d.spsrc, cur = S.spDone || [], on = !cur.includes(k); S.spDone = on ? [...cur, k] : cur.filter(x => x !== k);
    /* 직접 체크한 경로(콘테스트·자신 있는 챌린지 등)도 그 특수옵션을 의류 옵션 선택에 자동으로(제제 2026-11-27). 끌 때는 다른 경로로도 안 얻었으면 선택에서 뺌 */
    const o = k.split("|")[0], sel = S.cloOpt || [];
    if (on && !sel.includes(o)){ S.cloOpt = [...sel, o]; if (S.cloOpt.length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, opt:true}; remember(); toast(`★ ${o} 옵션 선택`); }
    else if (!on && sel.includes(o) && !optSources(o).some(x => spSrcDone(o, x))){ S.cloOpt = sel.filter(x => x !== o); remember(); toast(`★ ${o} 옵션 선택 해제`); }
    render();
    if (db) writeSerial(`${RUN}/ui/sppath`, {done:S.spDone, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  if (d.ufl){ S.uflOpen = S.uflOpen === d.ufl ? null : d.ufl; render(); return; }
  if (d.act==="unlockraw"){ S.unlockRaw = !S.unlockRaw; render(); return; }
  if (d.mqacc !== undefined){ const id = +d.mqacc, cur = S.mqAcc || []; S.mqAcc = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]; render();
    if (db) writeSerial(`${RUN}/ui/mqacc`, {ids:S.mqAcc, t:Date.now()}).catch(() => showNotice("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")); return; }
  /* 마네킹 이름 복사(제제 2026-11-26): 게임에서 마네킹 이름 붙일 때 */
  if (d.gsimg){ S.gsOpen = S.gsOpen === d.gsimg ? null : d.gsimg; render(); return; }
  if (d.mqcopy){ const t = d.mqcopy, ok = () => toast(`'${t}' 복사했어요`);
    (navigator.clipboard?.writeText(t) || Promise.reject()).then(ok).catch(() => { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); ok(); }catch(e){ toast("복사하지 못했어요"); } ta.remove(); }); return; }
  if (d.act==="sppath"){ S.spPath = !S.spPath; render(); return; }
  if (d.act==="outshare"){ outShare(); return; }
  if (d.act==="outsave"){ outSave(); return; }
  if (d.act==="outclose"){ OUT.file = null; if (d.tag==="bk") S.bk = null; else S.clkOut = false; render(); return; }
  if (d.act==="bkno"){ S.bk = null; render(); return; }
  if (d.act==="bkok"){ backupRestore(); return; }
  if (d.act==="clkclear"){ S.clkClear = true; render(); return; }
  if (d.act==="clkclear0"){ S.clkClear = false; render(); return; }
  if (d.act==="clkclear1"){ try{ localStorage.removeItem(CLK_LOCAL); }catch(e){} CLK.buf = []; CLK.sent = 0; S.clkClear = false; S.clkLast = null; toast("이 기기 클릭 기록을 비웠어요"); render(); return; }
  if (d.msub){ S.moreSub = d.msub; remember(); render(); return; }
  if (d.act==="recent"){ S.recentOpen = !S.recentOpen; render(); return; }
  if (d.hgo){ homeGo(d.hgo); return; }
  if (d.hopen !== undefined){ S.homeOpen = S.homeOpen===d.hopen ? "" : d.hopen; render(); return; }
  if (d.hundo){ homeUndo(d.hundo); return; }
  if (d.cedit2 !== undefined){ S.sheet = {kind:"coord", id:d.cedit2}; render(); return; }
  if (d.occ){ const k = d.occ, mode = S.ocMode || "pick";
    if (mode==="pick"){ S.ocPick = S.ocPick===k ? null : k; render(); return; }
    const cnt = {...(S.optCnt||{})}; const v = Math.max(0, (cnt[k]||0) + (mode==="dec" ? -1 : 1)); if (v) cnt[k] = v; else delete cnt[k]; saveOptCnt(cnt); return; }
  if (d.ocmode){ S.ocMode = d.ocmode; if (d.ocmode!=="pick") S.ocPick = null; render(); return; }
  if (d.ocpick !== undefined){ S.ocPick = d.ocpick || null; render(); return; }
  if (d.ocadd){ const c = CLO_BY_ID.get(+d.ocadd); if (!c) return; const k = c.o || "없음", cnt = {...(S.optCnt||{})}; cnt[k] = (cnt[k]||0) + 1;
    saveOptCnt(cnt, [...(S.optPicks||[]), c.id]); toast(`${cloName(c)} 넣었어요`); return; }
  if (d.ocdone){ const c = CLO_BY_ID.get(+d.ocdone); if (!c) return; const k = c.o || "없음", prev = {cnt:{...(S.optCnt||{})}, picks:[...(S.optPicks||[])]};
    const cnt = {...prev.cnt}; const v = Math.max(0, (cnt[k]||0) - 1); if (v) cnt[k] = v; else delete cnt[k];
    saveOptCnt(cnt, prev.picks.filter(id => id !== c.id)); toast(`${cloName(c)} 뺐어요`, () => saveOptCnt(prev.cnt, prev.picks)); return; }
  if (d.act==="ocsel"){ const cnt = {...(S.optCnt||{})}; (S.cloOpt||[]).forEach(k => delete cnt[k]); saveOptCnt(cnt, (S.optPicks||[]).filter(id => !(S.cloOpt||[]).includes(CLO_BY_ID.get(id)?.o || "없음"))); toast("고른 옵션의 개수를 0으로 했어요"); return; }
  if (d.act==="ocall"){ saveOptCnt({}, []); S.ocPick = null; toast("필요한 옵션 개수와 고른 옷을 모두 지웠어요"); return; }
  if (d.needsort){ S.needSort = d.needsort === "수량" ? "cnt" : "def"; remember(); render(); return; }
  if (d.act === "tcpop" && TREND_ON){ S.datePop = "trend"; S.quick = null; S.tcY = null; S.tcM = null; render(); return; }
  if (d.tcy){ S.tcY = +d.tcy; render(); return; }
  if (d.tcm){ S.tcM = +d.tcm; render(); return; }
  if (d.tcprev){ tcPrevPick(+d.tcprev); return; }
  if (d.tcgo){ const [y, m] = d.tcgo.split("-").map(Number); S.tcY = y; S.tcM = m; render(); return; }
  if (d.tccol !== undefined){ const k = tcKey(); if (!k) return; const M = {...(S.trendCol || {})};
    if (d.tccol) M[k] = {...(M[k] || {}), c: d.tccol}; else delete M[k];
    { const [y, m] = k.split("-").map(Number); S.tcY = y; S.tcM = m; } tcSave(M); return; }
  if (d.act === "tcev"){ const k = tcKey(), M = {...(S.trendCol || {})}; if (!k || !M[k]?.c) return; M[k] = {...M[k], ev: !M[k].ev}; tcSave(M); return; }
  if (d.needrk === "cur"){ const R = curRank() ?? 0, G = Array.from({length: R + 1}, (_, n) => n), L = S.needRanks || [], on = G.every(n => L.includes(n));
    S.needRanks = on ? L.filter(n => n > R) : [...new Set([...L, ...G])]; remember(); render(); return; }
  if (d.needrk != null && d.upto){ S.needRanks = Array.from({length: +d.needrk + 1}, (_, n) => n); remember(); render(); return; }
  if (d.needrk != null){ const n = +d.needrk, L = S.needRanks || []; S.needRanks = L.includes(n) ? L.filter(x => x !== n) : [...L, n]; remember(); render(); return; }
  /* [랭크]를 열 때 고른 랭크가 없으면 0 ~ 현재 랭크를 미리 골라 둠(제제 2026-12-16). 빼는 건 직접 */
  if (d.act === "needrank"){ S.needRkOpen = !S.needRkOpen;
    if (S.needRkOpen && curRank() != null) S.needRanks = (S.needRanks || []).filter(n => n <= curRank() + 3); /* 버튼이 없는 랭크는 풀어 둠 */
    if (S.needRkOpen && !(S.needRanks || []).length && curRank() != null) S.needRanks = Array.from({length: Math.min(RANK_MAX, curRank()) + 1}, (_, n) => n);
    remember(); render(); return; }
  if (d.act === "needrkclr"){ S.needRanks = []; remember(); render(); return; }
  if (d.needmode){ S.needRanks = []; S.needMode = d.needmode === "다음" ? "next" : d.needmode === "현재" ? "cur" : "all"; remember(); render(); return; }
  if (d.act==="sclear"){ const inp = b.previousElementSibling; if (inp && inp.matches("input")){ inp.value = ""; inp.dispatchEvent(new Event("input", {bubbles:true})); inp.focus(); } return; }
  if (d.act==="dvmore"){ S.dvMore = !S.dvMore; remember(); render(); return; }
  if (d.act==="optcnt"){ S.optCntOpen = S.optCntOpen === false; remember(); render(); return; }
  if (d.act==="orderedit"){ S.orderEdit = !S.orderEdit; render(); return; }
  if (d.act==="orderreset"){ saveChipOrder({}); toast("옷본·재료·옵션을 기본 순서로 돌렸어요"); return; }
  if (d.lrec != null){ const i = +d.lrec; S.layRec = S.layRec===i ? null : i; S.layAsk2 = false; S.laySel = null; render(); return; }
  if (d.act==="layreco"){ S.layRecOpen = true; S.layRec = 0; render(); return; }
  if (d.act==="layrecx"){ S.layRecOpen = false; S.layRec = null; S.layAsk2 = false; render(); return; }
  if (d.act==="layapply" || d.act==="layapplyok"){
    if (d.act==="layapply" && layRects().length){ S.layAsk2 = true; render(); return; }
    const rs = layRecRects(S.layRec).map((r,k) => ({...r, id:"l"+Date.now().toString(36)+k}));
    S.layRecOpen = false; S.layRec = null; S.layAsk2 = false; saveLayout(rs); toast("추천 배치를 그렸어요"); return; }
  if (d.act==="layapplyno"){ S.layAsk2 = false; render(); return; }
  if (d.layg){ if (S.laySel && S.layRec == null){ layEdit(S.laySel, r => ({...r, g:d.layg})); return; } S.layG = d.layg; render(); return; }
  if (d.lmv){ const [dx,dy] = d.lmv.split(",").map(Number); layEdit(S.laySel, r => ({...r, x:r.x+dx, y:r.y+dy})); return; }
  if (d.lsz){ const [dw,dh] = d.lsz.split(",").map(Number); layEdit(S.laySel, r => ({...r, w:r.w+dw, h:r.h+dh})); return; }
  if (d.lslot){ const n = +d.lslot; S.laySlot = S.laySlot===n ? null : n; S.laySlotAsk = null; render(); return; }
  if (d.act==="layssave"){ const n = S.laySlot; if (S.laySlots?.[n]?.rects?.length){ S.laySlotAsk = "save"; render(); } else saveLaySlot(n); return; }
  if (d.act==="layssaveok"){ saveLaySlot(S.laySlot); return; }
  if (d.act==="layload" || d.act==="layloadok"){ const n = S.laySlot;
    if (d.act==="layload" && layRects().length){ S.laySlotAsk = "load"; render(); return; }
    S.laySlotAsk = null; S.laySel = null; S.layRec = null; S.layRecOpen = false; saveLayout((S.laySlots[n].rects||[]).map(r => ({...r}))); toast(`${n}번 배치를 불러왔어요`); return; }
  if (d.act==="laysno"){ S.laySlotAsk = null; render(); return; }
  if (d.lsel){ S.laySel = S.laySel===d.lsel ? null : d.lsel; render(); return; }
  if (d.act==="laysel0"){ S.laySel = null; render(); return; }
  if (d.act==="laydel"){ const id = S.laySel; S.laySel = null; saveLayout(layRects().filter(r => r.id!==id)); return; }
  if (d.act==="laygclear"){ const g = S.layG || LAY_G[0]; S.laySel = null; saveLayout(layRects().filter(r => r.g!==g)); toast(`${layGName(g)} 영역을 지웠어요`); return; }
  if (d.act==="layall"){ S.layAsk = true; render(); return; }
  if (d.act==="layallno"){ S.layAsk = false; render(); return; }
  if (d.act==="layallok"){ S.layAsk = false; S.laySel = null; saveLayout([]); toast("배치를 모두 지웠어요"); return; }
  if (d.act==="cyprev"){ S.cyPrevOpen = !S.cyPrevOpen; render(); return; }
  if (d.btprev !== undefined){ S.btPrevOpen = {...(S.btPrevOpen||{}), [d.btprev]: !S.btPrevOpen?.[d.btprev]}; render(); return; }
  if (d.act==="verify"){ S.verifyOpen = !S.verifyOpen; render(); return; }
  if (d.vdone){ toggleVerify(d.vdone); return; }
  if (d.cedit3 !== undefined){ S.sheet = {kind:"coordreq", id:d.cedit3}; render(); return; }
  if (d.battle){ const id = +d.battle; const c = DATA.clo.find(x => x.id===id); S.sheet = null; saveBattleValue(id, battleOf(c) >= 0 ? "" : battleFor(c)); return; }
  if (d.cclear){ S[ROWF[d.cclear]] = []; remember(); render(); return; }
  if (d.cbt !== undefined){ const i = +d.cbt; S.cloBt = S.cloBt===i ? null : i; if (S.cloBt==null){ S.cloBtView = false; S.btOpen = false; } S.btNote = false; remember(); render(); return; }
  if (d.act==="btopen"){ S.btOpen = S.btOpen === false; remember(); render(); return; }
  if (d.act==="btview"){ if (S.cloBt==null) return; S.cloBtView = !S.cloBtView; remember(); render(); return; }
  if (d.fctemp !== undefined){ saveFcTemp(+d.fctemp); return; }
  if (d.btlist !== undefined){ const f = b.closest("form[data-btfull]"); if (f) btKeepDraft(+f.dataset.btfull); S.btListAll = d.btlist==="1"; render(); return; }
  if (d.btres){ const [i, k] = d.btres.split("|"); const r = {...bRec(+i)}; const res = {...(r.res||{})}; res[k] = !res[k] ? "성공" : res[k]==="성공" ? "실패" : ""; if (!res[k]) delete res[k]; r.res = res; delete r.result; btSave(+i, r); return; }
  if (d.bttry !== undefined){ const i = +d.bttry, r = {...bRec(i)}, t = btTotals(i); if (!r.res || !Object.keys(r.res).length){ toast("결과를 먼저 눌러 주세요"); return; }
    const b0 = DATA.battles[i], wear = btSlots(i).map(([k,,j]) => { const v = r.slots?.[k] || {}; const n = v.n ?? (b0.ex[j]||""); return n || v.q || v.charm ? {k, n, q:v.q ?? null, charm:v.charm ?? null} : null; }).filter(Boolean);
    r.tries = [...(r.tries||[]), {...t, res:r.res, wear, t:Date.now()}]; r.res = {}; delete r.result; btSave(i, r); toast(`${(r.tries.length)}차 기록을 남겼어요`); return; }
  if (d.act==="btnote"){ S.btNote = !S.btNote; render(); return; }
  /* 특수옵션 [해제] = 고른 특수옵션만 모두 빼기, [전체] = 특수옵션 모두 고르기(제제 2026-12-02) */
  if (d.act==="spnone"){ S.cloOpt = S.cloOpt.filter(k => !SP_OPTS.includes(k)); remember(); render(); return; }
  if (d.act==="spall"){ const sp = S.spAvail || [];
    S.cloOpt = [...S.cloOpt, ...sp.filter(k => !S.cloOpt.includes(k))];
    if (S.cloOpt.length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, opt:true}; remember(); render(); return; }
  if (d.planmode){ S.planMode = d.planmode; render(); return; }
  if (d.act==="ocplan"){ S.ocPlan = !S.ocPlan; render(); return; }
  if (d.cntmode){ S.cntMode = d.cntmode; remember(); render(); return; }
  if (d.act==="foldall"){ S.cloExp = {}; remember(); render(); return; }
  if (d.act==="openall"){ S.cloExp = {cat:true, pat:true, mat:true, opt:true}; remember(); render(); return; }
  if (d.act==="fcreset"){ S.facFcSel = []; S.fcNoteOpen = false; remember(); render(); return; }
  if (d.act==="fcsingle"){ S.fcMode = "single"; if (S.facFcSel.length > 1) S.facFcSel = S.facFcSel.slice(-1); remember(); render(); return; }
  if (d.act==="fcmulti"){ S.fcMode = "multi"; remember(); render(); return; }
  if (d.act==="fcnote"){ S.fcNoteOpen = !S.fcNoteOpen; render(); return; }
  if (d.uphl !== undefined){ S.upHl = S.upHl===+d.uphl ? null : +d.uphl; render(); return; }
  if (d.fcrm){ const [key, id] = d.fcrm.split("|"); const oi = +S.sheet.id; const cur = S.fcDraft[oi] || {main:checkMain(oi).map(f=>f.id), alt:checkAlt(oi).map(f=>f.id)}; cur[key] = cur[key].filter(x => x!==+id); S.fcDraft = {...S.fcDraft, [oi]:cur}; render(); return; }
  if (d.fced){ S.fcEdit = {...S.fcEdit, [d.fced]: !S.fcEdit[d.fced]}; render(); return; }
  if (d.act==="legendpop"){ S.legendOpen = !S.legendOpen; S.sortOpen = false; render(); return; }
  if (d.act==="sortpop"){ S.sortOpen = !S.sortOpen; S.legendOpen = false; render(); return; }
  if (d.act==="needck"){ S.needCk = !S.needCk; remember(); render(); return; }
  if (d.act==="needshow"){ S.needShow = S.needShow === d.k ? null : d.k; render(); return; }
  if (d.act==="needpick"){ const p = S.needPick || []; S.needPick = p.includes(d.k) ? p.filter(x => x !== d.k) : [...p, d.k]; remember(); render(); return; }
  if (d.clopin){ const [id, w] = d.clopin.split("|"); setCloPin(+id, w); render(); return; }
  if (d.act==="peek"){ togglePeek(); return; }
  if (d.mnudge != null){ try{ localStorage.setItem(MN_KEY, d.mnudge); }catch(e){} mnLast = 0; render(); return; }
  /* 머리줄의 다음 목표치를 누르면 바로 채움 체크(제제 2026-12-23). 승리는 목표치 창에서 */
  if (d.act==="goalnext"){ const k = +d.k; if (!btReady(k) && !btDone(k)) toggleBtReady(k); return; }
  /* 주소 뒤에 시각을 붙여 다시 열어서 기기에 남은 예전 화면 대신 새 버전을 받게 한다 */
  if (d.act==="reload"){ try{ remember(); }catch(e){} location.replace(`${location.pathname}?r=${Date.now()}${location.hash}`); return; }
  if (d.clostep){ const [id, n] = d.clostep.split("|"); stepCloPin(+id, +n); render(); return; }
  if (d.act==="pinclear"){ clearCloPin(); render(); return; }
  if (d.act==="sortreset"){ S.cloSort = null; remember(); render(); return; }
  if (d.act==="sortmv"){ const ks = cloSortKeys(), i = ks.indexOf(d.k), j = i + (+d.dir); if (i < 0 || j < 0 || j >= ks.length) return; [ks[i], ks[j]] = [ks[j], ks[i]]; S.cloSort = ks; remember(); render(); return; }
  if (d.act==="golegend"){ S.tab="tool"; S.recSub="set"; S.homeLegend=true; remember(); render(); setTimeout(() => document.querySelector(".lgic")?.closest(".card")?.scrollIntoView({block:"start",behavior:"smooth"}), 50); return; }
  if (d.act==="hrc"){ S.homeRc = !S.homeRc; render(); return; }
  if (d.act==="hlegend"){ S.homeLegend = !S.homeLegend; render(); return; }
  if (d.act==="huptbl"){ S.homeUpTbl = !S.homeUpTbl; render(); return; }
  if (d.act==="hcp"){ S.homeCp = !S.homeCp; render(); return; }
  if (d.rankset !== undefined){ const n = +d.rankset, up = n > (curRank() ?? -1); mqNowSave({rank: n}); S.quick = null;
    /* 랭크를 올리면 그 랭크까지 열리는 옷본을 의류 옷본 선택에 바로 넣는다(제제 2026-11-17). 장르·재료는 그대로 */
    const nk2 = x => String(x || "").replace(/\s/g, ""), avail = S.rowAvail?.pat || [];
    const bases = (DATA.rankPlan || []).filter(p => p.rank != null && p.base && gRank(p.rank) <= n).map(p => avail.find(k => nk2(k) === nk2(al("recipe", p.base))) || al("recipe", p.base)).filter(Boolean);
    const add = bases.filter(b => !(S.cloPat || []).includes(b));
    if (add.length){ S.cloPat = [...(S.cloPat || []), ...add]; if (S.cloPat.length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, pat:true}; remember(); }
    toast(`현재 랭크 ${n}${add.length ? ` · 옷본 ${add.join("·")} 선택` : ""}`); render(); /* 랭크를 올리면 그 랭크에서 볼 수 있게 되는 자격시험을 알림에 같이(제제 2026-12-23) */
    if (up){ const ex = examForecast().filter(x => x.r === n && !examDone(x.g, x.lv)); if (ex.length){ const sp = document.createElement("span"); sp.className = "toast-exams"; sp.innerHTML = `${EXAM_IC}${examTags(ex)}`; $("#toastMsg").append(sp); } }
    if (up) goCloSoon(() => curRank() === n); return; }
  if (d.rankclr){ mqNowSave({rank: null}); toast("랭크를 지웠어요"); render(); return; }
  /* 맨 위·맨 아래로(제제 2026-11-24): 오른쪽 아래 버튼 */
  if (d.act==="scrolltop"){ scrollTo({top:0, behavior:"smooth"}); return; }
  /* 아래로 버튼(제제 2026-12-10): 의류·시설에서는 맨 밑이 아니라 목록의 처음으로 */
  if (d.act==="scrollbot" && (S.tab === "clo" || S.tab === "fac") && document.querySelector(S.tab === "fac" ? ".facview-below" : ".cloview-below")){ scrollCloList(); return; }
  if (d.act==="scrollbot"){ scrollTo({top:document.documentElement.scrollHeight, behavior:"smooth"}); return; }
  if (d.act==="dockmin"){ S.dockMin = true; S.quick = null; try{ localStorage.setItem("fms-dockmin", "1"); }catch(e){} render(); return; }
  /* 열려 있을 때 과녁 버튼(×) = 닫기. 반반 창이면 접기, 팝업이면 닫기 */
  if (d.act==="quick" && d.q==="goal" && S.quick){ S.quick = null; render(); return; }
  if (d.act==="quick"){
    if (d.q==="memo" || d.q==="goal"){ const tgt = d.q==="memo" ? "date" : (S.guLast && S.guLast !== "rank" ? S.guLast : "goal");
      if (S.quick==="gu" && (d.q==="goal" || S.guTab===tgt)) S.quick = null; else { S.quick = "gu"; S.guTab = tgt; }
      remember(); render(); return; }
    S.quick = S.quick===d.q ? null : d.q; render(); return; }
  if (d.gdy){ const y = +d.gdy, g = gameDate(); mqNowSave({year:y, ...(g?.m ? {month:g.m} : {})}); toast(`${y}년${g?.m ? ` ${g.m}월` : ""}`); return; }
  if (d.act==="gdnext" || d.gdm){ const g = gameDate(); let y = g?.y || 1, m;
    /* 다음 달(제제 2026-11-19): 12월 다음은 다음 해 1월. 10년 3월이 끝 */
    mnTouch();
    if (d.act==="gdnext"){ m = g ? (g.m || 4) + 1 : 4; if (m > 12){ m = 1; y = Math.min(10, y + 1); } if (y >= 10 && m > 3 && g?.y >= 10){ toast("10년 3월이 마지막이에요"); return; } }
    else m = +d.gdm;
    mqNowSave({year:y, month:m}); monthSnap(y, m);
    /* 다음 달이 리셋 달이면 그 줄 테두리를 천천히 반짝(제제 2026-11-19): 이번 달 안에 미리 끝내라는 알림 */
    const nm = m % 12 + 1, mm = memoNow(), pk = pumpkinMonths(mm.pumpkin).includes(nm), gs = (mm.guest || []).includes(nm);
    toast(`${y}년 ${m}월${pk || gs ? ` · 다음 달 ${[pk && "펌프킨 숍", gs && "손님 활동 목록"].filter(Boolean).join("·")} 리셋` : ""}`);
    if (pk || gs){ S.mFlash = {pk: pk ? nm : 0, gs: gs ? nm : 0}; render(); clearTimeout(window.__mFlashT); window.__mFlashT = setTimeout(() => { S.mFlash = null; render(); }, 3600); }
    return; }
  if (d.exsave !== undefined){ commitExamReq(d.exsave, !!d.exnock); return; }
  if (d.exopen !== undefined){ S.examOpen = S.examOpen === d.exopen ? null : d.exopen; render(); return; }
  if (d.exam){ const on = !(S.exams || []).includes(d.exam), g = d.exam.split("|")[0];
    /* 펼쳐 둔 장르를 중급·상급 완료 체크하면 입력창도 닫음(제제 2026-12-02). 적던 값은 남아 있음 */
    if (on && S.examOpen === g) S.examOpen = null;
    setExam(d.exam, on); render(); return; }
  if (d.gutab){ S.guTab = d.gutab; S.guLast = d.gutab; remember(); render(); return; }
  if (d.act==="memoedit"){ S.memoEdit = !S.memoEdit; render(); return; }
  if (d.mpk){ const n = +d.mpk, cur = memoNow().pumpkin; memoSave({pumpkin: pumpkinMonths(cur).includes(n) ? null : n}); return; }
  if (d.mgs){ const n = +d.mgs, g = memoNow().guest || []; memoSave({guest: g.includes(n) ? g.filter(x => x!==n) : [...g, n].sort((a,b)=>a-b)}); return; }
  if (d.act==="hih"){ S.homeIh = !S.homeIh; render(); return; }
  if (d.act==="ihstaff"){ S.ihStaffOpen = !S.ihStaffOpen; remember(); render(); return; }
  if (d.act==="cpcap"){ S.cpCapOpen = !S.cpCapOpen; remember(); render(); return; }
  if (d.act==="hct"){ S.homeCt = !S.homeCt; render(); return; }
  if (d.act==="hclear"){ S.homeQ = ""; S.homeOpen = ""; render(); document.getElementById("homeQ")?.focus(); return; }
  if (d.act === "rowlock"){ if (!S.rowLock && curRank() == null){ toast("랭크를 먼저 정해 주세요(탭 줄 [랭크])"); return; } S.rowLock = !S.rowLock; remember(); render(); toast(S.rowLock ? `현재 ${curRank()}랭크까지 열린 것만 고를 수 있어요` : "전체를 고를 수 있어요"); return; }
  if (d.act === "rbfold"){ S.rbOpen = !S.rbOpen; S.rbAsk = null; render(); return; }
  if (d.rbask){ S.rbAsk = d.rbask; render(); return; }
  if (d.act === "rbno"){ S.rbAsk = null; render(); return; }
  if (d.rbok){ const [kind, key] = [d.rbok.slice(0, 1), d.rbok.slice(2)]; S.rbAsk = null; if (kind === "s") snapRestore(key); else logRewind(key); return; }
  if (d.act === "rncond"){ S.rnCondAll = !S.rnCondAll; render(); return; }
  if (d.act === "logfold"){ S.logOpen = !S.logOpen; render(); return; }
  if (d.act === "syncfold"){ S.syncOpen = !S.syncOpen; render(); return; }
  if (d.act === "rupfold"){ S.uflCardOpen = !S.uflCardOpen; remember(); render(); return; }
  if (d.subsec !== undefined){ S.subPopSec = +d.subsec; remember(); render(); return; }
  if (d.isort){ S.itemSort = d.isort; remember(); render(); return; }
  if (d.icnt){ S.itemCnt = d.icnt; remember(); render(); return; }
  if (d.ialt){ S.itemAlt=d.ialt; remember(); render(); return; }
  if (d.putall){ const [ids, it] = d.putall.split("|"); bulkPut(ids.split(",").map(Number), it); return; }
  if (d.put){ const [fid, it] = d.put.split("|"); togglePut(+fid, it); return; }
  if (d.pick !== undefined){ S.itemAlt=""; S.itemPick = S.itemPick===d.pick ? "" : d.pick; if (S.itemPick){ S.tab="fac"; S.facMode="item"; } remember(); render(); return; }
  if (d.fcgo !== undefined){ S.tab="fac"; S.facFcSel=[+d.fcgo+1]; S.facMode="fc"; S.facSt="전체"; S.facQ=""; remember(); render(); scrollTo({top:0}); return; }
  if (d.ftype){ S.facType=d.ftype; S.fcNoteOpen=false; if (d.ftype!=="전체") S.facMode="genre"; remember(); render(); return; }
  if (d.facmode){ S.facMode = d.facmode; if (d.facmode === "fc") fcAutoSel(); remember(); render(); return; }
  if (d.act==="ffoldall"){ S.facExp = {genre:false, fc:false, item:false}; S.facFcOpen = false; remember(); render(); return; }
  if (d.act==="fopenall"){ S.facExp = {genre:true, fc:true, item:true}; S.facFcOpen = true; remember(); render(); return; }
  if (d.act==="fpin"){ S.facExpPin = !S.facExpPin; remember(); render(); return; }
  if (d.fexp){ if (d.fexp==="fc") S.facFcOpen = !S.facFcOpen; else S.facExp = {...S.facExp, [d.fexp]: !S.facExp[d.fexp]}; remember(); render(); return; }
  if (d.fst){ const k = d.fst, cur = facSts();
    /* 미완료·일부완료는 함께 고를 수 있고, 완료는 따로 */
    let next = k==="전체" ? [] : k==="완료" ? (cur.includes("완료") ? [] : ["완료"]) : cur.includes(k) ? cur.filter(x => x!==k) : [...cur.filter(x => x!=="완료"), k];
    S.facSt = next.length ? next : "전체"; remember(); render(); return; }
  if (d.fsort){ S.facSort=d.fsort; remember(); render(); return; }
  if (d.act==="chist"){ S.cHistOpen = !S.cHistOpen; render(); return; }
  if (d.cedit){ S.cEdit = S.cEdit===d.cedit ? null : d.cedit; const ys = S.cEdit ? cyScoreFor(S.cEdit) : null, cr = S.cEdit ? cRec(S.cEdit) : null; /* 출현 점수가 지금 기록보다 나중에 들어왔으면 그 점수, 아니면 지금 기록 점수를 띄움 */ const useY = ys && (!cr || ys.t > (cr.t || 0)); S.cScore = useY ? String(ys.score) : cr ? String(cr.score) : ""; S.cFrom = useY ? ys : null; S.cRes = cr?.result || "실패"; S.cHistOpen = false; S.cMsg=""; S.cReset=false; S.sheet = null; render(); return; }
  if (d.sheet !== undefined){ if (d.sheet==="close"){ S.btDraft={}; S.sheet=null; S.cEdit=null; S.fcEdit={}; S.fcDraft={}; S.scErr=""; S.scErr2=""; render(); return; } const [k, id] = d.sheet.split("|"); S.sheet = {kind:k, id}; render(); return; }
  if (d.cres){ S.cRes=d.cres; S.cMsg=""; render(); return; }
  if (d.creset){ S.cReset = d.creset==="1"; render(); return; }
  if (d.cresetok){ resetContest(d.cresetok); return; }
  if (d.rnkind){ S.rnKind=d.rnkind; S.rnOld=""; S.rnErr=""; render(); return; }
  if (d.tfac){ toggleFac(+d.tfac); return; }
  if (d.ofac){ S.facOpen = S.facOpen===+d.ofac ? null : +d.ofac; render(); return; }
  if (d.cpat){ S.cloPat = pickChip(S.cloPat, d.cpat, "pat"); remember(); render(); return; }
  if (d.ccat){ S.cloCat = pickChip(S.cloCat, d.ccat, "cat"); remember(); render(); return; }
  /* 재료·옵션을 고르면 목록 맨 위(특수옵션 아래)로 내려감(제제 2026-12-04). 끌 때와 [전체]는 그대로 */
  if (d.cmat){ const n0 = S.cloMat.length; S.cloMat = pickChip(S.cloMat, d.cmat, "mat"); remember(); render(); if (d.cmat !== "전체" && S.cloMat.length > n0) scrollCloList(); return; }
  if (d.copt){ const n0 = S.cloOpt.length; S.cloOpt = pickChip(S.cloOpt, d.copt, "opt"); remember(); render(); if (d.copt !== "전체" && S.cloOpt.length > n0) scrollCloList(); return; }
  if (d.slot){ const [act, key] = d.slot.split("|");
    if (act==="save"){
      if (key==="all"){ const all = Object.fromEntries(Object.entries(ROWF).map(([k,f]) => [k, [...S[f]]])); S.cloSlot = {...S.cloSlot, all, ...all}; toast("전체 선택을 저장했어요 · 줄마다 따로 불러올 수 있어요"); }
      else { S.cloSlot = {...S.cloSlot, [key]: [...S[ROWF[key]]]}; toast("이 줄 선택을 저장했어요"); } }
    if (act==="load"){ const v = S.cloSlot[key]; if (v == null){ toast("저장된 선택이 없어요"); return; }
      if (key==="all") Object.entries(ROWF).forEach(([k,f]) => S[f] = [...(v[k]||[])]); else S[ROWF[key]] = [...v];
      Object.entries(ROWF).forEach(([k,f]) => { if (S[f].length > 1 && !S.cloMulti) S.cloRowMulti = {...S.cloRowMulti, [k]:true}; });
      toast("저장한 선택을 불러왔어요"); }
    if (act==="del"){ const n = {...S.cloSlot}; delete n[key]; S.cloSlot = n; toast("저장한 선택을 지웠어요"); }
    S.slotOpen = null; remember(); render(); if (db) writeSerial("ui/slots", {slot:S.cloSlot}).catch(()=>{}); return; }
  if (d.cfold){ S.cloExp = {...S.cloExp, [d.cfold]: !S.cloExp[d.cfold]}; remember(); render(); return; }
  if (d.act==="cmulti"){ S.cloMulti = !S.cloMulti; if (!S.cloMulti){ if (!S.cloRowMulti.cat) S.cloCat = S.cloCat.slice(-1); if (!S.cloRowMulti.pat) S.cloPat = S.cloPat.slice(-1); if (!S.cloRowMulti.mat) S.cloMat = S.cloMat.slice(-1); if (!S.cloRowMulti.opt) S.cloOpt = S.cloOpt.slice(-1); } remember(); render(); return; }
  if (d.rmulti){ const k = d.rmulti; if (S.cloMulti){ S.cloMulti = false; S.cloRowMulti = {cat:true, pat:true, mat:true, opt:true}; } S.cloRowMulti = {...S.cloRowMulti, [k]: !S.cloRowMulti[k]};
    if (!S.cloRowMulti[k]){ const f = ROWF[k]; S[f] = S[f].slice(-1); } remember(); render(); return; }
  /* 전체 옷 = 보기 종류(추천 종류를 다 끔, 상태는 그대로). 미완료·완료·전체 = 상태 셋 중 하나(제제 2026-12-02) */
  if (d.cst){ if (d.cst==="전체 옷"){ const cur = S.cloKind || [], acc = cur.includes("액세서리") ? ["액세서리"] : [], on = cur.includes("전체 옷") || !cur.length;
      /* 켜져 있으면 끔(액세서리가 켜져 있으면 액세서리만 남음), 꺼져 있으면 켜고 추천 종류는 끔 */
      S.cloKind = on ? (acc.length ? acc : cur) : ["전체 옷", ...acc]; } else S.cloSt = d.cst; remember(); saveCloView(); render(); return; }
  /* 폰(제제 2026-11-19): 추가옵션·전투 추천·코디 추천을 '추천' 하나로. 누르면 셋 다 켬, 켜져 있으면 끔 */
  if (d.ckall){ const cur = S.cloKind || [], acc = cur.includes("액세서리") ? ["액세서리"] : []; S.cloKind = cur.some(k => k !== "액세서리" && k !== "전체 옷") ? acc : [...["추가옵션","손님 요청","즐겨찾기"], ...acc]; remember(); saveCloView(); render(); return; }
  if (d.ckind){ const k = d.ckind, cur0 = (S.cloKind || []).length ? S.cloKind : ["전체 옷"] /* 빈 값 = 의류만(제제 2026-12-18: 의류·액세서리 둘 다 켤 수 있게) */, cur = cur0.filter(x => k === "액세서리" || x !== "전체 옷"); S.cloKind = cur.includes(k) ? cur.filter(x => x!==k) : [...cur, k]; if (!S.cloKind.length) S.cloKind = ["전체 옷"]; remember(); saveCloView(); render(); return; }
  if (d.tclo){ toggleClo(+d.tclo); return; }
  if (d.ofill){ S.optDraft[d.ofill] = d.val; render(); const el = document.getElementById(d.ofill); if (el) el.focus(); return; }
  if (d.otype){ const [cid, k] = d.otype.split("|"); const cur = S.optDraft["ot-"+cid] ?? optOf(DATA.clo.find(x=>x.id===+cid)).likeType ?? ""; S.optDraft["ot-"+cid] = cur===k ? "" : k;
    /* 아이템은 항상 인기 UP 씨앗: 내용이 비었거나 매장명이면 자동 입력 */
    if (S.optDraft["ot-"+cid]==="아이템"){ const dv = document.getElementById("od-"+cid)?.value ?? S.optDraft["od-"+cid] ?? optOf(DATA.clo.find(x=>x.id===+cid)).likeDetail ?? ""; if (cur!=="아이템") S.optDraft["od-"+cid] = SEED; else if (!dv) S.optDraft["od-"+cid] = SEED; }
    else if (cur==="아이템") S.optDraft["od-"+cid] = "";
    render(); return; }
  if (d.cfxn){ const [n, id] = d.cfxn.split("|"); S.cfxPick[n] = S.cfxPick[n]===+id ? null : +id; S.cfxKind[n] = ""; render(); return; }
  if (d.cfxk){ const [n, k] = d.cfxk.split("|"); S.cfxKind[n] = S.cfxKind[n]===k ? "" : k; render(); return; }
  if (d.cfxwrong){ const c = DATA.coord.find(x => x.id===+d.cfxwrong); const to = !S.cfix[c.id]?.wrong; saveCfix(c, {wrong:to}, {kind:"coordwrong", from:cTitle(c), to:to?"잘못된 정보 표시":"표시 해제", synced:true}); toast(to?"잘못된 정보로 표시했어요":"표시를 해제했어요"); return; }
  if (d.cfpart){ return; }
  if (d.cfxreset){ const c = DATA.coord.find(x => x.id===+d.cfxreset); const from = cTitle(c); delete S.optDraft["cfx-"+c.id]; saveCfix(c, {title:""}, {kind:"coordreq", from, to:c.r, synced:false}); toast("원래 제목으로 되돌렸어요"); return; }
  if (d.slotmenu){ S.slotOpen = S.slotOpen===d.slotmenu ? null : d.slotmenu; render(); return; }
  if (d.uflrk != null){ S.uflRk = S.uflRk === d.uflrk ? null : d.uflrk; render(); return; }
  if (d.act==="spfold"){ S.spFold = !S.spFold; remember(); render(); return; }
  if (d.act==="spauto"){ S.spAuto = !S.spAuto; remember(); render(); toast(S.spAuto ? "자동: 경로에서 체크된 수만큼 만들면 선택이 풀려요" : "수동: 특수옵션 선택은 직접 풀어요"); return; }
  /* 의류 검색은 돋보기를 눌러야 열림(제제 2026-11-19). 닫으면 검색어도 지움 */
  if (d.act==="cloqopen"){ const open = !(S.cloQOpen || S.cloQ.trim()); S.cloQOpen = open; if (!open){ S.cloQ = ""; /* 보기 묶음이 같이 숨으니 전체 옷으로 */ { const cur = S.cloKind || [], acc = cur.includes("액세서리") ? ["액세서리"] : []; /* 액세서리는 늘 보이는 버튼이라 그대로 둠(제제 2026-12-18) */ if (!cur.includes("전체 옷") || cur.length > 1 + acc.length){ S.cloKind = ["전체 옷", ...acc]; remember(); saveCloView(); } } } render(); if (open) $("#cloQ")?.focus(); return; }
  if (d.act==="allpickshow"){ S.cloAllShow = !S.cloAllShow; remember(); render(); return; }
  if (d.act==="csp"){ S.cloSp = !S.cloSp; remember(); render(); return; }
  if (d.oclo){ S.cloOpen = S.cloOpen===+d.oclo ? null : +d.oclo; render(); return; }
  if (d.act==="log-all"){ S.logAll=true; subLog(LOG_FULL); render(); return; }
  if (d.act==="sync-ask"){ S.confirmSync=true; render(); return; }
  if (d.act==="sync-cancel"){ S.confirmSync=false; render(); return; }
  if (d.act==="sync-ok"){ markSynced(); return; }
  if (d.cochip !== undefined){ const n = d.cochip;
    if (S.coordOpen.includes(n) && S.coordUnsel){ S.coordOpen = S.coordOpen.filter(x => x!==n); if (!S.coordOpen.length) S.coordUnsel = false; saveCoordOpen(); render(); return; }
    if (!S.coordOpen.includes(n)){ S.coordOpen = [...S.coordOpen, n]; saveCoordOpen(); }
    S.coModal = n; remember(); render(); return; }
  if (d.act==="comodal-x"){ S.coModal = null; remember(); render(); return; }
  if (d.act==="comodal-unsel"){ const n = S.coModal; S.coordOpen = S.coordOpen.filter(x => x!==n); if (!S.coordOpen.length) S.coordUnsel = false; saveCoordOpen(); S.coModal = null; remember(); render(); return; }
  if (d.coordp !== undefined){ const n = d.coordp; S.coordOpen = S.coordOpen.includes(n) ? S.coordOpen.filter(x => x!==n) : [...S.coordOpen, n]; if (!S.coordOpen.length) S.coordUnsel = false; saveCoordOpen(); render(); return; }
  if (d.act==="coord-open"){ S.coordOpen = [...new Set(DATA.coord.map(c => curPerson(c.pb)))]; saveCoordOpen(); render(); return; }
  if (d.act==="coord-hidedone"){ S.coordHideDone = !S.coordHideDone; remember(); saveCoordOpen(); render(); return; }
  if (d.act==="coord-unsel"){ S.coordUnsel = !S.coordUnsel; render(); return; }
  if (d.act==="coord-close"){ S.coordUnsel = false; S.coordOpen = []; saveCoordOpen(); render(); return; }
  if (d.act==="fcprev" || d.act==="fcnext"){ const cur = S.facFcSel[0] || 0, n = Math.min(FC_MAX, Math.max(1, cur + (d.act==="fcnext" ? 1 : -1))); S.facType="전체"; S.itemPick=""; S.facFcSel = [n]; S.fcNoteOpen = false; remember(); render(); return; }
  if (d.act==="sumtop"){ const el = document.querySelector("#view .card"); scrollTo({top:0, behavior:"smooth"}); return; }
  if (d.fcn !== undefined){ const n = +d.fcn; S.facMode="fc"; if (S.fcMode==="multi") S.facFcSel = S.facFcSel.includes(n) ? S.facFcSel.filter(x => x!==n) : [...S.facFcSel, n].sort((a,b)=>a-b); else { S.facFcSel = S.facFcSel.includes(n) && S.facFcSel.length===1 ? [] : [n]; } if (!S.facFcSel.length) S.facFcOpen = false; S.fcNoteOpen = false; remember(); render(); return; }
  if (d.act==="fcopen"){ S.facFcOpen = !S.facFcOpen; remember(); render(); return; }
  if (d.cstep !== undefined){ const n = d.cstep, st = (S.coordStep?.[n] || 0) + 1; S.coordStep = {...(S.coordStep || {}), [n]: st};
    if (S.coModal === n){ S.coModal = null; remember(); }  /* 완료 누르면 팝업 닫기(제제 2026-11-24: 코디를 끝냈을 때 누름) */
    render(); saveCoord();
    toast(`${n} 요청 ${st}개 완료`, () => { S.coordStep = {...S.coordStep, [n]: Math.max(0, (S.coordStep[n] || 1) - 1)}; render(); saveCoord(); }); return; }
  if (d.cdone !== undefined){ const n = d.cdone, wasDone = S.coordDone.includes(n); S.coordDone = wasDone ? S.coordDone.filter(x => x!==n) : [...S.coordDone, n];
    { const st = {...(S.coordStep || {})}; if (wasDone){ const len = DATA.coord.filter(r => curPerson(r.pb) === n).length || 4; st[n] = Math.max(0, len - 1); } else delete st[n]; S.coordStep = st; } S.coordOpen = S.coordOpen.filter(x => x!==n); saveCoordOpen(); if (S.coModal === n){ S.coModal = null; remember(); } render(); toast(S.coordDone.includes(n) ? `${n} 코디 완료` : `${n} 완료 취소`); saveCoord(); return; }
  if (d.cled){ const [id,k] = d.cled.split("|"); S.cloEdit[+id] = S.cloEdit[+id]===k ? "" : k; render(); return; }
  if (d.ptog){ const k = d.ptog, id = +k.slice(3); const o = optOf(DATA.clo.find(x=>x.id===id)); const cur = S.optDraft[k] ?? !!(k.startsWith("gx")?o.guest:o.like); S.optDraft[k] = !cur; render(); return; }
  if (d.btog){ const id = +d.btog; const cur = S.optDraft["bo-"+id] ?? !!S.cbattle[id]?.on; S.optDraft["bo-"+id] = !cur; render(); return; }
  if (d.cypick){ const [k,g] = d.cypick.split("|"); const p = {...(S.cyPick||{})}; if (p[k]===g) delete p[k]; else p[k]=g; S.cyPick = p; S.cyErr = ""; render(); return; }
  if (d.cyedit !== undefined){ S.cyEdit = S.cyEdit===d.cyedit || !d.cyedit ? null : d.cyedit; CONTESTS.forEach(([k]) => delete S.optDraft["cye-"+k]); render(); return; }
  if (d.cyasel){ const a = S.cyAsk; if (a){ a.sel = {...a.sel, [d.cyasel]: !a.sel[d.cyasel]}; render(); } return; }
  if (d.act==="cya-ok"){ cyApply(true); return; }
  if (d.act==="cya-no"){ cyApply(false); return; }
  if (d.act==="cya-close"){ S.cyAsk = null; render(); return; }
  if (d.cydel){ const id = d.cydel; S.cyears = S.cyears.filter(x => x._id!==id); render(); if (db) db.doc("cyear/"+id).delete().catch(()=>{}); return; }
  if (d.upmode){ S.upMode = d.upmode; remember(); render(); return; }
  if (d.upqmode){ S.upQMode = d.upqmode; remember(); render(); return; }
  if (d.upstaff !== undefined){ const i = +d.upstaff; if (S.upMulti){ S.upStaffs = S.upStaffs.includes(i) ? S.upStaffs.filter(x => x!==i) : [...S.upStaffs, i].sort((a,b)=>a-b); } else S.upStaff = i; remember(); render(); return; }
  if (d.act==="upmulti"){ S.upMulti = !S.upMulti; if (S.upMulti && !S.upStaffs.length) S.upStaffs = [S.upStaff ?? 0]; remember(); render(); return; }
  if (d.upopt !== undefined){ S.upOpt = d.upopt; remember(); render(); return; }
  if (d.act==="reset-ask"){ S.resetAsk=true; render(); return; }
  if (d.act==="reset-no"){ S.resetAsk=false; render(); return; }
  if (d.act==="reset-ok"){ resetAll(); return; }
});
let qT=null;
document.addEventListener("compositionend", e => { if (["homeQ","facQ","cloQ","coordQ","setQ","refQ"].includes(e.target.id)) e.target.dispatchEvent(new Event("input", {bubbles:true})); });
document.addEventListener("input", e => {
  const id = e.target.id;
  if (/^ih-\w+$/.test(id)){ S.ih = {...(S.ih||{}), [id.slice(3)]: e.target.value.replace(/[^\d]/g,"")}; ihRefresh(); ihSave(); return; }
  if (/^cp-\w+$/.test(id)){ S.cp = {...(S.cp||{}), [id.slice(3)]: e.target.value.replace(/[^\d]/g,"")}; cpRefresh(); cpSave(); return; }
  if (id==="cyYear"){ S.optDraft.cyYear = e.target.value; if (S.cyErr){ S.cyErr=""; } return; }
  if (/^cy[se]-\w+$/.test(id)){ S.optDraft[id] = e.target.value; return; }
  if (/^bn-\d+$/.test(id)){ S.optDraft[id] = e.target.value; return; }
  if (/^(o[gld]|cn|ck|sp|ss|cm|cs|cfx)-\d+$/.test(id)){ if (S.scErr && /^s[ps]-/.test(id)) S.scErr = ""; if (S.scErr2 && /^c[ms]-/.test(id)) S.scErr2 = ""; S.optDraft[id] = e.target.value; return; }
  if (e.isComposing) return;
  if (id==="cScore"){ S.cScore = e.target.value; if (S.cMsg){ S.cMsg=""; } return; }
  if (id==="rnNew"){ S.rnNew = e.target.value; S.rnErr=""; return; }
  /* 셀렉트는 고른 뒤 포커스를 풀고 다시 그림: 다시 포커스하면 아이폰에서 선택 창이 한 번 더 뜸 */
  if (/^cfp-\d+$/.test(id)){ e.target.blur(); S.cfxPart[+id.slice(4)] = e.target.value; delete S.optDraft["cfv-"+id.slice(4)]; render(); return; }
  if (/^cfv-\d+$/.test(id)){ S.optDraft[id] = e.target.value; return; }
  if (/^cf-\d+$/.test(id)){ e.target.blur(); S.cloField[+id.slice(3)] = e.target.value; delete S.optDraft["cv-"+id.slice(3)]; render(); return; }
  if (/^cv-\d+$/.test(id)){ S.optDraft[id] = e.target.value; return; }
  if (/^ok-\d+$/.test(id)){ e.target.blur(); S.optKind[+id.slice(3)] = e.target.value; render(); return; }
  if (/^bq-\d+$/.test(id)){ const cid = +id.slice(3); S.optDraft["bo-"+cid] = !!e.target.value; S.optDraft["bn-"+cid] = e.target.value; const el = document.getElementById("bn-"+cid); saveBattleValue(cid, e.target.value); return; }
  if (/^fa-(main|alt)-\d+$/.test(id)){ e.target.blur(); const [,key,oi] = id.match(/^fa-(main|alt)-(\d+)$/); const fid = +e.target.value; if (!fid) return; const cur = S.fcDraft[oi] || {main:checkMain(+oi).map(f=>f.id), alt:checkAlt(+oi).map(f=>f.id)}; if (!cur[key].includes(fid)) cur[key] = [...cur[key], fid]; S.fcDraft = {...S.fcDraft, [oi]:cur}; render(); return; }
  if (id==="rnOld"){ e.target.blur(); S.rnOld = e.target.value; S.rnErr=""; render(); return; }
  if (!["homeQ","facQ","cloQ","coordQ","setQ","refQ"].includes(id)) return;
  S[id] = e.target.value; if (id==="homeQ") S.homeOpen = ""; clearTimeout(qT); qT = setTimeout(render, 150);
});
document.addEventListener("change", e => {
  if (e.target.id==="bkFile"){ const f = e.target.files?.[0]; if (f) backupPick(f); e.target.value = ""; return; }
  if (e.target.id==="impFile"){ const f = e.target.files?.[0]; if (f) importRead(f); e.target.value = ""; return; }
  if (/^bq-\d+$/.test(e.target.id)){ e.target.dispatchEvent(new Event("input",{bubbles:true})); return; } if (/^fa-(main|alt)-\d+$/.test(e.target.id)) return; if (e.target.tagName==="SELECT" && (["rnOld"].includes(e.target.id) || /^(ok|cf|cfp|bq)-\d+$/.test(e.target.id) || /^fa-(main|alt)-\d+$/.test(e.target.id)) && e.target.value !== ({rnOld:S.rnOld})[e.target.id] && !/^(ok|cf|cfp|bq|fa)-/.test(e.target.id)) e.target.dispatchEvent(new Event("input",{bubbles:true})); });
document.addEventListener("submit", e => {
  if (e.target.id==="cyForm"){ e.preventDefault(); addYear(); return; }
  if (e.target.dataset?.cyeform){ e.preventDefault(); saveYearScores(e.target.dataset.cyeform); return; }
  if (e.target.id==="homeForm"){ e.preventDefault(); document.getElementById("homeQ")?.blur(); return; }
  const full = e.target.closest("form[data-clofull],form[data-cofull],form[data-fcfull],form[data-btfull]");
  if (full){ e.preventDefault(); const d = full.dataset; if (d.btfull) saveBtFull(+d.btfull); else if (d.clofull) saveCloFull(+d.clofull); else if (d.cofull) saveCoordFull(d.cofull); else saveFcFull(+d.fcfull); return; }
  const bf = e.target.closest("form[data-btform]");
  if (bf){ e.preventDefault(); const id = +bf.dataset.btform; S.optDraft["bo-"+id] = !!document.getElementById("bn-"+id)?.value; saveBattle(id); return; }
  const df = e.target.closest("form[data-cdform]");
  if (df){ e.preventDefault(); saveCoordScore(+df.dataset.cdform); return; }
  const sf = e.target.closest("form[data-scform]");
  if (sf){ e.preventDefault(); saveScore(+sf.dataset.scform); return; }
  const fa = e.target.closest("form[data-fcall]");
  if (fa){ e.preventDefault(); const oi = +fa.dataset.fcall, ed = S.fcEdit; const v = id => (document.getElementById(id+"-"+oi)?.value ?? "").trim(); let n = 0;
    if (ed.name && v("ck") && v("ck")!==checkName(oi)){ renameCheck(oi, v("ck")); n++; }
    if (ed.pass && (v("sp") || v("ss"))){ saveScore(oi); n++; }
    if (ed.coord && (v("cm") || v("cs"))){ saveCoordScore(oi); n++; }
    if (!n) toast("저장할 내용이 없어요"); else { S.fcEdit = {}; S.sheet = null; } render(); return; }
  const kf = e.target.closest("form[data-ckform]");
  if (kf){ e.preventDefault(); const oi = +kf.dataset.ckform; renameCheck(oi, document.getElementById("ck-"+oi).value); return; }
  const cpf = e.target.closest("form[data-cfpform]");
  if (cpf){ e.preventDefault(); const c = DATA.coord.find(x => x.id===+cpf.dataset.cfpform); const k = document.getElementById("cfp-"+c.id).value, v = (document.getElementById("cfv-"+c.id)?.value ?? "").trim();
    const from = cPart(c,k); const label = PARTS.find(x=>x[0]===k)[1]; delete S.optDraft["cfv-"+c.id];
    if (v===from) return; saveCfix(c, {[PK(k)]: (!v || v===c[k]) ? "" : v}, {kind:"coordreq", from:`${label} ${from||"-"}`, to:`${label} ${(v||c[k])||"-"}`, synced:false}); toast(`${label}을(를) ${v||c[k]||"-"}(으)로 바꿨어요`); return; }
  const cff = e.target.closest("form[data-cfform]");
  if (cff){ e.preventDefault(); const id = +cff.dataset.cfform; saveCloFix(id, document.getElementById("cf-"+id).value, document.getElementById("cv-"+id)?.value ?? ""); return; }
  const xf = e.target.closest("form[data-cfxform]");
  if (xf){ e.preventDefault(); const c = DATA.coord.find(x => x.id===+xf.dataset.cfxform); const nt = document.getElementById("cfx-"+c.id).value.trim(); if (!nt || nt===cTitle(c)) return; const from = cTitle(c); delete S.optDraft["cfx-"+c.id]; saveCfix(c, {title: nt===c.r ? "" : nt}, {kind:"coordreq", from, to:nt, synced:false}); toast(`제목을 ${nt}(으)로 바꿨어요`); return; }
  const cf = e.target.closest("form[data-cnform]");
  if (cf){ e.preventDefault(); const id = +cf.dataset.cnform; renameClo(id, document.getElementById("cn-"+id).value); return; }
  const of = e.target.closest("form[data-optform]");
  if (of){ e.preventDefault(); const id = +of.dataset.optform; const c = DATA.clo.find(x=>x.id===id), o = optOf(c);
    const kind = document.getElementById("ok-"+id)?.value || "손님";
    if (kind==="손님") saveOpt(id, document.getElementById("og-"+id)?.value ?? "", o.like, o.likeType, o.likeDetail);
    else { const l = (document.getElementById("ol-"+id)?.value ?? "").trim();
      if (!l) saveOpt(id, o.guest, "", "", "");
      else if (kind==="매장") saveOpt(id, o.guest, l, "신규 매장", document.getElementById("od-"+id)?.value ?? "");
      else saveOpt(id, o.guest, l, "아이템", SEED); }
    return; }
  if (e.target.id==="cEditForm"){ e.preventDefault(); saveContest(e.target.dataset.key); return; }
  if (e.target.id==="rnForm"){
    e.preventDefault();
    if (!S.rnOld){ S.rnErr = "바꿀 이름을 먼저 골라 주세요"; render(); return; }
    if (!S.rnNew.trim()){ S.rnErr = "새 이름을 입력해 주세요"; render(); return; }
    if (S.rnKind==="시설"){ const f = DATA.fac.find(x => facName(x)===S.rnOld); renameFac(f.id, S.rnNew); }
    else renamePerson(S.rnOld, S.rnNew);
    S.rnOld = S.rnNew.trim(); S.rnNew = ""; S.rnErr = ""; render(); return;
  }
  const f = e.target.closest("form[data-rfac]"); if (!f) return;
  e.preventDefault(); const id=+f.dataset.rfac; renameFac(id, document.getElementById("rn-"+id).value);
});
async function markSynced(){
  S.confirmSync=false;
  const ids = S.logs.filter(l => !l.synced).map(l => l._id);
  S.logs = S.logs.map(l => ({...l, synced:true})); render();
  if (!db) return;
  for (const id of ids){ try{ await db.doc("log/"+id).update({synced:true}); }catch(e){} }
  toast("반영 완료로 표시했어요");
}

/* 화면 글씨 영문 전환(제제 2026-12-02): 탭·제목·버튼처럼 화면 틀의 글씨만 바꿈. 옷·시설·옵션 이름 같은 데이터는 그대로.
   정확히 같은 글씨만 사전에서 바꾸고, 원래 글씨는 노드에 남겨 한글로 되돌릴 때 씀. 설정은 기기별(fms-theme.lang) */
const UI_EN = {"패션몰스토리 노트": "Fashion Mall Note", "의류": "Clothes", "시설": "Shops", "코디": "Coords", "도구": "Tools", "랭크": "Rank", "날짜": "Date", "전체 접기": "Fold all", "전체 펼치기": "Open all", "전체 다중선택": "Multi all", "옵션": "Opt", "기준": "", "특수옵션": "Special", "★ 특수옵션": "★ Special", "특수옵션 경로": "Special route", "경로": "Route", "장르": "Genre", "접기": "Fold", "펼치기": "Open", "다중": "Multi", "단일": "Single", "해제": "Clear", "전체 해제": "Clear all", "옷본": "Pattern", "재료": "Material", "특수 전체": "All special", "전체 옷": "All clothes", "추가옵션": "Extra opt", "손님 요청": "Requests", "즐겨찾기": "Favorites", "★ 즐겨찾기": "★ Favorites", "추천": "Picks", "액세서리": "Accessory", "미완료": "To do", "완료": "Done", "전체": "All", "필요한 옵션": "Needed options", "다음": "Next", "현재": "Now", "보기": " view", "패션": "Fashion ", "체크": "Check", "아이템": "Items", "우선": "Priority", "개량": "Upgrade", "일부완료": "Partial", "기본순": "Default", "좋음 적은순": "Fewest good", "패션 체크순": "By check", "장르순": "By genre", "이름순": "By name", "패션 체크": "Fashion check", "코디 세트": "Outfit sets", "전체 세트": "All sets", "마네킹": "Mannequins", "손님": "Guests", "완료 숨기기": "Hide done", "좋음": "Good", "보통": "OK", "나쁨": "Bad", "진행": "Progress", "콘테스트": "Contest", "계산기": "Calculator", "자료": "Data", "저장": "Save", "관리": "Manage", "화면": "Display", "더 보기": "More", "콘테스트 통과 기준": "Pass lines", "지금 진행": "Now", "해마다": "By year", "흐름": "Trend", "견주기": "Compare", "최근 12달": "Last 12 mo", "최근 6달": "Last 6 mo", "직접": "Custom", "이번 회차": "This round", "지난 회차": "Last round", "최근 달": "Recent months", "지난달보다 바뀐 것": "Since last month", "클리어 포인트": "Clear points", "회차 연계": "Carry over", "진행 데이터 백업": "Backup", "클릭 기록": "Click log", "켜기": "On", "끄기": "Off", "의류 선택 저장": "Saved filters", "서버에 지금 저장": "Save to server", "기존 노트에서 가져오기": "Import old note", "파일 고르기": "Choose file", "번역 이름 수정": "Rename", "새 회차 시작": "New round", "시트에 반영할 변경": "Pending sheet edits", "최근 기록": "Recent log", "이 기기에만 저장돼요": "This device only", "디자인": "Design", "기기": "Device", "테마": "Theme", "메인 색상": "Main color", "화면 글씨": "UI text", "우선개량순": "By priority", "＋ 전투 세트": "＋ Battle set", "⚔ 전투 세트": "⚔ Battle sets", "전투 세트 만들기": "New battle set", "만들기": "Make", "취소": "Cancel", "예": "Yes", "아니요": "No", "글꼴": "Font", "움직임": "Motion", "짧게": "Short", "기본": "Default", "자동": "Auto", "핸드폰": "Phone", "PC·패드": "PC·Pad", "시스템": "System", "라이트": "Light", "다크": "Dark", "현재 랭크": "Current rank", "태그 색 안내": "Tag colors", "할 일·검색": "To-do·Search", "목표": "Goals", "배치": "Layout", "개량 옵션 표": "Upgrade table", "개량 옵션": "Upgrade", "오늘 할 일": "Today", "남은 할 일": "Left to do", "목표치": "Targets", "자격": "Exam", "시험": "", "자격시험": "Exams", "지금 게임 날짜": "Game date", "다음 달 ▸": "Next month ▸", "직원": "Staff", "중급": "Mid", "상급": "High", "선택 취소": "Unselect", "예정": "Upcoming", "완료한 요청": "Done requests", "아직 안 열린 장르": "Locked genres", "리셋 주기": "Reset cycle", "현재 디자인": "Classic", "아틀리에": "Atelier", "페이퍼": "Paper", "나이트 부티크": "Night Boutique", "스칸디": "Scandi", "아케이드": "Arcade", "필요한 곳": "Needed for", "만드는 법": "Recipe", "의류 정보": "Info", "스타일 점수": "Style score", "이 옷이 필요한 곳": "Needed for"};
const UI_EN_MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const UI_LANG_SEL = ".setk, .appearance-label b, nav.tabs, .brandname, #ttl, .sublbl, .sec-h h2, .sec-h > span, .seg button, .pillseg button, .toolnav, .fold-t b, .appearance-heading, .gutabs, .fhead .chip, .rowhead .chip, .prefs-card .row > span:first-child, .tools .chip, .needopt .fh-act, .exshut-h, .req-got-h, .setpop .chip, .item-detail .sec-t, .item-detail h4, .comodal-h .chip";
function applyLang(){
  const en = document.documentElement.dataset.lang === "en";
  document.querySelectorAll(UI_LANG_SEL).forEach(el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())){ const ko = n.__ko ?? n.nodeValue, t = ko.trim(); if (!t) continue;
      let tr = UI_EN[t]; if (tr === undefined){ const m = t.match(/^(\d+)월$/); if (m && el.matches("nav.tabs")) tr = UI_EN_MON[+m[1]-1]; }
      if (tr === undefined) continue;
      if (en){ if (n.__ko === undefined) n.__ko = n.nodeValue; n.nodeValue = ko.replace(t, tr); }
      else if (n.__ko !== undefined){ n.nodeValue = n.__ko; delete n.__ko; } } });
}
const ICON_PALS = ["green", "red", "taupe", "dracula", "mauve", "clay", "olive", "charcoal"];
/* ---------- 테마 선택: 모드는 html[data-theme], 팔레트는 html[data-pal]. 선택은 이 기기 브라우저에만 저장 ---------- */
(function(){
  const root = document.documentElement;
  let pref = {mode:"system", pal:"rose", design:"hybrid", device:"auto", skin:"classic"}; let palOpen = false;
  try{ Object.assign(pref, JSON.parse(localStorage.getItem("fms-theme")||"{}")); }catch(e){}
  function apply(){
    /* 나이트 부티크(다크 전용)·스칸디(라이트 전용)는 모드 설정보다 우선 */
    const forced = ({night:"dark", scandi:"light"})[validSkin(pref.skin)];
    if (forced) root.setAttribute("data-theme", forced); else if (pref.mode==="system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", pref.mode);
    if (pref.pal==="blue") root.removeAttribute("data-pal"); else root.setAttribute("data-pal", pref.pal);
    /* 세이지 그린이면 파비콘도 초록(제제 2026-11-25) */
    document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach(l => { const h = l.dataset.h0 || (l.dataset.h0 = l.getAttribute("href"));
      /* 색상마다 아이콘(제제 2026-12-02): icons/{색상}/ 에 있는 색상이면 그걸로 */
      const ip = ICON_PALS.includes(pref.pal) ? pref.pal : null;
      l.setAttribute("href", ip ? h.replace(/icons\/(favicon|apple-touch-icon)[^?]*/, m => m.includes("apple") ? `icons/${ip}/app-180.png` : m.includes(".svg") ? `icons/${ip}/favicon.svg` : `icons/${ip}/favicon-32.png`) : h); });
    root.setAttribute("data-design", "hybrid");
    pref.skin = validSkin(pref.skin);
    root.setAttribute("data-lang", pref.lang === "en" ? "en" : "ko");
    /* 글꼴(제제 2026-12-02): auto=디자인 기본, pixel=제목·탭만 Neo둥근모 Pro, pretendard·suit=화면 전체 */
    const fk = validFont(pref.font); root.setAttribute("data-font", fk); loadFontCss(fk);
    document.querySelectorAll("button[data-font]").forEach(b => { const on = b.dataset.font === fk; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    /* 움직임 길이(제제 12-03): 기본 | 짧게(절반). 움직임이 있는 디자인(오로라·런웨이·스티치)에서만 차이가 난다 */
    const mk = pref.motion === "short" ? "short" : "normal"; root.setAttribute("data-motion", mk);
    document.querySelectorAll("button[data-motion]").forEach(b => { const on = b.dataset.motion === mk; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    for (const [k, ok] of [["segst", ["line","stitch","box"]], ["btnst", ["round","square","line"]]]){ const v = ok.includes(pref[k]) ? pref[k] : "auto"; root.setAttribute(`data-${k}`, v);
      document.querySelectorAll(`button[data-${k}]`).forEach(b => { const on = b.dataset[k] === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }
    document.querySelectorAll("button[data-lang]").forEach(b => { const on = b.dataset.lang === (pref.lang === "en" ? "en" : "ko"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    root.setAttribute("data-skin", pref.skin);
    document.querySelectorAll("button[data-skin]").forEach(b => { const on = b.dataset.skin === pref.skin; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    root.setAttribute("data-device", pref.device||"auto");
    document.querySelectorAll("[data-device]:not(html)").forEach(b => b.classList.toggle("on", b.dataset.device===(pref.device||"auto")));
    document.querySelectorAll("button[data-mode]").forEach(b => { const on=b.dataset.mode===pref.mode; b.classList.toggle("on",on); b.setAttribute("aria-pressed",String(on)); });
    document.querySelectorAll("button[data-pal]").forEach(b => { const on=b.dataset.pal===pref.pal; b.classList.toggle("on",on); b.setAttribute("aria-pressed",String(on)); });
    try{ localStorage.setItem("fms-theme", JSON.stringify(pref)); }catch(e){}
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("button[data-mode],button[data-pal],button[data-device],button[data-skin],button[data-lang],button[data-font],button[data-motion],button[data-segst],button[data-btnst]"); if (!b) return;
    if (b.dataset.act==="palopen") palOpen = !palOpen;
    else if (b.dataset.skin) pref.skin = validSkin(b.dataset.skin);
    else if (b.dataset.font){ pref.font = b.dataset.font; apply(); return; }
    else if (b.dataset.segst){ pref.segst = b.dataset.segst; apply(); return; }
    else if (b.dataset.btnst){ pref.btnst = b.dataset.btnst; apply(); return; }
    else if (b.dataset.motion){ pref.motion = b.dataset.motion === "short" ? "short" : "normal"; apply(); return; }
    else if (b.dataset.lang){ pref.lang = b.dataset.lang === "en" ? "en" : "ko"; apply(); render(); return; }
    else if (b.dataset.mode) pref.mode = b.dataset.mode; else if (b.dataset.design){ pref.design = b.dataset.design; S.sheet = null; } else if (b.dataset.device) pref.device = b.dataset.device; else pref.pal = b.dataset.pal;
    apply(); if (b.dataset.design || b.dataset.device) render();
  });
  window.__prefsApply = apply;
  apply();
})();
render();

/* ---------- 숫자 입력칸: 보일 때는 쉼표(12,345), 저장은 숫자만 ---------- */
const fmtNum = v => { const d = String(v ?? "").replace(/[^\d]/g,""); return d ? Number(d).toLocaleString("en-US") : ""; };
function fmtNumInputs(){
  document.querySelectorAll('input[inputmode="numeric"]').forEach(el => {
    const f = fmtNum(el.value); if (el.value !== f) el.value = f;
    if (/^\d{4,}$/.test(el.placeholder || "")) el.placeholder = fmtNum(el.placeholder);
  });
}
document.addEventListener("input", e => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || el.inputMode !== "numeric" || e.isComposing) return;
  const pos = el.selectionStart ?? el.value.length;
  const before = el.value.slice(0, pos).replace(/[^\d]/g,"").length;
  const f = fmtNum(el.value); if (f === el.value) return;
  el.value = f;
  let i = 0, n = 0; while (i < f.length && n < before){ if (/\d/.test(f[i])) n++; i++; }
  try{ el.setSelectionRange(i, i); }catch(_){}
}, true);
{ const render0 = render; render = function(){ render0.apply(this, arguments); fmtNumInputs(); }; }
fmtNumInputs();

/* ---------- 칩 끌어서 순서 바꾸기 ---------- */
(() => {
  let drag = null;
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest?.(".dragchip"); if (!el) return;
    e.preventDefault();
    drag = {el, wrap: el.parentElement, key: el.dataset.dk, moved:false};
    el.classList.add("dragging");
  });
  document.addEventListener("pointermove", e => {
    if (!drag) return; e.preventDefault(); drag.moved = true;
    drag.el.style.pointerEvents = "none";
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest(".dragchip");
    drag.el.style.pointerEvents = "";
    if (!t || t === drag.el || t.parentElement !== drag.wrap) return;
    const r = t.getBoundingClientRect();
    const after = e.clientY > r.bottom ? true : e.clientY < r.top ? false : e.clientX > r.left + r.width/2;
    drag.wrap.insertBefore(drag.el, after ? t.nextSibling : t);
  }, {passive:false});
  const end = () => {
    if (!drag) return; const {el, wrap, key, moved} = drag; drag = null; el.classList.remove("dragging");
    if (!moved) return;
    const order = [...wrap.querySelectorAll(".dragchip")].map(x => x.dataset.dv);
    saveChipOrder({...(S.chipOrder||{}), [key]: order});
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
})();

/* ---------- 배치 판: 끌어서 그리기 / 선택 영역 이동·크기 조절 ---------- */
(() => {
  let st = null;
  const cell = (svg, e) => { const r = svg.getBoundingClientRect(), u = r.width / (LAY_N + 0.4);
    return [Math.max(0, Math.min(LAY_N-1, Math.floor((e.clientX - r.left)/u - 0.2))), Math.max(0, Math.min(LAY_N-1, Math.floor((e.clientY - r.top)/u - 0.2)))]; };
  const box = (a, b) => ({x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0]-b[0]) + 1, h: Math.abs(a[1]-b[1]) + 1});
  const cand = () => {
    if (st.mode === "draw") return {g: S.layG || LAY_G[0], ...box(st.a, st.b)};
    const r = st.r;
    if (st.mode === "move") return {...r, x: Math.max(0, Math.min(LAY_N - r.w, r.x + st.b[0] - st.a[0])), y: Math.max(0, Math.min(LAY_N - r.h, r.y + st.b[1] - st.a[1]))};
    return {...r, ...box(st.anchor, st.b)};
  };
  document.addEventListener("pointerdown", e => {
    const svg = e.target.closest?.("#laySvg"); if (!svg || S.layRec != null) return;
    e.preventDefault(); const c = cell(svg, e);
    const sel = S.laySel && layRects().find(r => r.id===S.laySel), h = e.target.getAttribute?.("data-lh");
    if (sel && h){
      const ax = h[1]==="l" ? sel.x + sel.w - 1 : sel.x, ay = h[0]==="t" ? sel.y + sel.h - 1 : sel.y;
      st = {svg, a:c, b:c, moved:false, mode:"size", r:sel, anchor:[ax, ay]};
    } else if (sel && layHit(sel, c[0], c[1])) st = {svg, a:c, b:c, moved:false, mode:"move", r:sel};
    else st = {svg, a:c, b:c, moved:false, mode:"draw"};
  });
  document.addEventListener("pointermove", e => {
    if (!st) return; e.preventDefault(); const c = cell(st.svg, e);
    if (c[0]!==st.b[0] || c[1]!==st.b[1]){ st.b = c; st.moved = true; }
    if (!st.moved) return;
    const b = cand(), col = TYPE_COLOR[b.g], pr = document.getElementById("layPrev"), pt = document.getElementById("layPrevT");
    if (st.r){ const gEl = st.svg.querySelector(`[data-lid="${st.r.id}"]`); if (gEl) gEl.style.opacity = 0.2; }
    pr.setAttribute("x", b.x); pr.setAttribute("y", b.y); pr.setAttribute("width", b.w); pr.setAttribute("height", b.h); pr.setAttribute("fill", col); pr.setAttribute("stroke", col);
    pt.setAttribute("x", b.x + b.w/2); pt.setAttribute("y", b.y + b.h/2); pt.textContent = `${b.w}×${b.h}`;
    const info = document.getElementById("layInfo"); if (info) info.innerHTML = `<b style="color:${col}">${layGName(b.g)}</b> ${b.w}×${b.h} · ${b.w*b.h}칸`;
  }, {passive:false});
  const end = () => {
    if (!st) return; const s0 = st, {a, moved} = s0; st = null;
    if (!moved){ const hit = [...layRects()].reverse().find(r => layHit(r, a[0], a[1])); S.laySel = hit ? (S.laySel===hit.id && s0.mode!=="size" ? null : hit.id) : null; render(); return; }
    st = s0; const nb = cand(); st = null;
    if (s0.mode !== "draw"){ layEdit(s0.r.id, () => nb); render(); return; }
    nb.id = "l" + Date.now().toString(36);
    if (layRects().some(r => layOverlap(r, nb))){ toast("다른 영역과 겹쳐요. 먼저 지우고 그려 주세요"); render(); return; }
    S.laySel = null; saveLayout([...layRects(), nb]);
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", () => { st = null; render(); });
})();

/* ---------- 클릭 기록(2026-11-09 제제 요청: 마지막 회차 동안 새 노트에서 수집) ----------
   누른 버튼의 data-* 값·글자·탭과 필터 상태(누르기 전후)·화면 폭·스크롤을 20초마다 모아 note/v2/uilog/{세션}-{순번}에 저장.
   입력칸은 글자 수만 남김. 진행 데이터 경로는 건드리지 않음. 기기별로 도구 > 화면에서 끄고 켬(localStorage fms-clicklog-off) */
/* 의류 선택 수동 저장·불러오기: 평소엔 자동 저장(ui/slots slot.all), 기기 간 연동이 안 될 때 대비 */
function selSaveCard(){
  const a = S.cloSlot?.all, n = a && typeof a === "object" ? ["cat","pat","mat","opt"].reduce((t,k) => t + (a[k]||[]).length, 0) : 0;
  const cur = curSel(), cn = Object.values(cur).reduce((t,l) => t + l.length, 0);
  return `<section class="card prefs-card">
    <div class="sec-h"><h2>의류 선택 저장</h2><span>지금 ${cn}개 선택 · 저장된 것 ${n}개</span></div>
    <p class="hint" style="margin:0 0 10px">의류 탭의 장르·옷본·재료·옵션 선택은 누를 때마다 자동으로 저장돼요. 다른 기기와 맞지 않을 때만 아래 버튼을 써 주세요.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-slot="save|all">지금 선택 수동 저장</button><button type="button" class="btn ghost sm" data-slot="load|all" ${n?"":"disabled"}>저장된 선택 불러오기</button></div>
  </section>`;
}
function clickLogCard(){
  const off = clkOff(), n = clkCount() + CLK.buf.length, cl = !!S.clkClear;
  return `<section class="card prefs-card">
    <div class="sec-h"><h2>클릭 기록</h2><span>${off ? "이 기기에서 꺼짐" : `기록 중 · 이 기기에 ${nf0(n)}건`}</span></div>
    <div class="setrow"><span class="setk">이 기기</span><div class="seg"><button type="button" class="${off?"":"on"}" data-act="clkon" aria-pressed="${!off}">켜기</button><button type="button" class="${off?"on":""}" data-act="clkoff" aria-pressed="${off}">끄기</button></div></div>
    <p class="hint" style="margin:8px 0 0">누른 버튼과 화면 상태만 <b>이 기기에</b> 모아요(서버에는 안 보내요, 입력한 글자는 저장 안 함). 다른 기기로 넘어갈 때 파일로 받아 Claude에게 주세요.</p>
    <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-act="clklast">마지막 기록 확인</button><button type="button" class="btn ghost sm" data-act="clkdown">이 기기 기록 파일로 받기</button>${cl ? `<button type="button" class="btn ghost sm" data-act="clkclear0">취소</button><button type="button" class="btn ghost sm danger" data-act="clkclear1">정말 비우기</button>` : `<button type="button" class="btn ghost sm" data-act="clkclear">받은 기록 비우기</button>`}</div>
    ${S.clkOut && OUT.file ? outButtons(OUT.file, "clk") : ""}
    ${cl ? `<p class="hint" style="margin:6px 0 0">파일을 받아 Claude에게 준 다음에 비워 주세요. 비우면 되돌릴 수 없어요.</p>` : ""}
    ${clickLastView()}
  </section>`;
}
(() => {
  const ua = navigator.userAgent, touch = "ontouchend" in document;
  const dev = /iPhone/.test(ua) ? "iphone" : (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) ? "ipad" : /Macintosh/.test(ua) ? "mac" : "other";
  let lastY = -1, lastScrollT = 0, typing = null;
  const arr = v => Array.isArray(v) ? v.length : (v && v !== "전체" ? 1 : 0);
  const st = () => { try{ return { tab:S.tab, rec:S.recSub, more:S.moreSub, co:S.coordSub, cs:S.cloSt, ck:(S.cloKind||[]).join(","), cc:arr(S.cloCat), cp:arr(S.cloPat), cm:arr(S.cloMat), cop:arr(S.cloOpt), cbt:S.cloBt, cbv:!!S.cloBtView, fs:Array.isArray(S.facSt)?S.facSt.join(","):S.facSt, ft:S.facType, fc:(S.facFcSel||[]).length, ip:S.itemPick||"", om:S.ocMode||"pick", op:S.ocPick||"", open:S.cloOpen??S.facOpen??null, gy:S.now?.year, gm:S.now?.month }; }catch(e){ return {}; } };
  const push = ev => { if (clkOff()) return; ev.t = Date.now(); ev.w = innerWidth; ev.y = Math.round(scrollY); CLK.buf.push(ev); if (CLK.buf.length >= 60) flush(); };
  const pick = el => {
    const d = {}; for (const [k, v] of Object.entries(el.dataset || {})) d[k] = String(v).slice(0, 40);
    const isInput = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    return { el: el.tagName.toLowerCase() + (el.id ? "#" + el.id : ""), cls: typeof el.className === "string" ? el.className.split(/\s+/).slice(0, 3).join(".") : "", d,
      x: isInput ? "" : (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30) };
  };
  document.addEventListener("click", e => {
    if (clkOff()) return;
    const el = e.target.closest("button,a,input,select,textarea,label,summary,[role=button],[role=checkbox],[data-tab]");
    /* 빈 곳 터치는 위치도 남긴다(화면 비율 0~1000, 눌린 요소 이름) → 다음 분석 때 어디를 빗나갔는지 */
    const miss = el ? null : { px:Math.round(e.clientX / innerWidth * 1000), py:Math.round(e.clientY / innerHeight * 1000), tg:(e.target.tagName || "").toLowerCase() + "." + String(e.target.className || "").split(/\s+/).slice(0, 2).join("."), nb:(() => { const n = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.("button,a,label")).find(Boolean) || [...document.querySelectorAll("button,a")].find(b => { const r = b.getBoundingClientRect(); return r.width && Math.abs((r.left + r.right) / 2 - e.clientX) < r.width / 2 + 14 && Math.abs((r.top + r.bottom) / 2 - e.clientY) < r.height / 2 + 14; }); return n ? (n.innerText || n.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 20) : ""; })() };
    const ev = { k:"c", ...(el ? pick(el) : { el:"(빈 곳)", ...miss }), s0:st() };
    setTimeout(() => { ev.s1 = st(); push(ev); }, 0);
  }, true);
  document.addEventListener("change", e => { const el = e.target; if (el && (el.tagName === "SELECT" || el.type === "checkbox" || el.type === "radio")) push({ k:"ch", ...pick(el), s1:st() }); }, true);
  document.addEventListener("input", e => { const el = e.target; if (!el || !el.id) return; clearTimeout(typing); typing = setTimeout(() => push({ k:"in", el:el.id, len:(el.value||"").length, s1:st() }), 1500); }, true);
  document.addEventListener("toggle", e => { const el = e.target; if (el && el.tagName === "DETAILS") push({ k:"tg", el:"details", d:{...(el.dataset||{})}, open:el.open, s1:st() }); }, true);
  addEventListener("scroll", () => { const now = Date.now(); if (now - lastScrollT < 2500) return; lastScrollT = now; const y = Math.round(scrollY); if (Math.abs(y - lastY) < 400) return; lastY = y; push({ k:"s", h:document.documentElement.scrollHeight, s1:{ tab:S.tab, rec:S.recSub, co:S.coordSub } }); }, { passive:true });
  async function flush(){
    if (!CLK.buf.length) return;
    const ev = CLK.buf; CLK.buf = [];
    const docs = clkLoad();
    docs.push(JSON.parse(JSON.stringify({ id:`${CLK.sid}-${String(CLK.seq++).padStart(3, "0")}`, sid:CLK.sid, dev, ua:ua.slice(0, 120), round:roundNo(), run:RUN, skin:document.documentElement.dataset.skin || "", t:Date.now(), n:ev.length, ev })));
    if (clkStore(docs)) CLK.sent += ev.length; else CLK.buf = ev.concat(CLK.buf).slice(-400);
  }
  setInterval(flush, 20000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  addEventListener("pagehide", flush);
  push({ k:"open", s1:st(), dev, sh:screen.height, sw:screen.width });
  window.__fmsClickFlush = flush; window.__fmsClickPush = push;
})();
/* 마지막으로 저장된 클릭 기록 한 묶음만 불러와 보여 준다(전부 받기는 부담스러워서). 화면에만 두고 저장하지 않는다 */
const CLK_DEV = {iphone:"아이폰", ipad:"아이패드", mac:"맥", other:"기타"};
const CLK_TAB = {clo:"의류", fac:"시설", coord:"코디", tool:"도구", rec:"도구"};
const CLK_KIND = {c:"클릭", ch:"선택", in:"입력", tg:"펼침", s:"스크롤", open:"열기"};
function clickLastView(){
  const L = S.clkLast; if (!L) return "";
  if (L.loading) return `<p class="hint" style="margin:10px 0 0">불러오는 중…</p>`;
  if (L.err) return `<p class="hint" style="margin:10px 0 0">${esc(L.err)}</p>`;
  const ev = (L.ev || []).slice(-8).reverse();
  return `<div class="clklast" style="margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-ctl,8px);background:var(--soft)">
    <div style="font-size:var(--t-body);font-weight:700">마지막 기록 ${fmtT(L.t)} <span class="hint" style="font-weight:400">· ${CLK_DEV[L.dev] || esc(L.dev || "")} · ${L.round ? `${L.round}회차 · ` : ""}${L.n}건</span></div>
    ${ev.length ? `<ul style="margin:6px 0 0;padding:0;list-style:none;font-size:var(--t-meta);color:var(--fg2);line-height:1.7">${ev.map(e => `<li>${fmtT(e.t).split(" ")[1]} · ${CLK_KIND[e.k] || esc(e.k || "")}${e.x ? ` · ${esc(e.x)}` : e.el && e.k !== "s" && e.k !== "open" ? ` · ${esc(e.el)}` : ""}${e.s1?.tab ? ` <span class="hint">(${esc(CLK_TAB[e.s1.tab] || e.s1.tab)} 탭)</span>` : ""}</li>`).join("")}</ul>` : ""}
    <div class="hint" style="margin-top:6px">이 기기에 모인 기록 ${nf0(clkCount())}건 · 아직 묶지 않은 것 ${CLK.buf.length}건</div>
  </div>`;
}
async function clickLogLast(){
  try{ await window.__fmsClickFlush?.(); }catch(e){}
  const last = clkLoad().sort((a, b) => (b.t || 0) - (a.t || 0))[0];
  S.clkLast = last ? { t:last.t, dev:last.dev, round:last.round, n:last.n || (last.ev || []).length, ev:last.ev || [] } : { err:"이 기기에 모인 클릭 기록이 아직 없어요" };
  render();
}
/* 이 기기에 모은 기록을 한 파일(JSON)로 받기: Claude에게 넘길 때 */
async function clickLogDownload(){
  try{ await window.__fmsClickFlush?.(); }catch(e){}
  const docs = clkLoad(); if (!docs.length){ toast("이 기기에 모인 기록이 없어요"); return; }
  const dev = docs[docs.length - 1].dev || "device", ts = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/^(\d{8})/, "$1-");
  outMake(JSON.stringify({ exported:new Date().toISOString(), source:"local", dev, docs }), `fms-clicklog-${dev}-${ts}.json`);
  S.clkOut = true; if (S.bk) S.bk.ready = false; render();
}

// Vite가 이 파일을 모듈로 묶어 엔진도 버전별 해시 자산으로 배포한다.
export {};

/* 아이콘 설명: 바깥을 누르면 닫힘 */
document.addEventListener("click", e => { if (S.legendOpen && !e.target.closest?.(".lg-w")){ S.legendOpen = false; render(); } if (S.sortOpen && !e.target.closest?.(".srt-w")){ S.sortOpen = false; render(); } }, true);

/* 새 버전 알림(제제 2026-12-23): 배포가 끝나 새 화면이 올라오면 아래에 [새로고침] 띠를 띄운다.
   1분마다(화면이 보일 때만) + 앱으로 돌아올 때 index.html을 다시 받아, 거기 적힌 스크립트 파일 이름이 지금 것과 다르면 새 버전.
   빌드할 때마다 파일 이름 끝의 해시가 바뀌는 것을 이용한다 */
(() => {
  const mine = document.querySelector('script[type="module"][src]')?.getAttribute("src"); if (!mine) return;
  let shown = false, busy = false;
  const show = () => { if (shown) return; shown = true;
    const e = document.createElement("div"); e.className = "newver"; e.setAttribute("role", "status");
    e.innerHTML = `<span>새 버전이 올라왔어요</span><button type="button" class="chip sm" data-act="reload">${RELOAD_IC}새로고침</button><button type="button" class="newver-x" aria-label="닫기">${ICON.x}</button>`;
    e.querySelector(".newver-x").addEventListener("click", ev => { ev.stopPropagation(); e.remove(); });
    document.body.append(e); };
  const check = async () => { if (shown || busy || document.hidden) return; busy = true;
    try{ const r = await fetch(`${location.pathname}?v=${Date.now()}`, {cache: "no-store"}); if (r.ok){ const m = (await r.text()).match(/<script[^>]+type="module"[^>]+src="([^"]+)"/); if (m && m[1] !== mine) show(); } }catch(e){}
    busy = false; };
  setInterval(check, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
