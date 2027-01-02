/* 별성경 — js/recite.js : 성경구절 암송모드(2026-12-31, 듀클 요청문·제이쌤 결정) — 일반읽기·통독모드가 이 파일 하나를 같이 씀
   구절 하나를 5계단(듣기 → 보며 읽기 → 빈칸 → 첫 글자 → 떠올리기)으로 외우고, 외운 구절은 1·2·4·8·16·30일 뒤에 다시 나오고, '말씀 별자리'의 별이 돼요.
   차례: ① RC 숫자  ② 저장·규칙(화면을 모름)  ③ 암송 프로그램(data/recite.json)  ④ 담기  ⑤ 첫 화면  ⑥ 연습 카드  ⑦ 하늘  ⑧ 여닫기·◁
   타일·올라오는 창은 js/tiles.js(통독 첫 화면과 같이), 모양은 css/recite.css + tong/css/home.css */

/* ── ① 바꾸기 쉬운 값은 모두 여기 ── */
const RC={
  steps:5,                 // 연습 계단 수
  gaps:[1,2,4,8,16,30],    // 복습 간격(일). lv 1~6
  daily:5,                 // 하루 복습 최대 구절(더 밀린 것은 다음 날로)
  restPerWeek:1,           // 쉬어 가는 날(월~일 한 주에)
  blank:[.25,.45,.65],     // 빈칸 계단에서 가리는 어절 비율([더 가리기]를 누를 때마다 다음 값)
  far:.42,blur:3,          // 뒤로 밀린 별자리: 가장 큰 크기(맨 앞이 1), 가장 많이 흐릴 때(px)
  group:7,                 // '내가 담은 구절'은 이만큼씩 묶어 별자리 하나
  skyName:"말씀 별자리",    // 하늘 이름(2026-12-31 제이쌤이 고름)
  stairs:true,             // 하늘 아래 '천국의 계단'(그림 img/recite/sky.webp). false면 계단 없는 밤하늘
  repeat:3,rest:1,         // 듣기: 몇 번 되풀이, 사이 쉼(초)
  peek:1.5,                // 빈칸을 누르면 보이는 시간(초)
  quiet:60,                // 말하기로 확인: 이만큼(초) 조용하면 마이크 끔
  minNew:4,minRev:.5,      // 하루 걸리는 시간 어림: 새 구절 하나 4분, 복습 하나 30초
  names:["듣기","보며 읽기","빈칸","첫 글자","떠올리기"],
  guide:["1계단에서는 눈으로 보며, 귀로 들어요","2계단에서는 소리 내어 따라 읽어요","3계단에서는 가린 칸을 떠올리며 읽어요","4계단에서는 첫 글자만 보고 읽어요","5계단에서는 글 없이 떠올려요"],
  gift:"오늘이가 작은 선물을 받았어요 ✦"   // 오늘이 작은 리워드(임시: 글 한 줄 + items[].first 날짜 기록만)
};

/* ── ② 저장·규칙 ── 저장 이름 "recite"(두 모드가 같은 것을 씀 → tong.html TONG_KEYS에 넣지 않기)
   {v:1, items:[{id:"b42c2v15-16",b,c,v1,v2,ver,program,added,step:1~5,lv:0~6,due,last,first,hist:[{d,r}]}], days:[연습한 날], rest:[쉬어 간 날],
    progs:{star16:{perDay,start,last}} = 시작한 프로그램(last = 새 구절을 마지막으로 받은 날), streak:{n,upto} = 연속 일수(upto까지 셈함), mic:1 = 음성인식 안내를 봄}
   구절 글은 저장하지 않음(열 때 본문에서 읽음). 늘 폰 저장에서 새로 읽어 고치고 바로 저장(다른 화면에서 바꾼 것을 덮지 않게) */
const RC_TEST=/[?&]rctest\b/.test(location.search),RC_KEY=RC_TEST?"reciteTest:v1":"recite";   // rctest = 시험 페이지(recite-test.html): 저장도 날짜도 따로
const rcDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,"0")).join("-");   // 폰 시간으로(js/programs.js tongDate와 같음)
const rcPlus=(s,n)=>{const [y,m,d]=s.split("-").map(Number);return rcDate(new Date(y,m-1,d+n))};
const rcToday=()=>rcPlus(rcDate(),RC_TEST?+localStorage.getItem("reciteTest:day")||0:0);
const rcDays=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);   // a에서 b까지 며칠
const rcIdOf=(b,c,v1,v2=v1)=>`b${b}c${c}v${v1}-${v2}`;
const rcOk=i=>!!i&&[i.b,i.c,i.v1,i.v2].every(n=>Number.isInteger(n)&&n>=0)&&i.b<66&&i.v2>=i.v1&&i.id===rcIdOf(i.b,i.c,i.v1,i.v2);
function rcClean(o){   // 빠지거나 깨진 칸이 있어도 화면이 멈추지 않게
  o=o&&typeof o==="object"?o:{};const arr=x=>Array.isArray(x)?x:[],day=x=>/^\d{4}-\d\d-\d\d$/.test(x||"")?x:null,num=(x,a,z)=>Math.max(a,Math.min(z,x|0));
  return {...o,v:1,items:arr(o.items).filter(rcOk).map(i=>{const lv=num(i.lv,0,RC.gaps.length);return {...i,step:num(i.step||1,1,RC.steps),lv,due:lv?day(i.due)||rcToday():null,last:day(i.last),first:day(i.first),hist:arr(i.hist)}}),
    days:arr(o.days).filter(day),rest:arr(o.rest).filter(day),progs:o.progs&&typeof o.progs==="object"?o.progs:{},streak:{n:o.streak?.n|0,upto:day(o.streak?.upto)}};
}
const rcRead=()=>rcClean(load(RC_KEY,null));
const rcSave=D=>stash(RC_KEY,D);
const rcFind=(D,b,c,v1,v2=v1)=>D.items.find(i=>i.id===rcIdOf(b,c,v1,v2))||D.items.find(i=>i.b===b&&i.c===c&&i.v1<=v1&&i.v2>=v2);
function rcPut(D,{b,c,v1,v2=v1},program="mine"){   // 없으면 새로 담기
  const id=rcIdOf(b,c,v1,v2);let it=D.items.find(i=>i.id===id);
  if(!it)D.items.push(it={id,b,c,v1,v2,ver:"개역한글",program,added:rcToday(),step:1,lv:0,due:null,last:null,first:null,hist:[]});
  return it;
}
const rcReviewed=(D,t)=>D.items.filter(i=>i.lv>0&&i.first!==t&&i.hist.at(-1)?.d===t).length;
const rcOver=(D,t)=>D.items.filter(i=>i.lv>0&&i.due<=t).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:a.lv-b.lv);   // 복습할 날이 된 것 모두(오래된 것부터)
const rcAgain=(D,t)=>D.items.filter(i=>i.lv>0&&i.again===t&&i.due>t);   // 오늘 [잊음]을 누른 것: 떠올릴 때까지 그날 다시 떠오름
const rcDue=(D,t=rcToday())=>[...rcOver(D,t).slice(0,Math.max(0,RC.daily-rcReviewed(D,t))),...rcAgain(D,t)];   // 그중 오늘 할 것 = 하늘에서 앞으로 떠오른 별
const rcDueCount=()=>rcDue(rcRead()).length;
const rcMonday=s=>rcPlus(s,-((new Date(s+"T12:00").getDay()+6)%7));
// 연속 일수: 어제까지 빠진 날을 셈 — 복습할 것이 있었는데 쉰 날은 그 주의 '쉬어 가는 날'을 쓰고, 다 썼으면 0부터. 복습할 게 없던 날은 그냥 지나감
function rcTick(D,t=rcToday()){
  const y=rcPlus(t,-1);let d=D.streak.upto||y;if(rcDays(d,y)>400)d=rcPlus(y,-400);
  while(d<y){d=rcPlus(d,1);
    if(!D.streak.n||D.days.includes(d)||!D.items.some(i=>i.lv>0&&i.due<=d))continue;
    if(D.rest.filter(r=>rcMonday(r)===rcMonday(d)).length<RC.restPerWeek)D.rest.push(d);else D.streak.n=0}
  D.streak.upto=y;D.rest=D.rest.slice(-400);return D;
}
const rcRestLeft=(D,t=rcToday())=>Math.max(0,RC.restPerWeek-D.rest.filter(r=>rcMonday(r)===rcMonday(t)).length);
function rcDay(D,t=rcToday()){rcTick(D,t);if(!D.days.includes(t)){D.days.push(t);D.days=D.days.slice(-400);D.streak.n++}}   // 오늘 연습함
/* 채점(ok 기억남 / meh 헷갈림 / miss 잊음). 돌려주는 것 = {star 새 별, early 복습 날 전이라 그대로} */
function rcGrade(D,it,r,t=rcToday()){
  rcDay(D,t);const out={star:false,early:it.lv>0&&it.due>t&&r!=="miss"};it.last=t;
  if(it.lv&&it.again===t){if(r!=="miss")delete it.again;return out}   // 오늘 잊었던 것을 다시: 떠올리면 끝, 또 잊으면 그대로 떠 있음(칸은 한 번만 내려감)
  if(out.early)return out;   // 복습 날 전에 한 번 더 해 본 것: 다음 복습 날은 안 바뀜
  it.hist=[...it.hist,{d:t,r}].slice(-20);
  if(!it.lv){   // 처음 외우는 중
    if(r==="ok"){it.lv=1;it.due=rcPlus(t,RC.gaps[0]);it.step=RC.steps;if(!it.first){it.first=t;out.star=true}}
    else{it.step=r==="miss"?1:RC.steps;it.top=it.step}
    return out;
  }
  it.lv=Math.max(1,Math.min(RC.gaps.length,it.lv+(r==="ok"?1:r==="miss"?-1:0)));it.due=rcPlus(t,RC.gaps[it.lv-1]);if(r==="miss")it.again=t;else delete it.again;return out;
}
const rcTop=it=>!it?1:it.lv?RC.steps:Math.min(RC.steps,Math.max(it.top||1,it.step||1));   // 열린 계단(여기까지 누를 수 있음): 한 계단을 마쳐야 다음 칸이 열림. 다 외운 구절은 모두
// 얼마나 뒤로 밀렸나 0(방금)~1: 기억이 옅어지는 셈(p = 2^(-지난 날/간격), Settles·Meeder 2016). 오래 외운 것일수록 천천히 밀림
const rcFar=(i,t=rcToday())=>1-2**(-Math.max(0,rcDays(i.last||t,t))/RC.gaps[Math.max(1,i.lv)-1]);
// 내 기록 가져오기(js/backup.js): 구절마다 더 많이 외운 쪽(lv 큰 쪽, 같으면 last가 늦은 쪽)
function rcMerge(a,b){
  const A=rcClean(a),B=rcClean(b),m=new Map(A.items.map(i=>[i.id,i]));
  for(const i of B.items){const o=m.get(i.id);if(!o||i.lv>o.lv||i.lv===o.lv&&(i.last||"")>(o.last||""))m.set(i.id,i);if(o&&!i.lv&&!o.lv)m.get(i.id).top=Math.max(rcTop(i),rcTop(o))}
  const u=k=>[...new Set([...A[k],...B[k]])].sort().slice(-400),s=[A.streak,B.streak].sort((x,y)=>(y.upto||"")>(x.upto||"")?1:(y.upto||"")<(x.upto||"")?-1:y.n-x.n)[0];
  return {...B,...A,items:[...m.values()],days:u("days"),rest:u("rest"),progs:{...B.progs,...A.progs},streak:s};
}
const rcRef=i=>`${orbShort(i.b)} ${i.c+1}:${i.v1+1}${i.v2>i.v1?"~"+(i.v2+1):""}`;   // 요 3:16
const rcKo=i=>refKo(i.b,i.c,i.v1).replace(/절$/,"")+(i.v2>i.v1?"–"+(i.v2+1):"")+"절";

