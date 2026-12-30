/* 통독모드 — tong/js/home.js : 통독 첫 화면(2026-12-30 제이쌤 확정 시안) = [현재 나의 통독] 카드 + [통독 프로그램 추천] 타일 + 기간 고르기 창
   모양은 tong/css/home.css, 목록·계산·저장은 tong/js/programs.js, 읽기 화면은 그대로(오늘 분량만 여기서 고른 통독에서 — tong/js/plan.js).
   읽기 화면 위를 덮는 창(#th)이에요: tongHome() = 열기, tongOpen(통독) = 닫고 그 통독 읽기, tongStart() = 앱이 켜질 때 한 번(main.js)
   암송모드도 나중에 이 구조로: 프로그램 목록을 하나 더 만들고 thTile·thColumns를 그대로 쓰면 돼요 */
/* 「임시」 정한 것 한곳에(제이쌤 답을 받으면 여기만) */
const TH_TEMP={
  memo:"암송모드는 지금 만드는 중이에요. 암송도 프로그램 타일로 하나씩 늘어날 거예요."};
// 읽기 화면 → 첫 화면 ‹ 버튼 자리는 tong/css/home.css #th-go
const TH_RING={ot:"#8a9a5b",nt:"#cfe0f5"};   // 작은 구슬 띠·진행 막대: 구약 올리브 / 신약 화이트블루
const th=el("div",{id:"th"});th.setAttribute("role","region");th.setAttribute("aria-label","통독 첫 화면");
const thBody=el("div",{className:"th-body"}),thFlash=el("div",{className:"th-flash",hidden:true}),thCur=el("section",{className:"th-cur"}),thList=el("section");
const thShade=el("div",{className:"th-shade"}),thSheet=el("div",{className:"th-sheet"});
thFlash.setAttribute("role","status");thSheet.setAttribute("role","dialog");thSheet.setAttribute("aria-label","기간 고르기");
th.append(thBody,thShade);document.body.append(th);
const thBtn=(cls,onclick,...kids)=>el("button",{type:"button",className:cls,onclick},...kids),thDiv=(cls,...kids)=>el("div",{className:cls},...kids),thSpan=(cls,...kids)=>el("span",{className:cls},...kids);
const thImg=p=>{const i=el("img",{alt:"",src:`img/tong/${p.id}.webp?v=1`,draggable:false});i.style.objectPosition="center "+p.pos;return i};   // 그림을 바꾸면 v 숫자를 올리기
let thFlashT=0;
function thSay(t){thFlash.textContent=t;thFlash.hidden=false;clearTimeout(thFlashT);thFlashT=setTimeout(()=>thFlash.hidden=true,4500)}

thBody.append(
  thDiv("th-top",el("h1",{textContent:"통독"}),thDiv("th-acts",
    thBtn("th-memo",()=>thSay(TH_TEMP.memo),"암송모드",el("small",{textContent:"개발중"})),
    thBtn("th-ended",thEnded,"끝낸 통독 ›"))),
  thCur,thFlash,thList);
scrollHint(th,{down:false,top:false});

/* ── 물음 창(js/voice.js aiDlg에 첫 화면 색만) ── btns = [[글, 할 일, 강조]…], onX = ×·창 밖·◁ */
function thAsk(cls,title,kids,btns,onX){
  const d=aiDlg(title,onX);d.set(...kids,aiBtns(...btns.map(([t,fn,on])=>[t,()=>{d.close();fn()},on])));
  $(".ai-dlg").classList.add("th-ask",cls);
}
// 1회 분량을 마친 축하 화면 위에(tong/js/plan.js tongFinish). 답 = 계속 읽으면 true
const thMore=()=>new Promise(r=>thAsk("th-more","통독 분량을 다 읽으셨어요!",[el("p",{},"정말 멋져요!",el("br"),"이 기세를 몰아 계속 읽어 가 볼까요?")],
  [["계속 읽을게요",()=>r(true),true],["오늘은 여기까지",()=>r(false)]],()=>r(false)));
// 카드의 × = 통독 포기: 한 번 더 묻고, 기록을 지움
function thQuit(e){
  const p=tongProg(e.pid);
  thAsk("th-quit","정말로 통독을 포기하려 하시나요?",[el("p",{className:"th-what",textContent:`${p.title} · 황금포도 ${tongGrapes(e.days,e.done.length)}`}),
    el("p",{textContent:"이미 읽었던 분량의 기록이 모두 초기화되어 사라집니다. 신중하게 생각하고 결정하시길 권면드립니다."})],
    [["포기 안 해요",()=>{},true],["정말로 포기하기",()=>{
      tongAll.active=tongAll.active.filter(x=>x!==e);if(tongP===e){tongP=null;grape.paint()}
      tongSave();thPaint();thSay(`${p.title} 통독을 내려놓았어요. 언제든 다시 시작할 수 있어요.`)}]]);
}

