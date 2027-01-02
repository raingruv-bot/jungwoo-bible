/* 별성경 — js/grape.js : 황금 포도 = 통독 보상(2026-12-27 제이쌤 확정 시안 시안/황금포도-시안.txt)
   ■ 규칙(2026-12-30 제이쌤 "4장에 한 알"): 포도알은 '읽은 장 수'로 정해요 → 며칠에 나눠 읽든 같은 통독이면 송이 수가 같음(66권 = 297알 25송이).
     숫자는 아래 GRAPE의 ch(한 알 = 몇 장)·max(한 송이 가장 많은 알)·min(가장 적은 알)만 고치면 돼요. 알 수는 저장하지 않고 늘 마친 장 수로 계산(grapePlan·grapeGot).
   1회 분량을 마치면 그 회에 다 찬 알 수만큼 금 구슬이 진행 구슬(js/orb.js)에서 굴러가 박히고, 덜 찬 알은 금물이 읽은 만큼 차올라요. 송이가 다 차면 포도나무로 날아가 걸려요.
   모양은 css/grape.css. 저장은 하지 않아요(마친 장 수를 밖에서 받음) — 나중에 일반읽기에도 그대로 불러 쓸 수 있게.
   createGrape({orb, total, read, opt}) → {finish(…), view, paint, back, busy}
     orb = createOrb가 준 것, total() = 통독 전체 장 수, read() = 마친 장 수(둘 다 소수여도 됨), opt() = grapePlan의 둘째 칸(없어도 됨)
     finish({from, to, round}, ask) = round회째 분량을 막 마침(마친 장이 from → to로 늘어남). ask = 있으면 마지막 [아멘] 대신 부르는 물음(약속을 돌려줌) → 그 답이 finish의 답 → 축하 화면. 다 닫히면 끝나는 약속(Promise)
   그림은 모두 SVG. 움직이는 건 transform·opacity만(폰에서 가볍게, 금물 차오르기만 잠깐 예외), '동작 줄이기'면 결과만 보여 줘요 */
/* 규칙: ch 한 알 = 4장 · max/min 한 송이 = 11~12알(13알은 안 만듦)
   시간(ms): fill 금물 차기 · pulse 구슬 톡 · cover 어두워지기 · roll 굴러가기 · squash 찌그러짐 · gap 여러 알일 때 다음 알이 늦게 출발하는 틈 · rise 금물이 차오르기 · sway 출렁임까지 기다림 · text 글이 나올 때까지 · fly 포도나무로 날기 */
