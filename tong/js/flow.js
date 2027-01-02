/* 통독모드 — tong/js/flow.js : 통독 흐름(2026-12-23 제이쌤, 시험 페이지 시안/20261223-1530_check.html을 옮김)
   ■ 아래 탭 [LCD 현재 ○○ 중][읽어주기][자동넘김][음성인식] — 읽어주기·음성인식은 자동넘김에 종속(켜면 자동넘김도 켜짐)
   ■ 수동넘김: 줄·체크 동그라미 없음. 장 끝까지 내리면 '아멘' 알약이 또렷해짐 → 밀어서만 다음 장
   ■ 자동넘김·읽어주기: 장 시작 → 금빛 줄이 헤더 밑에서 내려와 첫 절을 읽는 빠르기로 체크 동그라미 높이에 닿음 →
     동그라미가 진해지며 체크가 깜빡 → 눌러야 다음 절(읽었다는 인지). 그 뒤엔 줄은 제자리, 구절이 올라와 끝줄이 줄에 닿음.
     체크 꺾쇠는 절 처음엔 안 보이고 끝으로 갈수록 또렷(진하기 = 읽은 비율^1.6)
   ■ 미리 준비(2026-12-23 제이쌤): 절의 마지막 줄을 2/3쯤(TF.early) 읽었을 때 체크 동그라미가 깜빡이며 눌러짐, 마지막 절이면 아멘 알약이 또렷해지며 밀어짐.
     글자·목소리는 끝까지 그대로 가고, 누르거나 밀면 기다리지 않고 바로 다음으로
   ■ 읽어주기: 장이 시작될 때 제목 한 번("데살로니가전서, 제 삼장.") → 0.6초 쉬고 → 첫 절(2026-12-23 제이쌤). 장 중간에서 켜면 제목 없이 그 절부터
   ■ 마지막 절은 체크 없이: 다 읽으면 줄은 제자리, 아멘 알약의 세로 가운데가 줄에 걸릴 때까지 스크롤 → 밀어서 마무리
   ■ 음성인식(2026-12-29): 읽는 소리를 듣고(js/voice.js '듣기') 어디까지 읽었는지 맞춰(js/voice-follow.js) 그만큼 스크롤 → 다 읽으면 저절로 체크.
     글로우 줄 = 읽을 절 첫 줄의 밑줄("여기부터", 2026-12-30) · 건너뛴 절은 초록 없이 넘어감 · 못 알아들으면 언제든 동그라미를 눌러 체크 · 마지막 절 뒤 '아멘'이라고 말하면 = 알약을 민 것(tfAmenSaid)
     10초 말이 없으면 대기(마이크는 켠 채 버튼만 깜빡, 다시 읽으면 바로 이어짐) → 1분 30초가 되거나 화면이 꺼지면 종료(자동넘김도) + 만질 때까지 안내
     → 그 자리에서 [음성인식]을 누르면 읽던 데부터 이어서(2026-12-29 제이쌤)
   ■ 체크 동그라미 1초 꾹 → 위아래로 옮기기(위 메뉴 밑 두 줄 ~ 아래 탭 위 두 줄), 놓으면 저장(st.tfChkY → tong:pos)
     읽는 중·스크롤 중에 누르면 = 옮기려는 것 → 그 자리에서 잠깐 멈춤(자동넘김 버튼 깜빡) · 옮기는 동안 글자가 줄을 따라옴 · 놓으면 멈춘 자리부터 이어서
   ■ 체크 기다림(동그라미 깜빡) 동안엔 자동넘김 버튼도 같이 깜빡
   ■ 화면을 손으로 밀면(스크롤) 수동넘김. 짧게 누르기는 아무 일 없음, 길게 누르기 = 형광펜 숨은 창(자동은 그대로 계속)
   ■ 설정 = 위 손잡이 바를 끌어 내리는 설정창(js/setpanel.js), 진행 = 왼쪽 위 구슬(js/orb.js, tong/js/plan.js) — 2026-12-26
   바꿔 볼 숫자는 TF·TF_ZAP */
const TF={earGo:550,earSoft:2.4,dropMs:1400,endMs:1300,hold:1000,lines:2,lineH:35,mid:.4,early:2/3,titleGap:600};   // mid = 체크 동그라미 처음 자리(헤더 밑 ~ 아래 탭 위 사이 40%), early = 마지막 줄을 이만큼 읽으면 체크·아멘 준비, earSoft = 음성인식 스크롤이 읽은 자리를 따라가는 빠르기(크면 빠릿, 작으면 느긋)
const TF_ZAP={min:900,max:3000,len:[45,130],amp:4.5};   // 번개: 다음 번개까지(ms), 길이(px), 위아래 흔들림(px)
var flowOn=false;   // 자동넘김 계열이 켜져 있나(화면 꺼짐 막기 — tong/js/cards.js autoWake가 봐요)

const TF_IC={
  auto:'<g><path d="M4.8 9.2A7.6 7.6 0 0 1 18.4 7.2"/><path d="M18.8 3.9v3.6h-3.6"/><path d="M19.2 14.8a7.6 7.6 0 0 1-13.6 2"/><path d="M5.2 20.1v-3.6h3.6"/></g><text x="12" y="15.3" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor" stroke="none">A</text>',
  tts:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  ear:c=>`<path d="M11.3 8.7a5.6 5.6 0 0 1 11.2 0c0 3.2-1.7 4.6-3 5.8-1.2 1.1-1.7 2-1.8 3.6a3.3 3.3 0 0 1-6.1 1.6"/><path d="M19.7 10.2a2.9 2.9 0 0 0-5.5-1.2c-.4 1.4.3 2.4 1.3 3 .8.5 1 1.2.9 2.2"/><path stroke-width="1" style="stroke:${c}" d="M.8 13.2h2.4l.8-2.6 1.1 5.8 1.3-9.6 1.2 7.8.8-1.4h3.6"/>`,
  hand:'<path d="M9 11.5V5.2a1.6 1.6 0 0 1 3.2 0v5.3"/><path d="M12.2 9.6a1.6 1.6 0 0 1 3.2 0v1.2"/><path d="M15.4 10.2a1.6 1.6 0 0 1 3.2 0v4.3a6 6 0 0 1-6 6h-.8a5.5 5.5 0 0 1-4.4-2.2l-2.6-3.6a1.5 1.5 0 0 1 2.3-1.9L9 14.6"/>'
};
const tfIc=(p,s)=>`<svg class="tf-ic" viewBox="0 0 24 24" style="width:${s}px;height:${s}px" aria-hidden="true">${p}</svg>`;
const TF_MODES={man:["수동넘김 중","#e6e0d0",TF_IC.hand],auto:["자동넘김 중","#f5de9a",TF_IC.auto],tts:["읽어주기 중","#f5de9a",TF_IC.tts],ear:["음성인식 중","#8fe0d2",TF_IC.ear("#8fe0d2")]};

const tfLine=$("#tf-line"),tfChk=$("#tf-chk"),tfTip=$("#tf-chktip");
/* 상태는 셋으로 나눠 둬요(2026-12-23 다시 짬 — 수동에서 장 끝 알약이 보인 뒤 [읽어주기]를 누르면 '이미 장 끝'으로 착각해 6:1로 보이고 목소리도 안 났음)
   tfMode  = 고른 버튼: man | auto | tts | ear
   tfState = 자동 흐름이 어디까지: idle(멈춤) | drop(장 시작, 줄이 내려옴) | run(한 절 읽는 중) | wait(체크 기다림) | end(알약으로 내려가는 중) | done(줄이 알약에 걸림)
   tfReady = 아멘 알약이 또렷(밀 수 있음) — 수동이든 자동이든 따로 기억
   tfCan   = 아직 읽는 중(drop·run)이지만 체크를 눌러도 됨(마지막 줄 2/3부터)
   tfGen   = 흐름 번호: 모드·장이 바뀌거나 멈출 때마다 +1 → 예전 흐름의 늦은 신호(타이머·목소리 끝·스크롤 끝)가 끼어들지 못하게 */
