/* 별성경 — js/backup.js : 내 기록 백업하기·복원하기(예전 이름 내보내기·가져오기, 2026-12-29 제이쌤 — 앱 주소가 바뀌어도 메모를 옮길 수 있게)
   설정창 → [내 정보] 안에서 불러요(bkCard, 2027-01-01). 폰 저장(localStorage)에 있는 것을 파일 하나로 저장하고, 그 파일을 골라 합쳐요. 인터넷으로 보내지 않아요.
   · 백업은 늘 파일 하나, 나누는 것은 복원할 때만(2027-01-01 제이쌤): [말씀 기록][일정] 체크 → 끈 쪽은 안 건드림(BK_GROUPS)
   · 백업한 뒤 새로 적은 것이 없으면 [복원하기] 하나(= 파일 것으로). 있으면(bkNewer) 물음:
     [합치기] = 지금 것 그대로 + 백업에만 있는 것 더함 / [지우고 되돌리기] = 파일 것으로 바꿈. 지우기 전 기록은 "bkUndo"에 7일 보관 → 내 정보 [복원 취소하기]
   · 가져온 뒤엔 첫 화면이 아니라 보던 화면·보던 자리로(2026-12-31 제이쌤, bkHere·bkBack). 새 폰처럼 창세기 1장 맨 위면 파일에 있던 자리로
   · 테스트 앱 파일은 테스트 앱에만, 진짜 앱 파일은 진짜 앱에만(env가 다르면 막음)
   새 저장 이름을 만들면 BK_KEYS에도 넣기 */
const BK_KEYS=["saved","tong:plan","tong:plans","pos","tong:pos","look","recentQ","aiFix","recite","profile","schedule","guide"];
const BK_ENV=()=>IS_TEST?"test":"main",BK_NAME={test:"테스트 앱",main:"별성경 앱"};
const bkCount=a=>Array.isArray(a)?a.length:0;
function bkMake(){
  const data={};for(const k of BK_KEYS){const v=load(k,null);if(v!==null)data[k]=v}
  return {app:"byeol-bible",kind:"backup",v:1,env:BK_ENV(),keys:BK_KEYS,at:new Date().toISOString(),data};
}
function bkExport(){
  const f=bkMake(),d=new Date(),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("");
  const url=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:"application/json"}));
  const a=el("a",{href:url,download:`별성경-${IS_TEST?"테스트-":""}기록-${day}.json`});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  toast(`구절 ${bkCount(f.data.saved)}개의 기록을 파일로 백업했어요. '다운로드' 폴더에 있어요`,5000);
}
// ── 합치기 ──
const BK_NONE=(k,d)=>d,BK_LOOK=["pos","tong:pos","look"];
const BK_GROUPS={word:["saved","tong:plan","tong:plans","recite","recentQ","aiFix",...BK_LOOK],sched:["schedule","profile","guide"]};
const bkObj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const bkItem=e=>Array.isArray(e)&&typeof e[0]==="string"&&bkObj(e[1])&&["b","c","v"].every(k=>Number.isInteger(e[1][k])&&e[1][k]>=0)&&e[1].b<66&&e[0]===id(e[1].b,e[1].c,e[1].v);
const bkText=(a,b)=>!a?b:!b||a.includes(b)?a:b.includes(a)?b:a+"\n"+b;   // 두 메모가 다르면 이어 붙임(하나도 안 잃게)
function bkVerse(a,b){   // 같은 절이 양쪽에 다 있음: 색은 나중에 고친 쪽, 메모는 둘 다, 담기는 한쪽이라도
  const [o,n]=(a.t||0)<=(b.t||0)?[a,b]:[b,a],memo={};
  for(const k of MKEY){const t=bkText(o.memo?.[k],n.memo?.[k]);if(t)memo[k]=t}
  return {...o,...n,color:hasColor(n)?n.color:hasColor(o)?o.color:null,memo:Object.keys(memo).length?memo:null,n:isKept(a)||isKept(b)};
}
/* 통독 기록 합치기(2026-12-30): 같은 통독(같은 프로그램·기간·시작한 날)이면 마친 날을 합치고, 읽던 자리는 더 많이 읽은 쪽.
   한쪽에서 마쳤으면 마친 것으로. 진행 중은 두 개까지라 넘치거나 같은 프로그램이 겹치면 kept에 따로 남겨 둠(지우지 않음, 화면엔 안 보임) */
