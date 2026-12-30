/* 별성경 — js/backup.js : 내 기록 내보내기·가져오기(2026-12-29 제이쌤 — 앱 주소가 바뀌어도 메모를 옮길 수 있게)
   위 설정창 맨 아래 줄(js/top.js)에서 불러요. 폰 저장(localStorage)에 있는 것을 파일 하나로 저장하고, 그 파일을 골라 합쳐요. 인터넷으로 보내지 않아요.
   · 합치는 것: 메모·형광펜·마이노트(saved), 통독 기록(tong:plan), 최근 검색, 다시 읽기 번호 — 어느 쪽 것도 안 잃게
   · 파일 것으로 바꾸는 것: 읽던 자리(pos·tong:pos), 화면 설정(look)
   · 테스트 앱 파일은 테스트 앱에만, 진짜 앱 파일은 진짜 앱에만(env가 다르면 막음)
   새 저장 이름을 만들면 BK_KEYS에도 넣기 */
const BK_KEYS=["saved","tong:plan","pos","tong:pos","look","recentQ","aiFix"];
const BK_ENV=()=>IS_TEST?"test":"main",BK_NAME={test:"테스트 앱",main:"별성경 앱"};
const bkCount=a=>Array.isArray(a)?a.length:0;
function bkMake(){
  const data={};for(const k of BK_KEYS){const v=load(k,null);if(v!==null)data[k]=v}
  return {app:"byeol-bible",kind:"backup",v:1,env:BK_ENV(),at:new Date().toISOString(),data};
}
function bkExport(){
  const f=bkMake(),d=new Date(),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("");
  const url=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:"application/json"}));
  const a=el("a",{href:url,download:`별성경-${IS_TEST?"테스트-":""}기록-${day}.json`});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  toast(`구절 ${bkCount(f.data.saved)}개의 기록을 파일로 저장했어요. '다운로드' 폴더에 있어요`,5000);
}
// ── 합치기 ──
const bkObj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const bkItem=e=>Array.isArray(e)&&typeof e[0]==="string"&&bkObj(e[1])&&["b","c","v"].every(k=>Number.isInteger(e[1][k])&&e[1][k]>=0)&&e[1].b<66&&e[0]===id(e[1].b,e[1].c,e[1].v);
const bkText=(a,b)=>!a?b:!b||a.includes(b)?a:b.includes(a)?b:a+"\n"+b;   // 두 메모가 다르면 이어 붙임(하나도 안 잃게)
function bkVerse(a,b){   // 같은 절이 양쪽에 다 있음: 색은 나중에 고친 쪽, 메모는 둘 다, 담기는 한쪽이라도
  const [o,n]=(a.t||0)<=(b.t||0)?[a,b]:[b,a],memo={};
  for(const k of MKEY){const t=bkText(o.memo?.[k],n.memo?.[k]);if(t)memo[k]=t}
  return {...o,...n,color:hasColor(n)?n.color:hasColor(o)?o.color:null,memo:Object.keys(memo).length?memo:null,n:isKept(a)||isKept(b)};
}
function bkMerge(data){   // 새로 저장할 값들
  const out={};
  if(Array.isArray(data.saved)){
    const m=loadSaved(load("saved",[]));
    for(const [k,d] of loadSaved(data.saved.filter(bkItem)))m.set(k,m.has(k)?bkVerse(m.get(k),d):d);
    out.saved=[...m];
  }
  if(bkObj(data["tong:plan"])){
    const mine=load("tong:plan",{}),days=p=>(Array.isArray(p?.done)?p.done:[]).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x));
    out["tong:plan"]={...data["tong:plan"],...mine,done:[...new Set([...days(mine),...days(data["tong:plan"])])].sort()};
  }
  for(const k of ["pos","tong:pos","look"])if(bkObj(data[k]))out[k]=data[k];
  if(Array.isArray(data.recentQ))out.recentQ=[...new Set([...recentQ(),...data.recentQ.filter(x=>typeof x==="string")])].slice(0,5);
  if(bkObj(data.aiFix))out.aiFix={...data.aiFix,...load("aiFix",{})};
  return out;
}
function bkWrite(out){   // 중간에 저장 공간이 모자라면 모두 원래대로
  const old={};
  try{for(const k of Object.keys(out)){old[k]=localStorage.getItem(k);localStorage.setItem(k,JSON.stringify(out[k]))}return true}
  catch{for(const k of Object.keys(old))try{old[k]===null?localStorage.removeItem(k):localStorage.setItem(k,old[k])}catch{}return false}
}
function bkImport(){
  const inp=el("input",{type:"file",accept:".json,application/json,text/plain,application/octet-stream",hidden:true});
  inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return;let j=null;try{j=JSON.parse(await f.text())}catch{}bkAsk(j)};
  inp.oncancel=()=>inp.remove();
  document.body.append(inp);inp.click();
}
function bkAsk(j){
  const no=t=>{const d=aiDlg("내 기록 가져오기",null);d.set(el("p",{textContent:t}),aiBtns(["알겠어요",()=>d.close(),true]))};
  if(j?.app!=="byeol-bible"||j.kind!=="backup"||!bkObj(j.data))return no("별성경에서 내보낸 기록 파일이 아니에요. 다른 파일을 골라 주세요.");
  if(j.v>1)return no("더 새로운 별성경에서 만든 파일이에요. 앱을 최신 버전으로 바꾼 뒤 다시 해 주세요.");
  if(j.env!==BK_ENV())return no(`이 파일은 ${BK_NAME[j.env]||"다른 앱"}에서 내보낸 거예요. 기록이 섞이지 않게 ${BK_NAME[BK_ENV()]}에는 넣지 않아요.`);
  const at=new Date(j.at),n=Array.isArray(j.data.saved)?j.data.saved.filter(bkItem).length:0,days=bkCount(j.data["tong:plan"]?.done);
  const d=aiDlg("내 기록 가져오기",null);
  d.set(el("p",{textContent:(isNaN(at)?"":`${at.getFullYear()}년 ${at.getMonth()+1}월 ${at.getDate()}일에 내보낸 파일이에요. `)+`구절 ${n}개${days?`, 통독 기록 ${days}일`:""}이 들어 있어요.`}),
    el("p",{className:"ai-why",textContent:"메모·형광펜·마이노트·통독 기록은 지금 것과 합쳐요. 읽던 자리와 화면 설정은 파일에 있는 것으로 바뀌어요."}),
    aiBtns(["가져오기",()=>{
      d.close();
      if(bkWrite(bkMerge(j.data))){try{sessionStorage.setItem("bkDone",String(n))}catch{}location.reload()}
      else no("폰 저장 공간이 모자라 가져오지 못했어요. 원래 기록은 그대로예요.");
    },true]));
}
// 다시 열린 뒤 한 번 알림
try{const n=sessionStorage.getItem("bkDone");if(n!==null){sessionStorage.removeItem("bkDone");setTimeout(()=>toast(`구절 ${n}개의 기록을 가져왔어요`,4000),600)}}catch{}
const bkRow=()=>el("div",{className:"sp-lang sp-bk"},el("b",{textContent:"내 기록"}),el("div",{className:"bk-btns"},
  el("button",{type:"button",textContent:"내보내기",onclick:bkExport}),el("button",{type:"button",textContent:"가져오기",onclick:bkImport})));