let tfMode="man",tfState="idle",tfReady=false,tfCan=false,tfGen=0,tfCur=0,tfKey="",tfAnim=0,tfWaitT=0,tfLineY=0,tfCY=0,tfVoice=null;
const tfDone=new Set();   // 이 장에서 정말로 읽은(체크했거나 끝까지 읽어 준) 절 = 초록 숫자. 스크롤로 지나가기만 한 절은 안 넣음(2026-12-26)
const tfMarkDone=v=>{tfDone.add(v);tfRows()[v]?.classList.add("tf-done")};
const tfRows=()=>$$("#main .v");
const tfAmenEl=()=>$("#main .tf-amen");
const tfHB=()=>$("header").getBoundingClientRect().bottom;
const tfNavTop=()=>$("nav").getBoundingClientRect().top;
const tfEnd=row=>([...row.querySelectorAll("p")].pop()||row).getBoundingClientRect().bottom-3;   // 절 끝줄 밑(글자 바로 아래)
// 체크를 기다리는 자리 = 이 절과 다음 절의 한가운데(2026-12-28 제이쌤 — 예전엔 윗절 끝줄에 붙어 있었음). 메모가 있으면 메모 밑. 마지막 절은 끝줄 밑
const tfRest=row=>{const r=row.getBoundingClientRect(),nx=tfRows()[tfRows().indexOf(row)+1];return nx?(r.bottom+nx.getBoundingClientRect().top)/2:tfEnd(row)};
const tfSetLine=y=>{tfLineY=y;tfLine.style.transform=`translateY(${y}px)`;tongSoon()};   // 구슬 띠도 줄을 따라
const tfEase=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
const tfV=v=>tongSpan()[0]+v;   // v번째 줄의 진짜 절(0부터) — 장의 일부만 읽는 조각이면 첫 줄이 1절이 아님(2026-12-31)
const tfText=v=>verse(st.ver,st.b,st.c,tfV(v));
const tfSecs=v=>autoSecsBase(tfText(v),st.ver)*ttsRatioNow();   // 자동넘김도 읽어주기 목소리 빠르기 그대로(2026-12-24 제이쌤 — 바꿀 때 덜 버벅이게). 처음엔 1 ÷ 읽는 속도   // 한 절 읽는 시간 = 성경읽기·카드 자동읽기와 같은 숫자(AUTO_READ ÷ 읽는 속도)
const tfTp=k=>tfChk.style.setProperty("--tp",Math.pow(Math.max(0,Math.min(1,k)),1.6).toFixed(3));   // 체크 꺾쇠 진하기
/* 잠깐 멈춤(체크 동그라미를 누르는 동안): 흐름 시계 tfClock이 멈추고, 움직임(tfTween)은 그 자리에서 기다림
   tfOff = 멈춘 동안 동그라미를 옮겨서 글자를 따라 움직인 만큼(스크롤 px) — 움직임이 다시 갈 때 이만큼 더해서 이어 감 */
let tfPop=false;   // 체크하고 다음 절로 넘어가는 0.45초
let tfVoiceDone=-1;   // 방금 목소리가 끝난 절(줄이 아직 내려오는 중이면 짧게 마무리)
let tfPauseAt=0,tfPausedMs=0,tfOff=0;
const tfClock=()=>(tfPauseAt||performance.now())-tfPausedMs;
const tfScroll=y=>raScroll(y+tfOff);
function tfTween(ms,f,done){const id=++tfAnim,t0=tfClock();tfOff=0;const s=()=>{if(id!==tfAnim)return;if(tfPauseAt){requestAnimationFrame(s);return}const k=Math.min(1,(tfClock()-t0)/ms);f(k);if(k<1)requestAnimationFrame(s);else done&&done()};requestAnimationFrame(s)}
// 한 절 읽는 동안의 움직임. 읽어주기면 실제로 나오는 소리의 위치(ttsPos)를 따라감(2026-12-27) — 화면이 잠깐 멈추거나 소리가 늦게 나와도 안 어긋남
// f(k, p): k = 움직임 0~1(지금 자리에서 끝까지), p = 절을 읽은 만큼 0~1. 소리 위치를 모르면(기기 음성·자동넘김) 예상 시간으로
// (2026-12-28) 늘 부드럽게: 서서히 출발 → 목소리와 차이가 나면 빠르기만 서서히 → 절 끝에서 서서히 섬(js/voice.js softPath·softClock)
// px = 이 절에서 갈 거리. 체크를 미리 눌렀으면 가던 빠르기(tfCarry)를 그대로 이어받아 안 멈춤
let tfVel=0,tfCarry=0;   // 지금 스크롤 빠르기(px/초), 다음 절로 이어 줄 빠르기
// lead = 장 처음에 줄이 내려오던 빠르기(1초에 이 절 길의 몇 배) — 그대로 이어서 출발
function tfReadTween(v,f,done,px=0,lead=0){
  const carry=tfCarry;tfCarry=0;
  if(tfMode==="ear"){tfEarTween(v,f,px,carry);return}   // 음성인식: 시간이 아니라 들은 만큼
  if(tfVoiceDone===v){tfTween(350,k=>f(tfEase(k),k),done);return}   // 아주 짧은 절: 소리가 벌써 끝남
  const me=tfVoice?.v===v?tfVoice:null,D=Math.max(.6,tfDur(v)/1000),len=Math.max(1,tfText(v).length);
  const est=()=>Math.min(.98,me.from/len+(tfClock()-me.t0)/1000/D);   // 소리 위치를 모를 때(기기 음성)
  const u0=me?Math.min(.98,ttsPos()??est())*D:0,h=Math.min(.5,(D-u0)/3),end=Math.max(u0+.05,D-h),path=softPath([[u0,0],[end,1]],h);
  const id=++tfAnim;let t=u0,last=performance.now(),stopped=false,clk=softClock(u0,lead?Math.min(1.2,lead*(end-u0)):carry&&px>1?Math.min(1.5,carry*(end-u0)/px):0);tfOff=0;
  const s=()=>{
    if(id!==tfAnim)return;
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
    if(tfPauseAt||me?.held){stopped=true;requestAnimationFrame(s);return}
    if(stopped){stopped=false;clk=softClock(clk.u)}   // 잠깐 멈췄다 이어 갈 때도 서서히 출발
    let want=1,hold=false;
    if(me&&tfVoice===me){const p=ttsPos(),L=ttsLen();t=(p??est())*D;hold=p!==null&&!L;if(L)want=D/L}
    else t=Math.max(t,Math.min(t+dt,D+1));   // 자동넘김, 또는 소리가 먼저 끝남 → 남은 만큼 마저
    const u=clk.step(t,want,dt,hold);
    if(u>=D-.02){tfVel=0;f(1,1);done&&done();return}
    tfVel=px*clk.rate*(path(u+.05)-path(u-.05))/.1;f(path(u),u/D);
    requestAnimationFrame(s);
  };
  requestAnimationFrame(s);
}
function tfPause(){if(tfPauseAt)return;tfPauseAt=performance.now();tfVoiceHold();tfPaint()}
function tfUnpause(){if(!tfPauseAt)return;tfPausedMs+=performance.now()-tfPauseAt;tfPauseAt=0;tfVoiceGo();tfPaint()}
// 하던 흐름을 모두 멈춤(스크롤·타이머·목소리·깜빡임)
function tfStop(){tfGen++;tfPop=false;tfVel=tfCarry=0;tfCan=false;tfAnim++;clearTimeout(tfWaitT);tfVoiceStop();if(tfPauseAt){tfPausedMs+=performance.now()-tfPauseAt;tfPauseAt=0}tfChk.classList.remove("wait","pop")}
const TF_RUNNING=["drop","run","wait","end","done"];
const tfAt=()=>tfMode!=="man"&&TF_RUNNING.includes(tfState)?Math.min(tfCur,tfRows().length-1)+1:null;   // 구슬 띠(tong/js/plan.js)가 봐요. 수동이면 null

