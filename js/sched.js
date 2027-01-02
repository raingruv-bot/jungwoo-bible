/* 별성경 — js/sched.js : 일정관리(2026-12-31 제이쌤 확정 시안 '일정 1~5'·'일정관리 메인'·'일정 넣기 창')
   첫 화면(js/first.js) 아래 [일정관리]에서 열려요. 덮는 화면 #sc 하나 안에 = 주간/월간 메인 + 첫 설정 4장(.sc-set) + 아래에서 올라오는 창(.ol-sheet: 여쭙기·일정 넣기·예배 하나 고치기)
   차례: ① 저장·시간·날짜  ② 디데이 글  ③ 그날의 일정 모으기  ④ 메인(주간·월간)  ⑤ 첫 설정  ⑥ 일정 넣기 창  ⑦ 열고 닫기·◁
   저장 "schedule" = {asked 첫 설정을 이미 물었는지, sameTimeForAll, view:"week"|"month" 마지막에 본 쪽,
     services:[{day:"mon"~"sun", kind:"dawn"|"noon"|"eve", label, time:"19:00"}], serve:[{label, days:[…], time}],
     custom:[{id, kind:"bday"|"meet"|"anniv"|"etc", title, year, month, day, lunar, time, repeat:"once"|"week"|"month"|"year", previewDays:3|7|30|90|9999(오늘부터 = 만든 날부터 늘), dd 디데이로 지정했는지, ddNext 해마다 다음 날로 다시 셀지(저장할 때 앞날이었던 매년 일정), tapeColor 디데이 테이프 색(SC_TAPE, null = 저절로)}]}
     (2026-12-31 제이쌤: 디데이는 종류가 아니라 어떤 일정에나 붙이는 표시. 옛 kind "dday"는 scClean이 기념일·그 밖의 일 + dd로 바꿈)
     폰 안에만. 시간은 "19:00"으로 저장하고 보여 줄 때만 "PM 7:00". 통독·암송은 저장하지 않고 그때그때 계산(js/programs.js·js/recite.js)
   아직 안 하는 것(메모): 폰 달력 가져오기·알림(APK 뒤), 같은 교회 시간 추천·교회 홈페이지에서 시간 읽기·전국 교회 시간표(서버나 AI가 생길 때).
   previewDays = 첫 화면 '다가오는 일정'에 며칠 전부터 보일지. 예배·봉사도 첫 화면에 보임(2026-12-31 제이쌤, js/first.js hmSched) */

/* ── ① ── */
const SC_DAYS=[["mon","월","월요일"],["tue","화","화요일"],["wed","수","수요일"],["thu","목","목요일"],["fri","금","금요일"],["sat","토","토요일"],["sun","주","주일"]],SC_KEYS=SC_DAYS.map(d=>d[0]);
const SC_KIND={dawn:"06:00",noon:"11:00",eve:"19:00"};   // 처음 채워 두는 시간(제이쌤 기본값)
const SC_OFTEN={dawn:["05:00","05:30","06:00","06:30"],noon:["09:00","10:00","11:00","11:30"],eve:["19:00","19:30","20:00","21:00"]};   // 자주 쓰는 시간 칩
const SC_MIN=0,SC_MAX=1410,SC_STEP=30;   // 밤 12:00 ~ 밤 11:30, 30분씩(AM·PM을 눌러 12시간을 오갈 수 있게 하루 전체, 2027-01-03)
/* 봉사·모임에서 고르는 것(2026-12-31 제이쌤: 기도회·QT + 여러 교회 사역 안내를 조사해 더함): [묶음 이름, 꼬리표(SC_TAG), 항목들]. 더하려면 여기 한 낱말만 */
const SC_SERVES=[["기도·말씀","pray",["기도회","중보기도","QT","성경공부·제자훈련"]],["모임","group",["구역·셀 모임","남·여전도회","청년·부서 모임"]],["봉사·연습","serve",["찬양팀 연습","성가대 연습","주일학교 교사","안내·새가족","방송·음향","식당 봉사","차량·주차","청소·꽃꽂이","전도·심방"]]];
const SC_SERVE=SC_SERVES.flatMap(g=>g[2]),SC_SERVE_MAX=10,scServeTag=label=>SC_SERVES.find(g=>g[2].includes(label))?.[1]||"serve";   // 직접 입력한 것은 '봉사'
const SC_TAG={worship:["예배","#8a6a22"],serve:["봉사","#2f5f8a"],pray:["경건","#6a4f8f"],group:["모임","#3f6f6a"],tong:["통독","#5f6e33"],recite:["암송","#94690f"],bday:["생일","#b5476a"],meet:["약속","#5b6275"],anniv:["기념일","#94690f"],etc:["그 밖","#5f6e33"]};
// 디데이 테이프 색(2027-01-03 제이쌤): [이름, 바탕, 글씨]. 안 고르면 생일 분홍 · 다가오는 날 하늘 · 지난 날 민트
const SC_TAPE={pink:["분홍","#f6cdd8","#7a2440"],sky:["하늘","#c8dcf0","#1f3f66"],mint:["민트","#bfe6d6","#1d5a48"],lemon:["레몬","#f6e7a1","#6b5310"],lav:["라벤더","#dcd0f0","#46306e"]};
const scTape=(ev,n)=>SC_TAPE[ev.tapeColor]?ev.tapeColor:ev.kind==="bday"?"pink":n<0?"mint":"sky";
const SC_ADD=[["bday","생일","누구 생일인가요?","예) ○○ 집사님","year"],["meet","약속","무슨 약속인가요?","예) 교회 식구들과 점심","once"],["anniv","기념일","무슨 날인가요?","예) 세례 받은 날","year"],["etc","그 밖의 일","무슨 일인가요?","예) 구역 예배 준비","once"]];
const SC_REP=[["once","한 번만"],["week","매주"],["month","매월"],["year","매년"]],SC_PRE=[[3,"3일 전"],[7,"일주일 전"],[30,"한 달 전"],[90,"3개월 전"],[9999,"오늘부터"]];   // 첫 화면에 미리 보여 주기(2027-01-03 제이쌤). 처음 값은 일주일 전
const scMin=s=>{const [h,m]=s.split(":").map(Number);return h*60+m},scHm=t=>`${String(t/60|0).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`;
const scTime=s=>{const t=scMin(s),h=t/60|0;return `${h<12?"AM":"PM"} ${h%12||12}:${String(t%60).padStart(2,"0")}`};   // "19:00" → "PM 7:00"(2027-01-03 제이쌤, 예전 "오후 7:00")
const scMove=(s,d)=>scHm(Math.max(SC_MIN,Math.min(SC_MAX,scMin(s)+d*SC_STEP)));
const scLabel=(day,kind)=>kind==="dawn"?"새벽예배":day==="sun"?(kind==="noon"?"주일 낮예배":"주일 저녁예배"):day==="wed"?"수요예배":day==="fri"?"금요기도회":"저녁예배";
const scYmd=(y,m,d)=>`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`,scDim=(y,m)=>new Date(y,m,0).getDate();   // 그 달의 날 수
const scLong=s=>{const x=hmDate(s);return `${x.y}년 ${x.m}월 ${x.d}일 ${SC_DAYS[x.w][2]}`};
const scOldDd=x=>x.kind!=="dday"?x:x.ddMode==="plus"?{...x,kind:"anniv",repeat:"year",dd:true,ddNext:false}:x.yearly===false?{...x,kind:"anniv",repeat:"once",dd:true}:{...x,kind:"anniv",repeat:"year",dd:true,ddNext:true};   // 옛 디데이
function scClean(o){   // 빠지거나 깨진 칸이 있어도(옛 기록 파일 등) 화면이 멈추지 않게
  o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};
  const arr=x=>Array.isArray(x)?x.filter(e=>e&&typeof e==="object"):[],s=(x,n=30)=>typeof x==="string"?x.trim().slice(0,n):"",tm=(x,d)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x)?x:d,int=(x,a,z)=>Number.isInteger(x)&&x>=a&&x<=z;
  return {...o,asked:o.asked===true,sameTimeForAll:o.sameTimeForAll!==false,view:o.view==="month"?"month":"week",
    services:arr(o.services).filter(x=>SC_KEYS.includes(x.day)&&SC_KIND[x.kind]).map(x=>({day:x.day,kind:x.kind,label:s(x.label)||scLabel(x.day,x.kind),time:tm(x.time,SC_KIND[x.kind])})),
    serve:arr(o.serve).map(x=>({label:s(x.label),days:SC_KEYS.filter(k=>Array.isArray(x.days)&&x.days.includes(k)),time:tm(x.time,"19:00")})).filter(x=>x.label&&x.days.length).slice(0,SC_SERVE_MAX),
    custom:arr(o.custom).map(scOldDd).filter(x=>SC_ADD.some(a=>a[0]===x.kind)&&s(x.title)&&int(x.month,1,12)&&int(x.day,1,31)).map((x,i)=>({id:s(x.id)||"c"+i+x.month+x.day+x.kind,kind:x.kind,title:s(x.title),year:int(x.year,1900,2200)?x.year:new Date().getFullYear(),month:x.month,day:x.day,lunar:x.lunar===true,
      time:x.kind==="meet"||x.kind==="etc"?tm(x.time,"12:30"):null,repeat:SC_REP.some(r=>r[0]===x.repeat)?x.repeat:"once",previewDays:x.previewDays===0?3:SC_PRE.some(p=>p[0]===x.previewDays)?x.previewDays:7,dd:x.dd===true,ddNext:x.ddNext===true,tapeColor:SC_TAPE[x.tapeColor]?x.tapeColor:null}))};
}
const scRead=()=>scClean(load("schedule",null)),scSave=D=>stash("schedule",D);
const scEdit=fn=>{const D=scRead();fn(D);scSave(D);return D};   // 늘 새로 읽어 고치고 바로 저장
// 복원하기 › 합치기(js/backup.js): 예배·봉사 시간표는 지금 것(없으면 파일 것), 넣은 일정은 합침(같은 일정이면 지금 것)
function scMerge(mine,file){
  const a=scClean(mine),b=scClean(file),f=!a.services.length&&!a.serve.length,m=new Map([...b.custom,...a.custom].map(x=>[x.id,x]));
  return {...a,...(f?{services:b.services,serve:b.serve,sameTimeForAll:b.sameTimeForAll}:{}),asked:a.asked||b.asked,custom:[...m.values()]};
}