/* ── ③ 암송 프로그램 ── data/recite.json + 별 목록(data/stars.json)의 그림. 별 목록에 그림이 없는 별은 숨김 */
let rcProgs=null,rcProgsP=null;
const RC_MINE={id:"mine",kick:"MY VERSES",title:"내가 담은 구절",h:180,col:"A",bg:"linear-gradient(#f3e6c4,#8b7444 62%,#2c2618)",img:"img/card-dove.webp?v=1"};
function rcLoadProgs(){
  const get=u=>fetch(`./data/${u}.json?v=${APP_VERSION}`).then(r=>{if(!r.ok)throw 0;return r.json()});
  return rcProgsP||=Promise.all([get("recite"),get("stars")]).then(([p,s])=>{
    const pic=new Set(s.stars.filter(x=>x.image).map(x=>x.id));
    return rcProgs=p.programs.filter(x=>pic.has(x.star)).map(x=>({...x,img:`img/stars/${x.star}.webp?v=${APP_VERSION}`,
      verses:Array.from({length:x.v2-x.v1+1},(_,i)=>({b:x.b,c:x.c,v1:x.v1+i,v2:x.v1+i}))}));
  }).catch(()=>{rcProgsP=null;return rcProgs=[]});
}
const rcProg=id=>rcProgs?.find(p=>p.id===id);
const rcHas=(D,v)=>D.items.find(i=>i.id===rcIdOf(v.b,v.c,v.v1,v.v2));
const rcVerses=(D,id)=>id==="mine"?D.items.filter(i=>i.program==="mine"):rcProg(id)?.verses||[];   // 그 프로그램의 구절 차례
// 새 구절 받기: 하루 한 번, 아직 외우는 중인 것이 하루 구절 수보다 적을 때만 채워 줌(한꺼번에 안 쌓이게)
function rcGive(D,t=rcToday()){
  let n=0;for(const [id,g] of Object.entries(D.progs)){
    const p=rcProg(id);if(!p||g.last>=t)continue;g.last=t;
    let need=g.perDay-p.verses.filter(v=>rcHas(D,v)?.lv===0).length;
    for(const v of p.verses)if(need>0&&!rcHas(D,v)){rcPut(D,v,id);need--;n++}}
  return n;
}

/* ── ④ 담기 ── 막대·카드·통독 길게 누르기에서. 이미 있으면 그 구절 연습으로 */
async function rcTake(b,c,v1,v2=v1){
  const D=rcRead(),old=rcFind(D,b,c,v1,v2);
  if(old){toast("암송 목록에 있어요");return rcPractice(await rcSetOf(D,old))}
  try{await book("ko",b)}catch{toast("본문을 불러오지 못했어요");return}
  const list=[];for(let v=v1;v<=v2;v++)list.push(data.ko[b][c][v]);
  if(list.every(t=>ttsSkip(t))){toast("개역한글에 글이 없는 절이라 담을 수 없어요");return}
  const it=rcPut(D,{b,c,v1,v2});rcSave(D);toast(`암송에 담았어요 · ${rcRef(it)}`);
}
const RC_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="st" d="M10.5 3.2c.7 5 2.3 6.6 7.3 7.3-5 .7-6.6 2.3-7.3 7.3-.7-5-2.3-6.6-7.3-7.3 5-.7 6.6-2.3 7.3-7.3z"/><path class="pl" d="M18.5 15.5v6M15.5 18.5h6"/><path class="ck" d="M15.2 18.6l2.2 2.2 4-4.4"/></svg>';
function rcTakeBtn(b,c,v1,v2,before){   // 형광펜 창(카드·통독)에 넣는 버튼
  const on=!!rcFind(rcRead(),b,c,v1,v2),x=el("button",{type:"button",className:"rc-take"+(on?" on":""),innerHTML:RC_STAR+`<span>${on?"암송 목록에 있어요":"암송에 담기"}</span>`,onclick:()=>{before?.();rcTake(b,c,v1,v2)}});
  return el("div",{className:"rc-take-row"},x);
}
const rcSpan=s=>{const v=[...s].sort((a,b)=>a-b);return v.length&&v.at(-1)-v[0]===v.length-1?[v[0],v.at(-1)]:null};   // 이어진 절이면 [처음, 끝]
function rcBar(){   // 읽기 화면 막대의 버튼 모양(js/read.js paintBar가 부름)
  const x=$("#recite-add");if(!x)return;if(!x.firstChild)x.innerHTML=RC_STAR;
  const p=rcSpan(sel),on=!!p&&!!rcFind(rcRead(),st.b,st.c,...p),t=on?"암송 목록에 있어요":"암송에 담기";
  x.classList.toggle("on",on);x.title=t;x.setAttribute("aria-label",t);
}
if($("#recite-add"))$("#recite-add").onclick=()=>{
  const p=rcSpan(sel);if(!p)return toast("이어진 절만 한 번에 담을 수 있어요");
  const {b,c}=st;sel.clear();refresh();paintBar();rcTake(b,c,...p);
};

