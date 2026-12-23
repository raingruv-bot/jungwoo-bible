/* 정우의 성경 — js/voice.js : 목소리 모듈 하나(2026-12-23 제이쌤)
   성경읽기(js/readauto.js) · 카드읽기(js/cards.js) · 통독모드(tong/js/*)가 모두 이 파일 하나를 불러 써요.
   tong.html도 tong/js가 아니라 이 js/voice.js를 그대로 불러요 → 목소리를 고치면 세 곳이 함께 바뀜.

   ■ 엔진 바꾸기(듀로와 정한 엔진을 넣을 때) — 이 파일의 VOICE_ENGINES에 엔진 하나만 더하면 끝:
       VOICE_ENGINES.새이름 = {
         name:"보여 줄 이름",
         ready(){ 쓸 수 있으면 true },
         voices(lang){ [{name,lang}] 목소리 목록(없으면 []) },
         onVoices(fn){ 목록이 늦게 오면 fn 한 번 },
         speak(text,lang,opt,on){ opt={rate,pitch,voice}, 시작 on.start() / 끝 on.end() / 실패 on.error(이유) },
         stop(){ 지금 소리 멈춤 }
       };
     그리고 VOICE_ENGINE_ID만 그 이름으로 → 다른 파일은 한 줄도 안 고침.
   ■ 밖에서 쓰는 이름(바꾸지 말 것 — 세 화면이 이 이름으로 불러요):
       ttsReady() 쓸 수 있나 · ttsPlay(lang,b,c,v,done,fail,from) 한 절 읽기(from = 이 글자부터, 없으면 처음부터 —
         통독에서 잠깐 멈췄다 이어 읽을 때, 2026-12-23. 폰 speechSynthesis.pause()는 안드로이드에서 믿을 수 없어서 끊고 그 낱말부터 다시)
       ttsStop() · ttsSample(lang) 미리 듣기
       ttsNow {lang,b,c,v,done,fail} 지금 읽는 절(읽는 도중 done을 바꿔 끼우면 다른 화면이 이어받음, 소리 안 끊김)
       ttsRatio 목소리 시간 ÷ 1배 읽는 시간 · ttsLearn(걸린초,1배초) · ttsSkip(글) 안 읽는 절 · ttsVoices(lang) · ttsOnVoices(fn)
       TTS_RATE 1배 빠르기 · ttsFailToast(이유)
     설정 값: st.ttsSpd(빠르기) · st.ttsPitch(높낮이) · st.ttsVk/st.ttsVe(한글/영어 목소리 이름)
   ■ 음성인식(👂, 통독모드)은 듀로와 정한 뒤 이 파일 끝 '듣기' 자리에 같은 방식으로 넣어요. */

const TTS_RATE=.83;   // 목소리 1배 = 폰 빠르기 .83(2026-12-20 제이쌤: 폰 기본은 자동넘김보다 약 1.2배 빠름 → 1÷1.2)

// ── 엔진들 ──
const VOICE_ENGINES={
  // 폰에 들어 있는 음성(speechSynthesis — 사람 목소리 음원 아님)
  web:{
    name:"폰 음성",
    ready:()=>"speechSynthesis" in window,
    // 언어 번호 앞부분이 꼭 ko/en인 것만(2026-12-20: startsWith("ko")라 코카니어 "kok-IN"까지 들어왔어요). 이름이 같은 목소리는 하나만
    voices(lang){const want=lang==="en"?"en":"ko",seen=new Set();
      return (this.ready()?speechSynthesis.getVoices():[]).filter(x=>x.lang.replace("_","-").toLowerCase().split("-")[0]===want&&!seen.has(x.name)&&seen.add(x.name))},
    onVoices(fn){if(this.ready())speechSynthesis.addEventListener("voiceschanged",fn,{once:true})},
    speak(text,lang,opt,on){
      const u=new SpeechSynthesisUtterance(String(text).trim());
      u.lang=lang==="en"?"en-US":"ko-KR";u.rate=opt.rate;u.pitch=opt.pitch;   // 높낮이(2026-12-20): 폰 설정의 '목소리 톤'은 브라우저가 안 따라서 앱에서
      const v=opt.voice&&this.voices(lang).find(x=>x.name===opt.voice);if(v)u.voice=v;
      u.onstart=()=>on.start?.();
      u.onend=()=>on.end?.();
      u.onerror=e=>{if(e.error==="interrupted"||e.error==="canceled")return;on.error?.(e.error)};
      speechSynthesis.speak(u);
    },
    stop(){try{speechSynthesis.cancel()}catch{}}
  }
};
let VOICE_ENGINE_ID="web";   // 지금 쓰는 엔진
const voiceEngine=()=>VOICE_ENGINES[VOICE_ENGINE_ID]||VOICE_ENGINES.web;

// ── 세 화면이 쓰는 이름 ──
const ttsReady=()=>{try{return !!voiceEngine().ready()}catch{return false}};
const ttsSkip=t=>{t=String(t||"").trim();return !t||/^\(.*\)$/.test(t)};   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 안 읽음
const ttsVoices=lang=>{try{return voiceEngine().voices(lang)||[]}catch{return []}};
const ttsOnVoices=fn=>{try{voiceEngine().onVoices?.(fn)}catch{}};
const ttsOpt=lang=>({rate:TTS_RATE*(st.ttsSpd||1),pitch:st.ttsPitch||1,voice:(lang==="en"?st.ttsVe:st.ttsVk)||""});
let ttsNow=null;   // {lang,b,c,v,done,fail}
let ttsRatio=1/(st.ttsSpd||1);   // 목소리 걸린 시간 ÷ 1배 읽는 시간(autoSecsBase)
// 한 번에 한 절. 끝나면 ttsNow.done(걸린 초, 못 쟀으면 null)
function ttsPlay(lang,b,c,v,done,fail,from=0){
  ttsStop();
  const me={lang,b,c,v,done,fail};let t0=null;ttsNow=me;
  try{voiceEngine().speak(verse(lang,b,c,v).slice(from),lang,ttsOpt(lang),{
    start:()=>{t0=performance.now()},
    end:()=>{if(ttsNow!==me)return;ttsNow=null;me.done?.(t0===null?null:(performance.now()-t0)/1000)},
    error:e=>{if(ttsNow!==me)return;ttsNow=null;me.fail?.(e)}
  })}catch{ttsNow=null;fail?.("speak")}
  return me;
}
function ttsStop(){ttsNow=null;try{voiceEngine().stop()}catch{}}
// 설정 창 ▶ 미리 듣기(읽는 중이 아닐 때만 부르기)
function ttsSample(lang){
  ttsStop();
  try{voiceEngine().speak(lang==="en"?"In the beginning God created the heavens and the earth.":"태초에 하나님이 천지를 창조하시니라",lang,ttsOpt(lang),{})}catch{}
}
const ttsLearn=(d,base)=>{if(d!=null&&base>0)ttsRatio=Math.min(3,Math.max(.33,ttsRatio*.6+.4*d/base))};
const ttsFailToast=e=>toast("읽어 주기가 안 돼요("+e+") — 폰 설정의 '텍스트 음성 변환'을 확인해 주세요");

// ── 듣기(음성인식, 통독모드 👂) 자리 — 듀로와 엔진·방식을 정한 뒤 여기에 ──
