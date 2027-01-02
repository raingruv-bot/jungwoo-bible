/* 통독모드 — tong/js/plan.js : 지금 읽는 통독의 오늘 분량 + 왼쪽 위 진행 구슬 + 황금 포도
   어떤 통독을 하는지는 첫 화면(tong/js/home.js)에서 고르고, 목록·계산·저장은 js/programs.js에 있어요(2026-12-30, 예전 가짜 일정 TONG_PLAN 대신) */
let tongP=null;   // 지금 읽는 통독(tongAll.active 중 하나). 첫 화면에서 [바로 읽기]를 누르면 정해짐
const TONG_NONE={pid:"nt",days:60,done:[],at:0};   // 아직 안 골랐을 때(꾸미기판도) 쓰는 저장 안 되는 견본
const tongNow=()=>tongP||TONG_NONE;

/* 지금 화면에 펼친 조각의 번호(tongList의 몇 번째, 2026-12-31). 한 장이 두 조각으로 나뉘기도 해서(행 15:1~35, 15:36~41) 책·장만으로는 몰라요 → tongI에 기억
   tongPos() = 지금 조각 번호(이 통독에 없는 장이면 -1) · tongSpan() = 보여 줄 절 [첫 절, 끝 절 다음](0부터) · tongKey(i) = 조각마다 다른 이름 */
let tongI=0;
const tongPiece=i=>tongList(tongNow().pid)[i];
const tongIs=(p,b,c)=>!!p&&p[0]===b&&p[1]===c;
const tongPos=()=>tongIs(tongPiece(tongI),st.b,st.c)?tongI:tongList(tongNow().pid).findIndex(p=>tongIs(p,st.b,st.c));
function tongSpan(){const p=tongPiece(tongPos());return p?.[2]?[p[2]-1,p[3]]:[0,vCount(st.b,st.c)]}
const tongKey=(i=tongPos())=>{const [b,c,a=""]=tongPiece(i)||[st.b,st.c];return b+":"+c+":"+a};
// 장 제목 뒤에 붙일 절 범위(장 전체면 "")
function tongSpanText(l){const [a,z]=tongSpan();return z-a>=vCount(st.b,st.c)?"":l==="ko"?" "+tongVv(a+1,z):l==="ja"?` ${a+1}~${z}節`:`:${a+1}–${z}`}
// 앞·뒤 장 = 성경 순서가 아니라 이 통독의 차례(신구약 통독은 요한계시록 다음이 창세기)
nextPlace=d=>{const i=tongPos();return i<0?null:tongPiece(i+d)||null};
// 장이 바뀔 때(tong/js/flow.js tfChapter): 읽을 차례인 장을 마치고 바로 다음 장으로 갔을 때만 자리가 앞으로(하루 분량을 넘어도 계속)
function tongKeep(){
  if(tongP&&tongPos()===tongRead(tongP)+1){tongP.at=tongPos();tongSave();grape.paint()}
}

// 처음 안내 팝업(#hint)은 통독모드에선 당분간 안 띄움(2026-12-21 제이쌤 — 기능이 정해지면 다른 모습으로 다시)
showHint=()=>{};

/* 진행 구슬(js/orb.js, 2026-12-26 제이쌤 확정 시안): 띠 = 이 장을 읽은 만큼(스크롤 따라),
   금빛 물 = 오늘 분량 중 '마친 장'만큼(스크롤로는 안 움직이고, 장을 마칠 때 띠가 부어지며 한 칸씩 — 2026-12-26 제이쌤) */
