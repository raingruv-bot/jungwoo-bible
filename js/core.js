/* 정우의 성경 — js/core.js : 기본: 책 이름·도우미($, el)·설정(st)·성경 본문 불러오기(책 한 권씩)
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
const KO="창세기,출애굽기,레위기,민수기,신명기,여호수아,사사기,룻기,사무엘상,사무엘하,열왕기상,열왕기하,역대상,역대하,에스라,느헤미야,에스더,욥기,시편,잠언,전도서,아가,이사야,예레미야,예레미야애가,에스겔,다니엘,호세아,요엘,아모스,오바댜,요나,미가,나훔,하박국,스바냐,학개,스가랴,말라기,마태복음,마가복음,누가복음,요한복음,사도행전,로마서,고린도전서,고린도후서,갈라디아서,에베소서,빌립보서,골로새서,데살로니가전서,데살로니가후서,디모데전서,디모데후서,디도서,빌레몬서,히브리서,야고보서,베드로전서,베드로후서,요한일서,요한이서,요한삼서,유다서,요한계시록".split(",");
const EN="Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation".split(",");
const KO_ABBR="창,출,레,민,신,수,삿,룻,삼상,삼하,왕상,왕하,대상,대하,스,느,에,욥,시,잠,전,아,사,렘,애,겔,단,호,욜,암,옵,욘,미,나,합,습,학,슥,말,마,막,눅,요,행,롬,고전,고후,갈,엡,빌,골,살전,살후,딤전,딤후,딛,몬,히,약,벧전,벧후,요1,요2,요3,유,계".split(",");
const EN_ABBR="Gen,Exod,Lev,Num,Deut,Josh,Judg,Ruth,1 Sam,2 Sam,1 Kgs,2 Kgs,1 Chr,2 Chr,Ezra,Neh,Esth,Job,Ps,Prov,Eccl,Song,Isa,Jer,Lam,Ezek,Dan,Hos,Joel,Amos,Obad,Jonah,Mic,Nah,Hab,Zeph,Hag,Zech,Mal,Matt,Mark,Luke,John,Acts,Rom,1 Cor,2 Cor,Gal,Eph,Phil,Col,1 Thess,2 Thess,1 Tim,2 Tim,Titus,Phlm,Heb,Jas,1 Pet,2 Pet,1 John,2 John,3 John,Jude,Rev".split(",");
const COLORS=[["빨","빨강"],["주","주황"],["노","노랑"],["초","초록"],["파","파랑"],["보","보라"]], MEMOS=["빨강","파랑","초록"], MKEY=["r","b","g"];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const bookLabel=b=>{
  const koLength=KO[b].length;
  const koClass=koLength>=7?" book-ko-very-long":koLength===6?" book-ko-extra-long":koLength>=5?" book-ko-long":"";
  const enClass=EN[b].length>=12?" book-en-long":"";
  return el("span",{className:"book-label"},el("span",{className:"book-ko"+koClass,textContent:`${KO[b]} | ${KO_ABBR[b]}`}),el("span",{className:"book-en"+enClass,textContent:`${EN[b]} | ${EN_ABBR[b]}`}));
};
const modeLabel=mode=>mode==="ko"?el("span",{className:"mode-label"},el("span",{className:"mode-han",textContent:"한"}),"글"):mode==="en"?el("span",{className:"mode-label",textContent:"Eng"}):el("span",{className:"mode-label"},el("span",{className:"mode-han",textContent:"한"}),"/Eng");
const titleIcon=id=>{const svg=$(`#${id} svg`).cloneNode(true);svg.removeAttribute("id");svg.setAttribute("aria-hidden","true");return svg};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const stash=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

// 메모 손글씨: [글꼴, 이름, 겉보기 크기 보정, 굵기]
// 보정값은 글자 잉크 높이×폭을 재서 푸어스토리(1.0)와 같은 크기로 보이게 맞춘 값(2026-12-16). 줄 간격은 보정과 상관없이 일정
const HANDS=[["Nanum Pen Script","나눔 손글씨 펜",1.27,400],["Gamja Flower","감자꽃",1.07,400],["Poor Story","푸어스토리",1,400],["Single Day","싱글데이",1,400]];
// 글자 크기는 pt로(1pt = 4/3px). [최소, 최대, 기본] — 한글이 주인공이라 영어·메모는 폭을 좁게
const PT=4/3,SIZES={kpt:[11,23,16],ept:[11,15,13],mpt:[11,15,13]};
// 읽기 글꼴(보기 설정 → 글꼴 고르기). [글꼴 이름, 화면에 보일 이름, 한 줄 설명]
const KFONTS=[["Noto Serif KR","노토 세리프 KR","단정한 명조"],["Hahmlet","함렛","힘 있는 명조"],["Gowun Dodum","고운 돋움","부드럽고 둥근 고딕"],["Noto Sans KR","노토 산스 KR","깔끔한 고딕"]];
// 영문: [글꼴, 이름, 설명, 겉보기 크기 보정] — 보정은 Source Serif 4와 비슷한 크기로 보이게(Inter는 원래 커서 줄이고, EB Garamond는 작아서 조금 키움)
const EFONTS=[["Source Serif 4","Source Serif 4","또렷한 명조",1],["EB Garamond","EB Garamond","옛 성경책 활자",1.1],["Inter","Inter","깔끔한 고딕",.91],["Almendra","Almendra","중세 필사본 느낌",1]];
const SKINS=[["ivory","ivory","#f7f1e1","#2b2f36","#1f3a5f"],["snow","pure white","#f4f6fa","#2b2f36","#1f3a5f"],["sage","sage","#f1f4ee","#263029","#4a6b52"],["navy","deep blue","#121a2b","#f1e9d6","#d9bd7c"],["ink","black","#14151a","#ece8df","#d9bd7c"],["espresso","espresso","#1b1612","#f0e6d2","#d6b06a"]];
const st=Object.assign({b:0,c:0,mode:"ko",fx:"slide",hand:HANDS[0][0],skin:"auto"},load("pos",{}));
const FX=["slide","cover"],FXN={slide:"밀기",cover:"겹쳐 덮기"};
// 화면 색(2026-12-18): st.skin = "auto"(폰 설정) | "light" | "dark"(수동). 밝은 색 하나(st.light), 어두운 색 하나(st.dark)를 늘 골라 둬요
const LIGHTS=SKINS.slice(0,3).map(s=>s[0]),DARKS=SKINS.slice(3).map(s=>s[0]);
if(!LIGHTS.includes(st.light))st.light="ivory";if(!DARKS.includes(st.dark))st.dark="navy";
if(LIGHTS.includes(st.skin)){st.light=st.skin;st.skin="light"}            // 예전에 색 하나를 골라 둔 사람은 그 색 + 수동으로
else if(DARKS.includes(st.skin)){st.dark=st.skin;st.skin="dark"}
else if(st.skin!=="light"&&st.skin!=="dark")st.skin="auto";
if(!HANDS.some(h=>h[0]===st.hand))st.hand=HANDS[0][0];
// 예전 px 설정(size, en)이 있으면 pt로 옮겨요: 한글 = size, 영어·메모 = 예전에 한글보다 작게 보이던 크기
if(typeof st.kpt!=="number"&&typeof st.size==="number"){
  st.kpt=Math.round(st.size*.75);
  st.ept=Math.round((st.size-([2,4,6][st.en]??4))*.75);
  st.mpt=Math.round((st.size-4)*.75);
}
delete st.size;delete st.en;
for(const k in SIZES){const [lo,hi,def]=SIZES[k];st[k]=typeof st[k]==="number"?Math.max(lo,Math.min(hi,Math.round(st[k]))):def}
// 두 손가락 확대·축소 때 쓰는 "한글 대비 영어·메모 비율". 설정의 크기 버튼을 누를 때만 새로 기억해요(끝에 닿아 잘려도 비율은 그대로)
const rememberRatio=()=>{st.pr={e:st.ept/st.kpt,m:st.mpt/st.kpt}};
if(!st.pr||!(st.pr.e>0)||!(st.pr.m>0))rememberRatio();
if(!KFONTS.some(f=>f[0]===st.kf))st.kf=KFONTS[0][0];   // 읽기 한글 글꼴
if(!EFONTS.some(f=>f[0]===st.ef))st.ef=EFONTS[0][0];   // 읽기 영문 글꼴
st.kb=st.kb===true;                                     // 한글 굵게
st.eb=st.eb===true;                                     // 영어 굵게(2026-12-19, 화면 설정 '영어' 옆 체크. 시험 중)
if(!FX.includes(st.fx))st.fx="slide";
// 성경 본문은 책 한 권씩 받아요(코드 나누기 3단계, 2026-12-18). data.ko[책] = [장][절] 글자. 아직 안 받은 책은 비어 있어요.
// 장 수·절 수는 data/bible/counts.js(BIBLE_VN)에 미리 있어서 본문 없이도 알 수 있어요
const data={ko:[],en:[]},pending={},allLoaded={};
let tab="read",sel=new Set(),saved=new Map(),col=null,ready=false,cardV=null;
let selectionDrag=null,memoFocus=null;
// (2026-12-17) 카드 한글 기본을 30→27px로 줄이면서, 예전에 기억한 배율은 한 번 100%로 되돌려요
if(!st.cs27){st.cs=1;st.cs27=1}
let cardFontScale=(()=>{const n=Number(st.cs);return n>=.7&&n<=1.5?n:1})();   // 제이쌤이 카드에서 정한 글자 크기는 기억해요
const DRAG_SCROLL_INTERVAL=50,DRAG_SCROLL_STEP=8;
let query="",scope="all",shown=40,filter="all",order="recent",undo=null;

const bookUrl=(l,b)=>`data/bible/${l}/${String(b+1).padStart(2,"0")}.json`;   // 01 창세기 … 66 요한계시록
const getJson=(url,opt)=>fetch(url,opt).then(r=>{if(!r.ok)throw 0;return r.json()});
/* 한 권 받기(이미 받았으면 바로).
   멈춤 막기(2026-12-18): 지인 폰 삼성 인터넷에서 "성경을 불러오는 중"에 멈춘 일이 있었어요.
   6초 안에 안 오거나 실패하면 한 번 더 받아요(미리 받기와 상관없이 새로). 30초가 지나도 안 오면 실패로 →
   읽기 화면에 "다시 불러오기" 버튼이 떠요. 둘 중 먼저 온 것을 써요 */
