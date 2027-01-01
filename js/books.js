/* 정우의 성경 — js/books.js : 책·장 고르기 창(구약·신약·별 탭)
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 책·장 고르기 ───── */
// 책 고르기 버튼: 이름이 버튼 폭을 넘치는 것만 (한글은 글자 사이를 먼저 조금 좁히고) 0.5px씩 줄여요(한글 최소 13px, 영어 최소 9px)
function fitBookNames(grid){
  grid.querySelectorAll(".book-option .book-ko,.book-option .book-en").forEach(s=>{
    s.style.fontSize="";s.style.letterSpacing="";
    const box=s.parentElement.clientWidth,ko=s.classList.contains("book-ko"),min=ko?13:9;
    // 한글은 줄이기 전에 글자 사이부터 조금 좁혀요(함렛은 폭이 넓어 데살로니가전서가 13px까지 작아졌어요, 2026-12-19)
    if(ko)for(const ls of [-.02,-.04])if(s.scrollWidth>box-2)s.style.letterSpacing=ls+"em";
    let f=parseFloat(getComputedStyle(s).fontSize);
    while(s.scrollWidth>box-2&&f>min){f-=.5;s.style.fontSize=f+"px"}
  });
}
/* 책·별 창: 왼쪽으로 밀면 창이 따라가다가 닫혀요(폰 ◁와 같은 일). 세로 스크롤은 그대로 */
function sheetSwipe(w,close){
  let x0=null,y0=0,dx=0,on=null,swiped=false,bar=null;
  w.style.touchAction="pan-y";
  w.addEventListener("touchstart",e=>{
    swiped=false;on=null;dx=0;x0=null;
    if(e.touches.length!==1||e.target.closest(".seven-sheet,.seven-shade"))return;
    x0=e.touches[0].clientX;y0=e.touches[0].clientY;w.style.transition="";
  },{passive:true});
  w.addEventListener("touchmove",e=>{
    if(x0===null)return;
    const mx=e.touches[0].clientX-x0,my=e.touches[0].clientY-y0;
    if(on===null){if(Math.abs(mx)<12&&Math.abs(my)<12)return;on=mx<0&&Math.abs(mx)>Math.abs(my)*1.4;
      if(on){swiped=true;bar=w.querySelector(".stars-sevenbar");if(bar)bar.style.opacity="0"}}   // 아래 고정 상자는 밀리는 동안 잠깐 숨겨요
    if(!on)return;
    dx=Math.min(0,mx);w.style.transform=`translateX(${dx}px)`;w.style.opacity=String(Math.max(.2,1+dx/innerWidth));
  },{passive:true});
  const end=()=>{
    if(!on){x0=null;return}
    on=null;x0=null;w.style.transition="transform .2s ease-out,opacity .2s ease-out";
    if(dx<-Math.min(90,innerWidth*.25)){w.style.transform="translateX(-100%)";w.style.opacity="0";setTimeout(close,200)}
    else{w.style.transform="";w.style.opacity="";setTimeout(()=>{if(bar)bar.style.opacity=""},200)}
  };
  w.addEventListener("touchend",end);w.addEventListener("touchcancel",end);
  w.addEventListener("click",e=>{if(swiped){e.stopPropagation();e.preventDefault();swiped=false}},true);   // 밀다가 버튼이 눌리지 않게
}
const BOOK_GROUPS=[[0,5,"모세오경"],[5,17,"역사서"],[17,22,"시가서"],[22,27,"대선지서"],[27,39,"소선지서"],
  [39,43,"복음서"],[43,44,"역사서"],[44,57,"바울서신"],[57,65,"일반서신"],[65,66,"예언서"]];   // [첫 책, 끝 책+1, 이름]
