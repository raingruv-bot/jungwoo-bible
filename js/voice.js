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
   ■ 음성인식(👂, 통독모드)은 이 파일 끝 '듣기'(LISTEN_ENGINES)에 같은 방식으로. */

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
      const u=new SpeechSynthesisUtterance(String(text).trim());u.volume=ttsVol();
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
/* ═══════════ AI 목소리: Supertonic 3 (2026-12-24 제이쌤) ═══════════
   Supertone의 Supertonic 3(OpenRAIL-M)을 브라우저 안 onnxruntime-web으로 돌려요(WebGPU 먼저 → 안 되면 WASM). 서버·유료 API 없음.
   - 읽는 글 = 낭독본(낭독본/결과/개역한글/NN.json). 화면 본문(data/bible/ko)은 그대로, 소리만 낭독본으로. 낭독본을 못 받으면 화면 글로.
   - 한글만. 영어(Eng)는 기기 기본 음성(web)으로 넘김.
   - 쉼표 하나 = 엔진의 짧은 쉼, ",," 부터는 잘라서 따로 만들고 쉼표 하나 늘 때마다 0.3초 무음(낭독본 공통-규칙 '쉼_표시', tts-test.html과 같은 코드).
   - 모델(약 405MB)은 처음 읽어주기를 누를 때 받기(와이파이 권장) → 브라우저 저장소 'supertonic3-v1'(tts-test.html과 같은 저장소라 거기서 받았으면 안 받음).
   - 지금 절을 읽는 동안 다음 1~2절(AI.ahead)만 미리 만들어 둠. 엔진은 AI.idleMs 동안 안 쓰면 메모리에서 내림.
   - 화면이 꺼지면(다른 앱·화면 끔) 소리를 잠깐 멈추고, 돌아오면 이어서(화면 끄고 듣기는 나중에).
   - 받기·엔진이 실패하면 "다시 시도 / 기기 기본 음성으로"를 물어요. 기기 음성을 고르면 st.ttsEng="web"(읽어 주기 창에서 다시 AI로).
   - 설정: st.ttsEng(ai|web) · st.aiVm(auto = 책별 목소리 | fixed) · st.aiV(고정 목소리) · st.aiQ(auto|fast|clear 품질) · st.ttsSpd(빠르기 0.8~1.6)
   ■ 나중에 확인: 폰(갤럭시 크롬)에서 모델 약 405MB가 메모리에 부담이 되는지 — 엔진 켤 때 앱이 꺼지거나 느려지지 않는지 */