const GRAPE={ch:4,max:12,min:11,fill:800,pulse:420,cover:500,roll:1500,squash:220,gap:350,rise:1100,sway:180,text:650,fly:2000,ask:1800,dust:24,hangDust:28};
/* 전체 장 수 N → {G 알 수, st 알마다 첫 장(0부터, 맨 뒤에 N), sz 송이마다 알 수, from 송이마다 첫 알}. 장도 알도 고르게(차이는 1까지) */
// 둘째 칸(없어도 됨): floor = 이 통독만 알 수를 버림 · cut(k) = 알 경계를 직접 정함(절 단위 조각이 있는 통독, js/programs.js tongGrapeOpt)
// fixed = 이 통독만 알 수를 못박고 한 송이로(다윗의 마음으로 12알, 2027-01-02 제이쌤)
function grapePlan(N,{floor=false,cut=null,fixed=0}={}){
  const {ch,max,min}=GRAPE,even=(n,k)=>Array.from({length:k+1},(_,i)=>Math.floor(i*n/k));
  let G=Math.max(1,(floor?Math.floor:Math.round)(N/ch)),C=Math.ceil(G/max);
  if(fixed){G=fixed;C=1}
  if(C>1&&G<C*min){const lo=(C-1)*max,hi=C*min;G=G-lo<hi-G?lo:hi;C=Math.ceil(G/max)}   // 11·12알로 안 나뉘는 수면 가장 가까운 되는 수로(신약 260장: 65알 → 66알 = 11알 6송이)
  // 짧은 통독도 4장에 한 알 그대로(2026-12-31 제이쌤): 요한복음 21장 = 5알 한 송이. 송이를 채우려고 알을 늘리지 않음
  const from=even(G,C);
  return {G,st:cut?cut(G):even(N,G),sz:from.slice(1).map((v,i)=>v-from[i]),from:from.slice(0,-1)};
}
// 마친 장 수 m → {k 다 찬 알 수, got 다음 알에 찬 장 수, of 그 알의 장 수, on 알이 하나라도 달린 송이 수}
function grapeGot(P,m){
  let k=0;while(k<P.G&&P.st[k+1]<=m)k++;
  return {k,got:k<P.G?m-P.st[k]:0,of:k<P.G?P.st[k+1]-P.st[k]:0,on:P.from.filter(a=>a<k).length};
}
function createGrape({orb,total,read,opt=()=>({})}){
  const mq=matchMedia("(prefers-reduced-motion:reduce)"),calm=()=>mq.matches;
  const sleep=ms=>new Promise(r=>setTimeout(r,calm()?Math.min(ms,60):ms)),F=v=>v.toFixed(1),F2=v=>v.toFixed(2);
  const jit=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)-.5};   // 알 번호로 정해지는 흔들림(-.5~.5)
  const SX=.86,SY=.76;   // 알 사이 간격(알 지름 기준)
  // 12알 송이 모양 5가지(송이마다 돌아가며). off = 줄마다 옆으로 미는 칸, side = 큰 잎이 가리는 쪽(-1 왼쪽)
  const VAR12=[
    {rows:[2,4,3,2,1],off:[.5,0,0,0,0],tilt:12,side:-1},{rows:[2,4,3,2,1],off:[-.5,0,0,0,0],tilt:7,side:1},
    {rows:[2,3,4,2,1],off:[.5,.5,0,0,0],tilt:15,side:-1},{rows:[2,4,3,3],off:[-.5,0,0,.5],tilt:9,side:1},
    {rows:[2,3,3,2,1,1],off:[.5,.5,0,0,0,.35],tilt:17,side:-1}];
  const SHP={13:[[2,4,3,3,1],[.5,0,0,.5,0]],14:[[2,4,4,3,1],[.5,0,.5,0,.5]],15:[[2,4,4,3,2],[.5,0,.5,0,0]],16:[[2,4,4,3,2,1],[.5,0,.5,0,0,0]]};
  function cut(m){const r=[];for(const c of VAR12[0].rows){if(m<1)break;r.push(Math.min(c,m));m-=c}return [r,VAR12[0].off.slice(0,r.length)]}   // 12알보다 작은 송이 = 12알 모양에서 아래 꼭지 쪽부터 뺀 모양(11알 = 2·4·3·2)
  function gen(m){let k=1;while(k*(k+1)/2<m)k++;const r=[];for(let i=k;i>0;i--)r.push(i);let ex=k*(k+1)/2-m;for(let i=r.length-1;ex>0&&i>=0;i--){const t=Math.min(ex,r[i]);r[i]-=t;ex-=t}return r.filter(x=>x>0)}
  function shapeOf(k,ci){
    if(k===12)return VAR12[ci%5];
    const [rows,off]=k<12?cut(k):SHP[k]||[gen(k),null],mi=ci%2===1;   // 홀수 번째 송이는 좌우를 뒤집음
    return {rows,off:(off||rows.map(()=>0)).map(v=>mi?-v:v),tilt:[12,7,15,9,17][ci%5],side:mi?1:-1};
  }

  /* ── 지금 그림에 쓰는 값 ── n = 마친 장 수, D = 전체 장 수, now = grapeGot(다 찬 알·차는 중인 알) */
  let n=0,D=1,O=null,sz=[1],from=[0],pl=grapePlan(1),now=grapeGot(pl,0);
  function plan(m){
    const N=Math.max(1,total()),o=opt();if(N!==D||o!==O){D=N;O=o;pl=grapePlan(D,o);({sz,from}=pl)}
    n=Math.max(0,Math.min(D,m));now=grapeGot(pl,n);
  }
  const home=k=>{let i=0;while(i<sz.length-1&&k>=from[i]+sz[i])i++;return i};   // k번째 알(0부터)이 달린 송이
  const cur=()=>home(now.k);
  const filled=i=>Math.max(0,Math.min(sz[i],now.k-from[i]));
  const sizeText=()=>{const m={};sz.forEach(v=>m[v]=(m[v]||0)+1);return Object.keys(m).sort((a,b)=>b-a).map(k=>`${k}알 ${m[k]}송이`).join(" + ").replace(/ /g,"\u00a0")};

  /* ── 송이 그리기 ── */
  function layout(rows,cx,top,W,H,maxD,off,sd){
    const d=Math.min(maxD,W/(Math.max(...rows)*SX+1-SX),H/(1+(rows.length-1)*SY)),s=[];
    rows.forEach((c,ri)=>{for(let j=0;j<c;j++){const i=s.length,u=c>1?(j-(c-1)/2)/((c-1)/2):0;
      const z=Math.max(0,Math.min(1,1-Math.abs(u)*.7+jit(i+sd,3)*.45));   // 0 = 뒤쪽, 1 = 앞쪽
      s.push({x:cx+(j-(c-1)/2+off[ri])*d*SX*(1-.07*(1-z))+jit(i+sd,1)*d*.13,y:top+d/2+ri*d*SY+jit(i+sd,2)*d*.11-z*d*.05,r:d*.5*(.82+.26*z),z})}});
    return {s,d};
  }
  function berry(b,i,kind,lean=0){   // kind: e 빈 자리 | p 금물이 차는 중(높이는 pour가 정함, lean = 송이가 기운 만큼 되돌려 물은 늘 수평) | f 찬 알 | n 지금 막 열릴 알
    const r=b.r;
    if(kind==="p")return berry(b,i,"e")+`<g class="pt" data-i="${i}" data-r="${F2(r)}" transform="translate(${F(b.x)} ${F(b.y)}) rotate(${-lean})"><g class="in">${berry({...b,x:0,y:0},i,"f").replace('class="bf"','class="bi"')}</g><ellipse class="top" fill="#fff0ae" stroke="#c98f28" stroke-width="${F2(r*.04)}"/></g>`;
    if(kind==="e")return `<circle class="be" cx="${F(b.x)}" cy="${F(b.y)}" r="${F2(r*.94)}"/>`;
    return `<g class="bf${kind==="n"?" nw":""}" data-i="${i}" transform="translate(${F(b.x)} ${F(b.y)})"><g class="cl"><circle r="${F2(r)}" fill="url(#gp-gold)" stroke="#8a5a12" stroke-width="${F2(Math.max(.4,r*.07))}"/>`
      +(r>3?`<ellipse cx="${F2(-r*.34)}" cy="${F2(-r*.4)}" rx="${F2(r*.3)}" ry="${F2(r*.17)}" transform="rotate(-32 ${F2(-r*.34)} ${F2(-r*.4)})" fill="#fffdf0" opacity=".9"/><ellipse cx="${F2(r*.26)}" cy="${F2(r*.5)}" rx="${F2(r*.36)}" ry="${F2(r*.1)}" fill="#fff1b0" opacity=".4"/>`:"")
      +(r>6&&i%3===1?`<use href="#gp-star" fill="#fff" transform="translate(${F2(r*.22)} ${F2(-r*.52)}) scale(${F2(r*.17)})"/>`:"")
      +(b.z<.95?`<circle r="${F2(r)}" fill="#2a1704" opacity="${F2((1-b.z)*.34)}"/>`:"")+`<circle class="hl" r="${F2(r)}"/></g></g>`;
  }
  // 금물 높이 v(0~1): 알의 아래쪽 v만큼만 보이게 자르고, 물 윗면(납작한 타원)을 그 높이에
  function pour(g,v){
    const r=+g.dataset.r,y=r-2*r*v,w=Math.sqrt(Math.max(0,r*r-y*y)),t=g.querySelector(".top");
    g.style.display=v>0?"":"none";g.querySelector(".in").style.clipPath=`inset(${F((1-v)*100)}% -5% -5% -5%)`;
    t.setAttribute("cy",F2(y));t.setAttribute("rx",F2(w*.97));t.setAttribute("ry",F2(r>6?w*.17:0));
  }
  const pourAll=svg=>svg.querySelectorAll(".pt").forEach(g=>pour(g,now.got/now.of));
  function rise(g,a,b){   // 금물이 a → b로 차오름
    if(calm()){pour(g,b);return Promise.resolve()}
    return new Promise(done=>{const t0=performance.now(),f=t=>{const u=Math.max(0,Math.min(1,(t-t0)/GRAPE.rise)),k=1-(1-u)**3;pour(g,Math.max(0,Math.min(1,a+(b-a)*k+Math.sin(u*Math.PI*5)*(1-u)*.025)));if(u<1)requestAnimationFrame(f);else{pour(g,b);done()}};requestAnimationFrame(f)});
  }
  // o={cx,top,W,H,maxD,ci, nw 막 열릴 알 번호들, pt 금물이 찰 알 번호(기본 = 지금 차는 중인 알), halo} → {h 그림, s 알 자리, d 알 지름, ht 높이, rows}
  function cluster(o){
    const size=sz[o.ci],V=shapeOf(size,o.ci),{rows,off,tilt,side}=V,f=filled(o.ci),nw=o.nw||[],pt=o.pt??(now.got?now.k-from[o.ci]:-1),wet=now.got?now.k-from[o.ci]:-1,{cx,top}=o;
    const L=layout(rows,cx,top,o.W,o.H,o.maxD,off,(o.ci%5)*17),d=L.d,sc=Math.max(d,6)/30;
    const pmin=-(rows[0]-1)/2+off[0],pmax=(rows[0]-1)/2+off[0],ht=d*(1+(rows.length-1)*SY),a=tilt*Math.PI/180,dx=+F(ht*Math.sin(a)*.45),sx=cx+(pmin+pmax)/2*d*SX;
    let h=o.halo?`<circle class="halo" cx="${cx}" cy="${F(top+ht*.5)}" r="${F(ht*.95)}" fill="url(#gp-glow)"/>`:"";
    h+=`<g transform="translate(${dx} 0) rotate(${tilt} ${F(cx)} ${F(top)})"><g class="sw" data-px="${F(sx)}" data-py="${F(top)}">`;
    h+=`<g transform="translate(${F(sx)} ${F(top+d*.1)}) scale(${sc.toFixed(3)})" fill="none" stroke-linecap="round"><path d="M0 3C0-6 3-14 11-25" stroke="#7a4f12" stroke-width="4.6"/><path d="M0 3C0-6 3-14 11-25" stroke="#d9a838" stroke-width="3"/><ellipse cx="11" cy="-25" rx="2" ry="1.3" transform="rotate(-50 11 -25)" fill="#f3d27a" stroke="#7a4f12" stroke-width=".6"/><path d="M6-16c5-3 9-1 9 3c0 3-4 3-4 0c0-3 5-4 8-1c2 2 2 5 5 4c2-1 1-4-1-4" stroke="#c99a35" stroke-width="1.1"/></g>`;
    h+=`<g class="${d<9?"tiny":""}">`;
    for(const i of [...Array(size).keys()].sort((p,q)=>L.s[p].z-L.s[q].z)){   // 뒤쪽 알부터 그려 앞쪽 알이 겹쳐 보임
      const b=L.s[i];
      h+=nw.includes(i)?berry(b,i,i===wet?"p":"e",tilt)+`<circle class="gw" data-i="${i}" cx="${F(b.x)}" cy="${F(b.y)}" r="${F(b.r*2.6)}" fill="url(#gp-glow)"/>`+berry(b,i,"n"):berry(b,i,i<f?"f":i===pt?"p":"e",tilt);
    }
    // 큰 잎: 줄기에서 나와 맨 위 줄 옆 한 알 자리를 덮음(알보다 위에)
    const ed=side<0?pmin:pmax,ex=cx+ed*d*SX,bx=ex+side*d*.45,by=top-d*.05,vx=cx+(ed+side)*d*SX-bx,vy=top+d*.5-by,w=Math.max(.6,d*.05);
    const q=`M${F(sx)} ${F(top+d*.04)}Q${F(ex)} ${F(top-d*.32)} ${F(bx)} ${F(by)}`;
    h+=`</g><path d="${q}" stroke="#7a4f12" stroke-width="${F2(w*1.6)}" fill="none" stroke-linecap="round"/><path d="${q}" stroke="#d9a838" stroke-width="${F2(w)}" fill="none" stroke-linecap="round"/><use href="#gp-leaf" transform="translate(${F(bx)} ${F(by)}) rotate(${(Math.atan2(vx,-vy)*180/Math.PI).toFixed(0)}) scale(${((Math.hypot(vx,vy)+d*.5)/22).toFixed(3)})"/></g></g>`;
    const c=Math.cos(a),s=Math.sin(a);
    return {h,s:L.s.map(b=>({x:cx+(b.x-cx)*c-(b.y-top)*s+dx,y:top+(b.x-cx)*s+(b.y-top)*c,r:b.r})),d,ht,rows,dx};
  }
  function twinkles(cx,top,d,rows){   // 다 찬 송이 둘레 별빛 9개
    const w=Math.max(...rows)*d*SX+d*(1-SX),ht=d*(1+(rows.length-1)*SY);
    return [[-.66,.12,.2],[.62,.04,.16],[-.74,.52,.14],[.7,.46,.2],[-.52,.92,.16],[.56,.9,.13],[.42,-.16,.12],[-.3,1.06,.12],[.08,-.22,.1]]
      .map(([x,y,k],i)=>`<g transform="translate(${F(cx+x*w)} ${F(top+y*ht)}) scale(${F2(d*k)})"><use class="tw" href="#gp-star" fill="#f6d97c" style="animation-delay:${i*230}ms"/></g>`).join("");
  }

  /* ── 화면 조각 ── */
  const root=el("div",{id:"gp"});
  root.innerHTML=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<radialGradient id="gp-gold" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff7cf"/><stop offset=".28" stop-color="#f8d867"/><stop offset=".72" stop-color="#e0a72c"/><stop offset="1" stop-color="#b07619"/></radialGradient>
