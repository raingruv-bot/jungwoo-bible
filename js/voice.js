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
  ahead:2,               // 미리 만들 절 수
  idleMs:5*60*1000,      // 이만큼 안 쓰면 엔진을 메모리에서 내림
  fade:.3,               // 켤 때 페이드인(초)
// 절 뒤에 쉬는 시간(초, 빠르기 1배) — AI가 앞뒤에 붙인 조용한 부분(합쳐 약 1.1초)은 잘라 내고 이만큼만 쉼(2026-12-25 제이쌤: 절 끝마다 뚝 끊기는 느낌)
  gap:{comma:.15,stop:.5,title:.1},   // 쉼표로 이어지는 절 · 문장이 끝나는 절(. ? !) · 장 제목(뒤에 0.6초가 더 붙음). 귀에는 글자 여운까지 약 0.3~0.4초 더 길게 들림(재기: 시안/20261225-1615_realgap.mjs)
  stopIn:.3,             // 절 가운데 마침표 뒤에 더 쉬는 시간(초, 빠르기 1배) — 모두 합쳐 약 0.75초(2026-12-25 제이쌤이 들어 보고 고른 '3번')
  titleIn:.4,            // 장 제목에서 책 이름과 '제 N장' 사이 쉼(초)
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
  // 원래 모델을 시안/20261224-1730_quant.py로 바꾼 것. 깃허브는 한 파일 100MB까지라 40MB 조각으로 나눠 두고 aiBytes가 이어 붙임
  {k:"dp",  url:AI.FP+"duration_predictor.onnx",size:1993547},
  {k:"te",  url:AI.FP+"text_encoder.onnx",size:18474396},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.part1",size:41943040},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.part2",size:41943040},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.part3",size:41943040},
  {k:"ve",  url:AI.FP+"vector_estimator.onnx.part4",size:2905227},
  {k:"voc", url:AI.FP+"vocoder.onnx.part1",size:41943040},
  {k:"voc", url:AI.FP+"vocoder.onnx.part2",size:8867600},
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
let aiAutoSteps=0,aiRtf=0;   // 품질 '자동' = 기기가 넉넉히 따라오는 만큼(3~8). 빠르게 = 4, 또렷하게 = 10
const aiSteps=()=>aiQ()==="fast"?4:aiQ()==="clear"?10:(aiAutoSteps||5);
function aiTune(sec,ms){   // 소리 길이 ÷ 만든 시간(배)을 보고 '자동' 품질을 한 칸씩 올리거나 내림
  if(aiQ()!=="auto"||!(ms>0))return;
  const r=sec/(ms/1000);aiRtf=aiRtf?aiRtf*.6+r*.4:r;
  if(aiRtf<1.8&&aiAutoSteps>3)aiAutoSteps--;else if(aiRtf>3.5&&aiAutoSteps<8)aiAutoSteps++;
}
const aiSupported=()=>{try{return "caches" in self&&isSecureContext&&typeof WebAssembly==="object"&&!!(window.AudioContext||window.webkitAudioContext)}catch{return false}};