/* ── ⑤ 암송 첫 화면 ── */
const rcEl=el("div",{id:"rc"}),rcBody=el("div",{className:"th-body"}),rcShade=el("div",{className:"th-shade"}),rcSheetEl=el("div",{className:"th-sheet"});
rcEl.setAttribute("role","region");rcEl.setAttribute("aria-label","암송 첫 화면");rcSheetEl.setAttribute("role","dialog");
const rcSkyEl=el("div",{id:"rc-sky"}),rcCardEl=el("div",{id:"rc-card"});rcSkyEl.setAttribute("role","region");rcCardEl.setAttribute("role","region");rcCardEl.setAttribute("aria-label","암송 연습");
rcShade.append(thBtn("th-out",()=>rcSheetClose()),rcSheetEl);rcShade.firstChild.setAttribute("aria-label","닫기");rcShade.inert=true;thSheetDrag(rcSheetEl,()=>rcSheetClose());
rcEl.append(rcBody,rcShade);document.body.append(rcEl,rcSkyEl,rcCardEl);scrollHint(rcEl,{down:false,top:false});
function rcPaint(){
  const t=rcToday(),D=rcTick(rcRead(),t);rcGive(D,t);rcSave(D);
  const due=rcDue(D,t),late=rcOver(D,t).length+rcAgain(D,t).length-due.length,now=D.items.filter(i=>!i.lv),next=D.items.filter(i=>i.lv&&i.due>t).map(i=>i.due).sort()[0];
  const chip=i=>el("i",{textContent:rcRef(i)});
  const today=thDiv("rc-today",thDiv("th-h",el("h2",{textContent:"오늘 복습"}),el("span",{textContent:due.length?`${due.length}구절`:""})),
    ...(due.length?[thDiv("rc-chips",...due.map(chip)),...(late?[el("p",{className:"rc-dim",textContent:`밀린 ${late}구절은 내일로 미뤄 두었어요`})]:[])]
      :[el("p",{className:"rc-dim",textContent:next?`오늘 복습할 구절은 없어요. 다음 복습은 ${rcWhen(t,next)}예요.`:"다섯 계단을 다 오른 구절이 여기에 다시 찾아와요."})]),
    el("p",{className:"rc-run",textContent:`연속 ${D.streak.n}일 · 쉬어 가는 날 이번 주 ${rcRestLeft(D,t)}번 남음`}),
    ...(due.length?[thBtn("th-start rc-go",()=>rcReview(),`${due.length}구절 복습 시작`)]:[]));
  const learn=thDiv("rc-learn",thDiv("th-h",el("h2",{textContent:"지금 외우는 구절"}),el("span",{textContent:now.length?`${now.length}구절`:""})),
    ...(now.length?now.map(i=>{const p=rcProg(i.program),b=thBtn("rc-row",async()=>rcPractice(await rcSetOf(rcRead(),i)),el("b",{textContent:rcRef(i)}),el("span",{textContent:p?.title||RC_MINE.title}),rcDots(i.step));b.setAttribute("aria-label",`${rcKo(i)} ${i.step}계단 연습`);return b})
      :[thDiv("th-none",el("b",{textContent:D.items.length?"지금은 외우는 구절이 없어요":"아직 담은 구절이 없어요"}),el("p",{textContent:"아래에서 암송 하나를 고르거나, 성경을 읽다가 절을 눌러 [암송에 담기]를 해 보세요."}))]));
  const soon=thDiv("th-soon rc-soon");soon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg><b>별 목록에서<br>더 늘어나요</b>';
  rcBody.replaceChildren(thDiv("th-top",el("h1",{textContent:"암송"}),thDiv("th-acts",thBtn("th-ended rc-tosky",()=>rcSky(),RC.skyName+" ›"),xBox(()=>rcClose(),"암송 닫기"))),
    today,learn,thDiv("th-h2",el("h2",{textContent:"암송 프로그램"}),el("p",{textContent:"짧은 말씀부터 차례로 놓았어요. 눌러서 하루 구절 수를 골라요."})),
    ...(rcProgs?[thColumns([{...RC_MINE,range:`담은 구절 ${rcVerses(D,"mine").length}개`},...rcProgs],p=>rcTile(D,p),soon)]:[el("p",{className:"rc-dim",textContent:"불러오는 중이에요…"})]),
    ...(rcProgs&&!rcProgs.length?[el("p",{className:"rc-dim",textContent:"암송 목록을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요."})]:[]));
}
const rcWhen=(t,d)=>{const n=rcDays(t,d);return n<=0?"오늘":n===1?"내일":n===2?"모레":n+"일 뒤"};
const rcDots=n=>{const d=el("i",{className:"rc-dots"});for(let k=1;k<=RC.steps;k++)d.append(el("u",{className:k<=n?"on":""}));return d};
const rcImg=p=>el("img",{alt:"",src:p.img,draggable:false,className:p.id==="mine"?"dove":"pic"});
function rcTile(D,p){
  const V=rcVerses(D,p.id),done=V.filter(v=>rcHas(D,v)?.lv>0).length,on=!!D.progs[p.id],chips=[el("i",{textContent:`${V.length}구절`})];
  if(done&&done===V.length)chips.push(el("i",{className:"fin",textContent:"다 외웠어요"}));
  else if(on||p.id==="mine"&&done)chips.push(el("i",{className:"run",textContent:`${done}/${V.length} 외움`}));
  return thTileBox(p,{img:rcImg(p),chips,cls:"rc-tile",onclick:()=>rcSheet(p.id),label:`${p.title} ${p.range} ${on?"이어서 외우기":"하루 구절 수 고르기"}`});
}
const rcPick={};let rcFrom=null;
function rcSheet(id){rcFrom=document.activeElement;rcPaintSheet(id);rcShade.inert=false;rcShade.classList.add("on");rcSheetEl.scrollTop=0}
function rcSheetClose(){
  if(!rcShade.classList.contains("on"))return false;
  rcShade.classList.remove("on");rcShade.inert=true;rcSheetEl.style.transform="";if(kbOn)rcFrom?.focus?.({preventScroll:true});return true;
}
function rcPaintSheet(id){
  const D=rcRead(),mine=id==="mine",p=mine?{...RC_MINE,range:"성경을 읽다가 담은 구절 모두",desc:"읽다가 마음에 남는 절을 눌러 [암송에 담기]를 하면 여기에 모여요."}:rcProg(id),V=rcVerses(D,id),n=V.length,on=D.progs[id];
  const pic=thDiv("th-pic rc-pic",rcImg(p));pic.style.background=p.bg;rcSheetEl.setAttribute("aria-label",p.title);
  const head=thDiv("th-grab",el("i"),thDiv("th-sh",pic,thDiv("",el("small",{textContent:p.kick}),el("h3",{textContent:p.title}),el("p",{textContent:p.range}))));
  const start=(t,fn,off)=>{const b=thBtn("th-start",fn,t);b.disabled=!!off;return b};
  if(mine){
    rcSheetEl.replaceChildren(head,el("p",{className:"th-desc",textContent:p.desc}),
      ...V.map(i=>thDiv("rc-mine",thBtn("rc-row",()=>{rcSheetClose();rcPractice({list:V,i:V.indexOf(i),prog:"mine"})},el("b",{textContent:rcRef(i)}),el("span",{textContent:i.lv?`다음 복습 ${rcWhen(rcToday(),i.due)}`:`${i.step}계단`}),rcDots(i.lv?RC.steps:i.step)),
        xBox(()=>rcDrop(i),`${rcRef(i)} 빼기`))),
      start(n?"이어서 외우기":"아직 담은 구절이 없어요",()=>{rcSheetClose();rcPractice({list:V,i:Math.max(0,V.findIndex(i=>!i.lv)),prog:"mine"})},!n));
  }else{
    const per=on?on.perDay:Math.min(rcPick[id]||p.perDay,n),left=V.filter(v=>!rcHas(D,v)).length;
    const opts=thDiv("th-opts",...[1,2,3].filter(k=>k===1||k<=n).map(k=>{const b=thBtn(k===per?"on":"",()=>{if(on){const E=rcRead();E.progs[id].perDay=k;rcSave(E)}else rcPick[id]=k;rcPaintSheet(id);rcSheetEl.querySelector(".th-opts .on").focus({preventScroll:true})},k+"구절");b.setAttribute("aria-pressed",String(k===per));return b}));
    const [,m,d]=rcPlus(rcToday(),Math.max(0,Math.ceil((on?left:n)/per)-(on?0:1))).split("-").map(Number);
    rcSheetEl.replaceChildren(head,el("p",{className:"th-desc",textContent:p.desc}),thDiv("th-days",el("small",{textContent:"새 구절은 하루에"}),opts),
      thDiv("th-calc",thCell("외울 구절",n+"구절","gold"),thCell("하루 걸리는 시간",`약 ${Math.round(per*RC.minNew+Math.min(RC.daily,n-per)*RC.minRev)}분`,"","복습까지 더해서"),
        thCell("새 구절을 다 받는 날",left||!on?`${m}월 ${d}일`:"다 받았어요","s"),thCell("하늘에 뜰 별",n+"개","s gold")),
      start(on?"이어서 외우기":"이 암송 시작하기",()=>{
        if(!on){const E=rcRead();E.progs[id]={perDay:per,start:rcToday(),last:null};rcGive(E);rcSave(E)}
        rcSheetClose();rcOpenProg(id)}),
      ...(on?[thBtn("rc-quit",()=>rcQuit(p),"이 암송 내려놓기")]:[]));
  }
  scrollHint(rcSheetEl);
}
function rcAsk(title,kids,btns,onX){const d=aiDlg(title,onX);d.set(...kids,aiBtns(...btns.map(([t,fn,on])=>[t,()=>{d.close();fn()},on])));$(".ai-dlg").classList.add("th-ask","rc-ask");return d}
const rcDrop=i=>rcAsk(`${rcRef(i)} 빼기`,[el("p",{textContent:i.lv?"이 구절의 복습 날과 하늘의 별도 함께 사라져요.":"암송 목록에서 이 구절을 뺄까요?"})],[["그대로 두기",()=>{},true],["빼기",()=>{const D=rcRead();D.items=D.items.filter(x=>x.id!==i.id);rcSave(D);rcPaint();rcPaintSheet("mine")}]]);
const rcQuit=p=>rcAsk(`${p.title} 내려놓기`,[el("p",{textContent:"외우던 구절이 목록에서 빠져요. 이미 별이 된 구절과 복습은 그대로 남아요."})],[["계속할래요",()=>{},true],["내려놓기",()=>{
  const D=rcRead();delete D.progs[p.id];D.items=D.items.filter(i=>i.program!==p.id||i.lv);rcSave(D);rcSheetClose();rcPaint()}]]);