function book(l,b){
  if(data[l][b])return Promise.resolve(data[l][b]);
  const k=l+b,url=bookUrl(l,b);
  return pending[k]||=new Promise((resolve,reject)=>{
    let left=2,retried=false;
    const ok=d=>{clearTimeout(slow);clearTimeout(stop);resolve(d)};
    const bad=e=>{if(--left===0){clearTimeout(stop);reject(e)}};
    const again=()=>{if(retried)return;retried=true;clearTimeout(slow);getJson(url,{cache:"no-store"}).then(ok,bad)};
    const slow=setTimeout(again,6000),stop=setTimeout(()=>reject(new Error("시간 초과")),30000);
    getJson(url).then(ok,e=>{bad(e);again()});
  }).then(d=>data[l][b]=d).finally(()=>{delete pending[k]});
}
const books=(l,bs)=>Promise.all([...new Set(bs)].map(b=>book(l,b)));
// 66권이 다 있어야 할 때(낱말 검색)
function bible(l){return allLoaded[l]||=books(l,KO.map((_,b)=>b)).catch(e=>{delete allLoaded[l];throw e})}
const chCount=b=>BIBLE_VN.ko[b].length;               // 그 책의 장 수
const vCount=(l,b,c)=>BIBLE_VN[l][b]?.[c]||0;         // 그 장의 절 수(언어별)
const langs=()=>st.mode==="both"?["ko","en"]:[st.mode];
const id=(b,c,v)=>`b${b}c${c}v${v}`;
const unit=b=>b===18?"편":"장";
const refKo=(b,c,v)=>`${KO[b]} ${c+1}${unit(b)}`+(v===undefined?"":` ${v+1}절`);
const verse=(l,b,c,v)=>data[l][b]?.[c]?.[v]||(l==="en"?"(BSB 본문에는 없는 절)":"(본문 없음)");
const verseCount=(b,c)=>Math.max(...["ko",...langs()].map(l=>vCount(l,b,c)));
let toastTimer;
function toast(t,ms=2200){const n=$("#toast");n.textContent=t;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,ms)}

