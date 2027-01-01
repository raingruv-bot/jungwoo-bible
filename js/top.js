/* 별성경 — js/top.js : 일반읽기의 왼쪽 위 구슬 + 위 손잡이 설정창 이어 주기(2026-12-26 제이쌤)
   구슬·설정창 자체는 통독모드와 같이 쓰는 js/orb.js·js/setpanel.js. 여기는 일반읽기에서 무엇을 보여 줄지만.
   · 띠 = 이 장을 읽은 만큼, 금빛 물 = 이 책의 어디쯤(지금 장 ÷ 이 책의 장 수), 작은 구슬 누름 = 책 고르기, 길게 누름 = 장 고르기
   · 장을 끝까지 읽고 다음 장으로 넘기면 띠가 안으로 부어짐. 덜 읽고 넘기거나 다른 곳으로 가면 숫자만 조용히 바뀜 */
const topOrb=createOrb({label2:"이 책",onTap:()=>openBooks()});
holdPress(topOrb.el.querySelector(".hit"),()=>openChapters());   // 길게 누르기 = 지금 책의 장 고르기(2026-12-26 제이쌤)
const topLevel=(b=st.b,c=st.c)=>(c+1)/chCount(b);
// 이 장을 읽은 비율(0~1): 자동넘김·읽어주기 = 금빛 줄이 지나간 만큼, 손으로 = [다음 장으로]가 다 보일 때까지 내린 만큼
function topPart(){
  if(raOn)return raPart;
  const nx=$("#main .next-ch");if(!nx)return 0;
  const need=nx.getBoundingClientRect().bottom+scrollY-($("nav").getBoundingClientRect().top-8);
  return need>0?Math.min(1,scrollY/need):1;
}
let topOn=false,topRaf=0,topSpot=null;
function topPaint(){
  if(!topOn||tab!=="read"||turning||readKey!==st.b+":"+st.c||!$("#main .next-ch"))return;   // 장이 바뀌는 중
  topOrb.quiet(st.b,st.c,topLevel());   // 책 고르기·검색 등으로 옮겨 왔으면(같은 장이면 아무 일 없음)
  topOrb.ring(topPart());topSpot=readSpot();
}
const topSoon=()=>{if(!topRaf)topRaf=requestAnimationFrame(()=>{topRaf=0;topPaint()})};
addEventListener("scroll",topSoon,{passive:true});addEventListener("resize",topSoon);
new MutationObserver(topSoon).observe($("#main"),{childList:true});
// 첫 화면이 걷힌 뒤 구슬이 나타나 커졌다 작아져요(js/first.js hmOff가 불러요)
function topStart(){topOn=true;topSoon()}
if(!$("#boot"))topStart();
// 장 넘김이 시작될 때(read.js turn): 다 읽고 다음 장으로 가면 붓기를 장 넘김과 한꺼번에
function topTurn([b,c],d){
  if(!topOn)return;
  if(d>0&&topPart()>=.98)topOrb.chapter(b,c,topLevel(b,c),topSoon);
  else topOrb.quiet(b,c,topLevel(b,c));
}

// 설정창: 세 칸 밑에 역본 줄([역본 설정][기준|대조], js/versions.js 2026-12-30), [내 정보] 줄(js/first.js, 내 기록 내보내기·가져오기는 그 안), 버전 줄
const topBible=bibleParts({open:()=>setPanel.box("bible"),close:()=>setPanel.close()});
const topExtra=el("div",{},topBible.row,el("div",{className:"sp-ver"}));
const setPanel=createSetPanel({bar:$("#sp-bar"),orb:topOrb,isAuto:()=>raOn,extra:topExtra,bible:topBible.box,
  onOpen:()=>{pfPaintRow();topExtra.lastChild.replaceChildren(verRow())},   // [내 정보] 줄은 js/first.js가 끼움
  onResize:()=>{if(raOn)raRefit=true;else if(topSpot)readRestore(topSpot);topSoon()},   // 글자 크기·글꼴이 바뀌면 읽던 절이 제자리에
  lang:()=>ttsVer(),isVoice:()=>(raOn&&raVoice)||(autoOn&&autoVoice),
  beforeDelete:()=>{if(raOn&&raVoice){raVoice=false;ttsStop();paintLang()}if(autoOn&&autoVoice){autoVoice=false;ttsStop();autoPaint()}}});   // AI 엔진을 지우기 전에 읽어주기만 멈춤