function rcOpenProg(id){const D=rcRead(),V=rcVerses(D,id),i=V.findIndex(v=>!(rcHas(D,v)?.lv>0));rcPractice({list:V,i:Math.max(0,i),prog:id})}
async function rcSetOf(D,it){   // 그 구절이 든 프로그램의 카드 묶음
  if(it.program!=="mine"&&!rcProgs)await rcLoadProgs();
  let V=rcVerses(D,it.program),i=V.findIndex(v=>rcIdOf(v.b,v.c,v.v1,v.v2)===it.id);if(i<0){V=[it];i=0}
  return {list:V,i,prog:it.program};
}
function rcReview(){const D=rcRead(),list=rcDue(D);if(list.length)rcPractice({list,i:0,prog:null,review:true})}

/* ── ⑥ 연습 카드(카드성경 모양) ── R = 지금 카드 묶음 {list,i,prog,review}, 화면 상태는 rcS */
let R=null,rcS=null,rcRun=0,rcLock=null;   // rcS = {it 구절, texts, step, blank 가리는 단계, hint 힌트 단계, mode:""|"listen"|"show", pre 미리 눌린 채점, play}
const rcPal=()=>rcCardEl.querySelector(".cko");
function rcPractice(set){
  rcHush();R=set;rcCardEl.classList.add("on");rcTheme();rcWake(true);return rcDraw();
}
async function rcDraw(dir=0){
  rcQuiet();const run=++rcRun,v=R.list[R.i],{b,c,v1,v2}=v;
  if(!data.ko[b]){try{await book("ko",b)}catch{toast("본문을 불러오지 못했어요. 인터넷을 확인해 주세요");rcCardClose();return}if(run!==rcRun||!R)return}
  const D=rcRead(),it=rcHas(D,v),texts=[];for(let x=v1;x<=v2;x++){const t=String(data.ko[b][c][x]||"");texts.push(ttsSkip(t)?"":t)}
  rcS={v,lv:it?.lv||0,due:it?.due,texts,step:R.review||it?.lv?RC.steps:it?.step||1,top:R.review?RC.steps:rcTop(it),blank:0,hint:0,mode:"",pre:""};
  if(rcCardEl.dataset.bk!==String(b)||!rcCardEl.firstChild){
    rcCardEl.dataset.bk=b;rcCardEl.style.setProperty("--card-background",`url("${new URL(CARD_BACKGROUNDS[b],location.href)}")`);
  }
  const p=R.prog&&(rcProg(R.prog)||R.prog==="mine"&&RC_MINE),n=R.list.length;
  rcCardEl.innerHTML=CORNERS;
  const back=thBtn("rc-x",()=>rcCardClose());back.append(cardIcon("back"));back.setAttribute("aria-label","뒤로");
  const cin=thDiv("cin",thDiv("cko"));if(dir){cin.style.setProperty("--fx",dir*60+"px");cin.style.setProperty("--fy","0px")}
  const more=el("div",{className:"cmore",innerHTML:'<svg viewBox="0 0 96 26" aria-hidden="true"><path class="l" d="M8 4 48 12 88 4"/><path class="l l2" d="M8 13 48 21 88 13"/></svg>'});
  rcCardEl.append(thDiv("rc-top",back,el("span",{textContent:R.review?`암송 · 오늘 복습 · ${n}구절 중 ${R.i+1}번째`:`암송${p?" · "+p.title:""} · ${n}절 중 ${R.i+1}절`}),el("b",{className:"rc-no"})),
    thDiv("cref",el("span",{className:"ct",textContent:rcKo(v)}),el("small",{textContent:`${EN[b]} ${c+1}:${v1+1}${v2>v1?"–"+(v2+1):""}`})),
    el("div",{className:"cbody",onscroll:()=>rcMore()},cin),more,thDiv("rc-guide"),
    thDiv("rc-stairs",...RC.names.map((t,k)=>{const s=thBtn("rc-stair",()=>rcStep(k+1),el("span",{textContent:t}));s.style.setProperty("--h",30+k*10+"px");s.setAttribute("aria-label",`${k+1}계단 ${t}`);return s})),
    el("p",{className:"rc-foot",textContent:"한 계단을 마치면 다음 칸이 열려요 · 옆으로 밀면 다음 구절"}));
  rcPaintCard();rcWarm();document.fonts?.ready.then(()=>{if(run===rcRun&&R)rcFit()});
}
function rcUnlock(k){   // k계단까지 열기(저장)
  const S=rcS;if(k<=S.top||k>RC.steps)return;S.top=k;const D=rcRead(),it=rcPut(D,S.v,R.prog||"mine");if(!it.lv)it.top=k;rcDay(D);rcSave(D);rcStairs();
}
function rcStairs(){   // 계단 모양: 지금 칸은 빛나고, 아직 안 열린 칸은 흐리게·못 누름
  const S=rcS;rcCardEl.querySelectorAll(".rc-stair").forEach((s,j)=>{s.classList.toggle("on",j+1===S.step);s.disabled=j+1>S.top;s.setAttribute("aria-current",j+1===S.step?"step":"false")});
}
function rcStep(k){
  if(!rcS||k>rcS.top)return;rcQuiet();
  if(R.review&&k<RC.steps&&rcS.mode!=="show")rcS.hint=3;   // 복습 중에 아래 계단을 봤으면 힌트를 본 것
  rcS.step=k;rcS.said="";rcS.blank=0;rcS.mode="";rcS.pre="";if(!R.review)rcS.hint=0;
  const D=rcRead(),it=rcPut(D,rcS.v,R.prog||"mine");if(!it.lv){it.step=k;it.top=rcS.top}rcDay(D);rcSave(D);rcPaintCard();rcWarm();
}
// 어절 나누기 · 가릴 어절 고르기(같은 구절은 늘 같은 차례로 가려짐, 단계가 올라가면 앞 단계 것 + 더)
const rcWords=t=>t.split(/\s+/).filter(Boolean);
function rcHash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);return (h^h>>>16)>>>0}
function rcHide(n,k){const id=rcIdOf(rcS.v.b,rcS.v.c,rcS.v.v1,rcS.v.v2);return new Set([...Array(n).keys()].sort((a,b)=>rcHash(id+"w"+a)-rcHash(id+"w"+b)).slice(0,Math.max(1,Math.round(n*RC.blank[k]))))}
function rcFirst(w){let f=false;return w.replace(/[\p{L}\p{N}]/gu,c=>f?"○":(f=true,c))}   // 여호와는 → 여○○○ (문장부호는 그대로)
/* 초성 치기(2차에 넣을 것, 아직 화면엔 없음): 떠올리기에서 어절마다 첫 자음만 치기 — 여호와는 나의 → ㅇㄴ. 여기는 정답 글자만 만들어 둔 자리 */
const rcChosung=t=>rcWords(t).map(w=>{const m=/[가-힣]/.exec(w);return m?"ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[(m[0].charCodeAt(0)-0xac00)/588|0]:""}).join("");
function rcPaintCard(){
  const S=rcS,k=S.step,box=rcPal(),many=S.texts.length>1;
  // 어떻게 보일지: full 다 보임 · dim 흐리게 · blank 빈칸 · first 첫 글자 · none 숨김 · veil 듣는 중(들린 낱말만)
  const view=S.mode==="show"?"full":S.mode==="listen"&&k===RC.steps?"veil":k===1?"dim":k===2?"full":k===3?"blank":k===4?"first":["none","first","blank","full"][S.hint];
  box.className="cko rc-"+view;box.textContent="";
  if(view==="none")box.append(el("span",{className:"rc-dot3",textContent:"· · ·"}));
  else{
    const total=S.texts.reduce((n,t)=>n+rcWords(t).length,0),hide=view==="blank"?rcHide(total,k===3?S.blank:1):null;let i=0;
    S.texts.forEach((t,vi)=>{if(!t)return;if(many)box.append(el("sup",{textContent:S.v.v1+vi+1})," ");
      for(const w of rcWords(t)){const s=el("span",{className:"w",textContent:view==="first"?rcFirst(w):w});s.dataset.v=vi;
        if(hide?.has(i)){s.classList.add("hid");s.setAttribute("role","button");s.setAttribute("aria-label","빈칸");s.onclick=()=>{if(s.classList.contains("peek"))return;s.classList.add("peek");setTimeout(()=>s.classList.remove("peek"),RC.peek*1000)}}
        i++;box.append(s," ")}});
  }
  rcCardEl.querySelector(".rc-no").textContent=`${k}/${RC.steps}`;
  rcStairs();
  rcGuide();rcFit();
}
const RC_IC={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',stop:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>',
  mic:'<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>'};
function rcGuide(){
  const S=rcS,k=S.step,g=rcCardEl.querySelector(".rc-guide"),t=(s,c="")=>el("p",{className:c,textContent:s}),btn=(txt,fn,ic,cls="")=>{const b=thBtn("rc-b "+cls,fn);b.innerHTML=(ic?RC_IC[ic]:"")+`<span>${txt}</span>`;return b};
  g.className="rc-guide";
  if(S.mode==="show"){g.classList.add("grade");
    const early=S.lv>0&&S.due>rcToday(),after=n=>rcWhen("2000-01-01",rcPlus("2000-01-01",n)),gap=d=>RC.gaps[Math.max(1,Math.min(RC.gaps.length,S.lv+d))-1];
    const L=S.lv?[["ok","기억남",early?"복습 날 그대로":after(gap(1))+" 다시"],["meh","헷갈림",early?"복습 날 그대로":after(gap(0))+" 다시"],["miss","잊음","오늘 한 번 더"]]:[["ok","기억남","내일 다시"],["meh","헷갈림","오늘 한 번 더"],["miss","잊음","처음 계단부터"]];
    g.replaceChildren(t(S.pre==="ok"?"다 떠올리셨어요!":"얼마나 떠올랐나요?"),thDiv("rc-gr",...L.map(([r,a,b])=>{const x=thBtn("rc-b g-"+r+(S.pre===r?" on":""),()=>{if(S.pre){S.pre=r;rcGuide()}else rcDone(r)},el("b",{textContent:a}),el("small",{textContent:b}));x.setAttribute("aria-pressed",String(S.pre===r));return x})),
      ...(S.pre?[btn("이대로 저장",()=>rcDone(S.pre),"","main")]:[]));return}
  const done=S.top>k,next=main=>btn("다음 단계로",()=>{rcUnlock(k+1);rcStep(k+1)},"",main?"main":"");
  if(S.mode==="listen"&&k<RC.steps){g.replaceChildren(t("듣고 있어요. 소리 내어 읽어 보세요"),thDiv("rc-bs",btn("그만 읽기",()=>{rcQuiet();S.mode="";rcPaintCard()},"stop")));return}
  if(S.mode==="listen"){g.replaceChildren(t("듣고 있어요. 소리 내어 외워 보세요"),thDiv("rc-bs",btn("그만 듣기",()=>{rcQuiet();S.mode="";rcPaintCard()},"stop"),btn("확인",()=>rcShow(""),"")));return}
  const say=R.review&&k===RC.steps&&S.hint?["","첫 글자 힌트예요","빈칸 힌트예요","전체 글이에요"][S.hint]:RC.guide[k-1];
  if(k===1&&done&&!S.play)g.replaceChildren(t(S.oops?"소리가 안 나오면 눈으로 읽고 넘어가도 돼요":"잘 들으셨어요"),thDiv("rc-bs",btn("한 번 더 듣기",()=>rcPlay(1),"play"),next(true)));
  else if(k===1)g.replaceChildren(thDiv("rc-play",btn("",()=>rcPlay(),S.play?"stop":"play","round"),thDiv("",t(RC.guide[0]),t(S.play?S.wait?"목소리를 준비하고 있어요…":S.once?"한 번 더 듣는 중":`${S.play} / ${RC.repeat}번째 듣는 중`:`${RC.repeat}번 반복 · 빠르기 ${(st.ttsSpd||1).toFixed(1)}배`,"sub")))),g.querySelector("button").setAttribute("aria-label",S.play?"멈추기":"듣기");
  else if(k===3)g.replaceChildren(t(say),thDiv("rc-bs",btn(S.blank<RC.blank.length-1?"더 가리기":"조금만 가리기",()=>{S.blank=(S.blank+1)%RC.blank.length;rcPaintCard()}),next(S.blank===RC.blank.length-1)));
  else if(k===2){const ear=listenReady();g.replaceChildren(t(S.said||say),thDiv("rc-bs",...(ear?[btn(S.said?"한 번 더 읽기":"읽으며 확인",rcListen,"mic",S.said?"":"main")]:[]),next(!ear||!!S.said)))}
  else if(k===4)g.replaceChildren(t(say),thDiv("rc-bs",next(true)));
  else if(k===RC.steps)g.replaceChildren(t(say),thDiv("rc-bs",...(R.review&&S.hint<3?[btn("힌트",()=>{S.hint++;rcPaintCard()})]:[]),btn("확인",()=>rcShow("")),btn("말하기로 확인",rcListen,"mic","main")));
  else g.replaceChildren(t(say));
}
function rcShow(pre){rcQuiet();rcS.mode="show";rcS.pre=pre||(rcS.hint?"meh":"");rcPaintCard()}
// 글자 크기 맞추기: 카드성경처럼 27px에서 시작해 넘치면 줄이고(최소 20px·설정 글자 크기 중 큰 쪽), 그래도 넘치면 스크롤
function rcFit(){
  const box=rcCardEl.querySelector(".cbody"),n=rcPal();if(!box||!n||!rcCardEl.classList.contains("on"))return;
  const ref=rcCardEl.querySelector(".cref"),ct=ref.querySelector(".ct");ref.style.fontSize="";
  const w=ct.getBoundingClientRect().width,room=parseFloat(getComputedStyle(ref,"::before").width)*.6;if(w>room)ref.style.fontSize=(parseFloat(getComputedStyle(ref).fontSize)*room/w).toFixed(2)+"px";
  const cr=rcCardEl.querySelector(".rc-top span");cr.style.fontSize="";if(cr.scrollWidth>cr.clientWidth)cr.style.fontSize=Math.max(10,parseFloat(getComputedStyle(cr).fontSize)*cr.clientWidth/cr.scrollWidth-.05).toFixed(2)+"px";   // 맨 위 안내는 늘 한 줄
  const H=box.clientHeight-34,min=Math.min(CARD_BASE_PX,Math.max(CARD_MIN_PX,st.kpt*PT));let px=CARD_BASE_PX;n.style.lineHeight="";
  for(;;px-=.5){n.style.fontSize=px+"px";if(n.offsetHeight<=H&&n.scrollWidth<=n.clientWidth||px<=min)break}
  if(n.offsetHeight>H){n.style.lineHeight=1.95*CARD_LH_FIT;if(n.offsetHeight>H+10)n.style.lineHeight=""}
  box.scrollTop=0;rcMore();
}
function rcMore(){
  const box=rcCardEl.querySelector(".cbody"),m=rcCardEl.querySelector(".cmore"),n=rcPal(),fits=!n||n.offsetHeight<=box.clientHeight-20;
  box.classList.toggle("fits",fits);m.style.top=box.offsetTop+box.offsetHeight-14+"px";m.classList.toggle("on",!fits&&box.scrollTop<box.scrollHeight-box.clientHeight-4);
}
addEventListener("resize",()=>{if(R)rcFit()});

// 1계단 듣기: AI 낭독(안 받았으면 기기 음성)으로 RC.repeat번, 사이 1초
const rcRefs=S=>S.texts.map((t,i)=>t?[S.v.b,S.v.c,S.v.v1+i]:0).filter(Boolean);
// 1계단은 어차피 들을 것이니 카드를 여는 순간 소리를 만들어 둠(제이쌤 2026-12-31). 카드가 뜨는 움직임이 끝난 뒤에
function rcWarm(){const S=rcS;clearTimeout(S.w);if(S.step===1)S.w=setTimeout(()=>{if(rcS===S&&S.step===1&&!S.play&&R)ttsWarmList(rcRefs(S))},300)}
// 다 들으면 [한 번 더 듣기 | 다음 단계로](제이쌤 2026-12-31). once = 한 번만 더
async function rcPlay(once=0){
  const S=rcS;if(S.play){rcQuiet();rcGuide();return}
  const oops=()=>{S.oops=1;S.top=Math.max(S.top,2);rcStairs();rcGuide()};   // 소리를 못 내는 폰도 막히지 않게
  if(!ttsReady()){toast("이 브라우저는 소리 내어 읽기를 못 해요");oops();return}
  S.once=once;S.oops=0;S.wait=0;
  const run=rcRun;S.play=1;rcGuide();
  const web=ttsAI()&&!(await ttsPack.have());if(run!==rcRun||!S.play)return;
  const vs=S.texts.map((t,i)=>t?S.v.v1+i:-1).filter(v=>v>=0);let i=0;
  const next=()=>{
    if(run!==rcRun||rcS!==S||!S.play)return;
    if(i>=vs.length){i=0;S.play++;
      if(S.play>(once||RC.repeat)){S.play=0;rcUnlock(2);const D=rcRead();rcPut(D,S.v,R.prog||"mine");rcDay(D);rcSave(D);rcGuide();return}
      rcGuide();S.t=setTimeout(next,RC.rest*1000);return}
    ttsWebOnly=web;try{ttsPlay("ko",S.v.b,S.v.c,vs[i++],next,e=>{if(rcS===S&&S.play){rcQuiet();ttsFailToast(e);oops()}})}finally{ttsWebOnly=false}
  };
  next();
  if(!web&&ttsAI()){const look=()=>{if(rcS!==S||!S.play)return;const w=ttsLen()===0?1:0;if(w!==S.wait){S.wait=w;rcGuide()}setTimeout(look,150)};setTimeout(look,150)}   // 아직 만드는 중이면 그렇다고 알려 줌
}
/* 2계단 [읽으며 확인]은 글을 보며 읽고 들린 낱말이 금빛, 다 읽으면 3계단이 열림(제이쌤 2026-12-31). 5계단 [말하기로 확인]: 듣기(js/voice.js) → 맞추기(js/voice-follow.js, 통독과 같은 숫자) → 들린 낱말이 금빛 → 끝까지 외우면 [기억남]이 눌린 채로 */
function rcListen(){
  if(!listenReady()){toast("이 브라우저는 목소리를 못 알아들어요. 크롬에서 열어 주세요",4000);return}
  const D=rcRead();if(D.mic)return rcEar();
  const read=rcS.step<RC.steps;rcAsk(read?"읽으며 확인":"말하기로 확인",[el("p",{textContent:(read?"소리 내어 읽으면":"소리 내어 외우면")+" 알아듣고, 들린 낱말이 금빛으로 밝아져요."}),el("p",{className:"ai-why",textContent:"읽는 소리는 구글 음성인식으로 보내져 글로 바뀌어요. 인터넷이 필요하고, 별성경은 소리를 저장하지 않아요."})],
    [["시작하기",()=>{const E=rcRead();E.mic=1;rcSave(E);if(R)rcEar()},true]]);
}
function rcEar(){
  rcQuiet();const S=rcS,ok=new Set(),last=S.texts.reduce((n,t,i)=>t?i:n,0);S.mode="listen";S.said="";rcPaintCard();
  const all=()=>S.texts.every((t,i)=>!t||ok.has(i)),read=S.step<RC.steps;
  const end=()=>{if(!read)return rcShow(all()&&!S.hint?"ok":"meh");rcQuiet();S.mode="";S.said=all()?"끝까지 잘 읽으셨어요":"거의 다 읽으셨어요";if(all())rcUnlock(S.step+1);rcGuide()},seen=v=>{if(v>=last&&S.mode==="listen")queueMicrotask(()=>{if(rcS===S&&S.mode==="listen")end()})};
  const off=msg=>{if(rcS!==S||S.mode!=="listen")return;rcQuiet();S.mode="";rcPaintCard();toast(msg,5000)};
  const calm=()=>{clearTimeout(S.q);S.q=setTimeout(()=>off("음성이 인지되지 않아 음성인식을 종료했어요"),RC.quiet*1000)};
  vfStart(S.texts,{onVerseDone:v=>{ok.add(v);seen(v)},onSkip:seen},0,"ko");calm();
  const WHY={mic:"마이크를 쓸 수 없어요. 크롬 주소창 왼쪽 설정에서 마이크를 허용해 주세요",nomic:"마이크를 찾지 못했어요",net:"인터넷이 끊겨서 음성인식을 멈췄어요",no:"지금은 음성인식을 쓸 수 없어요"};
  listenStart("ko",{text:(t,fin,alts,ses)=>{if(rcS!==S||S.mode!=="listen")return;calm();vfFeed(t,fin,alts,ses);rcLit()},
    state:(s,why)=>{if(s==="멈춤")off(why==="hidden"?"화면이 꺼지거나 가려져 음성인식을 종료했어요":"음성이 인지되지 않아 음성인식을 종료했어요")},error:why=>off(WHY[why]||WHY.no)});
}
function rcLit(){   // 들린 낱말 = 그 낱말 글자의 절반 넘게 맞음
  const i=vfInfo();if(!i)return;const at=[...i.at];
  for(const w of rcPal().querySelectorAll(".w")){const v=+w.dataset.v,n=vfUnits(w.textContent).length;let h=0;for(let k=0;k<n;k++)h+=i.hit[at[v]+k]||0;at[v]+=n;if(n&&h*2>=n)w.classList.add("lit")}
}
function rcDone(r){
  const S=rcS,D=rcRead(),it=rcPut(D,S.v,R.prog||"mine"),was=it.lv,o=rcGrade(D,it,r);rcSave(D);
  if(o.star){   // 처음으로 다섯 계단을 마침 → 새 별
    rcQuiet();const go=()=>rcMove(1,true);
    rcAsk("하늘에 새 별이 떴어요",[el("div",{className:"rc-newstar",innerHTML:rcStarSvg(it,4)}),el("p",{textContent:"다음 복습은 내일이에요"}),el("p",{className:"th-what",textContent:RC.gift})],
      [["하늘 보러 가기",()=>{rcCardClose();rcSky(it.id)},true],["다음 카드",go]],go);return}
  if(!was&&r==="miss"){toast("괜찮아요. 처음 계단부터 다시 걸어요");rcDraw();return}
  if(!was&&r==="meh"){toast("오늘 한 번 더 떠올려 봐요");rcDraw();return}
  if(r==="miss"&&it.again){if(R.review)R.list.push(it);toast(R.review?"괜찮아요. 잠시 뒤 한 번 더 떠올려 봐요":"괜찮아요. 오늘 한 번 더 떠오를 거예요")}
  else toast(`다음 복습은 ${rcWhen(rcToday(),it.due)}예요`);
  rcMove(1,true);
}
function rcMove(d,done){   // 옆 카드로. done = 채점하고 넘어감
  const i=R.i+d;
  if(i<0||i>=R.list.length){
    if(!done){toast(d>0?"마지막 구절이에요":"첫 구절이에요");return false}
    if(R.review)toast("오늘 복습을 마쳤어요 ✦");
    rcCardClose();return true}
  R.i=i;rcDraw(d);return true;
}
{ // 카드를 옆으로 밀기: 말씀이 손가락을 조금 따라오다가 60px 넘으면 다음·이전 구절
  let s=null;
  rcCardEl.addEventListener("touchstart",e=>{s=e.touches.length===1&&R?{x:e.touches[0].clientX,y:e.touches[0].clientY,d:0,on:false}:null},{passive:true});
  rcCardEl.addEventListener("touchmove",e=>{
    if(!s||e.touches.length!==1)return;const dx=e.touches[0].clientX-s.x,dy=e.touches[0].clientY-s.y;
    if(!s.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){s=null;return}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.5)return;s.on=true}
    if(e.cancelable)e.preventDefault();s.d=dx;const n=rcCardEl.querySelector(".cin");if(n){n.getAnimations().forEach(a=>a.finish());n.style.transform=`translateX(${Math.max(-44,Math.min(44,dx*.6))}px)`}
  },{passive:false});
  const up=()=>{const q=s;s=null;if(!q?.on)return;const n=rcCardEl.querySelector(".cin");if(Math.abs(q.d)>60&&rcMove(q.d<0?1:-1))return;
    if(n?.style.transform){n.animate([{transform:n.style.transform},{transform:"none"}],{duration:220,easing:"ease-out"});n.style.transform=""}};
  rcCardEl.addEventListener("touchend",up);rcCardEl.addEventListener("touchcancel",up);
}
function rcQuiet(){   // 이 카드의 소리·마이크 멈춤
  if(!rcS)return;clearTimeout(rcS.t);clearTimeout(rcS.q);if(rcS.play){rcS.play=0;ttsStop()}if(rcS.mode==="listen"){listenStop();vfStop()}
}
function rcCardClose(){rcQuiet();rcRun++;R=rcS=null;rcCardEl.classList.remove("on");rcCardEl.textContent="";rcWake(false);if(rcEl.classList.contains("on"))rcPaint();if(rcSkyEl.classList.contains("on"))rcSky();rcTheme();rcBar()}
async function rcWake(on){   // 연습하는 동안 화면이 저절로 꺼지지 않게
  try{if(on){rcLock||=await navigator.wakeLock?.request("screen");if(!R){rcLock?.release();rcLock=null}}else{const l=rcLock;rcLock=null;await l?.release()}}catch{rcLock=null}
}