const BK_ACTIVE=2;   // js/programs.js TONG_MAX와 같게
const bkPlans=p=>["active","ended","kept"].flatMap(k=>(Array.isArray(p?.[k])?p[k]:[]).filter(e=>bkObj(e)&&typeof e.pid==="string"&&Number.isInteger(e.days)&&e.days>0).map(e=>[k,{...e,done:bkDays(e)}]));
const bkDays=p=>(Array.isArray(p?.done)?p.done:[]).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x));
function bkPlanMerge(mine,file){
  const m=new Map(),out={active:[],ended:[],kept:[]};
  for(const [k,e] of [...bkPlans(mine),...bkPlans(file)]){
    const key=[e.pid,e.days,e.start].join("|"),o=m.get(key);
    if(!o){m.set(key,{k,e});continue}
    const a=e.read??-1,b=o.e.read??-1,more=a!==b?(a>b?e:o.e):e.done.length>o.e.done.length?e:o.e;   // 더 많이 읽은 쪽 자리로
    o.e={...o.e,...more,done:more.done.slice(0,e.days)};
    if(k==="ended"||o.k==="ended")o.k="ended";else if(k==="active")o.k="active";
  }
  for(const {k,e} of m.values()){
    const to=k==="ended"||e.done.length>=e.days?"ended":k==="active"&&out.active.length<BK_ACTIVE&&!out.active.some(x=>x.pid===e.pid)?"active":"kept";
    out[to].push(e);
  }
  if(!out.kept.length)delete out.kept;
  return out;
}
function bkMerge(data,base=load){   // 새로 저장할 값들. base = 지금 것을 읽는 법(BK_NONE이면 지금 것 없이 = 파일 것만)
  const out={};
  if(Array.isArray(data.saved)){
    const m=loadSaved(base("saved",[]));
    for(const [k,d] of loadSaved(data.saved.filter(bkItem)))m.set(k,m.has(k)?bkVerse(m.get(k),d):d);
    out.saved=[...m];
  }
  if(bkObj(data["tong:plan"])){
    const mine=base("tong:plan",{}),days=bkDays;
    out["tong:plan"]={...data["tong:plan"],...mine,done:[...new Set([...days(mine),...days(data["tong:plan"])])].sort()};
  }
  if(bkObj(data["tong:plans"]))out["tong:plans"]=bkPlanMerge(base("tong:plans",{}),data["tong:plans"]);
  if(bkObj(data.recite))out.recite=rcMerge(base("recite",null),data.recite);   // 암송: 구절마다 더 많이 외운 쪽(js/recite.js)
  if(bkObj(data.profile))out.profile=pfMerge(base("profile",null),data.profile);   // js/first.js
  if(bkObj(data.guide))out.guide=gdMerge(base("guide",null),data.guide);   // js/guide.js
  if(bkObj(data.schedule))out.schedule=scMerge(base("schedule",null),data.schedule);   // js/sched.js
  if(base===BK_NONE)for(const k of BK_LOOK)if(bkObj(data[k]))out[k]=data[k];   // 합치기에서는 화면 설정·읽던 자리는 지금 그대로
  if(Array.isArray(data.recentQ))out.recentQ=[...new Set([...base("recentQ",[]),...data.recentQ.filter(x=>typeof x==="string")])].slice(0,5);
  if(bkObj(data.aiFix))out.aiFix={...data.aiFix,...base("aiFix",{})};
  return out;
}
function bkWrite(out){   // 중간에 저장 공간이 모자라면 모두 원래대로
  const old={};
  try{for(const k of Object.keys(out)){old[k]=localStorage.getItem(k);out[k]===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(out[k]))}return true}
  catch{for(const k of Object.keys(old))try{old[k]===null?localStorage.removeItem(k):localStorage.setItem(k,old[k])}catch{}return false}
}
// 고른 묶음만. mode "merge" = 합치기, "file" = 파일 것으로(백업할 때 비어 있던 칸은 비움 = null. 옛 파일은 어떤 칸이 비었는지 몰라 그대로 둠)
function bkPlan(j,groups,mode){
  const keys=groups.flatMap(g=>BK_GROUPS[g]),all=bkMerge(j.data,mode==="file"?BK_NONE:load),out={};
  for(const k of keys)if(k in all)out[k]=all[k];else if(mode==="file"&&j.keys?.includes(k)&&!(k in j.data)&&!BK_LOOK.includes(k)&&k!=="profile"&&k!=="guide"&&load(k,null)!==null)out[k]=null;
  return out;
}
/* 파일 것으로 바꾸면 사라질 것 = 백업한 뒤 새로 적은 것. 답 = ["담은 구절 3개", …], 없으면 []. 합친 것과 파일 것을 견줌(지운 것만 있으면 물을 필요 없음) */
function bkNewer(j,groups){
  const F=bkPlan(j,groups,"file"),M=bkPlan(j,groups,"merge"),say=[],at=(o,k)=>k in o?o[k]:load(k,null);
  const diff=(k,p)=>{const set=new Set(p(at(F,k)));return p(at(M,k)).filter(x=>!set.has(x)).length},js=JSON.stringify;
  const add=(t,n,u="개")=>{if(n)say.push(u?`${t} ${n}${u}`:t)};
  if(groups.includes("word")){
    const sv=f=>v=>(Array.isArray(v)?v:[]).filter(([,d])=>f(d)).map(([k,d])=>k+js(f(d)));
    add("담은 구절",diff("saved",sv(d=>isKept(d))));add("형광펜",diff("saved",sv(d=>hasColor(d)&&[d.color])));add("메모",diff("saved",sv(d=>hasMemo(d)&&MKEY.map(k=>d.memo[k]||""))));
    add("통독 기록",diff("tong:plans",v=>bkPlans(v).map(([k,e])=>js([k,e.pid,e.days,e.start,e.at,e.done.length]))),"");
    add("암송",diff("recite",v=>rcClean(v).items.map(i=>js([i.id,i.lv,i.step,i.last]))),"구절");
  }
  if(groups.includes("sched")){
    add("일정",diff("schedule",v=>{const s=scClean(v);return [...s.services,...s.serve,...s.custom].map(x=>js(Object.entries(x).sort()))}));
    add("내 정보",diff("profile",v=>{const p=pfClean(v);return [p.name&&"n"+p.name,p.title!=="none"&&"t"+p.title+p.titleCustom,p.church&&"c"+p.church].filter(Boolean)}),"");
  }
  return say;
}
function bkImport(){
  const inp=el("input",{type:"file",accept:".json,application/json,text/plain,application/octet-stream",hidden:true});
  inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return;let j=null;try{j=JSON.parse(await f.text())}catch{}bkAsk(j)};
  inp.oncancel=()=>inp.remove();
  document.body.append(inp);inp.click();
}
function bkAsk(j){
  const no=t=>{const d=aiDlg("내 기록 복원하기",null);d.set(el("p",{textContent:t}),aiBtns(["알겠어요",()=>d.close(),true]))};
  if(j?.app!=="byeol-bible"||j.kind!=="backup"||!bkObj(j.data))return no("별성경에서 백업한 파일이 아니에요. 다른 파일을 골라 주세요.");
  if(j.v>1)return no("더 새로운 별성경에서 만든 파일이에요. 앱을 최신 버전으로 바꾼 뒤 다시 해 주세요.");
  if(j.env!==BK_ENV())return no(`이 파일은 ${BK_NAME[j.env]||"다른 앱"}에서 백업한 거예요. 기록이 섞이지 않게 ${BK_NAME[BK_ENV()]}에는 넣지 않아요.`);
  const at=new Date(j.at),day=isNaN(at)?"":`${at.getFullYear()}년 ${at.getMonth()+1}월 ${at.getDate()}일`,n=Array.isArray(j.data.saved)?j.data.saved.filter(bkItem).length:0,rc=bkCount(j.data.recite?.items),days=bkCount(j.data["tong:plan"]?.done)+bkPlans(j.data["tong:plans"]).reduce((n,[,e])=>n+e.done.length,0);
  const d=aiDlg("무엇을 복원할까요?",null),on={},has={word:BK_GROUPS.word.some(k=>k in j.data),sched:BK_GROUPS.sched.some(k=>k in j.data)},low=el("div",{className:"bk-low"});
  const box=(g,t,sub)=>{
    on[g]=has[g];const b=el("button",{type:"button",className:"bk-chk",disabled:!has[g],onclick:()=>{on[g]=!on[g];paint()}},el("i"),el("span",{},el("b",{textContent:t}),el("small",{textContent:has[g]?sub:"이 파일에는 없어요"})));
    b.setAttribute("role","checkbox");b.dataset.g=g;return b};
  const B=[box("word","말씀 기록","구절·형광펜·메모·통독·암송·화면 설정"),box("sched","일정","예배·봉사·약속·디데이·내 정보")];
  const run=mode=>{
    const gs=Object.keys(on).filter(g=>on[g]),here=bkHere(n),out=bkPlan(j,gs,mode==="merge"?"merge":"file");
    if(out.pos&&!bkFresh())out.pos={...out.pos,b:st.b,c:st.c};
    if(mode==="erase")out.bkUndo={t:Date.now(),vals:Object.fromEntries(Object.keys(out).map(k=>[k,load(k,null)]))};
    here.say=mode==="erase"?"백업한 때로 되돌렸어요. 내 정보에서 취소할 수 있어요":!on.word?"일정을 복원했어요":"";
    d.close();
    if(bkWrite(out)){try{sessionStorage.setItem("bkDone",JSON.stringify(here))}catch{}location.reload()}
    else no("폰 저장 공간이 모자라 복원하지 못했어요. 원래 기록은 그대로예요.");
  };
  const paint=()=>{
    for(const b of B){const c=on[b.dataset.g];b.classList.toggle("checked",c);b.setAttribute("aria-checked",String(c))}
    const gs=Object.keys(on).filter(g=>on[g]),lost=gs.length?bkNewer(j,gs):[];
    low.replaceChildren(...(lost.length?[el("div",{className:"bk-new"},el("b",{textContent:"백업한 뒤에 새로 적은 기록이 있어요"}),el("span",{textContent:lost.join(" · ")})),aiBtns(["합치기",()=>run("merge"),true],["지우고 되돌리기",()=>run("erase")])]:[aiBtns(["복원하기",()=>run("file"),true])]));
    if(!gs.length)low.querySelector("button").disabled=true;
  };
  d.set(el("p",{textContent:[day&&day+" 백업",`구절 ${n}개`,days?`통독 기록 ${days}회`:"",rc?`암송 ${rc}구절`:""].filter(Boolean).join(" · ")}),...B,low);paint();
}
// [지우고 되돌리기] 전 기록으로(7일 동안)
const BK_UNDO=7*864e5;
function bkUndoNow(){const u=load("bkUndo",null);if(!bkObj(u)||!bkObj(u.vals))return null;if(Date.now()-u.t>BK_UNDO){localStorage.removeItem("bkUndo");return null}return u}
function bkUndoAsk(){
  const u=bkUndoNow();if(!u)return;const d=aiDlg("복원을 취소할까요?",null);
  d.set(el("p",{textContent:"되돌리기 전 기록으로 돌아가요. 그 뒤에 새로 적은 것은 사라져요."}),aiBtns(["복원 취소하기",()=>{
    d.close();const here={...bkHere(0),say:"복원을 취소했어요. 되돌리기 전 기록이에요"},out={...u.vals,bkUndo:null};
    if(out.pos&&!bkFresh())out.pos={...out.pos,b:st.b,c:st.c};
    if(bkWrite(out)){try{sessionStorage.setItem("bkDone",JSON.stringify(here))}catch{}location.reload()}else toast("폰 저장 공간이 모자라 취소하지 못했어요",4000);
  },true],["그대로 두기",()=>d.close()]));
}
// 보던 화면 기억(가져오기 직전) → 다시 열린 뒤 그 자리로 + 한 번 알림(js/main.js 맨 처음 그리기 대신 부름)
const bkFresh=()=>tab==="read"&&st.b===0&&st.c===0&&scrollY<=8;
const bkHere=n=>({n,tab,y:Math.round(scrollY),spot:readSpot()});
function bkBack(){
  let h=null;try{h=JSON.parse(sessionStorage.getItem("bkDone"));sessionStorage.removeItem("bkDone")}catch{}
  if(!bkObj(h))return false;
  (async()=>{
    if(h.tab==="notes")tab="notes";
    await render();
    const put=()=>{if(tab==="notes")window.scrollTo(0,h.y);else if(h.spot)readRestore(h.spot)};
    put();const y=scrollY;document.fonts?.ready.then(()=>{if(Math.abs(scrollY-y)<2)put()});   // 글꼴이 늦게 와서 줄이 밀리면 한 번 더(그새 손으로 움직였으면 그대로)
    toast(h.say||`구절 ${h.n}개의 기록을 복원했어요`,4500);
  })();
  return true;
}
// [내 정보] 안의 '내 기록' 칸(js/first.js oiShow(0), 2027-01-01 제이쌤): 무엇이 담기는지 개수로 먼저 보여 줌. 한 절이 담은 구절이면서 형광펜일 수도 있어 따로 셈
function bkCard(){
  const u=bkUndoNow(),all=[...saved.values()],n=f=>el("b",{textContent:all.filter(f).length+"개"});
  return el("div",{className:"ol-paper pf-bk"},el("b",{className:"oi-lab",textContent:"내 기록"}),
    el("p",{},"현재 ",n(isKept),"의 담은 구절, ",n(hasColor),"의 형광펜, ",n(hasMemo),"의 손글씨 메모가 있습니다."),
    el("p",{className:"sub",textContent:"통독·암송 기록과 일정, 화면 설정도 함께 담겨요."}),
    el("div",{className:"bk-btns"},el("button",{type:"button",textContent:"백업하기",onclick:bkExport}),el("button",{type:"button",textContent:"복원하기",onclick:bkImport})),
    ...(u?[el("button",{type:"button",className:"bk-undo",textContent:`복원 취소하기 (${new Date(u.t).getMonth()+1}월 ${new Date(u.t).getDate()}일)`,onclick:bkUndoAsk})]:[]));
}