const tongOrb=createOrb({label2:"1회분량"});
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
// 금빛 물 높이 = 오늘 마친 장 ÷ 오늘 장 수. 오늘 분량을 지나 더 읽으면 그날 분량으로 다시 0부터(2026-12-27 황금 포도)
let tongLast=false;   // 다음 장이 없는 이 통독의 맨 끝 장을 다 읽음
function tongLevel(i=tongPos()){   // i = 조각 번호
  const {pid,days}=tongNow();if(i<0)return 0;
  const d=tongPart0(pid,days,i),m=tongCum(pid),s=m[tongFrom(pid,days,d)];return (m[i+(tongLast?1:0)]-s)/(m[tongFrom(pid,days,d+1)]-s);
}
function tongPaint(){
  if(typeof tfKey==="undefined"||tfKey!==tongKey())return;   // 장이 바뀌는 중(글이 아직 옛 장)
  const p=tongPart();if(!nextPlace(1)){if(p>=1)tongLast=true}else tongLast=false;
  tongOrb.ring(p);tongOrb.level(tongLevel());
}
let tongRaf=0;
const tongSoon=()=>{if(tongRaf)return;tongRaf=requestAnimationFrame(()=>{tongRaf=0;tongPaint()})};
addEventListener("scroll",tongSoon,{passive:true});addEventListener("resize",tongSoon);
new MutationObserver(tongSoon).observe($("#main"),{childList:true});
tongSoon();

/* ── 황금 포도(2026-12-27 제이쌤) ── 통독마다 따로. 포도알 = 읽은 장 4장에 한 알(2026-12-30 제이쌤, 규칙은 js/grape.js). 축하는 1회 분량을 마칠 때, 작은 송이는 장을 마칠 때마다 바로 */
// 이 장을 마치면 축하 화면이 뜨나 = 읽을 차례인 장이고, 1회 분량의 마지막 장
const tongDayEnd=()=>!!tongP&&tongPos()===tongRead(tongP)&&tongPos()+1===tongFrom(tongP.pid,tongP.days,tongDay(tongP)+1);
const grape=createGrape({orb:tongOrb,total:()=>tongSize(tongNow().pid),opt:()=>tongGrapeOpt(tongNow().pid),read:()=>tongGot(tongNow())});
/* 1회 분량을 마침(tong/js/flow.js tfAmenSaid): 날짜부터 저장하고(축하 중에 앱을 꺼도 포도알은 남음) 축하 화면 → "계속 읽을까요?" → 다음 분량 첫 장 + 음성인식 / 통독 첫 화면.
   통독의 마지막 장이면 그 통독은 ended로 옮기고(카드에서 빠짐) [아멘] 뒤 첫 화면으로 */
async function tongFinish(was="man"){
  const e=tongP,i=tongPos(),nx=nextPlace(1),to=nx?i+1:i,[b,c]=tongPiece(to),d=tongDay(e),m=tongCum(e.pid),span={from:m[tongFrom(e.pid,e.days,d)],to:m[tongFrom(e.pid,e.days,d+1)]};   // span = 이번 분량의 장(0부터, 조각이면 환산값)
  e.done.push(tongDate());
  const all=!nx;
  if(nx)e.at=to;
  else{e.end=tongDate();const gift=tongProg(e.pid).reward;if(gift)e.reward=gift;tongAll.active=tongAll.active.filter(x=>x!==e);tongAll.ended.push(e)}
  tongSave();
  tongOrb.fill(b,c,GRAPE.fill,tongKey(to));
  const more=await grape.finish({...span,round:e.done.length},all?null:thMore);   // 다 끝난 통독이 아니면 "계속 읽을까요?"(tong/js/home.js)
  if(all){tongOrb.free();tongHome();return}
  tongOrb.fresh(b,c,tongLevel(to));
  if(more!==true){tongOrb.free();tongHome();if(more==="recite")rcOpen(true);return}   // 오늘은 여기까지 → 통독 첫 화면(다음엔 [바로 읽기]가 다음 분량부터)
  try{await turn(1,true)}finally{tongOrb.free();tongSoon()}
  if(was!=="man"&&tfMode==="man"&&!tongHomeOn())tfSetMode(was);   // 계속 읽을게요 → 다음 분량, 읽던 방식 그대로(수동·자동넘김·읽어주기·음성인식, 2026-12-30 제이쌤)
}
