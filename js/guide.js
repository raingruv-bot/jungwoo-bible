/* 별성경 — js/guide.js : 사용법 안내(2027-01-03 제이쌤 A+B안). 일반읽기·통독모드가 같이 쓰는 파일. 모양은 css/guide.css
   A 오늘이 한 바퀴 gdTour(): 첫 인사를 끝까지 마치면 첫 화면에서 한 번. 어둡게 덮고 한 곳씩 밝혀 짚어 줌(첫 화면 = js/first.js가 있을 때만)
   B 금빛 점 gdDots() = 아직 안 눌러 본 아래 단추 위 / 첫 방문 안내 gdVisit(k) = 그 화면에 처음 들어갔을 때 아래에서 올라오는 창
   다시 보기 = 설정창의 '사용법 다시 보기'(gdRow), 첫 화면 오늘이 꾹(gdAsk)
   저장 "guide" = {tourDone: false면 아직 보여 줄 차례 · true면 끝, seen:[눌러 본 단추], tips:[본 첫 방문 안내], version}. 두 모드가 같은 것을 씀(TONG_KEYS에 넣지 않기)
   새 기능에 점을 더할 때: GD_DOTS에 단추 이름(data-go)을 더하고 GD_VER를 올리기 */
const GD_VER=1,GD_DOTS=["tong","read","recite","sched"];
const ONEUL_SRC="img/oneul/oneul.webp?v=1";   // 오늘이 그림(js/first.js도 이것을 씀). 바꾸면 sw.js의 ?v=도 같이
const gdNav=k=>()=>document.querySelector(`#hm .hm-nav [data-go=${k}]`);
// [밝힐 곳, 오늘이 말, 동그랗게?]. 밝힐 곳이 없으면(아직 통독을 안 골랐으면) 그 장은 건너뜀
const GD_TOUR=[
  [gdNav("read"),"가운데 <b>큰 원</b>을 누르면 성경이 바로 펼쳐져요. 읽던 곳에서 이어져요.",true],
  [()=>document.querySelector("#hm .hm-card:not(.invite)"),"여기가 <b>오늘 읽을 분량</b>이에요. 다 읽으면 말씀의 열매가 열려요."],
  [gdNav("tong"),"<b>성경통독</b>에서 읽을 계획을 고르거나 바꿀 수 있어요."],
  [gdNav("recite"),"<b>구절암송</b>은 마음에 담을 구절을 다섯 계단으로 외워요. 외운 구절은 밤하늘 별이 돼요."],
  [gdNav("sched"),"<b>일정관리</b>에 예배와 약속을 적어 두시면 제가 알려 드려요."],
  [()=>document.querySelector("#hm .hm-peek"),"다시 보고 싶으시면 <b>저를 꾹</b> 누르거나 설정의 ‘사용법 다시 보기’를 눌러 주세요!"]];
const GD_TIPS={
  read:"이 <b>구슬</b>을 누르면 다른 책\u2060·\u2060장으로 옮겨요. 글자를 <b>꾹</b> 누르면 형광펜을 칠할 수 있어요.",
  tong:"마음에 드는 통독을 하나 골라 보세요. <b>표지를 누르면</b> 며칠 동안 읽을지 고를 수 있어요.",
  recite:"<b>듣기 → 보며 읽기 → 빈칸 → 첫 글자 → 떠올리기</b>, 다섯 계단이에요. 한 계단씩 천천히 올라가요."};

/* ── 저장 ── */
const gdClean=o=>{o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};const a=x=>Array.isArray(x)?[...new Set(x.filter(k=>typeof k==="string"))]:[];return {...o,seen:a(o.seen),tips:a(o.tips)}};
const gdRead=()=>gdClean(load("guide",null)),gdSave=p=>stash("guide",{...gdRead(),...p,version:GD_VER});
function gdMerge(mine,file){const a=gdClean(mine),b=gdClean(file);return {...b,...a,tourDone:true,seen:[...new Set([...a.seen,...b.seen])],tips:[...new Set([...a.tips,...b.tips])]}}   // 복원(js/backup.js). 복원한 뒤엔 한 바퀴를 띄우지 않음