/* ── ② 디데이 ── */
// 받침: 0 없음, 8 = ㄹ, 그 밖 = 있음. 숫자·영어로 끝나면 읽는 소리로(1 일·7 칠·8 팔 = ㄹ / 0·3·6 = 받침)
function scJong(w){
  const c=(w.replace(/[^0-9A-Za-z가-힣]+$/,"").slice(-1)||w.slice(-1)),n=c.charCodeAt(0)-0xAC00;
  return n>=0&&n<=11171?n%28:/[178lLrR]/.test(c)?8:/[036mMnN]/.test(c)?1:0;
}
const scRo=w=>[0,8].includes(scJong(w))?"로":"으로",scYe=w=>scJong(w)?"이에요":"예요";
/* 디데이가 가리키는 날: 되풀이하는 일정(생일·음력·매주·매월, 앞날로 넣은 매년)은 다음에 돌아오는 날, 나머지는 적은 그날.
   그날이 아직이면 "…까지 N일", 지났으면 "…부터 N일째"로 저절로 바뀜 */
function scTarget(ev,t=rcDate()){
  const base=scYmd(ev.year,ev.month,Math.min(ev.day,scDim(ev.year,ev.month)));
  if(ev.lunar){
    const one=ev.repeat==="once",y=one?ev.year:+t.slice(0,4),L=(one?[y-1,y]:[y-1,y,y+1]).map(k=>lunarToSolar(k,ev.month,ev.day)).filter(Boolean);
    return (one?L.find(s=>+s.slice(0,4)===y):L.find(s=>s>=t))||base;
  }
  if(ev.repeat==="week"||ev.repeat==="month"||ev.repeat==="year"&&(ev.kind==="bday"||ev.ddNext)){
    let s=ev.kind!=="bday"&&base>t?base:t;
    for(let i=0;i<367;i++,s=rcPlus(s,1))if(scHit(ev,s))return s;
  }
  return base;
}
const scName=ev=>ev.kind==="bday"&&!/생일|생신/.test(ev.title)?ev.title+" 생일":ev.title;
function scDd(ev,t=rcDate(),name=scName(ev)){   // {n 남은 날(지났으면 음수), text}
  const n=rcDays(t,scTarget(ev,t)),num=n=>n.toLocaleString("ko-KR");
  return {n,text:n===0?`오늘이 ${name}${scYe(name)}!`:n>0?`${name}까지 ${num(n)}일`:`${name}${scRo(name)}부터 ${num(1-n)}일째`};
}
const SC_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.5l7.1-.6z"/></svg>';
const SC_SPROUT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.800 22v-8.200C5.500 13.800 2.500 11 2 5.500c5.300-.3 8.600 1.900 9.800 5.600C12.900 6.600 16.200 3.400 22 3c0 6.300-3.300 10.300-8.800 10.700V22z"/></svg>';
// 생일은 짧게: 케이크 + "○○님 -349일"(2027-01-03 제이쌤). 그날은 "오늘이 ○○님 생일이에요!"
const SC_CAKE='<svg class="cake" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff9d1f" d="M12 .6c1.500 1.700 2.100 2.600 2.100 3.600a2.100 2.100 0 0 1-4.200 0c0-1 .6-1.900 2.100-3.600z"/><path fill="#ffe27a" d="M12 2.900c.7.8 1 1.200 1 1.700a1 1 0 0 1-2 0c0-.5.3-.9 1-1.700z"/><path fill="#3f8fd6" d="M10.900 6.200h2.200V11h-2.200z"/><g stroke="#8a4b2a" stroke-width="1" stroke-linejoin="round"><path fill="#f0b65a" d="M3.200 13h17.600v8.200H3.200z"/><path fill="#fffdf6" d="M5.400 10.200h13.200a2.400 2.400 0 0 1 2.400 2.400v1.800c0 1.900-3 1.900-3 0 0 2.900-4 2.900-4 0 0 1.900-4 1.900-4 0 0 2.900-4 2.900-4 0 0 1.900-3 1.900-3 0v-1.800a2.400 2.400 0 0 1 2.400-2.400z"/></g><path fill="#c8642f" d="M3.700 18.300h16.600v1.200H3.700z"/><circle cx="6.800" cy="9.300" r="2" fill="#e5384f"/><circle cx="17.200" cy="9.300" r="2" fill="#e5384f"/><path fill="#8a4b2a" d="M1.500 21h21v1.600h-21z"/></svg>';
const ddShort=x=>x.ev.kind==="bday"&&x.n>0?`${x.ev.title.replace(/\s*(생일|생신)$/,"")||x.ev.title} -${x.n}일`:x.text;
/* 디데이 한 줄 = 오늘의 말씀보다 얇은 뜯은 테이프(2027-01-03 제이쌤, 모양은 css/first.css .dd). 첫 화면(home)에서는 '미리 보여 주기'로 고른 기간 안에 든 것만(2027-01-03), 지난 날부터 세는 것은 늘. 일정관리 주간 맨 위에는 모두: 넘치면 옆으로 밀어서 봄. 다가오는 날(가까운 순) → 지난 날(최근 순) */
function ddRow(home){
  const L=scRead().custom.filter(x=>x.dd).map(ev=>({ev,...scDd(ev)})).filter(x=>!home||x.n<=x.ev.previewDays);
  L.sort((a,b)=>(a.n<0)-(b.n<0)||(a.n<0?b.n-a.n:a.n-b.n));
  if(!L.length)return null;
  const box=el("div",{className:"dd-in"},...L.map(x=>{const k=scTape(x.ev,x.n),b=fsBtn("dd",()=>scAdd(x.ev),fsHtml("ic",x.ev.kind==="bday"?SC_CAKE:x.n<0?SC_SPROUT:SC_STAR.replace("<svg",'<svg class="gold"')),ddShort(x));b.dataset.tape=k;b.style.setProperty("--tape",SC_TAPE[k][1]);b.style.setProperty("--ink2",SC_TAPE[k][2]);b.setAttribute("aria-label",x.text);b.dataset.id=x.ev.id;return b}));
  const row=el("div",{className:"dd-row"},box);row.setAttribute("role","group");row.setAttribute("aria-label","디데이, 옆으로 밀어서 더 보기");
  const fade=()=>row.classList.toggle("more",box.scrollLeft<box.scrollWidth-box.clientWidth-4);
  box.addEventListener("scroll",fade,{passive:true});requestAnimationFrame(fade);document.fonts?.ready.then(fade);
  return row;
}

