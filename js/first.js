/* 별성경 — js/first.js : 첫 화면('오늘 받을 열매') + 오늘이 첫 인사 + 내 정보(2026-12-31 제이쌤 확정 시안 '다꾸 2 고친 판' + '첫 인사 1~4')
   index.html에만 있어요. 흐름: 앱 열기 → (처음 한 번) 오늘이 첫 인사 3장 → 첫 화면 #hm → [성경 읽기]·통독·암송·일정관리(js/sched.js)
   ◁ = 읽기 화면·통독·암송·일정관리 → 첫 화면 → "앱을 종료할까요?"
   차례: ① 오늘이·바꾸기 쉬운 값  ② 내 정보 저장·부르는 이름  ③ 입력 칸(첫 인사와 내 정보가 같이 씀)  ④ 첫 인사·내 정보 화면  ⑤ 첫 화면  ⑥ 열고 닫기·◁
   저장 "profile" = {name, title(성도·집사·…·학생 | "custom" | "none"), titleCustom, church, onboardingDone} — 하루 분량은 여기 없음: 통독 프로그램에서 고른 대로만(2027-01-01 제이쌤)
     폰 안에만 저장하고 어디로도 보내지 않아요. church는 나중에 '교회 맞춤' 기능에서 다시 쓸 수 있게 남겨 둠. 모양은 css/first.css */

/* ── ① ── */
// 오늘이 그림 주소는 js/guide.js의 ONEUL_SRC(통독모드와 같이 씀)
const ONEUL_IMG=()=>ONEUL_SRC;   // 최종판 한 장으로 모두(2027-01-03 제이쌤). 부르는 쪽의 hi·wait·joy(인사·기다림·기쁨)는 나중에 표정·움직임이 오면 다시 씀
const PF_TITLES=["성도","집사","권사","장로","전도사","목사","사모","청년","학생"],PF_PLAIN=["청년","학생"];   // PF_PLAIN = '님'을 안 붙이는 직분
const PF_NAME_MAX=12;
const fsBtn=(cls,fn,...kids)=>el("button",{type:"button",className:cls,onclick:fn},...kids);
const fsHtml=(cls,html)=>el("span",{className:cls,innerHTML:html});
const oneul=(cls,k="hi")=>el("img",{className:"oneul "+cls,src:ONEUL_IMG(k),alt:"오늘이",draggable:false});
const FS_GRAPE='<svg class="stk" viewBox="0 0 30 34" aria-hidden="true"><g stroke="#fff" stroke-width="2.2" paint-order="stroke"><path d="M15 6c2-4 6-5 9-4-1 4-5 5-9 4z" fill="#8aa05a"/><circle cx="9" cy="12" r="4.2" fill="#d9b45a"/><circle cx="17" cy="12" r="4.2" fill="#d9b45a"/><circle cx="13" cy="19" r="4.2" fill="#c9a24a"/><circle cx="21" cy="19" r="4.2" fill="#c9a24a"/><circle cx="17" cy="26" r="4.2" fill="#b88f3c"/></g></svg>';
const FS_STAR='<svg class="stk" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3.6 7.6 8.2.9-6.1 5.6 1.7 8.1L16 21.2l-7.4 4 1.7-8.1-6.1-5.6 8.2-.9z" fill="#f6c453" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/></svg>';
// [−][+]: 한 번 누르면 한 칸, 길게 누르면 빨리 넘어감(일정관리의 시간·날짜가 씀)
function tapHold(b,fn){
  let t=0,n=0,held=false;const stop=()=>{clearTimeout(t);t=0};
  b.addEventListener("pointerdown",()=>{stop();held=false;n=0;const go=()=>{if(!b.isConnected||b.disabled)return;held=true;fn();n++;t=setTimeout(go,n>8?60:140)};t=setTimeout(go,450)});
  for(const k of ["pointerup","pointercancel","pointerleave"])b.addEventListener(k,stop);
  b.addEventListener("click",()=>{if(held){held=false;return}fn()});
  b.addEventListener("contextmenu",e=>e.preventDefault());return b;
}