/* ── 화면 ── 모든 창보다 위에 덮음 */
const gd=el("div",{id:"gd"});gd.setAttribute("role","dialog");gd.setAttribute("aria-modal","true");document.body.append(gd);
gd.addEventListener("contextmenu",e=>e.preventDefault());
const gdOn=()=>gd.classList.contains("on"),gdBtn=(cls,t,fn)=>el("button",{type:"button",className:cls,textContent:t,onclick:fn});
const gdPic=cls=>el("img",{className:cls,src:ONEUL_SRC,alt:"",draggable:false});
let gdS=[],gdN=-1,gdKey="",gdAt=0;   // gdS = 이번에 짚을 곳들, gdN = 지금 장(0 = 묻기, -1 = 한 바퀴 아님), gdKey = 첫 방문 안내 이름
function gdShow(cls,label,...kids){gd.className="on "+cls;gd.setAttribute("aria-label",label);gd.replaceChildren(...kids);if(typeof kbOn!=="undefined"&&kbOn)gd.querySelector("button.go")?.focus({preventScroll:true})}
function gdHide(){gd.className="";gd.replaceChildren();gdN=-1;gdKey=""}

/* ── A. 오늘이 한 바퀴 ── */
function gdTour(){
  if(gdOn()||typeof hmOn!=="function")return;
  aiDlgNow?.close();if(setPanel.isOpen)setPanel.close();
  if(!hmOn()){raStop();hideHint();hmShow()}
  if(gdOn())return;   // hmShow가 이미 열었음(첫 인사 바로 뒤)
  tipHide();gdS=GD_TOUR.filter(s=>s[0]());gdDraw(0);
}
function gdDraw(n){
  gdN=n;gdAt=performance.now();
  if(!n)return gdShow("ask","사용법 둘러보기",gdPic("gd-big"),
    el("div",{className:"gd-say"},el("p",{},el("b",{textContent:callName()}),", 별성경을 한 바퀴 같이 둘러볼까요? ",el("b",{textContent:"1분"}),"이면 돼요.")),
    gdBtn("go","네, 둘러볼게요",()=>gdDraw(1)),gdBtn("gd-later","나중에 볼게요",gdEnd));
  const [get,html,round]=gdS[n-1],last=n===gdS.length,next=()=>last?gdEnd():gdDraw(n+1),t=get();
  let hole=gd.querySelector(".gd-hole");if(!hole)hole=el("div",{className:"gd-hole"});   // 같은 것을 옮겨 써야 미끄러지듯 감
  hole.onclick=()=>{if(performance.now()-gdAt>350)next()};hole.classList.toggle("round",!!round);   // 두 번 눌려 두 장이 넘어가지 않게
  const p=el("p",{innerHTML:html});p.setAttribute("aria-live","polite");
  const box=el("div",{className:"gd-box"},gdPic("gd-s"),el("div",{className:"gd-say"},p,el("div",{className:"gd-row"},el("span",{textContent:`${n} / ${gdS.length}`}),
    ...(n>1?[gdBtn("","이전",()=>gdDraw(n-1))]:[]),gdBtn("go",last?"다 봤어요":"다음",next))));
  const sc=document.querySelector("#hm .hm-in");if(sc?.contains(t)){sc.scrollTop=0;const r=t.getBoundingClientRect(),s=sc.getBoundingClientRect();if(r.bottom>s.bottom-40)sc.scrollTop=r.top-s.top-s.height/3}   // 아래에 숨어 있으면 보이게
  if(hole.isConnected){gd.querySelector(".gd-box")?.replaceWith(box);gd.className="on tour";if(typeof kbOn!=="undefined"&&kbOn)box.querySelector(".go").focus({preventScroll:true})}
  else gdShow("tour","사용법 둘러보기",hole,box,gdBtn("gd-skip","건너뛰기",gdEnd));
  gdPlace();
}
// 밝힌 곳과 말풍선 자리. 화면 크기·글꼴이 바뀌거나 첫 화면을 다시 그리면 또 부름
function gdPlace(){
  if(gdN<1)return;const t=gdS[gdN-1][0](),hole=gd.querySelector(".gd-hole"),box=gd.querySelector(".gd-box");if(!t||!hole||!box)return;
  const r=t.getBoundingClientRect(),W=innerWidth,H=innerHeight,p=6,g=14,l=Math.max(3,r.left-p),rt=Math.min(W-3,r.right+p),tp=Math.max(3,r.top-p),b=Math.min(H-3,r.bottom+p);
  Object.assign(hole.style,{left:l+"px",top:tp+"px",width:rt-l+"px",height:b-tp+"px"});
  box.style.maxHeight="";const TOP=60,up=tp-g-TOP,down=H-8-b-g,above=up>=down,room=Math.max(above?up:down,120);   // 넓은 쪽으로. 맨 위 60px = [건너뛰기] 자리
  box.style.maxHeight=room+"px";const h=box.offsetHeight;box.style.top=(above?tp-g-h:b+g)+"px";
  box.classList.toggle("above",above);const s=box.querySelector(".gd-say").getBoundingClientRect();box.style.setProperty("--tail",Math.max(20,Math.min(s.width-20,(l+rt)/2-s.left))+"px");
}
function gdEnd(){gdHide();gdSave({tourDone:true});toast("언제든 설정에서 다시 볼 수 있어요",3000);tipSoon()}   // 다음 차례 = 주일 말풍선
addEventListener("resize",gdPlace);document.fonts?.addEventListener?.("loadingdone",gdPlace);

