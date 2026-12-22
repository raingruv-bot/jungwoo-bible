/* 정우의 성경 — js/readauto.js : 읽기 화면 [한글|Eng] 버튼 + 자동넘김(2026-12-19 제이쌤)
   [한글|Eng]는 한 버튼처럼 붙어 있지만 양쪽이 따로 눌려요. 둘 다 켜면 한/Eng 보기.
   켜진 쪽이 하나뿐일 때 그쪽을 또 누르면 반대쪽으로 바뀜(둘 다 꺼지는 일은 없음).
   자동넘김(A 화살표 버튼, 한/Eng 보기에선 흐리게·못 누름):
   - 빠르기는 카드 자동읽기와 같은 숫자(js/cards.js AUTO_READ: 한 절 = 1.5초 + 글자 수 × 한글 .19 / 영어 .06초, 최소 4초).
   - 처음 보이는 절부터 읽는다고 보고, 읽는 자리가 화면 가운데에 닿으면(화면 반쯤 읽었을 때) 천천히 스크롤 시작 → 그 뒤로는 읽는 자리가 가운데에 머물게.
   - 장 끝까지 읽으면 2초(AUTO_READ.hold) 멈췄다가 [다음 장으로 ›]가 저절로 눌리며 넘김 효과와 함께 다음 장 → 이어서 계속.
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

let raOn=false,raRun=0,raSpinT0=0,raAnims=[];
let raVoice=false,raJoin=null,raCur=0;   // 🔊 읽어 주기 = 자동넘김에 소리 켜기(맨 아래, 2026-12-20). raCur = 지금 읽는 절(카드로 넘겨줄 때)
// render마다 불러요: 언어 버튼 켜짐, 자동넘김 버튼 모양
function paintLang(){
  const tb=$("#read-tts");if(tb){const on=raOn&&raVoice;tb.disabled=st.mode==="both";tb.classList.toggle("run",on);tb.setAttribute("aria-pressed",String(on))}
  $$("[data-lang]").forEach(x=>{const on=x.dataset.lang==="ko"?st.mode!=="en":st.mode!=="ko";x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});
  $(".lang-split")?.classList.toggle("both",st.mode==="both");   // 둘 다 켜짐: 가운데 이음매 빛 자르기(css/base.css)
  const btn=$("#read-auto");if(!btn)return;
  if(!btn.firstChild)btn.append(autoIcon());
  btn.disabled=st.mode==="both";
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
  paintLang();autoWake(true);raChapter(false,voice);
  if(!st.raHint){st.raHint=1;stash("pos",st);toast("자동넘김·🔊 버튼을 길게 누르면 빠르기·목소리를 바꿀 수 있어요",4000)}   // 처음 한 번만(2026-12-20 제이쌤)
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
const RA_TITLE=1,RA_CREEP=6,RA_WAIT_AT=1/3,RA_MID=.42;   // RA_MID = 🔊로 시작할 때 '화면 중간 조금 위'(헤더 밑~아래 탭 위 중 위에서 42%)   // RA_CREEP = 처음 아주 천천히 내려가는 빠르기(px/초), RA_WAIT_AT = 처음 기다림이 끝나는 화면 높이(헤더 밑~아래 탭 위 중 위에서 1/3)
// fromMid = 🔊로 시작: 화면 중간 조금 위(RA_MID)에 걸친 절부터. {at:절, adopt:true} = 카드에서 돌아옴(그 절부터, 읽던 목소리 이어받기)
function raChapter(fromTop,fromMid=false){
  const id=++raRun,rows=$$("#main .v"),n=rows.length,lang=st.mode,{b,c}=st;
  if(!n){raStop();return}
  // 절 시간은 1배 기준(autoSecsBase). 빠르기 배율(st.raSpd)은 아래 frame에서 시간이 흐르는 빠르기로 — 읽는 중에 바꿔도 바로 반영
  const secs=rows.map((r,v)=>autoSecsBase(verse(lang,b,c,v),lang)),T=[0];
  for(const s of secs)T.push(T[T.length-1]+s);
  const view=()=>{const top=$("header").getBoundingClientRect().bottom,bot=$("nav").getBoundingClientRect().top;return {top,bot}};
  // 시작 절 = 절 번호(빨간 숫자)가 헤더 밑에 온전히 보이는 절 중 맨 위(2026-12-19 제이쌤)
  let s=0;
  const midV=()=>{const vw=view(),y0=vw.top+(vw.bot-vw.top)*RA_MID,k=rows.findIndex(r=>r.getBoundingClientRect().bottom>y0);return k<0?n-1:k};
  if(!fromTop){s=fromMid?.at!=null?Math.min(n-1,fromMid.at):fromMid?midV():rows.findIndex(r=>r.querySelector(".n").getBoundingClientRect().top>=view().top);if(s<0)s=n-1}
  // 처음 기다림 = 시작 절을 절반 읽는 시간. 그동안은 아주 천천히(RA_CREEP) 내려가고, 그 뒤로는 읽는 빠르기로
  raCur=s;
  const wait=T[s]+secs[s]/2;
  let t=fromTop?-RA_TITLE:T[s],last=null,y=scrollY,doneAt=null,anchor=null;
  // 🔊 목소리: vv = 지금 읽는 절(null = 아직 안 읽음, n = 다 읽음). 목소리 빠르기(ttsRatio)는 읽을 때마다 배움(카드와 같이)
  let vv=null;
  const say=k=>{
    if(id!==raRun||!raOn||!raVoice)return;
    while(k<n&&ttsSkip(verse(lang,b,c,k)))k++;   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 건너뜀
    vv=k;if(k>=n)return;
    ttsPlay(lang,b,c,k,d=>{ttsLearn(d,secs[k]);say(k+1)},ttsFail);
  };
  const ttsFail=e=>{raVoice=false;vv=null;paintLang();ttsFailToast(e)};
  const speakAt=v=>{ttsStop();say(v)};
  // 카드에서 돌아옴: 그 절을 읽던 목소리를 끊지 않고 이어받아요
  if(fromMid?.adopt&&raVoice&&ttsNow&&ttsNow.lang===lang&&ttsNow.b===b&&ttsNow.c===c&&ttsNow.v===s){vv=s;ttsNow.done=d=>{ttsLearn(d,secs[s]);say(s+1)};ttsNow.fail=ttsFail}
  // 시작 절이 화면 아래쪽에 있으면 먼저 헤더 밑(위에 한 줄쯤 여유)으로 부드럽게 끌어올린 뒤 시작(2026-12-19 제이쌤)
  let align=null;
  if(!fromTop){
    const r=rows[s],gap=parseFloat(getComputedStyle(r.querySelector("p")).lineHeight)||28;
    const want=r.getBoundingClientRect().top-(view().top+gap);
    const max=document.documentElement.scrollHeight-innerHeight;
    if(want>gap*.5)align={from:scrollY,to:Math.min(max,scrollY+want),t0:null};
  }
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
    }else if(vv!==null)vv=null;   // 소리만 끔 → 자동넘김 빠르기로 계속
    if(raVoice&&vv!==null&&vv<n){t+=dt/ttsRatio;t=Math.max(T[vv],Math.min(t,T[vv+1]-.05))}
    else if(raVoice&&vv===null)t=Math.min(t+dt,Math.max(t,0));   // 목소리 시작 전(장 제목 1초)
    else t+=dt*raSpeed();
    raCur=raVoice&&vv!==null?Math.min(vv,n-1):Math.max(0,T.findIndex(x=>x>t)-1);if(raCur<0||t>=T[n])raCur=n-1;   // 카드로 넘겨줄 때 쓸 '지금 읽는 절'
    // 지금 읽는 자리(문서 안 세로 위치): 그 절 시간만큼 위에서 아래로 고르게 내려감
    let eye;
    if(t<0)eye=rows[0].getBoundingClientRect().top+scrollY;
    else if(t>=T[n]){   // 다 읽음: [다음 장으로 ›]가 보이는 데까지 내려가며 2초 멈춤
      const nx=$("#main .next-ch"),r=(nx||rows[n-1]).getBoundingClientRect();eye=r.bottom+scrollY;
      if(doneAt===null)doneAt=now;
      if(now-doneAt>=AUTO_READ.hold){raPressNext(id);return}
    }else{
      let v=0;while(v<n-1&&T[v+1]<=t)v++;
      const r=rows[v].getBoundingClientRect();eye=r.top+scrollY+Math.min(1,(t-T[v])/secs[v])*r.height;
    }
    const max=document.documentElement.scrollHeight-innerHeight;
    // 처음 기다리는 동안엔 멈춰 있지 않고 아주 천천히(RA_CREEP px/초) 내려가서 켜진 걸 알 수 있게(2026-12-19 제이쌤) →
    // 시작 절을 절반 읽으면, 그때 읽는 자리의 화면 높이(anchor)를 기억하고 그 높이에 머물게 읽는 빠르기로 내려감
    // (부드럽게 이어지고, 위로는 안 감). 다 읽으면 [다음 장으로 ›]가 아래 탭 위에 보이는 데까지
    // 처음 기다림 = 시작 절 절반 읽기, 단 읽는 자리가 화면 위 1/3(RA_WAIT_AT)에 먼저 닿으면 거기서 끝(글씨가 크면 반 절이 화면을 많이 차지해서, 2026-12-19 제이쌤)
    const vw=view(),early=eye-y>=vw.top+(vw.bot-vw.top)*RA_WAIT_AT;
    if(anchor===null&&t<wait&&!(t>=0&&early))y=Math.min(max,y+RA_CREEP*dt);
    else{
      if(anchor===null)anchor=eye-y;
      const target=Math.min(max,doneAt!==null?eye-(view().bot-16):eye-anchor);
      if(target>y)y+=(target-y)*Math.min(1,dt/.8);
    }
    raScroll(y);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
async function raPressNext(id){
  if(!nextPlace(1)){raStop();toast("마지막 장이에요");return}
  const nx=$("#main .next-ch");
  if(nx){nx.classList.add("auto-press");await new Promise(r=>setTimeout(r,200));nx.classList.remove("auto-press")}   // 버튼이 눌리는 모습
  if(id!==raRun||!raOn)return;
  await turn(1,true);   // 늘 첫 절부터(장 자리 기억은 안 씀). 화면 설정의 넘김 효과(밀기/겹쳐 덮기) 그대로
  if(id!==raRun||!raOn)return;
  raChapter(true);
}
// 화면을 만지거나 키를 누르면 멈춤(자동넘김 버튼 자신은 빼고)
// 🔊 버튼, 길게 눌러 연 빠르기·목소리 창(.ra-pop)과 그 바깥 어두운 곳, [카드로 읽기](카드가 이어 읽음, 2026-12-20)는 빼요
const raInterrupt=e=>{if(raOn&&!e.target?.closest?.("#read-auto,#read-tts,nav button.card-go")&&!($("#pop .ra-pop")&&e.target?.closest?.("#pop,#pop-backdrop,.ask-shade,.ask-box")))raStop()};
addEventListener("pointerdown",raInterrupt,true);
addEventListener("wheel",raInterrupt,{capture:true,passive:true});
addEventListener("keydown",raInterrupt,true);

// ── 🔊 읽어 주기(2026-12-20 제이쌤: 자동넘김에 종속) ──
// 폰에 들어 있는 음성(speechSynthesis — 사람 목소리 음원 아님).
// 🔊 누름: 자동넘김이 꺼져 있으면 함께 시작(화면 중간 조금 위 절부터), 켜져 있으면 그 자리부터 소리만 붙음. 다시 누르면 소리만 끔.
// 자동넘김을 끄거나 화면을 만지면 둘 다 멈춤. 스크롤은 목소리를 따라감(raChapter). 다음 장도 이어 읽음. 한/Eng면 흐리게.
// 길게 누르기: 🔊 = 목소리·빠르기 창(openTtsSet), 자동넘김 = 읽는 빠르기 창(openRaSpeed).
const TTS_RATE=.83;   // 목소리 1배 = 폰 빠르기 .83(2026-12-20 제이쌤: 폰 기본은 자동넘김보다 약 1.2배 빠름 → 1÷1.2)
const SPD_MIN=.5,SPD_MAX=2;
const ttsSkip=t=>{t=String(t||"").trim();return !t||/^\(.*\)$/.test(t)};
// 언어 번호 앞부분이 꼭 ko/en인 것만(2026-12-20: startsWith("ko")라 코카니어 "kok-IN"까지 들어왔어요). 이름이 같은 목소리는 하나만
const ttsVoices=lang=>{const want=lang==="en"?"en":"ko",seen=new Set();
  return ("speechSynthesis" in window?speechSynthesis.getVoices():[]).filter(x=>x.lang.replace("_","-").toLowerCase().split("-")[0]===want&&!seen.has(x.name)&&seen.add(x.name))};
function ttsUtter(text,lang){
  const u=new SpeechSynthesisUtterance(String(text).trim());
  u.lang=lang==="en"?"en-US":"ko-KR";u.rate=TTS_RATE*(st.ttsSpd||1);u.pitch=st.ttsPitch||1;   // 높낮이(2026-12-20): 폰 설정의 '목소리 톤'은 브라우저가 안 따라서 앱에서
  const name=lang==="en"?st.ttsVe:st.ttsVk,v=name&&ttsVoices(lang).find(x=>x.name===name);if(v)u.voice=v;
  return u;
}
// 목소리 엔진(2026-12-20, 읽기 화면·카드 같이): 한 번에 한 절. 끝나면 ttsNow.done(걸린 초) — 읽는 도중 done을 바꿔 끼우면
// 다른 화면이 이어받아요(읽기 화면 → 카드 → 읽기 화면, 소리가 끊기지 않게)
let ttsNow=null;   // {lang,b,c,v,done,fail}
let ttsRatio=1/(st.ttsSpd||1);   // 목소리 걸린 시간 ÷ 1배 읽는 시간(autoSecsBase)
function ttsPlay(lang,b,c,v,done,fail){
  ttsStop();
  const u=ttsUtter(verse(lang,b,c,v),lang),me={lang,b,c,v,done,fail};let t0=null;ttsNow=me;
  u.onstart=()=>{t0=performance.now()};
  u.onend=()=>{if(ttsNow!==me)return;ttsNow=null;me.done?.(t0===null?null:(performance.now()-t0)/1000)};
  u.onerror=e=>{if(ttsNow!==me||e.error==="interrupted"||e.error==="canceled")return;ttsNow=null;me.fail?.(e.error)};
  try{speechSynthesis.speak(u)}catch{ttsNow=null;fail?.("speak")}
  return me;
}
function ttsStop(){ttsNow=null;try{speechSynthesis.cancel()}catch{}}
const ttsLearn=(d,base)=>{if(d!=null&&base>0)ttsRatio=Math.min(3,Math.max(.33,ttsRatio*.6+.4*d/base))};
const ttsFailToast=e=>toast("읽어 주기가 안 돼요("+e+") — 폰 설정의 '텍스트 음성 변환'을 확인해 주세요");
$("#read-tts").onclick=()=>{
  if(!("speechSynthesis" in window)){toast("이 브라우저는 읽어 주기를 못 해요");return}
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
  btn.addEventListener("pointermove",e=>{if(Math.hypot(e.clientX-x0,e.clientY-y0)>10)cancel()});
  btn.addEventListener("contextmenu",e=>e.preventDefault());
  btn.addEventListener("click",e=>{if(btn._held){btn._held=false;e.stopImmediatePropagation();e.preventDefault()}},true);
}
// 빠르기 줄: [−] 1.0배 [+] — 0.1배씩, 0.5~2배
function speedRow(key,onChange){
  const val=el("b",{className:"spd-val"}),show=()=>{val.textContent=(st[key]||1).toFixed(1)+"배"};
  const set=x=>{st[key]=Math.round(Math.min(SPD_MAX,Math.max(SPD_MIN,x))*10)/10;stash("pos",st);show();onChange?.()};
  const b=(txt,d,label)=>{const x=el("button",{type:"button",className:"spd-btn",textContent:txt,onclick:()=>set((st[key]||1)+d)});x.setAttribute("aria-label",label);return x};
  show();
  return {row:el("div",{className:"spd-row"},b("−",-.1,"0.1배 느리게"),val,b("+",.1,"0.1배 빠르게")),reset:el("button",{type:"button",className:"spd-reset",textContent:"기본(1배)으로",onclick:()=>set(1)})};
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
  p.style.setProperty("--ra-top",Math.round((btn&&cardV!==null?btn.getBoundingClientRect().bottom+8:$("header").getBoundingClientRect().bottom+6))+"px");p.classList.add("ra-top");$("#pop-backdrop").classList.add("lite");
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
  const ap=raApply(["ttsSpd","ttsPitch",key],startVoice);
  const list=el("div",{className:"voice-list"});
  const playing=()=>(raOn&&raVoice)||(autoOn&&autoVoice);
  const sample=el("button",{type:"button",className:"spd-reset",textContent:"▶ 미리 듣기",onclick:()=>{
    if(playing()){toast("읽는 중이에요 — 바꾼 것은 다음 절부터 들려요");return}
    try{speechSynthesis.cancel();speechSynthesis.speak(ttsUtter(lang==="en"?"In the beginning God created the heavens and the earth.":"태초에 하나님이 천지를 창조하시니라",lang))}catch{}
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
  if("speechSynthesis" in window&&!ttsVoices(lang).length)speechSynthesis.addEventListener("voiceschanged",draw,{once:true});
  const {row,reset}=speedRow("ttsSpd",ap.mark);
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading ra-hd"},$("#read-tts svg").cloneNode(true),lang==="en"?"읽어 주기 (영어)":"읽어 주기"),ap.btn,xBox(closePop)),
    row,el("div",{className:"spd-btns"},reset,sample),   // 자주 바꾸는 빠르기를 위에 — 자동넘김 창과 같은 자리(2026-12-20 제이쌤)
    el("b",{className:"spd-hd",textContent:"목소리 높낮이"}),pitchRow(ap.mark),
    el("b",{className:"spd-hd",textContent:"목소리"}),list);
  raPopTop(btn);ap.guard();
}
// 자동넘김 버튼 길게 누르기(2026-12-22 제이쌤): 🔊 읽어 주기 중이면 빠르기가 목소리를 따르니 읽어 주기 창, 아니면(둘 다 꺼짐·자동넘김만) 자동넘김 속도 창
holdPress($("#read-auto"),()=>raOn&&raVoice?openTtsSet():openRaSpeed());
holdPress($("#read-tts"),()=>openTtsSet());