/* ── ② 내 정보 ── */
const pfClean=o=>{
  o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};const s=(x,n)=>typeof x==="string"?x.trim().slice(0,n):"";
  const {dailyChapters,...r}=o;   // 예전 '하루 분량' 값은 버림
  return {...r,name:s(r.name,PF_NAME_MAX),title:PF_TITLES.includes(o.title)||o.title==="custom"?o.title:"none",titleCustom:s(o.titleCustom,PF_NAME_MAX),church:s(o.church,40),
    onboardingDone:o.onboardingDone===true};
};
const pfRead=()=>pfClean(load("profile",null)),pfSave=p=>stash("profile",pfClean(p));
// 부르는 이름: 정우 집사님 / 정우 청년 / 정우 님 / (이름 없음) 친구 님
function callName(p=pfRead()){
  const n=(p.name||"").trim()||"친구",t=p.title==="custom"?(p.titleCustom||"").trim():PF_TITLES.includes(p.title)?p.title:"";
  return !t?n+" 님":n+" "+t+(PF_PLAIN.includes(t)||/님$/.test(t)?"":"님");
}
// 복원하기 › 합치기(js/backup.js): 지금 적은 것이 먼저, 빈칸만 파일에서
function pfMerge(mine,file){
  const a=pfClean(file),b=pfClean(mine),named=!!b.name||b.title!=="none";   // b(지금) 먼저, 비면 a(파일)
  return {...a,...b,name:b.name||a.name,...(named?{}:{title:a.title,titleCustom:a.titleCustom}),church:b.church||a.church,onboardingDone:a.onboardingDone||b.onboardingDone};
}

