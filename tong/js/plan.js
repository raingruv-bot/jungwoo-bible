/* 통독모드 — tong/js/plan.js : 오늘 읽을 분량 진행 막대 + 지금 읽는 곳 상자 (2026-12-21 제이쌤)
   위 메뉴: [시작 책·장] (지금 읽는 구절 / ━ 오늘 N% ━ 막대) [끝 책·장] / 아래 줄: [새 기능 자리][자동][🔊][⚙Aa]
   통독 일정을 정하는 화면을 만들기 전까지는 '신약을 하루 5장씩, 오늘은 이틀째'로 가정해요(TONG_PLAN만 고치면 됨).
   main.js보다 먼저 불려서, 처음 그리기 전에 한글 보기·오늘 분량 안 자리로 맞춰 둬요. */
const TONG_PLAN={from:39,per:5,day:2};   // from = 마태복음(0부터 센 책 번호), per = 하루 장 수, day = 오늘이 며칠째
// 신약 책마다 장 수(마태복음 → 요한계시록)
const NT_CH=[28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
const TONG_LIST=NT_CH.flatMap((n,i)=>Array.from({length:n},(_,c)=>[TONG_PLAN.from+i,c]));   // [책, 장] 차례
function tongToday(){
  const s=(TONG_PLAN.day-1)*TONG_PLAN.per;
  return TONG_LIST.slice(s,s+TONG_PLAN.per);
}
const tongIdx=(b,c)=>tongToday().findIndex(x=>x[0]===b&&x[1]===c);

// 통독모드는 한글로만 읽어요. 읽던 자리가 오늘 분량 밖이면 오늘 첫 장부터
st.mode="ko";
if(tongIdx(st.b,st.c)<0){const [b,c]=tongToday()[0];st.b=b;st.c=c}

// 처음 안내 팝업(#hint)은 통독모드에선 당분간 안 띄움(2026-12-21 제이쌤 — 기능이 정해지면 다른 모습으로 다시)
showHint=()=>{};

const tongLab=([b,c])=>`${KO[b]}<small>${c+1}${b===18?"편":"장"}</small>`;
function tongPaint(){
  const day=tongToday();if(!day.length)return;
  $("#tg-from").innerHTML=tongLab(day[0]);$("#tg-to").innerHTML=tongLab(day[day.length-1]);
  // 지금 읽는 절 = 헤더 밑으로 24px 넘게 보이는 첫 절(장 넘김 자리 기억과 같은 기준)
  const hb=$("header").getBoundingClientRect().bottom,rows=$$("#main .v");
  const i=Math.max(0,rows.findIndex(x=>x.getBoundingClientRect().bottom>hb+24));
  const v=rows[i]?+rows[i].dataset.verse+1:1;
  const at=$("#tg-at");at.textContent=`${KO[st.b]} ${st.c+1}:${v}`;
  let fs=14;at.style.fontSize=fs+"px";   // 넘치면(데살로니가전서 12:34처럼 긴 것) 0.5px씩 줄임, 최소 11px
  while(fs>11&&at.scrollWidth>at.clientWidth){fs-=.5;at.style.fontSize=fs+"px"}
  // 오늘 분량 중 어디까지: 끝난 장 + 이 장 안에서 (지금 절 앞까지 ÷ 절 수). 장 끝까지 내리면 그 장은 다 읽음
  const k=tongIdx(st.b,st.c);let p;
  if(k<0)p=0;
  else{
    const atEnd=innerHeight+scrollY>=document.documentElement.scrollHeight-4;
    const part=atEnd||!rows.length?1:i/rows.length;
    p=(k+part)/day.length;
  }
  const pc=Math.round(p*100);
  $("#tg-fill").style.width=pc+"%";$("#tg-pct").textContent=$("#tg-pct2").textContent=`오늘 ${pc}%`;
  $(".tg-track").style.setProperty("--p",pc+"%");   // 금색이 찬 부분 위 글자만 진한 갈색(.tg-pct.on)
}
let tongRaf=0;
const tongSoon=()=>{if(tongRaf)return;tongRaf=requestAnimationFrame(()=>{tongRaf=0;tongPaint()})};
addEventListener("scroll",tongSoon,{passive:true});addEventListener("resize",tongSoon);
new MutationObserver(tongSoon).observe($("#main"),{childList:true});
tongSoon();
