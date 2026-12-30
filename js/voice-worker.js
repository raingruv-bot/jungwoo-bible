// AI 목소리 일꾼(2026-12-27): 소리를 만드는 무거운 일을 화면과 따로 해요(js/voice.js가 부름).
// 화면을 그리는 쪽에서 하면 만드는 동안 스크롤이 뚝뚝 멈춰서 옮겼어요. 글 → 소리 코드는 voice.js에 있던 그대로.
// 부탁: init(엔진 준비) → model(모델 넷) → warm(준비 운동) → make(글 → 소리). 답: {id, …} 또는 {id, err}
let AI={},aiOrt=null,aiCfg=null,aiIdx=null,aiEp="",aiRndA=0;
const aiSes={},aiStyles={};
function aiStyle(v,j){
  if(j){const t=j.style_ttl,d=j.style_dp;aiStyles[v]={ttl:new aiOrt.Tensor("float32",Float32Array.from(t.data.flat(Infinity)),t.dims),dp:new aiOrt.Tensor("float32",Float32Array.from(d.data.flat(Infinity)),d.dims)}}
  if(!aiStyles[v])throw new Error("목소리 파일이 없어요");
  return aiStyles[v];
}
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
const aiReseed=n=>{aiRndA=(n||1)*7919+1};
const aiRnd=()=>{aiRndA=(aiRndA+0x6D2B79F5)|0;let t=Math.imul(aiRndA^aiRndA>>>15,1|aiRndA);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function aiGauss(n){const a=new Float32Array(n);for(let i=0;i<n;i+=2){const u1=Math.max(1e-4,aiRnd()),u2=aiRnd(),r=Math.sqrt(-2*Math.log(u1));a[i]=r*Math.cos(2*Math.PI*u2);if(i+1<n)a[i+1]=r*Math.sin(2*Math.PI*u2)}return a}
/* ── 살살 만들기(2026-12-28 제이쌤: 새 절 첫 줄~셋째 줄 동안 파도치듯 버벅임) ──
   폰은 화면도 소리 계산도 같은 그래픽 칩이 해요. 엔진이 계산을 한꺼번에 던지면 그 뒤에 줄 선 화면이 늦게 그려짐
   → 읽는 도중 미리 만들 땐, 엔진이 그래픽 칩에 보내는 것(submit)을 여기서 붙잡아 차례 그대로 조금씩(PIECE ms쯤) 보내고,
     다 끝나면 그 시간 × aiCalm만큼 쉬었다가 다음 조각. 하는 계산과 순서는 같아서 소리는 똑같음. aiCalm=0(급할 때) = 예전처럼 바로 */
const PIECE=5;
let aiCalm=0,aiRested=0,aiDue=0,aiDue2=0;   // aiDue·aiDue2 = 마감의 절반·8할이 지난 때: 덜 쉬고 → 안 쉼(생각보다 오래 걸려도 목소리가 안 늦게)
{const Q=[];let going=false,per=PIECE;
  const pump=async()=>{
    going=true;
    try{while(Q.length){
      let q=null;const t=performance.now(),max=Math.max(1,Math.min(16,Math.round((aiCalm>.1?PIECE:PIECE*1.6)/per)));let k=0;
      while(Q.length&&k<max){const o=Q.shift();o.f();if(o.q){q=o.q;k++}else if(o.stop)break}
      if(aiCalm){const n=performance.now();if(n>aiDue2)aiCalm=0;else if(n>aiDue)aiCalm=Math.min(aiCalm,AI.calmMin)}
      if(!q||!aiCalm)continue;
      await q.onSubmittedWorkDone();
      const ms=performance.now()-t;per=per*.7+ms/k*.3;
      const r=performance.now();if(ms*aiCalm>=1)await new Promise(res=>setTimeout(res,Math.min(40,ms*aiCalm)));aiRested+=performance.now()-r;
    }}finally{going=false}
  };
  const hold=()=>going||aiCalm>0,put=o=>{Q.push(o);if(!going)pump()};
  if(self.GPUQueue){
    const qp=GPUQueue.prototype,bp=GPUBuffer.prototype,submit=qp.submit,write=qp.writeBuffer,map=bp.mapAsync,destroy=bp.destroy;
    qp.submit=function(c){if(!hold())return submit.call(this,c);const l=[...c];put({q:this,f:()=>submit.call(this,l)})};
    qp.writeBuffer=function(b,at,d,off=0,n){
      if(!hold())return n===undefined?write.call(this,b,at,d,off):write.call(this,b,at,d,off,n);
      const e=ArrayBuffer.isView(d)?d.BYTES_PER_ELEMENT||1:1,buf=ArrayBuffer.isView(d)?d.buffer:d,s=(ArrayBuffer.isView(d)?d.byteOffset:0)+off*e;   // 보낼 때까지 바뀌지 않게 복사
      const c=new Uint8Array(buf,s,n===undefined?d.byteLength-off*e:n*e).slice();put({f:()=>write.call(this,b,at,c)});
    };
    bp.mapAsync=function(...a){if(!hold())return map.apply(this,a);return new Promise((res,rej)=>put({stop:true,f:()=>{try{map.apply(this,a).then(res,rej)}catch(e){rej(e)}}}))};
    bp.destroy=function(){if(!hold())return destroy.call(this);put({f:()=>destroy.call(this)})};
  }
}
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
   → "데살로니가 후서. 제 이장,"을 한 번에 읽힘(앞 마침표 = 또렷한 쉼, 뒤 쉼표 = 스르르 끝남 → 2026-12-29부터 마침표, 아래). 끝이 끊긴 게 나오면 번호를 바꿔 다시.
   안 되는 방법(해 봄): 쉼표로 잇고 쉼을 끼워 넣기 = 자리가 빗나감 / 따로 만들어 끝이 부드러운 것 고르기 = '서'·'편'이 빠진 소리가 뽑힘 */
// (2026-12-28 제이쌤: '제구장'이 급함) 낭독본 제목이 "제, 구장" → '제...'으로 읽혀 조용한 틈을 만들고, 그 틈을 늘 같은 길이(AI.titleNum)로 맞춤. 쉼표만으로는 거의 안 쉼
const aiTitleLine=t=>t.replace(/\s*,{2,}\s*/g,"... ").replace(/[.,\s]+$/,"").replace(/ 제,\s*/," 제... ")+".";   // 끝은 마침표(2026-12-29 제이쌤: '장'이 물음표처럼 올라감) — 쉼표로 끝내면 '장'이 높게 남는 때가 있음. '제...'이 앞에 있어서 끝이 뚝 끊기지도 않음
// 두 곳의 쉼을 정해 둔 길이로: ① 책 이름 뒤(sec초) ② '제' 뒤(sec2초). clear = 2 둘 다 뚜렷이 찾음, 1 '제' 뒤는 소리가 가장 작은 곳에 넣음, 0 못 찾음. name = 책 이름 글자 수(이름 안 '욥…기' 같은 받침의 멈춤은 빼려고)
function aiTitlePause(w,sr,sec,sec2,name){
  const N=Math.round(sr*.01),e=[],R=[];let pk=0,r=0;
  for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  e.forEach((x,i)=>{if(x<pk*.04)r++;else{if(r>=3&&r<i)R.push({a:i-r,n:r});r=0}});
  const A=R.find(x=>x.n>=12&&x.a>=name*11);if(!A)return {w,clear:0};
  const j0=A.a+A.n;   // '제'가 시작하는 곳. 그 뒤 0.12~0.45초 사이의 가장 긴 틈 = '제' 뒤
  let B=R.filter(x=>x.a>=j0+12&&x.a<=j0+45).sort((p,q)=>q.n-p.n)[0];const clear=B?2:1;
  if(!B){let c=j0+14;for(let i=c;i<Math.min(j0+34,e.length);i++)if(e[i]<e[c])c=i;B={a:c,n:0}}   // 틈이 없으면 소리가 가장 작은 곳
  const out=[];let src=0;
  for(const [x,s] of [[A,sec],[B,sec2]]){   // 쉼의 앞뒤 끝은 남기고 가운데를 늘리거나 줄임, 이은 자리는 스르르
    const keep=Math.min(x.n*N,Math.round(s*sr)),h=keep>>1,c1=x.a*N+h,c2=(x.a+x.n)*N-(keep-h),p=w.slice(src,c1),F=Math.min(x.n?N>>1:N*2,p.length);
    if(src)for(let i=0;i<Math.min(out.F,p.length);i++)p[i]*=i/out.F;
    for(let i=0;i<F;i++)p[p.length-1-i]*=i/F;
    out.push(p,new Float32Array(Math.max(0,Math.round(s*sr)-keep)));out.F=F;src=c2;
  }
  const q=w.slice(src);for(let i=0;i<Math.min(out.F,q.length);i++)q[i]*=i/out.F;out.push(q);
  const o=new Float32Array(out.reduce((n,p)=>n+p.length,0));let d=0;for(const p of out){o.set(p,d);d+=p.length}
  return {w:o,clear,at:out[0].length+out[1].length+out[2].length+out[3].length};   // at = 숫자('구장')가 시작하는 곳
}
// 끝소리가 사라지는 데 걸린 시간(ms): 짧으면 '장'이 뚝 끊긴 것
function aiEndFade(w,sr){
  const N=sr*.005|0,e=[];let pk=0;for(let i=0;i+N<=w.length;i+=N){let q=0;for(let j=0;j<N;j++)q+=w[i+j]**2;e.push(q=Math.sqrt(q/N));if(q>pk)pk=q}
  let a=e.length-1;while(a>0&&e[a]<pk*.35)a--;let b=e.length-1;while(b>a&&e[b]<pk*.012)b--;return (b-a)*5;
}
// 소리 높이(Hz, 0 = 모름): 0.05초 창에서 가장 닮은 되풀이 간격. 네 표본을 하나로 묶어 가볍게
function aiF0(w,sr,s0){
  const D=4,r=sr/D,N=r*.05|0,M=Math.ceil(r/60),g=new Float32Array(N+M);
  for(let i=0;i<g.length;i++){let x=0;for(let k=0;k<D;k++)x+=w[s0+i*D+k]||0;g[i]=x/D}
  let e=0;for(let i=0;i<N;i++)e+=g[i]**2;if(Math.sqrt(e/N)<.004)return 0;
  const lo=r/320|0,R=[];let bl=0,top=.5;
  for(let l=lo;l<M;l++){let a=0,b=1e-9,c=1e-9;for(let i=0;i<N;i++){a+=g[i]*g[i+l];b+=g[i]**2;c+=g[i+l]**2}R[l]=a/Math.sqrt(b*c);if(R[l]>top){top=R[l];bl=l}}
  for(let l=lo+1;l<bl;l++)if(R[l]>top*.93&&R[l]>=R[l-1]&&R[l]>=R[l+1]){bl=l;break}   // 두 배 간격을 잡은 것이면 앞의 것으로
  return bl?r/bl:0;
}
// 제목 끝이 내려가나: 끝 0.1초쯤의 높이가 숫자 높이의 93%보다 낮으면 참(모르면 참)
function aiTitleFalls(w,sr,at){
  const f=[];for(let s=at;s<w.length-sr*.05;s+=sr*.025|0){const x=aiF0(w,sr,s);if(x)f.push(x)}
  if(f.length<8)return true;const mid=a=>[...a].sort((p,q)=>p-q)[a.length>>1];
  return mid(f.slice(-4))<mid(f.slice(0,Math.max(5,f.length>>1)))*.93;
}
async function aiTitleWav(text,sty,sp,sr,steps){
  const t=aiTitleLine(text);let top=null,len=0,n=0;
  for(const seed of [1,2,3,4]){
    const v=aiTrimEnds(aiClean(await aiSynth(t,sty,steps,sp,seed),sr),sr),f=aiEndFade(v,sr),{w,clear,at}=aiTitlePause(v,sr,AI.titleIn/sp,AI.titleNum/sp,Math.max(3.2,(t.split(".")[0].match(/[가-힣]/g)||[]).length)/sp);
    n++;len||=v.length;const falls=!!at&&aiTitleFalls(w,sr,at),ok=Math.min(f,AI.titleSoft)+clear*40-(v.length<len*.85?100:0)+(falls?60:0);   // 첫 소리보다 많이 짧으면 글자가 빠진 것일 수 있어서 안 씀
    if(!top||ok>top.ok)top={w,ok,f,clear,falls};if(falls&&clear&&f>=AI.titleSoft&&(clear>1||n>1))break;
  }
  aiTitleWav.n=n;aiTitleWav.f=top.f;aiTitleWav.clear=top.clear;aiTitleWav.falls=top.falls;return top.w;
}

const DO={
  async init(d){
    AI=d.AI;aiCfg=d.cfg;aiIdx=d.idx;aiEp=d.ep;
    aiOrt=await import(d.urls.ort);
    aiOrt.env.wasm.wasmPaths={mjs:d.urls.mjs,wasm:d.urls.wasm};
    aiOrt.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;   // GitHub Pages는 스레드 하나
  },
  async model(d){aiSes[d.k]=await aiOrt.InferenceSession.create(d.bytes,{executionProviders:[aiEp],graphOptimizationLevel:"all"})},
  async warm(d){await aiSynthOne("안녕하세요.",aiStyle(d.voice,d.style),2,1)},
  async make(d){
    aiCalm=d.calm||0;aiRested=0;aiDue=performance.now()+(d.left||1e9)*.5;aiDue2=performance.now()+(d.left||1e9)*.8;
    const sp=Math.max(1,Math.min(d.max||AI.speedMax,d.speed));   // AI에게는 1~speedMax배로만 시키고, 나머지는 높이 그대로 천천히/빠르게 틀기(aiStretch)
    const t0=performance.now(),sty=aiStyle(d.voice,d.style),sr=aiCfg.ae.sample_rate;let wav,sec=0,ms=0;
    if(d.title)wav=await aiTitleWav(d.text,sty,sp,sr,Math.max(6,d.steps));
    else{
      const raw=await aiSynth(d.text,sty,d.steps,sp,d.seed);sec=raw.length/sr;ms=performance.now()-t0-aiRested;
      wav=aiStopPause(aiTrimEnds(aiClean(raw,sr),sr),d.text,sr,AI.stopIn/sp);
    }
    if(sp!==d.speed)wav=await aiStretch(wav,sp/d.speed,sr);
    if(wav.byteLength!==wav.buffer.byteLength)wav=wav.slice();
    aiCalm=0;return {wav,sr,sec,ms,...(d.title?{n:aiTitleWav.n,clear:aiTitleWav.clear,falls:aiTitleWav.falls}:{})};
  }
};
// 부탁은 온 차례대로 하나씩
let line=Promise.resolve();
self.onmessage=({data:d})=>{if(d.do==="hurry"){aiCalm=0;return}   // 만들던 것이 급해짐 → 쉬지 말고
  line=line.then(async()=>{
  try{const r=await DO[d.do](d)||{};self.postMessage({...r,id:d.id},r.wav?[r.wav.buffer]:[])}
  catch(e){aiCalm=0;self.postMessage({id:d.id,err:String(e?.message||e)})}
})};
