/* 정우의 성경 — js/read.js : 읽기 화면: 본문 그리기, 절 고르기(누르기·끌기), 장 넘기기, 두 손가락 확대
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 읽기 화면 ───── */
function paintRow(row,v){
  const d=info(id(st.b,st.c,v));
  row.classList.toggle("sel",sel.has(v));
  row.classList.toggle("kept",isKept(d));
  row.style.backgroundColor=hasColor(d)?`var(--h${d.color})`:"";
  row.style.setProperty("--hline",hasColor(d)?`var(--l${d.color})`:"transparent");   // 어두운 화면만 왼쪽 색 줄(밝은 화면 --l = 투명)
  row.setAttribute("aria-pressed",sel.has(v));
  const box=row.lastChild;
  box.querySelectorAll(".memo").forEach(x=>x.remove());
  const m=d?.memo,p=box.querySelector("p");   // 메모는 맨 위 구절(기준역본) 바로 밑에
  if(m&&p)p.after(...MKEY.filter(k=>m[k]).map(k=>el("button",{className:"memo m"+MKEY.indexOf(k),textContent:m[k]})));
}
function paintBar(){
  const bar=$("#bar");
  bar.hidden=tab!=="read"||!sel.size||!!selectionDrag;
  $("#count").textContent="선택 - 총 "+sel.size+" 절";
  $("#memo").disabled=sel.size!==1;
  const colors=[...sel].map(v=>{const d=info(id(st.b,st.c,v));return hasColor(d)?d.color:null});
  const distinct=[...new Set(colors)],swatch=$("#highlight-color"),button=$("#highlight");
  const mixed=distinct.length>1;
  const hasSelectionColor=colors.length>0&&colors[0]!==null;
  const hasHighlighted=colors.some(color=>color!==null);
  button.classList.toggle("has-color",hasHighlighted);
  // 흰 버튼 위 색 상자: 늘 또렷한 색(--s), 칠 안 된 부분은 흰색 → 어두운 화면에서도 "가"가 잘 보여요
  swatch.style.backgroundColor=!mixed&&hasSelectionColor?`var(--s${colors[0]})`:"#fff";
  swatch.style.backgroundImage=mixed
    ?`linear-gradient(135deg,${distinct.map((color,i)=>`${color===null?"#fff":`var(--s${color})`} ${i*100/distinct.length}% ${(i+1)*100/distinct.length}%`).join(",")})`
    :"none";
  const label=mixed?"여러 형광펜 색":hasSelectionColor?COLORS[colors[0]][1]+" 형광펜":"형광펜 색 선택";
  button.title=label;button.setAttribute("aria-label",label);
  if(sel.size)rcBar();   // [암송에 담기](js/recite.js)
  if(sel.size||tab!=="read")hideHint();
  positionSelectionBar();
}
/* 선택 막대가 다음 절 첫 줄을 가리지 않게, 막대가 붙은 절 아래에 막대 높이만큼 빈자리를 둬요(2026-12-17).
   빈자리가 다른 절로 옮겨 갈 때는 그 절이 화면에서 튀지 않게 스크롤을 맞춰요 */