// ── 아래 탭 ──
$("#tf-tts").innerHTML=tfIc(TF_IC.tts,18)+"<b>읽어주기</b>";
$("#tf-auto").innerHTML=tfIc(TF_IC.auto,18)+"<b>자동넘김</b>";
$("#tf-ear").innerHTML=tfIc(TF_IC.ear("#3c72ae"),18)+"<b>음성인식</b>";
function tfPaint(){
  let [t,led,icon]=TF_MODES[tfMode];const lcd=$("#tf-lcd");
  if(tfMode==="ear"&&tfEarIdle)t="음성인식 대기";
  lcd.style.setProperty("--led",led);lcd.querySelector(".i").innerHTML=tfIc(icon,17);lcd.querySelector("b").textContent=t;
  for(const [id,on] of [["tf-auto",tfMode!=="man"],["tf-tts",tfMode==="tts"],["tf-ear",tfMode==="ear"]]){const b=$("#"+id);b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))}
  const run=tfMode!=="man",n=tfRows().length;
  tfChk.classList.toggle("show",run&&["drop","run","wait"].includes(tfState)&&tfCur<n-1);   // 마지막 절엔 체크 동그라미 없음(알약으로 마무리)
  tfLine.classList.toggle("on",run&&tfState!=="idle");
  if(!run||!["end","done"].includes(tfState))tfLine.classList.remove("wide");
  $("#tf-auto").classList.toggle("blink",run&&(tfState==="wait"||tfCan||!!tfPauseAt||tfMode==="ear"&&tfEarIdle));$("#tf-ear").classList.toggle("blink",tfMode==="ear"&&tfEarIdle);   // 체크 기다림·잠깐 멈춤·음성인식 대기 = 자동넘김 버튼도 깜빡

  tongSoon();
}
function tfSetMode(m){
  if(m===tfMode)return;
  if(tfMode==="ear")tfEarEnd();
  const fromMan=tfMode==="man";tfMode=m;tfStop();
  flowOn=m!=="man";autoWake(flowOn);
  if(flowOn&&m!=="ear"){   // 자동넘김을 켜면 AI 엔진을 미리 메모리에 + 읽기 시작할 절부터 1~2절 소리도 미리(읽어주기로 바꿀 때 덜 버벅이게)
    const v=fromMan?tfPick():Math.min(tfCur,tfRows().length-1);
    if(v<0)ttsWarm();else ttsWarm([st.b,st.c,tfV(v)],v===0&&(fromMan||scrollY<4));
  }
  if(m==="man"){tfState="idle";tfPaint();tfManualCheck();return}
  if(m==="ear"&&tfEarKeep&&tfEarKeep.key===tfKey&&Math.abs(scrollY-tfEarKeep.y)<4){   // 저절로 꺼진 그 자리 그대로면: 읽던 데부터 이어서
    tfCur=tfEarKeep.cur;tfState=tfEarKeep.s;tfEarKeep=null;tfResume(false,true);tfEarOpen();return;
  }
  tfEarForget();
  tfResume(fromMan);   // 수동에서 켜든, 자동↔읽어주기↔음성인식으로 바꾸든: 지금 화면 자리에서 다시
  if(m==="ear"){tfEarFrom(["end","done"].includes(tfState)?tfRows().length:tfCur);tfEarOpen()}
}
$("#tf-auto").onclick=()=>tfSetMode(tfMode==="man"?"auto":"man");
$("#tf-tts").onclick=()=>{if(tfMode!=="tts"&&!ttsReady()){toast("이 브라우저는 읽어 주기를 못 해요");return}tfSetMode(tfMode==="tts"?"man":"tts")};   // 켜진 버튼을 다시 누르면 자동넘김까지 함께 꺼짐(2026-12-29 제이쌤)
$("#tf-ear").onclick=()=>{
  if(tfMode==="ear"){tfSetMode("man");return}   // 자동넘김까지 함께 꺼짐
  if(!listenReady()){toast("이 브라우저는 목소리를 못 알아들어요. 크롬에서 열어 주세요",4000);return}
  if(st.tfEarHint===2){tfSetMode("ear");return}
  const d=aiDlg("음성인식",null);   // 처음 한 번: 소리가 어디로 가는지 알리고 시작
  d.set(el("p",{textContent:"소리 내어 읽으면 알아듣고 따라가요. 다 읽은 절은 저절로 체크되고, 장 끝에서 “아멘” 하면 다음 장으로 넘어가요."}),
    el("p",{className:"ai-why",textContent:"읽는 소리는 구글 음성인식으로 보내져 글로 바뀌어요. 인터넷이 필요하고, 별성경은 소리를 저장하지 않아요."}),
    aiBtns(["시작하기",()=>{d.close();st.tfEarHint=2;stash("pos",st);tfSetMode("ear")},true]));
};

// ── 음성인식: 듣기(js/voice.js) → 맞추기(js/voice-follow.js) → 여기서 화면을 움직임 ──
let tfEarIdle=false,tfEarAmen=false,tfEarKeep=null;   // 대기 중(말이 없음, 마이크는 켜짐) · 알약이 또렷해지기 전에 들은 '아멘' · 저절로 꺼졌을 때 읽던 자리 {key,y,cur,s}
const tfEarV=()=>tfMode==="ear"?vfInfo()?.v??0:0;   // 맞추기가 알아낸 '지금 읽는 절'
function tfEarAt(v){const i=vfInfo();if(!i||i.v<v)return 0;if(i.v>v)return 1;return Math.max(0,Math.min(1,(i.pos-i.at[v])/Math.max(1,i.at[v+1]-i.at[v])))}   // v절을 읽은 만큼 0~1
function tfEarFrom(v){   // 이 장 v절부터 맞추기 시작(장이 바뀌어도 마이크는 그대로 — '띵' 소리가 안 나게)
  const soon=()=>queueMicrotask(tfEarMove);tfEarAmen=false;
  vfStart(tfRows().map((_,i)=>tfText(i)||""),{onVerseDone:v=>{tfMarkDone(v);soon()},onSkip:soon,onAmen:()=>{tfEarAmen=true;tfEarAmenGo()}},v,langOf(st.ver));
  tfHeard(true);
}
/* 알아들은 글자 = 초록(2026-12-29 제이쌤, 시험 페이지처럼). 본문을 안 건드리고 색만 덧입힘(CSS Custom Highlight, 색은 tong/css/flow.css ::highlight(tf-heard))
   → 형광펜·메모·줄바꿈은 그대로. 절마다 맞은 글자 수가 달라졌을 때만 다시 칠함. fresh = 처음부터(장이 바뀜·화면을 다시 그림) */
const tfHL=self.Highlight&&CSS.highlights?new Highlight():null;if(tfHL)CSS.highlights.set("tf-heard",tfHL);
let tfHLv=[];   // 절마다 {n:칠한 글자 수, r:[칠한 구간], ch:[[[글자 칸, 처음],[글자 칸, 끝]]…]}
function tfHeard(fresh=false){
  if(!tfHL)return;if(fresh){tfHL.clear();tfHLv=[]}
  const i=vfInfo();if(!i)return;
  tfRows().forEach((row,v)=>{
    const a=i.at[v],b=i.at[v+1];let n=0;for(let k=a;k<b;k++)n+=i.hit[k];
    const o=tfHLv[v]||(tfHLv[v]={n:0,r:[],ch:null});if(n===o.n)return;
    if(!o.ch){   // 맞추기와 똑같이 나눈 칸(vfUnits: 한글 한 글자·영어 한 낱말·일본어 한 글자)이 화면 글의 어디인지
      const w=document.createTreeWalker(tfP(row),NodeFilter.SHOW_TEXT),T=[];let s="";
      for(let t;t=w.nextNode();)if(!t.parentElement.closest("button,.n")){T.push([t,s.length]);s+=t.data}
      const at=(k,end)=>{let q=T.length-1;while(q>0&&(end?T[q][1]>=k:T[q][1]>k))q--;return [T[q][0],k-T[q][1]]};
      o.ch=vfUnits(s,langOf(st.ver)).map(x=>[at(x.i),at(x.j,true)]);
    }
    if(o.ch.length!==b-a)return;   // 화면 글과 맞추기 글이 다르면 안 칠함
    o.n=n;for(const r of o.r)tfHL.delete(r);o.r=[];
    for(let k=a;k<b;k++){if(!i.hit[k])continue;let e=k;while(e+1<b&&i.hit[e+1])e++;   // 이어진 글자는 한 구간으로
      const r=new Range();r.setStart(...o.ch[k-a][0]);r.setEnd(...o.ch[e-a][1]);tfHL.add(r);o.r.push(r);k=e}
  });
}
function tfEarOpen(){
  tfEarIdle=false;
  const WHY={mic:"마이크를 쓸 수 없어요. 크롬 주소창 왼쪽 설정에서 마이크를 허용해 주세요",nomic:"마이크를 찾지 못했어요",net:"인터넷이 끊겨서 음성인식을 멈췄어요",no:"지금은 음성인식을 쓸 수 없어요"};
  listenStart(langOf(st.ver),{
    text:(t,fin,alts,ses)=>{vfFeed(t,fin,alts,ses);tfHeard()},
    idle:x=>{tfEarIdle=x;if(tfMode==="ear")tfPaint()},
    state:(s,why)=>{if(s==="멈춤"&&tfMode==="ear")tfEarQuit(why)},
    error:why=>{if(tfMode!=="ear")return;tfSetMode("auto");toast((WHY[why]||WHY.no)+" — 자동넘김으로 바꿨어요",5000)}});
}
function tfEarEnd(){listenStop();tfEarIdle=tfEarAmen=false;if(!tfEarKeep){vfStop();tfHeard(true)}}
function tfEarForget(){if(!tfEarKeep)return;tfEarKeep=null;vfStop();tfHeard(true)}
// 오래 조용하거나 화면이 꺼져서 저절로 끝남: 초록 글자와 읽던 자리는 남겨 두고, 안내는 화면을 만질 때까지
function tfEarQuit(why){
  tfEarKeep={key:tfKey,y:scrollY,cur:tfCur,s:tfState};tfSetMode("man");
  $("#tf-note")?.remove();
  const n=el("div",{id:"tf-note",textContent:(why==="hidden"?"화면이 꺼지거나 가려져":"음성이 인지되지 않아")+" 음성인식을 종료했어요.\n다시 음성인식을 누르시면 시작해요."});
  n.setAttribute("role","status");document.body.append(n);
  addEventListener("pointerdown",()=>{n.classList.add("out");setTimeout(()=>n.remove(),500)},{once:true,capture:true});   // 만지면 0.5초 동안 스르르
}
// 맞추기가 다음 절로 넘어갔으면 화면도(체크 동그라미를 누르고 있거나 넘어가는 중이면 그 일이 끝난 뒤)
function tfEarMove(){
  const v=tfEarV();if(tfMode!=="ear"||v<=tfCur||tfPauseAt||tfPop||!["drop","run","wait"].includes(tfState))return;
  if(tfCur>=tfRows().length-1){tfStop();tfToAmen()}else tfCheck(true);
}
// '아멘': 알약이 또렷하면 손잡이가 저절로 밀리고 다음 장
function tfEarAmenGo(){
  const am=tfAmenEl();if(!tfEarAmen||!tfReady||tfMode!=="ear"||!am)return;
  tfEarAmen=false;const g=tfGen,knob=am.querySelector(".knob"),x=am.clientWidth-knob.offsetWidth-6;
  knob.style.transition="translate .35s";knob.style.translate=x+"px";am.querySelector(".fill").style.width=(x+40)+"px";
  setTimeout(()=>{if(g===tfGen)tfAmenSaid()},400);
}
/* 음성인식의 글로우 줄 = "여기부터 읽으세요" 밑줄(2026-12-30 제이쌤): 시작할 때도, 체크된 뒤에도 읽을 절의 첫 줄 바로 밑에 와서 기다림.
   읽기 시작하면 들은 만큼 글자를 따라 내려가 절 끝에서 동그라미 높이에 닿음. 옮겨 가는 시간은 TF.earGo */