/* ── ③ 그날(date)의 일정 ── [{k 꼬리표, text, time, go}]. 시간 없는 것(생일 등) → 시간순 → 통독 → 암송 */
function scHit(ev,s){   // 넣은 일정 ev가 날짜 s에 있나
  const {y,m,d,w}=hmDate(s),clamp=(yy,mm)=>Math.min(ev.day,scDim(yy,mm));
  if(ev.lunar)return (ev.repeat!=="once"||y===ev.year)&&(lunarToSolar(y,ev.month,ev.day)===s||lunarToSolar(y-1,ev.month,ev.day)===s);
  if(ev.repeat==="year"&&(ev.kind==="bday"||ev.kind==="anniv"))return m===ev.month&&d===clamp(y,m);   // 생일·기념일은 해가 없음
  const base=scYmd(ev.year,ev.month,clamp(ev.year,ev.month));if(s<base)return false;
  return ev.repeat==="week"?w===hmDate(base).w:ev.repeat==="month"?d===clamp(y,m):ev.repeat==="year"?m===ev.month&&d===clamp(y,m):s===base;
}
function scOn(){return sc.classList.contains("on")}
function scDay(s,D,daily=true){
  const t=rcDate(),key=SC_KEYS[hmDate(s).w],out=[];
  for(const ev of D.custom)if(scHit(ev,s))out.push({k:ev.kind,text:scName(ev),time:ev.time,pre:ev.previewDays,go:()=>scAdd(ev)});
  for(const v of D.services)if(v.day===key)out.push({k:"worship",text:v.label,time:v.time,go:()=>scOne(v)});
  for(const v of D.serve)if(v.days.includes(key))out.push({k:scServeTag(v.label),text:v.label,time:v.time,go:()=>scServeOne(D.serve.indexOf(v))});
  out.sort((a,b)=>(a.time||"").localeCompare(b.time||""));
  if(daily===true){
    for(const e of tongAll.active){
      const did=s<=t?tongDid(e,s):[],q=s===t?(did.length?null:tongPortion(e)):s>t?tongAhead(e,rcDays(t,s)):null,go=()=>tongVisit(s===t?e.pid:undefined);   // 오늘 것만 바로 읽기로, 다른 날은 통독 첫 화면으로
      for(const p of did)out.push({k:"tong",text:tongRange(p)+" ✓",go});if(q)out.push({k:"tong",text:tongRange(q),go});
    }
    for(const e of tongAll.ended)if(s<=t&&tongOkPlan(e))for(const p of tongDid(e,s))out.push({k:"tong",text:tongRange(p)+" ✓",go:()=>tongVisit()});
    const R=rcRead(),n=s===t?rcDue(R).length:s>t?R.items.filter(i=>i.lv>0&&i.due===s).length:0,nw=s===t?hmNew(rcRead(),rcToday()):0,go=()=>rcOpen(false,scPaint),tx=[n?`복습 ${n}구절`:"",nw?`새 구절 ${nw}`:""].filter(Boolean).join(" · ");
    if(tx)out.push({k:"recite",text:tx,go});else if(s<=t&&R.days.includes(s))out.push({k:"recite",text:"암송했어요 ✓",go});
  }
  return out;
}
const scDots=its=>{const c=[...new Set(its.map(i=>SC_TAG[i.k][1]))].slice(0,3);return el("span",{className:"dots",ariaHidden:"true"},...c.map(x=>el("i",{style:"background:"+x})))};
function scItem(i){
  const b=fsBtn("sc-it",i.go,el("span",{className:"tag",style:"background:"+SC_TAG[i.k][1],textContent:SC_TAG[i.k][0]}),el("span",{className:"tx",textContent:i.text}),...(i.time?[el("b",{textContent:hmTime(i.time)})]:[]));b.dataset.k=i.k;return b;
}

