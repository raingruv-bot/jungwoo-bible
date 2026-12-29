/* 통독모드 — tong/js/plan.js : 오늘 읽을 분량 + 왼쪽 위 진행 구슬(2026-12-26, 예전 위 메뉴의 진행 막대·지금 읽는 구절 대신)
   통독 일정을 정하는 화면을 만들기 전까지는 '신약을 하루 5장씩, 오늘은 이틀째'로 가정해요(TONG_PLAN만 고치면 됨).
   main.js보다 먼저 불려서, 처음 그리기 전에 한글 보기·오늘 분량 안 자리로 맞춰 둬요. */
const TONG_PLAN={from:39,per:5,day:2,at:[51,0]};   // from = 마태복음(0부터 센 책 번호), per = 하루 장 수, day = 오늘이 며칠째
// at = 시험용: 오늘 분량을 이 [책, 장]부터(2026-12-23 제이쌤 — 데살로니가전서 1~5장 화면 보기). 지우면 day대로
// 신약 책마다 장 수(마태복음 → 요한계시록)
const NT_CH=[28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
const TONG_LIST=NT_CH.flatMap((n,i)=>Array.from({length:n},(_,c)=>[TONG_PLAN.from+i,c]));   // [책, 장] 차례
function tongToday(){
  const at=TONG_PLAN.at&&TONG_LIST.findIndex(x=>x[0]===TONG_PLAN.at[0]&&x[1]===TONG_PLAN.at[1]);
  const s=at>=0?at:(TONG_PLAN.day-1)*TONG_PLAN.per;
  return TONG_LIST.slice(s,s+TONG_PLAN.per);
}
const tongIdx=(b,c)=>tongToday().findIndex(x=>x[0]===b&&x[1]===c);

// 통독모드는 한글로만 읽어요. 읽던 자리가 오늘 분량 밖이면 오늘 첫 장부터
st.mode="ko";
if(tongIdx(st.b,st.c)<0){const [b,c]=tongToday()[0];st.b=b;st.c=c}

// 처음 안내 팝업(#hint)은 통독모드에선 당분간 안 띄움(2026-12-21 제이쌤 — 기능이 정해지면 다른 모습으로 다시)
showHint=()=>{};

/* 진행 구슬(js/orb.js, 2026-12-26 제이쌤 확정 시안): 띠 = 이 장을 읽은 만큼(스크롤 따라),
   금빛 물 = 오늘 분량 중 '마친 장'만큼(스크롤로는 안 움직이고, 장을 마칠 때 띠가 부어지며 한 칸씩 — 2026-12-26 제이쌤) */
const tongOrb=createOrb({label2:"오늘분량"});
// 이 장을 읽은 비율(0~1). 수동 = 장 끝 아멘 알약이 다 보일 때까지 내린 만큼 / 자동 = 금빛 줄이 지나간 절
function tongPart(){
  const rows=$$("#main .v"),n=rows.length;if(!n)return 0;
  if(typeof tfReady!=="undefined"){
    if(tfReady||tfState==="end"||tfState==="done")return 1;
    if(tfAt()){const r=rows[tfAt()-1].getBoundingClientRect();return (tfAt()-1+(tfState==="wait"?1:Math.max(0,Math.min(1,(tfLineY-r.top)/Math.max(1,r.height)))))/n}
  }
  const am=$("#main .tf-amen");if(!am)return 0;
  const need=am.getBoundingClientRect().bottom+scrollY-($("nav").getBoundingClientRect().top-8);
  return need>0?Math.min(1,scrollY/need):1;
}
// 금빛 물 높이 = 오늘 마친 장 ÷ 오늘 장 수. 오늘 분량을 넘겨 더 읽으면 100% 그대로
let tongLast=false;   // 다음 장이 없는 맨 끝 장(요한계시록 22장)을 다 읽음
function tongLevel(b=st.b,c=st.c){
  const day=tongToday(),k=tongIdx(b,c),at=([b,c])=>TONG_LIST.findIndex(x=>x[0]===b&&x[1]===c);
  // 오늘 분량을 지나 더 읽으면 '다음 날' 분량으로 다시 0부터(2026-12-27 황금 포도 — 금물은 포도알이 되어 빠져나감)
  return k>=0?(k+(tongLast?1:0))/day.length:Math.max(0,at([b,c])-at(day[0]))%TONG_PLAN.per/TONG_PLAN.per;
}
function tongPaint(){
  if(typeof tfKey==="undefined"||tfKey!==st.b+":"+st.c)return;   // 장이 바뀌는 중(글이 아직 옛 장)
  const p=tongPart();if(!nextPlace(1)){if(p>=1)tongLast=true}else tongLast=false;
  tongOrb.ring(p);tongOrb.level(tongLevel());
}
let tongRaf=0;
const tongSoon=()=>{if(tongRaf)return;tongRaf=requestAnimationFrame(()=>{tongRaf=0;tongPaint()})};
addEventListener("scroll",tongSoon,{passive:true});addEventListener("resize",tongSoon);
new MutationObserver(tongSoon).observe($("#main"),{childList:true});
tongSoon();

/* ── 통독 기록 + 황금 포도(2026-12-27 제이쌤) ──
   마친 '날짜 목록'만 저장해요(저장 이름 "tong:plan" = {done:["2026-12-27",…]}). 같은 날은 한 번만. 나중에 통독 일정도 이 칸에.
   포도알 수 = 날짜 수. 전체 날 수 = 신약 260장 ÷ 하루 5장 = 52일(일정을 만들면 tongDays만 바꾸면 됨) */
const tongDays=()=>Math.ceil(TONG_LIST.length/TONG_PLAN.per);
const tongPlan=(()=>{const p=load("plan",{});return {...p,done:[...new Set(Array.isArray(p?.done)?p.done:[])]}})();
const tongDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,"0")).join("-");   // 폰 시간으로 오늘
// 이 장이 오늘 분량의 마지막 장이고, 오늘 포도알을 아직 안 받았나
const tongDayEnd=(b=st.b,c=st.c)=>tongIdx(b,c)===tongToday().length-1&&!tongPlan.done.includes(tongDate())&&tongPlan.done.length<tongDays();
let grapeTest=null;   // 시험 버튼으로 볼 때만 {done,days} — 저장 안 됨
const grape=createGrape({orb:tongOrb,base:12,days:()=>grapeTest?.days??tongDays(),done:()=>grapeTest?.done??tongPlan.done.length});
/* 오늘 분량을 마침(tong/js/flow.js tfAmenSaid): 날짜부터 저장하고(축하 중에 앱을 꺼도 포도알은 남음) 축하 화면 → [아멘] 뒤 다음 날 첫 장으로 */
async function tongFinish(){
  const nx=nextPlace(1),to=nx||[st.b,st.c];
  grapeTest=null;tongPlan.done.push(tongDate());stash("plan",tongPlan);
  tongOrb.fill(...to,GRAPE.fill);
  await grape.finish(tongPlan.done.length);
  if(!nx)tongLast=true;
  tongOrb.fresh(...to,tongLevel(...to));
  try{if(nx)await turn(1,true);else await render()}finally{tongOrb.free();tongSoon()}
}