/* ── ⑦ 하늘 ── 외운 구절마다 별 하나. 자리·기울기·빛살 길이는 구절 id로 정해져 늘 같음 */
const rcRnd=(id,k)=>rcHash(id+"|"+k)/4294967296;
function rcStarSvg(i,lv=i.lv){   // 별빛: 흰 점 → 금빛 원 → 빛무리 두 겹 → 가는 빛살(세로 가장 김, 대각선은 짧고 흐리게)
  const r=k=>rcRnd(i.id,k);
  return `<svg class="rc-sv" viewBox="-50 -50 100 100" aria-hidden="true" style="--tl:${(-8+16*r("t")).toFixed(1)}deg;--ry:${(.86+.28*r("y")+lv*.02).toFixed(2)};--rx:${(.6+.22*r("x")+lv*.02).toFixed(2)};--rd:${(.34+.16*r("d")).toFixed(2)}"><use href="#rc-star"/></svg>`;
}
const RC_DEFS='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="rcg1"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".55"/><stop offset=".45" stop-color="#ffd98a" stop-opacity=".16"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><radialGradient id="rcg2"><stop offset="0" stop-color="#fff6da" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe2a0" stop-opacity=".42"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><radialGradient id="rcg3"><stop offset="0" stop-color="#fffdf4"/><stop offset=".3" stop-color="#fff0c4" stop-opacity=".85"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>'
  +'<symbol id="rc-star" overflow="visible"><circle r="34" fill="url(#rcg1)"/><circle r="15" fill="url(#rcg2)"/><g class="rc-dg"><path d="M0-48C.7-6 6-.7 48 0 6 .7.7 6 0 48-.7 6-6 .7-48 0-6-.7-.7-6 0-48z" fill="url(#rcg3)" transform="rotate(45)"/></g><path class="rc-ry" d="M0-48Q1.5-3 2.4 0 1.5 3 0 48-1.5 3-2.4 0-1.5-3 0-48z" fill="url(#rcg3)"/><path class="rc-rx" d="M-48 0Q-3 1.5 0 2.4 3 1.5 48 0 3-1.5 0-2.4-3-1.5-48 0z" fill="url(#rcg3)"/><circle r="4.6" fill="#ffe7ab"/><circle r="2.7" fill="#fff"/></symbol></svg>';