/* ── ④ 메인 ── */
const sc=el("div",{id:"sc",className:"ol"}),scIn=el("div",{className:"hm-in sc-in"}),scSetEl=el("div",{className:"sc-set"}),scShade=el("div",{className:"ol-shade"}),scSheet=el("div",{className:"ol-sheet"});
sc.setAttribute("role","region");sc.setAttribute("aria-label","일정관리");scSheet.setAttribute("role","dialog");
scShade.append(fsBtn("ol-out",()=>scBack()),scSheet);scShade.firstChild.setAttribute("aria-label","닫기");
sc.append(el("div",{className:"ol-paper hm-paper"},scIn,el("div",{className:"sc-foot"},fsBtn("go sc-plus",()=>scAdd(null),el("span",{},"+ 일정 넣기 ",el("small",{textContent:"(생일·약속·그 밖의 일)"}))))),scSetEl,scShade);
document.body.append(sc);scrollHint(scIn,{top:false});scrollHint(scSheet,{down:false});thSheetDrag(scSheet,()=>scBack());
let scSel=rcDate(),scMonth=scSel.slice(0,7);   // 고른 날, 월간에서 보는 달
const scNavRow=(label,prev,next,a,b,cls="")=>{const x=fsBtn("arr",prev,"‹"),y=fsBtn("arr",next,"›");x.setAttribute("aria-label",a);y.setAttribute("aria-label",b);return el("div",{className:"sc-nav "+cls},x,el("b",{textContent:label}),y)};
function scPaint(){
  tongAll=tongLoad();
  const D=scRead(),t=rcDate(),week=D.view==="week",tab=(k,n)=>{const b=fsBtn(D.view===k?"on":"",()=>{if(D.view===k)return;scEdit(x=>x.view=k);if(k==="month")scMonth=scSel.slice(0,7);scPaint();scIn.scrollTop=0},n);b.setAttribute("role","tab");b.setAttribute("aria-selected",String(D.view===k));return b};
  const tabs=el("div",{className:"seg2"},tab("week","주간"),tab("month","월간"));tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","보기");
  const church='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v6M9 5h6"/><path d="M5 22V12l7-4 7 4v10"/></svg>';
  const kids=[el("div",{className:"sc-top"},el("h1",{},el("mark",{textContent:"일정관리"})),fsBtn("sc-cfg",()=>scSet("days"),fsHtml("ic",church),"예배·봉사 설정")),tabs];
  const pick=s=>()=>{scSel=s;scPaint()},y0=scIn.scrollTop;
  if(week){
    const dd=ddRow();if(dd)kids.push(dd);
    const mon=rcMonday(scSel),W=SC_KEYS.map((_,i)=>rcPlus(mon,i)),a=hmDate(W[0]),z=hmDate(W[6]),move=n=>()=>{const m=rcPlus(mon,7*n);scSel=m===rcMonday(t)?t:m;scPaint()};
    kids.push(scNavRow(`${a.m}월 ${a.d}일 ~ ${z.m}월 ${z.d}일`,move(-1),move(1),"지난주","다음 주"));
    const all=W.map(s=>scDay(s,D));
    kids.push(el("div",{className:"sc-week"},...W.map((s,i)=>{const b=fsBtn((s===t?"today ":s<t?"past ":"")+(i===6?"sun ":i===5?"sat ":"")+(s===scSel?"on":""),pick(s),el("span",{textContent:s===t?"오늘":SC_DAYS[i][1]}),el("b",{textContent:hmDate(s).d}),scDots(all[i]));
      b.setAttribute("aria-pressed",String(s===scSel));b.setAttribute("aria-label",scLong(s)+(all[i].length?`, 일정 ${all[i].length}개`:""));b.dataset.d=s;return b})));
    const list=W.map((s,i)=>[s,i,all[i]]).filter(([s,,its])=>s>=scSel&&(its.length||s===scSel));   // 누른 날부터 그 주 끝까지
    kids.push(el("div",{className:"sc-list"},...list.map(([s,i,its])=>{const x=hmDate(s);return el("div",{className:"ol-day"+hmWk(i)},el("div",{className:"dt"},el("b",{textContent:`${x.m}/${x.d}`}),el("span",{textContent:s===t?"오늘":SC_DAYS[i][2]})),
      el("div",{className:"its"},...(its.length?its.map(scItem):[el("p",{className:"ol-empty",textContent:"일정이 없어요"})])))})));
  }else{
    const [y,m]=scMonth.split("-").map(Number),first=scYmd(y,m,1),from=rcMonday(first),rows=Math.ceil((hmDate(first).w+scDim(y,m))/7),move=n=>()=>{const x=new Date(y,m-1+n,1);scMonth=rcDate(x).slice(0,7);scSel=t.startsWith(scMonth)?t:scMonth+"-01";scPaint()};
    kids.push(scNavRow(`${y}년 ${m}월`,move(-1),move(1),"지난달","다음 달","big"));
    kids.push(el("div",{className:"sc-cal"},...SC_DAYS.map((d,i)=>el("span",{className:hmWk(i).trim(),textContent:d[1]})),...Array.from({length:rows*7},(_,i)=>{
      const s=rcPlus(from,i),x=hmDate(s),its=scDay(s,D,false),b=fsBtn((s===t?"today ":s<t?"past ":"")+(x.m!==m?"out ":"")+(hmWk(x.w).trim()+" ")+(s===scSel?"on":""),pick(s),s===t?"오늘":String(x.d),scDots(its));
      b.setAttribute("aria-label",scLong(s)+(its.length?`, 일정 ${its.length}개`:""));b.setAttribute("aria-pressed",String(s===scSel));b.dataset.d=s;return b})));
    kids.push(el("div",{className:"sc-key"},...["worship","serve","pray","group","bday","meet","anniv","etc"].map(k=>el("span",{},el("i",{style:"background:"+SC_TAG[k][1]}),SC_TAG[k][0])),el("p",{textContent:"통독·암송은 날마다 있어 점은 빼요"})));
    const its=scDay(scSel,D),x=hmDate(scSel);
    kids.push(el("section",{className:"sc-list"},el("h2",{className:hmWk(x.w).trim(),textContent:`${x.m}월 ${x.d}일 ${SC_DAYS[x.w][2]}${scSel===t?" · 오늘":""}`}),...(its.length?its.map(scItem):[el("p",{className:"ol-empty",textContent:"일정이 없어요"})])));
  }
  scIn.replaceChildren(...kids);scIn.scrollTop=y0;
}

/* ── 아래에서 올라오는 창 ── */
let scSheetKind="";   // "" | ask | add | one
function scUp(kind,name,...kids){scSheetKind=kind;scSheet.className="ol-sheet "+kind;scSheet.setAttribute("aria-label",name);scSheet.replaceChildren(el("i",{className:"grab"}),...kids);scSheet.style.transform="";scShade.classList.add("on");scSheet.scrollTop=0}
function scDown(){scShade.classList.remove("on");scSheet.replaceChildren();scSheet.style.transform="";scSheetKind=""}
const scSaid=(t)=>el("div",{className:"sc-say"},oneul("face","wait"),el("h2",{textContent:t}));
function scAsk(){   // 여쭙기: 처음 한 번만
  scUp("ask","예배 스케줄 여쭙기",el("div",{className:"ol-tape pink"}),scSaid("참석하시는 예배 스케줄을 여쭤봐도 될까요?"),
    el("p",{textContent:"알려 주시면 예배 드리는 날을 일정에 미리 넣어 드릴게요. 이 폰 안에만 저장돼요."}),
    el("div",{className:"pf-2"},fsBtn("go",()=>{scDown();scSet("days")},"네"),fsBtn("line",()=>{scEdit(D=>D.asked=true);scDown();scPaint()},"아니요")),
    el("p",{className:"foot",textContent:"나중에 일정관리 › 예배·봉사 설정에서 언제든 바꿀 수 있어요"}));
}