const tfUnder=row=>{const p=tfP(row);return p.getBoundingClientRect().top+tfLH(row)/2+parseFloat(getComputedStyle(p).fontSize)*.5+3};   // 첫 줄 글자 바로 밑
function tfEarLine(v){   // v절을 지금까지 읽은 만큼의 줄 자리(하나도 안 읽었으면 첫 줄 밑줄)
  const row=tfRows()[v],a=tfUnder(row);return Math.max(tfHB()+10,Math.min(tfNavTop()-10,a+(tfRest(row)-a)*Math.min(.95,tfEarAt(v))));
}
// 줄이 v절 첫 줄 밑으로: 앞 절 끝이 아직 동그라미보다 아래면 그만큼 화면도 올리고, 첫 줄이 늘 위 메뉴와 아래 탭 사이에 보이게
function tfEarGo(v,v0,done){
  const rows=tfRows(),row=rows[v],y0=tfLineY,s0=scrollY,u=tfUnder(row),hi=tfHB()+tfLH(row)+6;
  let d=v?Math.max(0,tfRest(rows[v-1])-tfCY):0;
  if(u-d>tfNavTop()-14)d=u-tfNavTop()+14;if(u-d<hi)d=u-hi;
  const ease=v0>20&&d>0?k=>k*(2-k):tfEase;   // 화면이 가던 중이면 그대로 이어서 서서히 섬
  tfTween(TF.earGo,k=>{const e=ease(k);tfSetLine(y0+(u-d-y0)*e-tfOff);tfScroll(s0+d*e)},done);
}
// 읽은 만큼 움직임: 들은 글은 한 번에 몇 낱말씩 띄엄띄엄 오니까 서서히 따라감(뒤로는 안 감). 넘어가기는 tfEarMove가
function tfEarTween(v,f,px,carry){
  const id=++tfAnim,p0=Math.min(.95,tfEarAt(v)),w=TF.earSoft;let x=0,vel=carry&&px>1?Math.min(1,carry/px):0,last=performance.now();tfOff=0;
  const s=()=>{   // 새로 들릴 때까지 줄은 그 자리(= 첫 줄 밑줄)에 그대로
    if(id!==tfAnim)return;
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
    if(!tfPauseAt){
      const goal=Math.max(0,(tfEarAt(v)-p0)/(1-p0));
      vel=Math.max(0,vel+(w*w*(goal-x)-2*w*vel)*dt);x=Math.min(1,x+vel*dt);
      tfVel=px*vel;f(x,p0+x*(1-p0));
    }
    requestAnimationFrame(s);
  };
  requestAnimationFrame(s);tfEarMove();   // 벌써 다음 절을 읽는 중이면 바로
}

/* 어디서부터 읽나(2026-12-25 제이쌤)
   · 수동넘김에서 켬 = 첫 줄이 화면에 보이는 절 중 맨 위 절부터(1절이면 장 처음 = 읽어주기는 장 제목부터).
     긴 절이 화면을 다 덮어 첫 줄이 하나도 안 보이면 = 그 절 첫 줄로 올라가서 처음부터. 모두 지나갔으면 알약으로
   · 자동넘김·읽어주기·음성인식끼리 바꿈 = 읽던 절 그대로(읽어주기로 바꾸면 그 절을 처음부터 소리 내어)
   · 같은 장을 다시 그림(again, 글자 크기 등) = 읽던 절 이어서, 제목은 또 안 읽음 */
const tfP=row=>row.querySelector("p")||row;   // 기준역본 글
const tfLH=row=>parseFloat(getComputedStyle(tfP(row)).lineHeight)||30;
function tfPick(){   // 수동에서 켤 때 시작할 절(없으면 -1 = 다 지나감)
  const rows=tfRows(),hb=tfHB(),nt=tfNavTop();
  const i=rows.findIndex(r=>{const t=tfP(r).getBoundingClientRect().top;return t>=hb-2&&t+tfLH(r)<=nt+2});
  if(i>=0)return i;
  const j=rows.findIndex(r=>tfEnd(r)>hb+8);   // 화면을 덮고 있는 절
  return j<0||(j===rows.length-1&&tfEnd(rows[j])<=tfCY+8)?-1:j;
}
function tfResume(fromMan,again){
  const n=tfRows().length;if(!n){tfState="idle";tfPaint();return}
  if(fromMan||!TF_RUNNING.includes(tfState)){
    const v=tfPick();
    if(v<0){tfCur=n-1;tfToAmen()}
    else if(v>0)tfStartAt(v);
    else if(scrollY<4)tfDropIn(!again);
    else{   // 1절이 보임: 맨 위로 부드럽게 올린 뒤 장 처음부터
      const g=tfGen,s0=scrollY;tfState="drop";tfCur=0;tfTp(0);tfSetLine(tfHB()+2);tfPaint();
      tfTween(350,k=>tfScroll(s0*(1-tfEase(k))),()=>{if(g===tfGen)tfDropIn(!again)});
    }
    return;
  }
  tfCur=Math.min(tfCur,n-1);
  if(tfState==="end"||tfState==="done"){tfToAmen();return}
  const aloud=(tfMode==="tts"||tfMode==="ear")&&!again;   // 음성인식도 그 절 첫 줄(밑줄)부터
  if(tfState==="wait"&&!aloud){tfRealign();return}   // 체크를 기다리던 절: 그대로 기다림
  if(tfCur===0&&scrollY<4&&!(tfMode==="ear"&&again&&tfEarAt(0)>0)){tfDropIn(!again);return}
  tfStartAt(tfCur,!aloud);
}
// v절 처음부터: 줄이 그 절 윗부분에서 나와 글자를 따라 내려가고, 구절도 같이 움직여 다 읽을 때 끝줄이 동그라미 높이에 닿음
// here = 지금 줄 자리에서 그대로 이어서(읽어주기를 껐을 때·다시 그렸을 때)
function tfStartAt(v,here=false){
  const g=tfGen,row=tfRows()[v],p=tfP(row),up=p.getBoundingClientRect().top-tfHB();
  tfCur=v;tfTp(0);
  if(!here&&up<-2){   // 첫 줄이 헤더 뒤에 숨음 → 헤더 밑 한 줄쯤 아래로 끌어내린 뒤
    const s0=scrollY,d=Math.max(-s0,up-tfLH(row));tfState="drop";tfSetLine(tfHB()+2);tfPaint();
    tfTween(450,k=>tfScroll(s0+d*tfEase(k)),()=>{if(g===tfGen)tfStartAt2(v,false)});
    return;
  }
  tfStartAt2(v,here);
}
function tfStartAt2(v,here){
  const row=tfRows()[v];tfPadFor(row);
  if(here&&tfMode==="ear"&&!tfEarAt(v)){   // 아직 안 읽은 절(글자 크기를 바꿨을 때 등): 첫 줄이 동그라미 근처에 오게 하고 밑줄
    const g=tfGen;tfState="run";tfPaint();tfEarGo(v,0,()=>{if(g===tfGen)tfReadFrom(v)});return}
  if(here){tfState="run";if(tfMode==="ear")tfSetLine(tfEarLine(v));tfPaint();tfReadFrom(v);return}
  const y=tfP(row).getBoundingClientRect().top;
  tfState="drop";tfSetLine(Math.max(tfHB()+2,y-4));tfPaint();tfReadFrom(v,tfMode==="ear"?tfUnder(row):y+tfLH(row));
}
// 끝줄을 동그라미 높이까지 '내려야' 하는데 위에 내릴 자리가 모자라면: 띄움 칸을 늘리고 그만큼 스크롤(보이는 자리는 그대로)
function tfPadFor(row){
  const pad=$("#tf-pad"),s0=scrollY,need=Math.ceil(tfCY-tfRest(row)-s0);if(!pad||need<=0)return;
  const root=document.documentElement;root.style.overflowAnchor="none";   // 브라우저가 스스로 또 맞추지 않게
  pad.style.height=(pad.offsetHeight+need)+"px";window.scrollTo(0,s0+need);
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.style.overflowAnchor=""));
}