const AI={
  ORT:"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/",
  FP:new URL("ai/supertonic3-fp16/",document.baseURI).href,   // 반 정밀도(FP16) 엔진 모델 = 앱 저장소(깃허브)에 조각으로
  HF:"https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/",   // 한 시점에 고정(저장소가 바뀌어도 받은 파일과 안 어긋나게)
  CACHE:"supertonic3-v1",
  NB:"낭독본/결과/개역한글/",
  VOICES:["M2","M3","M5","F1","F3","F5"],   // M1·M4는 뺌(제이쌤, M4는 억양)
  SPEEDS:[.8,1,1.2,1.4,1.6],                 // 빠르기 0.8~1.6, 0.2씩
  speedMax:1,            // AI에게 시키는 가장 빠른 말하기. 더 빠르게 시키면 음절을 빼먹고 전자음이 남(2026-12-29 제이쌤) → 1배로 만들어 높이 그대로 빠르게 틀기
  ahead:2,               // 미리 만들 절 수
  calmMin:.05,           // 빠듯할 때 조각 사이에 쉬는 만큼(만드는 시간의 배)
  idleMs:5*60*1000,      // 이만큼 안 쓰면 엔진을 메모리에서 내림
  fade:.3,               // 켤 때 페이드인(초)
// 절 뒤에 쉬는 시간(초, 빠르기 1배) — AI가 앞뒤에 붙인 조용한 부분(합쳐 약 1.1초)은 잘라 내고 이만큼만 쉼(2026-12-25 제이쌤: 절 끝마다 뚝 끊기는 느낌)
  gap:{comma:.15,stop:.5,title:.1},   // 쉼표로 이어지는 절 · 문장이 끝나는 절(. ? !) · 장 제목(뒤에 0.6초가 더 붙음). 귀에는 글자 여운까지 약 0.3~0.4초 더 길게 들림(재기: 시안/20261225-1615_realgap.mjs)
  stopIn:.3,             // 절 가운데 마침표 뒤에 더 쉬는 시간(초, 빠르기 1배) — 모두 합쳐 약 0.75초(2026-12-25 제이쌤이 들어 보고 고른 '3번')
  titleIn:.4,            // 장 제목에서 책 이름과 '제 N장' 사이 쉼(초)
  titleNum:.25,          // 장 제목 '제' 뒤 쉼(초) — "제, 구장"(2026-12-28 제이쌤)
  titleSoft:45,          // 끝소리가 이만큼(ms) 걸려 스르르 사라지면 부드러운 것으로 봄
  comma:.3,              // 쉼표 하나 더할 때마다 쉼(초)
  maxLen:120,            // 한 번에 만드는 최대 글자 수(공식 예제와 같음)
  notice:"AI 음성 · Supertonic 3 (Supertone, OpenRAIL\u2011M)\n사람이 아닌 AI가 만든 목소리예요"
};
const AI_FILES=[
  {k:"ort", url:AI.ORT+"ort.webgpu.min.mjs",size:66261},
  {k:"glue",url:AI.ORT+"ort-wasm-simd-threaded.asyncify.mjs",size:51913},
  {k:"wasm",url:AI.ORT+"ort-wasm-simd-threaded.asyncify.wasm",size:25499390},
  {k:"cfg", url:AI.HF+"onnx/tts.json",size:8253},
  {k:"idx", url:AI.HF+"onnx/unicode_indexer.json",size:277676},
  // 엔진 모델 = 반 정밀도(FP16, 2026-12-24 제이쌤이 들어 보고 고름 — 원래와 거의 구별 안 됨, 받는 크기 절반).
  // 원래 모델을 시안/20261224-1730_quant.py로 바꾼 것. 올리는 곳(Cloudflare)이 한 파일 25MB까지라 20MB 조각으로 나눠 두고 aiBytes가 이어 붙임(2026-12-29).
  // old = [예전 40MB 조각 이름, 그 안의 자리, 예전 크기] — 이미 받은 폰은 aiSplitOld가 폰 안에서 잘라 써서 다시 안 받음
  {k:"dp",  url:AI.FP+"duration_predictor.onnx",size:1993547},
  {k:"te",  url:AI.FP+"text_encoder.onnx",size:18474396},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m1",size:20971520,old:["vector_estimator.onnx.part1",0,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m2",size:20971520,old:["vector_estimator.onnx.part1",20971520,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m3",size:20971520,old:["vector_estimator.onnx.part2",0,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m4",size:20971520,old:["vector_estimator.onnx.part2",20971520,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m5",size:20971520,old:["vector_estimator.onnx.part3",0,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m6",size:20971520,old:["vector_estimator.onnx.part3",20971520,41943040]},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.20m7",size:2905227,old:["vector_estimator.onnx.part4",0,2905227]},
  {k:"voc", url:AI.FP+"vocoder.onnx.20m1",size:20971520,old:["vocoder.onnx.part1",0,41943040]},
  {k:"voc", url:AI.FP+"vocoder.onnx.20m2",size:20971520,old:["vocoder.onnx.part1",20971520,41943040]},
  {k:"voc", url:AI.FP+"vocoder.onnx.20m3",size:8867600,old:["vocoder.onnx.part2",0,8867600]},
  ...AI.VOICES.map(v=>({k:"v"+v,url:AI.HF+`voice_styles/${v}.json`,size:292000}))
];
const AI_OLD=["duration_predictor","text_encoder","vector_estimator","vocoder"].map(n=>AI.HF+`onnx/${n}.onnx`);   // 예전(원래 크기) 모델 — FP16을 다 받으면 저장소에서 지움
const AI_F=Object.fromEntries(AI_FILES.map(f=>[f.k,f])),AI_TOTAL=AI_FILES.reduce((s,f)=>s+f.size,0);
const aiMB=n=>Math.round(n/1048576);
const aiVoiceName=v=>(v[0]==="F"?"여성 ":"남성 ")+v[1];
// 책별 목소리(자동, 2026-12-24 제이쌤). b = 0 창세기 … 65 요한계시록
function aiBookVoice(b){
  if(b<=4||b===40)return "M2";                                        // 모세오경 · 마가
  if((b>=44&&b<=56)||b===41||b===43||b===26||b===36)return "M3";     // 바울서신(롬~몬) · 누가·사도행전 · 다니엘 · 학개
  if([42,61,62,63,65,15,31].includes(b))return "M5";                 // 요한 문서(요·요일·요이·요삼·계) · 느헤미야 · 요나
  if([7,16,21].includes(b))return "F1";                              // 룻 · 에스더 · 아가
  if(b===24)return "F5";                                             // 애가
  return "M2";                                                       // 나머지(일단)
}
const aiVoiceFor=b=>st.aiVm==="fixed"&&AI.VOICES.includes(st.aiV)?st.aiV:aiBookVoice(b);
const aiSpeed=()=>{const s=+st.ttsSpd||1;return AI.SPEEDS.reduce((a,x)=>Math.abs(x-s)<Math.abs(a-s)?x:a)};
const aiQ=()=>st.aiQ==="fast"||st.aiQ==="clear"?st.aiQ:"auto";
let aiAutoSteps=0,aiRtf=0;   // 품질 '자동' = 기기가 따라오는 만큼(4~8, 되도록 6 넘게). 빠르게 = 4, 또렷하게 = 10
const aiSteps=()=>aiQ()==="fast"?4:aiQ()==="clear"?10:(aiAutoSteps||5);
// 품질이 낮으면 목소리가 '삑' 뒤집힘(마 6·9장에서 의심 자리: 3단계 410곳 · 4단계 51 · 6단계 13, 2026-12-28 제이쌤) → 3단계는 안 쓰고,
// 6단계 밑으로는 목소리가 정말 늦어질 때만. 여유가 생기면 다시 올림(up = 올리기만 봄)
function aiTune(sec,ms,up){   // 소리 길이 ÷ 만든 시간(배)을 보고 '자동' 품질을 한 칸씩 올리거나 내림
  if(aiQ()!=="auto"||!(ms>0))return;
  const r=sec/(ms/1000);aiRtf=aiRtf?aiRtf*.6+r*.4:r;const k=aiRtf/Math.max(1,aiSpeed()/AI.speedMax);   // k = 빠르게 틀면 그만큼 빨리 닳는 것까지 친 여유
  const s=aiAutoSteps;let n=s;
  if(!up&&s>4&&k<(s>6?1.4:1.1))n--;else if(s<8&&k*s/(s+1)>(s<6?1.3:1.6))n++;
  if(n!==s){aiRtf*=s/n;aiAutoSteps=n}   // 만드는 시간은 단계만큼 → 잰 값도 새 단계에 맞춤
}
const aiSupported=()=>{try{return "caches" in self&&isSecureContext&&typeof WebAssembly==="object"&&!!(window.AudioContext||window.webkitAudioContext)}catch{return false}};

// ── 저장소(Cache Storage) ──
// 예전 40MB 조각을 이미 받아 둔 폰: 폰 안에서 20MB씩 잘라 새 이름으로 넣고 예전 것은 지움(2026-12-29). 새 조각을 다 넣은 뒤에만 지워서 중간에 꺼져도 안 잃음
let aiSplit=null;
const aiSplitOld=c=>aiSplit||=(async()=>{
  for(const n of new Set(AI_FILES.filter(f=>f.old).map(f=>f.old[0]))){
    const r=await c.match(AI.FP+n);if(!r)continue;
    const b=await r.blob(),fs=AI_FILES.filter(f=>f.old?.[0]===n);
    if(b.size===fs[0].old[2])for(const f of fs)if(!await c.match(f.url))await c.put(f.url,new Response(b.slice(f.old[1],f.old[1]+f.size),{headers:{"Content-Type":"application/octet-stream"}}));
    await c.delete(AI.FP+n);
  }
})().catch(e=>{aiSplit=null;console.warn("AI 조각 나누기",e)});
let aiHave=null;   // 모델을 다 받아 뒀나(한 번 보고 기억)
async function aiHaveAll(){
  if(aiHave)return true;
  try{const c=await caches.open(AI.CACHE);await aiSplitOld(c);const h=await Promise.all(AI_FILES.map(f=>c.match(f.url)));aiHave=h.every(Boolean);if(aiHave)aiPurge();return aiHave}catch{return false}
}
async function aiFile(k){const r=await (await caches.open(AI.CACHE)).match(AI_F[k].url);if(!r){aiHave=false;throw new Error("모델 파일이 없어요")}return r}
async function aiBytes(k){   // 조각이 여러 개면 순서대로 이어 붙임
  const fs=AI_FILES.filter(f=>f.k===k),c=await caches.open(AI.CACHE),bufs=[];await aiSplitOld(c);
  for(const f of fs){const r=await c.match(f.url);if(!r){aiHave=false;throw new Error("모델 파일이 없어요")}bufs.push(new Uint8Array(await r.arrayBuffer()))}
  if(bufs.length===1)return bufs[0];
  const out=new Uint8Array(bufs.reduce((s,b)=>s+b.length,0));let o=0;for(const b of bufs){out.set(b,o);o+=b.length}
  return out;
}
// 겹친 것 지우기: 앱 서비스워커(sw.js)도 같은 주소의 파일을 자기 저장소에 한 벌 더 넣어서 → 그쪽 것은 지움. 예전 원래 크기 모델도 지움(약 380MB)
let aiPurged=false;
async function aiPurge(){
  if(aiPurged)return;aiPurged=true;
  try{
    const mine=AI_FILES.filter(f=>f.url.startsWith(AI.FP)).flatMap(f=>f.old?[f.url,AI.FP+f.old[0]]:[f.url]);
    for(const n of await caches.keys()){if(n===AI.CACHE)continue;const c=await caches.open(n);for(const u of mine)await c.delete(u)}
    const c=await caches.open(AI.CACHE);for(const u of AI_OLD)await c.delete(u);
  }catch{}
}
const aiBlob=async(k,type)=>URL.createObjectURL(new Blob([await aiBytes(k)],{type}));
// 받기: 한쪽은 저장소로, 한쪽은 진행률 세기 → 큰 파일도 메모리에 통째로 안 들고 있음. 받는 중 창을 닫아도 계속 받음
let aiDl=null,aiDlGot=0,aiDlOn=null;
function aiDownload(){
  return aiDl||=(async()=>{
    const c=await caches.open(AI.CACHE);await aiSplitOld(c);const hits=await Promise.all(AI_FILES.map(f=>c.match(f.url)));
    aiDlGot=AI_FILES.reduce((s,f,i)=>s+(hits[i]?f.size:0),0);aiDlOn?.();
    for(let i=0;i<AI_FILES.length;i++){
      if(hits[i])continue;
      const f=AI_FILES[i],res=await fetch(f.url,{mode:"cors"});
      if(!res.ok||res.redirected)throw new Error("받기 실패 "+res.status);   // redirected = 로그인 화면으로 돌려보낸 것(잠근 주소에서 로그인 기간이 끝남)
      const [a,b]=res.body.tee(),put=c.put(f.url,new Response(a,{headers:{"Content-Type":res.headers.get("content-type")||"application/octet-stream"}}));
      const r=b.getReader();for(;;){const {done,value}=await r.read();if(done)break;aiDlGot+=value.length;aiDlOn?.()}
      await put;
    }
    try{await navigator.storage?.persist?.()}catch{}
    aiHave=true;setTimeout(()=>{aiPurged=false;aiPurge()},3000);   // 서비스워커가 저장을 마칠 틈을 주고 지움
  })().finally(()=>{aiDl=null});
}

// ── 엔진 켜기·내리기 ──
// 소리를 만드는 일(엔진 계산·다듬기)은 모두 따로 둔 일꾼 js/voice-worker.js에서(2026-12-27 제이쌤: 읽는 동안 화면이 버벅임)
// → 화면을 그리는 쪽은 부탁하고 받기만 해서, 소리를 만드는 동안에도 스크롤이 안 멈춤
let aiW=null,aiWN=0,aiWP=new Map(),aiUrls=null;   // 일꾼 · 부탁 번호 · 기다리는 답 · 엔진 파일 주소
let aiSes=false,aiEp="",aiLoading=null,aiStyles={},aiIdleT=0;   // aiSes = 엔진이 켜져 있나
function aiAsk(msg,move=[]){   // 일꾼에게 부탁하고 답을 기다림
  if(!aiW)return Promise.reject(new Error("엔진이 꺼져 있어요"));
  const id=++aiWN;return new Promise((res,rej)=>{aiWP.set(id,{res,rej});aiW.postMessage({...msg,id},move)});
}
function aiWorkerOn(){
  const w=aiW=new Worker("js/voice-worker.js?v="+(typeof APP_VERSION!=="undefined"?APP_VERSION:""));
  w.onmessage=({data:d})=>{const p=aiWP.get(d.id);if(!p)return;aiWP.delete(d.id);d.err?p.rej(new Error(d.err)):p.res(d)};
  w.onerror=e=>{if(aiW===w){aiSes=false;aiRelease(e.message||"일꾼이 멈췄어요")}};
}
function aiRelease(why){   // 일꾼을 끝냄 = 엔진이 쓰던 메모리도 모두 돌려줌
  const w=aiW,ps=[...aiWP.values()];aiW=null;aiWP.clear();aiStyles={};w?.terminate();
  for(const p of ps)p.rej(new Error(why||"엔진을 껐어요"));
}
function aiLoad(){
  if(aiSes)return Promise.resolve();
  return aiLoading||=(async()=>{
    aiUrls||={ort:await aiBlob("ort","text/javascript"),mjs:await aiBlob("glue","text/javascript"),wasm:await aiBlob("wasm","application/wasm")};   // 저장소의 엔진 파일을 blob 주소로 → 인터넷 없이도 됨
    const cfg=await (await aiFile("cfg")).json(),idx=await (await aiFile("idx")).json();
    const want=new URLSearchParams(location.search).get("ep");   // 시험용 ?ep=webgpu|wasm
    let last;
    for(const ep of want==="webgpu"||want==="wasm"?[want]:["webgpu","wasm"]){
      try{
        if(ep==="webgpu"&&!(navigator.gpu&&await navigator.gpu.requestAdapter()))throw new Error("WebGPU 없음");
        aiRelease();aiWorkerOn();
        await aiAsk({do:"init",ep,urls:aiUrls,cfg,idx,AI:{comma:AI.comma,maxLen:AI.maxLen,stopIn:AI.stopIn,titleIn:AI.titleIn,titleNum:AI.titleNum,calmMin:AI.calmMin,speedMax:AI.speedMax,titleSoft:AI.titleSoft}});
        for(const k of ["dp","te","ve","voc"]){const b=await aiBytes(k);await aiAsk({do:"model",k,bytes:b},[b.buffer])}
        await aiAsk({do:"warm",voice:"M2",style:await aiStyle("M2")});   // 첫 준비 운동(한 번만)
        aiStyles.M2=true;aiSes=true;aiEp=ep;
        break;
      }catch(e){console.warn("AI 목소리",ep,e);last=e;aiSes=false;aiRelease()}
    }
    if(!aiSes)throw last||new Error("엔진을 켤 수 없어요");
    if(!aiAutoSteps)aiAutoSteps=aiEp==="webgpu"?8:5;
    aiTouch();
  })().finally(()=>{aiLoading=null});
}
// 몇 분 안 쓰면 엔진을 메모리에서 내림(모델은 저장소에 그대로 → 다음엔 몇 초 만에 다시 켜짐)
function aiTouch(){clearTimeout(aiIdleT);aiIdleT=setTimeout(()=>{if(aiSrc||aiBusy||aiLoading){aiTouch();return}aiSes=false;aiRelease()},AI.idleMs)}
const aiStyle=async v=>aiStyles[v]?null:(await aiFile("v"+v)).json();   // 이 일꾼에게 이미 준 목소리면 null

// 우연값 고정(2026-12-25 제이쌤, 요 1:20~24를 들어 보고 고름): 같은 글은 늘 같은 말투로 → 절마다 감정이 휙 바뀌는 것을 줄임. 말투가 이상하면 AI_SEED만 바꿔 보기
const AI_SEED=1;
// 다시 읽기 목록: 1번으로 읽으면 발음이 뭉개지거나 이상하게 쉬는 절만 다른 번호로. "책.장.절"(모두 0부터): 번호 — 이상한 절을 찾으면 여기 한 줄 더하기
const AI_SEED_FIX={
  "42.0.0":2,    // 요 1:1 "함께 계셨으니"가 "함게셨으니"로 들림
  "18.118.16":2, // 시 119:17 "하소서"가 "하소소서"로 들림(제이쌤 폰, M2·0.8배·품질 5)
  "10.0.36":3,   // 왕상 1:37 "함께 (긴 쉼) 계심 같이"
};
// 이 기기에서 [다시 읽기]로 고친 절(읽어 주기 창 맨 아래 작은 줄): "책.장.절|목소리|빠르기|품질" → 번호. 이 셋이 바뀌면 소리도 달라져서 같이 기억
const aiFix=(()=>{try{return JSON.parse(localStorage.getItem("aiFix"))||{}}catch{return {}}})();
const aiFixKey=it=>[it.ref.join("."),it.voice,it.speed,aiSteps()].join("|");
const aiSeedOf=it=>it.ref?aiFix[aiFixKey(it)]||AI_SEED_FIX[it.ref.join(".")]||AI_SEED:AI_SEED;
// ── 낭독본(소리로 읽을 글) ──
const aiNB={};
function aiBook(b){return aiNB[b]||=fetch(encodeURI(AI.NB+String(b+1).padStart(2,"0")+".json")+"?v="+(typeof APP_VERSION!=="undefined"?APP_VERSION:"")).then(r=>{if(!r.ok)throw new Error("낭독본 "+r.status);return r.json()}).catch(e=>{delete aiNB[b];throw e})}
async function aiVerseText(b,c,v){   // "" = 읽지 않는 절, null = 낭독본에 없음
  const ch=(await aiBook(b)).chapters?.[c],x=ch&&(ch.verses[v]?.v===v+1?ch.verses[v]:ch.verses.find(y=>y.v===v+1));
  return x?(x.skip?"":x.text):null;
}
const aiTitleText=async(b,c)=>(await aiBook(b)).chapters?.[c]?.title||null;
// 읽을 것 하나: 절(ref) · 장 제목(title) · 그냥 글(미리 듣기 등)
function aiItem(opt,text){
  const sp=aiSpeed();
  if(opt.title){const [b,c]=opt.title;return {id:`t${b}.${c}`,voice:aiVoiceFor(b),speed:sp,title:[b,c],text:()=>aiTitleText(b,c).catch(()=>null).then(t=>t||text)}}
  if(opt.ref){const [b,c,v]=opt.ref;return {id:`v${b}.${c}.${v}`,voice:aiVoiceFor(b),speed:sp,ref:[b,c,v],text:()=>aiVerseText(b,c,v).catch(()=>null).then(t=>t??opt.full??text)}}
  return {id:"x"+text,voice:aiVoiceFor(st.b||0),speed:sp,text:()=>Promise.resolve(text)};
}

// ── 만든 소리 보관 + 한 줄로 만들기(지금 읽을 것이 미리 만들기보다 먼저) ──
const aiBufs=new Map();   // 열쇠 → {p:Promise<AudioBuffer|null>, q:줄에 서 있으면, t:마지막 쓴 때}
const aiQueue=[];let aiBusy=false;
const aiKey=it=>[it.voice,it.speed,aiQ(),it.id].join("|");
function aiGet(it,urgent){
  const k=aiKey(it);let e=aiBufs.get(k);
  if(urgent)for(let i=aiQueue.length-1;i>=0;i--){const q=aiQueue[i];if(q.k!==k){aiQueue.splice(i,1);aiBufs.delete(q.k);q.res(null)}}   // 다른 곳으로 옮겼으면 옛 미리 만들기는 버림
  if(e){e.t=performance.now();if(urgent&&e.q){const i=aiQueue.indexOf(e.q);if(i>0){aiQueue.splice(i,1);aiQueue.unshift(e.q)}}if(urgent&&!e.d)aiW?.postMessage({do:"hurry"});return e.p}
  e={t:performance.now(),q:null};
  e.p=new Promise((res,rej)=>{e.q={k,it,res,rej}});e.p.catch(()=>{});
  urgent?aiQueue.unshift(e.q):aiQueue.push(e.q);
  aiBufs.set(k,e);
  if(aiBufs.size>12){const old=[...aiBufs].filter(([,x])=>!x.q).sort((a,b)=>a[1].t-b[1].t);for(const [kk] of old.slice(0,aiBufs.size-12))aiBufs.delete(kk)}
  aiPump();return e.p;
}
async function aiPump(){
  if(aiBusy)return;aiBusy=true;
  try{while(aiQueue.length){const q=aiQueue.shift(),e=aiBufs.get(q.k);if(e)e.q=null;try{const b=await aiMake(q.it);if(e)e.d=b?.duration||.01;q.res(b)}catch(err){aiBufs.delete(q.k);q.rej(err)}}}
  finally{aiBusy=false}
}
// 살살 만들기(js/voice-worker.js aiCalm): 이 절을 읽을 차례까지 남은 시간의 60% 안에 끝나게 쉬어 가며. 빠듯하면 조금(.2)만 쉼 — 읽을 차례가 되면 hurry로 바로 서두름
let aiLeft=0;   // 읽을 차례까지 남은 시간(초) = 일꾼의 마감
function aiCalmFor(it,text){
  if(!aiAt||!aiRtf||!it.ref||!aiSrc&&performance.now()-aiLastEnd>5000)return 0;   // 소리 사이의 쉼에서 시작해도 살살
  let left=Math.max(0,aiAt.len-(aiAc.currentTime-aiAt.t0)),n=0;
  for(const x of aiNext(aiAt.job.it)){left+=.6;if(x.id===it.id)break;if(++n>5)return AI.calmMin;left+=aiBufs.get(aiKey(x))?.d||0}   // 그 사이에 읽을 것(장 제목 포함)과 쉼도 남은 시간(2026-12-28)
  aiLeft=left;const need=autoSecsBase(text,"ko")/Math.max(1,Math.min(AI.speedMax,it.speed))/aiRtf;
  return left<need?0:Math.max(AI.calmMin,Math.min(2.5,.6*left/need-1));   // 빠듯해도 조각 사이에 화면 그릴 틈은 줌. 아예 모자라면(아주 느린 폰) 바로 — 목소리가 더 늦어지지 않게
}
async function aiMake(it){
  const text=await it.text();
  if(!text||ttsSkip(text))return null;
  await aiLoad();
  const calm=aiCalmFor(it,text),r=await aiAsk({do:"make",text,title:!!it.title,voice:it.voice,style:await aiStyle(it.voice),steps:aiSteps(),calm,left:aiLeft*1000,speed:it.speed,seed:it.title?1:aiSeedOf(it)});
  aiStyles[it.voice]=true;
  // 쉬엄쉬엄 만든 건 조금 느리게 재어져서(약 1.3배) 고쳐 보고, 폰이 정말 느려졌을 때만(뜨거울 때 등) 씀 — 느린 줄 알고 품질을 내리지 않게
  const slow=!calm||r.sec*1300/r.ms<Math.max(aiRtf*.7,1.1*Math.max(1,aiSpeed()/AI.speedMax));   // 뒤의 것 = 읽는 빠르기를 못 따라올 때
  if(!it.title&&(slow||aiAutoSteps<8))aiTune(calm?r.sec*1.3:r.sec,r.ms,!slow);
  aiTouch();
  const wav=r.wav,sr=r.sr,rest=(it.title?AI.gap.title:/[,，、]["'”’)\]]*\s*$/.test(text)?AI.gap.comma:AI.gap.stop)/it.speed;
  const ab=new AudioBuffer({length:wav.length+Math.floor(rest*sr),numberOfChannels:1,sampleRate:sr});ab.copyToChannel(wav,0);
  return ab;
}
let aiTitles=false;   // 장 제목도 읽는 화면(통독)이면 다음 장 제목도 미리
function* aiNext(it){   // 이것 다음에 읽을 것들을 차례로(장 끝이면 다음 장 제목·첫 절)
  let b,c,v;
  if(it.ref)[b,c,v]=it.ref;else if(it.title){[b,c]=it.title;v=-1}else return;
  for(;;){
    if(++v>=vCount("ko",b,c)){v=-1;if(++c>=chCount(b)){c=0;if(++b>=KO.length)return}if(aiTitles)yield aiItem({title:[b,c]},"");continue}
    yield aiItem({ref:[b,c,v]},"");
  }
}
function aiAhead(it){   // 지금 읽는 것 다음 1~2절을 미리. 장 제목은 짧아서 절 수에 안 넣음 → 장이 넘어갈 때 2절까지 준비됨(2026-12-28)
  let n=0;for(const x of aiNext(it)){aiGet(x,false);if(x.ref&&++n>=AI.ahead)return}
}

// ── 틀기 ──
let aiLast=null;   // 마지막으로 읽은 절 [책,장,절]
let aiAt=null;   // 지금 트는 소리 {job, 시작한 때(소리 시계), 길이}
let aiAc=null,aiSrc=null,aiJob=null,aiLastEnd=-1e9;
function aiCtx(){
  if(!aiAc)aiAc=new (window.AudioContext||window.webkitAudioContext)();
  if(aiAc.state==="suspended"&&document.visibilityState==="visible")aiAc.resume().catch(()=>{});
  return aiAc;
}
// 앱 소리 크기(2026-12-26, 설정창 속도 상자): st.vol 0~100(없으면 100). AI 목소리는 읽는 중에도 바로, 기기 음성은 다음 절부터
let aiOut=null;
const ttsVol=()=>typeof st.vol==="number"?Math.max(0,Math.min(100,st.vol))/100:1;
function ttsVolSet(){if(aiOut)aiOut.gain.setTargetAtTime(ttsVol(),aiAc.currentTime,.03)}
function aiPlay(job,buf){
  const ac=aiCtx(),src=ac.createBufferSource(),g=ac.createGain();src.buffer=buf;
  const off=job.frac>0?Math.max(0,Math.min(buf.duration-.05,job.frac*buf.duration-.1)):0;   // 잠깐 멈췄다 이어 읽기 = 만든 소리를 그 자리부터(다시 안 만듦)
  if(performance.now()-aiLastEnd>1500){const t=ac.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+AI.fade)}   // 켤 때 0.3초 페이드인(절과 절 사이는 안 함)
  if(!aiOut){aiOut=ac.createGain();aiOut.gain.value=ttsVol();aiOut.connect(ac.destination)}
  src.connect(g);g.connect(aiOut);
  src.onended=()=>{if(aiSrc!==src)return;aiSrc=null;aiLastEnd=performance.now();if(aiJob===job)aiJob=null;aiTouch();job.on.end?.()};
  if(job.it.ref)aiLast=job.it.ref;
  aiSrc=src;aiAt={job,t0:ac.currentTime-off,len:buf.duration};src.start(0,off);job.on.start?.();
}
// 화면이 꺼지면 멈춤 → 돌아오면 이어서(2026-12-24 제이쌤: 화면 끄고 듣기는 나중에)
document.addEventListener("visibilitychange",()=>{if(!aiAc)return;if(document.visibilityState==="hidden"){if(aiAc.state==="running")aiAc.suspend().catch(()=>{})}else if(aiAc.state==="suspended")aiAc.resume().catch(()=>{})});
async function aiRun(job){
  try{
    if(!aiSes){if(!await aiPrepare(job)||job.dead)return}
    const buf=await aiGet(job.it,true);
    if(job.dead)return;
    if(!buf){aiJob=null;job.on.end?.();return}   // 읽을 글이 없는 절
    aiPlay(job,buf);aiAhead(job.it);
  }catch(e){if(!job.dead){console.warn("AI 목소리",e);aiFail(job,e)}}
}
// 이 절 다시 읽기(제이쌤용, 2026-12-25): 다음 번호로 다시 만들어 들려주고 기억. 읽는 중이면 그 뒤 읽던 절을 처음부터 이어 읽음
function aiRedo(ref){
  const text=verse("ko",...ref),it=aiItem({ref},text),k=aiFixKey(it),n=aiSeedOf(it)%9+1;
  aiFix[k]=n;stash("aiFix",aiFix);aiBufs.delete(aiKey(it));
  const old=aiJob;aiCtx();
  if(old)old.dead=true;
  if(aiSrc){const s=aiSrc;aiSrc=null;s.onended=null;try{s.stop()}catch{}}
  const go=j=>{aiJob=j;aiRun(j)},again=x=>({...old,...x,frac:0,dead:false});
  if(old&&old.it.id===it.id)go(again({it}));
  else go({text,opt:{ref},it,frac:0,dead:false,on:{end:()=>{if(old)go(again({}))},error:e=>old?.on.error?.(e)}});
  return n;
}
async function aiPrepare(job){
  if(await aiHaveAll()){
    const tm=setTimeout(()=>{if(!job.dead)toast("AI 목소리를 켜는 중이에요…",3000)},700);
    try{await aiLoad()}finally{clearTimeout(tm)}
    return true;
  }
  return aiAskDownload(job);
}
function aiUseWeb(job){
  voiceUse("web");
  if(job&&!job.dead){aiJob=null;VOICE_ENGINES.web.speak(job.text,"ko",job.opt,job.on)}
  toast("기기 기본 음성으로 읽어요 — 🔊를 길게 누르면 AI 목소리로 바꿀 수 있어요",3500);
}

// ── 창: 모델 받기 · 실패 ──
(()=>{const s=document.createElement("style");s.textContent=`
.ai-dlg{width:min(320px,calc(100vw - 32px))}
.ai-dlg .ai-body p{margin:10px 0 0;font-size:14px;line-height:1.55}
.ai-dlg .ai-why{color:var(--muted);font-size:12.5px!important}
.ai-dlg .ask-row{flex-direction:column;margin-top:14px}
.ai-dlg .ask-row button{display:flex;align-items:center;justify-content:center;text-align:center}
.ai-bar{height:10px;border-radius:6px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden;margin:14px 0 6px}
.ai-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e2bd62,#b8862a);transition:width .2s}
.ai-num{display:flex;justify-content:center;font-size:12.5px;color:var(--muted)}
.ai-seg{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px;margin:0 0 6px}
.ai-seg button.opt{min-height:40px;padding:4px 6px;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:14px;white-space:nowrap}
.ai-redo{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:10px;font-size:12px;color:var(--muted)}
.ai-redo span{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.ai-redo button{flex:none;min-height:30px;min-width:28px;padding:0 7px;font-size:12px;border-radius:8px;display:flex;align-items:center;justify-content:center;box-shadow:none}
.ai-note{white-space:pre-line;margin:10px 0 0!important;font-size:11.5px!important;line-height:1.45!important;color:var(--muted);text-align:center}
`;document.head.append(s)})();
let aiDlgNow=null;
function aiDlg(title,onX,job){
  aiDlgNow?.close();
  const shade=el("div",{className:"ask-shade ai-shade",onclick:()=>d.x()}),body=el("div",{className:"ai-body"});
  const box=el("div",{className:"ask-box ai-dlg"},el("div",{className:"x-head"},el("b",{textContent:title}),xBox(()=>d.x())),body);
  box.setAttribute("role","dialog");box.setAttribute("aria-label",title);
  const d={job,onX,
    x(){d.close();d.onX?.()},
    close(){shade.remove();box.remove();if(aiDlgNow===d)aiDlgNow=null},
    set(...kids){body.textContent="";body.append(...kids)}};
  document.body.append(shade,box);aiDlgNow=d;return d;
}
const aiBtns=(...bs)=>el("div",{className:"ask-row"},...bs.map(([t,fn,on])=>el("button",{type:"button",className:on?"on":"",textContent:t,onclick:fn})));
function aiAskDownload(job){
  return new Promise(res=>{
    const d=aiDlg("AI 목소리 받기",()=>{res(false);job.on.error?.("cancel")},job);
    const ask=why=>d.set(
      el("p",{textContent:`처음 한 번 AI 목소리(약 ${aiMB(AI_TOTAL)}MB)를 받아야 해요.`}),
      el("p",{textContent:"와이파이에서 받아 주세요. 받은 뒤엔 인터넷 없이도 읽어 드려요."}),
      ...(why?[el("p",{className:"ai-why",textContent:why})]:[]),
      aiBtns([why?"다시 시도":"받기",get,true],["기기 기본 음성으로",()=>{d.close();res(false);aiUseWeb(job)}]),
      el("p",{className:"ai-note",textContent:AI.notice}));
    const get=async()=>{
      const bar=el("i"),num=el("span"),msg=el("p",{textContent:"AI 목소리를 받는 중이에요. 화면을 켜 둔 채 기다려 주세요."});
      d.set(msg,el("div",{className:"ai-bar"},bar),el("div",{className:"ai-num"},num),el("p",{className:"ai-note",textContent:AI.notice}));
      d.onX=()=>{res(false);job.on.error?.("cancel");toast("닫아도 계속 받아요 — 다 받으면 알려 드릴게요",3000)};   // 받는 중 닫기 = 창만 숨김
      aiDlOn=()=>{bar.style.width=Math.min(100,aiDlGot/AI_TOTAL*100)+"%";num.textContent=`${aiMB(aiDlGot)} / ${aiMB(AI_TOTAL)} MB`};
      try{
        await aiDownload();
        msg.textContent="음성 엔진을 켜는 중이에요…";bar.style.width="100%";
        await aiLoad();
        const alive=aiDlgNow===d&&!job.dead;
        d.close();
        if(alive)res(true);else toast("AI 목소리 준비가 끝났어요 — 🔊를 누르면 읽어 드려요",3500);
      }catch(e){
        console.warn("AI 목소리 받기",e);
        if(aiDlgNow===d){d.onX=()=>{res(false);job.on.error?.("cancel")};ask((e instanceof TypeError?"인터넷 연결이 끊겨서":"받다가")+" 멈췄어요. 받은 만큼은 남아 있어서 이어서 받아요.")}
        else toast("AI 목소리를 다 받지 못했어요 — 🔊를 누르면 이어서 받아요",3500);
      }finally{aiDlOn=null}
    };
    ask("");
  });
}
function aiFail(job,e){
  const d=aiDlg("AI 목소리가 멈췄어요",()=>job.on.error?.("cancel"),job);
  d.set(el("p",{textContent:"소리를 만들지 못했어요. 다시 해 볼까요, 기기 기본 음성으로 읽을까요?"}),
    el("p",{className:"ai-why",textContent:"("+String(e?.message||e).slice(0,80)+")"}),
    aiBtns(["다시 시도",()=>{d.close();aiSes=false;aiRelease();aiBufs.clear();aiQueue.length=0;if(!job.dead){aiJob=job;aiRun(job)}},true],
           ["기기 기본 음성으로",()=>{d.close();aiUseWeb(job)}]));
}

VOICE_ENGINES.ai={
  name:"AI 목소리",
  ready:()=>aiSupported(),
  voices(lang){return lang==="en"?VOICE_ENGINES.web.voices(lang):AI.VOICES.map(n=>({name:n,lang:"ko"}))},
  onVoices(fn){VOICE_ENGINES.web.onVoices(fn)},
  speak(text,lang,opt,on){
    if(lang==="en")return VOICE_ENGINES.web.speak(text,lang,opt,on);   // 낭독본은 한글만 → 영어는 기기 음성
    if(opt.title)aiTitles=true;
    const job={text,opt,on,it:aiItem(opt,text),frac:opt.len>0?(opt.from||0)/opt.len:0,dead:false};
    aiJob=job;aiCtx();   // 누른 순간에 소리 상자를 켜 둬야 폰이 소리를 허락해요
    aiRun(job);
  },
  stop(){
    if(aiJob){aiJob.dead=true;aiJob=null}
    if(aiSrc){const s=aiSrc;aiSrc=null;try{s.onended=null;s.stop()}catch{}aiLastEnd=performance.now()}
    if(aiDlgNow?.job?.dead&&!aiDl)aiDlgNow.close();   // 멈춘 절의 물음 창은 닫음(받는 중이면 그대로)
    VOICE_ENGINES.web.stop();
  },
  // 지금 읽는 절을 얼마나 읽었나(0~1) = 실제로 나오는 소리의 시계. 소리를 만드는 중이면 0(화면도 기다림)
  pos(){
    if(!aiJob)return null;   // 영어 등 기기 음성으로 읽는 중
    if(!aiSrc||aiAt?.job!==aiJob)return aiJob.frac||0;
    return Math.max(0,Math.min(1,(aiAc.currentTime-aiAt.t0)/aiAt.len));
  },
  // 지금 나오는 소리의 길이(초). 0 = 아직 소리를 준비하는 중, null = 모름
  len(){return !aiJob?null:aiSrc&&aiAt?.job===aiJob?aiAt.len:0}
};
// AI 엔진 받기·지우기(설정창 속도 상자가 씀, 2026-12-26). known = 다 받아 둠, busy = 받는 중, pct = 받은 만큼(%)
const ttsPack={
  get ok(){return aiSupported()},get mb(){return aiMB(AI_TOTAL)},get known(){return !!aiHave},get busy(){return !!aiDl},
  get pct(){return Math.min(100,aiDlGot/AI_TOTAL*100)},
  have:()=>aiHaveAll(),get:()=>aiDownload(),
  async del(){
    if(aiDl)throw new Error("받는 중");
    ttsStop();clearTimeout(aiIdleT);aiQueue.length=0;
    for(let i=0;i<40&&(aiBusy||aiLoading);i++)await new Promise(r=>setTimeout(r,100));   // 만들던 소리가 끝나길 잠깐 기다림
    aiSes=false;aiBufs.clear();aiRelease();
    aiPurged=false;await aiPurge();await caches.delete(AI.CACHE);aiHave=false;aiDlGot=0;   // 메모·형광펜(localStorage)은 그대로
  }
};
let VOICE_ENGINE_ID="ai";   // 기본 엔진(2026-12-24 = AI 목소리). 사용자가 '기기 음성'을 고르면(st.ttsEng="web") 그것으로
const voiceEngineId=()=>VOICE_ENGINE_ID==="ai"&&(st.ttsEng==="web"||!aiSupported())?"web":VOICE_ENGINE_ID;
const voiceEngine=()=>VOICE_ENGINES[voiceEngineId()]||VOICE_ENGINES.web;
function voiceUse(id){ttsStop();st.ttsEng=id;stash("pos",st)}
// 자동넘김을 켜면 AI 엔진만 미리 메모리에(모델을 받아 둔 경우만, 물어보지 않음). ref = [책,장,절]이면 그 절부터 1~2절 소리도 미리
// title = 장 맨 위라 장 제목부터 읽을 차례(통독)면 제목을 먼저
function ttsWarm(ref,title){
  if(voiceEngineId()!=="ai")return;
  aiHaveAll().then(h=>{if(!h)return;aiTouch();return aiLoad().then(()=>{
    if(!ref)return;
    if(title){aiTitles=true;aiGet(aiItem({title:ref.slice(0,2)}),false)}
    aiGet(aiItem({ref}),false);if(!title)aiAhead({ref});
  })}).catch(()=>{});
}
const ttsAI=()=>voiceEngineId()==="ai";
// 읽어 주기 창의 AI 부분(성경읽기·카드·통독이 같이 씀). mark = 바뀌었다고 [적용]에 알림
const aiSeg=(items,cur,pick)=>el("div",{className:"ai-seg",style:"--n:"+Math.min(3,items.length)},...items.map(([v,t])=>el("button",{type:"button",className:"opt"+(cur===v?" on":""),textContent:t,onclick:()=>pick(v)})));
function ttsEngSeg(onSwitch){   // [AI 목소리 | 기기 음성]
  const box=el("div"),draw=()=>{box.textContent="";box.append(aiSeg([["ai","AI 목소리"],["web","기기 음성"]],st.ttsEng==="web"?"web":"ai",v=>{if((st.ttsEng==="web"?"web":"ai")===v)return;st.ttsEng=v;stash("pos",st);draw();onSwitch?.()}))};
  draw();return box;
}
function ttsAiPart(mark){
  const box=el("div",{className:"ai-set"});
  const set=(k,v)=>{st[k]=v;stash("pos",st);draw();mark?.()};
  // 맨 아래 작은 줄(제이쌤용): ‹ 1:1 · 1번 › [다시 읽기] [고친 절 복사] — 창을 연 때 읽던 절부터, ‹ ›로 앞뒤 절
  let ref=aiLast&&aiLast[0]===st.b&&aiLast[1]===st.c?[...aiLast]:[st.b,st.c,0];
  const redo=()=>{
    const b=(t,label,fn)=>{const x=el("button",{type:"button",textContent:t,onclick:fn});x.setAttribute("aria-label",label);return x};
    const go=d=>{const v=ref[2]+d;if(v>=0&&v<vCount("ko",ref[0],ref[1])){ref=[ref[0],ref[1],v];draw()}};
    const n=Object.keys(aiFix).length,row=el("div",{className:"ai-redo"},b("‹","앞 절",()=>go(-1)),
      el("span",{textContent:`${ref[1]+1}:${ref[2]+1} · ${aiSeedOf(aiItem({ref},""))}번`}),b("›","다음 절",()=>go(1)),
      b("다시 읽기","이 절을 다른 번호로 다시 읽기",()=>{aiRedo(ref);draw()}));
    if(n)row.append(b("복사 "+n,"고친 절 목록 복사",()=>{
      const t=Object.entries(aiFix).map(([k,x])=>{const [r,...o]=k.split("|"),[B,C,V]=r.split(".").map(Number);return `${KO[B]} ${C+1}:${V+1} → ${x}번 (${o.join(" · ")})`}).join("\n");
      navigator.clipboard?.writeText(t).then(()=>toast("고친 절 목록을 복사했어요"),()=>toast("복사하지 못했어요"));
    }));
    return row;
  };
  const draw=()=>{
    box.textContent="";
    const fixed=st.aiVm==="fixed";
    box.append(el("b",{className:"spd-hd",textContent:"읽는 사람"}),
      aiSeg([["auto","자동 (책마다)"],["fixed","고정"]],fixed?"fixed":"auto",v=>{if(v==="fixed"&&!AI.VOICES.includes(st.aiV))st.aiV=aiBookVoice(st.b);set("aiVm",v)}));
    if(fixed)box.append(aiSeg(AI.VOICES.map(v=>[v,aiVoiceName(v)]),st.aiV,v=>set("aiV",v)));
    else box.append(el("p",{className:"spd-note",textContent:`지금 ${KO[st.b]}: ${aiVoiceName(aiBookVoice(st.b))}`}));
    box.append(el("b",{className:"spd-hd",textContent:"품질"}),
      aiSeg([["auto","자동"],["fast","빠르게"],["clear","또렷하게"]],aiQ(),v=>set("aiQ",v)),
      el("p",{className:"spd-note",textContent:aiQ()==="fast"?"소리를 빨리 만들어요. 느린 기기에 좋아요.":aiQ()==="clear"?"더 또렷하지만 만드는 데 오래 걸려요.":"기기에 맞춰 무겁지 않게, 되도록 좋게."}),redo());
  };
  draw();return box;
}
// 목소리 높낮이 줄(2026-12-20): [−] 보통 [+] — 0.1씩, 0.5~1.5. 삼성 폰은 남자 목소리를 골라도 브라우저가 기본(여자) 목소리로 읽어서, 낮게 하면 차분하게
function pitchRow(onChange){
  const val=el("b",{className:"spd-val pitch-val"}),show=()=>{const p=st.ttsPitch||1,n=Math.round((p-1)*10);val.textContent=n?(n<0?"낮게 ":"높게 ")+Math.abs(n):"보통"};
  const set=x=>{st.ttsPitch=Math.round(Math.min(1.5,Math.max(.5,x))*10)/10;stash("pos",st);show();onChange?.()};
  const b=(txt,d,label)=>{const x=el("button",{type:"button",className:"spd-btn",textContent:txt,onclick:()=>set((st.ttsPitch||1)+d)});x.setAttribute("aria-label",label);return x};
  show();
  return el("div",{className:"spd-row"},b("−",-.1,"목소리 낮게"),val,b("+",.1,"목소리 높게"));
}
// 설정창 톱니 '속도·목소리' 상자의 목소리 부분(js/setpanel.js가 씀, 2026-12-28): [AI 목소리 | 기기 음성] → AI면 읽는 사람·품질, 기기 음성이면 높낮이·목록
// playing() = 지금 읽어 주는 중인가, onSwitch = 목소리 종류를 바꾼 뒤
function ttsVoicePart({lang,playing,onSwitch}){
  const key=lang==="en"?"ttsVe":"ttsVk",list=el("div",{className:"voice-list"});
  const sample=el("button",{type:"button",className:"vo-try",textContent:"▶ 미리 듣기",onclick:()=>{
    if(playing()){toast("읽는 중이에요 — 바꾼 것은 다음 절부터 들려요");return}
    ttsSample(lang);
  }});
  const draw=()=>{
    const vs=ttsVoices(lang),cur=st[key]||"";list.textContent="";
    const opt=(label,name)=>el("button",{type:"button",className:"opt"+(cur===name?" on":""),textContent:label,onclick:()=>{st[key]=name;stash("pos",st);draw()}});
    // 폰이 알려 주는 목소리가 1개 이하면(삼성 폰에 흔해요) '폰 기본'과 같은 목소리라 골라도 안 바뀌어요 → 버튼 대신 폰 설정에서 바꾸는 법(2026-12-20)
    if(vs.length<=1){
      if(st[key]){st[key]="";stash("pos",st)}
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
  const webPart=el("div",{},el("b",{className:"spd-hd",textContent:"목소리 높낮이"}),pitchRow(),el("b",{className:"spd-hd",textContent:"읽는 사람"}),list),aiPart=ttsAiPart();
  const show=()=>{const ai=lang==="ko"&&ttsAI();aiPart.hidden=!ai;webPart.hidden=ai};
  show();
  return el("div",{},el("div",{className:"lab vo-hd"},el("span",{textContent:lang==="en"?"목소리 (영어)":"목소리"}),sample),
    ...(lang==="ko"&&aiSupported()?[ttsEngSeg(()=>{show();onSwitch?.()})]:[]),aiPart,webPart);
}

// ── 세 화면이 쓰는 이름 ──
const ttsReady=()=>{try{return !!voiceEngine().ready()}catch{return false}};
const ttsSkip=t=>{t=String(t||"").trim();return !t||/^\(.*\)$/.test(t)};   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 안 읽음
const ttsVoices=lang=>{try{return voiceEngine().voices(lang)||[]}catch{return []}};
const ttsOnVoices=fn=>{try{voiceEngine().onVoices?.(fn)}catch{}};
const ttsOpt=lang=>({rate:TTS_RATE*(st.ttsSpd||1),pitch:st.ttsPitch||1,voice:(lang==="en"?st.ttsVe:st.ttsVk)||""});
// 지금 절을 얼마나 읽었나(0~1, 절 전체 기준). null = 모름(기기 음성) → 부르는 쪽이 예상 시간으로
const ttsPos=()=>{try{return ttsNow?voiceEngine().pos?.()??null:null}catch{return null}};
// 지금 절 소리의 길이(초). 0 = 소리를 준비하는 중, null = 모름(기기 음성)
const ttsLen=()=>{try{return ttsNow?voiceEngine().len?.()??null:null}catch{return null}};
/* ── 스크롤을 부드럽게(2026-12-28 제이쌤, 성경읽기·통독모드 같이) ──
   softPath = 길: [[때(초), 자리(px)],…]을 미리 다 알고, 앞뒤 h초의 평균 자리로 → 절마다 빠르기가 달라도(빈 줄·메모 포함) 경계에서 서서히 바뀜
   softClock = 시계: 목소리 위치(target)를 따라가되 자리를 옮기지 않고 '빠르기'만 서서히 올리고 내려서 맞춤. 뒤로는 안 감.
     hold = 다음 절 소리를 준비하는 중 → 0.8초까지는 가던 대로 흐르고, 더 길어지면 서서히 섬 */
const SOFT={h:1.5,pull:1.2,acc:1.2,coast:.8};   // h = 경계를 고르게 펴는 시간(초), pull = 맞추는 힘, acc = 빠르기가 1초에 바뀔 수 있는 만큼(배), coast = 소리를 기다리며 흐르는 시간(초)
function softPath(pts,h=SOFT.h){
  const n=pts.length,A=[0];for(let i=1;i<n;i++)A.push(A[i-1]+(pts[i][0]-pts[i-1][0])*(pts[i][1]+pts[i-1][1])/2);
  const seg=u=>{let i=1;while(i<n-1&&pts[i][0]<u)i++;return i};
  const at=u=>{if(u<=pts[0][0])return pts[0][1];if(u>=pts[n-1][0])return pts[n-1][1];const i=seg(u),[a,p]=pts[i-1],[b,q]=pts[i];return p+(q-p)*(u-a)/(b-a)};
  const sum=u=>u<=pts[0][0]?(u-pts[0][0])*pts[0][1]:u>=pts[n-1][0]?A[n-1]+(u-pts[n-1][0])*pts[n-1][1]:(i=>A[i-1]+(u-pts[i-1][0])*(pts[i-1][1]+at(u))/2)(seg(u));
  return u=>{const k=Math.min(h,u-pts[0][0]);return k<.02?at(u):(sum(u+k)-sum(u-k))/(2*k)};
}
function softClock(u,rate=0){
  let tg=u,wait=0;
  return {get u(){return u},get rate(){return rate},
    step(target,want,dt,hold=false){
      if(!hold){wait=0;tg=target}
      else if(wait<SOFT.coast&&rate>.05){wait+=dt;tg+=want*dt}
      else want=0;
      const lim=SOFT.acc*Math.max(1,want),a=SOFT.pull*SOFT.pull*(tg-u)+2*SOFT.pull*(want-rate);
      rate=Math.max(0,Math.min(Math.max(rate,want*1.6),rate+Math.max(-lim,Math.min(lim,a))*dt));
      return u+=rate*dt;
    }};
}
/* 장 처음(2026-12-28 제이쌤): 제목을 읽는 동안 금빛 줄이 위에서 멈춰 있다가 휙 내려오지 않게 —
   softDrop = 줄을 to까지, 남은 시간(left초)에 맞춰 서서히 내림. v = 지금 빠르기(px/초, 1절 읽기로 그대로 이어 줌)
   titleTimer = 제목 소리 + 쉼(gap초)이 앞으로 몇 초 남았나. 소리를 준비하는 중이면 예상 길이 그대로(줄은 천천히 가며 기다림) */
function softDrop(){let v=0;return {get v(){return v},step(y,to,left,dt){v+=((to-y)/Math.max(.4,left)-v)*(1-Math.exp(-dt/.3));return y+v*dt}}}
function titleTimer(text,gap){
  const t0=performance.now(),est=(.6+text.replace(/\s/g,"").length*AUTO_READ.ko)*ttsRatioNow();let end=0;
  return {end(){end=performance.now()},left(){
    const now=performance.now();if(end)return gap-(now-end)/1000;
    let L=null,p=0;try{const e=voiceEngine();L=e.len?.()??null;p=e.pos?.()??0}catch{}
    return gap+(L?L*(1-p):L===0?est:Math.max(0,est-(now-t0)/1000));
  }};
}
let ttsNow=null;   // {lang,b,c,v,done,fail}
let ttsRatio=1/(st.ttsSpd||1);   // 목소리 걸린 시간 ÷ 1배 읽는 시간(autoSecsBase)
/* 목소리 빠르기 기억(2026-12-24, 엔진마다): st.ttsR[엔진] = 빠르기 1배일 때의 ttsRatio. 빠르기·엔진을 바꾸면 거기에 맞춰 다시 계산
   → 통독 자동넘김이 읽어주기와 같은 빠르기로 흘러서, 자동넘김 → 읽어주기로 바꿀 때 덜 버벅여요 */
let ttsRatioSpd=st.ttsSpd||1,ttsRatioEng="";
function ttsRatioNow(){
  const e=voiceEngineId(),spd=st.ttsSpd||1;
  if(e!==ttsRatioEng){ttsRatioEng=e;ttsRatio=((st.ttsR||{})[e]||1)/spd;ttsRatioSpd=spd}
  else if(spd!==ttsRatioSpd){ttsRatio=ttsRatio*ttsRatioSpd/spd;ttsRatioSpd=spd}
  return ttsRatio;
}
// 한 번에 한 절. 끝나면 ttsNow.done(걸린 초, 못 쟀으면 null)
function ttsPlay(lang,b,c,v,done,fail,from=0){
  ttsStop();ttsRatioNow();
  const me={lang,b,c,v,done,fail};let t0=null;ttsNow=me;
  const full=verse(lang,b,c,v);
  try{voiceEngine().speak(full.slice(from),lang,{...ttsOpt(lang),ref:[b,c,v],from,len:full.length},{
    start:()=>{t0=performance.now()},
    end:()=>{if(ttsNow!==me)return;ttsNow=null;me.done?.(t0===null?null:(performance.now()-t0)/1000)},
    error:e=>{if(ttsNow!==me)return;ttsNow=null;me.fail?.(e)}
  })}catch{ttsNow=null;fail?.("speak")}
  return me;
}
// 장 제목 읽기(성경읽기 🔊, 2026-12-25): AI 목소리는 낭독본의 제목("요한복음,,, 제 일장."), 기기 음성은 아래 글. 멈추기는 ttsStop
const ttsNumKo=n=>{const D="일이삼사오육칠팔구";let o="";for(const [x,u] of [[100,"백"],[10,"십"],[1,""]]){const d=Math.floor(n/x)%10;if(d)o+=(d===1&&u?"":D[d-1])+u}return o};
const ttsTitleText=(lang,b,c)=>lang==="en"?(b===18?`Psalm ${c+1}.`:`${EN[b]}, chapter ${c+1}.`):`${KO[b]}, 제, ${ttsNumKo(c+1)}${b===18?"편":"장"}.`;
function ttsTitle(lang,b,c,done,fail){
  ttsStop();
  try{voiceEngine().speak(ttsTitleText(lang,b,c),lang,{...ttsOpt(lang),title:[b,c]},{end:()=>done?.(),error:e=>fail?.(e)})}catch{fail?.("speak")}
}
function ttsStop(){ttsNow=null;for(const e of Object.values(VOICE_ENGINES))try{e.stop()}catch{}}   // 엔진을 바꿔도 앞 엔진 소리가 남지 않게 모두
// 설정 창 ▶ 미리 듣기(읽는 중이 아닐 때만 부르기)
function ttsSample(lang){
  ttsStop();
  try{voiceEngine().speak(lang==="en"?"In the beginning God created the heavens and the earth.":"태초에 하나님이 천지를 창조하시니라",lang,ttsOpt(lang),{})}catch{}
}
const ttsLearn=(d,base)=>{if(d!=null&&base>0){ttsRatioNow();ttsRatio=Math.min(3,Math.max(.33,ttsRatio*.6+.4*d/base));(st.ttsR||={})[ttsRatioEng]=+(ttsRatio*ttsRatioSpd).toFixed(3);stash("pos",st)}};
const ttsFailToast=e=>e==="cancel"||toast("읽어 주기가 안 돼요("+e+") — 폰 설정의 '텍스트 음성 변환'을 확인해 주세요");

/* ── 듣기(음성인식, 통독모드 👂) — 2026-12-28 제이쌤 ──
   엔진은 '들은 글'만 넘겨요. 몇 절인지 맞추는 건 js/voice-follow.js. 엔진 바꾸기 = LISTEN_ENGINES에 하나 더하고 LISTEN_ENGINE_ID만 바꿈
   (스토어 앱으로 감싸면 폰 음성인식 플러그인 'capacitor', 인터넷 없이는 폰 안 모델 'local' 예정)
   밖에서 쓰는 이름: listenReady() · listenStart(lang,on) · listenStop() · listenOn()
     on.text(글, 확정여부, 다른 후보들, 듣기 번호)  글 = 이번 듣기가 시작된 뒤 지금까지 들은 것 전체. 듣기가 다시 켜지면 번호가 바뀌고 글은 처음부터
     on.state("듣는 중"|"다시 켜는 중"|"멈춤", 이유)   이유 = quiet(오래 조용함) · hidden(화면 꺼짐·가려짐)
     on.error(이유)   mic(마이크 허락 안 함) · net(인터넷) · nomic(마이크 없음) · no(이 브라우저는 못 함) — 부르고 나면 멈춰 있음 */
const LISTEN={idle:10,quiet:90,rest:250,cont:true};   // idle = 이만큼(초) 아무 말 없으면 '대기'(마이크는 켠 채 on.idle(true), 말이 들리면 on.idle(false)), quiet = 이만큼이면 끔(2026-12-29 제이쌤), rest = 저절로 끊겼을 때 다시 켜기 전 쉼(ms), cont = 계속 듣기
const LISTEN_ENGINES={
  web:{   // 크롬 음성인식(Web Speech) — 소리는 구글로 보내져 글로 바뀜, 인터넷 필요
    ready:()=>!!(self.SpeechRecognition||self.webkitSpeechRecognition),
    start(lang,h){   // h = {text,end,error,begin}. 한 번 듣기. 돌려주는 것 = 끊기 함수
      const R=new (self.SpeechRecognition||self.webkitSpeechRecognition)();let dead=false;
      R.lang=lang==="en"?"en-US":"ko-KR";R.continuous=LISTEN.cont;R.interimResults=true;R.maxAlternatives=3;
      R.onstart=()=>{if(!dead)h.begin()};
      R.onresult=e=>{if(dead)return;
        // 안드로이드 크롬은 같은 말을 점점 길게 되풀이해 줄 때가 있음 → 앞 것을 품은 글이면 갈아 끼움
        const parts=[];let last=null;const flat=t=>t.replace(/\s/g,"");
        for(const r of e.results){const t=r[0]?.transcript||"";if(!t.trim())continue;
          const p=parts[parts.length-1];if(p!==undefined&&flat(t).startsWith(flat(p)))parts.pop();
          parts.push(t);last=r}
        if(!last)return;
        const head=parts.slice(0,-1).join(" "),join=t=>(head+" "+t).trim();
        h.text(join(parts[parts.length-1]),last.isFinal,[...last].slice(1).map(a=>join(a.transcript)));
      };
      R.onerror=e=>{if(!dead)h.error(e.error)};
      R.onend=()=>{if(!dead){dead=true;h.end()}};
      R.start();
      return ()=>{dead=true;try{R.abort()}catch{}};
    }
  }
};
let LISTEN_ENGINE_ID="web";
let liNow=null,liSes=0;   // 지금 듣기 {on,lang,cut,…}
const listenReady=()=>!!LISTEN_ENGINES[LISTEN_ENGINE_ID]?.ready();
const listenOn=()=>!!liNow;
function listenStart(lang,on){
  listenStop();
  if(!listenReady()){on.error?.("no");return false}
  const me=liNow={on,lang,cut:null,t:0,quietT:0,idleT:0,idle:false,fails:0};
  const idle=x=>{if(me.idle!==x){me.idle=x;on.idle?.(x)}};
  const quiet=()=>{clearTimeout(me.idleT);idle(false);me.idleT=setTimeout(()=>{if(liNow===me)idle(true)},LISTEN.idle*1000);clearTimeout(me.quietT);me.quietT=setTimeout(()=>{if(liNow===me)liHalt("quiet")},LISTEN.quiet*1000)};
  const fail=why=>{if(liNow!==me)return;listenStop();on.error?.(why)};
  const once=()=>{
    if(liNow!==me)return;
    const ses=++liSes,t0=performance.now();let heard=false;
    const again=()=>{if(liNow!==me)return;me.cut=null;
      me.fails=heard||performance.now()-t0>1500?0:me.fails+1;   // 켜자마자 끊기기를 되풀이하면 점점 천천히, 8번이면 그만
      if(me.fails>8){fail(navigator.onLine===false?"net":"no");return}
      on.state?.("다시 켜는 중");me.t=setTimeout(once,LISTEN.rest*(1+me.fails*2))};
    try{me.cut=LISTEN_ENGINES[LISTEN_ENGINE_ID].start(lang,{
      begin:()=>{if(liNow===me)on.state?.("듣는 중")},
      text:(t,fin,alts)=>{if(liNow!==me)return;heard=true;quiet();on.text?.(t,fin,alts,ses)},
      error:e=>{if(e==="not-allowed"||e==="service-not-allowed")fail("mic");else if(e==="network")fail("net");else if(e==="audio-capture")fail("nomic");else if(e==="language-not-supported")fail("no")},   // no-speech·aborted = 곧 end가 와서 다시 켬
      end:again})}catch(e){console.warn("듣기",e);again()}
  };
  quiet();once();return true;
}
function liHalt(why){const on=liNow?.on;listenStop();on?.state?.("멈춤",why)}
function listenStop(){const me=liNow;if(!me)return;liNow=null;clearTimeout(me.t);clearTimeout(me.quietT);clearTimeout(me.idleT);me.cut?.()}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&liNow)liHalt("hidden")});   // 화면이 꺼지거나 가려지면 마이크도 끔
