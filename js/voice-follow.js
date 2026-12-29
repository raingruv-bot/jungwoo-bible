/* 별성경 — js/voice-follow.js : 맞추기 = '들은 글 → 지금 몇 절, 그 절의 몇 %' (2026-12-28, 듀클 요청문)
   듣는 엔진(js/voice.js 끝 '듣기')과 상관없이 글만 받아요. 화면도 몰라요 → 통독모드 👂, 나중에 암송모드·그룹통독도 이것을 써요.
   · vfStart(절 글 목록, {onPos(v,비율), onVerseDone(v), onSkip(v), onAmen()}, 시작 절=0)
   · vfFeed(글, 확정여부, 다른 후보들=[], 듣기 번호=0)   글 = 이번 듣기가 시작된 뒤 지금까지 들은 글 전체
   · vfGoto(v) 손으로 체크해 넘어갔을 때   · vfStop()   · vfInfo() 시험 페이지용
   방법: 한글만 남겨 음절마다 자모(첫·가운뎃·끝소리)로 비교 → 최근 들은 글의 끝이 '지나온 60여 글자 ~ 다다음 절' 가운데 어디에 가장 잘 맞는지 찾음.
   자리는 앞으로만 감(다시 읽어도 체크는 안 풀림). 느낌은 아래 VF 숫자만 고치면 돼요 */
const VF={
  need:.7,        // 체크 기준 '보통': 그 절 글자의 이만큼이 들리고
  cut:.5,         // 읽는 도중 듣기가 끊겼다 다시 켜진 절은 이만큼만 들려도 됨(그 사이 말은 못 들으니까 — 2026-12-29 제이쌤 폰 마 5:31이 69%)
  tail:.5,        // 끝 낱말(뒤 2~4글자)의 이만큼이 들리면 읽은 것
  near:2.6,       // 읽던 자리 바로 다음이면 이 점수부터 믿음(똑같은 글자 하나 = 1점)
  jump:5.5,       // 건너뛴 자리는 더 또렷해야 믿음
  gap:8,          // 이만큼(글자) 넘게 건너뛰면 '건너뛴 자리'
  next:6,         // 다음 절 글자가 이만큼 또렷이 맞으면 지금 절은 넘어감
  recent:60,      // 최근 들은 글자 몇 개로 맞추나
  ahead:2};       // 몇 절 앞까지 찾아보나