let barGapRow=null;
function setBarGap(row,h){
  if(row&&barGapRow===row&&row.style.marginBottom===h+"px")return;
  const anchor=row||barGapRow,t0=anchor?.isConnected?anchor.getBoundingClientRect().top:null;
  if(barGapRow?.isConnected)barGapRow.style.marginBottom="";
  barGapRow=row;if(row)row.style.marginBottom=h+"px";
  if(t0!==null&&anchor.isConnected){const d=anchor.getBoundingClientRect().top-t0;if(Math.abs(d)>.5)window.scrollBy(0,d)}
}
const rowBoxBottom=row=>row.getBoundingClientRect().bottom;   // 빈자리는 margin이라 글자 상자 밑 = 상자 bottom
// 스크롤할 때 막대가 빈자리를 따라가요. 헤더 아래 ~ 아래 탭 위에서는 멈춤
function placeSelectionBar(){
  const bar=$("#bar");if(bar.hidden||!barGapRow?.isConnected)return;
  const height=bar.getBoundingClientRect().height,navTop=$("nav").getBoundingClientRect().top,headBottom=$("header").getBoundingClientRect().bottom;
  const top=Math.max(headBottom+8,Math.min(rowBoxBottom(barGapRow)+8,navTop-8-height));
  bar.style.top=`${Math.max(0,top)}px`;
}
window.addEventListener("scroll",placeSelectionBar,{passive:true});
function positionSelectionBar(){
  const bar=$("#bar");
  if(bar.hidden){bar.style.removeProperty("top");bar.style.removeProperty("bottom");setBarGap(null);return}
  const selected=[...sel],verse=selected[selected.length-1];
  const row=$(`#main .v[data-verse="${verse}"]`);
  if(!row)return;
  bar.style.bottom="auto";bar.style.top="0px";
  const height=bar.getBoundingClientRect().height,navTop=$("nav").getBoundingClientRect().top;
  setBarGap(row,Math.ceil(height+12));
  let top=rowBoxBottom(row)+8;
  const overflow=top+height-(navTop-8);
  // 긴 절: 화면을 올리되 선택한 첫 구절의 맨 윗줄(한글 첫머리)이 위 상자 밑에 보이는 데까지만.
  // 그래도 자리가 모자라면 팝업이 구절 아랫부분 위에 겹쳐 떠요(2026-12-16)
  const first=$(`#main .v[data-verse="${Math.min(...selected)}"]`)||row;
  const room=first.getBoundingClientRect().top-($("header").getBoundingClientRect().bottom+8);
  const lift=Math.min(overflow,Math.max(0,room));
  if(lift>0){window.scrollBy(0,lift);top=rowBoxBottom(row)+8}
  top=Math.min(top,navTop-8-height);
  top=Math.max(top,$("header").getBoundingClientRect().bottom+8);   // 헤더와 아래 탭 사이
  bar.style.top=`${Math.max(0,top)}px`;
}
function paintHead(){
  const {b,c}=st;
  const title=$("#title");title.textContent="";
  title.append(bookLabel(b));
  $("#chapter-number").textContent=String(c+1);
  $("#chapter-unit").textContent=unit(b);
  $("#chapter").setAttribute("aria-label",`${c+1}${unit(b)} 선택`);
  $("#prev").setAttribute("aria-label",`이전 ${unit(b)}`);
  $("#next").setAttribute("aria-label",`다음 ${unit(b)}`);
  $("#book-prev").disabled=b===0;
  $("#book-next").disabled=b===65;
  $("#ribbons").textContent="";$("#ribbons").append(...chapterColors(b,c).map(dot));
  $("#prev").disabled=!nextPlace(-1);
  $("#next").disabled=!nextPlace(1);
  fitHead();
}
/* 책 이름·장 번호는 가능한 한 크게, 칸을 넘칠 것 같으면 줄바꿈 없이 글자만 줄여요 */
function shrinkToFit(node,max,min,room,widthOf){
  node.style.fontSize=max+"px";
  let size=max;
  while(size>min&&widthOf()>room){size=Math.round((size-.5)*10)/10;node.style.fontSize=size+"px"}
}
function fitHead(){
  const chapter=$("#chapter"),box=$("#chapter-title"),where=$("#where");
  if(chapter&&chapter.clientWidth){
    const num=$("#chapter-number"),unitNode=$("#chapter-unit");
    shrinkToFit(box,26,12,chapter.clientWidth-8,()=>num.getBoundingClientRect().width+unitNode.getBoundingClientRect().width);
  }
  if(where&&where.clientWidth){
    const room=where.clientWidth-8;
    const ko=where.querySelector(".book-ko"),en=where.querySelector(".book-en");
    if(ko)shrinkToFit(ko,20,9,room,()=>ko.getBoundingClientRect().width);
    if(en)shrinkToFit(en,11,6,room,()=>en.getBoundingClientRect().width);
  }
}
window.addEventListener("resize",fitHead);
document.fonts?.ready.then(fitHead);
document.fonts?.addEventListener?.("loadingdone",fitHead);
function refresh(){
  paintHead();
  if(tab==="read")$$("#main .v").forEach(paintRow);else renderNotes();
}