/* ── ⑤ 첫 설정(예배 요일 → 시간 → 봉사·연습 → 확인) ── W = 고치는 중인 값. 저장하기를 눌러야 저장됨 */
let W=null,scStep="";
const scRows=day=>day==="sun"?["dawn","noon","eve"]:["dawn","eve"];
function scDraft(){
  const D=scRead(),rows={};
  for(const d of SC_KEYS)for(const k of scRows(d)){
    const v=D.services.find(x=>x.day===d&&x.kind===k),any=D.services.some(x=>x.day===d),sib=D.sameTimeForAll&&D.services.find(x=>x.kind===k);
    rows[d+"-"+k]={on:v?true:!any&&k===(d==="sun"?"noon":"eve"),label:v?.label||scLabel(d,k),time:v?.time||sib?.time||SC_KIND[k]};   // 처음: 평일은 저녁만, 주일은 낮예배만
  }
  return {days:SC_KEYS.filter(d=>D.services.some(x=>x.day===d)),rows,same:D.sameTimeForAll,has:D.serve.length?true:D.asked?false:null,serve:D.serve.map(x=>({...x,days:[...x.days],own:!SC_SERVE.includes(x.label)}))};
}
function scSet(step){W=scDraft();scGo(step)}
function scGo(step){
  scStep=step;const i={days:1,times:2,serve:3}[step],bar=i?[el("div",{className:"sc-step"},el("span",{textContent:`${i} / 3 · ${["예배 요일","예배 시간","봉사·모임"][i-1]}`}),el("div",{},el("i",{style:`width:${i*100/3}%`})))]:[];
  scSetEl.replaceChildren(el("div",{className:"ol-paper hm-paper"},el("div",{className:"hm-in"},...bar,...{days:scDaysPage,times:scTimesPage,serve:scServePage,save:scSavePage}[step]())));scSetEl.classList.add("on");scrollHint(scSetEl.querySelector(".hm-in"),{top:false});
}
function scSetBack(){   // 이전 화면. 첫 장이면 설정을 닫음
  const p={times:"days",serve:W.days.length?"times":"days",save:"serve"}[scStep];
  if(p)return scGo(p);
  if(scFromTip)return scClose();
  scSetEl.classList.remove("on");scSetEl.replaceChildren();scStep="";scPaint();if(!scRead().asked)scAsk();
}
const scNext=(t,fn,...more)=>el("div",{className:"oi-foot"},fsBtn("go",fn,t),...more);
function scCircles(list,on,name){   // 요일 동그라미 7개
  const g=el("div",{className:"sc-circ"});g.setAttribute("role","group");g.setAttribute("aria-label",name);
  const bs=SC_DAYS.map(([k,t,full])=>{const b=fsBtn(k==="sun"||k==="sat"?k:"",()=>{list.includes(k)?list.splice(list.indexOf(k),1):list.push(k);paint();on?.()},t);b.setAttribute("aria-label",full);b.dataset.k=k;return b});
  const paint=()=>bs.forEach(b=>{const x=list.includes(b.dataset.k);b.classList.toggle("on",x);b.setAttribute("aria-pressed",String(x))});
  g.append(...bs);g.paint=paint;paint();return g;
}
function scDaysPage(){
  const say=el("b"),paint=()=>say.textContent=SC_DAYS.filter(d=>W.days.includes(d[0])).map(d=>d[2]).join(", ")||"아직 없어요",circ=scCircles(W.days,paint,"예배 요일");paint();
  const quick=(t,ks)=>fsBtn("fs-dash",()=>{W.days.splice(0,9,...ks);circ.paint();paint()},t);
  const line=el("p",{className:"mid"},"고른 요일: ",say);line.setAttribute("aria-live","polite");
  return [scSaid("어느 요일에 예배 드리세요?"),el("p",{textContent:"여러 개 골라도 돼요. 동그라미를 눌러 주세요."}),circ,line,
    el("b",{className:"lab",textContent:"한 번에 고르기"}),el("div",{className:"wrapr"},quick("주일만",["sun"]),quick("주일 · 수요일",["wed","sun"]),quick("주일 · 수 · 금",["wed","fri","sun"]),quick("매일",SC_KEYS)),
    scNext("다음",()=>scGo(W.days.length?"times":"serve"),fsBtn("link",scSetBack,"이전으로"))];
}
// [−] [PM] 7:00 [+]: AM·PM은 누르면 서로 바뀜. get/set = "19:00", tap = 시간 글자를 눌렀을 때(없으면 글자만)
function scClock(get,set,tap){
  const show=tap?fsBtn("tm tap",tap):el("span",{className:"tm"}),ap=fsBtn("ap",()=>{set(scHm((scMin(get())+720)%1440));paint()}),paint=()=>{const [a,t]=scTime(get()).split(" ");ap.textContent=a;show.textContent=t;ap.classList.toggle("night",a==="PM");ap.setAttribute("aria-label",a==="AM"?"오전, 누르면 오후로":"오후, 누르면 오전으로")},step=d=>()=>{set(scMove(get(),d));paint()};
  const a=tapHold(fsBtn("pm",null,"−"),step(-1)),b=tapHold(fsBtn("pm",null,"+"),step(1));a.setAttribute("aria-label","30분 앞당기기");b.setAttribute("aria-label","30분 늦추기");
  paint();const x=el("div",{className:"clock"},a,ap,show,b);x.paint=paint;return x;
}
function scTimesPage(){
  const ui={};let open="";
  const setT=(key,t)=>{const k=key.split("-")[1];for(const x in W.rows)if(x===key||W.same&&x.endsWith("-"+k)){W.rows[x].time=t;ui[x]?.clock.paint()}};
  const row=(d,k)=>{
    const key=d+"-"+k,r=W.rows[key],box=el("i",{ariaHidden:"true"}),chk=fsBtn("chk",()=>{r.on=!r.on;paint()},box,el("span",{textContent:r.label}));
    const chips=el("div",{className:"wrapr often",hidden:true},...SC_OFTEN[k].map(t=>fsBtn("fs-chip on",()=>{r.on=true;setT(key,t);paint();toggle("")},scTime(t))));
    const clock=scClock(()=>r.time,t=>setT(key,t),()=>toggle(open===key?"":key));clock.querySelector(".tap").setAttribute("aria-label","자주 쓰는 시간 보기");
    const paint=()=>{chk.classList.toggle("on",r.on);chk.setAttribute("aria-pressed",String(r.on));box.textContent=r.on?"✓":"";clock.classList.toggle("dim",!r.on)};
    const ln=el("div",{className:"sc-ln"},chk,clock);ln.dataset.k=key;paint();ui[key]={clock,chips};return [ln,chips];
  };
  const toggle=key=>{open=key;for(const x in ui)ui[x].chips.hidden=x!==key};
  const sw=fsBtn("sc-sw",()=>{W.same=!W.same;pw()},el("span",{textContent:"같은 예배는 모든 요일 같은 시간으로"}),el("i",{},el("u"))),pw=()=>{sw.classList.toggle("on",W.same);sw.setAttribute("aria-checked",String(W.same))};sw.setAttribute("role","switch");pw();
  return [el("h2",{textContent:"요일마다 드리는 예배에 체크하고, 시간을 맞춰 주세요"}),sw,
    ...SC_DAYS.filter(d=>W.days.includes(d[0])).map(([d,,full])=>el("section",{className:"sc-card"+(d==="sun"||d==="sat"?" "+d:""),ariaLabel:full},el("h3",{textContent:full}),...scRows(d).flatMap(k=>row(d,k)))),
    scNext("다음",()=>scGo("serve"),el("p",{textContent:"AM·PM은 누르면 바뀌고, 시간 숫자를 누르면 자주 쓰는 시간이 나와요"}))];
}
function scServePage(){
  const list=el("div",{className:"sc-serves"}),yes=fsBtn("fs-chip big",()=>{W.has=true;if(!W.serve.length)add();paint()},"있어요"),no=fsBtn("fs-chip big",()=>{W.has=false;paint()},"없어요");
  const add=()=>W.serve.push({label:"",days:[],time:"19:00",own:false});
  const card=(v,n)=>{
    const own=pfInput("sc-own"+n,{value:v.own?v.label:"",placeholder:"예) 새가족 안내",maxLength:20,oninput:()=>v.label=own.value.trim()});own.setAttribute("aria-label","봉사 이름 직접 입력");
    const ks=[...SC_SERVE,"직접 입력"].map(k=>{const b=fsBtn("fs-chip",()=>{v.own=k==="직접 입력";v.label=v.own?own.value.trim():k;if(k==="QT"&&!v.days.length){v.days.push(...SC_KEYS);v.time="06:00";circ.paint();clock.paint()}pk();if(v.own)own.focus()},k);b.dataset.k=k;return b});
    const pk=()=>{ks.forEach(b=>{const x=b.dataset.k===(v.own?"직접 입력":v.label);b.classList.toggle("on",x);b.setAttribute("aria-pressed",String(x))});own.hidden=!v.own};pk();
    const circ=scCircles(v.days,null,"요일"),clock=scClock(()=>v.time,t=>v.time=t),all=fsBtn("fs-dash",()=>{v.days.splice(0,9,...(v.days.length===7?[]:SC_KEYS));circ.paint()},"매일");   // QT는 처음에 매일 오전 6:00으로
    return el("section",{className:"sc-card serve",ariaLabel:`봉사 일정 ${n+1}`},el("div",{className:"x"},el("b",{className:"lab",textContent:"어떤 일인가요?"}),...(W.serve.length>1?[xBox(()=>{W.serve.splice(n,1);paint()},"이 봉사 빼기")]:[])),...SC_SERVES.flatMap(([t,,L])=>[el("b",{className:"sub",textContent:t}),el("div",{className:"wrapr"},...ks.filter(b=>L.includes(b.dataset.k)))]),el("div",{className:"wrapr"},ks.at(-1)),own,
      el("div",{className:"x"},el("b",{className:"lab",textContent:"무슨 요일에요?"}),all),circ,el("b",{className:"lab",textContent:"몇 시에요?"}),clock);
  };
  const paint=()=>{for(const [b,x] of [[yes,true],[no,false]]){b.classList.toggle("on",W.has===x);b.setAttribute("aria-pressed",String(W.has===x))}
    list.replaceChildren(...(W.has?[...W.serve.map(card),...(W.serve.length<SC_SERVE_MAX?[fsBtn("fs-dash wide",()=>{add();paint()},"+ 하나 더 넣기")]:[])]:[]))};
  paint();
  return [scSaid("혹시 매주 하시는 봉사나 모임, 기도 시간이 있으세요?"),el("div",{className:"pf-2"},yes,no),list,
    scNext("다음",()=>{
      const bad=W.has&&W.serve.find(v=>!v.label||!v.days.length);
      if(bad)return toast(bad.label?`${bad.label}, 무슨 요일인지 골라 주세요`:"어떤 일인지 골라 주세요");
      scGo("save")},fsBtn("link",scSetBack,"이전으로"))];
}
const scPicked=()=>({services:W.days.length?SC_KEYS.filter(d=>W.days.includes(d)).flatMap(d=>scRows(d).filter(k=>W.rows[d+"-"+k].on).map(k=>({day:d,kind:k,label:W.rows[d+"-"+k].label,time:W.rows[d+"-"+k].time}))):[],
  serve:W.has?W.serve.map(({label,days,time})=>({label,days:SC_KEYS.filter(k=>days.includes(k)),time})):[]});