// ── 읽어주기: 목소리 모듈(js/voice.js) 하나로 ──
function tfVoiceStop(){if(tfVoice||tfTitle){tfVoice=tfTitle=null;ttsStop()}}
// 장 제목: "데살로니가전서, 제 삼장." / "시편, 제 이십삼편." — 낭독본 규칙(낭독본/역본/개역한글 '장_제목_틀')과 같은 말
let tfTitleT=null;   // 제목이 얼마나 남았나(js/voice.js titleTimer)
let tfTitle=null;   // 지금 읽는 제목 {g,cb,held,n}
const tfTitleText=()=>ttsTitleText(st.ver,st.b,st.c);
function tfSayTitle(g,cb){tfVoiceStop();tfTitle={g,cb,held:false,n:0};tfTitlePlay()}
function tfTitlePlay(){
  const me=tfTitle;if(!me)return;me.held=false;const n=++me.n,ok=()=>tfTitle===me&&me.n===n&&!me.held&&me.g===tfGen;   // 끊은 목소리의 늦은 신호는 무시
  const fail=e=>{if(!ok())return;tfTitle=null;ttsFailToast(e);tfSetMode("auto")};
  ttsStop();tfTitleT=titleTimer(tfTitleText(),TF.titleGap/1000);
  try{voiceEngine().speak(tfTitleText(),st.ver,{...ttsOpt(st.ver),title:[st.b,st.c]},{end:()=>{if(!ok())return;tfTitle=null;tfTitleT.end();tfTween(TF.titleGap,()=>{},()=>{if(me.g===tfGen)me.cb()})},error:fail})}catch{fail("speak")}
}
// 읽어주기 모드면 v절을 읽기 시작하고 true(끝나면 cb). 아니면(또는 "(본문 없음)" 같은 절) false — 이때 cb는 안 불러요
function tfSpeak(v,g,cb){
  tfVoiceStop();tfVoiceDone=-1;
  if(tfMode!=="tts"||ttsSkip(tfText(v)))return false;
  tfVoice={v,g,cb,base:autoSecsBase(tfText(v),st.ver)};tfVoicePlay(0);
  return true;
}
// from = 이 글자부터 읽기(잠깐 멈췄다 이어 읽을 때). 끝나면 cb
function tfVoicePlay(from){
  const me=tfVoice;if(!me)return;me.from=from;me.t0=tfClock();me.held=false;
  if(from>=tfText(me.v).length){tfVoice=null;tfVoiceDone=me.v;me.cb();return}
  ttsPlay(st.ver,st.b,st.c,tfV(me.v),
    d=>{if(tfVoice!==me||me.g!==tfGen)return;tfVoice=null;tfVoiceDone=me.v;if(!from)ttsLearn(d,me.base);me.cb()},
    e=>{if(tfVoice!==me||me.g!==tfGen)return;tfVoice=null;ttsFailToast(e);tfSetMode("auto")},from);
}
/* 잠깐 멈춤: 목소리를 끊고 '어디까지 읽었나'를 기억(읽은 시간 ÷ 예상 시간 → 그 낱말 처음) → 이어 갈 때 그 낱말부터.
   폰 speechSynthesis.pause()는 안드로이드에서 믿을 수 없어서 이렇게 해요(다른 엔진도 그대로 됨) */
