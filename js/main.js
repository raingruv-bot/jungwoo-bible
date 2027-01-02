/* 정우의 성경 — js/main.js : 버튼 연결, 폰 ◁·키보드, 마이노트 불러오기, 앱 시작, 새 버전 확인
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 버튼 ───── */
$("#prev").onclick=()=>step(-1);$("#next").onclick=()=>step(1);$("#book-prev").onclick=()=>stepBook(-1);$("#book-next").onclick=()=>stepBook(1);$("#where").onclick=openBooks;$("#chapter").onclick=()=>openChapters();
$("#find").onclick=openSearch;$("#aa").onclick=()=>setPanel.open();   // 숨겨 둔 옛 버튼(설정은 위 손잡이 바)
$("#back").onclick=async()=>{
  if(backTo==="notes"){hideBack();tab="notes";sel.clear();await render();window.scrollTo(0,notesY)}
  else if(backTo==="stars"){hideBack();openBooks("stars-back")}
  else openSearch();
};
$$("[data-tab]").forEach(x=>x.onclick=e=>{
  if(x.dataset.tab==="read"&&e.isTrusted&&Date.now()<readBtnLock)return;   // 글자가 막 바뀐 뒤 0.5초는 안 눌림(두 번 누름으로 카드가 열리는 것 막기)
  if(navBack(backTo)){   // 마이노트·별에서 들어온 상태: [성경 계속 읽기]는 지금 자리에서 그대로 읽기, [돌아가기]는 보던 자리로
    if(x.dataset.tab==="read"){hideBack();return}
    $("#back").click();return}
  if(x.dataset.tab==="read"&&tab==="read"){openCards();return}   // 읽기 화면에선 [카드로 읽기](2026-12-20)
  tab=x.dataset.tab;undo=null;sel.clear();hideBack();window.scrollTo(0,0);render();if(tab==="read")showHint()});
