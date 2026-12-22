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
function openBooks(start){   // start: "stars"면 별 탭으로, "stars-back"이면 별 목록으로 돌아온 것
  const s=$("#sheet"),w=el("div",{className:"wrap"});s.textContent="";s.append(w);s.hidden=false;s.scrollTop=0;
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
    // 분류 묶음(2026-12-21 제이쌤): 두 번째·네 번째 묶음은 회색 띠(오른쪽 화면 끝까지) + 이름표 오른쪽("12권 역사서") → 좌우좌우좌
    // BOOK_CELL 책은 옆 빈칸에 이름표(선은 책 상자 뒤로 숨음) — 삼상·삼하, 고전·고후 같은 짝이 나란히 남게
    BOOK_GROUPS.filter(([a])=>a>=from&&a<end).forEach(([a,z,name],i)=>{
      const right=i%2===1,label=()=>el("span",{className:"lab"},el("b",{textContent:name}),el("small",{textContent:`${z-a}권`}));
      const box=el("div",{className:"bk-in"}),cell=BOOK_CELL.includes(a);
      for(let b=a;b<z;b++){
        if(cell&&b===a&&!right)box.append(el("div",{className:"bk-cell"},label()));
        box.append(el("button",{className:`book-option${b===st.b?" on":""}`,onclick:()=>openChapters(b,true)},bookLabel(b),ribbons(colorSet(d=>d.b===b))));
        if(cell&&b===a&&right)box.append(el("div",{className:"bk-cell r"},label()));
      }
      grid.append(el("div",{className:"bk-grp"},...(cell?[]:[el("div",{className:"bk-name"+(right?" r":"")},label())]),box));
    });
    fitBookNames(grid);document.fonts?.ready.then(()=>fitBookNames(grid));   // 글꼴이 늦게 내려와도 다시 맞춰요
  };
  function selectTestament(value){testament=value;if(value<2)pickTestament=value;s.scrollTop=0;renderBooks()}
  tabs.append(oldTab,newTab,starTab);w.append(tabs,grid,starPane);sheetSwipe(w,()=>{s.hidden=true});renderBooks();   // 닫기는 폰 ◁ 또는 왼쪽으로 밀기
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
  // 제목 D안: [‹ 책 다시 고르기] + "구약 · 01 / 66" 알약 / 함렛 큰 제목 / 기울인 영어 이름 / 짧은 금색 막대
  const head=el("div",{className:"ch-head"+(b<39?"":" nt")},
    // 왼쪽 위 버튼 = 들어온 곳으로 돌아가기(2026-12-22 제이쌤): 책 목록에서 왔으면 "‹ 책 다시 고르기", 읽기 화면(위 '장' 상자)에서 왔으면 "‹ 성경 읽기"(창만 닫음)
    el("div",{className:"ch-top"},el("button",{className:"rebook",textContent:fromBooks?"‹ 책 다시 고르기":"‹ 성경 읽기",onclick:fromBooks?()=>openBooks():()=>{s.hidden=true}}),
      el("span",{className:"ch-pill",textContent:b===st.b?`현재 ${st.c+1} / ${chCount(b)} 장`:`전체 ${chCount(b)} 장`})),   // 2026-12-21 제이쌤: 책 순서(01/66)는 장으로 오해돼서 바꿈
    el("h2",{className:"ch-title"},el("span",{className:"ch-tm"+(b<39?"":" nt"),textContent:b<39?"구약 ·":"· 신약"}),KO[b]),el("div",{className:"ch-en",textContent:EN[b]}),el("i",{className:"ch-bar"}));
  w.append(head,g);
  // 지금 읽는 장(.on)이 제목 밑 보이는 곳 한가운데에 오게(2026-12-22 제이쌤 — 시편 133편인데 1편부터 보였음). 끝 장이면 맨 아래까지만.
  const on=g.querySelector("button.on");
  if(on){const sr=s.getBoundingClientRect(),hb=head.getBoundingClientRect().bottom,r=on.getBoundingClientRect();s.scrollTop+=Math.round(r.top+r.height/2-(hb+sr.bottom)/2)}
  scrollHint(s,{head,down:false});   // 제목은 위에 고정(sticky), 장 번호가 그 밑으로 지나가면 제목 밑 그림자(2026-12-21 제이쌤)
  sheetSwipe(w,()=>{s.hidden=true});   // 책 목록처럼 왼쪽으로 밀면 닫혀요
}