const BOOK_CELL=[0,5,17,22,43,44,65];   // 이 책으로 시작하는 묶음은 이름표를 첫 책 옆 빈칸에(창·수·욥·사·행·롬·계)
let pickTestament=null;   // 고르는 중인 쪽: 신약 탭을 누르면 구약 탭을 누를 때까지 신약(장을 고르면 지움, 2026-12-21 제이쌤)
/* ── 초성 서랍(2026-12-31 제이쌤): 책 목록 맨 위에서 한 번 더 당기면 탭 밑에서 초성이 내려와요 ──
   · 탭을 누르거나 목록을 열면 초성이 보였다가 1초 안에 위로 스크롤되어 사라짐("당기면 나와요" 힌트)
   · 목록을 손으로 거슬러 올리는 동안엔 끝자락만 살랑(peek, js/setpanel.js 설정창과 같은 느낌) — 이렇게는 안 열림
   · 맨 위에서 '새로' 당겨야 열림(올리던 손가락 그대로면 살랑만). 열린 뒤 아래로 스크롤하면 목록과 함께 올라가 사라짐
   · 초성을 고르면 서랍은 탭 밑에 고정(.pin), [전체]·같은 초성·폰 ◁ = 모두 보기 */
const CHO={stay:430,out:460,open:240,peek:420};   // ms: 힌트가 머무는 시간 / 올라가 사라지는 시간 / 당겨 놓았을 때 / 살랑 머무는 시간
const choOf=t=>"ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[(t.charCodeAt(0)-0xAC00)/588|0];
function choDrawer(s,w,tabs,onPick){
  const panel=el("div",{className:"cho-in",role:"group"}),box=el("div",{className:"cho"},panel),ghost=el("div",{className:"cho-in"}),peekBox=el("div",{className:"cho-peek"},el("div",{},ghost));
  panel.setAttribute("aria-label","초성으로 책 찾기");peekBox.setAttribute("aria-hidden","true");peekBox.inert=true;
  let h=0,H=0,filt=null,off=true,raf=0,hintT=0,hinting=false,touch=null,restT=0,peekT=0,lastY=0,handT=-1e9,wheelT=-1e9;
  const range=()=>s.scrollHeight-s.clientHeight;
  const setH=v=>{h=v;box.style.height=v+10+"px";panel.inert=v<H*.9};
  const stop=()=>{cancelAnimationFrame(raf);clearTimeout(hintT);raf=0};
  const jump=y=>{s.scrollTop=y;lastY=s.scrollTop};
  function slide(to,ms,done){
    stop();const from=h,t0=performance.now();if(matchMedia("(prefers-reduced-motion:reduce)").matches)ms=1;
    const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/ms));setH(from+(to-from)*(1-(1-k)**3));if(k<1)raf=requestAnimationFrame(f);else{raf=0;done?.()}};
    raf=requestAnimationFrame(f);
  }
  const leave=()=>slide(0,CHO.out,()=>{hinting=false});
  const unpeek=()=>{clearTimeout(peekT);ghost.style.transform=""};
  function peek(px){if(off||h>0)return;ghost.style.transform=`translateY(${px}px)`;clearTimeout(peekT);peekT=setTimeout(unpeek,CHO.peek)}
  function letters(books){   // 이 탭의 책에 있는 초성만
    const cs=[...new Set(books.map(b=>choOf(KO[b])))].sort();
    for(const p of [panel,ghost]){
      p.textContent="";
      for(const c of [...cs,"전체"])p.append(el("button",{className:c===filt?"on":"",textContent:c,onclick:()=>{const n=c==="전체"||c===filt?null:c;if(n!==filt)choose(n)}}));
      p.append(el("i"));
    }
    panel.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.className==="on")));
    H=panel.offsetHeight;w.style.setProperty("--cho-top",tabs.offsetHeight+"px");
  }
  function choose(c){filt=c;stop();hinting=false;setH(H);box.classList.toggle("pin",!!c);onPick();jump(0)}
  w.addEventListener("touchstart",e=>{
    handT=performance.now();clearTimeout(restT);
    if(hinting){stop();if(box.contains(e.target))hinting=false}   // 힌트 중에 초성을 누르면 그대로 열려 있고, 책을 누르면 손을 뗄 때까지 멈춤(엉뚱한 책이 안 눌리게)
    touch=e.touches.length===1&&!off?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:handT,top:s.scrollTop<=0,base:h,mode:null,y0:null}:null;
  },{passive:true});
  w.addEventListener("touchmove",e=>{
    handT=performance.now();if(!touch||e.touches.length>1)return;
    const p=e.touches[0],mx=p.clientX-touch.x,my=p.clientY-touch.y;
    if(!touch.mode){
      if(Math.max(Math.abs(mx),Math.abs(my))<4)return;
      const up=Math.abs(my)>Math.abs(mx)&&touch.top&&!filt&&e.cancelable;
      touch.mode=up&&my>0&&h<H?"drag":up&&my<0&&h>0&&range()<H?"drag":"no";   // 뒤쪽 = 목록이 짧아 스크롤로는 못 밀어 넣을 때
      if(touch.mode==="drag"){stop();hinting=false;unpeek()}
    }
    if(touch.mode==="drag"){e.preventDefault();setH(Math.max(0,Math.min(H,touch.base+my)));return}
    if(s.scrollTop>0){touch.y0=p.clientY;return}   // 올리던 손가락이 맨 위에 닿은 뒤: 살랑만
    if(touch.y0!==null&&p.clientY-touch.y0>4)peek(Math.min(36,12+(p.clientY-touch.y0)*.2));
  },{passive:false});
  const end=()=>{
    const t=touch;touch=null;
    if(t?.mode==="drag"){const d=h-t.base,fast=Math.abs(d)/(performance.now()-t.t)>.5&&Math.abs(d)>20;
      const open=d>=0?h>H*.3||fast:!(h<H*.7||fast);slide(open?H:0,CHO.open)}
    else if(hinting)leave();
    else rest();
  };
  w.addEventListener("touchend",end);w.addEventListener("touchcancel",end);
  w.addEventListener("wheel",e=>{
    const now=performance.now(),fresh=now-wheelT>200;handT=wheelT=now;if(off||filt)return;
    if(e.deltaY<0&&s.scrollTop<=0&&h<H&&!raf){if(fresh){hinting=false;unpeek();slide(H,CHO.open)}else peek(30)}
    else if(e.deltaY>0&&h>0&&range()<H){hinting=false;slide(0,CHO.open)}
  },{passive:true});
  // 스크롤이 멎으면: 다 지나갔으면 몰래 접고(보이는 자리는 그대로), 반쯤 걸렸으면 가까운 쪽으로
  function rest(){clearTimeout(restT);restT=setTimeout(()=>{
    const y=s.scrollTop;if(!w.isConnected||touch||raf||filt||off||h<=0||y<=0)return;
    if(y>=h){const n=y-h;setH(0);jump(n)}else if(range()>=h)s.scrollTo({top:y>h*.35?h:0,behavior:"smooth"});
  },140)}
  const onScroll=()=>{
    if(!w.isConnected){s.removeEventListener("scroll",onScroll);return}
    const y=s.scrollTop;if(y<lastY-1&&performance.now()-handT<900)peek(Math.min(30,8+(lastY-y)*.6));
    lastY=y;rest();
  };
  s.addEventListener("scroll",onScroll,{passive:true});
  s._choOff=()=>{if(!w.isConnected||!filt)return false;choose(null);return true};   // 폰 ◁: 초성을 골라 둔 상태면 먼저 모두 보기로(js/nav.js)
  return {box,peekBox,letters,get filt(){return filt},
    tab(show,hint){   // 탭이 바뀔 때: show = 구약·신약(별 탭엔 없음), hint = 잠깐 보여 주기. 열어 둔 채 탭을 바꾸면 그대로 열어 둠
      const kept=!off&&h>=H&&H>0&&!hinting&&s.scrollTop<h;
      stop();unpeek();filt=null;hinting=false;off=!show;box.hidden=peekBox.hidden=!show;box.classList.remove("pin");jump(0);
      return ()=>{if(!show)return;if(kept){setH(H);return}
        setH(hint?H:0);if(hint){hinting=true;hintT=setTimeout(leave,CHO.stay)}};
    }};
}
function openBooks(start){   // start: "stars"면 별 탭으로, "stars-back"이면 별 목록으로 돌아온 것
  const s=$("#sheet"),w=el("div",{className:"wrap"}),again=!s.hidden&&!!s.querySelector(".ch-head");   // again = 장 고르기에서 되돌아옴(초성 힌트 안 보여 줌)
  s.textContent="";s.append(w);s.hidden=false;s.scrollTop=0;
  let testament=String(start).startsWith("stars")?2:pickTestament??(st.b<39?0:1);   // 0 구약, 1 신약, 2 별
  const tabs=el("div",{className:"book-tabs",role:"group"});
  scrollHint(s,{head:tabs,down:false});   // 더있어요 신호: 위로 숨으면 금색 선 밑 그림자(전체 화면이라 아래 흐림은 없음)
  tabs.setAttribute("aria-label","성경 책 분류");
  const grid=el("div",{className:"grid books"});
  const oldTab=el("button",{className:"book-tab",textContent:"구약",onclick:()=>selectTestament(0)});
  const newTab=el("button",{className:"book-tab",textContent:"신약",onclick:()=>selectTestament(1)});
  const starTab=el("button",{className:"book-tab star-tab",onclick:()=>selectTestament(2)});
  // 별 탭: 오른쪽 위에 반짝이 두 개가 살랑살랑 떠다니며 빛나요(시안 B)
  const spark=`<path d="M12 1C12.8 8 16 11.2 23 12 16 12.8 12.8 16 12 23 11.2 16 8 12.8 1 12 8 11.2 11.2 8 12 1z"/>`;
  starTab.innerHTML=`별<svg class="tw tw1" viewBox="0 0 24 24" aria-hidden="true">${spark}</svg><svg class="tw tw2" viewBox="0 0 24 24" aria-hidden="true">${spark}</svg>`;
  const starPane=el("div",{className:"stars-pane"});   // 별 탭 내용은 js/stars.js가 채워요
  const renderBooks=()=>{
    [oldTab,newTab,starTab].forEach((x,i)=>{x.classList.toggle("on",testament===i);x.setAttribute("aria-pressed",String(testament===i))});
    tabs.classList.toggle("ot",testament===0);tabs.classList.toggle("nt",testament===1);tabs.classList.toggle("st",testament===2);grid.classList.toggle("nt",testament===1);   // 구약 = 금빛, 신약 = 플래티넘 화이트블루(2026-12-21 제이쌤)
    grid.hidden=testament===2;starPane.hidden=testament!==2;
    if(testament===2){
      if(window.Stars)Stars.render(starPane,s,start==="stars-back");
      else{starPane.textContent="";starPane.append(el("p",{className:"note",textContent:"별 목록을 불러오는 중이에요… 잠시 뒤 다시 눌러 주세요."}))}
      start=null;return;
    }
    starPane.textContent="";
    const [from,end]=testament===0?[0,39]:[39,66];
    grid.textContent="";
    const all=Array.from({length:end-from},(_,i)=>from+i),book=b=>el("button",{className:`book-option${b===st.b?" on":""}`,onclick:()=>openChapters(b,true)},bookLabel(b),ribbons(colorSet(d=>d.b===b)));
    cho.box.classList.toggle("nt",testament===1);cho.peekBox.classList.toggle("nt",testament===1);cho.letters(all);
    if(cho.filt){   // 초성을 골랐으면 그 초성으로 시작하는 책만(분류 묶음 없이 한 묶음)
      const hit=all.filter(b=>choOf(KO[b])===cho.filt);
      grid.append(el("div",{className:"bk-grp"},el("div",{className:"bk-name"},el("span",{className:"lab"},el("b",{textContent:cho.filt}),el("small",{textContent:hit.length+"권"}))),el("div",{className:"bk-in"},...hit.map(book))));
      fitBookNames(grid);return;
    }
    // 분류 묶음(2026-12-21 제이쌤): 두 번째·네 번째 묶음은 회색 띠(오른쪽 화면 끝까지) + 이름표 오른쪽("12권 역사서") → 좌우좌우좌
    // BOOK_CELL 책은 옆 빈칸에 이름표(선은 책 상자 뒤로 숨음) — 삼상·삼하, 고전·고후 같은 짝이 나란히 남게
    BOOK_GROUPS.filter(([a])=>a>=from&&a<end).forEach(([a,z,name],i)=>{
      const right=i%2===1,label=()=>el("span",{className:"lab"},el("b",{textContent:name}),el("small",{textContent:`${z-a}권`}));
      const box=el("div",{className:"bk-in"}),cell=BOOK_CELL.includes(a);
      for(let b=a;b<z;b++){
        if(cell&&b===a&&!right)box.append(el("div",{className:"bk-cell"},label()));
        box.append(book(b));
        if(cell&&b===a&&right)box.append(el("div",{className:"bk-cell r"},label()));
      }
      grid.append(el("div",{className:"bk-grp"},...(cell?[]:[el("div",{className:"bk-name"+(right?" r":"")},label())]),box));
    });
    fitBookNames(grid);document.fonts?.ready.then(()=>fitBookNames(grid));   // 글꼴이 늦게 내려와도 다시 맞춰요
  };
  function selectTestament(value){testament=value;if(value<2)pickTestament=value;show(true)}
  const cho=choDrawer(s,w,tabs,()=>renderBooks()),show=hint=>{const go=cho.tab(testament<2,hint);renderBooks();go()};
  tabs.append(oldTab,newTab,starTab);w.append(tabs,cho.peekBox,cho.box,grid,starPane);sheetSwipe(w,()=>{s.hidden=true});show(!again);   // 닫기는 폰 ◁ 또는 왼쪽으로 밀기
}
function openChapters(b=st.b,fromBooks=false){
  const s=$("#sheet"),w=el("div",{className:"wrap"});s.textContent="";s.append(w);s.hidden=false;s.scrollTop=0;
  s._backToBooks=fromBooks;   // 책 목록에서 왔으면 폰 ◁ = 책 다시 고르기(nav.js closeTopLayer)
  // 장 번호는 10장씩 한 묶음(.ch-grp) — 11–20·31–40…은 회색 띠가 화면 끝까지(오른쪽·왼쪽 번갈아), 2026-12-21 제이쌤
  const g=el("div",{className:"ch-grid"+(b<39?"":" nt")});let grp;
  for(let c=0;c<chCount(b);c++){
    if(c%10===0)g.append(grp=el("div",{className:"grid num ch-grp"}));
    grp.append(el("button",{className:b===st.b&&c===st.c?"on":"",onclick:()=>{s.hidden=true;pickTestament=null;go(b,c)}},String(c+1),ribbons(colorSet(d=>d.b===b&&d.c===c))));
  }
  // 제목 D안: [‹ 책 다시 고르기] + "구약 · 01 / 66" 알약 / 함렛 큰 제목 / 기울인 영어 이름(막대는 2027-01-01에 뺌)
  const head=el("div",{className:"ch-head"+(b<39?"":" nt")},
    // 왼쪽 위 버튼 = 들어온 곳으로 돌아가기(2026-12-22 제이쌤): 책 목록에서 왔으면 "‹ 책 다시 고르기", 읽기 화면(위 '장' 상자)에서 왔으면 "‹ 성경 읽기"(창만 닫음)
    el("div",{className:"ch-top"},el("button",{className:"rebook",textContent:fromBooks?"‹ 책 다시 고르기":"‹ 성경 읽기",onclick:fromBooks?()=>openBooks():()=>{s.hidden=true}}),
      el("span",{className:"ch-pill",textContent:b===st.b?`현재 ${st.c+1} / ${chCount(b)} 장`:`전체 ${chCount(b)} 장`})),   // 2026-12-21 제이쌤: 책 순서(01/66)는 장으로 오해돼서 바꿈
    el("div",{className:"ch-roll"},el("h2",{className:"ch-title"},el("span",{className:"ch-tm"+(b<39?"":" nt"),textContent:b<39?"구약 ·":"· 신약"}),KO[b]),el("div",{className:"ch-en",textContent:EN[b]})));   // .ch-roll = 두루마리 그림(2027-01-01 제이쌤 그림·나안, css/books.css)
  w.append(head,g);
  // 지금 읽는 장(.on)이 제목 밑 보이는 곳 한가운데에 오게(2026-12-22 제이쌤 — 시편 133편인데 1편부터 보였음). 끝 장이면 맨 아래까지만.
  const on=g.querySelector("button.on");
  if(on){const sr=s.getBoundingClientRect(),hb=head.getBoundingClientRect().bottom,r=on.getBoundingClientRect();s.scrollTop+=Math.round(r.top+r.height/2-(hb+sr.bottom)/2)}
  scrollHint(s,{head,down:false});   // 제목은 위에 고정(sticky), 장 번호가 그 밑으로 지나가면 제목 밑 그림자(2026-12-21 제이쌤)
  sheetSwipe(w,()=>{s.hidden=true});   // 책 목록처럼 왼쪽으로 밀면 닫혀요
}