function tfVoiceHold(){
  if(tfTitle){tfTitle.held=true;ttsStop();return}   // 제목은 짧으니 이어 갈 때 처음부터
  const me=tfVoice;if(!me||me.held)return;
  const t=tfText(me.v),full=Math.max(1,tfDur(me.v));
  const p=ttsPos();let i=Math.min(t.length,Math.floor(p!==null?p*t.length:me.from+(tfClock()-me.t0)/full*t.length));
  i=Math.max(me.from,t.lastIndexOf(" ",Math.max(0,i-1))+1);   // 그 낱말 처음부터(조금 겹쳐 읽는 게 끊기는 것보다 자연스러움)
  if(i>=t.length-2)i=t.length;
  me.held=true;me.at=i;ttsStop();
}
function tfVoiceGo(){if(tfTitle){if(tfTitle.held)tfTitlePlay();return}const me=tfVoice;if(me&&me.held)tfVoicePlay(me.at)}
const tfDur=v=>(tfMode==="tts"?autoSecsBase(tfText(v),st.ver)*ttsRatio:tfSecs(v))*1000;   // 읽어주기면 '예상' 시간(끝은 목소리)
// ── 미리 준비: 마지막 줄을 2/3쯤 읽었을 때 ──
// 그때의 '읽은 비율'(0~1) = 1 − 마지막 줄 글자 수의 1/3 ÷ 절 전체 글자 수. 줄은 화면에 보이는 그대로 재요(글자 크기·화면 폭이 달라도 맞게)
function tfEarlyAt(v){
  const row=tfRows()[v],p=row&&(row.querySelector("p")||row);if(!p)return 1;
  const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),rg=document.createRange(),ch=[];
  for(let n;n=w.nextNode();)if(!n.parentElement.closest("button,.n"))for(let i=0;i<n.length;i++)if(/\S/.test(n.data[i]))ch.push([n,i]);
  let last=0,mid=null;
  for(let j=ch.length-1;j>=0;j--){
    const [n,i]=ch[j];rg.setStart(n,i);rg.setEnd(n,i+1);const b=rg.getBoundingClientRect(),y=(b.top+b.bottom)/2;
    if(mid===null)mid=y;else if(mid-y>b.height/2)break;   // 윗줄로 넘어감
    last++;
  }
  return ch.length?1-(1-TF.early)*last/ch.length:1;
}
// 자동넘김: 한 절 시간(autoSecs)에는 글자 읽는 시간 말고 덤(1.5초, 짧은 절은 최소 4초)이 들어 있어요 → 글자 읽는 시간이 차지하는 비율
const tfReadPart=v=>Math.min(1,tfText(v).replace(/\s/g,"").length*autoPer(st.ver)/autoSecsBase(tfText(v),st.ver));
function tfEarly(v,g){
  if(g!==tfGen||v!==tfCur||tfCan||!["drop","run"].includes(tfState))return;
  if(v<tfRows().length-1){tfCan=true;tfChk.classList.add("wait");tfPaint();return}
  if(tfReady)return;
  const am=tfAmenEl();tfMarkDone(v);tfAmenReady();
  if(tfReady&&am.getBoundingClientRect().bottom>tfNavTop()-8)tfToAmen();   // 동그라미를 아래로 옮겨 둬서 알약이 아직 화면 밖이면 바로 올라오게(목소리는 계속)
}
// 읽어주기: 스크롤이 아니라 목소리가 읽은 만큼으로 봐요(소리 위치, 모르면 예상 시간)
function tfVoiceWatch(at){
  const me=tfVoice;if(!me)return;
  const len=Math.max(1,tfText(me.v).length),full=Math.max(1,tfDur(me.v));
  const s=()=>{if(tfVoice!==me||me.g!==tfGen)return;
    if(!tfPauseAt&&!me.held&&(ttsPos()??me.from/len+(tfClock()-me.t0)/full)>=at){tfEarly(me.v,me.g);return}
    requestAnimationFrame(s)};
  requestAnimationFrame(s);
}
// 한 절이 끝나는 조건 = 스크롤 끝 + (읽어주기면) 목소리 끝. 목소리가 먼저 끝나면 남은 스크롤을 서서히 마저
function tfVerseEnd(v,g,onDone,at){
  let scrolled=false,voiced=true;
  const fin=()=>{if(g===tfGen&&scrolled&&voiced){if(v===tfRows().length-1)tfMarkDone(v);onDone()}};   // 마지막 절은 체크가 없으니 다 읽었을 때 초록으로
  voiced=!tfSpeak(v,g,()=>{voiced=true;tfEarly(v,g);if(g!==tfGen||!["drop","run"].includes(tfState))return;fin()});   // 스크롤이 남았으면 tfReadTween이 서서히 마저 가서 끝냄
  tfVoiceWatch(at);
  return ()=>{scrolled=true;fin()};   // 스크롤이 끝나면 부를 것
}
// ① 장 시작: 줄이 헤더 밑에서 내려와 첫 절을 읽어 내려가며 동그라미 높이에 닿음
function tfDropIn(title=true){
  const rows=tfRows();if(!rows.length)return;
  const g=tfGen;tfState="drop";tfCur=0;tfTp(0);window.scrollTo(0,0);
  const pad=$("#tf-pad");if(pad)pad.style.height="0px";
  const v0=rows[0],p0=v0.querySelector("p")||v0,cy=tfCY;let e0=tfRest(v0);
  if(e0<cy&&pad){pad.style.height=(cy-e0)+"px";e0=tfRest(v0)}   // 첫 절이 짧으면 끝줄이 동그라미 높이에 오게 위를 띄움
  const y1=tfMode==="ear"?tfUnder(v0):Math.min(cy,p0.getBoundingClientRect().top+(parseFloat(getComputedStyle(p0).lineHeight)||30)),yTop=tfHB()+2;
  tfSetLine(yTop);tfPaint();
  if(title&&tfMode==="tts"){   // 읽어주기: 제목 먼저. 그동안 줄은 1절 첫 줄까지 천천히 내려오고, 그 빠르기 그대로 1절로(2026-12-28)
    const drop=softDrop();let on=true,last=performance.now();
    tfSayTitle(g,()=>{on=false;tfPadFor(v0);tfReadFrom(0,null,drop.v)});
    const s=now=>{if(!on||g!==tfGen)return;const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
      if(!tfPauseAt)tfSetLine(drop.step(tfLineY,p0.getBoundingClientRect().top,tfTitleT.left(),dt));
      requestAnimationFrame(s)};
    requestAnimationFrame(s);return;
  }
  tfReadFrom(0,y1);
}
// v절 읽기: (y1이 있으면) 줄이 첫 줄 밑(y1)까지 내려온 뒤 → 읽는 동안 줄과 끝줄이 함께 동그라미 높이(tfCY)로
// 줄은 읽는 글자와 함께 — 동그라미를 옮겨 글자가 따라 움직이면(tfOff) 줄도 같이
function tfReadFrom(v,y1,vel=0){
  const g=tfGen,row=tfRows()[v],last=v===tfRows().length-1,at=tfEarlyAt(v),ak=tfMode==="ear"?at:at*tfReadPart(v);
  const scrolledEnd=tfVerseEnd(v,g,()=>last?tfToAmen():tfWaitHere(),at);
  const run=()=>{
    if(g!==tfGen)return;
    tfState="run";const s0=scrollY,ya=tfLineY,ex=tfRest(row)-tfCY;   // ex = 끝줄이 동그라미 높이까지 갈 거리(지금 재요)
    tfReadTween(v,(k,p)=>{const y=ya-tfOff;tfSetLine(y+(tfCY-y)*k);tfScroll(s0+ex*k);if(!last)tfTp(p/(tfVoice?at:ak));if(p>=ak&&!tfVoice)tfEarly(v,g)},scrolledEnd,ex,vel>0?vel/Math.max(20,tfCY-ya):0);
  };
  if(y1==null){run();return}
  const y0=tfLineY;tfTween(TF.dropMs,k=>tfSetLine(y0+(y1-y0)*tfEase(k)-tfOff),run);
}
// ② 체크한 뒤: 줄은 제자리, 다음 절이 올라와 끝줄이 줄에 닿음
function tfRunVerse(){
  const rows=tfRows(),v=tfCur,row=rows[v];if(!row)return;
  if(tfMode==="ear"){tfStartAt(v,true);return}   // 줄을 읽은 자리(안 읽었으면 첫 줄 밑)에 두고 이어서
  const g=tfGen,cy=tfCY,last=v===rows.length-1,at=tfEarlyAt(v),ak=at*tfReadPart(v);   // at = 목소리 기준, ak = 자동넘김 시간 기준
  tfState="run";tfSetLine(cy);tfPaint();
  const scrolledEnd=tfVerseEnd(v,g,()=>last?tfToAmen():tfWaitHere(),at);   // 마지막 절은 체크 없이 바로 아멘 알약으로
  const s0=scrollY,d=tfRest(row)-cy;
  if(d<=1){tfTween(d<-1?450:1,k=>tfScroll(s0+d*tfEase(k)),()=>{tfTp(1);scrolledEnd()});return}   // 이미 줄 위: 줄 높이로만 맞춤
  tfReadTween(v,(k,p)=>{tfScroll(s0+d*k);if(!last)tfTp(p/(tfVoice?at:ak));if(p>=ak&&!tfVoice)tfEarly(v,g)},scrolledEnd,d);
}
function tfWaitHere(){
  tfTp(1);tfCan=false;tfState="wait";tfChk.classList.add("wait");tfPaint();
}
// heard = 음성인식이 알아듣고 넘어감(초록은 tfEarFrom이 이미 칠함, 건너뛴 절이면 안 칠함). 손으로 누르면 음성인식 중엔 언제든 됨
function tfCheck(heard=false){
  if(tfPop||tfState!=="wait"&&!tfCan&&!(tfMode==="ear"&&["drop","run"].includes(tfState)&&tfCur<tfRows().length-1))return;
  const v0=tfState==="run"?Math.max(0,tfVel):0;
  if(!heard&&tfMode==="ear"&&tfEarV()<=tfCur)vfGoto(tfCur+1);   // 맞추기도 다음 절로
  tfStop();const g=tfGen;tfPop=true;   // 미리 눌렀으면 남은 목소리는 그만. 스크롤은 가던 빠르기 그대로 다음 절로 이어짐(2026-12-28)
  tfState="run";tfPaint();
  const ear=tfMode==="ear",y0=tfLineY,s0=scrollY,pop=()=>{tfPop=false;tfChk.classList.remove("pop");tfTp(0)};
  if(ear){   // 줄이 바로 다음 절 첫 줄 밑으로 내려가 밑줄이 됨. 그사이 더 읽었으면 그 절로 또
    const to=Math.min(tfRows().length-1,Math.max(tfCur+1,tfEarV()));
    tfEarGo(to,v0,()=>{if(g!==tfGen)return;pop();tfCur=to;const v=tfEarV();
      if(v>=tfRows().length){tfToAmen();return}
      if(v>to){tfPop=true;tfEarGo(v,0,()=>{if(g!==tfGen)return;tfPop=false;tfCur=v;tfReadFrom(v)});return}
      tfReadFrom(to)});
  }else tfCarry=v0;
  if(!ear&&(y0!==tfCY||v0>1))tfTween(500,k=>{if(y0!==tfCY)tfSetLine(y0+(tfCY-y0)*tfEase(k));if(v0>1)tfScroll(s0+v0*.5*k)});   // 첫 절에서 미리 누르면 줄이 아직 내려오는 중 → 부드럽게 제자리로
  if(!heard)tfMarkDone(tfCur);
  if(tfDone.has(tfCur)){tfChk.classList.add("pop");navigator.vibrate?.(15)}
  if(!ear)setTimeout(()=>{if(g!==tfGen)return;pop();tfCur++;tfRunVerse()},450);
}
// ③ 마지막 절 다음: 줄은 제자리, 알약 세로 가운데가 줄에 걸릴 때까지 스크롤 → 알약 또렷
function tfToAmen(){
  const am=tfAmenEl();if(!am)return;
  const g=tfGen;tfState="end";tfCur=tfRows().length-1;tfPaint();
  const r=am.getBoundingClientRect(),d=(r.top+r.bottom)/2-tfCY,s0=scrollY;
  tfSetLine(tfCY);tfLine.classList.add("wide");
  tfTween(TF.endMs,k=>tfScroll(s0+d*tfEase(k)),()=>{if(g!==tfGen)return;tfState="done";tfAmenReady()});
}
function tfAmenReady(){
  const am=tfAmenEl();if(!am||am.classList.contains("last"))return;
  tfReady=true;am.classList.add("ready");tfPaint();tfEarAmenGo();
}
// 밀어서 다음 장(= '아멘'이라고 말한 것과 같아요). 음성인식에서 '아멘'을 알아들으면 tfEarAmenGo가 불러요
function tfAmenSaid(){
  if(!tfReady)return false;
  const nx=nextPlace(1),end=tongDayEnd();if(!nx&&!end)return false;
  tfReady=false;tfStop();tfState="idle";navigator.vibrate?.(20);
  if(end){const was=tfMode;tfSetMode("man");tfReady=false;tongFinish(was);return true}   // 1회 분량 끝: 자동·읽어주기를 멈추고(was = 읽던 방식, 계속 읽으면 그대로 이어 감) 황금 포도 축하(tong/js/plan.js)
  {const i=tongPos()+1;tongOrb.chapter(nx[0],nx[1],tongLevel(i),tongSoon,tongKey(i))}   // 구슬 붓기는 장 넘김과 한꺼번에 시작(2026-12-26 제이쌤 — 큰 구슬이 너무 오래 떠 있지 않게)
  turn(1,true);   // 다음 장은 늘 첫 절부터(장 넘김 자리 기억 안 씀) → render → tfChapter
  return true;
}
function tfBindAmen(am){
  const knob=am.querySelector(".knob"),fill=am.querySelector(".fill");let sx=null,max=0;
  knob.addEventListener("pointerdown",e=>{if(!tfReady)return;e.preventDefault();sx=e.clientX;max=am.clientWidth-knob.offsetWidth-6;knob.classList.add("drag");knob.setPointerCapture(e.pointerId)});
  knob.addEventListener("pointermove",e=>{if(sx==null)return;const x=Math.max(0,Math.min(max,e.clientX-sx));knob.style.translate=x+"px";fill.style.width=(x+40)+"px"});
  const up=e=>{if(sx==null)return;const x=Math.max(0,Math.min(max,e.clientX-sx));sx=null;knob.classList.remove("drag");
    if(x>max*.8){knob.style.translate=max+"px";setTimeout(tfAmenSaid,250)}
    else{knob.style.transition="translate .25s";knob.style.translate="0px";fill.style.width="0";setTimeout(()=>knob.style.transition="",260)}};
  knob.addEventListener("pointerup",up);knob.addEventListener("pointercancel",up);
}
// 수동넘김: 장 끝까지 내려서 알약이 아래 탭 위에 다 보이면 또렷(자동 흐름 상태는 건드리지 않음)
function tfManualCheck(){
  if(tfMode!=="man"||tfReady)return;
  const am=tfAmenEl();if(!am)return;const r=am.getBoundingClientRect();
  if(r.bottom<=tfNavTop()-8&&r.top>tfHB())tfAmenReady();
}
addEventListener("scroll",()=>{if(tab==="read")tfManualCheck()},{passive:true});