/* ── 현재 나의 통독 ── */
function thCard(e){
  const p=tongProg(e.pid),day=tongPortion(e),k=tongDoneToday(e),C=tongList(e.pid).length,ring=TH_RING[day[k][0]<39?"ot":"nt"];
  const pct=Math.round(tongRead(e)/C*100);
  const orb=el("div",{className:"th-orb",textContent:`${k}/${day.length}`});orb.setAttribute("aria-label",`현재 분량 ${day.length}장 중 ${k}장 마침`);orb.setAttribute("role","img");
  const c=el("article",{className:"th-card"},
    thDiv("th-c1",orb,thDiv("",el("h3",{textContent:p.title}),el("p",{textContent:`${tongDay(e)+1}회째 · ${e.days}회 중 · 황금포도 ${tongGrapes(e.days,e.done.length)}`})),xBox(()=>thQuit(e),`${p.title} 포기하기`)),
    thDiv("th-c2",el("div",{},"현재 ",el("b",{textContent:tongRange(day)})),thBtn("th-read",()=>tongOpen(e),"바로 읽기")),
    thDiv("th-c3",thDiv("th-bar",el("i",{style:`width:${pct}%`})),el("small",{textContent:`전체 ${pct}% · 끝나는 날 ${tongEnd(e)}`})));
  c.style.setProperty("--ring",ring);c.style.setProperty("--lv",Math.round(k/day.length*100)+"%");return c;
}
function thPaintCur(){
  const a=tongAll.active;
  thCur.replaceChildren(thDiv("th-h",el("h2",{textContent:"현재 나의 통독"}),el("span",{textContent:`${a.length} / ${TONG_MAX}`})),
    ...(a.length?a.map(thCard):thResting()?[thDiv("th-none",el("b",{textContent:"현재 진행 중인 통독이 없어요"})),
      thBtn("th-invite",()=>thList.scrollIntoView({block:"start",behavior:calm.matches?"auto":"smooth"}),el("span",{textContent:"오늘 새로운 통독을 시작해 볼까요?"}))]:[thDiv("th-none",el("b",{textContent:"아직 함께 걷는 통독이 없어요"}),el("p",{},"아래에서 하나 골라 시작해 보세요.",el("br"),"처음이라면 7일짜리 주간 요한복음이 좋아요."))]));
}
/* 통독을 끝내고 쉬는 중(끝낸 통독은 있고 진행 중은 없음, 2026-12-30 제이쌤): "오늘 새로운 통독을…" 팝업이 숨쉬듯 빛나고,
   화면에 보이는 프로그램 타일이(이건 진행 중인 통독이 없으면 늘, 처음 온 분도) "골라 주세요" 하듯 아무거나 하나씩 돌아가며 빛남. 빠르기는 TH_CALL(한 번 빛나는 시간은 home.css thCall) */
const TH_CALL=1300;let thCallT=0,thCalled=null;
const thResting=()=>!tongAll.active.length&&tongAll.ended.some(tongOkPlan);
function thCall(){
  clearTimeout(thCallT);if(!tongHomeOn()||tongAll.active.length||calm.matches)return;   // 처음 온 분에게도 빛남(2026-12-30 제이쌤)
  thCallT=setTimeout(thCall,TH_CALL);if(document.hidden||thShade.classList.contains("on"))return;
  const see=$$("#th .th-tile").filter(b=>{const r=b.getBoundingClientRect();return Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>r.height*.4}),all=see.filter(b=>!b.classList.contains("call")&&b!==thCalled);
  const b=all[Math.random()*all.length|0]||see.find(x=>!x.classList.contains("call"));if(!b)return;
  thCalled=b;b.classList.add("call");b.addEventListener("animationend",()=>b.classList.remove("call"),{once:true});
}