$("#clear").onclick=()=>{sel.clear();refresh();paintBar()};
$("#copy").onclick=async()=>{copyText(await verseText(st.b,st.c,[...sel].sort((a,b)=>a-b)))};
$("#keep").onclick=()=>{
  if(!canEdit())return;
  const {b,c}=st,jobs=[...sel].map(v=>change(b,c,v,{n:true}));
  sel.clear();refresh();paintBar();
  Promise.all(jobs).then(r=>{if(r.every(Boolean))toast("마이노트에 담았어요")});
};
$("#memo").onclick=()=>{if(sel.size!==1)return toast("메모는 한 절만 골라 주세요");openMemo(st.b,st.c,[...sel][0])};
$("#highlight").onclick=()=>{if(sel.size)openColors([...sel].sort((a,b)=>a-b)[0])};
// 바깥(.box 밖)을 누르면 닫기. 단, 누른 버튼이 클릭 처리 중에 다시 그려져 화면에서 빠졌으면(메모 ×·되살리기 등)
// closest로 .box 안인지 알 수 없으니 바깥 클릭으로 치지 않아요(예전엔 그래서 메모 창이 통째로 닫혔음, 2026-12-17)
$("#pop").onclick=e=>{if(!e.target.isConnected)return;if(!e.target.closest("#pop .box"))closePop()};
readDrag($("#main"));readPinch($("#main"));
cardGesture($("#cards"));
cardPinchGesture($("#cards"));
// [확인]을 누르면 닫기(2026-12-17): 홈 화면 앱은 '한 단계 뒤'가 없어서 history.back()만으로는 안 닫혀요.
// 먼저 창 닫기를 해 보고, 그래도 남아 있으면(브라우저에서 연 경우 등) 뒤로 가기, 그래도 남으면 안내.
function exitApp(){
  backLeaving=true;
  try{window.close()}catch{}
  setTimeout(()=>{
    if(document.visibilityState!=="visible")return;
    history.go(-backAt-1);if(backAt)setTimeout(()=>history.go(-backAt),60);   // 앱 앞에 다른 화면이 있으면 거기로, 없으면(홈 화면 앱) 받침만 모두 치움
    setTimeout(()=>{if(document.visibilityState==="visible")toast("◁를 한 번 더 누르면 앱이 닫혀요")},400);
  },250);
}
window.addEventListener("popstate",event=>{
  const d=backDepth(event.state),went=d<backAt;backAt=d;
  if(backLeaving||!went)return;
  if(!d)backFill(1);   // 받침을 다 썼으면 한 장이라도(보통은 화면을 만질 때 js/cards.js backFill이 채움)
  if(gdBack())return;   // 사용법 안내(js/guide.js)가 늘 맨 위
  if(rcBack())return;   // 암송모드(js/recite.js)가 맨 위에 떠 있으면 그것부터
  if(cardV!==null){   // 카드 화면: 위에 뜬 것부터 하나씩, 없으면 카드 닫기
    if(autoBackNode)closeAutoBack();                    // 자동읽기 '뒤로가기' 창
    else if($(".ask-shade"))$(".ask-shade").click();    // "바꾼 설정을 취소할까요?"
    else if(setPanel.isOpen)setPanel.back();                  // 속도·목소리 상자
    else if(!$("#pop").hidden)closePop();
    else if(wheelNode)closeWheel();
    else cardBack();
    return;
  }
  if(closeTopLayer())return;   // 열린 창이 있으면 그것만 닫고 앱은 그대로
  if(hmOn()||oiOn()){   // 첫 화면·첫 인사 첫 장에서 ◁ = 앱 끝내기
    if(window.confirm("앱을 종료할까요?"))exitApp();
    return;
  }
  raStop();hideHint();hmShow();   // 읽기 화면에서 닫을 창이 없으면 첫 화면으로(2026-12-31, js/first.js)
});
document.addEventListener("keydown",e=>{
  // Esc = 맨 위 창 하나 닫기(폰 ◁와 같은 closeTopLayer, 2026-12-21 키보드). 카드 화면은 아래 예전 방식
  if(e.key==="Escape"&&cardV===null&&!wheelNode&&!autoBackNode&&!e.target.closest(".memo-field,textarea")){if(closeTopLayer())e.preventDefault();return}
  if(setPanel.isOpen&&cardV!==null){if(e.key==="Escape")e.preventDefault(),setPanel.back();return}
  if(e.target.closest("input,textarea")||!$("#pop").hidden||!$("#sheet").hidden||!$("#search").hidden)return;
  const d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0,u=e.key==="ArrowDown"?1:e.key==="ArrowUp"?-1:0;
  if(e.key==="Escape"&&wheelNode)closeWheel();
  else if(e.key==="Escape"&&autoBackNode)closeAutoBack();
  else if(e.key==="Escape"&&cardV!==null)cardBack();
  else if(autoBackNode)return;
  else if(cardV!==null){if(d)chapterCard(d);else if(u)stepCard(u)}
  else if(d&&tab==="read")step(d);
});

(async()=>{
  let db=null,uid=null;
  try{
    if(window.claude){
      db=await window.claude.use("db");
      const user=await window.claude.use("user");
      uid=user?await user.id():null;
    }
  }catch{}
  if(db&&uid){
    col=db.collection("data/users/"+uid);
    col.onSnapshot(snap=>{
      saved=loadSaved(snap.docs.map(d=>[d.id,d.data()]));
      if(!snap.metadata.fromCache)ready=true;
      refresh();
    },()=>toast("마이노트를 불러오지 못했어요"));
  }else{
    col=null;saved=loadSaved(load("saved",[]));ready=true;refresh();
  }
})();
applyLook();
if(!bkBack())render();   // 읽기 안내(#hint)는 첫 화면의 [성경 읽기]를 처음 누를 때(js/first.js hmRead)
if($("#boot")){hmStart();$("#boot").remove();lgBack()}   // 앱을 열면 첫 화면(처음 한 번은 첫 인사). 기록을 가져온 뒤엔 #boot가 없어 보던 자리로(js/backup.js)

/* 버전 확인: 깃허브의 version.json 번호가 이 앱의 번호보다 크면 "새 버전" 안내창을 띄워요.
   업데이트를 올릴 때마다 APP_VERSION(index.html 아래쪽)과 version.json의 번호를 똑같이 올려 주세요. (예: 2026121401 → 2026121402)
   tools/bump_version.py를 돌리면 css·js 파일 번호까지 한 번에 올려요. */