// 시편 앞 작은 카드(다윗의 마음으로, 2027-01-02 「임시 모양」): 이 시가 어느 날의 기도인지. 글은 js/programs.js의 psalms — 그 통독으로 읽을 때만
function tfPsalm(){
  const x=st.b===18&&tongP&&tongProg(tongP.pid).psalms?.[st.c+1];
  return x?[el("div",{className:"tf-psalm"},el("small",{textContent:x[1]?"표제":"흔히 이렇게 봅니다"}),el("span",{textContent:x[0]}))]:[];
}
// render(tong/js/read.js) 끝에서 불러요: 장이 바뀌었으면 처음부터, 같은 장을 다시 그렸으면(글자 크기 등) 하던 자리에서 이어서
function tfChapter(){
  const main=$("#main");if(!main.querySelector(".v"))return;
  document.body.classList.toggle("tf-ot",st.b<39);document.body.classList.toggle("tf-nt",st.b>=39);
  const h1=main.querySelector("h1"),pad=el("div",{id:"tf-pad"});h1?h1.after(...tfPsalm(),pad):main.prepend(pad);
  h1?.append(el("small",{textContent:(st.b===18?"Psalm":EN[st.b])+" "+(st.c+1)+tongSpanText("en")}));   // 제목 밑 작은 영어(확정 시안)
    // 띄움 칸은 제목 밑, 첫 절 위
  if(tongKey()!==tfKey)tongKeep();   // 읽을 차례를 먼저 저장해야 아래 알약이 '1회 분량 끝'인지 바르게 앎(늦으면 통독 마지막 장의 알약이 안 밀렸음, 2026-12-30)
  const next=nextPlace(1),end=tongDayEnd(),go=next||end,am=el("div",{className:"tf-amen"+(go?"":" last")},el("div",{className:"fill"}),
    el("div",{className:"txt"},el("b",{textContent:go?"아멘,":"아멘"}),go?el("small",{textContent:end?"밀면 1회끝":"밀면 다음"+(next[0]===18?"편":"장")}):""),el("div",{className:"knob",textContent:"›"}));
  am.setAttribute("aria-label",end?"아멘, 밀면 1회 분량 끝":next?"아멘, 밀면 다음 장":"아멘");
  main.querySelector(".foot")?.replaceWith(am);tfBindAmen(am);
  tfBottom();
  const key=tongKey(),same=key===tfKey;tfKey=key;
  if(same){
    tfHeard(true);
    tfRows().forEach((r,i)=>r.classList.toggle("tf-done",tfDone.has(i)));
    if(tfReady)am.classList.add("ready");
    if(tfMode!=="man"&&TF_RUNNING.includes(tfState)){tfStop();tfResume(false,true)}else tfPaint();
    return;
  }
  tfStop();tfReady=false;tfDone.clear();tfCur=0;tfState="idle";tfTp(0);tfPaint();
  tongLast=false;tongOrb.chapter(st.b,st.c,tongLevel(),tongSoon,key);   // 구슬이 커지며 띠가 안으로 부어지고 새 장 숫자로
  if(tfMode==="ear")tfEarFrom(0);else tfEarForget();
  if(tfMode!=="man"){const g=tfGen;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(g===tfGen)tfDropIn()}))}
}
// 알약 가운데가 줄까지 올라올 만큼 아래 여백
const tfBottom=()=>$("#main").style.setProperty("--tf-bottom",Math.max(180,Math.round(innerHeight-tfCY+40))+"px");

// ── 체크 동그라미: 누르면 체크, 1초 꾹 → 위아래로 옮기기(저장) ──
const tfMin=()=>tfHB()+TF.lines*TF.lineH,tfMax=()=>tfNavTop()-TF.lines*TF.lineH;
function tfPlaceChk(cy){
  cy=Math.max(tfMin(),Math.min(tfMax(),cy));tfCY=cy;
  tfChk.style.top=(cy-28)+"px";tfTip.style.top=(cy+(cy>innerHeight/2?-62:40))+"px";
}
tfPlaceChk(st.tfChkY||tfHB()+(tfNavTop()-tfHB())*TF.mid);
addEventListener("resize",()=>{tfPlaceChk(st.tfChkY||tfHB()+(tfNavTop()-tfHB())*TF.mid);tfBottom();tfZapSize()});
{let p=null;
 tfChk.addEventListener("pointerdown",e=>{
   if(!tfChk.classList.contains("show")&&!tfChk.classList.contains("wait"))return;
   e.preventDefault();tfChk.setPointerCapture(e.pointerId);
   const waiting=tfState==="wait";
   if(waiting)clearTimeout(tfWaitT);else tfPause();   // 읽는 중·스크롤 중에 누름 = 옮기려는 것 → 그 자리에서 잠깐 멈춤
   p={y0:e.clientY,x0:e.clientX,cy0:tfCY,last:tfCY,waiting,move:false,t:setTimeout(()=>{p.move=true;tfChk.classList.remove("hold");tfChk.classList.add("move");tfTip.classList.add("on");navigator.vibrate?.(30)},TF.hold)};
   tfChk.classList.add("hold");
 });
 tfChk.addEventListener("pointermove",e=>{
   if(!p)return;const dy=e.clientY-p.y0,dx=e.clientX-p.x0;
   if(!p.move){if(Math.hypot(dx,dy)>10){clearTimeout(p.t);tfChk.classList.remove("hold");p.cancel=true}return}
   tfPlaceChk(p.cy0+dy);const d=tfCY-p.last;p.last=tfCY;if(!d)return;
   // 글자가 줄을 따라옴: 동그라미가 내려간 만큼 화면을 올려 보던 글자가 줄 밑에 그대로
   const y0=scrollY;raScroll(y0-d);const moved=scrollY-y0;tfOff+=moved;
   if(tfState==="drop"||tfMode==="ear")tfSetLine(tfLineY-moved);else if(["wait","run"].includes(tfState))tfSetLine(tfCY);
 });
 const up=()=>{
   if(!p)return;const q=p;p=null;clearTimeout(q.t);tfChk.classList.remove("hold","move");tfTip.classList.remove("on");
   if(q.move){st.tfChkY=Math.round(tfCY);stash("pos",st);tfBottom()}
   if(q.waiting){if(tfState==="wait"){if(q.move||q.cancel)tfWaitHere();else tfCheck()}return}   // 기다리던 절: 짧게 누름 = 체크
   if((tfCan||tfMode==="ear")&&!q.move&&!q.cancel){tfCheck();if(tfPauseAt)tfUnpause();return}   // 미리 준비된 절: 짧게 누름 = 체크
   tfUnpause();tfEarMove();   // 멈춘 그 자리부터 이어서(절을 처음부터 다시 읽지 않음)
 };
 tfChk.addEventListener("pointerup",up);
 tfChk.addEventListener("pointercancel",()=>{if(p){p.cancel=true;up()}});
 tfChk.addEventListener("contextmenu",e=>e.preventDefault());
 tfChk.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();tfCheck()}});}
// 옮긴 뒤·글자 크기를 바꾼 뒤: 줄은 새 자리, 읽던 절은 그대로(체크 기다리던 절이면 그 절 끝줄을 줄에 맞추고 다시 기다림)
function tfRealign(){
  if(tfMode==="man"||!TF_RUNNING.includes(tfState))return;
  const s=tfState;tfStop();tfSetLine(tfCY);
  if(s==="end"||s==="done"){tfToAmen();return}
  if(s==="wait"){const row=tfRows()[tfCur];if(!row)return;const g=tfGen,s0=scrollY,d=tfRest(row)-tfCY;tfTween(400,k=>raScroll(s0+d*tfEase(k)),()=>{if(g===tfGen)tfWaitHere()});return}
  tfRunVerse();
}