function scSavePage(){
  const P=scPicked(),rows=SC_DAYS.map(([d,t])=>[d,t,[...P.services.filter(v=>v.day===d).map(v=>["예배",v]),...P.serve.filter(v=>v.days.includes(d)).map(v=>[SC_TAG[scServeTag(v.label)][0],v])].sort((a,b)=>a[1].time.localeCompare(b[1].time))]).filter(r=>r[2].length);
  return [el("div",{className:"sc-say"},oneul("face","joy"),el("div",{},el("h2",{textContent:"이렇게 넣어 둘게요"}),el("p",{textContent:"매주 이 요일에 일정으로 보여 드려요"}))),el("h1",{className:"s"},el("mark",{textContent:"매주 일정"})),
    ...(rows.length?rows.map(([d,t,L])=>el("div",{className:"ol-day wk"+(d==="sun"||d==="sat"?" "+d:"")},el("div",{className:"dt"},el("b",{textContent:d==="sun"?"주일":t})),el("div",{className:"its"},...L.map(([g,v])=>el("div",{className:"sc-it"},el("span",{className:"tag",style:"background:"+Object.values(SC_TAG).find(x=>x[0]===g)[1],textContent:g}),el("span",{className:"tx",textContent:v.label}),el("b",{textContent:scTime(v.time)}))))))
      :[el("p",{className:"ol-empty",textContent:"아직 넣을 일정이 없어요. 언제든 [예배·봉사 설정]에서 넣을 수 있어요."})]),
    el("div",{className:"fs-note"},fsHtml("ic",'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M10 18h4"/></svg>'),el("p",{textContent:"이 폰 안에만 저장돼요. 폰을 바꿀 땐 '기록 내보내기'에 함께 담겨요."})),
    scNext("저장하기",()=>{scEdit(D=>Object.assign(D,P,{asked:true,sameTimeForAll:W.same}));if(P.services.length)stash("sundayTipClosed","done");scFromTip=false;scSetEl.classList.remove("on");scSetEl.replaceChildren();scStep="";scPaint();scIn.scrollTop=0;toast("일정에 넣었어요")},fsBtn("line",()=>scGo("days"),"고칠게요"))];
}
// 주간·월간에서 예배를 누름: 이름·시간 고치기, 빼기
function scOne(v){
  const d={label:v.label,time:v.time},nm=pfInput("sc-one",{value:d.label,maxLength:20,oninput:()=>d.label=nm.value}),full=SC_DAYS[SC_KEYS.indexOf(v.day)][2],same=scRead().sameTimeForAll,is=x=>x.day===v.day&&x.kind===v.kind,end=()=>{scDown();scPaint()};
  scUp("one","일정 수정",el("h2",{textContent:`일정 수정 · ${full} 예배`}),el("label",{htmlFor:"sc-one",textContent:"이름"}),nm,el("b",{className:"lab",textContent:"시간"}),scClock(()=>d.time,t=>d.time=t),
    ...(same?[el("p",{className:"foot",textContent:"'모든 요일 같은 시간'이 켜져 있어서, 시간을 바꾸면 다른 요일의 같은 예배도 함께 바뀌어요."})]:[]),
    el("div",{className:"sc-2"},fsBtn("line",()=>scSure(`${full} ${v.label}`,()=>{scEdit(D=>D.services=D.services.filter(x=>!is(x)));end()}),"빼기"),fsBtn("go",()=>{
      scEdit(D=>{for(const x of D.services){if(is(x))x.label=d.label.trim()||scLabel(v.day,v.kind);if(is(x)||same&&x.kind===v.kind&&d.time!==v.time)x.time=d.time}});end();toast("고쳤어요")},"저장하기")));
}
// 봉사·모임·기도를 누름(2027-01-03 제이쌤: 첫 설정 3번째 장이 아니라 그 일정 하나만 고치는 창으로)
function scServeOne(i){
  const v=scRead().serve[i];if(!v)return;
  const d={label:v.label,days:[...v.days],time:v.time},nm=pfInput("sc-one",{value:d.label,maxLength:20,oninput:()=>d.label=nm.value}),end=()=>{scDown();scPaint()};
  const circ=scCircles(d.days,null,"요일"),all=fsBtn("fs-dash",()=>{d.days.splice(0,9,...(d.days.length===7?[]:SC_KEYS));circ.paint()},"매일");
  scUp("one","일정 수정",el("h2",{textContent:"일정 수정"}),el("label",{htmlFor:"sc-one",textContent:"이름"}),nm,el("div",{className:"x"},el("b",{className:"lab",textContent:"요일"}),all),circ,
    el("div",{className:"x"},el("b",{className:"lab",textContent:"시간"}),scClock(()=>d.time,t=>d.time=t)),
    el("div",{className:"sc-2"},fsBtn("line",()=>scSure(v.label,()=>{scEdit(D=>D.serve.splice(i,1));end()}),"빼기"),fsBtn("go",()=>{
      if(!d.days.length)return toast("무슨 요일인지 골라 주세요");
      scEdit(D=>D.serve[i]={label:d.label.trim()||v.label,days:SC_KEYS.filter(k=>d.days.includes(k)),time:d.time});end();toast("고쳤어요")},"저장하기")));
}
function scSure(name,fn){   // 지우기는 한 번 더 묻기
  const a=aiDlg("정말 지울까요?",null);a.set(el("p",{textContent:`'${name}' 일정을 지워요. 지운 일정은 되돌릴 수 없어요.`}),aiBtns(["그대로 둘게요",()=>a.close(),true],["지우기",()=>{a.close();fn()}]));
  $(".ai-dlg").classList.add("ol-dlg");
}