// ── 저장소(Cache Storage) ──
let aiHave=null;   // 모델을 다 받아 뒀나(한 번 보고 기억)
async function aiHaveAll(){
  if(aiHave)return true;
  try{const c=await caches.open(AI.CACHE),h=await Promise.all(AI_FILES.map(f=>c.match(f.url)));aiHave=h.every(Boolean);if(aiHave)aiPurge();return aiHave}catch{return false}
}
async function aiFile(k){const r=await (await caches.open(AI.CACHE)).match(AI_F[k].url);if(!r){aiHave=false;throw new Error("모델 파일이 없어요")}return r}
async function aiBytes(k){   // 조각이 여러 개면 순서대로 이어 붙임
  const fs=AI_FILES.filter(f=>f.k===k),c=await caches.open(AI.CACHE),bufs=[];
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
    const mine=AI_FILES.filter(f=>f.url.startsWith(AI.FP)).map(f=>f.url);
    for(const n of await caches.keys()){if(n===AI.CACHE)continue;const c=await caches.open(n);for(const u of mine)await c.delete(u)}
    const c=await caches.open(AI.CACHE);for(const u of AI_OLD)await c.delete(u);
  }catch{}
}
const aiBlob=async(k,type)=>URL.createObjectURL(new Blob([await aiBytes(k)],{type}));
// 받기: 한쪽은 저장소로, 한쪽은 진행률 세기 → 큰 파일도 메모리에 통째로 안 들고 있음. 받는 중 창을 닫아도 계속 받음
let aiDl=null,aiDlGot=0,aiDlOn=null;
function aiDownload(){
  return aiDl||=(async()=>{
    const c=await caches.open(AI.CACHE),hits=await Promise.all(AI_FILES.map(f=>c.match(f.url)));
    aiDlGot=AI_FILES.reduce((s,f,i)=>s+(hits[i]?f.size:0),0);aiDlOn?.();
    for(let i=0;i<AI_FILES.length;i++){
      if(hits[i])continue;
      const f=AI_FILES[i],res=await fetch(f.url,{mode:"cors"});
      if(!res.ok)throw new Error("받기 실패 "+res.status);
      const [a,b]=res.body.tee(),put=c.put(f.url,new Response(a,{headers:{"Content-Type":res.headers.get("content-type")||"application/octet-stream"}}));
      const r=b.getReader();for(;;){const {done,value}=await r.read();if(done)break;aiDlGot+=value.length;aiDlOn?.()}
      await put;
    }
    try{await navigator.storage?.persist?.()}catch{}
    aiHave=true;setTimeout(()=>{aiPurged=false;aiPurge()},3000);   // 서비스워커가 저장을 마칠 틈을 주고 지움
  })().finally(()=>{aiDl=null});
}

// ── 엔진 켜기·내리기 ──
let aiOrt=null,aiCfg=null,aiIdx=null,aiSes=null,aiEp="",aiLoading=null,aiStyles={},aiIdleT=0;
function aiRelease(s){if(s)for(const x of Object.values(s))try{x.release?.()}catch{}}
function aiLoad(){
  if(aiSes)return Promise.resolve();
  return aiLoading||=(async()=>{
    if(!aiOrt){
      const o=await import(await aiBlob("ort","text/javascript"));   // 저장소의 엔진 파일을 blob 주소로 → 인터넷 없이도 됨
      o.env.wasm.wasmPaths={mjs:await aiBlob("glue","text/javascript"),wasm:await aiBlob("wasm","application/wasm")};
      o.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;   // GitHub Pages는 스레드 하나
      aiOrt=o;
    }
    aiCfg||=await (await aiFile("cfg")).json();aiIdx||=await (await aiFile("idx")).json();
    const want=new URLSearchParams(location.search).get("ep");   // 시험용 ?ep=webgpu|wasm
    let last;
    for(const ep of want==="webgpu"||want==="wasm"?[want]:["webgpu","wasm"]){
      const s={};
      try{
        if(ep==="webgpu"&&!(navigator.gpu&&await navigator.gpu.requestAdapter()))throw new Error("WebGPU 없음");
        if(ep==="wasm"&&!aiOrt.env.__used)aiOrt.env.wasm.proxy=true;   // WASM은 뒤쪽 일꾼(worker)에서 → 소리를 만드는 동안 화면이 안 멈춤
        aiOrt.env.__used=1;for(const k of ["dp","te","ve","voc"])s[k]=await aiOrt.InferenceSession.create(await aiBytes(k),{executionProviders:[ep],graphOptimizationLevel:"all"});
        aiSes=s;aiEp=ep;aiStyles={};
        await aiSynthOne("안녕하세요.",await aiStyle("M2"),2,1);   // 첫 준비 운동(한 번만)
        break;
      }catch(e){console.warn("AI 목소리",ep,e);last=e;aiRelease(s);aiSes=null}
    }
    if(!aiSes)throw last||new Error("엔진을 켤 수 없어요");
    if(!aiAutoSteps)aiAutoSteps=aiEp==="webgpu"?8:5;
    aiTouch();
  })().finally(()=>{aiLoading=null});
}
// 몇 분 안 쓰면 엔진을 메모리에서 내림(모델은 저장소에 그대로 → 다음엔 몇 초 만에 다시 켜짐)
function aiTouch(){clearTimeout(aiIdleT);aiIdleT=setTimeout(()=>{if(aiSrc||aiBusy||aiLoading){aiTouch();return}const s=aiSes;aiSes=null;aiStyles={};aiRelease(s)},AI.idleMs)}
async function aiStyle(v){
  if(aiStyles[v])return aiStyles[v];
  const j=await (await aiFile("v"+v)).json(),t=j.style_ttl,d=j.style_dp;
  return aiStyles[v]={ttl:new aiOrt.Tensor("float32",Float32Array.from(t.data.flat(Infinity)),t.dims),dp:new aiOrt.Tensor("float32",Float32Array.from(d.data.flat(Infinity)),d.dims)};
}