document.body.insertAdjacentHTML("beforeend",RC_DEFS);
function rcStairSvg(){   // 그림이 없을 때 대신 그리는 '천국의 계단' 9칸
  const n=9,w=360/n;let s='<svg class="rc-steps" viewBox="0 0 373 110" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rcsf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9843f"/><stop offset="1" stop-color="#2a2114"/></linearGradient></defs>';
  for(let i=0;i<n;i++){const x=i*w,y=101-9-i*9,o=(.35+.65*i/(n-1)).toFixed(2);s+=`<g opacity="${o}"><path d="M${x} ${y}h${w}v120h${-w}z" fill="url(#rcsf)"/><path d="M${x} ${y}l13-11h${w}l-13 11z" fill="#f4e8c8"/><path d="M${x} ${y}h${w}M${x+w} ${y}v120" stroke="#fff3cf" stroke-width=".8" opacity=".8" fill="none"/></g>`}
  return s+"</svg>";
}
/* 말씀 별자리(2026-12-31 제이쌤): 한 프로그램 = 별자리 하나. 방금 외운(복습한) 별자리가 맨 앞에 또렷하고, 날이 지날수록 작아지고 초점이 흐려지며 뒤로 밀림(rcFar).
   복습할 때가 된 별은 그 별만 앞으로 떠올라(.up) 복습할 때까지 남아 있음. 뒤의 별자리를 누르면 잠깐 앞으로 나옴 */
