/* 정우의 성경 — js/readauto.js : 읽기 화면 [한글|Eng] 버튼 + 자동넘김(2026-12-19 제이쌤)
   [한글|Eng]는 한 버튼처럼 붙어 있지만 양쪽이 따로 눌려요. 둘 다 켜면 한/Eng 보기.
   켜진 쪽이 하나뿐일 때 그쪽을 또 누르면 반대쪽으로 바뀜(둘 다 꺼지는 일은 없음).
   자동넘김(A 화살표 버튼, 한/Eng 보기에선 흐리게·못 누름):
   - 빠르기는 카드 자동읽기와 같은 숫자(js/cards.js AUTO_READ: 한 절 = 1.5초 + 글자 수 × 한글 .19 / 영어 .06초, 최소 4초).
   - 처음 보이는 절부터. 금빛 줄이 내려와 화면 위 1/3(RA_LINE)에 닿으면 줄은 제자리, 구절이 읽는 빠르기로 올라옴(2026-12-26).
   - 장 끝까지 읽으면 줄이 [다음 장으로 ›] 한가운데에 걸리고(2초, AUTO_READ.hold) 버튼이 저절로 눌리며 넘김 효과와 함께 다음 장 → 이어서 계속.
   - 화면을 만지거나(스크롤·버튼 등) 키를 누르면 멈춤. 다시 누르면 지금 보이는 자리부터. */

// 자동넘김 스크롤은 폰 화면 점(기기 픽셀) 단위로만 — 0.3px처럼 소수점으로 내리면 위 메뉴(sticky)가 글자와 다르게 반올림돼
// 1~2px 흔들리며 밑 글씨가 살짝 비쳤음(2026-12-21 제이쌤 폰, DPR 3.375). 속으로 쓰는 y는 그대로 소수점
function raScroll(y){
  const d=devicePixelRatio||1,s=Math.round(y*d)/d;
  if(Math.abs(s-scrollY)*d>=1)window.scrollTo(0,s);
}

// 언어 바꾸기: 바꾸기 전 화면 맨 위에 보이던 절을 기억했다가, 바꾼 뒤 그 절이 같은 높이에 오게(2026-12-17, main.js에서 옮김)
async function setMode(m){
  if(st.mode===m)return;
  const headBottom=()=>$("header").getBoundingClientRect().bottom;
  const top=tab==="read"?$$("#main .v").find(r=>r.getBoundingClientRect().bottom>headBottom()+24):null;   // 헤더 밑으로 24px 이상 보이는 첫 절
  const v=top?.dataset.verse,r0=top?.getBoundingClientRect(),off=r0?r0.top-headBottom():0;
  st.mode=m;await render();
  const row=v!==undefined&&$(`#main .v[data-verse="${v}"]`);
  if(!row)return;
  const r1=row.getBoundingClientRect(),want=headBottom()+Math.max(off,24-r1.height);   // 위로 잘려 있었으면 같은 px만큼(한글이 위라 같은 줄), 그래도 24px은 보이게
  window.scrollBy(0,r1.top-want);
  if(sel.size)positionSelectionBar();   // 다시 그린 줄에 선택 막대를 새로 붙여요(옛 줄을 가리키면 글자를 가리고 안 따라와요)
}
function langTap(l){
  let K=st.mode!=="en",E=st.mode!=="ko";
  if(l==="ko")K=!K;else E=!E;
  if(!K&&!E){K=l!=="ko";E=l==="ko"}   // 하나만 켜져 있던 쪽을 누름 → 반대쪽으로
  return setMode(K&&E?"both":K?"ko":"en");
}
$$("[data-lang]").forEach(x=>x.onclick=()=>langTap(x.dataset.lang));

// 금빛 글로우 줄(2026-12-26 제이쌤: 통독모드처럼, 체크 동그라미는 없이): 자동넘김·🔊 동안 지금 읽는 자리를 지나가요.
// 구약 금빛 / 신약 플래티넘, 가끔 아주 가는 번개. 모양은 css/read.css #ra-line, 번개 느낌은 RA_ZAP(통독모드 TF_ZAP과 같은 값)
const RA_ZAP={min:900,max:3000,len:[45,130],amp:4.5};
const raLine=el("div",{id:"ra-line"}),raZap=el("canvas");raLine.setAttribute("aria-hidden","true");raLine.append(raZap);document.body.append(raLine);
const raLineAt=y=>{raLine.style.transform=`translateY(${y}px)`};
const raLineOn=on=>{raLine.classList.toggle("nt",st.b>=39);raLine.classList.toggle("on",on)};
function raBolt(){
  if(!raLine.classList.contains("on")||document.hidden||calm.matches)return;
  const d=devicePixelRatio||1,W=raLine.offsetWidth,H=30,g=raZap.getContext("2d"),len=RA_ZAP.len[0]+Math.random()*(RA_ZAP.len[1]-RA_ZAP.len[0]),x0=Math.random()*Math.max(1,W-len);
  raZap.width=W*d;raZap.height=H*d;g.setTransform(d,0,0,d,0,0);
  const cs=getComputedStyle(raLine),col=cs.getPropertyValue("--zap"),glow=cs.getPropertyValue("--zapg"),clear=()=>g.clearRect(0,0,W,H);
  const draw=al=>{
    const p=[];for(let x=x0;x<=x0+len;x+=3+Math.random()*4)p.push([x,H/2+(Math.random()*2-1)*Math.sin(Math.PI*(x-x0)/len)*RA_ZAP.amp]);
    clear();g.globalAlpha=al;g.lineJoin="round";g.shadowColor=glow;g.shadowBlur=6*d;g.strokeStyle=col;g.lineWidth=.7;
    g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  };
  draw(1);setTimeout(()=>draw(.8),55);setTimeout(clear,110);setTimeout(()=>draw(.6),170);setTimeout(clear,230);
}
(function loop(){setTimeout(()=>{raBolt();loop()},RA_ZAP.min+Math.random()*(RA_ZAP.max-RA_ZAP.min))})();