function bindRow(row,v){
  let timer,x,y,long=false;
  const cancel=()=>clearTimeout(timer);
  row.dataset.verse=v;
  row.onpointerdown=e=>{
    if(e.button>0||selectionDrag)return;
    long=false;x=e.clientX;y=e.clientY;
    timer=setTimeout(()=>{
      long=true;
      if(tab!=="read"||turning||touchCount>1||hintTap||setPanel.shutTap)return;   // 두 손가락(확대·축소)이거나 안내·설정창을 닫은 터치면 선택하지 않아요
      // 그 손가락이 아직 닿아 있고 혼자일 때만(이미 뗀 손가락으로 시작하면 끝 신호가 안 와서 스크롤이 영영 막혔음, 2026-12-16)
      if(e.pointerType!=="mouse"&&(!downPointers.has(e.pointerId)||downPointers.size>1))return;
      navigator.vibrate?.(20);
      selectionDrag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,lastSeenVerse:v};
      if(!sel.has(v)){sel.add(v);paintRow(row,v)}
      paintBar();
      selectionDrag.timer=setInterval(tickDragSelection,DRAG_SCROLL_INTERVAL);
    },500);
  };
  row.onpointermove=e=>{if(!selectionDrag&&Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};
  row.onpointerup=row.onpointercancel=row.onpointerleave=cancel;
  row.oncontextmenu=e=>{e.preventDefault()};
  const pick=()=>{sel.has(v)?sel.delete(v):sel.add(v);paintRow(row,v);paintBar()};
  row.onclick=e=>{
    if(long){long=false;return}if(Date.now()-swipedAt<400||hintTap||setPanel.shutTap)return;
    if(e.target.closest?.("button.memo")&&tab==="read"){openMemo(st.b,st.c,v);return}   // 메모 글씨를 누르면 그 메모가 바로 열려요
    pick()};
  row.onkeydown=e=>{if(e.target!==row)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}};
}
function verseAtPoint(x,y){
  const row=document.elementFromPoint(x,y)?.closest("#main .v");
  return row?Number(row.dataset.verse):null;
}
function selectDraggedVerse(v){
  if(sel.has(v))return;
  sel.add(v);
  const row=$(`#main .v[data-verse="${v}"]`);
  if(row)paintRow(row,v);
}
function selectDragPath(v){
  if(!selectionDrag||!Number.isInteger(v)||v===selectionDrag.lastSeenVerse)return;
  const drag=selectionDrag,step=Math.sign(v-drag.lastSeenVerse);
  for(let next=drag.lastSeenVerse+step;step>0?next<=v:next>=v;next+=step){
    selectDraggedVerse(next);
  }
  drag.lastSeenVerse=v;
}
function tickDragSelection(){
  const drag=selectionDrag;
  if(!drag)return;
  if(drag.moved){
    const top=$("header").getBoundingClientRect().bottom+48;
    const bottom=$("nav").getBoundingClientRect().top-48;
    if(drag.y<top)window.scrollBy(0,-DRAG_SCROLL_STEP);
    else if(drag.y>bottom)window.scrollBy(0,DRAG_SCROLL_STEP);
  }
  selectDragPath(verseAtPoint(drag.x,drag.y));
}
function finishDragSelection(e,includeCurrent=true){
  if(!selectionDrag||selectionDrag.pointerId!==e.pointerId)return;
  const drag=selectionDrag;
  drag.x=e.clientX;drag.y=e.clientY;
  if(includeCurrent)selectDragPath(verseAtPoint(e.clientX,e.clientY));
  clearInterval(drag.timer);
  selectionDrag=null;swipedAt=Date.now();paintBar();
}
document.addEventListener("pointermove",e=>{
  const drag=selectionDrag;
  if(!drag||drag.pointerId!==e.pointerId)return;
  if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>8)drag.moved=true;
  drag.x=e.clientX;drag.y=e.clientY;
  e.preventDefault();
  selectDragPath(verseAtPoint(drag.x,drag.y));
},{passive:false});
document.addEventListener("pointerup",e=>finishDragSelection(e));
document.addEventListener("pointercancel",e=>finishDragSelection(e,false));
document.addEventListener("touchmove",e=>{if(selectionDrag)e.preventDefault()},{passive:false});
/* 끌기 선택 안전장치: 지금 닿아 있는 손가락을 기억하고, 두 번째 손가락이 닿거나 손가락이 다 떨어지면
   남아 있는 끌기 선택 상태를 정리해요(남아 있으면 팝업이 숨고 스크롤이 계속 막혀요) */
const downPointers=new Set();
document.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")downPointers.add(e.pointerId)},true);
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,e=>downPointers.delete(e.pointerId),true));
function stopDragSelection(){const d=selectionDrag;if(!d)return;clearInterval(d.timer);selectionDrag=null;swipedAt=Date.now();paintBar()}
document.addEventListener("touchstart",e=>{if(e.touches.length>1)stopDragSelection()},{capture:true,passive:true});
["touchend","touchcancel"].forEach(t=>document.addEventListener(t,e=>{if(!e.touches.length){downPointers.clear();setTimeout(()=>{if(!touchCount)stopDragSelection()},0)}},{capture:true,passive:true}));

let readKey="";   // 지금 화면에 그려진 장("책:장") — 장이 바뀌는 중인지 구슬이 봐요(js/top.js)
async function render(focusVerse){
  stash("pos",st);
  applyLook();
  if(tab!=="notes")scrollHint(document.scrollingElement,{head:$("header"),down:false});   // 더있어요 신호: 위로 숨으면 헤더 선 밑 그림자(마이노트는 notes.js에서 머리를 바꿔 달아요)
  $$("[data-tab]").forEach(x=>x.classList.toggle("on",x.dataset.tab===tab));
  paintReadBtn();   // [카드로 읽기]/[성경 읽기]/[성경 계속 읽기] (js/nav.js)
  paintLang();   // [한글|Eng] 버튼·자동넘김 버튼(js/readauto.js)
  $("header").hidden=tab!=="read";
  paintBar();
  if(tab==="notes")return renderNotes();
  const now=()=>st.b+":"+st.c+":"+langs(),want=now();
  try{await Promise.all(["ko",...langs()].map(l=>book(l,st.b)))}catch{return fail()}
  if(tab!=="read"||want!==now())return;
  const {b,c}=st;
  paintHead();
  const main=$("#main");main.textContent="";readKey=b+":"+c;
  main.append(el("h1",{textContent:verTitle(st.ver,b,c),lang:langOf(st.ver)}));
  for(let v=0;v<verseCount(b,c);v++){
    const box=el("div");
    langs().forEach((l,i)=>box.append(verPara(l,b,c,v,i>0)));
    const row=el("div",{className:"v"+(st.ver2?" pair":""),tabIndex:0},el("span",{className:"n"+(v+1>=100?" n3":""),textContent:v+1}),box);
    row.setAttribute("role","button");
    bindRow(row,v);paintRow(row,v);
    main.append(row);
  }
  // 장 맨 아래(2026-12-17): ESV 링크는 빼고 오른쪽에 [다음 장으로 ›]만. 출처는 보이는 역본마다 한 줄씩
  const nx=el("button",{className:"next-ch",textContent:"다음 장으로 ›",disabled:$("#next").disabled,onclick:()=>step(1)});
  main.append(el("div",{className:"foot"},nx),el("p",{className:"note"},...langs().flatMap((l,i)=>[i?el("br"):"",`${LANG_INFO[langOf(l)].name}: ${VER[l].name}`])));
  paintFindMarks();   // 검색에서 왔으면 찾은 낱말에 연한 형광 표시
  if(focusVerse!==undefined)main.querySelectorAll(".v")[focusVerse]?.scrollIntoView({block:"center"});
}
function fail(){
  const m=$("#main");m.textContent="";
  m.append(el("p",{textContent:"성경 본문을 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요."}),el("button",{textContent:"다시 불러오기",onclick:()=>render()}));
}
function go(b,c,v,marks){hmOff();tab="read";st.b=b;st.c=c;sel=new Set();window.scrollTo(0,0);return render(v).then(()=>{
  if(marks?.length){markRanges(marks);return}   // 여러 절·범위: 이어진 절끼리 큰 테두리 하나씩(2026-12-17)
  if(v!==undefined){const r=$$("#main .v")[v];if(r?.animate)r.animate([{boxShadow:"0 0 0 3px var(--accent)"},{boxShadow:"0 0 0 3px transparent"}],{duration:2200})}})}