/* ── B. 금빛 점 · 첫 방문 안내 ── */
function gdDots(){
  const seen=gdRead().seen;
  for(const k of GD_DOTS){const b=gdNav(k)();if(!b)continue;const d=b.querySelector(".gd-dot"),on=!seen.includes(k);if(on&&!d)b.append(el("i",{className:"gd-dot"}));else if(!on)d?.remove()}
}
function gdSee(k){const s=gdRead().seen;if(GD_DOTS.includes(k)&&!s.includes(k)){gdSave({seen:[...s,k]});gdDots()}}
function gdVisit(k){   // 띄웠으면 true
  if(gdOn()||!GD_TIPS[k]||gdRead().tips.includes(k))return false;
  gdKey=k;gdShow("visit","처음 안내",el("div",{className:"gd-sheet"},el("div",{className:"gd-in"},gdPic("gd-m"),el("p",{innerHTML:GD_TIPS[k]})),el("div",{className:"gd-row"},el("small",{textContent:"이 안내는 한 번만 나와요"}),gdBtn("go","알겠어요",gdGot))));
  return true;
}
function gdGot(){const k=gdKey,o=gdRead();gdHide();gdSave({tips:[...new Set([...o.tips,k])],seen:[...new Set([...o.seen,k])]})}

/* ── 다시 보기 ── */
function gdReset(){aiDlgNow?.close();gdSave({seen:[],tips:[]});gdDots();toast("다시 켜 두었어요")}
const gdTwo=()=>[gdBtn("","한 바퀴 둘러보기",gdTour),gdBtn("","금빛 점 다시 켜기",gdReset)];
const gdRow=()=>el("div",{className:"sp-lang gd-set"},el("b",{textContent:"사용법 다시 보기"}),...gdTwo());
function gdAsk(){const d=aiDlg("사용법 다시 보기",null);d.set(el("div",{className:"gd-two"},...gdTwo()));document.querySelector(".ai-dlg").classList.add("ol-dlg")}

/* ── 폰 ◁·Esc ── 닫은 게 있으면 true(js·tong/js main.js popstate 맨 앞): 첫 방문 안내 닫기 / 한 바퀴는 앞 장으로, 첫 장이면 그만 보기 */
function gdBack(){
  if(!gdOn())return false;
  if(gdKey)gdGot();else if(gdN>1)gdDraw(gdN-1);else gdEnd();
  return true;
}
addEventListener("keydown",e=>{   // 밑에 깔린 화면이 키를 받지 않게. Tab·Enter는 창 안에서 그대로
  if(!gdOn()||e.key==="Tab"||e.key==="Enter"||e.key===" ")return;
  e.stopImmediatePropagation();if(e.key==="Escape"){e.preventDefault();gdBack()}
},true);