// ── 글 → 소리(tts-test.html에서 시험한 코드 그대로) ──
function aiPrep(text){   // 공식 web 예제 helper.js의 preprocessText를 한국어용으로 줄임
  text=text.normalize("NFKD");
  const rep={"–":"-","‑":"-","—":"-","_":" ","\u201C":'"',"\u201D":'"',"\u2018":"'","\u2019":"'","´":"'","`":"'","[":" ","]":" ","|":" ","/":" ","#":" ","→":" ","←":" ","「":'"',"」":'"',"『":'"',"』":'"'};
  for(const [k,v] of Object.entries(rep))text=text.replaceAll(k,v);
  text=text.replace(/[♥☆♡©\\]/g,"").replace(/ ([,.!?;:'])/g,"$1");
  while(text.includes('""'))text=text.replace('""','"');
  while(text.includes("''"))text=text.replace("''","'");
  text=text.replace(/\s+/g," ").trim();
  if(!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(text))text+=".";
  return `<ko>${text}</ko>`;
}
// 우연값 고정(2026-12-25 제이쌤, 요 1:20~24를 들어 보고 고름): 같은 글은 늘 같은 말투로 → 절마다 감정이 휙 바뀌는 것을 줄임. 말투가 이상하면 AI_SEED만 바꿔 보기
const AI_SEED=1;let aiRndA=0;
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
const aiReseed=n=>{aiRndA=(n||AI_SEED)*7919+1};
const aiRnd=()=>{aiRndA=(aiRndA+0x6D2B79F5)|0;let t=Math.imul(aiRndA^aiRndA>>>15,1|aiRndA);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function aiGauss(n){const a=new Float32Array(n);for(let i=0;i<n;i+=2){const u1=Math.max(1e-4,aiRnd()),u2=aiRnd(),r=Math.sqrt(-2*Math.log(u1));a[i]=r*Math.cos(2*Math.PI*u2);if(i+1<n)a[i+1]=r*Math.sin(2*Math.PI*u2)}return a}
async function aiSynthOne(text,sty,steps,speed){   // 글 한 조각 → 소리(Float32Array, 44.1kHz)
  const T_=aiOrt.Tensor,t=aiPrep(text),L=t.length,ids=new BigInt64Array(L);
  // 일꾼(proxy) 모드는 넣은 값을 일꾼에게 넘겨 버려서(다시 못 씀) 돌릴 때마다 복사본을 넣어요
  const run=(ses,feeds)=>ses.run(Object.fromEntries(Object.entries(feeds).map(([k,x])=>[k,new T_(x.type,x.data.slice(),x.dims)])));
  for(let j=0;j<L;j++){const cp=t.codePointAt(j);ids[j]=BigInt(cp<aiIdx.length?aiIdx[cp]:-1)}
  const idsT=new T_("int64",ids,[1,L]),tMask=new T_("float32",new Float32Array(L).fill(1),[1,1,L]);
  const dp=await run(aiSes.dp,{text_ids:idsT,style_dp:sty.dp,text_mask:tMask}),dur=dp.duration.data[0]/speed;
  const te=await run(aiSes.te,{text_ids:idsT,style_ttl:sty.ttl,text_mask:tMask});
  const sr=aiCfg.ae.sample_rate,chunk=aiCfg.ae.base_chunk_size*aiCfg.ttl.chunk_compress_factor,D=aiCfg.ttl.latent_dim*aiCfg.ttl.chunk_compress_factor;
  const wavLen=Math.floor(dur*sr),T=Math.max(1,Math.ceil(wavLen/chunk));
  let xt=aiGauss(D*T);
  const lMask=new T_("float32",new Float32Array(T).fill(1),[1,1,T]),total=new T_("float32",new Float32Array([steps]),[1]);
  for(let s=0;s<steps;s++){
    const o=await run(aiSes.ve,{noisy_latent:new T_("float32",xt,[1,D,T]),text_emb:te.text_emb,style_ttl:sty.ttl,latent_mask:lMask,text_mask:tMask,current_step:new T_("float32",new Float32Array([s]),[1]),total_step:total});
    xt=new Float32Array(o.denoised_latent.data);
  }
  const v=await run(aiSes.voc,{latent:new T_("float32",xt,[1,D,T])});
  return v.wav_tts.data.slice(0,wavLen);
}
function aiPieces(t){   // 긴 글은 비슷한 길이로 띄어쓰기에서 나눔
  t=t.trim();if(t.length<=AI.maxLen)return [t];
  const n=Math.ceil(t.length/AI.maxLen),out=[];
  while(out.length<n-1){
    const target=Math.round(t.length/(n-out.length));let k=-1,best=1e9;
    for(let i=1;i<t.length-1&&i<=AI.maxLen;i++)if(t[i]===" "&&Math.abs(i-target)<best){best=Math.abs(i-target);k=i}
    if(k<0)k=Math.min(AI.maxLen,t.length);
    out.push(t.slice(0,k).trim());t=t.slice(k).trim();
  }
  out.push(t);return out;
}
function aiTrimSil(w,head,tail){   // 소리 앞(head)·뒤(tail)의 조용한 부분 자르기, 0.04초 여유
  const th=.012,keep=Math.floor(.04*aiCfg.ae.sample_rate);let a=0,b=w.length;
  if(head){while(a<b&&Math.abs(w[a])<th)a++;a=Math.max(0,a-keep)}
  if(tail){while(b>a&&Math.abs(w[b-1])<th)b--;b=Math.min(w.length,b+keep)}
  return b-a>keep*2?w.subarray(a,b):w;
}
async function aiSynth(text,sty,steps,speed,seed){   // 쉼표 여러 개(",,", ",,,") = 거기서 잘라 따로 만들고 사이에 무음
  aiReseed(seed);
  const sr=aiCfg.ae.sample_rate,segs=[],re=/\s*,{2,}\s*/g;let m,last=0;
  while((m=re.exec(text))){
    const t=text.slice(last,m.index).trim(),n=m[0].replace(/\s/g,"").length;
    if(t)segs.push({t:t+",",pause:AI.comma*(n-1)});else if(segs.length)segs[segs.length-1].pause+=AI.comma*(n-1);
    last=re.lastIndex;
  }
  const rest=text.slice(last).trim();if(rest)segs.push({t:rest,pause:0});
  const parts=[];
  for(const sg of segs){const ps=aiPieces(sg.t);for(let i=0;i<ps.length;i++)parts.push({wav:await aiSynthOne(ps[i],sty,steps,speed),gap:Math.floor((i<ps.length-1?.15:sg.pause)*sr),comma:i===ps.length-1&&sg.pause>0})}
  if(parts.length)parts[parts.length-1].gap=0;
  for(let i=0;i<parts.length-1;i++)if(parts[i].comma){parts[i].wav=aiTrimSil(parts[i].wav,false,true);parts[i+1].wav=aiTrimSil(parts[i+1].wav,true,false)}   // 쉼이 정해 둔 만큼만
  const out=new Float32Array(parts.reduce((s,p)=>s+p.wav.length+p.gap,0));let o=0;
  for(const p of parts){out.set(p.wav,o);o+=p.wav.length+p.gap}
  return out;
}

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
  if(e){e.t=performance.now();if(urgent&&e.q){const i=aiQueue.indexOf(e.q);if(i>0){aiQueue.splice(i,1);aiQueue.unshift(e.q)}}return e.p}
  e={t:performance.now(),q:null};
  e.p=new Promise((res,rej)=>{e.q={k,it,res,rej}});e.p.catch(()=>{});
  urgent?aiQueue.unshift(e.q):aiQueue.push(e.q);
  aiBufs.set(k,e);
  if(aiBufs.size>12){const old=[...aiBufs].filter(([,x])=>!x.q).sort((a,b)=>a[1].t-b[1].t);for(const [kk] of old.slice(0,aiBufs.size-12))aiBufs.delete(kk)}
  aiPump();return e.p;
}
async function aiPump(){
  if(aiBusy)return;aiBusy=true;
  try{while(aiQueue.length){const q=aiQueue.shift(),e=aiBufs.get(q.k);if(e)e.q=null;try{q.res(await aiMake(q.it))}catch(err){aiBufs.delete(q.k);q.rej(err)}}}
  finally{aiBusy=false}
}
// 앞뒤의 조용한 부분 자르기: 가장 큰 소리보다 50dB 작은 데까지는 남겨서 끝 글자의 여운은 그대로, 앞 0.05초·뒤 0.08초 여유 + 끝 0.03초는 스르르
function aiTrimEnds(w,sr){
  const W=Math.round(sr*.01),n=Math.floor(w.length/W),e=new Float32Array(n);let pk=0;
  for(let i=0;i<n;i++){let x=0;for(let j=i*W;j<(i+1)*W;j++)x+=w[j]*w[j];e[i]=x;if(x>pk)pk=x}
  const th=pk*1e-5;let a=0,b=n-1;if(!(pk>0))return w;
  while(a<b&&e[a]<th)a++;while(b>a&&e[b]<th)b--;
  const out=w.slice(Math.max(0,(a-5)*W),Math.min(w.length,(b+9)*W)),f=Math.min(out.length,Math.round(sr*.03));
  for(let i=0;i<f;i++)out[out.length-1-i]*=i/f;
  return out;
}
// 군소리 지우기(2026-12-26 제이쌤: 요 1:1 끝에 '톡', 시 119:17 '하소소서'): 앞뒤가 조용한데 혼자 떨어져 있는 희미하고 짧은 소리만 스르르 0으로
// 말소리는 이보다 크거나 길거나 옆 소리와 붙어 있어서 안 건드림. log에 지운 곳을 적음(시험용)
function aiClean(w,sr,log){
  const N=Math.round(sr*.01),e=[];let pk=0;
  for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  if(!pk)return w;
  const lo=pk*10**(-46/20),hi=pk*10**(-26/20),n=e.length,isl=[];
  for(let i=0;i<n;i++)if(e[i]>lo){let j=i,m=0;while(j<n&&e[j]>lo)m=Math.max(m,e[j++]);isl.push({a:i,b:j,m});i=j}
  const out=w.slice();
  isl.forEach((x,k)=>{
    const before=k?x.a-isl[k-1].b:99,after=k<isl.length-1?isl[k+1].a-x.b:99;
    if(x.m>hi||x.b-x.a>45||before<7||after<7)return;
    log?.push({at:x.a/100,len:(x.b-x.a)/100,db:Math.round(20*Math.log10(x.m/pk)),end:k===isl.length-1});
    const a=Math.max(0,(x.a-3)*N),b=Math.min(w.length,(x.b+3)*N);
    for(let i=a;i<b;i++)out[i]*=Math.max(0,1-(i-a)/N,1-(b-i)/N);
  });
  return out;
}
// 천천히 틀기(1배보다 느릴 때, 2026-12-26 제이쌤이 들어 보고 고름): AI에게 느리게 만들라고 하면 쉼이 3초까지 늘고 군소리가 낌
// → 1배로 만든 소리를 높이는 그대로 k배 길게(WSOLA: 0.03초 조각을 닮은 자리끼리 겹쳐 이음). 화면이 안 멈추게 중간중간 쉬어 감
async function aiStretch(w,k,sr){
  const H=Math.round(sr*.015),N=H*2,S=Math.round(sr*.01),L=Math.floor(w.length*k),out=new Float32Array(L+N),win=new Float32Array(N);
  for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/N);
  const like=(a,p,st)=>{if(p<0||p+H>w.length||a+H>w.length)return -1e9;let x=0,e=1e-9;for(let i=0;i<H;i+=st){x+=w[a+i]*w[p+i];e+=w[p+i]*w[p+i]}return x/Math.sqrt(e)};
  let prev=0,cnt=0;
  for(let o=0;o<L;o+=H){
    const c=Math.round(o/k);let best=c;
    if(o){
      const a=prev+H;let bv=-1e9;
      for(let d=-S;d<=S;d+=8){const v=like(a,c+d,8);if(v>bv){bv=v;best=c+d}}
      const m=best;bv=-1e9;for(let d=-7;d<=7;d++){const v=like(a,m+d,4);if(v>bv){bv=v;best=m+d}}
    }
    for(let i=0;i<N;i++)out[o+i]+=(w[best+i]||0)*(o||i>=H?win[i]:1);
    prev=best;if(++cnt%120===0)await new Promise(r=>setTimeout(r));
  }
  return out.slice(0,L);
}
// 절 가운데 마침표 뒤 쉼 늘리기(2026-12-25 제이쌤): 절은 한 번에 읽고, 마침표 자리의 조용한 곳에만 쉼을 더함(나눠 읽히면 안쪽 쉼이 줄어 급해짐)
// 자리 찾기 = 쉼을 뺀 '말한 시간'으로 견줘, 글자 비율에 가장 가까운 쉼. 가까운 쉼이 없으면 그 마침표는 그대로 둠
function aiStopSpots(w,text,sr){
  const len=s=>(s.match(/[가-힣]/g)||[]).length,all=len(text),want=[];
  for(const m of text.matchAll(/\.["'”’)\]]*\s+(?=\S)/g))want.push(len(text.slice(0,m.index))/all);
  if(!want.length)return [];
  const N=Math.round(sr*.01),e=[];let pk=0;
  for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  const runs=[];let said=0,r=0;
  const shut=i=>{if(r>=8&&r<i)runs.push({a:i-r,n:r,at:said});else said+=r;r=0};
  e.forEach((x,i)=>{if(x<pk*.04)r++;else{shut(i);said++}});
  const out=[];let from=-1;
  for(const f of want){
    let best=null;
    runs.forEach((x,i)=>{if(i<=from||x.n<15)return;const d=Math.abs(x.at-f*said)-Math.min(x.n,60)*.5;if(!best||d<best.d)best={d,i,x}});
    if(!best||Math.abs(best.x.at-f*said)>Math.max(60,said*.12))continue;
    from=best.i;let k=best.x.a;for(let i=k;i<best.x.a+best.x.n;i++)if(e[i]<e[k])k=i;
    out.push({cut:k*N,off:(best.x.at-f*said)/100,len:best.x.n/100});
  }
  return out;
}
function aiStopPause(w,text,sr,sec){
  const spots=aiStopSpots(w,text,sr);if(!spots.length)return w;
  const g=Math.floor(sec*sr),F=Math.round(sr*.01),out=new Float32Array(w.length+g*spots.length);let src=0,dst=0;
  for(const {cut} of [...spots,{cut:w.length}]){
    const q=w.slice(src,cut),f=Math.min(F,q.length);
    for(let i=0;i<f;i++){if(src)q[i]*=i/f;if(cut<w.length)q[q.length-1-i]*=i/f}   // 자른 자리가 '톡' 하지 않게
    out.set(q,dst);dst+=q.length+g;src=cut;
  }
  return out;
}
/* 장 제목(2026-12-26 제이쌤: '2장'이 급하게 끊기고 '후서'가 셈): '제 이장.'만 따로 만들면 끝소리가 칼로 자른 듯 끊김
   → "데살로니가 후서. 제 이장,"을 한 번에 읽힘(앞 마침표 = 또렷한 쉼, 뒤 쉼표 = 스르르 끝남). 끝이 끊긴 게 나오면 번호를 바꿔 다시.
   안 되는 방법(해 봄): 쉼표로 잇고 쉼을 끼워 넣기 = 자리가 빗나감 / 따로 만들어 끝이 부드러운 것 고르기 = '서'·'편'이 빠진 소리가 뽑힘 */
const aiTitleLine=t=>t.replace(/\s*,{2,}\s*/g,". ").replace(/[.,\s]+$/,"")+",";
// 책 이름 뒤 쉼 = 가장 긴 조용한 곳. 뚜렷할 때만 sec초로 늘리고, 아니면 그대로
function aiTitlePause(w,sr,sec,name,tail){   // name·tail = 책 이름·'제 N장' 글자 수(이름이 끝나기 전 '욥…기', '제 십…장' 받침의 멈춤은 빼려고)
  const N=Math.round(sr*.01),e=[],R=[];let pk=0,r=0;
  for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  e.forEach((x,i)=>{if(x<pk*.04)r++;else{if(r&&r<i&&i-r-5>=Math.min(name,3)*13&&e.length-i>=tail*13)R.push([r,i-r]);r=0}});
  R.sort((a,b)=>b[0]-a[0]);const clear=!!R[0]&&R[0][0]>=12&&R[0][0]>=(R[1]?.[0]||0)*1.4;
  const g=clear?Math.floor(sr*(sec-R[0][0]*.01)):0;if(g<=0)return {w,clear};
  let c=R[0][1];for(let i=c;i<R[0][1]+R[0][0];i++)if(e[i]<e[c])c=i;
  const cut=c*N+(N>>1),F=N>>1,out=new Float32Array(w.length+g);out.set(w.subarray(0,cut),0);out.set(w.subarray(cut),cut+g);
  for(let i=0;i<F;i++){out[cut-1-i]*=i/F;out[cut+g+i]*=i/F}
  return {w:out,clear};
}
// 끝소리가 사라지는 데 걸린 시간(ms): 짧으면 '장'이 뚝 끊긴 것
function aiEndFade(w,sr){
  const N=sr*.005|0,e=[];let pk=0;for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  let a=e.length-1;while(a>0&&e[a]<pk*.35)a--;let b=e.length-1;while(b>a&&e[b]<pk*.012)b--;return (b-a)*5;
}
async function aiTitleWav(text,sty,sp,sr){
  const t=aiTitleLine(text);let top=null,len=0,n=0;
  for(const seed of [1,2,3,4]){
    const v=aiTrimEnds(aiClean(await aiSynth(t,sty,aiSteps(),sp,seed),sr),sr),f=aiEndFade(v,sr),{w,clear}=aiTitlePause(v,sr,AI.titleIn/sp,...t.split(".").map(x=>(x.match(/[가-힣]/g)||[]).length/sp));
    n++;len||=v.length;const ok=Math.min(f,AI.titleSoft)+(clear?20:0)-(v.length<len*.85?100:0);   // 첫 소리보다 많이 짧으면 글자가 빠진 것일 수 있어서 안 씀
    if(!top||ok>top.ok)top={w,ok,f,clear};if(ok>=AI.titleSoft+20)break;
  }
  aiTitleWav.n=n;aiTitleWav.f=top.f;aiTitleWav.clear=top.clear;return top.w;
}
async function aiMake(it){
  const text=await it.text();
  if(!text||ttsSkip(text))return null;
  await aiLoad();
  const slow=it.speed<1,sp=slow?1:it.speed;   // 느리게 = 1배로 만들어서 천천히 틀기(aiStretch)
  const t0=performance.now(),sty=await aiStyle(it.voice),sr=aiCfg.ae.sample_rate;let wav;
  if(it.title)wav=await aiTitleWav(text,sty,sp,sr);
  else{
    const raw=await aiSynth(text,sty,aiSteps(),sp,aiSeedOf(it));aiTune(raw.length/sr,performance.now()-t0);
    wav=aiStopPause(aiTrimEnds(aiClean(raw,sr),sr),text,sr,AI.stopIn/sp);
  }
  aiTouch();
  if(slow)wav=await aiStretch(wav,1/it.speed,sr);
  const rest=(it.title?AI.gap.title:/[,，、]["'”’)\]]*\s*$/.test(text)?AI.gap.comma:AI.gap.stop)/it.speed;
  const ab=new AudioBuffer({length:wav.length+Math.floor(rest*sr),numberOfChannels:1,sampleRate:sr});ab.copyToChannel(wav,0);
  return ab;
}
let aiTitles=false;   // 장 제목도 읽는 화면(통독)이면 다음 장 제목도 미리
function aiAhead(it){   // 지금 읽는 것 다음 1~2절(장 끝이면 다음 장 제목·첫 절)을 미리
  let b,c,v;
  if(it.ref)[b,c,v]=it.ref;else if(it.title){[b,c]=it.title;v=-1}else return;
  for(let n=0;n<AI.ahead;){
    v++;
    if(v>=vCount("ko",b,c)){c++;v=-2;if(c>=chCount(b)){b++;c=0;if(b>=KO.length)return}if(aiTitles){aiGet(aiItem({title:[b,c]}),false);n++}continue}
    if(v<0)continue;
    aiGet(aiItem({ref:[b,c,v]}),false);n++;
  }
}

// ── 틀기 ──
let aiLast=null;   // 마지막으로 읽은 절 [책,장,절]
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
  aiSrc=src;src.start(0,off);job.on.start?.();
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
    aiBtns(["다시 시도",()=>{d.close();const s=aiSes;aiSes=null;aiRelease(s);aiBufs.clear();aiQueue.length=0;if(!job.dead){aiJob=job;aiRun(job)}},true],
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
  }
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
    const s=aiSes;aiSes=null;aiStyles={};aiBufs.clear();aiRelease(s);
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
// 빠르기 범위: AI 목소리 = 0.8~1.6(0.2씩), 기기 음성 = 0.5~2(0.1씩)
const ttsSpdRange=()=>ttsAI()?{min:.8,max:1.6,step:.2}:{min:.5,max:2,step:.1};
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
    box.append(el("b",{className:"spd-hd",textContent:"목소리"}),
      aiSeg([["auto","자동 (책마다)"],["fixed","고정"]],fixed?"fixed":"auto",v=>{if(v==="fixed"&&!AI.VOICES.includes(st.aiV))st.aiV=aiBookVoice(st.b);set("aiVm",v)}));
    if(fixed)box.append(aiSeg(AI.VOICES.map(v=>[v,aiVoiceName(v)]),st.aiV,v=>set("aiV",v)));
    else box.append(el("p",{className:"spd-note",textContent:`지금 ${KO[st.b]}: ${aiVoiceName(aiBookVoice(st.b))}`}));
    box.append(el("b",{className:"spd-hd",textContent:"품질"}),
      aiSeg([["auto","자동"],["fast","빠르게"],["clear","또렷하게"]],aiQ(),v=>set("aiQ",v)),
      el("p",{className:"spd-note",textContent:aiQ()==="fast"?"소리를 빨리 만들어요. 느린 기기에 좋아요.":aiQ()==="clear"?"더 또렷하지만 만드는 데 오래 걸려요.":"기기에 맞춰 무겁지 않게, 되도록 좋게."}),redo());
  };
  draw();return box;
}

// ── 세 화면이 쓰는 이름 ──
const ttsReady=()=>{try{return !!voiceEngine().ready()}catch{return false}};
const ttsSkip=t=>{t=String(t||"").trim();return !t||/^\(.*\)$/.test(t)};   // "(본문 없음)"·"(3절에 포함되어 있음)" 같은 것은 안 읽음
const ttsVoices=lang=>{try{return voiceEngine().voices(lang)||[]}catch{return []}};
const ttsOnVoices=fn=>{try{voiceEngine().onVoices?.(fn)}catch{}};
const ttsOpt=lang=>({rate:TTS_RATE*(st.ttsSpd||1),pitch:st.ttsPitch||1,voice:(lang==="en"?st.ttsVe:st.ttsVk)||""});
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
const ttsTitleText=(lang,b,c)=>lang==="en"?(b===18?`Psalm ${c+1}.`:`${EN[b]}, chapter ${c+1}.`):`${KO[b]}, 제 ${ttsNumKo(c+1)}${b===18?"편":"장"}.`;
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

// ── 듣기(음성인식, 통독모드 👂) 자리 — 듀로와 엔진·방식을 정한 뒤 여기에 ──