// [[첫 절, 끝 절], …]마다 그 절들을 한꺼번에 두르는 테두리를 잠깐 그렸다가 천천히 지워요
function markRanges(marks){
  const rows=$$("#main .v");
  for(const [a,z] of marks){
    const ra=rows[a]?.getBoundingClientRect(),rz=rows[z]?.getBoundingClientRect();if(!ra||!rz)continue;
    const box=el("div",{className:"range-mark",style:`left:${ra.left+scrollX-4}px;top:${ra.top+scrollY-4}px;width:${ra.width+8}px;height:${rz.bottom-ra.top+8}px`});
    document.body.append(box);
    const done=()=>box.parentNode&&box.parentNode.removeChild(box);
    box.animate([{opacity:1},{opacity:1,offset:.45},{opacity:0}],{duration:3200,easing:"ease-out",fill:"forwards"}).finished.then(done,done);
  }
}
function nextPlace(d){
  let {b,c}=st;c+=d;
  if(c<0){if(!b)return null;b--;c=chCount(b)-1}
  else if(c>=chCount(b)){if(b===65)return null;b++;c=0}
  return [b,c];
}
function step(d){return turn(d)}
/* 장 넘김 자리 기억(2026-12-20 제이쌤): 실수로 넘겼거나 '아차, 덜 읽었지' 하고 돌아갈 때를 위해
   장을 넘기기 직전 읽던 자리(절 + 헤더 밑 높이)를 최근 CH_MEMO_MAX장까지 기억 → 이전/다음 장 넘김으로 다시 오면 그 자리로.
   알림은 안 띄움(제이쌤: 불필요). 맨 처음(스크롤 전 첫 절)에서 넘겼으면 기억 안 함(있던 것도 지움). 읽기 화면·카드가 같이 써요(카드는 절만). 자동넘김으로 넘어간 장은 늘 처음부터 */
const CH_MEMO_MAX=4,chMemo=new Map();   // 4장(2026-12-20 제이쌤, 6 → 4)   // "책:장" → {v, off}
function chKeep(b,c,spot){
  const k=b+":"+c;chMemo.delete(k);if(!spot)return;
  chMemo.set(k,spot);while(chMemo.size>CH_MEMO_MAX)chMemo.delete(chMemo.keys().next().value);
}
const chRecall=(b,c)=>chMemo.get(b+":"+c);
// 읽기 화면 지금 자리: 헤더 밑으로 24px 넘게 보이는 첫 절과 그 높이. 맨 위(스크롤 전)면 null
function readSpot(){
  if(tab!=="read"||scrollY<=8)return null;
  const hb=$("header").getBoundingClientRect().bottom,r=$$("#main .v").find(x=>x.getBoundingClientRect().bottom>hb+24);
  return r?{v:+r.dataset.verse,off:r.getBoundingClientRect().top-hb}:null;
}
function readRestore(s){
  const row=s&&$(`#main .v[data-verse="${s.v}"]`);if(!row)return false;
  const hb=$("header").getBoundingClientRect().bottom;window.scrollBy(0,row.getBoundingClientRect().top-(hb+(s.off??8)));
  return true;
}
function stepBook(d){
  const b=st.b+d;
  if(b<0||b>=KO.length)return;
  return go(b,0);
}

/* 읽기 화면: 손가락을 따라 움직이다가 넘어가는 장 넘김 */
let swipedAt=0,turning=false;
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const waitFor=a=>a.finished.catch(()=>{});
const clearFx=m=>{m.getAnimations().forEach(a=>a.cancel());m.style.transform=m.style.opacity=m.style.transformOrigin=m.style.filter=""};
function dragStyle(m,dx){
  const fade=String(Math.max(.4,1-Math.abs(dx)/450));
  if(st.fx==="cover"){m.style.transform=`translateX(${dx*.25}px)`;m.style.filter=`brightness(${Math.max(.75,1-Math.abs(dx)/900)})`}   // 겹쳐 덮기: 살짝 밀리며 어두워짐
  else{m.style.transform=`translateX(${dx*.55}px)`;m.style.opacity=fade}
}
/* 겹쳐 덮기: 지금 장을 사진처럼 복사해 두고(ghost), 다음 장은 오른쪽에서 종이처럼 위로 덮어요.
   이전 장으로 갈 때는 반대로 지금 장이 오른쪽으로 걷히며 아래 장이 드러나요 */