const RC_SHAPE={   // 뜻에 맞춘 모양(0~200, 절 차례). 없는 것은 rcShape가 겹치지 않는 물결로
  star43:[[100,100]],star28:[[70,160],[130,46]],star26:[[52,186],[72,100],[100,20],[128,100],[148,186]],   // 요 3:16 · 좁은 문 · 기도하는 손
  star16:[[62,62],[88,22],[128,34],[132,80],[118,132],[106,190]],star56:[[100,178],[28,84],[100,58],[172,84]],   // 목자의 지팡이 · 하트
  star59:[[100,12],[150,34],[176,40],[170,104],[140,154],[100,188],[60,154],[30,104],[24,40]],   // 방패
  star11:[[8,184],[8,128],[8,72],[20,34],[46,16],[72,34],[84,72],[84,128],[84,184],[116,184],[116,128],[116,72],[128,34],[154,16],[180,34],[192,72],[192,184]]};   // 두 돌판
const RC_LOOP=["star56","star59"];   // 끝과 처음도 잇는 것
const rcShape=(id,n)=>RC_SHAPE[id]?.length===n?RC_SHAPE[id]:n<2?[[100,100]]:Array.from({length:n},(_,i)=>[24+152*i/(n-1),100+46*Math.sin(i*1.9+rcRnd(id,"s")*6)+26*(rcRnd(id,"y"+i)-.5)]);
function rcSkies(D,t){   // 별자리 묶음: 앞(방금 본 것)부터
  const used=new Set(),out=[],add=(id,name,stars)=>{const on=stars.filter(i=>i?.lv>0);if(!on.length)return;on.forEach(i=>used.add(i.id));out.push({id,name,stars,far:Math.min(...on.map(i=>rcFar(i,t))),last:on.map(i=>i.last||"").sort().at(-1)})};
  for(const p of rcProgs||[])add(p.id,p.title,p.verses.map(v=>{const i=rcHas(D,v);return i&&(i.program===p.id||D.progs[p.id])?i:null}));
  const rest=D.items.filter(i=>i.lv>0&&!used.has(i.id));
  for(let k=0;k<rest.length;k+=RC.group)add("mine"+k,RC_MINE.title+(k?" "+(k/RC.group+1):""),rest.slice(k,k+RC.group));
  return out.sort((a,b)=>a.far-b.far||(a.last<b.last?1:a.last>b.last?-1:0));
}
const RC_BACK=[[.2,.22],[.81,.2],[.14,.5],[.87,.46],[.5,.13],[.17,.69],[.85,.62],[.36,.8],[.33,.13],[.67,.12]];   // 뒤쪽 자리(가까운 순서)
const RC_UP=[[],[[.5,.44]],[[.5,.38],[.31,.6]],[[.5,.32],[.29,.5],[.68,.58]],[[.36,.3],[.68,.4],[.3,.53],[.66,.64]],[[.5,.25],[.27,.38],[.66,.42],[.33,.58],[.68,.65]]];   // 떠오른 별 자리(개수마다)
async function rcSky(fresh=""){
  if(!rcProgs)await rcLoadProgs();
  const t=rcToday(),D=rcRead(),S=D.items.filter(i=>i.lv>0),due=rcDue(D,t),dueId=new Set(due.map(i=>i.id)),G=rcSkies(D,t);
  let focus=fresh?G.find(g=>g.stars.some(i=>i?.id===fresh))?.id||"":"",hits=[];   // focus = 손으로 앞으로 불러낸 별자리
  const box=thDiv("rc-box"+(RC.stairs?"":" plain"));
  const drawn=()=>{box.classList.add("plain");let d="";for(let k=0;k<90;k++)d+=`<circle cx="${(rcRnd("dust",k)*100).toFixed(1)}" cy="${(rcRnd("dusty",k)*100).toFixed(1)}" r="${(.08+.2*rcRnd("dustr",k)).toFixed(2)}" opacity="${(.25+.5*rcRnd("dusto",k)).toFixed(2)}"/>`;
    box.insertAdjacentHTML("afterbegin",`<svg class="rc-dust" viewBox="0 0 100 100" preserveAspectRatio="none" fill="#dfe6ff" aria-hidden="true">${d}</svg>${RC.stairs?rcStairSvg():""}`)};
  if(RC.stairs)box.append(el("img",{alt:"",className:"rc-bg",src:"img/recite/sky.webp?v=1",draggable:false,onerror(){this.remove();drawn()}}));else drawn();
  const star=(i,size,cls="")=>{const b=thBtn("rc-star"+cls,()=>rcTell(i));b.innerHTML=rcStarSvg(i);b.dataset.id=i.id;b.dataset.lv=i.lv;b.setAttribute("aria-label",rcKo(i));
    b.style.cssText=`--s:${size}px;--o:${(.7+.06*(i.lv-1)).toFixed(2)};--tw:${(3+3*rcRnd(i.id,"w")).toFixed(2)}s;--td:-${(6*rcRnd(i.id,"q")).toFixed(2)}s`;return b};
  for(const g of G){
    const P=g.P=rcShape(g.id,g.stars.length),n=P.length,on=k=>g.stars[k]?.lv>0,loop=RC_LOOP.includes(g.id)&&n>2;let d="";
    for(let k=0;k<n-1+(loop?1:0);k++)if(on(k)&&on((k+1)%n))d+=`M${P[k]}L${P[(k+1)%n]}`;
    g.el=thDiv("rc-cs");g.el.dataset.cs=g.id;
    g.el.innerHTML=`<svg viewBox="0 0 200 200" aria-hidden="true"><path d="${d}"/>${P.map((p,k)=>on(k)&&!dueId.has(g.stars[k].id)?"":`<circle cx="${p[0]}" cy="${p[1]}" r="2.4"/>`).join("")}</svg>`;   // 작은 점 = 아직 안 외운 절, 앞으로 떠오른 별의 빈자리
    g.stars.forEach((i,k)=>{if(!on(k)||dueId.has(i.id))return;const b=star(i,Math.round((44+6*i.lv)*(n>10?.62:1)),i.id===fresh?" new":"");b.style.left=P[k][0]+"px";b.style.top=P[k][1]+"px";g.el.append(b)});
    const nm=thBtn("rc-nm",()=>{focus=g.id;lay()},g.name);nm.setAttribute("aria-label",g.name+" 앞으로");g.el.append(nm);box.append(g.el);
  }
  const ups=due.map((i,k)=>{const b=star(i,due.length<3?(k?84:120):78," up");b.append(el("b",{textContent:rcRef(i)+(due.length<3&&!k?" · 오늘 다시 만나요":"")}));box.append(b);return b});
  const go=thBtn("rc-meet",()=>rcReview(),`떠오른 별 ${due.length}개 만나기`);if(due.length)box.append(go);
  box.append(el("p",{className:"rc-tip",innerHTML:S.length?due.length?"<span>잊을 때쯤 된 별이 앞으로 떠올랐어요</span>":"<span>외운 지 오래된 별은 뒤로 물러나고,</span> <span>잊을 때쯤 다시 떠올라요</span>":"다섯 계단을 다 오르면 여기에 첫 별이 떠요"}));
  function lay(pre){   // 자리·크기·흐림 넣기(바뀌면 css가 미끄러지듯 옮겨 줌)
    const W=box.clientWidth,H=box.clientHeight,u=Math.min(W/320,H/500,1.7),front=focus||(due.length?"":G[0]?.id);let k=0;hits=[];
    for(const g of G){const f=g.id===front,q=Math.min(1,k/8);let x=.5,y=.42,z=1.05*u,blur=0,o=1;
      if(f){if(!focus){z*=1-.3*g.far;blur=1.2*Math.max(0,g.far-.3);o=1-.3*g.far}}   // 맨 앞이라도 오래되면 조금 물러남
      else{[x,y]=RC_BACK[k]||[.1+.8*rcRnd(g.id,"x"),.1+.5*rcRnd(g.id,"z")];const m=Math.max(g.far,q);z=u*RC.far*(1-.5*m);blur=RC.blur*(.45+.55*m);o=.66-.32*m;k++}
      g.el.classList.toggle("front",f);g.el.querySelectorAll(".rc-star").forEach(b=>b.tabIndex=f?0:-1);g.el.style.cssText=`transform:translate(${(x*W).toFixed(1)}px,${(y*H).toFixed(1)}px) scale(${(pre?z*.8:z).toFixed(3)});filter:${blur?`blur(${(blur/z).toFixed(1)}px)`:"none"};opacity:${pre?0:o.toFixed(2)};z-index:${f?5:1}`;
      if(f)g.stars.forEach((i,n)=>{if(i?.lv>0&&!dueId.has(i.id))hits.push([x*W+(g.P[n][0]-100)*z,y*H+(g.P[n][1]-100)*z,34,()=>rcTell(i)])});
      else hits.push([x*W,y*H,Math.max(34,100*z),()=>{focus=g.id;lay()},1]);
    }
    ups.forEach((b,n)=>{const [x,y]=(RC_UP[due.length]||[])[n]||[.2+.6*rcRnd(due[n].id,"x"),.25+.4*rcRnd(due[n].id,"z")];b.style.left=x*W+"px";b.style.top=y*H+"px";b.classList.toggle("on",!pre&&!focus);b.inert=!!focus;if(!focus)hits.push([x*W,y*H+10,46,()=>rcTell(due[n])])});
  }
  // 누른 자리에서 가장 가까운 별(없으면 뒤쪽 별자리). 빈 하늘이면 처음 모습으로
  box.onclick=e=>{if(e.target.closest("button"))return;const r=box.getBoundingClientRect();let best=null,d=1e9;for(const h of hits){const q=Math.hypot(r.left+h[0]-e.clientX,r.top+h[1]-e.clientY);if(q<h[2]&&q+(h[4]?1e3:0)<d){d=q+(h[4]?1e3:0);best=h}}
    rcTellOff();if(best)best[3]();else if(focus){focus="";lay()}};
  const back=thBtn("rc-x",()=>rcSkyClose());back.append(cardIcon("back"));back.setAttribute("aria-label","뒤로");rcSkyEl.setAttribute("aria-label",RC.skyName);
  rcSkyEl.replaceChildren(thDiv("rc-skytop",back,el("h1",{textContent:RC.skyName}),el("p",{className:"rc-nums",innerHTML:`<span>외운 구절 <b>${S.length}</b></span><span>오늘 뜬 별 <b>${S.filter(i=>i.first===t).length}</b></span>`})),box,thDiv("rc-tell"));
  rcSkyEl.classList.add("on");rcTheme();rcSkyEl.lay=lay;lay(true);box.offsetWidth;lay();
}
addEventListener("resize",()=>{if(rcSkyEl.classList.contains("on"))rcSkyEl.lay?.()});
function rcTellOff(){rcSkyEl.querySelector(".rc-tell")?.classList.remove("on");rcSkyEl.querySelectorAll(".rc-star.sel").forEach(b=>b.classList.remove("sel"))}
async function rcTell(i){   // 별을 누르면: 주소 + 글 + [복습]
  const n=rcSkyEl.querySelector(".rc-tell"),t=rcToday();try{await book("ko",i.b)}catch{}
  const s=[];for(let v=i.v1;v<=i.v2;v++){const t=data.ko[i.b]?.[i.c]?.[v];if(!ttsSkip(t))s.push(t)}
  n.replaceChildren(thDiv("",el("b",{textContent:rcKo(i)}),el("small",{textContent:i.again===t?"오늘 한 번 더":`다음 복습 ${rcWhen(t,i.due)}`})),el("p",{textContent:s.join(" ")}),thBtn("rc-again",()=>rcPractice({list:[i],i:0,prog:i.program,review:true}),"복습"));
  n.classList.add("on");rcSkyEl.querySelectorAll(".rc-star").forEach(b=>b.classList.toggle("sel",b.dataset.id===i.id));
}
function rcSkyClose(){rcSkyEl.classList.remove("on");rcSkyEl.textContent="";if(rcEl.classList.contains("on"))rcPaint();rcTheme()}