<radialGradient id="gp-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".45" stop-color="#f6d97c" stop-opacity=".35"/><stop offset="1" stop-color="#f6d97c" stop-opacity="0"/></radialGradient>
<linearGradient id="gp-lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2dc8c"/><stop offset=".55" stop-color="#d1bb58"/><stop offset="1" stop-color="#93a04a"/></linearGradient>
<path id="gp-star" d="M0-1L.2-.2L1 0L.2 .2L0 1L-.2 .2L-1 0L-.2-.2Z"/>
<g id="gp-leaf"><path d="M0 0C-3-2-9-1-12-7C-9-8-9-12-11-15C-7-14-4-17-1-22C2-17 5-15 10-16C8-12 8-9 12-7C9-1 3-2 0 0Z" fill="url(#gp-lg)" stroke="#8a6a1c" stroke-width=".5"/><path d="M0 0L-1-19M0-3L-9-9M0-4L8-10M-1-10L-8-14M-1-11L6-15" stroke="#e2c36e" stroke-width=".7" fill="none" opacity=".6"/></g>
</defs></svg>
<button type="button" id="gp-mini" aria-label="나의 포도나무 보기"><svg viewBox="0 0 48 62" aria-hidden="true"></svg></button>
<div id="gp-cel" role="dialog" aria-label="포도알"><svg aria-hidden="true"></svg><div class="day"></div><div class="txt"><h2></h2><p></p><button type="button" class="ok"></button></div></div>
<div id="gp-vine" role="dialog" aria-label="나의 포도나무"><svg aria-hidden="true"></svg><div class="hd"><div><b>나의 포도나무</b><small></small></div></div><div class="txt"><h2></h2><p></p><button type="button" class="ok">아멘</button></div></div>
<div id="gp-fx" aria-hidden="true"><div class="ball"><div class="g"><svg viewBox="0 0 10 10"><path d="M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z" fill="#fff8dc" opacity=".8"/></svg></div><img alt="" src="img/%ED%8F%AC%EB%8F%84%EC%95%8C-%EC%9C%A0%EB%A6%AC.webp?v=1"><div class="hx"></div></div></div>`;
  document.body.append(root);
  const q=s=>root.querySelector(s),mini=q("#gp-mini"),cel=q("#gp-cel"),vine=q("#gp-vine"),fx=q("#gp-fx"),ball0=q(".ball"),cs=cel.querySelector("svg"),vs=vine.querySelector("svg");
  const okC=cel.querySelector(".ok"),okV=vine.querySelector(".ok");
  vine.querySelector(".hd").append(xBox(()=>closeVine(),"닫기","card"));
  for(const p of [cel,vine])p.addEventListener("wheel",e=>e.preventDefault(),{passive:false});   // 밑에 깔린 본문이 같이 스크롤되지 않게
  let busy=false,ask=null,shut=null,geo={},last=null,turnNo=0,todo=[],goal=0;   // shut = 다 닫히면 부를 것, last = 막 완성된 송이 번호, todo = 아직 안 보여 준 송이들, goal = 이번에 마친 장 수

  const paint=()=>{if(busy)return;plan(read());drawMini()};
  function drawMini(){const c=cluster({cx:24,top:17,W:42,H:40,maxD:13,ci:cur()});mini.firstElementChild.innerHTML=c.h;pourAll(mini)}

  /* ── 움직임 ── */
  function roll(S,T,r0,r1){   // 구슬 자리 S → 빈 자리 T, 굴러간 거리만큼 돌고 작아짐. 유리 구슬 → 금 구슬
    if(calm())return Promise.resolve();
    const ball=ball0.cloneNode(true),g=ball.querySelector(".g"),c1={x:S.x+30,y:S.y+170},c2={x:T.x-110,y:T.y+60},N=28,K=[],R=[];let prev=null,rot=0;
    fx.append(ball);
    ball.style.width=ball.style.height=r1*2+"px";ball.style.display="block";
    for(let i=0;i<=N;i++){
      const u=i/N,t=u<.5?2*u*u:1-((-2*u+2)**2)/2,m=1-t,at=k=>m*m*m*S[k]+3*m*m*t*c1[k]+3*m*t*t*c2[k]+t*t*t*T[k],x=at("x"),y=at("y"),r=r0+(r1-r0)*Math.min(1,t*1.15);
      if(prev){const dx=x-prev.x,dy=y-prev.y;rot+=Math.sign(dx||1)*Math.hypot(dx,dy)/r*57.3}
      prev={x,y};
      K.push({transform:`translate(${F(x-r1)}px,${F(y-r1)}px) scale(${(r/r1).toFixed(3)})`,offset:u});R.push({transform:`rotate(${rot.toFixed(0)}deg)`,offset:u});
    }
    const o={duration:GRAPE.roll,fill:"forwards"},a=ball.animate(K,o);g.animate(R,o);
    ball.querySelector("img").animate([{opacity:1},{opacity:1,offset:.25},{opacity:0}],o);
    ball.querySelector(".hx").animate([{opacity:0},{opacity:0,offset:.25},{opacity:1}],o);
    return a.finished.then(()=>ball.animate([{transform:K[N].transform},{transform:`translate(${F(T.x-r1)}px,${F(T.y-r1+r1*.12)}px) scale(1.14,.86)`},{transform:K[N].transform}],{duration:GRAPE.squash,easing:"ease-out",fill:"forwards"}).finished)
      .then(()=>ball.remove());
  }
  const bit=(cls,css,ms)=>{const e=el("i",{className:cls});e.style.cssText=css;fx.append(e);setTimeout(()=>e.remove(),ms)};
  function sparkle(x,y,num,spread){if(calm())return;for(let i=0;i<num;i++){const a=i/num*Math.PI*2+jit(i,9);bit("spk",`left:${F(x)}px;top:${F(y)}px;--dx:${(Math.cos(a)*spread).toFixed(0)}px;--dy:${(Math.sin(a)*spread).toFixed(0)}px`,950)}}
  function dust(x,y,w,num){if(calm())return;for(let i=0;i<num;i++){const s=F(2+Math.random()*3);
    bit("dust",`left:${F(x+(Math.random()-.5)*w)}px;top:${F(y+(Math.random()-.5)*w*.6)}px;width:${s}px;height:${s}px;animation-delay:${Math.random()*380|0}ms;--dx:${(Math.random()-.5)*44|0}px;--dy:${40+Math.random()*90|0}px`,2300)}}
  function sway(svg){   // 송이 전체가 줄기를 축으로 출렁
    if(calm())return;
    svg.querySelectorAll(".sw").forEach(g=>{const x=+g.dataset.px,y=+g.dataset.py,t=(a,k)=>({transform:`translate(${x}px,${y}px) rotate(${a}deg) scale(${k}) translate(${-x}px,${-y}px)`});
      g.animate([t(0,1),t(4.5,1.025),t(-3.2,.995),t(1.8,1.01),t(-.7,1),t(0,1)],{duration:1500,easing:"ease-out"})});
  }

  /* ── 축하 화면 ── 자리는 시안(380×740, 위 상태바 뺌)을 이 화면 크기에 맞춤 */
  function drawCel(ci,nw,pt){
    const W=innerWidth,H=innerHeight,k=Math.min(1,H/740,W/380),cx=W/2,top=Math.round(H*176/740);
    const c=cluster({cx,top,W:250*k,H:270*k,maxD:58*k,ci,nw,pt,halo:true});
    cs.setAttribute("viewBox",`0 0 ${W} ${H}`);cs.innerHTML=c.h;pourAll(cs);geo={...c,cx,top};
    cel.querySelector(".day").style.top=Math.max(84,H*88/740)+"px";cel.querySelector(".txt").style.top=H*490/740+"px";
  }
  function celText(h,p,btn){const t=cel.querySelector("h2");t.textContent=h;t.style.cssText="white-space:nowrap";for(let s=27;t.scrollWidth>t.clientWidth&&s>18;)t.style.fontSize=--s+"px";   // 긴 제목은 한 줄에 들어가게 조금 작게
    cel.querySelector("p").innerHTML=p;okC.textContent=btn;okC.style.display=btn?"":"none";cel.classList.add("say")}
  function finish(r,more=null){
    if(busy)return Promise.resolve();
    busy=true;ask=more;
    return new Promise(f=>{shut=f;play(r)});
  }
  // 이번에 다 찬 알들을 송이마다 묶어(드물게 두 송이에 걸침) 차례로 보여 줌. 다 찬 알이 없으면 차는 중인 알 하나만
  async function play({from:a,to,round}){
    plan(to);goal=n;const k1=now.k;plan(a);todo=[];
    for(let i=now.k;i<k1;i++){const c=home(i),t=todo.at(-1);if(t?.ci===c)t.list.push(i-from[c]);else todo.push({ci:c,list:[i-from[c]]})}
    if(!todo.length)todo.push({ci:cur(),list:[]});
    document.fonts?.load('700 27px "Hahmlet"',"포도알 한두세네이열렸어요황금송완성통독주나무에번째가말씀의매차오르고있");
    await sleep(GRAPE.fill);orb.pulse();await sleep(GRAPE.pulse);
    cel.querySelector(".day").textContent=`통독 ${round}회째 · 1회 분량 끝`;document.body.classList.add("gp-on");
    show(round,true);
  }
  const COUNT=["","한","두","세","네","다섯","여섯"];
  async function show(round,first){
    const {ci,list}=todo.shift(),size=sz[ci],end=from[ci]+size,more=todo.length>0,p0=now.got?now.got/now.of:0,k0=now.k;
    const G=grapeGot(pl,goal),pt=G.got&&home(G.k)===ci?G.k-from[ci]:-1,idx=(list.at(-1)??-1)+from[ci]+1,full=list.length>0&&idx===end;   // pt = 끝난 뒤 금물이 차는 중일 알
    drawCel(ci,list,pt);const wet=pt>=0?cs.querySelector(`.pt[data-i="${pt}"]`):null,w0=G.k===k0?p0:0;if(wet)pour(wet,w0);
    cel.classList.remove("say");cel.classList.add("on");
    await sleep(GRAPE.cover);
    const o=orb.el.getBoundingClientRect(),S={x:o.left+o.width/2,y:o.top+o.height/2};
    if(first)orb.empty();
    await Promise.all(list.map(async(i,j)=>{
      const b=geo.s[i];await sleep(j*GRAPE.gap);await roll(S,b,o.width*.306,b.r);
      cs.querySelectorAll(`.nw[data-i="${i}"],.gw[data-i="${i}"]`).forEach(e=>e.classList.add("on"));sparkle(b.x,b.y,6,Math.max(30,b.r*2));
    }));
    if(wet){const b=geo.s[pt];if(!list.length)sparkle(b.x,b.y,8,Math.max(30,b.r*2));await rise(wet,w0,G.got/G.of)}
    const at=geo.s[list.at(-1)??pt];setTimeout(()=>{sway(cs);dust(at.x,at.y+20,150,GRAPE.dust)},GRAPE.sway);
    plan(more?pl.st[end]:goal);last=full?ci:null;drawMini();
    if(more)next=()=>show(round,false);
    await sleep(GRAPE.text);
    if(!list.length){
      const rem=G.of-G.got;
      celText("말씀의 열매가 차오르고 있어요",Number.isInteger(G.got)&&Number.isInteger(G.of)?`이번 포도알 <b>${G.got}</b>/<b>${G.of}</b>장<span>${rem}장만 더 읽으면 포도알 한 알!</span>`:`이번 포도알 <b>${Math.round(G.got/G.of*100)}</b>%<span>조금만 더 읽으면 포도알 한 알!</span>`,ask?"":"아멘");askSoon();return;
    }
    if(!full){
      const rem=end-idx,msg=rem>=4?"어서 한 송이를 채워 보아요!":rem>1?`${rem}알만 더 채우면 황금포도 한 송이!`:"한 알만 더 채우면 한 송이가 완성돼요!";
      celText(`포도알 ${COUNT[list.length]||list.length} 알이 열렸어요`,`이번 송이 <b>${size-rem}</b>/<b>${size}</b>알<span>${msg}</span>`,ask?"":"아멘");askSoon();return;
    }
    cs.querySelectorAll(".bf").forEach(e=>{e.querySelector(".hl").style.animationDelay=e.dataset.i*70+"ms";e.classList.add("rip")});
    cs.querySelector(".halo").classList.add("on");
    cs.insertAdjacentHTML("beforeend",twinkles(geo.cx,geo.top,geo.d,geo.rows));sparkle(geo.cx,geo.top+geo.ht*.4,14,120);
    await sleep(500);
    const hang=sz.length>1?"포도나무에 걸기":ask?"":"아멘";   // 한 송이뿐인 짧은 통독은 포도나무 없이 여기서 끝
    if(n>=D)celText("통독 완주!",sz.length>1?`황금포도 <b>${sz.length}</b>송이가 다 열렸어요`:`믿음의 열매 · <b>${round}</b>회 분량`,hang);
    else celText("황금포도 한 송이 완성!",`믿음의 열매 · <b>${Math.round(pl.st[end]-pl.st[from[ci]])}</b>장`,hang);
    if(sz.length<2)askSoon();
  }
  let next=null;   // 포도나무에 건 뒤 이어서 보여 줄 다음 송이(이번에 두 송이에 걸쳐 찼을 때)
  const goNext=()=>{const f=next;next=null;vine.classList.remove("on","say");f()};
  // 마지막 [아멘] 자리의 물음: 글을 읽을 틈(GRAPE.ask)을 준 뒤 축하 화면 위에 띄움. ◁나 ×로 서두르면 바로
  const askNow=()=>{if(!ask)return;const f=ask;ask=null;f().then(over)},askSoon=()=>{if(ask)setTimeout(askNow,GRAPE.ask)};
  function over(v){busy=false;last=null;cel.classList.remove("on","say");vine.classList.remove("on","say");document.body.classList.remove("gp-on");const f=shut;shut=null;f?.(v)}
  okC.onclick=()=>{
    if(!cel.classList.contains("say"))return;
    if(last!==null&&sz.length>1){cel.classList.remove("on","say");openVine(last)}else if(ask)askNow();else over();
  };

  /* ── 포도나무 ── 꺾인 데 없이 곡선만. 아래 줄부터, 줄기 가까운 쪽부터 양옆 번갈아 열림 */
  function drawVine(hi){
    const W=innerWidth,H=innerHeight,C=sz.length,cols=C<=1?1:C<=4?2:C<=12?4:6,half=Math.max(1,Math.ceil(cols/2)),rows=Math.max(1,Math.ceil(C/(half*2)));
    const TX=W/2,Y0=Math.min(138,H*.19),Y1=H-128,rh=(Y1-Y0)/rows,reach=Math.min(172,W/2-18,64+half*36),tx=y=>TX+Math.sin((y-Y0)/130)*13;
    const bez=(B,t)=>{const m=1-t,p=k=>m*m*m*B[0][k]+3*m*m*t*B[1][k]+3*m*t*t*B[2][k]+t*t*t*B[3][k];return {x:p("x"),y:p("y")}};
    const taper=(pts,w0,w1)=>{const A=[],Z=[];pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let nx=a.y-b.y,ny=b.x-a.x;const l=Math.hypot(nx,ny)||1,w=(w0+(w1-w0)*i/(pts.length-1))/2;nx*=w/l;ny*=w/l;A.push(F(p.x+nx)+" "+F(p.y+ny));Z.unshift(F(p.x-nx)+" "+F(p.y-ny))});return `<path d="M${A.join("L")}L${Z.join("L")}Z" fill="#5a3d22"/>`};
    const line=(pts,w)=>`<path d="M${pts.map(p=>F(p.x)+" "+F(p.y)).join("L")}" stroke="#8a6440" stroke-width="${w}" fill="none" stroke-linecap="round" opacity=".55"/>`;
    const slots=[];for(let r=rows-1;r>=0;r--)for(let k=0;k<half;k++)for(const sd of [-1,1])slots.push({r,k,sd});
    const used=slots.slice(0,C),B={};   // 줄·방향마다 가지 하나
    used.forEach(({r,sd})=>{const key=r+"_"+sd;if(B[key])return;
      const yb=Y0+r*rh+rh*.1,s={x:tx(yb+14),y:yb+14},tip={x:TX+sd*reach,y:yb-2+jit(r,sd+7)*12};
      B[key]=[s,{x:s.x+sd*34,y:yb-14},{x:tip.x-sd*reach*.38,y:yb-20+jit(r,sd+3)*10},tip]});
    const topY=Math.min(...Object.values(B).map(b=>b[0].y))-18,tp=Array.from({length:29},(_,i)=>{const y=H+4-(H+4-topY)*i/28;return {x:tx(y),y}}),tt=tp[28];
    let h=`<g class="br">${taper(tp,15,5)}${line(tp.map(p=>({x:p.x-2,y:p.y})),1.6)}<path d="M${F(tt.x)} ${F(tt.y)}c4-8 12-10 14-4c2 5-4 7-6 3c-2-4 3-7 7-5" stroke="#8a6440" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    const lf=Math.max(.6,Math.min(1.15,reach/(half+.2)/58));
    Object.entries(B).forEach(([key,bz])=>{const sd=+key.split("_")[1],pts=Array.from({length:23},(_,i)=>bez(bz,i/22)),e=bz[3];
      h+=taper(pts,6.5,1.6)+line(pts.map(p=>({x:p.x,y:p.y-1.3})),1.1)+`<path d="M${F(e.x)} ${F(e.y)}c${sd*6}-5 ${sd*11} 1 ${sd*7} 6c${-sd*3} 3 ${-sd*6} 0 ${-sd*4}-3" stroke="#8a6440" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
      [.32,.78].forEach((t,j)=>{const p=bez(bz,t);h+=`<use href="#gp-leaf" transform="translate(${F(p.x)} ${F(p.y-1)}) rotate(${sd*(j?62:28)}) scale(${F2(lf*(j?.8:1))})"/>`})});
    h+="</g>";
    let P=null;const here=n<D?cur():-1,cw=reach/(half+.18);
    used.forEach((u,i)=>{
      const bz=B[u.r+"_"+u.sd],gx=TX+u.sd*reach*(u.k+.62)/(half+.18);let p=null,bd=1e9;
      for(let t=0;t<=60;t++){const c=bez(bz,t/60),dd=Math.abs(c.x-gx);if(dd<bd){bd=dd;p=c}}
      const top=p.y+5,c=cluster({cx:p.x,top,W:cw*.8,H:rh*.62,maxD:cw*.25,ci:i});
      if(i===hi){P={cx:p.x,top,d:c.d,ht:c.ht,rows:c.rows};h+=`<circle class="gw" cx="${F(p.x)}" cy="${F(top+c.ht*.5)}" r="${F(c.ht*1.6)}" fill="url(#gp-glow)"/>`}
      h+=`<g${i===hi?' class="fly"':""}>${c.h}</g>`;
      if(i===here)h+=`<circle class="be nxt" cx="${F(p.x+c.ht*.08)}" cy="${F(top+c.ht*.5)}" r="${F(Math.max(c.ht*.62,10))}"/>`;
    });
    vs.setAttribute("viewBox",`0 0 ${W} ${H}`);vs.innerHTML=h;pourAll(vs);
    vine.querySelector("small").textContent=`${C}송이 중 ${sz.filter((z,i)=>filled(i)===z).length}송이 완성 · ${sizeText()}`;
    return P;
  }
  function openVine(hi=null){okV.style.display="";const P=drawVine(hi);vine.classList.remove("say");vine.classList.add("on");if(hi!==null)ceremony(P,hi,++turnNo)}
  // 막 완성된 큰 송이가 화면 가운데에서 자기 자리로 날아가 걸림
  async function ceremony(P,hi,id){
    const fly=vs.querySelector(".fly"),k=geo.d/P.d,km=k*.45+.55,M={x:(geo.cx+P.cx)/2+40,y:Math.min(geo.top,P.top)-60};
    const tr=(x,y,s,offset)=>({transform:`translate(${F(x)}px,${F(y)}px) scale(${s.toFixed(3)})`,offset}),x0=geo.cx-k*P.cx,y0=geo.top-k*P.top;
    if(!calm())await fly.animate([tr(x0,y0,k,0),tr(x0,y0,k,.12),tr(M.x-km*P.cx,M.y-km*P.top,km,.55),tr(P.cx*-.12,P.top*-.12,1.12,.86),tr(0,0,1,1)],{duration:GRAPE.fly,easing:"cubic-bezier(.45,0,.25,1)",fill:"both"}).finished.catch(()=>{});
    if(id!==turnNo)return;   // 날아가는 중에 ×로 닫음
    vs.querySelector(".gw").classList.add("on");
    const y=P.top+P.ht*.5;sparkle(P.cx,y,10,Math.max(50,P.ht*1.3));dust(P.cx,y,100,GRAPE.hangDust);
    if(!calm()){
      const sw=a=>({transform:`translate(${P.cx}px,${P.top}px) rotate(${a}deg) translate(${-P.cx}px,${-P.top}px)`});
      fly.animate([sw(9),sw(-5),sw(2.5),sw(0)],{duration:1200,easing:"ease-out"});
      vs.querySelector(".br").animate([0,4,-2,0].map(v=>({transform:`translateY(${v}px)`})),{duration:700,easing:"ease-out"});
    }
    vs.insertAdjacentHTML("beforeend",twinkles(P.cx,P.top,P.d,P.rows));
    await sleep(700);if(id!==turnNo)return;
    const all=n>=D;
    vine.querySelector("h2").textContent=all?"황금포도나무가 다 열렸어요!":`포도나무에 ${hi+1}번째 황금포도가 열렸어요`;
    vine.querySelector("p").textContent=all?"통독 완주, 믿음의 열매예요":"다음 송이도 어서 채워 보아요!";
    okV.style.display=ask&&!next?"none":"";vine.classList.add("say");if(!next)askSoon();
  }
  function closeVine(){turnNo++;if(busy&&next){goNext();return}if(busy&&ask){askNow();return}vine.classList.remove("on","say");if(busy)over()}
  okV.onclick=closeVine;
  // 작은 송이를 누름: 포도나무 보기(송이가 하나뿐인 통독이면 그 송이만 크게)
  function view(){
    if(busy)return;
    paint();if(sz.length>1){openVine();return}
    last=null;drawCel(0);cel.querySelector(".day").textContent="이번 송이";document.body.classList.add("gp-on");cel.classList.add("on");celText(`${now.k}/${sz[0]}알`,`${Math.round(D/pl.G)}장쯤 읽을 때마다 한 알씩 채워져요${now.got?`<span>다음 알 ${Number.isInteger(now.got)&&Number.isInteger(now.of)?`${now.got}/${now.of}장`:Math.round(now.got/now.of*100)+"%"}</span>`:""}`,"닫기");
  }
  mini.onclick=view;
  addEventListener("resize",()=>{if(!busy&&vine.classList.contains("on"))drawVine()});
  paint();
  return {finish,view,paint,get busy(){return busy},
    back(){   // 폰 ◁·Esc: 보이는 버튼을 누른 것과 같음. 굴러가거나 날아가는 중엔 아무 일 없음
      if(vine.classList.contains("on")){if(!busy||vine.classList.contains("say"))closeVine();return true}
      if(cel.classList.contains("on")){okC.click();return true}
      return busy;
    }};
}