async function coverTurn(m,d,goNext){
  const r=m.getBoundingClientRect();
  // 복사본은 #main 스타일을 그대로 받게 id도 같이 복사돼요(body 맨 뒤에 붙어서 $("#main")은 여전히 진짜를 가리켜요)
  const wrap=m.cloneNode(true);wrap.setAttribute("aria-hidden","true");
  wrap.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0;pointer-events:none;background:var(--bg);min-height:${innerHeight}px;transform:${m.style.transform||"none"};filter:${m.style.filter||"none"}`;
  wrap.style.zIndex=d>0?"1":"3";
  document.body.append(wrap);
  clearFx(m);
  await goNext();
  Object.assign(m.style,{position:"relative",zIndex:"2",background:"var(--bg)",minHeight:innerHeight+"px"});
  document.documentElement.style.overflowX=document.body.style.overflowX="clip";   // 오른쪽에서 들어오는 동안 화면이 넓어져(축소돼) 아래 탭이 밀리지 않게
  const shadow="-10px 0 24px rgba(0,0,0,.28)",ease="cubic-bezier(.2,.8,.2,1)",dur=340;
  let a,b;
  if(d>0){   // 다음 장: 새 장이 위로 덮음, 지금 장은 뒤로 살짝 밀리며 어두워짐
    a=m.animate([{transform:"translateX(100%)",boxShadow:shadow},{transform:"none",boxShadow:shadow}],{duration:dur,easing:ease});
    b=wrap.animate([{},{transform:"translateX(-25%)",filter:"brightness(.6)"}],{duration:dur,easing:ease,fill:"forwards"});
  }else{     // 이전 장: 지금 장이 오른쪽으로 걷히고, 아래 장이 밝아지며 제자리로
    b=wrap.animate([{boxShadow:shadow},{transform:"translateX(100%)",boxShadow:shadow}],{duration:dur,easing:ease,fill:"forwards"});
    a=m.animate([{transform:"translateX(-25%)",filter:"brightness(.6)"},{transform:"none",filter:"none"}],{duration:dur,easing:ease});
  }
  await Promise.all([waitFor(a),waitFor(b)]);
  wrap.remove();document.documentElement.style.overflowX=document.body.style.overflowX="";
  ["position","zIndex","background","minHeight"].forEach(k=>m.style[k]="");
}
async function springBack(m){await waitFor(m.animate([{transform:"none",opacity:1}],{duration:200,easing:"ease-out",fill:"forwards"}));clearFx(m)}
async function turn(d,fresh=false){   // fresh = 자동넘김(늘 첫 절부터, 기억한 자리로 안 감)
  const p=nextPlace(d),m=$("#main");
  if(!p||turning){clearFx(m);return}
  turning=true;
  chKeep(st.b,st.c,readSpot());
  topTurn(p,d);   // 끝까지 읽고 다음 장이면 구슬 붓기를 장 넘김과 한꺼번에(js/top.js)
  const goP=async()=>{await go(...p);const s=!fresh&&chRecall(...p);if(s)readRestore(s)};
  try{
    navigator.vibrate?.(8);
    if(!calm.matches&&st.fx==="cover"){await coverTurn(m,d,goP);return}
    if(!calm.matches){
      // 밀기 중엔 장이 화면 옆으로 나가 폰이 화면을 넓게 잡아(축소) 위에 뜬 설정 창까지 폭이 출렁였음(2026-12-22 제이쌤) → 겹쳐 덮기처럼 옆을 잘라요
      document.documentElement.style.overflowX=document.body.style.overflowX="clip";
      await waitFor(m.animate([{transform:`translateX(${d>0?-70:70}%)`,opacity:0}],{duration:200,easing:"ease-in",fill:"forwards"}));
    }
    await goP();
    if(!calm.matches){
      const a=m.animate([{transform:`translateX(${d>0?55:-55}%)`,opacity:0},{transform:"none",opacity:1}],{duration:280,easing:"cubic-bezier(.2,.8,.2,1)"});
      m.getAnimations().forEach(x=>{if(x!==a)x.cancel()});m.style.transform=m.style.opacity="";
      await waitFor(a);
    }
  }finally{clearFx(m);turning=false;topSoon();document.documentElement.style.overflowX=document.body.style.overflowX=""}
}
/* 읽기 화면 두 손가락 확대·축소: 한글·메모·영어가 같은 비율로 천천히.
   오동작을 줄이려고 두 손가락이 PINCH_DELAY 동안 닿아 있어야 시작해요(기다리는 동안은 스크롤·선택·넘기기 안 함).
   손가락 벌린 비율^PINCH_SLOW 만큼 커지고(2배 벌리면 약 1.46배), 화면은 부드럽게 따라가요(PINCH_EASE).
   두 손가락 사이에 있던 구절이 제자리에 머물게 스크롤을 맞추고, 손을 떼면 1pt 단위로 저장해요 */
const PINCH_DELAY=300,PINCH_SLOW=.55,PINCH_EASE=.22,PINCH_DEAD=.04;
let touchCount=0;   // 지금 화면에 닿은 손가락 수(길게 누르기 선택이 두 손가락일 때 안 걸리게)
document.addEventListener("touchstart",e=>{touchCount=e.touches.length},{capture:true,passive:true});
document.addEventListener("touchend",e=>{touchCount=e.touches.length},{capture:true,passive:true});
document.addEventListener("touchcancel",e=>{touchCount=e.touches.length},{capture:true,passive:true});
function readPinch(node){
  let p=null,raf=0;
  const badge=el("div",{className:"pinch-badge"});document.body.append(badge);
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  const midY=t=>(t[0].clientY+t[1].clientY)/2;
  const keys=["kpt","ept","mpt"],vars={kpt:"--size",ept:"--esize",mpt:"--msize"};
  const clamp=(k,v)=>Math.max(SIZES[k][0],Math.min(SIZES[k][1],v));
  const setVars=cur=>keys.forEach(k=>document.documentElement.style.setProperty(vars[k],(cur[k]*PT).toFixed(2)+"px"));
  const anchor=()=>{   // 두 손가락 가운데에 있던 구절이 같은 높이에 머물게
    if(!p.row?.isConnected)return;
    const r=p.row.getBoundingClientRect(),want=p.y-p.ratio*r.height;
    if(Math.abs(r.top-want)>.5)window.scrollBy(0,r.top-want);
  };
  const frame=()=>{
    raf=0;if(!p?.on)return;
    let moving=false;
    keys.forEach(k=>{const d=p.target[k]-p.cur[k];if(Math.abs(d)>.01){p.cur[k]+=d*PINCH_EASE;moving=true}else p.cur[k]=p.target[k]});
    setVars(p.cur);anchor();
    badge.textContent=`${Math.round(p.cur.kpt)}pt`;
    if(moving)raf=requestAnimationFrame(frame);
  };
  const start=e=>{
    const t=e.touches,y=midY(t),row=document.elementFromPoint(innerWidth/2,y)?.closest("#main .v");
    const r=row?.getBoundingClientRect();
    p={on:false,t0:Date.now(),y,row,ratio:r&&r.height?(y-r.top)/r.height:0,base:{kpt:st.kpt,ept:st.ept,mpt:st.mpt}};
    p.cur={...p.base};p.target={...p.base};
  };
  node.addEventListener("touchstart",e=>{
    if(e.touches.length!==2||tab!=="read"||turning){if(e.touches.length>2)p=null;return}
    start(e);swipedAt=Date.now();
  },{passive:true});
  node.addEventListener("touchmove",e=>{
    if(!p||e.touches.length!==2)return;
    if(e.cancelable)e.preventDefault();   // 두 손가락일 때는 화면이 스크롤되지 않게
    swipedAt=Date.now();
    if(!p.on){
      if(Date.now()-p.t0<PINCH_DELAY)return;   // 아직 기다리는 중
      p.on=true;p.d0=dist(e.touches);          // 지금 손가락 간격을 기준으로 시작(갑자기 튀지 않게)
      badge.textContent=`${st.kpt}pt`;badge.classList.add("show");
    }
    const ratio=dist(e.touches)/p.d0;
    if(Math.abs(ratio-1)<PINCH_DEAD&&!p.moved)return;   // 아주 조금 움직인 건 무시
    p.moved=true;
    const f=Math.pow(ratio,PINCH_SLOW);
    const k=clamp("kpt",p.base.kpt*f);   // 한글을 기준으로, 영어·메모는 기억해 둔 비율대로(각자 범위 안에서)
    p.target={kpt:k,ept:clamp("ept",k*st.pr.e),mpt:clamp("mpt",k*st.pr.m)};
    if(!raf)raf=requestAnimationFrame(frame);
  },{passive:false});
  const end=e=>{
    if(!p||e.touches.length===2)return;
    const z=p;p=null;cancelAnimationFrame(raf);raf=0;swipedAt=Date.now();
    setTimeout(()=>badge.classList.remove("show"),500);
    if(!z.on||!z.moved)return;
    keys.forEach(k=>st[k]=Math.round(clamp(k,z.target[k])));
    stash("pos",st);applyLook();
    p={...z,on:true};anchor();p=null;   // 1pt로 반올림한 뒤에도 같은 구절이 제자리에
    badge.textContent=`${st.kpt}pt`;
  };
  node.addEventListener("touchend",end,{passive:true});
  node.addEventListener("touchcancel",end,{passive:true});
}
function readDrag(node){
  let s=null,lock=false;
  node.addEventListener("touchstart",e=>{
    if(e.touches.length>1){if(lock)springBack(node);s=null;lock=false;return}   // 두 번째 손가락이 닿으면 넘기기는 그만(확대·축소로)
    lock=false;s=tab==="read"&&!turning?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}:null},{passive:true});
  node.addEventListener("touchmove",e=>{
    if(!s)return;const t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
    if(!lock){if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.5)lock=true;else{if(Math.abs(dy)>14)s=null;return}}
    swipedAt=Date.now();dragStyle(node,dx);
  },{passive:true});
  node.addEventListener("touchend",e=>{
    if(!s||!lock){s=null;return}
    const dx=e.changedTouches[0].clientX-s.x,ms=Date.now()-s.t;s=null;lock=false;swipedAt=Date.now();
    if(Math.abs(dx)>70||(Math.abs(dx)>40&&ms<250))turn(dx<0?1:-1);else springBack(node);
  },{passive:true});
  node.addEventListener("touchcancel",()=>{if(lock)springBack(node);s=null;lock=false},{passive:true});
}
/* 카드성경: 좌우 = 장, 위아래 = 긴 절 안에서 스크롤, 끝에서 한 번 더 = 다음·이전 절 */
/* 끄는 동안 글자가 손가락을 따라 한 글자 반 폭만큼 움직이고, 손을 떼면 넘어가거나 제자리로 돌아와요.
   끝까지 당긴 채 멈추면 반대쪽에 화살표 동그라미(다음 장·이전 장·다음 절·이전 절)가 떠요 */
function cardGesture(node){
  let s=null,holdTimer=0,flingUntil=0,lastScroll=0;
  const CANCEL_BACK=24;   // 끈 방향에서 이만큼(px) 되돌리면 넘기기 취소(2026-12-17)
  // 긴 절을 손가락으로 튕겨 스크롤한 뒤 화면이 미끄러지는 동안·막 멈춘 직후에는 넘기기 모드로 들어가지 않아요
  node.addEventListener("scroll",()=>{if(s?.axis==="scroll"||Date.now()<flingUntil)lastScroll=Date.now()},{capture:true,passive:true});
  const inner=()=>node.querySelector(".cin");
  const reach=()=>{const v=node.querySelector(".cko,.cen");return 1.5*(v?parseFloat(getComputedStyle(v).fontSize)||30:30)};   // 한 글자 반 폭
  const follow=d=>Math.max(-s.max,Math.min(s.max,d*.6));
  const pull=el("div",{className:"card-pull",innerHTML:'<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i><span></span>'});
  node.append(pull);
  const PULL={r:["다음 장","Next chapter"],l:["이전 장","Prev chapter"],d:["다음 절","Next verse"],u:["이전 절","Prev verse"]};
  const hidePull=()=>{clearTimeout(holdTimer);holdTimer=0;pull.classList.remove("show")};
  const canGo=(axis,dir)=>axis==="x"?!!nextPlace(dir):(cardV+dir>=0&&cardV+dir<cardVerseCount(st.b,st.c))||!!nextPlace(dir);
  const watchPull=(axis,d)=>{
    const dir=d<0?1:-1,side=axis==="x"?(d<0?"r":"l"):(d<0?"d":"u");
    if(Math.abs(d*.6)<s.max||cardV===null||!canGo(axis,dir)){hidePull();return}
    if(!pull.isConnected)node.append(pull);   // 카드를 새로 열면 안쪽이 다시 그려지므로 다시 붙여요
    if(pull.dataset.side!==side){hidePull();pull.className="card-pull "+side;pull.dataset.side=side}
  const lang=cardMode==="en"?1:0,toBook=axis==="x"&&nextPlace(dir)[0]!==st.b;   // 첫 장·마지막 장이면 책이 바뀌어요
    pull.classList.toggle("book",toBook);
    pull.lastChild.textContent=toBook?(dir>0?["다음 책으로","Next book"]:["이전 책으로","Prev book"])[lang]:PULL[side][lang];
    if(!pull.classList.contains("show")&&!holdTimer)holdTimer=setTimeout(()=>{holdTimer=0;pull.classList.add("show")},200);   // 잠깐 멈추면 나타나요
  };
  const back=n=>{if(!n||!n.style.transform)return;n.animate([{transform:n.style.transform},{transform:"none"}],{duration:220,easing:"ease-out"});n.style.transform=""};
  node.addEventListener("touchstart",e=>{
    hidePull();
    if(e.touches.length!==1){if(s)back(s.node);s=null;return}
    const b=node.querySelector(".cbody");
    s={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now(),top:b.scrollTop<=1,bot:b.classList.contains("fits")||b.scrollTop+b.clientHeight>=b.scrollHeight-2,axis:null,node:inner(),max:reach(),
       fresh:Date.now()-lastScroll<350,peak:0,sign:0,off:false,low:0};
  },{passive:true});
  node.addEventListener("touchmove",e=>{
    if(!s||!s.node||e.touches.length!==1)return;
    const t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y,ax=Math.abs(dx),ay=Math.abs(dy);
    if(!s.axis){
      if(ax>10&&ax>ay*1.5)s.axis="x";
      else if(ay>10&&ay>ax*1.5)s.axis=!s.fresh&&((dy<0&&s.bot)||(dy>0&&s.top))?"y":"scroll";   // 긴 절을 스크롤하는 중이면 따라가지 않아요(맨 끝에서 손을 다시 대고 끌어야 넘기기)
      else return;
      if(s.axis!=="scroll")s.node.getAnimations().forEach(a=>a.finish());   // 나타나는 효과가 남아 있으면 끝내요
    }
    if(s.axis!=="x"&&s.axis!=="y")return;   // 긴 절 스크롤 중
    // 넘기기 동작 중에는 본문이 같이 스크롤되지 않게 막아요(되돌릴 때 몰래 스크롤돼서, 다음에 끌면 '끝에 안 닿음'으로 화살표가 안 뜨던 문제, 2026-12-17)
    if(e.cancelable)e.preventDefault();
    const d=s.axis==="x"?dx:((dy<0&&s.bot)||(dy>0&&s.top)?dy:0);
    // 끈 방향에서 24px 되돌리면 화살표를 끄고(off), 손을 안 뗀 채 다시 24px 끌면 다시 켜요. 꺼진 채 떼면 넘기지 않아요
    if(!s.sign&&Math.abs(d)>10)s.sign=Math.sign(d);
    if(s.sign){
      const o=d*s.sign;
      if(!s.off){s.peak=Math.max(s.peak,o);if(s.peak-o>=CANCEL_BACK){s.off=true;s.low=o}}
      else{s.low=Math.min(s.low,o);if(o-s.low>=CANCEL_BACK){s.off=false;s.peak=o}}
    }
    s.node.style.transform=s.axis==="x"?`translateX(${follow(d)}px)`:`translateY(${follow(d)}px)`;
    if(s.off)hidePull();else watchPull(s.axis,d);
  },{passive:false});
  node.addEventListener("touchend",e=>{
    if(!s||e.touches.length)return;
    hidePull();
    const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y,z=s,ax=Math.abs(dx),ay=Math.abs(dy);s=null;
    let go=null;
    if(z.axis==="scroll")flingUntil=Date.now()+1500;   // 손을 뗀 뒤에도 미끄러지는 스크롤을 지켜봐요
    if((z.axis==="x"||z.axis==="y")&&!z.off){   // 당긴 채 오래 멈춰 있다가 떼도 넘어가요(되돌려서 꺼 둔 채 떼면 안 넘어가요)
      if(ax>60&&ax>ay*1.5)go=chapterCard(dx<0?1:-1);
      else if(ay>50&&ay>ax*1.5&&((dy<0&&z.bot)||(dy>0&&z.top)))go=stepCard(dy<0?1:-1);
    }
    // 넘어가지 않았으면(첫 장·마지막 장 포함) 글자를 제자리로 돌려놔요
    Promise.resolve(go).then(()=>{if(z.node?.isConnected)back(z.node)});
  },{passive:true});
  node.addEventListener("touchcancel",()=>{hidePull();if(s)back(s.node);s=null},{passive:true});
}
function cardPinchGesture(node){
  let pinch=null;
  const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
  node.addEventListener("touchstart",e=>{
    if(e.touches.length<2){pinch=null;return}
    if(e.cancelable)e.preventDefault();
    const verse=node.querySelector(".cko,.cen"),startDistance=distance(e.touches);
    if(!verse||!startDistance){pinch=null;return}
    pinch={verse,startDistance,startScale:cardFontScale,startSize:parseFloat(getComputedStyle(verse).fontSize)};
  },{passive:false});
  node.addEventListener("touchmove",e=>{
    if(!pinch||e.touches.length<2)return;
    if(e.cancelable)e.preventDefault();
    cardFontScale=Math.round(Math.max(.7,Math.min(1.5,pinch.startScale*distance(e.touches)/pinch.startDistance))*100)/100;
    pinch.verse.style.fontSize=`${pinch.startSize*cardFontScale/pinch.startScale}px`;
    const controls=node.querySelector(".csize-controls");
    if(controls){controls.children[0].disabled=cardFontScale<=.7;controls.children[1].disabled=cardFontScale>=1.5}
  },{passive:false});
  node.addEventListener("touchend",e=>{if(pinch&&e.touches.length<2){pinch=null;st.cs=cardFontScale;stash("pos",st);layoutCard(false)}},{passive:true});
  node.addEventListener("touchcancel",()=>{pinch=null},{passive:true});
}

// (2026-12-20 제이쌤) 더 얇은 스크롤 막대: 화면 전체 스크롤바 대신 위 메뉴 밑 ~ 아래 탭 위 사이에만.
// 스크롤할 때 나타났다가 1초 뒤 사라짐. 위 메뉴·아래 탭이 숨으면 그만큼 길어짐.
(function pageBar(){
  const bar=el("div",{id:"vbar"});bar.setAttribute("aria-hidden","true");document.body.append(bar);
  let hideT=0;
  const edge=(s,side,def)=>{const e=$(s);if(!e||e.hidden||!e.offsetParent&&getComputedStyle(e).position!=="fixed")return def;const r=e.getBoundingClientRect();return r.height?r[side]:def};
  function place(){
    const H=innerHeight,max=document.documentElement.scrollHeight-H;
    if(max<4){bar.classList.remove("show");return false}
    const top=Math.max(0,edge("header","bottom",0))+4,bot=Math.min(H,edge("nav","top",H))-4,L=bot-top;
    if(L<40)return false;
    const h=Math.max(28,L*H/(max+H)),y=top+(L-h)*Math.min(1,Math.max(0,scrollY/max));
    bar.style.height=h+"px";bar.style.transform=`translateY(${y}px)`;return true;
  }
  addEventListener("scroll",()=>{if(!place())return;bar.classList.add("show");clearTimeout(hideT);hideT=setTimeout(()=>bar.classList.remove("show"),1000)},{passive:true});
  addEventListener("resize",place);
})();