/* ── ⑧ 여닫기 ── rcOpen() = 암송 첫 화면(첫 화면 [암송]·일정관리), 둘째 값 = 첫 화면을 닫은 뒤 할 일, rcOpen(true) = 오늘 복습 바로 시작 */
const rcOn=()=>[rcEl,rcSkyEl,rcCardEl].some(x=>x.classList.contains("on"));
function rcHush(){   // 다른 화면의 자동넘김·읽어주기·음성인식은 멈춤
  if(typeof tfSetMode==="function"){if(tfMode!=="man")tfSetMode("man");tfEarForget()}
  raStop();if(cardV!==null)stopAuto();ttsStop();
}
let rcAfter=null;
async function rcOpen(review,after=null){
  rcAfter=after;rcHush();rcEl.classList.add("on");rcEl.scrollTop=0;rcTheme();rcPaint();ttsWarm();   // AI 엔진은 암송 첫 화면에서 미리 켜 둠
  if(!rcProgs?.length){await rcLoadProgs();if(rcEl.classList.contains("on"))rcPaint()}
  if(review===true)rcReview();else if(rcEl.classList.contains("on"))gdVisit("recite");   // 처음이면 오늘이 안내(js/guide.js)
}
function rcClose(){rcSheetClose();rcEl.classList.remove("on");rcTheme();rcBar();if(typeof tongHomeOn==="function"&&tongHomeOn())thPaintCur();const f=rcAfter;rcAfter=null;f?.()}
function rcTheme(){if(rcCardEl.classList.contains("on"))setThemeColor("#e8dbbb");else if(rcOn()||typeof tongHomeOn==="function"&&tongHomeOn())setThemeColor("#121a2b");else applyLook()}
function rcBack(){   // 폰 ◁·Esc: 맨 위 것부터 하나씩. 닫은 게 있으면 true(js·tong/js main.js popstate)
  if(!rcOn())return false;
  const ask=$(".ask-shade");if(ask){ask.click();return true}
  if(rcCardEl.classList.contains("on"))rcCardClose();else if(rcSkyEl.classList.contains("on"))rcSkyClose();else if(!rcSheetClose())rcClose();
  return true;
}
addEventListener("keydown",e=>{   // 키보드: Esc = 닫기, ←→ = 옆 구절(밑에 깔린 읽기 화면이 넘어가지 않게 여기서 막음)
  if(!rcOn())return;
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();rcBack()}
  else if(/^Arrow/.test(e.key)){e.stopPropagation();if(R&&!$(".ask-shade")&&/Left|Right/.test(e.key)){e.preventDefault();rcMove(e.key==="ArrowRight"?1:-1)}}
},true);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){if(rcS?.play){rcQuiet();rcGuide()}}   // 화면이 꺼지면 듣기 멈춤(읽어주기와 같게)
  else{if(R){rcLock=null;rcWake(true)}else if(rcEl.classList.contains("on"))rcPaint()}   // 날짜가 바뀌었을 수 있음
});