let versionCheckedAt=0;
async function checkVersion(){
  if(!navigator.onLine||Date.now()-versionCheckedAt<60000)return;   // 1분 안에는 다시 확인하지 않아요
  versionCheckedAt=Date.now();
  try{
    const r=await fetch("./version.json?t="+Date.now(),{cache:"no-store"});
    if(!r.ok)return;
    const {version}=await r.json();
    if(Number(version)>APP_VERSION)showUpdate();
  }catch{}
}
function showUpdate(){
  if($("#update"))return;
  const btn=el("button",{type:"button",textContent:"지금 받기"});
  const bar=el("div",{id:"update"},el("span",{textContent:"✨ 새 버전이 나왔어요"}),btn);
  bar.setAttribute("role","status");
  btn.onclick=()=>getLatest(btn);
  document.body.append(bar);
}
/* 설정창 맨 아래 '업데이트 체크'(2027-01-01 제이쌤 나안): 글 두 줄 + 동그란 단추 하나. 설정창을 열 때마다 저절로 확인.
   최신 = 초록 ✓(누르면 다시 확인) · 새 버전 = 금빛 ↓(누르면 "업데이트할까요?") · 인터넷 없음 = ↻(누르면 다시 확인) */
const UPD_IC={ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',new:'<path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14"/>',re:'<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 3.5v4h-4"/>'};
function verRow(){
  const say=el("small"),btn=el("button",{type:"button"}),row=el("div",{className:"sp-lang sp-upd"},el("span",{},el("b",{textContent:"업데이트 체크"}),say),btn);let run=0;
  say.setAttribute("aria-live","polite");
  const set=(k,t,label,fn)=>{btn.className="upd-"+k;btn.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${UPD_IC[k]||UPD_IC.re}</svg>`;say.textContent=t;btn.setAttribute("aria-label",label);btn.disabled=!fn;btn.onclick=fn};
  const check=async tap=>{
    const n=++run;set("wait","확인하고 있어요…","업데이트 확인 중",null);
    try{
      const [r]=await Promise.all([fetch("./version.json?t="+Date.now(),{cache:"no-store"}),tap?new Promise(ok=>setTimeout(ok,600)):0]);   // 손으로 눌렀을 땐 도는 모습이 보이게 조금
      const v=r.ok?Number((await r.json()).version):0;if(!v)throw 0;if(n!==run)return;
      if(v>APP_VERSION){set("new","새 버전이 나왔어요","업데이트하기",updAsk);if(tap)updAsk()}
      else set("ok","최신 버전이에요 · "+APP_VERSION,"최신 버전이에요. 다시 확인하기",()=>check(true));
    }catch{if(n===run)set("re","인터넷 연결을 확인해 주세요","다시 확인하기",()=>check(true))}
  };
  check();return row;
}
function updAsk(){
  const d=aiDlg("업데이트할까요?",null);
  d.set(el("p",{textContent:"새 버전이 나왔어요. 잠깐이면 받아요."}),el("p",{className:"ai-why",textContent:"메모·형광펜·통독 기록은 그대로 있어요."}),
    aiBtns(["업데이트",e=>getLatest(e.currentTarget),true],["나중에",()=>d.close()]));
}
// 최신 버전 받기: 폰에 보관해 둔 옛 파일을 지우고(메모·형광펜·마이노트는 그대로예요) 깃허브의 새 파일을 받아요.
// '새 버전' 안내의 [지금 받기]와 설정창 '업데이트 체크'가 같이 써요
async function getLatest(btn){
  btn.disabled=true;btn.textContent="받는 중…";
  try{
    if("caches" in window){const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)).map(k=>caches.delete(k)))}
    const reg="serviceWorker" in navigator&&await navigator.serviceWorker.getRegistration();
    if(reg)await reg.update().catch(()=>{});
    await Promise.all(["./","./index.html",bookUrl("ko",st.b)].map(u=>fetch(u,{cache:"reload"}).catch(()=>{})));
  }finally{location.reload()}
}
setTimeout(checkVersion,3000);
// 별(★) 탭은 js/stars.js 파일에 따로 있어요(별 탭을 열 때 쓰니까 앱이 열린 뒤에 받아요). 버전 번호를 붙여서, 앱이 새로 올라가면 새 파일을 받아요
document.head.append(Object.assign(document.createElement("script"),{src:"./js/stars.js?v="+APP_VERSION}));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkVersion()});