/* ── 프로그램 타일 ── */
const thTimes=id=>el("i",{className:"fin",textContent:`${tongTimes(id)}회 완료`});   // 타일과 끝낸 통독 목록에 같이
function thTile(p,running,onclick){
  const times=tongTimes(p.id),chips=thSpan("th-chips",el("i",{textContent:p.opts.map(o=>o[1]).join(" · ")+(p.opts.length>1?"":" · 1회 "+tongCalc(p.id,p.opts[0][0]).perDay)}));
  if(running)chips.append(el("i",{className:"run",textContent:"진행 중"}));else if(p.first&&!times)chips.append(el("i",{className:"first",textContent:"처음이라면"}));
  if(times)chips.append(thTimes(p.id));
  const b=thBtn("th-tile"+(p.mag?" mag mg-"+p.id:"")+(p.up?" up":"")+(running?" run":""),onclick,thImg(p),
    p.mag?thSpan("th-mast",el("b",{},...p.mag.mast.split(/(&)/).map(x=>x==="&"?el("i",{textContent:x}):x)),el("small",{textContent:p.mag.issue})):thSpan("th-kick"+(p.kick.length>14?" long":""),p.kick),
    thSpan("th-t",...(p.mag?.cover?[thSpan("th-cover",p.mag.cover)]:[]),el("strong",{textContent:p.title}),thSpan("th-range",p.range),chips));
  b.style.cssText=`height:${p.h}px;background:${p.bg}`+(p.mag?`;--mast:${p.mag.color}`:"");b.setAttribute("aria-label",`${p.title}${running?"(진행 중)":""} 기간 고르기`);b.dataset.pid=p.id;b.disabled=running;return b;   // 진행 중이면 d/t(누를 수 없고 흐리게, "진행 중" 표시만 또렷)
}
const thColumns=(list,tile,tail)=>thDiv("th-cols",thDiv("",...list.filter(p=>p.col==="A").map(tile)),thDiv("",...list.filter(p=>p.col==="B").map(tile),tail));
function thPaintList(){
  const soon=thDiv("th-soon");soon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg><b>새 통독이 생기면<br>여기에 늘어나요</b><span>같은 그림체 표지로<br>이어서 놓여요.<br>그룹 통독도 나중에.</span>';
  thList.replaceChildren(thDiv("th-h2",el("h2",{textContent:"통독 프로그램 추천"}),el("p",{textContent:"짧은 통독부터 차례로 놓았어요. 눌러서 기간을 골라요."})),
    thColumns(TONG_PROGRAMS,p=>thTile(p,tongAll.active.some(e=>e.pid===p.id),()=>tongSheet(p.id)),soon));
}
function thPaint(){thPaintCur();thPaintList()}

