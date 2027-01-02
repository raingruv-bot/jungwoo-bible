/* 별성경 — js/login.js : 카카오 로그인(서버 저장 2번, 2027-01-02 제이쌤 '다안', 로그인 뒤 = 'B안'). 서버 쪽 = server/src/login.js
   설정창 → [내 정보]의 '내 기록' 바로 위 칸(lgCard). 로그인해도 아직 기록은 안 올라감(3번에서).
   저장 "login" = {token,nickname}: 백업 파일에 넣지 않음(BK_KEYS에 더하지 말 것), 통독모드와 같이 씀. 로그아웃해도 폰의 기록은 그대로.
   진짜 앱에는 아직 안 보임(LOGIN_ON) — 처리방침·동의(4번)가 끝난 뒤 켬. 깃허브 주소는 서버가 안 받아 줘서 안 보임 */
const LOGIN_HOST="byeol-bible-test.byeolbible.workers.dev",LOGIN_PC=location.hostname==="localhost";
const LOGIN_ON=LOGIN_PC||location.hostname===LOGIN_HOST;
const LOGIN_API=LOGIN_PC&&load("loginApi",null)||"https://byeol-bible-api-test.byeolbible.workers.dev";   // loginApi = PC 안 서버로 시험할 때만
const LOGIN_WHY="곧 나올 그룹통독과 축하하기는 카카오 로그인을 해야 쓸 수 있어요.";   // 두 기능이 나오면 '곧 나올 '을 빼기
const lgNow=()=>{const v=load("login",null);return v&&typeof v.token==="string"?v:null};
const lgForget=()=>{try{localStorage.removeItem("login")}catch{}};
const lgCall=(path,o={})=>fetch(LOGIN_API+"/api/"+path,{cache:"no-store",signal:AbortSignal.timeout(10000),...o,headers:{...(lgNow()?{Authorization:"Bearer "+lgNow().token}:{}),...(o.body?{"Content-Type":"application/json"}:{})}});
const lgName=v=>(v.nickname||"카카오 친구")+" 님";
const LG_TALK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.68 0.23L11.31 0.03L13.62 0.08L15.92 0.56L17.31 1.06L19.62 2.34L21.37 3.92L22.51 5.31L22.69 5.77L23 6.23L23.15 6.69L23.46 7.15L23.64 8.08L23.82 8.54L23.97 9.46L23.9 11.77L23.51 13.15L23.11 14.08L22.62 15L21.64 16.38L20.54 17.46L18.69 18.79L17.77 19.31L17.31 19.4L16.38 19.83L14.54 20.29L13.15 20.41L11.31 20.45L9.92 20.34L8.54 21.25L8.08 21.67L7.15 22.26L5.77 23.36L4.85 23.95L4.59 23.77L4.54 23.31L4.69 22.38L5 21.46L5.15 20.54L5.54 19.15L5.31 18.79L3.27 17.31L2.36 16.38L1.38 15L0.49 13.15L0.14 11.77L0.03 10.85L0.08 9L0.57 7.15L0.85 6.69L0.96 6.23L1.52 5.31L2.54 4.01L4.38 2.36L5.31 1.83L5.77 1.46L7.62 0.78L8.08 0.54z"/></svg>';   // 카카오 말풍선: 공식 로그인 버튼 그림에서 그대로 딴 모양(시안/20270102-2359_bubble.py). 모양·검은색을 바꾸지 말 것
const lgBox=el("div",{className:"ol-paper lg"});

// 카카오 화면으로: 비밀 글자는 폰에 두고 그 지문(SHA-256)만 보냄 → 돌아온 1회용 코드는 이 폰만 쓸 수 있음
async function lgGo(){
  if(!navigator.onLine)return toast("인터넷에 연결한 뒤 다시 눌러 주세요");
  const verifier=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll("+","-").replaceAll("/","_").replace("=","");
  const hash=[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)))].map(b=>b.toString(16).padStart(2,"0")).join("");
  stash("loginTry",verifier);if(oiD)pfSave({...oiD,onboardingDone:true});   // 적던 이름·교회를 잃지 않게
  window.top.location.href=LOGIN_API+"/api/login/kakao/start?"+new URLSearchParams({app:location.origin,challenge:hash});   // PC는 틀(iframe) 안이라 바깥 창을 옮김
}
// 카카오에서 돌아왔으면(#login=… 또는 #loginError=…) 보던 [내 정보]를 열고 로그인을 마침. js/main.js가 앱을 열 때 부름
async function lgBack(){
  const m=LOGIN_ON&&location.hash.match(/^#(login|loginError)=([\w-]+)$/);if(!m)return;
  for(const w of new Set([window,window.top]))try{w.history.replaceState(w.history.state,"",w.location.pathname+w.location.search)}catch{}   // 주소창에서 코드를 지움
  const verifier=load("loginTry",null);try{localStorage.removeItem("loginTry")}catch{}
  pfOpen();lgShow();
  if(m[1]==="loginError")return toast(m[2]==="cancel"?"카카오 로그인을 취소했어요":m[2]==="closed"?"카카오 로그인은 아직 준비하고 있어요":"카카오 로그인을 마치지 못했어요. 잠시 뒤 다시 해 주세요",4000);
  if(!verifier)return;   // 이 폰에서 시작한 로그인이 아님
  lgPaint("로그인하고 있어요…");
  try{
    const r=await lgCall("login/finish",{method:"POST",body:JSON.stringify({code:m[2],verifier,device:/Android/.test(navigator.userAgent)?"안드로이드":/iPhone|iPad/.test(navigator.userAgent)?"아이폰·아이패드":"컴퓨터"})});
    if(!r.ok)throw 0;const v=await r.json();stash("login",{token:v.token,nickname:v.nickname});
    toast(lgName(v)+", 로그인했어요");
  }catch{toast("로그인을 마치지 못했어요. 다시 해 주세요",4000)}
  lgPaint();
}
async function lgOut(){
  const bye=lgCall("logout",{method:"POST"}).catch(()=>{});lgForget();lgPaint();   // 인터넷이 없어도 이 폰에서는 바로 로그아웃
  toast("로그아웃했어요. 이 폰의 기록은 그대로예요",3000);await bye;
}
// 열쇠가 아직 되는지: 기간이 끝났으면 조용히 로그인 전 모양으로, 인터넷이 없으면 그대로
async function lgCheck(){
  const v=lgNow();if(!v)return;
  try{const r=await lgCall("me");if(lgNow()?.token!==v.token)return;
    if(r.status===401)lgForget();else if(r.ok)stash("login",{...v,nickname:(await r.json()).nickname});else return;lgPaint()}catch{}
}
function lgPaint(wait){
  const v=lgNow(),row=(...k)=>el("div",{className:"lg-row"},...k);
  if(wait)return lgBox.replaceChildren(el("p",{textContent:wait}));
  if(v)return lgBox.replaceChildren(row(fsHtml("lg-k",LG_TALK),el("span",{className:"tx"},el("small",{textContent:"카카오 로그인 중"}),el("b",{textContent:lgName(v)})),fsBtn("lg-out",lgOut,"로그아웃")));
  const go=fsBtn("lg-go",lgGo,fsHtml("ic",LG_TALK),"로그인");
  go.setAttribute("aria-label","카카오 로그인");
  lgBox.replaceChildren(el("p",{className:"why",textContent:LOGIN_WHY}),row(el("p",{textContent:"카카오 회원번호와 닉네임만 받아요"}),go));
}
const lgShow=()=>lgBox.scrollIntoView({block:"center"});
function lgCard(){lgPaint();lgCheck();return lgBox}