const VF_WILD=-1;   // 숫자("6일") = 아무 글자
const VF_AMEN=/[아하][멘맨면민맹]|에이멘|a+men/gi;
let vf=null;
// 글 → 음절 번호 줄(한글만, 숫자는 아무 글자)
function vfNorm(t){
  const o=[];let dig=false;
  for(const ch of String(t||"")){const c=ch.charCodeAt(0);
    if(c>=0xac00&&c<=0xd7a3){o.push(c-0xac00);dig=false}
    else if(c>=48&&c<=57){if(!dig)o.push(VF_WILD);dig=true}}
  return o;
}
// 비슷한 소리 묶음: 첫소리(ㄱㄲㅋ·ㄷㄸㅌ·ㅂㅃㅍ·ㅅㅆ·ㅈㅉㅊ·ㅇㅎ), 가운뎃소리(ㅐㅔㅖㅒ·ㅙㅚㅞ·ㅗㅛ·ㅓㅕ·ㅏㅑ·ㅜㅠㅡ·ㅣㅟㅢ), 끝소리(ㄱㄷㅂ·ㄴㅁㅇ·ㄹ)
const VF_CHO=[0,0,1,2,2,3,4,5,5,6,6,7,8,8,8,0,2,5,7],VF_JUNG=[0,1,0,1,2,1,2,1,3,0,4,4,3,5,2,4,6,5,5,6,6];
const VF_JONG=[0,1,1,1,2,2,2,1,3,1,2,3,3,3,1,3,2,1,1,1,1,2,1,1,1,1,1,1];
function vfSim(a,b){   // 0(다름) ~ 1(같음)
  if(a===b)return 1;if(a===VF_WILD||b===VF_WILD)return .65;
  const c1=a/588|0,c2=b/588|0,j1=(a%588)/28|0,j2=(b%588)/28|0,f1=a%28,f2=b%28;
  return (c1===c2?.4:VF_CHO[c1]===VF_CHO[c2]?.28:0)+(j1===j2?.4:VF_JUNG[j1]===VF_JUNG[j2]?.3:0)+(f1===f2?.2:VF_JONG[f1]===VF_JONG[f2]?.12:0);
}
function vfStart(texts,on,v=0){
  const S=[],at=[],tail=[];   // S = 장 전체 음절, at[v] = 절이 시작하는 자리
  for(const t of texts){at.push(S.length);const skip=/^\s*\(.*\)\s*$/.test(t||""),n=skip?[]:vfNorm(t),w=skip?[]:vfNorm(String(t).trim().split(/\s+/).pop());
    S.push(...n);tail.push(Math.min(n.length,Math.max(2,Math.min(4,w.length))))}
  at.push(S.length);
  vf={S,at,tail,n:texts.length,hit:new Uint8Array(S.length),done:new Set(),v:0,pos:0,on:on||{},ses:null,cut:-1,amen:0,text:"",score:0,end:false,ownAmen:vfAmens(String(texts[texts.length-1]).replace(/\s/g,"").slice(-4))>0};
  vfGoto(v);
}
function vfGoto(v){if(!vf)return;vf.v=v;vf.pos=Math.max(vf.pos,vf.at[Math.min(v,vf.n)]);vf.pos=Math.max(vf.at[Math.min(v,vf.n)],Math.min(vf.pos,vf.S.length));vfBlank();if(vf.v>=vf.n)vfEnd()}
function vfStop(){vf=null}
const vfLen=v=>vf.at[v+1]-vf.at[v];
function vfBlank(){while(vf.v<vf.n&&!vfLen(vf.v)){const v=vf.v++;vf.on.onSkip?.(v)}}   // "(없음)"·"(N절에 포함되어 있음)"은 읽을 글이 없음
function vfEnd(){vf.end=true;vf.amen=vfAmens(vf.text)}   // 마지막 절까지 마침: 이제부터 새로 들린 '아멘'만(절이 '아멘'으로 끝나기도 해서)
const vfAmens=t=>(String(t).replace(/\s/g,"").match(VF_AMEN)||[]).length;
const vfCount=(a,b)=>{let c=0;for(let i=a;i<b;i++)c+=vf.hit[i];return c};
const vfCov=v=>vfLen(v)?vfCount(vf.at[v],vf.at[v+1])/vfLen(v):1;
const vfTail=v=>vf.tail[v]?vfCount(vf.at[v+1]-vf.tail[v],vf.at[v+1])/vf.tail[v]:1;
// 들은 글 H의 끝이 [lo,hi) 어디에서 끝나는지: 느슨한 맞춤(빠진 글자·끼어든 글자 허용), 시작은 어디든
function vfAlign(H,lo,hi){
  const m=H.length,n=hi-lo;if(!m||!n)return null;
  const W=n+1,D=new Float32Array((m+1)*W),B=new Uint8Array((m+1)*W);
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
    const k=i*W+j,d=D[k-W-1]+(vfSim(H[i-1],vf.S[lo+j-1])-.55)*2.2,u=D[k-W]-.55,l=D[k-1]-.55;
    let x=0,b=0;if(d>x){x=d;b=1}if(u>x){x=u;b=2}if(l>x){x=l;b=3}D[k]=x;B[k]=b;
  }
  let best=null,top=-9;
  for(let i=Math.max(1,m-2);i<=m;i++)for(let j=1;j<=n;j++){   // 방금 들은 말(끝 세 글자)에서 끝나는 것만. 읽던 자리에서 멀수록 조금 깎음
    const s=D[i*W+j]-(m-i)*.2-Math.abs(lo+j-vf.pos)*.012;if(D[i*W+j]>0&&s>top){top=s;best=[i,j]}}
  if(!best)return null;
  const hits=[];let [i,j]=best,k;const score=D[i*W+j],end=lo+j;
  while((k=B[i*W+j])){if(k===1){if(vfSim(H[i-1],vf.S[lo+j-1])>=.6)hits.push(lo+j-1);i--;j--}else if(k===2)i--;else j--}
  return {score,rank:top,end,start:lo+j,hits};
}
function vfFeed(text,final=false,alts=[],ses=0){
  if(!vf)return;
  if(ses!==vf.ses){if(vf.ses!==null)vf.cut=vf.v;vf.ses=ses;vf.amen=0}   // 듣기가 다시 켜짐 = 글도 처음부터
  vf.text=text;
  if(vf.end){if([text,...alts].some(t=>vfAmens(t)>vf.amen)){vf.amen=99;vf.on.onAmen?.()}return}
  // 뒤로는 들은 글이 다 들어갈 만큼(후렴이 되풀이되는 시 136편에서 한 절씩 밀리지 않게), 앞으로는 다다음 절까지
  const lo=Math.max(0,Math.min(vf.at[Math.max(0,vf.v-1)],vf.pos-VF.recent-15)),hi=vf.at[Math.min(vf.n,vf.v+1+VF.ahead)];
  let r=null;
  for(const t of new Set([text,...alts])){const a=vfAlign(vfNorm(t).slice(-VF.recent),lo,hi);if(a&&(!r||a.rank>r.rank))r=a}
  vf.score=r?r.score:0;
  // 마지막 절 끝을 놓쳤어도 절반 넘게 읽고 '아멘'이라고 하면 마친 것(절이 아멘으로 끝나는 장은 빼고)
  if(vf.v===vf.n-1&&!vf.ownAmen&&vfCov(vf.v)>=.5&&[text,...alts].some(t=>vfAmens(String(t).replace(/\s/g,"").slice(-5)))){
    const v=vf.v++;vf.done.add(v);vfEnd();vf.amen=99;vf.on.onVerseDone?.(v);vf?.on.onAmen?.();return}
  if(!r||r.score<(r.start>vf.pos+VF.gap?VF.jump:VF.near))return;
  for(const i of r.hits)vf.hit[i]=1;
  const p0=vf.pos;vf.pos=Math.max(vf.pos,r.end);
  // 절 마치기: 넉넉히 읽었고 끝 낱말도 들림 → 체크. 이미 다음 절을 또렷이 읽는 중이면: 넉넉히 읽었으면 체크, 아니면 건너뛴 절
  while(vf&&vf.v<vf.n){
    const v=vf.v,cov=vfCov(v),e=vf.at[v+1],past=vfCount(e,Math.min(vf.S.length,e+40))>=Math.min(VF.next,Math.max(3,vf.S.length-e));
    const last=e>=vf.S.length;
    if(cov>=(v===vf.cut?VF.cut:VF.need)&&(vfTail(v)>=VF.tail||(!last&&past)))vf.done.add(v);
    else if(last||!past)break;
    vf.v++;vf.pos=Math.max(vf.pos,e);
    vf.done.has(v)?vf.on.onVerseDone?.(v):vf.on.onSkip?.(v);
    if(vf)vfBlank();
  }
  if(!vf)return;
  if(vf.v>=vf.n){vfEnd();return}
  if(vf.pos!==p0)vf.on.onPos?.(vf.v,Math.max(0,Math.min(1,(vf.pos-vf.at[vf.v])/vfLen(vf.v))));
}
const vfInfo=()=>vf&&{v:vf.v,pos:vf.pos,score:vf.score,end:vf.end,cov:vf.v<vf.n?vfCov(vf.v):1,tail:vf.v<vf.n?vfTail(vf.v):1,hit:vf.hit,at:vf.at};