/* ── 기간 고르기 창(아래에서 올라옴) ── 닫기 = 창 밖 누르기·아래로 밀기·◁ */
const thPick={};   // 고른 날 수(앱을 켜 둔 동안 기억)
let thPid=null,thFrom=null;   // thFrom = 창을 연 타일(닫으면 키보드 자리를 돌려줌)
function tongSheet(id){
  thPid=id;thPaintSheet();thShowSheet("기간 고르기");
}
function thShowSheet(name){thFrom=document.activeElement;thSheet.setAttribute("aria-label",name);thShade.inert=false;thShade.classList.add("on");thSheet.scrollTop=0}
// [끝낸 통독 ›]: 다 읽은 통독 목록(같은 창, 최근 것부터)
const thDay=s=>{const m=/^(\d+)-(\d+)-(\d+)$/.exec(s||"");return m?`${m[1]}년 ${+m[2]}월 ${+m[3]}일`:""};
function thEnded(){
  const all=tongAll.ended.filter(tongOkPlan).reverse(),list=all.filter((e,i)=>all.findIndex(x=>x.pid===e.pid)===i);   // 통독마다 한 줄(가장 최근에 끝낸 것)
  if(!list.length){thSay("아직 통독을 마친 적이 없어요");return}
  thSheet.replaceChildren(thDiv("th-grab",el("i"),thDiv("th-h",el("h2",{textContent:"끝낸 통독"}))),
    ...list.map(e=>{const p=tongProg(e.pid),pic=thDiv("th-pic",thImg(p)),day=thDay(e.end||e.done?.at(-1));pic.style.background=p.bg;
      return thDiv("th-sh th-fin",pic,thDiv("",el("h3",{},p.title,thTimes(e.pid)),el("p",{textContent:p.range}),...(day?[el("p",{textContent:day+" 마침"})]:[]),el("p",{className:"gold",textContent:`황금포도 ${tongGrapes(e.days,e.days)}`})))}));
  scrollHint(thSheet);thShowSheet("끝낸 통독");
}
function thPaintSheet(){
  const id=thPid,p=tongProg(id),days=thPick[id]||p.def,k=tongCalc(id,days),run=tongAll.active.some(e=>e.pid===id),full=tongAll.active.length>=TONG_MAX;
  const cell=(t,v,cls="",sub)=>thDiv("",el("small",{textContent:t}),el("b",{className:cls,textContent:v}),...(sub?[el("small",{textContent:sub})]:[]));
  const pic=thDiv("th-pic",thImg(p));pic.style.background=p.bg;
  const chips=thDiv("th-opts",...p.opts.map(([d,t])=>{const b=thBtn(d===days?"on":"",()=>{thPick[id]=d;thPaintSheet();thSheet.querySelector(".th-opts .on").focus({preventScroll:true})},t);b.setAttribute("aria-pressed",String(d===days));return b}));
  const go=thBtn("th-start",()=>{
    if(!tongBegin(id,days))return;
    tongSheetClose();thPaint();thSay(`${p.title}${thJosa(p.title)} 시작했어요. 맨 위 현재 나의 통독에 놓았어요.`);th.scrollTo({top:0,behavior:calm.matches?"auto":"smooth"});
  },run?"지금 읽고 있는 통독이에요":full?"두 개까지 함께할 수 있어요":"이 통독 시작하기");go.disabled=run||full;
  thSheet.replaceChildren(
    thDiv("th-grab",el("i"),thDiv("th-sh",pic,thDiv("",el("small",{textContent:p.kick}),el("h3",{textContent:p.title}),el("p",{textContent:p.range})))),
    el("p",{className:"th-desc",textContent:p.desc}),thDiv("th-days",el("small",{textContent:"기간"}),chips),
    thDiv("th-calc",cell("1회 분량",k.perDay,"gold"),cell("1회에 걸리는 시간",`약 ${k.eye}분`,"",`소리 내어 읽으면 약 ${k.loud}분`),cell("끝나는 날(하루 1회)",k.end,"s"),cell("황금포도",k.grapes,"s gold")),
    go,...(full&&!run?[el("p",{className:"th-why",textContent:"지금 두 개를 읽고 있어요. 하나를 마치면 새로 시작할 수 있어요."})]:[]));
  scrollHint(thSheet);
}
const thJosa=t=>(t.charCodeAt(t.length-1)-0xAC00)%28?"을":"를";
function tongSheetClose(){   // 닫은 게 있으면 true
  if(!thShade.classList.contains("on"))return false;
  thShade.classList.remove("on");thShade.inert=true;thSheet.style.transform="";if(kbOn)thFrom?.focus?.({preventScroll:true});return true;
}
thShade.append(thBtn("th-out",tongSheetClose),thSheet);thShade.firstChild.setAttribute("aria-label","닫기");thShade.inert=true;
{let y0=null,x0=0,dy=0,t0=0;   // 아래로 밀어 닫기: 창이 맨 위까지 올라와 있을 때만(내용이 길면 스크롤이 먼저)
 thSheet.addEventListener("touchstart",e=>{y0=e.touches.length===1&&(thSheet.scrollTop<=0||e.target.closest(".th-grab"))?e.touches[0].clientY:null;x0=e.touches[0].clientX;dy=0;t0=Date.now()},{passive:true});
 thSheet.addEventListener("touchmove",e=>{
   if(y0===null)return;const d=e.touches[0].clientY-y0;
   if(!dy&&(d<8||Math.abs(e.touches[0].clientX-x0)>d)){if(d<-8)y0=null;return}
   e.preventDefault();dy=Math.max(1,d);thSheet.style.transition="none";thSheet.style.transform=`translateY(${dy}px)`;
 },{passive:false});
 const up=()=>{if(y0===null)return;y0=null;thSheet.style.transition="";if(dy>90||dy>30&&dy/(Date.now()-t0)>.5)tongSheetClose();else thSheet.style.transform=""};
 thSheet.addEventListener("touchend",up);thSheet.addEventListener("touchcancel",up);}

/* ── 열고 닫기 ── */
const tongHomeOn=()=>th.classList.contains("on");
function tongHome(){
  if(tfMode!=="man")tfSetMode("man");tfEarForget();   // 자동넘김·읽어주기·음성인식은 멈춤
  tfPanel.close();thFlash.hidden=true;thPaint();th.classList.add("on");th.scrollTop=0;setThemeColor("#121a2b");clearTimeout(thCallT);thCallT=setTimeout(thCall,1200);
}
function tongHide(){th.classList.remove("on");tongSheetClose();applyLook()}
// [바로 읽기]: 다음에 읽을 장부터. 방금 읽던 장이면 보던 자리 그대로
async function tongOpen(e){
  const same=tongP===e&&tfKey===st.b+":"+st.c&&tongPos(st.b,st.c)===tongRead(e);
  tongP=e;grape.paint();
  if(!same){
    [st.b,st.c]=tongList(e.pid)[tongRead(e)];
    tfKey="";tongLast=false;tongOrb.quiet(st.b,st.c,tongLevel());tongOrb.level(tongLevel());   // 구슬은 조용히 이 통독 것으로(다른 통독 물이 부어지지 않게)
    $("#main").replaceChildren(el("p",{className:"note",textContent:"성경을 불러오는 중이에요…"}));
  }
  tongHide();if(!same)await go(st.b,st.c);
}
$("#th-go").onclick=tongHome;
function tongStart(){if(/[?&]board\b/.test(location.search)){[st.b,st.c]=TONG_NONE.at;render()}else tongHome()}   // 꾸미기판(design-board.html)은 읽기 화면으로 바로
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&tongHomeOn())thPaintCur()});   // 날짜가 바뀌었을 수 있음
