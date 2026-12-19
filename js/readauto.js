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

let raOn=false,raRun=0,raSpinT0=0;
// render마다 불러요: 언어 버튼 켜짐, 자동넘김 버튼 모양
function paintLang(){
  $$("[data-lang]").forEach(x=>{const on=x.dataset.lang==="ko"?st.mode!=="en":st.mode!=="ko";x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});
  $(".lang-split")?.classList.toggle("both",st.mode==="both");   // 둘 다 켜짐: 가운데 이음매 빛 자르기(css/base.css)
  const btn=$("#read-auto");if(!btn)return;
  if(!btn.firstChild)btn.append(autoIcon());
  btn.disabled=st.mode==="both";
  btn.classList.toggle("run",raOn);btn.setAttribute("aria-pressed",String(raOn));
  const anims=btn.getAnimations({subtree:true});
  if(!raOn){anims.forEach(a=>a.cancel());return}
  if(anims.length||calm.matches)return;
  const spin=btn.querySelector(".ring").animate([{transform:"rotate(0deg)"},{transform:"rotate(360deg)"}],{duration:4800,iterations:Infinity});   // 카드와 같은 빠르기
  spin.startTime=raSpinT0;
  const breath=btn.animate([{translate:"0 0",easing:"ease-in-out"},{translate:"0 -3px",easing:"ease-in-out"},{translate:"0 0"}],{duration:4000,iterations:Infinity});
  breath.startTime=raSpinT0;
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
const RA_TITLE=1;
function raChapter(fromTop){
  const id=++raRun,rows=$$("#main .v"),n=rows.length,lang=st.mode,{b,c}=st;
  if(!n){raStop();return}
  const secs=rows.map((r,v)=>autoSecs(verse(lang,b,c,v),lang)),T=[0];
  for(const s of secs)T.push(T[T.length-1]+s);
  const view=()=>{const top=$("header").getBoundingClientRect().bottom,bot=$("nav").getBoundingClientRect().top;return {top,mid:(top+bot)/2}};
  let s=0;
  if(!fromTop){s=rows.findIndex(r=>r.getBoundingClientRect().bottom>view().top+24);if(s<0)s=n-1}
  let t=fromTop?-RA_TITLE:T[s],last=null,y=scrollY,doneAt=null;
  const frame=now=>{
    if(id!==raRun||!raOn)return;
    if(tab!=="read"||st.b!==b||st.c!==c||st.mode!==lang){raStop();return}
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
    const max=document.documentElement.scrollHeight-innerHeight,target=Math.min(max,eye-view().mid);
    if(target>y)y+=(target-y)*Math.min(1,dt/.8);   // 읽는 자리가 가운데를 넘으면 따라 내려감(부드럽게 출발, 위로는 안 감)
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
