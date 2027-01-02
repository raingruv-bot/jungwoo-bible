/* 정우의 성경 — js/nav.js : 돌아가기 버튼(마이노트·별·검색에서 왔을 때), 폰 뒤로가기(◁) 공통 규칙
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* 돌아가기 버튼: 마이노트에서 들어왔을 때 / 검색 결과에서 들어왔을 때 */
let backTo=null,notesY=0;
// 마이노트·별 목록에서 들어오면 위 돌아가기 버튼 대신 맨 아래 두 버튼이
// [성경 계속 읽기(숨쉬듯 빛남)] [↩ M 마이노트로](2026-12-20 줄임, 검색 버튼은 숨김) / [↩ ★ 별 목록으로] / [↩ 🔍 검색 결과로]로 바뀌어요. kind 없으면 원래대로
const NAV_BACK={notes:["m-chip","M"," 마이노트로"],stars:["star-chip","★"," 별 목록으로"],search:["search-chip",""," 검색 결과로"]};
function notesNav(kind){
  const [r,n]=[$("nav [data-tab=read]"),$("nav [data-tab=notes]")];
  $("nav").classList.toggle("from-notes",!!kind);
  paintReadBtn(!!kind);
  n.textContent="";
  if(kind){const [cls,mark,text]=NAV_BACK[kind];const t=document.createElement("template");t.innerHTML='<svg class="ret" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';n.append(t.content.firstChild);
    if(mark)n.append(el("b",{className:cls,textContent:mark}));else{t.innerHTML='<svg class="search-chip" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';n.append(t.content.firstChild)}
    n.append(text)}
  else n.append(el("b",{className:"m-chip",textContent:"M"})," 마이노트");
}
// 아래 탭 왼쪽 버튼(2026-12-20 제이쌤): 읽기 화면 = [카드로 읽기](비둘기 그림, 누르면 카드성경) / 마이노트 탭 = [성경 읽기] / 유사시 = [성경 계속 읽기]
let readBtnLock=0;
function paintReadBtn(from=navBack(backTo)){
  const r=$("nav [data-tab=read]");if(!r)return;
  const card=!from&&tab==="read",label=from?"성경 계속 읽기":card?"카드로 읽기":"성경 읽기";
  if(r.textContent!==label){r.textContent=label;readBtnLock=Date.now()+500}
  r.classList.toggle("card-go",card);if(card)r.classList.remove("on");
  r.disabled=card;   // ★ 통독모드: [카드로 읽기]는 d/t — 누를 수 없고 반투명(tong/css/base.css). 살릴지는 나중에(2026-12-21)
}
const navBack=k=>k==="notes"||k==="stars"||k==="search";
// 돌아갈 곳이 바뀌거나 없어질 때마다 아래 탭을 늘 새로 그려요(예전엔 별→검색으로 바뀔 때 탭이 "별 목록으로"로 남는 일이 있었음)
function showBack(kind){backTo=kind;notesNav(navBack(kind)?kind:null);if(navBack(kind)){$("#back").hidden=true;return}
  const b=$("#back");b.textContent="‹ 검색 결과로 돌아가기";b.hidden=false}
function hideBack(){notesNav(null);backTo=null;$("#back").hidden=true;if(findMarks)clearFindMarks()}
function viewFromNotes(b,c,v){
  notesY=window.scrollY;showBack("notes");
  // 지금 보이는 역본에 없는 절이면 개역한글도 같이 보여 줘요
  if(!langs().some(l=>data[l]?.[b]?.[c]?.[v]))verShow("ko");
  return go(b,c,v);
}

/* 폰 뒤로가기(◁) 공통 규칙: 맨 위에 열린 창부터 하나씩 닫아요. 닫을 게 하나도 없을 때만 "앱을 종료할까요?"
   새 창(팝업·시트)을 만들면 여기에 한 줄 추가해 주세요. 닫은 게 있으면 true */
function closeTopLayer(){
  const ask=$(".ask-shade");if(ask){ask.click();return true}
  if(grape.back())return true;                                           // 황금 포도 축하 화면·포도나무(js/grape.js)
  if(tongHomeOn())return thNoteClose()||tongSheetClose();                // 통독 첫 화면: 편집자의 한마디 → 기간 고르기 창만 닫고, 없으면 시작 화면으로
  if(tfPanel.back())return true;                                         // 글꼴 목록 → 상세 상자 → 설정창(js/setpanel.js)
  const fpk=$(".fpk-shade");if(fpk){fpk.click();return true}            // 글꼴 고르기 창
  const seven=$(".seven-shade");if(seven){seven.click();return true}    // 별 탭의 '7' 목록
  if(!$("#pop").hidden){                                                 // 설정·메모·형광펜 등 팝업
    const typed=$$("#pop textarea").some(a=>a.dataset.orig!==undefined&&a.value!==a.dataset.orig);
    if(typed&&!window.confirm("쓰던 메모를 저장하지 않고 닫을까요?"))return true;
    closePop();return true}
  if(!$("#search").hidden){const s=$("#search");s.hidden=true;s.textContent="";if(backTo==="search")hideBack();return true}   // 검색 창
  if(!$("#sheet").hidden){const s=$("#sheet");if(s._backToBooks&&s.querySelector(".ch-head")){s._backToBooks=false;openBooks();return true}s.hidden=true;return true}   // 책·장 고르기, 별 목록 — 장 고르기를 책 목록에서 왔으면 ◁ = 책 다시 고르기
  if(tab==="read"&&sel.size){sel.clear();refresh();paintBar();return true}   // 고른 구절이 있으면 선택부터 풀기
  if(backTo&&(navBack(backTo)||!$("#back").hidden)){$("#back").click();return true}          // 마이노트·검색·별에서 들어온 읽기 화면 → 돌아가기
  if(tab==="notes"){$("[data-tab=read]").click();return true}             // 마이노트 → 성경 읽기
  tongHome();return true;                                                // 통독 읽기 → 통독 첫 화면(2026-12-30)
}