/* ▼ 시험 버튼(2026-12-27) — 제이쌤이 확인하면 여기부터 끝까지와 css/grape.css의 #gp-test를 지우기. 진짜 기록은 안 바뀜 */
{
  const box=el("div",{id:"gp-test"}),go=(t,f)=>box.append(el("button",{type:"button",textContent:t,onclick:()=>{if(!grape.busy)f()}}));
  const set=(done,days=tongDays())=>{grapeTest={done,days};grape.paint()},now=()=>grapeTest??{done:tongPlan.done.length,days:tongDays()};
  const next=(d,D)=>{const N=Math.max(1,Math.round(D/12));let i=1;while(Math.floor(i*D/N)<=d)i++;return Math.floor(i*D/N)};   // 지금 송이가 다 차는 날
  go("한 알 남기기",()=>{const {done,days}=now(),d=done>=days?0:done;set(next(d,days)-1,days)});
  go("오늘 통독 끝",async()=>{let {done,days}=now();if(done>=days)done=0;set(done,days);
    tongOrb.fill(st.b,st.c,GRAPE.fill);const p=grape.finish(done+1);grapeTest={done:done+1,days};await p;
    tongOrb.fresh(st.b,st.c,tongLevel());tongOrb.free();tongSoon()});
  go("1년 통독 10송이",()=>{set(121,365);grape.view()});
  go("진짜 기록으로",()=>{grapeTest=null;grape.paint();toast("마친 날 "+tongPlan.done.length+"일")});
  go("🍇 시험",()=>box.classList.toggle("on"));
  document.body.append(box);
}
/* ▲ 시험 버튼 끝 */