let raOn=false,raRun=0,raSpinT0=0,raAnims=[];
let raVoice=false,raJoin=null,raCur=0;   // 🔊 읽어 주기 = 자동넘김에 소리 켜기(맨 아래, 2026-12-20). raCur = 지금 읽는 절(카드로 넘겨줄 때)
// render마다 불러요: 언어 버튼 켜짐, 자동넘김 버튼 모양
function paintLang(){
  if(!raOn){raLineOn(false);raPadOff();$("#main .next-ch")?.classList.remove("ra-on")}   // 멈춤·카드로 넘겨줌 → 금빛 줄 사라짐
  const tb=$("#read-tts");if(tb){const on=raOn&&raVoice;tb.disabled=st.mode==="both"||tab!=="read";tb.classList.toggle("run",on);tb.setAttribute("aria-pressed",String(on))}
  $$("[data-lang]").forEach(x=>{const on=x.dataset.lang==="ko"?st.mode!=="en":st.mode!=="ko";x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});
  $(".lang-split")?.classList.toggle("both",st.mode==="both");   // 둘 다 켜짐: 가운데 이음매 빛 자르기(css/base.css)
  const btn=$("#read-auto");if(!btn)return;
  if(!btn.firstChild)btn.append(autoIcon(),el("b",{className:"nm",textContent:"자동넘김"}));
  btn.disabled=st.mode==="both"||tab!=="read";   // 마이노트 화면에서도 흐리게(2026-12-26)
  btn.classList.toggle("run",raOn);btn.setAttribute("aria-pressed",String(raOn));
  // 우리가 만든 돌기·숨쉬기만 봐요(손가락으로 누르면 버튼 '눌림' 전환 효과도 getAnimations에 잡혀서,
  // 예전엔 "이미 돌고 있다"로 착각해 폰에서 안 돌았어요 2026-12-19)
  if(!raOn){raAnims.forEach(a=>a.cancel());raAnims=[];return}
  if(raAnims.some(a=>a.playState!=="idle")||calm.matches)return;
  const spin=btn.querySelector(".ring").animate([{transform:"rotate(0deg)"},{transform:"rotate(360deg)"}],{duration:4800,iterations:Infinity});   // 카드와 같은 빠르기
  spin.startTime=raSpinT0;
  // 금빛 글로우가 약하게 숨쉬듯(2026-12-19 제이쌤: 위아래 움직임 대신)
  const ring="0 0 0 1px #b08a3c";
  const breath=btn.animate([{boxShadow:`${ring},0 0 8px 0 rgba(224,169,46,.35)`,easing:"ease-in-out"},{boxShadow:`${ring},0 0 16px 3px rgba(224,169,46,.7)`,easing:"ease-in-out"},{boxShadow:`${ring},0 0 8px 0 rgba(224,169,46,.35)`}],{duration:4000,iterations:Infinity});
  breath.startTime=raSpinT0;
  raAnims=[spin,breath];
}
$("#read-auto").onclick=()=>{raOn?raStop():raStart()};
function raStart(voice=false){
  if(st.mode==="both"||tab!=="read"||raOn)return;
  raOn=true;raVoice=voice;raJoin=null;raSpinT0=document.timeline.currentTime;
  sel.clear();refresh();paintBar();   // 고른 구절 막대가 글을 가리지 않게
  paintLang();autoWake(true);ttsWarm();raChapter(false,voice);   // AI 엔진만 미리 메모리에(2026-12-24)
  if(!st.raHint){st.raHint=1;stash("pos",st);toast("자동넘김·읽어주기 버튼을 길게 누르면 빠르기·목소리를 바꿀 수 있어요",4000)}   // 처음 한 번만(2026-12-20 제이쌤)
}
function raStop(){
  if(!raOn)return;
  raOn=false;raRun++;raVoice=false;raJoin=null;ttsStop();
  paintLang();autoWake(false);
}
// 카드로 넘겨주기(2026-12-20): 읽기 화면 자동넘김만 조용히 끝내고(목소리·화면 켜짐 유지) 지금 읽는 절을 알려 줌 → openCards가 이어받음
function raHandOff(){
  if(!raOn)return null;
  const hand={v:raCur,voice:raVoice,lang:st.mode==="en"?"en":"ko"};
  raOn=false;raRun++;raVoice=false;raJoin=null;paintLang();
  return hand;
}
// 카드에서 돌아와 이어 읽기: 그 절부터, 읽던 목소리를 그대로 이어받음
function raResume(v){
  if(st.mode==="both"||tab!=="read"||raOn)return;
  raOn=true;raVoice=true;raJoin=null;raSpinT0=document.timeline.currentTime;
  paintLang();autoWake(true);raChapter(false,{at:v,adopt:true});
}
// 한 장 읽기. fromTop = 다음 장으로 막 넘어옴(장 제목 1초 보고 첫 절부터), 아니면 지금 보이는 첫 절부터
const RA_TITLE=1,RA_MID=.42;   // RA_MID = 🔊로 시작할 때 '화면 중간 조금 위'(헤더 밑~아래 탭 위 중 위에서 42%)
// (2026-12-26 제이쌤) 금빛 줄 자리 = 안 보이는 체크 동그라미가 있는 것처럼: 헤더 밑~아래 탭 위 중 위에서 1/3. 줄 높이는 RA_LINE만 고치면 돼요.
// RA_END = 마지막 절 다음, [다음 장으로 ›] 버튼 한가운데가 줄에 걸릴 때까지 가는 시간(ms). 그 뒤 AUTO_READ.hold까지 잠깐 쉬고 눌림
const RA_LINE=1/3,RA_END=1300;
// 장 끝 버튼이 줄 높이까지 올라올 수 있게 자동넘김 동안만 맨 아래 빈자리를 늘려요. 멈추면 치우되, 맨 아래를 보는 중이면 화면이 튀지 않게 위로 올라간 뒤에
let raPad=0;
function raPadSet(px){raPad=px;$("#main").style.paddingBottom=px?`calc(180px + ${px}px)`:""}
function raPadOff(){if(raPad&&!raOn&&scrollY<=document.documentElement.scrollHeight-innerHeight-raPad+1)raPadSet(0)}
addEventListener("scroll",raPadOff,{passive:true});
// fromMid = 🔊로 시작: 화면 중간 조금 위(RA_MID)에 걸친 절부터. {at:절, adopt:true} = 카드에서 돌아옴(그 절부터, 읽던 목소리 이어받기)
let raPart=0,raRefit=false;   // raPart = 이 장을 읽은 비율(구슬 띠), raRefit = 글자 크기가 바뀌었으니 줄 자리를 다시 재요(js/top.js)
function raChapter(fromTop,fromMid=false){
  const id=++raRun,rows=$$("#main .v"),n=rows.length,lang=st.mode,{b,c}=st;
  if(!n){raStop();return}
  // 절 시간은 1배 기준(autoSecsBase). 빠르기 배율(st.raSpd)은 아래 frame에서 시간이 흐르는 빠르기로 — 읽는 중에 바꿔도 바로 반영
  const secs=rows.map((r,v)=>autoSecsBase(verse(lang,b,c,v),lang)),T=[0];
  for(const s of secs)T.push(T[T.length-1]+s);
  const view=()=>{const top=$("header").getBoundingClientRect().bottom,bot=$("nav").getBoundingClientRect().top;return {top,bot}};
  // 시작 절 = 절 번호(빨간 숫자)가 헤더 밑에 온전히 보이는 절 중 맨 위(2026-12-19 제이쌤)
  let s=0;
  // (2026-12-25 제이쌤) 1절 맨 윗줄이 아직 화면에 보이면 1절부터
  const midV=()=>{const vw=view();if(rows[0].querySelector("p").getBoundingClientRect().top>=vw.top-2)return 0;const y0=vw.top+(vw.bot-vw.top)*RA_MID,k=rows.findIndex(r=>r.getBoundingClientRect().bottom>y0);return k<0?n-1:k};
  if(!fromTop){s=fromMid?.at!=null?Math.min(n-1,fromMid.at):fromMid?midV():rows.findIndex(r=>r.querySelector(".n").getBoundingClientRect().top>=view().top);if(s<0)s=n-1}
  raCur=s;
  let t=fromTop&&!raVoice?-RA_TITLE:T[s],last=null,y=scrollY,doneAt=null;
  // 🔊 목소리: vv = 지금 읽는 절(null = 아직 안 읽음, n = 다 읽음). 목소리 빠르기(ttsRatio)는 읽을 때마다 배움(카드와 같이)
  let vv=null;
  const say=k=>{
    if(id!==raRun||!raOn||!raVoice)return;
    while(k<n&&ttsSkip(verse(lang,b,c,k)))k++;   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 건너뜀
    vv=k;if(k>=n)return;
    ttsPlay(lang,b,c,k,d=>{ttsLearn(d,secs[k]);say(k+1)},ttsFail);
  };
  const ttsFail=e=>{raVoice=false;vv=null;titling=0;paintLang();ttsFailToast(e)};
  // 1절부터면 장 제목 먼저 → 0.6초 쉬고 1절(2026-12-25 제이쌤, 통독모드와 같게). titling = 제목을 읽는 중(그동안 읽기 시간은 안 감)
  let titling=0,titleN=0;
  const speakAt=v=>{
    ttsStop();titling=0;
    if(v>0||fromMid?.adopt){say(v);return}   // 카드에서 돌아와 이어 읽을 때는 제목 없이
    const me=titling=++titleN,ok=()=>id===raRun&&raOn&&raVoice&&titling===me;vv=0;
    ttsTitle(lang,b,c,()=>{if(ok())setTimeout(()=>{if(ok()){titling=0;say(0)}},600)},e=>{if(ok())ttsFail(e)});
  };
  // 카드에서 돌아옴: 그 절을 읽던 목소리를 끊지 않고 이어받아요
  if(fromMid?.adopt&&raVoice&&ttsNow&&ttsNow.lang===lang&&ttsNow.b===b&&ttsNow.c===c&&ttsNow.v===s){vv=s;ttsNow.done=d=>{ttsLearn(d,secs[s]);say(s+1)};ttsNow.fail=ttsFail}
  // 시작 절이 화면 아래쪽에 있으면 먼저 헤더 밑(위에 한 줄쯤 여유)으로 부드럽게 끌어올린 뒤 시작(2026-12-19 제이쌤)
  let align=null;
  if(!fromTop){
    const r=rows[s],gap=parseFloat(getComputedStyle(r.querySelector("p")).lineHeight)||28;
    const want=r.getBoundingClientRect().top-(view().top+gap);
    const max=document.documentElement.scrollHeight-innerHeight;
    if(s===0&&raVoice&&!fromMid?.adopt){if(scrollY>1)align={from:scrollY,to:0,t0:null}}   // 장 제목부터 읽음 → 제목이 보이게 맨 위로
    else if(s===0&&scrollY<=8);   // 장 맨 위에서 1절부터면 그대로(제목이 구슬 밑에 있어 1절이 조금 아래, 2026-12-26)
    else if(want>gap*.5)align={from:scrollY,to:Math.min(max,scrollY+want),t0:null};
  }
  // 금빛 줄(통독모드와 같은 움직임, 체크에서 멈추지만 않음): 시작 절은 줄이 첫 줄에서 내려오며 그 절 끝줄과 함께 줄 높이(cy)에 닿고,
  // 그 뒤로는 줄은 제자리·구절이 올라와 절마다 다 읽는 순간 끝줄이 줄에 닿아요. ly = 줄의 문서 안 자리(절 글자만 재요, 메모는 뺌)
  // 장 처음(제목 읽는 동안·1초 보기)엔 위 메뉴 바로 밑에서 기다렸다가 내려옴
  const cyOf=vw=>vw.top+(vw.bot-vw.top)*RA_LINE;
  const box=v=>{const r=(rows[v].querySelector("p")||rows[v]).getBoundingClientRect();return {top:r.top+scrollY,end:r.bottom+scrollY-3}};
  const btnMid=()=>{const r=($("#main .next-ch")||rows[n-1]).getBoundingClientRect();return (r.top+r.bottom)/2+scrollY};
  const nxt=$("#main .next-ch");nxt?.classList.add("ra-on");   // 줄이 버튼 뒤로 지나가게
  raPadSet(Math.max(0,Math.ceil(btnMid()-cyOf(view())-(document.documentElement.scrollHeight-innerHeight-raPad))));
  let ly=null,ya=null,endFrom=0;raPart=0;
  const follow=(dt,now)=>{
    if(raRefit){raRefit=false;ly=null;ya=null;y=0;raPadSet(Math.max(0,Math.ceil(btnMid()-cyOf(view())-(document.documentElement.scrollHeight-innerHeight-raPad))))}
    const vw=view(),cy=cyOf(vw);let to,at=cy;   // at = 줄이 있어야 할 화면 높이
    if(raVoice&&titling||t<0){ly=vw.top+2+y;raLineAt(vw.top+2);raLineOn(true);return}
    if(doneAt!==null){   // 다 읽음: 버튼 한가운데로
      const k=Math.min(1,(now-doneAt)/RA_END),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      ly=endFrom+(btnMid()-endFrom)*e;raPart=1;
    }else{
      let v=0;while(v<n-1&&T[v+1]<=t)v++;
      const k=Math.max(0,Math.min(1,(t-T[v])/secs[v])),r=box(v),from=v===s?r.top:box(v-1).end;raPart=(v+k)/n;
      to=from+(r.end-from)*k;
      if(ya===null)ya=box(s).top-y;
      if(v===s)at=ya+(cy-ya)*k;
      ly=ly===null||calm.matches?to:ly+(to-ly)*Math.min(1,dt/.4);
    }
    // 위로는 안 감. 장 맨 위라 아직 올릴 게 없으면(첫 절이 짧음) 줄이 마저 내려와요
    y=Math.max(y,Math.min(document.documentElement.scrollHeight-innerHeight,ly-at));
    raScroll(y);
    raLineAt(Math.abs(ly-y-cy)<.5?cy:ly-scrollY);raLineOn(true);
  };
  const frame=now=>{
    if(id!==raRun||!raOn)return;
    if(tab!=="read"||st.b!==b||st.c!==c||st.mode!==lang){raStop();return}
    if(align){   // 끌어올리기(0.7초, 천천히 출발·멈춤). 그동안 읽기 시간은 안 감
      if(align.t0===null)align.t0=now;
      const p=Math.min(1,(now-align.t0)/700),e=p<.5?2*p*p:1-2*(1-p)*(1-p);
      y=align.from+(align.to-align.from)*e;raScroll(y);
      if(p>=1){align=null;last=now}
      requestAnimationFrame(frame);return;
    }
    const dt=last===null?0:Math.min(.1,(now-last)/1000);last=now;   // 다른 앱에 갔다 와도 0.1초 넘게 건너뛰지 않음
    // 🔊 켜짐: 스크롤이 목소리를 따라감 — 읽는 절 안에서만 시간이 흐르고(목소리 빠르기로), 절이 바뀌면 그 절로
    if(raVoice){
      if(raJoin){raJoin=null;const j=midV();speakAt(j);if(t<T[j])t=T[j]}   // 자동넘김 중에 🔊: 화면 중간 조금 위 절부터
      else if(vv===null&&t>=0){let k=0;while(k<n-1&&T[k+1]<=t)k++;speakAt(k)}
    }else if(vv!==null){vv=null;titling=0}   // 소리만 끔 → 자동넘김 빠르기로 계속
    if(raVoice&&titling)t=T[0];
    else if(raVoice&&vv!==null&&vv<n){t+=dt/ttsRatio;t=Math.max(T[vv],Math.min(t,T[vv+1]-.05))}
    else if(raVoice&&vv===null)t=Math.min(t+dt,Math.max(t,0));   // 목소리 시작 전(장 제목 1초)
    else t+=dt*raSpeed();
    raCur=raVoice&&vv!==null?Math.min(vv,n-1):Math.max(0,T.findIndex(x=>x>t)-1);if(raCur<0||t>=T[n])raCur=n-1;   // 카드로 넘겨줄 때 쓸 '지금 읽는 절'
    if(t>=T[n]){
      if(doneAt===null){doneAt=now;endFrom=ly??box(n-1).end}
      if(now-doneAt>=Math.max(RA_END+200,AUTO_READ.hold)){raPressNext(id);return}
    }
    follow(dt,now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
async function raPressNext(id){
  if(!nextPlace(1)){raStop();toast("마지막 장이에요");return}
  const nx=$("#main .next-ch");
  if(nx){nx.classList.add("auto-press");await new Promise(r=>setTimeout(r,200));nx.classList.remove("auto-press","ra-on")}   // 버튼이 눌리는 모습
  if(id!==raRun||!raOn)return;
  raLineOn(false);   // 장이 넘어가는 동안은 줄을 숨기고, 새 장 위에서 다시 내려옴
  await turn(1,true);raPadSet(0);   // 늘 첫 절부터(장 자리 기억은 안 씀). 화면 설정의 넘김 효과(밀기/겹쳐 덮기) 그대로
  if(id!==raRun||!raOn)return;
  raChapter(true);
}
// 화면을 만지거나 키를 누르면 멈춤(자동넘김 버튼 자신은 빼고)
// 🔊 버튼, 길게 눌러 연 빠르기·목소리 창(.ra-pop)과 그 바깥 어두운 곳, [카드로 읽기](카드가 이어 읽음, 2026-12-20)는 빼요
// 설정창(위 손잡이)을 여닫거나 만지는 동안에도 안 멈춤 — 보면서 크기·속도를 맞춰요(2026-12-26)
const raInterrupt=e=>{if(raOn&&!setPanel.isOpen&&!e.target?.closest?.("#sp-bar,#read-auto,#read-tts,nav button.card-go,.ai-dlg,.ai-shade")&&!($("#pop .ra-pop")&&e.target?.closest?.("#pop,#pop-backdrop,.ask-shade,.ask-box")))raStop()};
addEventListener("pointerdown",raInterrupt,true);
addEventListener("wheel",raInterrupt,{capture:true,passive:true});
addEventListener("keydown",raInterrupt,true);

// ── 🔊 읽어 주기(2026-12-20 제이쌤: 자동넘김에 종속) ──
// 폰에 들어 있는 음성(speechSynthesis — 사람 목소리 음원 아님).
// 🔊 누름: 자동넘김이 꺼져 있으면 함께 시작(화면 중간 조금 위 절부터), 켜져 있으면 그 자리부터 소리만 붙음. 다시 누르면 소리만 끔.
// 자동넘김을 끄거나 화면을 만지면 둘 다 멈춤. 스크롤은 목소리를 따라감(raChapter). 다음 장도 이어 읽음. 한/Eng면 흐리게.
// 길게 누르기: 🔊 = 목소리·빠르기 창(openTtsSet), 자동넘김 = 읽는 빠르기 창(openRaSpeed).
const SPD_MIN=.5,SPD_MAX=2;
// 목소리 엔진(ttsPlay·ttsStop·ttsNow·ttsRatio 등)은 js/voice.js 하나로 옮김(2026-12-23 — 성경읽기·카드·통독모드가 같이 씀)
$("#read-tts").onclick=()=>{
  if(!ttsReady()){toast("이 브라우저는 읽어 주기를 못 해요");return}
  if(!raOn){raStart(true);return}
  if(raVoice){raVoice=false;ttsStop();paintLang();return}   // 소리만 끔
  raVoice=true;raJoin=true;paintLang();   // 자동넘김 중에 소리 붙이기(raChapter가 화면 중간 조금 위 절부터)
};
// 길게 누르기(0.55초, 10px 넘게 움직이면 취소). 길게 눌렀으면 뒤따르는 click은 버림
let holdSwallow=0;
addEventListener("click",e=>{if(Date.now()<holdSwallow){holdSwallow=0;e.stopPropagation();e.preventDefault()}},true);
// 길게 눌러 창이 뜬 뒤에도 손가락은 아직 화면에 있어서, 폰이 그 밑 창 제목('읽어 주기' 등)을 글자 선택으로 잡았음(2026-12-22 제이쌤)
// → 창이 뜬 때부터 손을 뗄 때까지 글자 선택·폰 메뉴를 막고, 떼면 혹시 잡힌 선택도 지워요(카드 형광펜 길게 누르기와 같은 방식)
let holdDown=false;
const holdUnselect=()=>{try{getSelection()?.removeAllRanges()}catch{}};
for(const k of ["selectstart","contextmenu"])document.addEventListener(k,e=>{if(holdDown)e.preventDefault()},true);
for(const k of ["pointerup","pointercancel"])addEventListener(k,()=>{if(holdDown){holdDown=false;holdUnselect();setTimeout(holdUnselect,50)}},true);
function holdPress(btn,fn){
  let tm=null,x0=0,y0=0;const cancel=()=>clearTimeout(tm);
  btn.addEventListener("pointerdown",e=>{x0=e.clientX;y0=e.clientY;btn._held=false;cancel();tm=setTimeout(()=>{btn._held=true;holdDown=true;holdUnselect();navigator.vibrate?.(15);fn()},550)});
  for(const k of ["pointerup","pointercancel","pointerleave"])btn.addEventListener(k,cancel);
  // 길게 누른 뒤 손을 뗄 때 생기는 click이 방금 뜬 창 바깥(어두운 곳)에 떨어져 창이 바로 닫히던 것 막기
  btn.addEventListener("pointerup",()=>{if(btn._held)holdSwallow=Date.now()+350});
  // 창이 버튼을 덮으면 click이 안 와서 표시가 남아, 다음 키보드 Enter가 먹혔음(2026-12-26) → 잠시 뒤 지움
  for(const k of ["pointerup","pointercancel"])btn.addEventListener(k,()=>setTimeout(()=>{btn._held=false},400));
  btn.addEventListener("pointermove",e=>{if(Math.hypot(e.clientX-x0,e.clientY-y0)>10)cancel()});
  btn.addEventListener("contextmenu",e=>e.preventDefault());
  btn.addEventListener("click",e=>{if(btn._held){btn._held=false;e.stopImmediatePropagation();e.preventDefault()}},true);
}
// 빠르기 줄: [−] 1.0배 [+] — 0.1배씩, 0.5~2배
// 읽어 주기 빠르기(ttsSpd)는 엔진 따라: AI 목소리 0.8~1.6(0.2씩), 기기 음성 0.5~2(0.1씩) — js/voice.js ttsSpdRange (2026-12-24)
function speedRow(key,onChange){
  const R=()=>key==="ttsSpd"?ttsSpdRange():{min:SPD_MIN,max:SPD_MAX,step:.1};
  const val=el("b",{className:"spd-val"}),show=()=>{val.textContent=(st[key]||1).toFixed(1)+"배"};
  const set=x=>{const r=R();st[key]=Math.round(Math.min(r.max,Math.max(r.min,Math.round((x-r.min)/r.step)*r.step+r.min))*10)/10;stash("pos",st);show();onChange?.()};
  const b=(txt,s,label)=>{const x=el("button",{type:"button",className:"spd-btn",textContent:txt,onclick:()=>set((st[key]||1)+s*R().step)});x.setAttribute("aria-label",label);return x};
  show();
  return {show,fit:()=>set(st[key]||1),row:el("div",{className:"spd-row"},b("−",-1,"느리게"),val,b("+",1,"빠르게")),reset:el("button",{type:"button",className:"spd-reset",textContent:"기본(1배)으로",onclick:()=>set(1)})};
}
// 목소리 높낮이 줄(2026-12-20): [−] 보통 [+] — 0.1씩, 0.5~1.5. 삼성 폰은 남자 목소리를 골라도 브라우저가 기본(여자) 목소리로 읽어서, 낮게 하면 차분하게
function pitchRow(onChange){
  const val=el("b",{className:"spd-val pitch-val"}),show=()=>{const p=st.ttsPitch||1,n=Math.round((p-1)*10);val.textContent=n?(n<0?"낮게 ":"높게 ")+Math.abs(n):"보통"};
  const set=x=>{st.ttsPitch=Math.round(Math.min(1.5,Math.max(.5,x))*10)/10;stash("pos",st);show();onChange?.()};
  const b=(txt,d,label)=>{const x=el("button",{type:"button",className:"spd-btn",textContent:txt,onclick:()=>set((st.ttsPitch||1)+d)});x.setAttribute("aria-label",label);return x};
  show();
  return el("div",{className:"spd-row"},b("−",-.1,"목소리 낮게"),val,b("+",.1,"목소리 높게"));
}
// 빠르기·목소리 창은 누른 버튼 바로 밑에(2026-12-20 제이쌤: 아래에 뜨면 엄지가 위아래로 많이 움직여야 함). 바탕은 연하게
// [적용] 규칙(2026-12-20 제이쌤, 화면 설정과 같게): 바꾸면 바로 미리 들려주고/보여 주고, [적용]을 눌러야 기준이 됨.
// 적용 안 한 채 닫으려 하면(X·바깥·◁) "바꾼 설정을 취소할까요?" → 취소하면 열기 전 값으로
// start(2026-12-22 제이쌤): 자동넘김만 켜진 채 🔊를 길게 눌러 열면 [적용]이 처음부터 켜져 있고, 누르면 읽어 주기가 켜지며 읽기 시작(한 번만)
function raApply(keys,start){
  const DEF={raSpd:1,ttsSpd:1,ttsPitch:1};   // 값이 없으면 = 기본값(없음과 1배를 '바뀜'으로 보지 않게)
  const snap=()=>JSON.stringify(keys.map(k=>st[k]??DEF[k]??""));let orig=snap();
  const apply=()=>{orig=snap();btn.disabled=true;if(start){const go=start;start=null;go()}};
  const btn=el("button",{className:"apply-btn",disabled:!start,textContent:"적용",onclick:()=>{const s=start;apply();toast(s?"적용했어요 — 읽어 드릴게요":"적용했어요")}});
  const dirty=()=>snap()!==orig,mark=()=>{btn.disabled=!dirty()&&!start};
  const revert=()=>{JSON.parse(orig).forEach((v,i)=>{st[keys[i]]=v});stash("pos",st)};
  const guard=()=>{$("#pop")._guard=()=>{if(!dirty())return true;askDiscard(()=>{apply();closePop()},()=>{revert();closePop()});return false}};
  return {btn,mark,guard};
}
function raPopTop(btn){   // btn = 카드 버튼이면 그 밑에(카드엔 위 메뉴가 없어요)
  const p=$("#pop");$("#pop .box").classList.add("ra-pop");
  if(btn&&cardV!==null){p.style.setProperty("--ra-top",Math.round(btn.getBoundingClientRect().bottom+8)+"px");p.classList.add("ra-top")}
  else{p.style.setProperty("--ra-bot",Math.round(innerHeight-$("nav").getBoundingClientRect().top+8)+"px");p.classList.add("ra-bot")}   // 읽기 화면은 버튼이 아래 메뉴에 있어 그 바로 위(2026-12-26)
  $("#pop-backdrop").classList.add("lite");
}
function openRaSpeed(btn){
  const ap=raApply(["raSpd"]),{row,reset}=speedRow("raSpd",ap.mark);
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading ra-hd"},autoIcon(),"자동넘김 속도"),ap.btn,xBox(closePop)),
    row,el("p",{className:"spd-note",textContent:"성경 읽기 자동넘김과 카드 자동읽기가 같은 빠르기예요. 🔊 소리를 켜면 목소리 빠르기를 따라가요."}),reset);
  raPopTop(btn);ap.guard();
}
function openTtsSet(btn){
  const lang=(btn&&cardV!==null?cardMode:st.mode)==="en"?"en":"ko",key=lang==="en"?"ttsVe":"ttsVk";
  const onCard=btn&&cardV!==null;
  const startVoice=onCard?(autoOn&&!autoVoice?()=>{if(autoOn&&!autoVoice)cardTtsTap()}:null)   // 자동넘김(카드는 자동읽기)만 켜져 있을 때
    :(raOn&&!raVoice?()=>{if(raOn&&!raVoice){raVoice=true;raJoin=true;paintLang()}}:null);
  const ap=raApply(["ttsSpd","ttsPitch",key,"ttsEng","aiVm","aiV","aiQ"],startVoice);
  const list=el("div",{className:"voice-list"});
  const playing=()=>(raOn&&raVoice)||(autoOn&&autoVoice);
  const sample=el("button",{type:"button",className:"spd-reset",textContent:"▶ 미리 듣기",onclick:()=>{
    if(playing()){toast("읽는 중이에요 — 바꾼 것은 다음 절부터 들려요");return}
    ttsSample(lang);
  }});
  const draw=()=>{
    const vs=ttsVoices(lang),cur=st[key]||"";list.textContent="";
    const opt=(label,name)=>el("button",{type:"button",className:"opt"+(cur===name?" on":""),textContent:label,onclick:()=>{st[key]=name;stash("pos",st);draw();ap.mark()}});
    // 폰이 알려 주는 목소리가 1개 이하면(삼성 폰에 흔해요) '폰 기본'과 같은 목소리라 골라도 안 바뀌어요 → 버튼 대신 폰 설정에서 바꾸는 법(2026-12-20)
    if(vs.length<=1){
      if(st[key]){st[key]="";stash("pos",st);ap.mark()}
      list.append(el("div",{className:"voice-one"},
        el("p",{textContent:`이 폰이 앱에 알려 주는 ${lang==="en"?"영어":"한국어"} 목소리는 ${vs.length?"1개":"없어요"}${vs.length?"뿐이라, 여기서는 고를 수 없어요.":"."}`}),
        el("p",{},"폰의 음성 엔진을 ",el("b",{textContent:"구글"}),"로 바꾸면 남자 목소리 등 다른 목소리로 읽어요(한 번만 하면 돼요). 삼성 엔진은 폰 설정에서 골라도 앱에서는 기본 목소리로만 읽어요."),
        // 순서는 눌러야 펼쳐져요(창이 길어지지 않게). 2026-12-20 제이쌤 폰(삼성)에서 이 순서로 남자 목소리 성공
        el("details",{className:"voice-how"},el("summary",{textContent:"목소리 바꾸는 순서 보기"}),
          el("ol",{},...[
            "폰 설정 → 일반 → 글자 읽어주기",
            "맨 위 '기본 엔진' 글자 부분(⚙ 말고 왼쪽)을 눌러요",
            "'음성 인식 및 합성'(Google)을 골라요",
            "그 줄 오른쪽 ⚙ → 음성 데이터 설치 → 한국어(대한민국)",
            "목소리를 하나씩 들어 보고 마음에 드는 것을 골라요",
            "이 앱을 완전히 껐다가 다시 켜요"].map(t=>el("li",{textContent:t}))),
          el("p",{className:"spd-note",textContent:"엔진 목록에 구글이 없으면 Play 스토어에서 '음성 인식 및 합성'(Google LLC)을 설치해요. 위 목소리 높낮이를 낮게 해도 차분하게 들려요."}))));
      return;
    }
    list.append(opt("폰 기본 목소리",""),...vs.map(v=>opt(v.name,v.name)));
    list.append(el("p",{className:"spd-note",textContent:"고른 목소리로 안 바뀌면, 폰 설정 → 일반 → 글자 읽어주기에서 바꿔 보세요."}));
  };
  draw();
  if(!ttsVoices(lang).length)ttsOnVoices(draw);
  const {row,reset,fit}=speedRow("ttsSpd",ap.mark);
  // AI 목소리(2026-12-24 제이쌤): 한글이면 [AI 목소리 | 기기 음성]. AI면 목소리(자동=책마다 | 고정)·품질, 기기 음성이면 예전처럼 높낮이·목소리 목록
  const webPart=el("div",{},el("b",{className:"spd-hd",textContent:"목소리 높낮이"}),pitchRow(ap.mark),el("b",{className:"spd-hd",textContent:"목소리"}),list);
  const aiPart=el("div",{},ttsAiPart(ap.mark),el("p",{className:"ai-note",textContent:AI.notice}));
  const showPart=()=>{const ai=lang==="ko"&&ttsAI();aiPart.hidden=!ai;webPart.hidden=ai};
  showPart();
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading ra-hd"},$("#read-tts svg").cloneNode(true),lang==="en"?"읽어 주기 (영어)":"읽어 주기"),ap.btn,xBox(closePop)),
    row,el("div",{className:"spd-btns"},reset,sample),   // 자주 바꾸는 빠르기를 위에 — 자동넘김 창과 같은 자리(2026-12-20 제이쌤)
    ...(lang==="ko"&&aiSupported()?[el("b",{className:"spd-hd",textContent:"목소리 종류"}),ttsEngSeg(()=>{fit();showPart();ap.mark()})]:[]),
    aiPart,webPart);
  raPopTop(btn);ap.guard();
}
// 자동넘김 버튼 길게 누르기(2026-12-22 제이쌤): 🔊 읽어 주기 중이면 빠르기가 목소리를 따르니 읽어 주기 창, 아니면(둘 다 꺼짐·자동넘김만) 자동넘김 속도 창
holdPress($("#read-auto"),()=>raOn&&raVoice?openTtsSet():openRaSpeed());
holdPress($("#read-tts"),()=>openTtsSet());