/* ── ⑥ 일정 넣기·고치기 창 ── ev = 고칠 일정, null = 새로 */
function scAdd(ev){
  if(!scOn()){scSel=rcDate();scOpen(true)}   // 첫 화면의 디데이 알약을 누름
  const t=rcDate(),base=hmDate(scSel>t?scSel:t);
  const d=ev?{...ev,time:ev.time||"12:30"}:{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind:"bday",title:"",year:base.y,month:base.m,day:base.d,lunar:false,time:"12:30",repeat:"year",previewDays:7,dd:false,ddNext:false,tapeColor:null};
  if(d.dd&&d.ddNext)d.year=+scTarget(d,t).slice(0,4);   // 해마다 다시 세는 디데이는 다음 돌아오는 해로 보여 줌
  const end=()=>{scDown();if(scHomeBack){scHomeBack=false;scClose()}else scPaint()};
  const step=(label,fn)=>tapHold(Object.assign(fsBtn("pm flat",null,label[0]),{ariaLabel:label.slice(1)}),fn);
  const noYear=()=>d.kind==="bday"||d.kind==="anniv",timed=()=>d.kind==="meet"||d.kind==="etc",dd=()=>d.dd&&d.kind!=="bday"&&!d.lunar;   // dd = 디데이라 해까지 고르는 중(지난 날도 됨)
  const dim=()=>noYear()&&!dd()?d.lunar?30:scDim(d.repeat==="once"?d.year:2024,d.month):scDim(d.year,d.month);   // 2024 = 2월이 29일까지인 해
  // 약속·그 밖의 일(과 한 번뿐인 생일·기념일)은 지나간 날로 안 가게 해를 맞춤
  const soon=()=>{if(dd()||noYear()&&d.repeat!=="once")return;
    if(noYear()&&d.lunar){const y=+t.slice(0,4),s=[y-1,y,y+1].map(k=>lunarToSolar(k,d.month,d.day)).find(x=>x&&x>=t);if(s)d.year=+s.slice(0,4);return}
    if(scYmd(d.year,d.month,Math.min(d.day,scDim(d.year,d.month)))<t){d.year=+t.slice(0,4);if(scYmd(d.year,d.month,Math.min(d.day,scDim(d.year,d.month)))<t)d.year++}};
  const body=el("div",{className:"sc-form"}),paint=()=>body.replaceChildren(...form());
  const chip=(on,label,fn)=>{const b=fsBtn("fs-chip"+(on?" on":""),fn,label);b.setAttribute("aria-pressed",String(on));return b};
  const seg=(name,...bs)=>{const g=el("div",{className:"seg2"},...bs.map(([on,tx,fn])=>{const b=fsBtn(on?"on":"",()=>{fn();paint()},tx);b.setAttribute("aria-pressed",String(on));return b}));g.setAttribute("role","group");g.setAttribute("aria-label",name);return g};
  const ti=pfInput("sc-title",{value:d.title,maxLength:30,oninput:()=>{d.title=ti.value;say()}});
  const yl=el("b"),ml=el("b"),dl=el("b"),info=el("p",{className:"mid info"}),dtx=el("b");
  const ddNext=()=>dd()&&d.repeat==="year"&&scYmd(d.year,d.month,Math.min(d.day,scDim(d.year,d.month)))>=t;   // 앞날로 넣은 매년 일정 = 지나면 다음 해로 다시 셈
  function say(){   // 숫자·미리 보기만 고침(누르고 있는 [−][+]가 안 사라지게)
    d.day=Math.min(d.day,dim());yl.textContent=d.year+"년";ml.textContent=d.month+"월";dl.textContent=d.day+"일";
    if(d.dd){d.ddNext=ddNext();const q=scDd({...d,title:d.title.trim()||{bday:"○○ 집사님",meet:"약속",anniv:"기념일",etc:"그날"}[d.kind]},t);dtx.textContent=q.text;tapePaint(q.n)}
    if(timed()||(dd()||d.repeat==="once")&&!d.lunar)info.textContent=scLong(scYmd(d.year,d.month,d.day));
    else if(d.lunar){const y=+t.slice(0,4),s=[y-1,y,y+1].map(k=>lunarToSolar(k,d.month,d.day)).find(x=>x&&x>=t);info.textContent=s?`다음은 양력 ${scLong(s)}이에요`:""}
    else info.textContent="해마다 이 날에 넣어요";
  }
  // 테이프 색 동그라미 5개(디데이로 지정했을 때). 안 고르면 종류·날짜에 따라 저절로
  const tapes=Object.entries(SC_TAPE).map(([k,[n,bg,ink]])=>{const b=fsBtn("tp",()=>{d.tapeColor=k;say()},el("i",{style:`background:${bg};color:${ink}`}));b.setAttribute("aria-label",n);b.dataset.k=k;return b});
  const tapePaint=n=>{const on=scTape(d,n);for(const b of tapes){const x=b.dataset.k===on;b.classList.toggle("on",x);b.setAttribute("aria-pressed",String(x));b.firstChild.textContent=x?"✓":""}};
  const mv=(k,n)=>()=>{
    if(k==="y")d.year=Math.max(1900,Math.min(2200,d.year+n));
    else if(k==="m"){d.month+=n;if(d.month<1){d.month=12;if(!noYear()&&!dd())d.year--}else if(d.month>12){d.month=1;if(!noYear()&&!dd())d.year++}}
    else{const z=dim();d.day+=n;if(d.day<1)d.day=z;else if(d.day>z)d.day=1}
    d.day=Math.min(d.day,dim());soon();say()};
  const num=(lab,k,a,b)=>{const x=step("−"+a,mv(k,-1)),y=step("+"+b,mv(k,1));return el("div",{className:"num"},x,lab,y)};
  function form(){
    const K=SC_ADD.find(a=>a[0]===d.kind);ti.placeholder=K[3];
    const kinds=el("div",{className:"pf-2 kinds"},...SC_ADD.map(([k,n,,,rep])=>{const b=fsBtn("fs-chip"+(d.kind===k?" on":""),()=>{
      if(d.kind===k)return;d.kind=k;d.repeat=rep;d.lunar=false;if(!ev&&!d.dd){d.year=base.y;d.month=base.m;d.day=base.d}soon();paint()},el("i",{style:"background:"+SC_TAG[k][1]}),n);b.setAttribute("aria-pressed",String(d.kind===k));b.dataset.k=k;return b}));
    const out=[kinds,el("label",{htmlFor:"sc-title",textContent:K[2]}),ti,el("div",{className:"x"},el("b",{className:"lab",textContent:"날짜"}),...(noYear()?[seg("양력 음력",[!d.lunar,"양력",()=>{d.lunar=false;soon()}],[d.lunar,"음력",()=>{d.lunar=true;if(!["once","year"].includes(d.repeat))d.repeat="year";soon()}])]:[]))];
    if(dd())out.push(num(yl,"y","한 해 앞으로","한 해 뒤로"));
    out.push(el("div",{className:"pf-2"},num(ml,"m","달 앞으로","달 뒤로"),num(dl,"d","하루 앞으로","하루 뒤로")));
    out.push(info);
    const ck=fsBtn("chk dd-ck"+(d.dd?" on":""),()=>{d.dd=!d.dd;soon();paint()},el("i",{textContent:d.dd?"✓":""}),el("span",{textContent:"디데이로 지정"}));ck.setAttribute("aria-pressed",String(d.dd));
    out.push(ck);if(d.dd)out.push(el("div",{className:"pf-say dd"},dtx),el("div",{className:"x tps"},el("b",{className:"lab",textContent:"테이프 색"}),el("div",{},...tapes)));
    if(timed())out.push(el("div",{className:"x"},el("b",{className:"lab",textContent:"시간"}),scClock(()=>d.time,x=>d.time=x)));
    out.push(el("b",{className:"lab",textContent:"되풀이"}),el("div",{className:"wrapr"},...SC_REP.filter(([k])=>!d.lunar||k==="once"||k==="year").map(([k,n])=>chip(d.repeat===k,n,()=>{d.repeat=k;soon();paint()}))),
      el("b",{className:"lab",textContent:"첫 화면에 미리 보여 주기"}),el("div",{className:"pf-3 pre"},...SC_PRE.map(([k,n])=>chip(d.previewDays===k,n,()=>{d.previewDays=k;paint()}))),
      el("p",{className:"foot",textContent:"고른 날부터 첫 화면 '다가오는 일정'에 보여요."}));
    say();return out;
  }
  const save=()=>{
    d.title=ti.value.trim();if(!d.title){toast(d.kind==="bday"?"누구 생일인지 적어 주세요":"이름을 적어 주세요");ti.focus();return}
    const x={...d,time:timed()?d.time:null,ddNext:d.dd&&ddNext()};scEdit(D=>{const i=D.custom.findIndex(c=>c.id===x.id);if(i<0)D.custom.push(x);else D.custom[i]=x});
    if(!ev&&timed()&&scYmd(d.year,d.month,d.day)>=t){scSel=scYmd(d.year,d.month,d.day);scMonth=scSel.slice(0,7)}   // 넣은 날이 보이게
    end();toast(ev?"고쳤어요":"일정에 넣었어요")};
  soon();paint();
  scUp("add",ev?"일정 수정":"일정 넣기",el("h2",{textContent:ev?"일정 수정":"어떤 일정인가요?"}),body,
    el("div",{className:"sc-2"},ev?fsBtn("line",()=>scSure(ev.title,()=>{scEdit(D=>D.custom=D.custom.filter(c=>c.id!==ev.id));end();toast("지웠어요")}),"지우기"):fsBtn("line",()=>scBack(),"취소"),fsBtn("go",save,ev?"저장하기":"넣기")));
}

