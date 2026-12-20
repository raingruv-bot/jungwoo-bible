/* 정우의 성경 — js/readauto.js : 읽기 화면 [한글|Eng] 버튼 + 자동넘김(2026-12-19 제이쌤)
   [한글|Eng]는 한 버튼처럼 붙어 있지만 양쪽이 따로 눌려요. 둘 다 켜면 한/Eng 보기.
   켜진 쪽이 하나뿐일 때 그쪽을 또 누르면 반대쪽으로 바뀜(둘 다 꺼지는 일은 없음).
   자동넘김(A 화살표 버튼, 한/Eng 보기에선 흐리게·못 누름):
   - 빠르기는 카드 자동읽기와 같은 숫자(js/cards.js AUTO_READ: 한 절 = 1.5초 + 글자 수 × 한글 .19 / 영어 .06초, 최소 4초).
   - 처음 보이는 절부터 읽는다고 보고, 읽는 자리가 화면 가운데에 닿으면(화면 반쯤 읽었을 때) 천천히 스크롤 시작 → 그 뒤로는 읽는 자리가 가운데에 머물게.
   - 장 끝까지 읽으면 2초(AUTO_READ.hold) 멈췄다가 [다음 장으로 ›]가 저절로 눌리며 넘김 효과와 함께 다음 장 → 이어서 계속.
   - 화면을 만지거나(스크롤·버튼 등) 키를 누르면 멈춤. 다시 누르면 지금 보이는 자리부터. */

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
let ttsKey=null,ttsRun=0;   // 이 장 읽어 주기(맨 아래)
// render마다 불러요: 언어 버튼 켜짐, 자동넘김 버튼 모양
function paintLang(){
  if(ttsKey&&ttsKey!==ttsNow())ttsStop();   // 화면을 그릴 때마다: 장·언어·탭이 바뀌었으면 읽어 주기 멈춤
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
function raStart(){
  if(st.mode==="both"||tab!=="read"||raOn)return;
  raOn=true;raSpinT0=document.timeline.currentTime;
  sel.clear();refresh();paintBar();   // 고른 구절 막대가 글을 가리지 않게
  paintLang();autoWake(true);raChapter(false);
}
function raStop(){
  if(!raOn)return;
  raOn=false;raRun++;paintLang();autoWake(false);
}
// 한 장 읽기. fromTop = 다음 장으로 막 넘어옴(장 제목 1초 보고 첫 절부터), 아니면 지금 보이는 첫 절부터
const RA_TITLE=1,RA_CREEP=6,RA_WAIT_AT=1/3;   // RA_CREEP = 처음 아주 천천히 내려가는 빠르기(px/초), RA_WAIT_AT = 처음 기다림이 끝나는 화면 높이(헤더 밑~아래 탭 위 중 위에서 1/3)
function raChapter(fromTop){
  const id=++raRun,rows=$$("#main .v"),n=rows.length,lang=st.mode,{b,c}=st;
  if(!n){raStop();return}
  const secs=rows.map((r,v)=>autoSecs(verse(lang,b,c,v),lang)),T=[0];
  for(const s of secs)T.push(T[T.length-1]+s);
  const view=()=>{const top=$("header").getBoundingClientRect().bottom,bot=$("nav").getBoundingClientRect().top;return {top,bot}};
  // 시작 절 = 절 번호(빨간 숫자)가 헤더 밑에 온전히 보이는 절 중 맨 위(2026-12-19 제이쌤)
  let s=0;
  if(!fromTop){s=rows.findIndex(r=>r.querySelector(".n").getBoundingClientRect().top>=view().top);if(s<0)s=n-1}
  // 처음 기다림 = 시작 절을 절반 읽는 시간. 그동안은 아주 천천히(RA_CREEP) 내려가고, 그 뒤로는 읽는 빠르기로
  const wait=T[s]+secs[s]/2;
  let t=fromTop?-RA_TITLE:T[s],last=null,y=scrollY,doneAt=null,anchor=null;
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
      y=align.from+(align.to-align.from)*e;window.scrollTo(0,y);
      if(p>=1){align=null;last=now}
      requestAnimationFrame(frame);return;
    }
    const dt=last===null?0:Math.min(.1,(now-last)/1000);last=now;t+=dt;   // 다른 앱에 갔다 와도 0.1초 넘게 건너뛰지 않음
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
    if(Math.abs(y-scrollY)>=.5)window.scrollTo(0,y);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
async function raPressNext(id){
  if(!nextPlace(1)){raStop();toast("마지막 장이에요");return}
  const nx=$("#main .next-ch");
  if(nx){nx.classList.add("auto-press");await new Promise(r=>setTimeout(r,200));nx.classList.remove("auto-press")}   // 버튼이 눌리는 모습
  if(id!==raRun||!raOn)return;
  await step(1);   // 화면 설정의 넘김 효과(밀기/겹쳐 덮기) 그대로
  if(id!==raRun||!raOn)return;
  raChapter(true);
}
// 화면을 만지거나 키를 누르면 멈춤(자동넘김 버튼 자신은 빼고)
const raInterrupt=e=>{if(raOn&&!e.target?.closest?.("#read-auto"))raStop()};
addEventListener("pointerdown",raInterrupt,true);
addEventListener("wheel",raInterrupt,{capture:true,passive:true});
addEventListener("keydown",raInterrupt,true);

// ── (2026-12-20 시험) 이 장 읽어 주기: 폰에 들어 있는 음성(speechSynthesis, 사람 목소리 음원 아님) ──
// 장 처음부터 한 절씩 읽음. 다시 누르면 멈춤. 장·책·언어·탭이 바뀌거나 카드를 열면 멈춤. 한/Eng면 한글로 읽음.
const ttsNow=()=>`${tab}|${st.b}|${st.c}|${st.mode==="en"?"en":"ko"}`;
function ttsStop(){
  ttsKey=null;ttsRun++;try{speechSynthesis.cancel()}catch{}
  const b=$("#read-tts");if(b){b.classList.remove("run");b.setAttribute("aria-pressed","false")}
}
function ttsStart(){
  if(!("speechSynthesis" in window)){toast("이 브라우저는 읽어 주기를 못 해요");return}
  if(tab!=="read")return;
  const lang=st.mode==="en"?"en":"ko",{b,c}=st,n=$$("#main .v").length;if(!n)return;
  const id=++ttsRun;ttsKey=ttsNow();
  const btn=$("#read-tts");btn.classList.add("run");btn.setAttribute("aria-pressed","true");
  const code=lang==="en"?"en-US":"ko-KR",voice=speechSynthesis.getVoices().find(x=>x.lang.replace("_","-").startsWith(code.slice(0,2)));
  speechSynthesis.cancel();
  const say=v=>{
    if(id!==ttsRun)return;
    if(v>=n||$("#cards")&&!$("#cards").hidden){ttsStop();return}
    const t=verse(lang,b,c,v).trim();
    if(!t||/^\(.*\)$/.test(t)){say(v+1);return}   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 건너뜀
    const u=new SpeechSynthesisUtterance(t);u.lang=code;if(voice)u.voice=voice;u.rate=1;
    u.onend=()=>say(v+1);u.onerror=e=>{if(id===ttsRun&&e.error!=="interrupted"&&e.error!=="canceled"){ttsStop();toast("읽어 주기가 안 돼요("+e.error+") — 폰 설정의 '텍스트 음성 변환'을 확인해 주세요")}};
    speechSynthesis.speak(u);
  };
  say(0);
}
$("#read-tts").onclick=()=>{ttsKey?ttsStop():ttsStart()};