/* ── ③ 입력 칸 ── d = 고치는 중인 내 정보, 바뀔 때마다 d에 바로 담김 */
const pfInput=(id,o)=>{const i=el("input",{id,type:"text",autocomplete:"off",enterKeyHint:"done",...o});i.addEventListener("keydown",e=>{if(e.key==="Enter")i.blur()});return i};
function pfNameBox(d){
  const call=el("b",{className:"pf-call"}),cust=pfInput("pf-custom",{value:d.titleCustom,placeholder:"예) 선교사, 교사",maxLength:PF_NAME_MAX,oninput:()=>{d.titleCustom=cust.value;paint()}});
  cust.setAttribute("aria-label","직분 직접 입력");
  const nm=pfInput("pf-name",{value:d.name,placeholder:"예) 정우",maxLength:PF_NAME_MAX,oninput:()=>{d.name=nm.value;paint()}});
  const chip=(k,t)=>{const b=fsBtn("fs-chip",()=>{d.title=k;paint();if(k==="custom")cust.focus()},t);b.dataset.k=k;return b};
  const chips=[...PF_TITLES.map(t=>chip(t,t)),chip("custom","직접 입력"),chip("none","이름만 불러 주세요")];
  const paint=()=>{for(const b of chips){const on=b.dataset.k===d.title;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))}cust.hidden=d.title!=="custom";call.textContent=callName(d)};
  const say=el("div",{className:"pf-say"},el("span",{textContent:"오늘이가 이렇게 불러요"}),call);say.setAttribute("aria-live","polite");
  paint();
  return [el("label",{htmlFor:"pf-name",textContent:"이름이나 닉네임"}),nm,
    el("div",{className:"pf-lab"},el("b",{textContent:"괜찮으시면 직분도요"}),el("span",{textContent:"안 골라도 괜찮아요"})),
    el("div",{className:"pf-3"},...chips.slice(0,9)),el("div",{className:"pf-2"},...chips.slice(9)),cust,say];
}
const pfChurchIc=()=>fsHtml("ic",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v6M9 5h6"/><path d="M5 22V12l7-4 7 4v10"/><path d="M10 22v-5h4v5"/></svg>');
function pfChurchBox(d,bare){   // bare = 내 정보에서 이미 적은 교회를 고칠 때(설명 없이)
  const ch=pfInput("pf-church",{value:d.church,placeholder:"예) 동탄 ○○교회",maxLength:40,oninput:()=>d.church=ch.value});
  return [el("label",{htmlFor:"pf-church",textContent:"출석 교회"}),ch,...(bare?[]:[el("div",{className:"fs-note"},
    pfChurchIc(),
    el("p",{textContent:"예배 일정을 챙겨 드릴 때 참고만 할게요. 교회 이름은 이 폰 안에만 저장되고, 어디로도 보내지 않아요."}))])];
}
// 내 정보의 한 칸(2027-01-01 제이쌤): 이미 적은 것은 한 줄 + [수정], 누르면 그 칸만 입력 칸으로. 아직 안 적었으면 처음부터 입력 칸
function pfCard(kind,d){
  const name=kind==="name",p=pfRead(),has=name?!!p.name||p.title!=="none":!!p.church,box=oiPaper(),form=()=>name?pfNameBox(d):pfChurchBox(d,has);
  if(!has){box.append(...form());return box}
  const fix=fsBtn("fs-chip pf-fix",()=>{box.classList.remove("pf-view");box.replaceChildren(...form());box.querySelector("input")?.focus({preventScroll:true})},"수정");
  fix.setAttribute("aria-label",name?"이름·직분 수정":"출석 교회 수정");box.classList.add("pf-view");
  box.append(...(name?[el("span",{className:"tx"},el("small",{textContent:"이렇게 부를게요"}),el("b",{textContent:callName(d)}))]:[pfChurchIc(),el("span",{className:"tx"},el("b",{textContent:d.church}))]),fix);return box;
}

/* ── ④ 첫 인사 3장 · 내 정보 ── 같은 덮는 화면 #oi */
const oi=el("div",{id:"oi",className:"ol"});oi.setAttribute("role","dialog");document.body.append(oi);
let oiTry=false;   // [첫 인사 다시 보기](테스트 앱·PC에서만): 처음처럼 빈칸으로 보여 주고 아무것도 저장하지 않음
const OI_TRY=IS_TEST||location.hostname==="localhost";
let oiStep=0,oiD=null;   // oiStep 1~3 = 첫 인사, 0 = 내 정보
const oiOn=()=>oi.classList.contains("on");
const oiDots=n=>{const d=el("div",{className:"oi-dots"},...[1,2,3].map(i=>el("i",{className:i===n?"on":""})));d.setAttribute("role","img");d.setAttribute("aria-label",`3단계 중 ${n}단계`);return d};
const oiSay=(...t)=>el("div",{className:"oi-say"},oneul("s"),el("p",{},...t));
const oiPaper=(...kids)=>el("div",{className:"ol-paper"},...kids);
function oiShow(n){
  oiStep=n;const go=(t,fn)=>fsBtn("go",fn,t),who=()=>el("b",{textContent:callName(oiD)}),done=later=>{if(!oiTry){pfSave({...oiD,onboardingDone:true});gdSave({tourDone:later===true})}oiEnd(later===true)};   // 끝까지 마치면 오늘이 한 바퀴(js/guide.js), [나중에 할게요]면 안 띄움
  oi.setAttribute("aria-label",n?"오늘이 첫 인사":"내 정보");
  let top=[],foot=[];
  if(n===1){
    top=[el("div",{className:"oi-logo"},el("img",{src:"img/app-icon.webp?v=1",alt:"",width:40,height:40}),"별성경"),oneul("walk"),oiPaper(el("div",{className:"ol-tape"}),el("div",{className:"oi-name",textContent:"안녕하세요!"}),
      el("p",{className:"big"},"저는 별성경 속에 사는, 말씀친구 ",el("mark",{textContent:"오늘이"}),"라고 해요."),
      el("p",{textContent:"앞으로 저와 함께 매일 말씀을 읽으며 동역하는 좋은 친구가 되어 주셔요."}),el("p",{textContent:"잠시, 몇 가지만 여쭤봐도 될까요?"}))];
    foot=[go("반가워요, 오늘이!",()=>oiShow(2)),fsBtn("oi-later",()=>done(true),"나중에 할게요")];
  }else if(n===2){   // ('미래 미리 보기 애니메이션'을 넣게 되면 이 화면 다음, 3번 앞자리)
    top=[oiSay("제가 뭐라고 불러 드리면 좋을까요?"),oiPaper(...pfNameBox(oiD))];
    foot=[el("p",{textContent:"직분은 설정에서 언제든 바꿀 수 있어요"}),oiDots(2),el("div",{className:"oi-stick"},go("이렇게 불러 줘요",()=>oiShow(3)))];   // 확인 버튼만 늘 화면 맨 아래에(2027-01-03 제이쌤)
  }else if(n===3){
    top=[oiSay(who(),", 출석하시는 교회를 여쭤봐도 될까요?"),oiPaper(...pfChurchBox(oiD))];
    foot=[el("div",{className:"oi-pair"},go("저장해 주세요",()=>done()),fsBtn("oi-line",()=>{oiD.church="";done()},"다음 화면으로…"))];   // 다음 화면으로 = 교회는 저장하지 않고 넘어감
  }else{
    top=[el("div",{className:"oi-head"},el("h1",{textContent:"내 정보"}),xBox(oiClose,"내 정보 닫기")),pfCard("name",oiD),pfCard("church",oiD)];
    foot=[go("저장하기",()=>{pfSave({...oiD,onboardingDone:true});oiClose();pfPaintRow();toast("내 정보를 저장했어요")}),...(LOGIN_ON?[lgCard()]:[]),bkCard(),...(OI_TRY?[fsBtn("oi-later",()=>{oiTry=true;oiD=pfClean(null);oiShow(1)},"첫 인사 다시 보기 (테스트용)")]:[])];
  }
  if(n===1||n===3)foot.push(oiDots(n));
  oi.replaceChildren(el("div",{className:"ol-body oi-"+n},...top,el("div",{className:"oi-foot"},...foot)));
  oi.classList.add("on");oi.scrollTop=0;setThemeColor(FS_NIGHT);
}
function oiEnd(later=true){const t=oiTry;oiTry=false;oi.classList.remove("on");oi.replaceChildren();hmShow();if(t&&!later)gdTour();else if(t)toast("첫 인사를 다시 봤어요. 내 정보는 그대로예요",3000)}   // 첫 인사 끝 → 첫 화면
function oiClose(){oi.classList.remove("on");oi.replaceChildren();if(hmOn()){setThemeColor(FS_NIGHT);hmPaint()}else applyLook()}   // 첫 화면의 이름도 새로
function pfOpen(){oiD=pfRead();oiShow(0)}
// 설정창의 [내 정보] 줄(js/top.js)
const pfRowBtn=fsBtn("pf-open",()=>{setPanel.close();pfOpen()});
function pfPaintRow(){pfRowBtn.textContent=callName()+" ›"}
const pfRow=()=>{pfPaintRow();return el("div",{className:"sp-lang sp-pf"},el("b",{textContent:"내 정보"}),pfRowBtn)};

/* ── ⑤ 첫 화면 ── */
const FS_NIGHT="#111a2e";
const hm=el("div",{id:"hm",className:"ol"}),hmIn=el("div",{className:"hm-in"});hm.setAttribute("role","region");hm.setAttribute("aria-label","첫 화면");
const HM_NAV=[
  ["성경 검색","검색",()=>openSearch(),'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'],
  ["성경통독","통독",()=>tongVisit(),'<path d="M12 2.5v3"/><path d="M12 4c1.5-1.8 4-2 5.5-1.2-.8 1.6-3 2.4-5.5 1.2z"/><circle cx="8.5" cy="8.5" r="2.6"/><circle cx="15.5" cy="8.5" r="2.6"/><circle cx="12" cy="12.8" r="2.6"/><circle cx="7.5" cy="14" r="2.3"/><circle cx="16.5" cy="14" r="2.3"/><circle cx="12" cy="18.6" r="2.4"/>'],
  ["성경 읽기","성경 읽기",()=>hmRead(),'<path d="M2 6c3-1.5 6-1.5 10 1 4-2.5 7-2.5 10-1v13c-3-1.5-6-1.5-10 1-4-2.5-7-2.5-10-1z"/><path d="M12 7v13"/><path d="M6 10.5h3M15 10.5h3"/>'],
  ["구절암송","암송",()=>rcOpen(false,hmShow),'<path d="M12 3l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/><path d="M5 21h14"/>'],
  ["일정관리","일정",()=>scOpen(),'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M8 14h3M8 17h6"/>']];
const hmNav=el("nav",{className:"hm-nav"},...HM_NAV.map(([name,t,fn,svg],i)=>{const b=fsBtn(i===2?"mid":"",fn,fsHtml("ic",`<svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg>`),el("span",{textContent:t}));b.setAttribute("aria-label",name);b.dataset.go=["find","tong","read","recite","sched"][i];return b}));
scrollHint(hmIn,{top:false});scrollHint(oi,{top:false});   // 더있어요 신호: 아래로 더 있으면 맨 아래가 흐려짐
hmNav.setAttribute("aria-label","아래 메뉴");
const hmPeek=oneul("hm-peek");   // 날짜·이름 오른쪽에 서 있음(.hm-top 안, 같이 스크롤). 오늘 통독을 마치면 기뻐하는 모습으로(hmPaint)
hm.append(el("div",{className:"ol-paper hm-paper"},hmIn,hmNav));document.body.append(hm);
holdPress(hmPeek,gdAsk);hmPeek.tabIndex=0;hmPeek.setAttribute("role","button");hmPeek.setAttribute("aria-label","오늘이, 길게 누르면 사용법 다시 보기");hmPeek.addEventListener("keydown",e=>{if(e.key==="Enter")gdAsk()});
hmNav.addEventListener("click",e=>gdSee(e.target.closest("button")?.dataset.go),true);   // 한 번 누르면 금빛 점이 사라짐
const hmOn=()=>hm.classList.contains("on");
const hmDate=s=>{const [y,m,d]=s.split("-").map(Number);return {y,m,d,w:(new Date(y,m-1,d).getDay()+6)%7}};   // w: 월 0 … 주일 6
const HM_W=["월","화","수","목","금","토","주일"],hmWk=w=>w===6?" sun":w===5?" sat":"";   // 주일 = 붉은색, 토요일 = 청록색(css .sun/.sat)
// 통독 화면(tong.html)으로. pid가 있으면 그 통독을 바로 펼침(tong/js/home.js tongStart)
function tongVisit(pid){try{if(pid)sessionStorage.setItem("tongGo",pid);else sessionStorage.removeItem("tongGo")}catch{}location.href="tong.html"+location.search}
const hmRow=(ic,small,text,fn,cls="")=>fsBtn("hm-row "+cls,fn,fsHtml("ic",ic),el("span",{className:"tx"},...(small?[el("small",{textContent:small})]:[]),el("span",{textContent:text})),el("i",{textContent:"›"}));
const hmNew=(D,t)=>{   // 오늘 외울 새 구절 수: 오늘 새로 받을 몫(rcGive)까지 넣어 셈. 저장은 안 함(복사본 D)
  rcGive(D,t);return D.items.filter(i=>!i.lv).length};
/* 오늘의 말씀(QT): 암송 프로그램 구절(data/recite.json)을 날마다 하나씩 차례로(2026-12-31 제이쌤) */
function hmQt(t){
  const V=(rcProgs||[]).flatMap(p=>p.verses);return V.length?V[((rcDays("2026-01-01",t)%V.length)+V.length)%V.length]:null;
}
// 그날(k일 뒤)의 넣은 일정 줄: 예배·봉사는 k 3까지, 생일·약속 등은 previewDays까지(그날 = 0). 누르면 일정관리의 그날로
const hmSched=(s,k,D)=>scDay(s,D,"set").filter(i=>k<=(i.pre??3)).map(i=>hmEv({...i,go:()=>scOpen(false,s)},!k));
// 일정 한 줄(2026-12-31 제이쌤 "봉사·예배도 한 줄로"): 오늘 것은 꼬리표까지, 앞날 것은 색 막대 + 이름 + 시간("pm7:00")
const hmTime=s=>{const [h,m]=s.split(":");return `${h<12?"am":"pm"}${h%12||12}:${m}`};   // "pm11:00"
function hmEv(i,tag){
  const [name,color]=SC_TAG[i.k],b=fsBtn("hm-ev",i.go,tag?el("span",{className:"tag",style:"background:"+color,textContent:name}):el("i",{style:"background:"+color}),el("span",{className:"tx",textContent:i.text}),...(i.time?[el("b",{textContent:hmTime(i.time)})]:[]));
  b.dataset.k=i.k;b.setAttribute("aria-label",[name,i.text,i.time?scTime(i.time):""].filter(Boolean).join(", "));return b;
}
// 앞날 통독·암송 = 작은 네모 단추 "(포도)통" "(별)암". 자세한 것은 누르면
const hmSq=(ic,t,label,fn)=>{const b=fsBtn("hm-sq",fn,fsHtml("ic",ic),el("span",{textContent:t}));b.setAttribute("aria-label",label);return b};
// 오늘의 말씀은 카드 화면으로(2026-12-31 제이쌤). 닫으면(js/cards.js closeCards) 첫 화면으로 돌아오고, 성경 읽기에서 보던 자리는 그대로
let hmCardKeep=null;
async function hmCard(v){
  const keep={b:st.b,c:st.c,spot:readSpot()};
  await go(v.b,v.c,v.v1);sel=new Set([v.v1]);openCards();sel.clear();
  if(cardV===null)return;hmCardKeep=keep;
}
async function hmCardBack(){
  const k=hmCardKeep;hmCardKeep=null;hmShow();st.b=k.b;st.c=k.c;await render();readRestore(k.spot);
}
let hmRun=0;
// 오늘 통독 칸: 바로 읽게 될 책 + 장 하나만(2027-01-02 제이쌤: 복잡한 건 싫어)
function hmPart(e){const L=tongList(e.pid),[b,c]=L[Math.min(e.at,L.length-1)];return `${KO[b]} ${c+1}${unit(b)}`}
async function hmPaint(){
  const me=fsBtn("hm-me",pfOpen,fsHtml("ic",'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/></svg>'),el("span",{textContent:callName()}));me.setAttribute("aria-label",callName()+", 내 정보 열기");
  const run=++hmRun,t=rcDate(),{y,m,d}=hmDate(t),plans=(tongAll=tongLoad()).active,D=rcRead(),due=rcDue(D).length,out=[];
  // 차례(2027-01-03 제이쌤): 날짜·이름 → 통독|암송 → 오늘의 말씀 → (못 한 것) → 오늘 일정 → 디데이 → 내일부터는…
  // 앗, 아직 못 한 것: 어제 쉰 통독 · 날이 지난 암송 복습(없으면 칸도 없음)
  const y1=rcPlus(t,-1),md=s=>{const x=hmDate(s);return `${x.m}/${x.d}`},late=[],sch=scRead();
  // 맨 윗줄(2027-01-02 제이쌤): 왼쪽에 날짜 / [정우 선교사님]의 — 이름 알약 = [내 정보] 열기, 바로 아래 '오늘 통독'으로 이어 읽힘. 오른쪽에 오늘이
  out.push(el("div",{className:"hm-top"},el("div",{className:"tx"},el("small",{textContent:`${y}년 ${m}월 ${d}일 (${HM_W[hmDate(t).w]})`}),el("h1",{},me,"의")),hmPeek));
  for(const e of plans)if(e.start<=y1&&!e.done.includes(y1)&&!e.done.includes(t))late.push([md(y1)+" 통독",`${tongProg(e.pid).title}, 오늘 이어서`,"읽기 ›",()=>tongVisit(e.pid)]);
  const over=rcOver(D,t).filter(i=>i.due<t);
  if(over.length)late.push([md(over[0].due)+" 암송",`복습 ${rcRef(over[0])}${over.length>1?` 외 ${over.length-1}`:""}`,"복습 ›",()=>rcOpen(true,hmShow)]);
  const low=[];if(late.length)low.push(el("section",{className:"hm-late",ariaLabel:"아직 못 한 것"},el("div",{className:"ol-tape blue"}),el("div",{className:"torn"},el("h2",{textContent:`앗, 아직 못 한 것 ${late.length}`}),
    ...late.map(([a,b,c,fn])=>fsBtn("",fn,el("span",{},el("b",{textContent:a}),` · ${b}`),el("i",{textContent:c}))))));
  // 오늘 일정: 예배·봉사·모임·약속·생일(2026-12-31 제이쌤 — 넣은 일정이 첫 화면에도 바로 보이게). 통독·암송은 아래 카드로
  const today=hmSched(t,0,sch);if(today.length)low.push(el("section",{className:"hm-sched",ariaLabel:"오늘 일정"},el("h2",{textContent:"일정"}),el("div",{className:"its"},...today)));
  const dd=ddRow(true);if(dd)low.push(dd);   // 디데이 한 줄(js/sched.js)
  // 오늘 받을 열매
  // 오늘 통독 = 이번에 읽을 책·장 + 작게 '읽기'(2027-01-02 제이쌤), 오늘의 말씀은 "시편 23:5"만
  const [e,...more]=plans,did=e?.done.includes(t),begun=e&&(e.done.length||tongGot(e)>0);
  const card=fsBtn("hm-card "+(!e?"invite":did?"done":"glow"),()=>tongVisit(e?.pid),el("small",{textContent:did?"오늘 통독 ✓":"오늘 통독"}),el("strong",{textContent:e?hmPart(e):"시작해 볼까요?"}),...(e?[el("span",{textContent:begun?"더 읽기 ›":"읽기 ›"})]:[]));
  if(e)card.setAttribute("aria-label",`오늘 통독, ${tongRange(tongPortion(e))}${did?", 오늘 분량을 마쳤어요":""}, ${begun?"더 읽기":"읽기"}`);
  card.dataset.pid=e?.pid||"";const face=ONEUL_IMG(did?"joy":"hi");if(hmPeek.getAttribute("src")!==face)hmPeek.src=face;
  const qRef=el("strong",{textContent:"…"}),qt=fsBtn("hm-qt",()=>{},el("small",{textContent:"오늘의 말씀"}),qRef);
  // 오늘 통독 | 오늘 암송 한 줄, 그 아래 오늘의 말씀 한 줄(2026-12-31 제이쌤: '오늘 받을 열매' 제목은 뺌)
  const rec=fsBtn("hm-rec",()=>rcOpen(due>0,hmShow),el("small"),el("strong"));
  out.push(el("section",{className:"hm-today",ariaLabel:"오늘 통독, 암송, 말씀"},el("div",{className:"hm-2"},card,rec),
    ...more.map(x=>hmRow(FS_GRAPE,"",`${tongProg(x.pid).title}${x.done.includes(t)?" ✓":""} · 더 읽기`,()=>tongVisit(x.pid),"s")),qt),...low);
  // 다가오는 일정: 예배·봉사·통독·암송은 사흘 앞까지, 넣은 일정은 '미리 보여 주기'에서 고른 날부터. 이레보다 먼 것(한 달 전·3개월 전·오늘부터)은 다음 돌아오는 날 하나씩
  const far=new Set(sch.custom.filter(ev=>!ev.dd&&ev.previewDays>7).map(ev=>rcDays(t,scTarget({...ev,ddNext:true},t))).filter(k=>k>7));   // 디데이로 지정한 것은 디데이 줄에 있으니 뺌
  const soon=[1,2,3,4,5,6,7,...[...far].sort((a,b)=>a-b)].map(k=>{
    const s=rcPlus(t,k),x=hmDate(s),its=[],evs=hmSched(s,k,k>7?{...sch,custom:sch.custom.filter(ev=>!ev.dd)}:sch);
    if(k<=3){   // 앞날 통독·암송은 누르면 그 첫 화면으로(뒤 분량을 건너뛰어 읽지 않게, 2026-12-31 제이쌤)
    const qs=plans.map(p=>tongAhead(p,k)).filter(Boolean);if(qs.length)its.push(hmSq(FS_GRAPE,"통","통독, "+qs.map(tongRange).join(", "),()=>tongVisit()));
    const r=D.items.filter(i=>i.lv>0&&i.due===s);if(r.length)its.push(hmSq(FS_STAR,"암",`암송 복습, ${rcRef(r[0])}${r.length>1?` 외 ${r.length-1}`:""}`,()=>rcOpen(false,hmShow)));}
    its.push(...evs);
    return its.length?el("div",{className:"ol-day"+hmWk(x.w)},el("div",{className:"dt"},el("b",{textContent:`${x.m}/${x.d}`}),el("span",{textContent:HM_W[x.w]})),el("div",{className:"its"},...its)):null}).filter(Boolean);
  out.push(el("section",{className:"hm-soon",ariaLabel:"내일부터의 일정"},el("h2",{textContent:"내일부터는…"}),...(soon.length?soon:[el("p",{className:"ol-empty",textContent:"통독이나 암송을 시작하거나 일정을 넣으면 여기에 보여요."})])));
  const y0=hmIn.scrollTop;hmIn.replaceChildren(...out);hmIn.scrollTop=y0;gdDots();gdPlace();
  // 암송 목록과 말씀 글은 받아 와서 채움
  const recPaint=()=>{
    const n=hmNew(rcRead(),rcToday()),bits=[due?`복습 ${due}구절`:"",n?`새 구절 ${n}`:""].filter(Boolean),did=D.days.includes(rcToday());
    rec.classList.toggle("glow",due>0);rec.firstChild.textContent=did&&!bits.length?"오늘 암송 ✓":"오늘 암송";
    rec.lastChild.textContent=due?`별 ${due}개 복습 ›`:n?`새 구절 ${n} ›`:D.items.length?"둘러보기 ›":"골라 볼까요?";
    rec.setAttribute("aria-label","오늘 암송, "+(bits.join(", ")||(did?"오늘 암송을 마쳤어요":D.items.length?"오늘은 복습할 말씀이 없어요":"외울 말씀 고르기")))};
  recPaint();
  if(!rcProgs?.length)await rcLoadProgs();
  if(run!==hmRun)return;
  recPaint();const v=hmQt(t);
  if(!v){qRef.textContent="인터넷 연결 뒤에";return}
  qRef.textContent=`${KO[v.b]} ${v.c+1}:${v.v1+1}${v.v2>v.v1?"~"+(v.v2+1):""}`;qt.setAttribute("aria-label",`오늘의 말씀, ${rcKo(v)} 읽기`);qt.dataset.ref=[v.b,v.c,v.v1].join();
  qt.onclick=()=>hmCard(v);
}

/* ── ⑥ 열고 닫기 ── */
function hmShow(){hm.classList.add("on");hmIn.scrollTop=0;setThemeColor(FS_NIGHT);hmPaint();if(gdRead().tourDone===false)gdTour();tipSoon()}
/* 주일 '예배 일정 등록' 말풍선(2027-01-03 제이쌤 시안 B): 주일 + 예배를 저장한 적 없음 + 이번 주일에 안 닫음 + 첫 화면 위에 다른 창이 없을 때, 0.8초 뒤.
   저장 sundayTipClosed = 닫은 날짜 또는 "done"(예배를 한 번이라도 저장함 → 다시는 안 뜸). 백업에는 안 넣음.
   테스트 앱·PC에서만: 주소 끝 ?sundaytip=1 = 오늘을 주일로 치고 닫은 기록도 무시(앱을 한 번 열 때 한 번) */
const TIP_TRY=OI_TRY&&new URLSearchParams(location.search).get("sundaytip")==="1";
let tipEl=null,tipTimer=0,tipShut=false;
const tipSchedBtn=()=>hmNav.querySelector("[data-go=sched]");
function tipWanted(){
  if(scRead().services.length){stash("sundayTipClosed","done");return false}
  if(TIP_TRY)return !tipShut;
  const c=load("sundayTipClosed","");return new Date().getDay()===0&&c!=="done"&&c!==rcDate();
}
function tipSoon(){
  clearTimeout(tipTimer);if(tipEl||!tipWanted())return;
  tipTimer=setTimeout(()=>{
    if(!hmOn()||tipEl||document.hidden)return;
    if(gdOn()||oiOn()||scOn()||rcOn()||cardV!==null||setPanel.isOpen||!$("#search").hidden||!$("#pop").hidden||!$("#sheet").hidden||$(".ask-box"))return tipSoon();   // 위에 다른 창이 있으면 닫힐 때까지 기다림
    if(tipWanted())tipOpen();
  },800);
}
function tipOpen(){
  const b=tipSchedBtn();
  tipEl=el("div",{className:"hm-tip"},
    el("div",{className:"say"},el("span",{className:"pic"},el("img",{src:ONEUL_IMG("hi"),alt:"",draggable:false})),el("p",{},el("b",{textContent:"오늘이"}),"예배 일정을 등록해두시면 별성경 앱이 알려드려요!")),
    el("div",{className:"two"},fsBtn("later",()=>tipClose(),"다음에"),fsBtn("go",tipGo,"지금 등록하기")));
  tipEl.setAttribute("role","dialog");tipEl.setAttribute("aria-label","예배 일정 안내");
  hm.querySelector(".hm-paper").append(tipEl);b.classList.add("ring");
  const r=b.getBoundingClientRect(),t=tipEl.getBoundingClientRect();tipEl.style.setProperty("--tail",(r.left+r.width/2-t.left)+"px");   // 꼬리 = 일정 칸 한가운데
}
function tipHide(){clearTimeout(tipTimer);tipEl?.remove();tipEl=null;tipSchedBtn().classList.remove("ring")}
function tipClose(){tipHide();tipShut=true;stash("sundayTipClosed",rcDate())}
function tipGo(){tipClose();gdSee("sched");scOpenDays()}   // 여쭙는 창 없이 요일 고르기부터(js/sched.js)
// 말풍선이 떠 있을 땐: 일정 칸 = [지금 등록하기], 그 밖의 곳 = 말풍선만 닫힘(밑의 버튼은 안 눌림)
hm.addEventListener("click",e=>{if(!tipEl||tipEl.contains(e.target))return;e.stopPropagation();e.preventDefault();e.target.closest("[data-go=sched]")?tipGo():tipClose()},true);
function hmOff(){   // 읽기 화면이 보이게(js/read.js go가 어디서든 부름)
  if(!hmOn()&&!oiOn()&&!scOn())return;oiTry=false;
  tipHide();for(const x of [hm,oi,sc])x.classList.remove("on");scShut();applyLook();topStart();
}
// [성경 읽기]: 보던 자리 그대로. 읽기 안내(#hint)는 앱을 켠 뒤 처음 한 번만
function hmRead(){
  hmOff();if(gdVisit("read"))return;   // 처음 들어온 분께는 오늘이 안내만(한 번에 안내 하나), 아래 안내는 다음에 들어올 때
  let seen=false;try{seen=!!sessionStorage.getItem("hintSeen");sessionStorage.setItem("hintSeen","1")}catch{}
  if(!seen){hideHint();showHint()}
}
// 앱을 열었을 때(js/main.js)
function hmStart(){
  try{sessionStorage.removeItem("hmGo")}catch{}
  const p=pfRead();if(p.onboardingDone)return hmShow();oiD=p;oiShow(1)}
// 폰 ◁·Esc(js/nav.js closeTopLayer): 닫은 게 있으면 true. 첫 화면·첫 인사 첫 장이면 false → 종료 물음
function hmBack(){
  if(oiOn()){if(!oiStep){oiClose();return true}if(oiStep>1){oiShow(oiStep-1);return true}if(oiTry){oiEnd();return true}return false}
  if(scOn()){scBack();return true}
  if(tipEl){tipClose();return true}
  return false;
}
const hmAny=()=>hmOn()||oiOn()||scOn();
addEventListener("keydown",e=>{if(hmAny()&&/^Arrow/.test(e.key)&&$("#search").hidden&&!rcOn())e.stopPropagation()},true);   // 밑에 깔린 읽기 화면이 화살표로 넘어가지 않게
function hmFresh(){   // 통독에 다녀왔거나 날짜가 바뀌었을 수 있음
  let from=false;try{from=!!sessionStorage.getItem("hmGo");sessionStorage.removeItem("hmGo")}catch{}
  if(from&&!hmOn()){scShut();sc.classList.remove("on");return hmShow()}   // 통독에서 ◁로 돌아옴 = 늘 첫 화면
  if(rcOn())return;if(hmOn()){hmPaint();tipSoon()}if(scOn())scPaint();
}
addEventListener("pageshow",e=>{if(e.persisted)hmFresh()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)hmFresh()});
topExtra.insertBefore(gdRow(),topExtra.children[1]);topExtra.insertBefore(pfRow(),topExtra.children[1]);   // 설정창: 역본 줄 다음, 버전 줄 앞