/* ── 더있어요 신호(scrollHint, 2026-12-19) ─────────────────────────────────────────────
   스크롤되는 칸에 "위·아래로 뭔가 더 있어요"를 보여 줘요. 흔히 스크롤 그림자(scroll shadow)·
   페이딩 엣지(fading edge, 안드로이드)·스크롤 엣지 효과(scroll edge effect, 애플)라고 불러요.
   - head(제목 줄·헤더·탭처럼 선이 있는 머리)를 주면: 위로 숨은 게 있을 때 그 선 밑에 그림자(.hint-head.scrolled)
   - head가 없으면(창 전체가 스크롤): 위로 숨은 게 있을 때 맨 위를 흐리게
   - down(기본 true): 아래에 더 있으면 맨 아래를 흐리게. 전체 화면(읽기·책 고르기 등)은 down:false
   - foot(아래에 고정된 띠, 위에 선이 있는 것): 아래에 더 있으면 그 선 위로 그림자(.hint-foot). 별 목록 '성서 속의 7' 띠처럼 내용을 덮는 곳(2026-12-19)
   - 스크롤바는 숨겨요(이 신호가 대신해요). 흐림 색은 칸의 배경색을 따라가서 화면 색을 바꿔도 맞아요
   새 창·시트·목록을 만들면 scrollHint(칸,{head}) 한 줄을 붙여 주세요. 같은 칸에 여러 번 불러도 괜찮아요(머리만 바뀜) */