/* ── ⑦ 열고 닫기 ── */
let scFromTip=false;   // 첫 화면의 주일 말풍선에서 요일 고르기로 바로 온 것 → 첫 장에서 ◁면 여쭙지 않고 첫 화면으로
function scOpenDays(){scOpen(true);scHomeBack=false;scFromTip=true;scSel=rcDate();scSet("days")}
let scHomeBack=false;   // 첫 화면의 디데이를 눌러 고치기 창만 연 것 → 닫으면 첫 화면으로
function scOpen(only=false,day=rcDate()){   // day = 처음 고를 날(첫 화면에서 그날 일정을 누름)
  scHomeBack=only;if(!only)scSel=day;scMonth=scSel.slice(0,7);sc.classList.add("on");setThemeColor(FS_NIGHT);scPaint();scIn.scrollTop=0;
  if(!only&&!scRead().asked)scAsk();
}
function scShut(){scDown();scSetEl.classList.remove("on");scSetEl.replaceChildren();scStep="";scHomeBack=scFromTip=false}
function scClose(){scShut();sc.classList.remove("on");hmShow()}
function scBack(){   // 폰 ◁·창 밖·아래로 밀기: 맨 위 것 하나
  if(scShade.classList.contains("on")){const k=scSheetKind;if(k==="ask"||scHomeBack)return scClose();scDown();scPaint();return}
  if(scStep)return scSetBack();
  scClose();
}