// ── 손으로 밀면(스크롤·휠·키) 수동넘김. 짧게 누르기·길게 누르기는 그대로 ──
const TF_KEEP="header,nav,#tf-chk,#orb,#sp,#sp-det,#sp-mask,#pop,#pop-backdrop,.tf-amen,.ask-box,.ask-shade,#sheet,#search,#cards";
let tfTouch=null;
document.addEventListener("touchstart",e=>{const t=e.touches[0];tfTouch=e.target.closest?.(TF_KEEP)?null:{x:t.clientX,y:t.clientY}},{capture:true,passive:true});
document.addEventListener("touchmove",e=>{if(!tfTouch||tfMode==="man")return;const t=e.touches[0];if(Math.hypot(t.clientX-tfTouch.x,t.clientY-tfTouch.y)>10){tfTouch=null;tfSetMode("man")}},{capture:true,passive:true});
addEventListener("wheel",e=>{if(tfMode!=="man"&&!e.target.closest?.(TF_KEEP))tfSetMode("man")},{capture:true,passive:true});
addEventListener("keydown",e=>{if(tfMode!=="man"&&["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].includes(e.key)&&!e.target.closest?.("input,textarea,#pop,#sp,#sp-det,#sp-bar,#tf-chk,nav"))tfSetMode("man")},true);

// ── 길게 누르기 = 형광펜 숨은 창(2026-12-23 제이쌤): 자동은 그대로, 색 바꾸기·지우기·마이노트 담기만, 고르면 바로 통독 화면 ──
// 성경읽기의 bindRow(tong/js/read.js)를 통독용으로 바꿔 끼워요: 짧게 누르기 = 아무 일 없음(메모 글씨만 열림), 끌어서 여러 절 고르기 없음
let tfHeld=false;
const tfUnselect=()=>{try{getSelection()?.removeAllRanges()}catch{}};
for(const k of ["selectstart","contextmenu"])document.addEventListener(k,e=>{if(tfHeld)e.preventDefault()},true);
for(const k of ["pointerup","pointercancel"])addEventListener(k,()=>{if(tfHeld){tfHeld=false;tfUnselect();setTimeout(tfUnselect,50)}},true);
bindRow=function(row,v){
  let tm=0,x=0,y=0;const cancel=()=>{clearTimeout(tm);tm=0};
  row.dataset.verse=v;
  row.onpointerdown=e=>{
    if(e.button>0)return;cancel();x=e.clientX;y=e.clientY;
    tm=setTimeout(()=>{tm=0;if(tab!=="read"||turning||touchCount>1)return;tfHeld=true;tfUnselect();navigator.vibrate?.(15);holdSwallow=Date.now()+600;tfMarks(v)},550);
  };
  row.onpointermove=e=>{if(tm&&Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};
  row.onpointerup=row.onpointercancel=row.onpointerleave=cancel;
  row.oncontextmenu=e=>e.preventDefault();
  row.onclick=e=>{if(e.target.closest?.("button.memo")&&tab==="read")openMemo(st.b,st.c,v)};
  row.onkeydown=e=>{if(e.target!==row)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();tfMarks(v)}};
};
function tfMarks(v){
  if(!canEdit())return;
  const {b,c}=st,d=info(id(b,c,v)),now=d&&hasColor(d)?d.color:null,kept=!!d&&isKept(d);
  const done=job=>{closePop();Promise.resolve(job).then(()=>refresh())};
  const pal=el("div",{className:"pal"},...COLORS.map(([short,name],i)=>{const x=el("button",{textContent:short,className:now===i?"on":"",style:`background-color:var(--h${i});--hline:var(--l${i})`,onclick:()=>done(change(b,c,v,{color:i}))});x.setAttribute("aria-label",name+" 형광펜");return x}));
  const keep=el("button",{onclick:()=>done(change(b,c,v,{n:!kept}).then(ok=>{if(ok)toast(kept?"마이노트에서 뺐어요":"마이노트에 담았어요")}))},el("b",{className:"m-chip",textContent:"M"}),kept?" 구절 빼기":" 구절 담기");
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading"},titleIcon("highlight"),el("span",{textContent:"형광펜 | "}),el("span",{textContent:`${KO[b]} ${c+1}:${v+1}`,style:"font-family:var(--ko)"})),xBox(closePop)),pal,   // 짧게 한 줄(긴 책 이름도 안 꺾이게)
    el("div",{className:"row tf-mark-row"},el("button",{textContent:"색 지우기",onclick:()=>done(change(b,c,v,{color:null}))}),keep),rcTakeBtn(b,c,v,v,closePop));
  $("#pop .box").classList.add("ra-pop");   // 창 글자를 손가락이 잡지 않게(user-select:none)
  // 길게 누른 절 바로 밑에(모자라면 절 위에, 그래도 모자라면 아래 탭 바로 위) — 2026-12-23 제이쌤
  const p=$("#pop"),box=$("#pop .box"),row=tfRows()[v-tfV(0)];
  if(row){const r=row.getBoundingClientRect(),h=box.offsetHeight,lo=tfHB()+6,hi=tfNavTop()-6-h;
    let top=r.bottom+6;if(top>hi)top=r.top-6-h>=lo?r.top-6-h:hi;
    p.style.setProperty("--tf-top",Math.round(Math.max(lo,top))+"px");p.classList.add("tf-at")}
}

// ── 위 손잡이 바 → 설정창(js/setpanel.js, 일반읽기와 같이 쓰는 파일) ──
const tfBible=bibleParts({onSet:()=>{tfSetMode("man");tfEarForget()},open:()=>tfPanel.box("bible"),close:()=>tfPanel.close()});   // 역본 줄(js/versions.js) — 읽던 중이면 수동으로
const tfPanel=createSetPanel({bar:$("#sp-bar"),orb:tongOrb,isAuto:()=>flowOn,
  onResize:()=>tfRealign(),                                         // 글자 크기·글꼴이 바뀌면 읽던 줄을 다시 맞춤
  isVoice:()=>tfMode==="tts",lang:()=>ttsVer(),
  extra:el("div",{},tfBible.row),bible:tfBible.box,
  beforeDelete:()=>{if(tfMode==="tts")tfSetMode("auto")}});         // AI 엔진을 지우기 전에 읽어주기만 멈춤

// ── 번개: 가끔 아주 가는 번개가 줄을 감싸며 반짝 ──
const tfZap=$("#tf-zap"),tfCx=tfZap.getContext("2d");
function tfZapSize(){const d=devicePixelRatio||1;tfZap.width=innerWidth*d;tfZap.height=innerHeight*d;tfCx.setTransform(d,0,0,d,0,0)}
tfZapSize();
function tfBolt(){
  if(!tfLine.classList.contains("on")||document.hidden||calm.matches)return;
  const W=innerWidth,H=innerHeight,lw=tfLine.offsetWidth,len=TF_ZAP.len[0]+Math.random()*(TF_ZAP.len[1]-TF_ZAP.len[0]),x0=10+Math.random()*Math.max(1,lw-len),y=tfLineY;
  const cs=getComputedStyle(document.body),col=cs.getPropertyValue("--zap"),glow=cs.getPropertyValue("--zapg");
  const path=()=>{const p=[];for(let x=x0;x<=x0+len;x+=3+Math.random()*4){const t=(x-x0)/len,a=Math.sin(Math.PI*t)*TF_ZAP.amp;p.push([x,y+(Math.random()*2-1)*a])}return p};
  const draw=(p,al)=>{tfCx.clearRect(0,0,W,H);tfCx.save();tfCx.globalAlpha=al;tfCx.lineJoin="round";
    tfCx.shadowColor=glow;tfCx.shadowBlur=6;tfCx.strokeStyle=col;tfCx.lineWidth=.7;
    tfCx.beginPath();p.forEach(([a,b],i)=>i?tfCx.lineTo(a,b):tfCx.moveTo(a,b));tfCx.stroke();
    if(Math.random()<.5){const k=Math.floor(p.length*Math.random());const [bx,by]=p[k]||p[0];tfCx.lineWidth=.5;tfCx.beginPath();tfCx.moveTo(bx,by);tfCx.lineTo(bx+4+Math.random()*6,by+(Math.random()<.5?-1:1)*(3+Math.random()*4));tfCx.stroke()}
    tfCx.restore()};
  draw(path(),1);setTimeout(()=>draw(path(),.8),55);setTimeout(()=>tfCx.clearRect(0,0,W,H),110);
  setTimeout(()=>draw(path(),.6),170);setTimeout(()=>tfCx.clearRect(0,0,W,H),230);
}
(function loop(){setTimeout(()=>{tfBolt();loop()},TF_ZAP.min+Math.random()*(TF_ZAP.max-TF_ZAP.min))})();

tfPaint();