function scrollHint(sc,{head=null,down=true,top:T=true,foot=null}={}){   // top:false = 머리 없을 때 위 흐림도 안 함(전체 화면)
  const page=sc===document.scrollingElement||sc===document.documentElement||sc===document.body;
  if(page)sc=document.scrollingElement;
  if(sc._hint){sc._hint.set(head,down,T,foot);return sc._hint.check}
  const edge=k=>el("div",{className:"hint-edge "+k});
  const top=edge("top"),bot=edge("bot");top.setAttribute("aria-hidden","true");bot.setAttribute("aria-hidden","true");
  let H=null,D=down,TT=T,F=null;
  const bgOf=n=>{for(;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba\(.*,\s*0\)$|transparent/.test(c))return c}return getComputedStyle(document.body).backgroundColor};
  const check=()=>{
    const y=page?scrollY:sc.scrollTop,left=sc.scrollHeight-sc.clientHeight-y,up=y>1,more=left>2;
    // 손가락에 바로 묶음(2026-12-19): 처음 12px 내리는 동안 그림자가 0→1로 진해지고, 맨 끝 12px 안에서 아래 흐림이 1→0. 시간 지연 없음
    const u=Math.max(0,Math.min(1,y/12)).toFixed(3),d=Math.max(0,Math.min(1,left/12)).toFixed(3);
    if(F){F.classList.toggle("more",more);F.style.setProperty("--hint-d",d);F.style.setProperty("--hint-fline",getComputedStyle(F).borderTopWidth||"0px")}
    if(H){H.classList.toggle("scrolled",up);H.style.setProperty("--hint-u",u);H.style.setProperty("--hint-line",getComputedStyle(H).borderBottomWidth||"0px")}   // 선 굵기만큼 아래에서 그림자 시작
    if(!page){
      const cs=getComputedStyle(sc),g=parseFloat(cs.rowGap)||0;
      if(!H&&TT&&sc.firstElementChild!==top)sc.prepend(top);
      if(D&&sc.lastElementChild!==bot)sc.append(bot);
      sc.style.setProperty("--hint-bg",bgOf(sc));
      sc.style.setProperty("--hint-x",`-${cs.paddingLeft}`);sc.style.setProperty("--hint-xr",`-${cs.paddingRight}`);
      sc.style.setProperty("--hint-pt",`-${cs.paddingTop}`);sc.style.setProperty("--hint-pb",`-${cs.paddingBottom}`);   // 붙는 자리가 칸 여백만큼 안쪽이라, 흐림 판을 여백만큼 끝까지 늘려요
      top.style.marginBottom=bot.style.marginTop=g?`-${g}px`:"";   // 칸 사이 간격(gap)만큼 당겨 자리를 안 차지하게
      sc.style.setProperty("--hint-u",u);sc.style.setProperty("--hint-d",d);
      top.classList.toggle("on",!H&&TT&&up);bot.classList.toggle("on",D&&more);
    }
  };
  const set=(h,d,t=true,f=null)=>{
    if(F&&F!==f)F.classList.remove("hint-foot","more");
    F=f;if(F)F.classList.add("hint-foot");
    if(H&&H!==h)H.classList.remove("hint-head","scrolled");
    H=h;D=d;TT=t;
    if(H)H.classList.add("hint-head");
    if(H||!TT)top.remove();
    if(!D)bot.remove();
    requestAnimationFrame(check);
  };
  if(!page)sc.classList.add("hint-scroll");
  (page?window:sc).addEventListener("scroll",check,{passive:true});
  new ResizeObserver(check).observe(page?document.body:sc);
  if(!page)new MutationObserver(()=>requestAnimationFrame(check)).observe(sc,{childList:true});
  sc._hint={set,check};set(head,down,T,foot);setTimeout(check,1200);
  return check;
}
/* 닫기 X 상자(2026-12-19 앱 공통, 제이쌤): 모든 '닫기'는 이것 하나 — 30×30 둥근 네모, 테두리·패널색, 가는 X, 창 제목 줄 오른쪽 끝.
   카드 화면 안 창은 kind="card"(아이보리·금테). 새 창을 만들면 닫기는 xBox로(글자 '닫기' 버튼 쓰지 않기). CSS = css/base.css .x-box */
function xBox(onclick,label="닫기",kind=""){
  const b=el("button",{type:"button",className:"x-box"+(kind?" "+kind:""),onclick});
  b.setAttribute("aria-label",label);b.title=label;
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  return b;
}
