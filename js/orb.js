/* 별성경 — js/orb.js : 왼쪽 위 진행 구슬(2026-12-26 제이쌤 확정 시안 시안/통독-시안-최종.html)
   통독모드와 일반읽기가 같이 쓰는 파일이에요(모양은 css/orb.css, 유리덮개 그림은 img/orb-glass.webp).
   · 띠 = 지금 장을 읽은 만큼(구약 올리브 / 신약 화이트블루, 빈 띠는 어두움), 금빛 물 = 화면마다 다른 뜻(통독 = 오늘 마친 장)
   · 장을 마치면: 커지면서 바로 띠가 12시부터 지워지며 꼭대기에서 안으로 부어짐 + 물이 한 칸 오름 → 새 장 숫자(chapter의 to)
   · 그림 층(아래→위): 캔버스 c1(바탕·물·물줄기·띠) → 유리덮개 → 캔버스 c2(빛: 띠 번짐·눈부신 끝·불똥·물보라) → 글씨
   · 작을 땐 '살전 3', 커지면 [데살로니가/전서 + 3] 1초 → 위로 넘어가 [물의 이름 + %] 1초 → 작아짐
   createOrb({label2, onTap}) → {chapter, quiet(커지지 않고 숫자만), ring, level, grow, shrink, up, held}
     label2 = 둘째 화면 글('오늘분량'), onTap = 작은 구슬을 눌렀을 때 할 일(없으면 커지기 — 일반읽기는 책 고르기를 넣으면 됨) */
/* 시간(ms): grow 커지기 · stay 화면 하나 보여 주기 · roll 넘어가기 · pour 띠가 안으로 부어지기(커지기·장 넘김과 같이 시작)
   num = 붓기 시작 뒤 새 장 숫자로 바뀌는 때 · today = 다 부은 뒤 '오늘분량 %'를 보여 주는 시간
   spark = 띠 끝 불똥 수(1초에) — 스크롤로 띠가 움직이면 더 많이 튐 */
const ORB={grow:650,stay:1000,roll:450,pour:1600,num:1000,today:800,spark:34,base:"earth"};   // base = 구슬 바탕: earth 흙빛 | black 블랙
// 구슬에 쓰는 짧은 책 이름: 앱 줄임말 그대로, '요1·요2·요3'만 장 숫자와 헷갈려서 요일·요이·요삼
const orbShort=b=>({61:"요일",62:"요이",63:"요삼"})[b]||KO_ABBR[b];
// 커졌을 때 이름: 전서·후서·일서·이서·삼서와 '예레미야 / 애가'는 두 줄, 나머지는 한 줄
const orbLong=b=>{const m=KO[b].match(/^(.+)(전서|후서|일서|이서|삼서|애가)$/);return m&&m[1].length>1?[m[1],m[2]]:[KO[b]]};
function createOrb({label2="오늘분량",onTap=null}={}){
  const box=el("div",{id:"orb-wrap"});
  box.innerHTML=`<div id="orb"><canvas class="c1"></canvas><img alt="" src="img/orb-glass.webp?v=1"><canvas class="c2"></canvas>
<div class="ot" aria-hidden="true"><div class="sm"><div class="bk"></div><div class="no"></div></div>
<div class="tk"><div class="rail"><div class="sl"><div class="nm nm1"></div><div class="tb tb1"></div></div><div class="sl"><div class="nm"></div><div class="tb tb2">0%</div></div></div></div></div>
<button type="button" class="hit"></button></div>`;
  document.body.append(box);
  const orb=box.firstElementChild,q=s=>orb.querySelector(s),rail=q(".rail"),hit=q(".hit"),art=orbArt(q(".c1"),q(".c2"));
  q(".sl:last-child .nm").textContent=label2;
  let ts=[],up=false,held=false,first=true,name="",pc=0,lv=0,key="",sizeT=0;
  const later=(ms,f)=>ts.push(setTimeout(f,ms)),stop=()=>{ts.forEach(clearTimeout);ts=[]};
  const place=()=>{orb.classList.toggle("up",up)};
  const say=()=>hit.setAttribute("aria-label",`${name}, ${label2} ${pc}%`);
  const setRing=(p,now)=>{p=Math.max(0,Math.min(1,p));orb.dataset.ring=p.toFixed(3);art.ring(p,now)};
  const setLevel=p=>{lv=p=Math.max(0,Math.min(1,p));pc=Math.round(p*100);art.level(p);q(".tb2").textContent=pc+"%";q(".tb2").classList.toggle("n3",pc>99);say()};
  function names(b,c){
    art.color(b<39);
    q(".bk").textContent=orbShort(b);for(const s of [".no",".tb1"]){q(s).textContent=c+1;q(s).classList.toggle("n3",c>98)}   // n3 = 세 자리(시편 100편~): 좁히고 조금 작게
    q(".nm1").replaceChildren(...orbLong(b).map(t=>el("div",{textContent:t})));
    name=`${KO[b]} ${c+1}${b===18?"편":"장"}`;say();
  }
  const pop=()=>{const e=q(".tb1");e.classList.remove("pop");void e.offsetWidth;e.classList.add("pop")};
  function shrink(){if(held)return;stop();orb.classList.remove("big");clearTimeout(sizeT);sizeT=setTimeout(()=>art.big(false),700)}
  function big(){
    stop();rail.classList.add("now");rail.classList.remove("up");void rail.offsetWidth;rail.classList.remove("now");
    clearTimeout(sizeT);art.big(true);orb.classList.add("big");
  }
  function grow(){
    big();
    // 물이 0%면 둘째 화면('오늘분량 0%')은 건너뛰고 바로 작아짐(2026-12-26 제이쌤 — 처음부터 0%는 맥빠짐)
    later(ORB.grow+ORB.stay,()=>{if(!pc)shrink();else{rail.classList.add("up");later(ORB.roll+ORB.stay,shrink)}});
  }
  hit.onclick=()=>{if(orb.classList.contains("big"))shrink();else if(onTap)onTap();else grow()};
  return {
    el:orb,grow,shrink,
    get held(){return held},
    up(on){up=on;place()},
    ring(p){if(!held)setRing(p)},level(p){if(!held)setLevel(p)},
    // 황금 포도(js/grape.js)가 쓰는 것: fill 하루 분량을 마침(작은 채로 띠가 부어지며 금물이 가득, 그동안 key 장으로 바뀌어도 안 커짐)
    //   → pulse 톡 → empty 금 구슬이 빠져나가 빔 → fresh 새 글자·물·빈 띠(아직 잡고 있음) → free 다시 스크롤을 따라감
    fill(b,c,ms,id=b+":"+c){stop();key=id;held=true;orb.classList.remove("big");clearTimeout(sizeT);art.big(false);
      if(art.calm())setRing(0,true);else{setRing(1,true);art.pour(ms);later(ms,()=>setRing(0,true))}setLevel(1)},
    pulse(){if(!art.calm())orb.animate([{scale:"1",translate:"0px 0px"},{scale:"1.12",translate:"-6px -5.3px"},{scale:"1",translate:"0px 0px"}],{duration:420,easing:"ease-in-out"})},   // 구슬 가운데(50,44)를 축으로
    empty(){setLevel(0)},
    fresh(b,c,to){names(b,c);setRing(0,true);setLevel(to);const s=q(".sm");s.classList.remove("pop");void s.offsetWidth;s.classList.add("pop")},
    free(){held=false},
    // 그냥 다른 장으로 감(다 읽고 넘긴 게 아님): 안 커지고 작은 구슬의 숫자만 조용히
    quiet(b,c,to,id=b+":"+c){
      if(first)return this.chapter(b,c,to,null,id);
      if(key===id)return;key=id;
      stop();held=false;delete orb.dataset.pour;names(b,c);setLevel(to);setRing(0,true);shrink();
    },
    // 장이 바뀜: 커지면서 (물이 to로 오를 때만) 띠가 안으로 부어짐 → 붓는 도중 숫자가 새 장으로 톡 튀며 바뀜.
    // to = 새 물 높이 0~1, after = 다 끝난 뒤 한 번(새 %를 다시 재라고). 장 넘김보다 먼저 불러도 됨(같은 장으로 또 부르면 무시, id = 한 장을 나눠 읽는 통독 조각의 이름)
    chapter(b,c,to,after,id=b+":"+c){
      if(key===id)return;key=id;
      if(first){   // 처음 열 때: 작게 나타나 커짐
        first=false;names(b,c);orb.classList.add("pre");void orb.offsetWidth;
        setTimeout(()=>{orb.classList.remove("pre");pop();grow()},500);after?.();return;
      }
      const flow=to>lv+.001&&!art.calm();
      big();held=true;
      const num=()=>{names(b,c);pop()},end=()=>{held=false;delete orb.dataset.pour;setRing(0,true);after?.()};
      if(flow){
        orb.dataset.pour="1";setRing(1,true);setLevel(to);art.pour(ORB.pour);
        later(ORB.num,num);later(ORB.pour,end);
        later(ORB.pour+100,()=>rail.classList.add("up"));later(ORB.pour+100+ORB.today,shrink);
      }else{
        setLevel(to);later(ORB.grow*.6,()=>{num();end()});
        later(ORB.grow+ORB.stay*.8,()=>{if(!pc)shrink();else{rail.classList.add("up");later(ORB.roll+ORB.today*.6,shrink)}});
      }
    }
  };
}
/* 구슬 그림: 길이 단위 = 구슬 그림 폭을 100으로 본 값. 가운데 (50,50), 구슬 반지름 30.6, 띠 반지름 33.5(두께 2.6) */
function orbArt(c1,c2){
  const R=30.6,RR=33.5,TOP=50-RR,TAU=Math.PI*2,A0=-Math.PI/2,N=41,DX=2*R/(N-1);
  const COL={ot:{ring:"#a3ad55",hot:"#eef3b8",glow:"190,206,90"},nt:{ring:"#b9d0f0",hot:"#ffffff",glow:"150,196,255"}};
  const mix=(a,b,p)=>{const f=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=f(a),B=f(b);return A.map((x,i)=>Math.round(x+(B[i]-x)*p)).join(",")},GOLD="#ffc93f";
  // 띠 색: 8시 반쯤부터 12시까지 점점 금빛으로 물들어, 금빛으로 쏟아짐(2026-12-26 제이쌤이 고른 2번)
  const ringMix=p=>Math.max(0,Math.min(1,(p-.68)/.27));
  const sweep=(c,from,al=1)=>{const q=c.createConicGradient(A0-.045,50,50);for(const p of [0,.68,.75,.82,.89,.95,1])q.addColorStop(p,`rgba(${mix(from,GOLD,ringMix(p))},${al})`);return q};
  const BASE={earth:["#5a4434","#2c2018"],black:["#3a3b40","#0d0e11"]}[ORB.base];
  const g=c1.getContext("2d"),x=c2.getContext("2d"),mq=matchMedia("(prefers-reduced-motion:reduce)");
  let k=1,isBig=false,col=COL.nt,ringT=0,ringS=0,lvT=0,lvS=0,flow=null,last=0,acc=0,emit=0,dropE=0;
  const h=new Float32Array(N),v=new Float32Array(N),sparks=[],drops=[];
  const glowHex=c=>"#"+c.glow.split(",").map(v=>(+v).toString(16).padStart(2,"0")).join("");
  const cl=(p,a=0,b=1)=>Math.max(a,Math.min(b,p)),ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  function size(){const px=Math.round(210*(isBig?.68:.42)*Math.min(3,devicePixelRatio||1));for(const c of [c1,c2])c.width=c.height=px;k=px/100}
  const yLv=l=>50+R-2*R*l;
  const surf=(X,t)=>{const f=cl((X-50+R)/DX,0,N-1.001),i=f|0,r=f-i;   // 물 표면 높이 = 물높이 + 출렁임(물리) + 잔물결
    return yLv(lvS)+(h[i]*(1-r)+h[i+1]*r)+(mq.matches?0:cl(lvS*9)*cl((1-lvS)*9)*(.75*Math.sin(X/6.6+t*1.7)+.5*Math.sin(X/3.5-t*2.4)))};
  function waves(dt,hit){   // 표면을 41개 기둥으로 나눠 옆 기둥끼리 당기게 함 → 떨어진 자리에서 물결이 퍼져 벽에 부딪혀 돌아옴
    acc=Math.min(.05,acc+dt);const s=1/120;
    while(acc>=s){acc-=s;
      if(hit>0)for(let i=-2;i<=2;i++)v[20+i]+=(150+Math.random()*190)*hit*s*(1-Math.abs(i)*.28);
      for(let i=0;i<N;i++){const a=h[Math.max(0,i-1)],b=h[Math.min(N-1,i+1)];v[i]+=((a+b-2*h[i])*1500-h[i]*26)*s;v[i]*=1-2.3*s}
      let m=0;for(let i=0;i<N;i++){h[i]=cl(h[i]+v[i]*s,-5,5);m+=h[i]}m/=N;for(let i=0;i<N;i++)h[i]-=m;
    }
  }
  function draw(ms){
    requestAnimationFrame(draw);
    if(!isBig&&!flow&&ms-last<(mq.matches?200:30))return;   // 작을 땐 1초에 30장쯤만(배터리)
    const dt=Math.min(.05,(ms-(last||ms))/1000),t=ms/1000,calm=mq.matches;last=ms;
    let from=0,sTop=0,sBot=0,hit=0,wide=0;   // from = 지워진 띠, 물줄기 위·아래 끝
    const was=ringS;
    if(flow){
      flow.t+=dt;const T=flow.T,p=flow.t,FALL=.3,TAIL=T-.34;
      from=ease(cl((p-.04)/(TAIL-.04)));
      const y1=yLv(lvS),g2=y1-TOP;
      sBot=TOP+Math.min(g2,g2*(p/FALL)**2);sTop=p>TAIL?TOP+g2*((p-TAIL)/.26)**2:TOP;   // 앞머리도 꼬리도 떨어질수록 빨라짐
      hit=p>FALL&&sTop<y1?1:0;wide=cl(p/.25,.45)*cl((T-.05-p)/.4,.5);
      lvS=flow.from+(lvT-flow.from)*ease(cl((p-FALL)/(T-.06-FALL)));
      if(p>=T){flow=null;lvS=lvT;from=1;sTop=sBot=0;hit=0;ringS=ringT}
    }else{lvS+=(lvT-lvS)*(1-Math.exp(-dt*3));ringS+=(ringT-ringS)*(1-Math.exp(-dt*9))}
    if(!calm)waves(dt,hit);
    const y1=yLv(lvS),streaming=flow&&sBot>sTop+.5&&sTop<y1;
    // ── c1: 바탕 → 물 → 물줄기 → 띠 ──
    g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,100,100);
    g.fillStyle="#17120d";g.beginPath();g.arc(50,50,36.4,0,TAU);g.fill();
    let gr=g.createRadialGradient(46,42,0,46,42,49);gr.addColorStop(0,BASE[0]);gr.addColorStop(1,BASE[1]);
    g.fillStyle=gr;g.beginPath();g.arc(50,50,R,0,TAU);g.fill();
    const strand=(c,w0,off,al,style)=>{   // 물줄기 한 가닥: 위는 굵고 떨어질수록 가늘게, 굵기 마디가 아래로 흘러내림
      const y0=sTop,y9=Math.min(sBot,y1+1.5),n=22,L=[],Q=[];
      for(let i=0;i<=n;i++){const f=i/n,y=y0+(y9-y0)*f,d=y-TOP;
        const m=50+off*Math.cos(d*.16-t*5)+Math.sin(d*.22-t*15)*.028*d*.5,neck=1/Math.sqrt(1+d*.075);
        let w=w0*wide*(neck+cl(d/16)*(.13*Math.sin(d*.62-t*30)+.08*Math.sin(d*1.5-t*47)));
        if(d<3)w*=1+(3-d)*.28;                                  // 띠에서 넘치는 입구는 넓게
        if(f>.86&&sBot<y1-.5)w*=1+.7*Math.sin((f-.86)/.14*Math.PI);if(i===n&&sBot<y1-.5)w=.1;if(!i&&sTop>TOP)w=.1;   // 떨어지는 앞머리는 물방울처럼
        L.push([m-w,y]);Q.unshift([m+w,y])}
      c.globalAlpha=al;c.fillStyle=style;c.beginPath();L.concat(Q).forEach(([X,Y],i)=>i?c.lineTo(X,Y):c.moveTo(X,Y));c.closePath();c.fill();c.globalAlpha=1};
    g.save();g.beginPath();g.arc(50,50,R,0,TAU);g.clip();
    if(lvS>.002){
      const path=()=>{g.beginPath();g.moveTo(50-R-1,surf(50-R,t));for(let X=50-R;X<=50+R;X+=1.2)g.lineTo(X,surf(X,t))};
      path();g.lineTo(50+R+1,90);g.lineTo(50-R-1,90);g.closePath();
      gr=g.createLinearGradient(0,y1-1,0,50+R);gr.addColorStop(0,"#ffe79a");gr.addColorStop(.18,"#f6cf62");gr.addColorStop(1,"#c98f28");g.fillStyle=gr;g.fill();
      path();g.strokeStyle="#fffbe0";g.lineWidth=.8;g.stroke();   // 표면 반짝 선
      if(hit){gr=g.createRadialGradient(50,y1+3,0,50,y1+3,13);gr.addColorStop(0,"rgba(255,250,215,.95)");gr.addColorStop(1,"rgba(255,225,130,0)");g.fillStyle=gr;g.fillRect(36,y1-1,28,18)}   // 물속으로 파고드는 빛
    }
    if(streaming){
      gr=g.createLinearGradient(0,TOP,0,Math.max(TOP+8,y1));gr.addColorStop(0,GOLD);gr.addColorStop(.13,"#ffe9a6");gr.addColorStop(1,"#f8c94e");
      strand(g,1.5,1.5,.75,gr);strand(g,3,0,1,gr);strand(g,.8,.55,.85,"#fffdf0");
    }
    // 튀어 오르는 물방울: 떨어진 자리에서 포물선으로 튀고, 다시 물에 닿으면 작은 물결
    if(hit&&!calm){dropE+=dt*85;while(dropE>1){dropE--;const s=Math.random()<.5?-1:1;drops.push({x:50+s*(1+Math.random()*2),y:y1-.5,vx:s*(4+Math.random()*17),vy:-(13+Math.random()*27),r:.35+Math.random()*.75})}}
    for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.vy+=98*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;
      if(d.vy>0&&d.y>surf(d.x,t)){const j=Math.round((d.x-50+R)/DX);if(j>=0&&j<N)v[j]+=d.r*9;drops.splice(i,1);continue}
      const r=Math.max(d.r,.7/k);g.fillStyle="#ffd968";g.beginPath();g.arc(d.x,d.y,r,0,TAU);g.fill();g.fillStyle="#fffbe2";g.beginPath();g.arc(d.x-r*.3,d.y-r*.3,r*.45,0,TAU);g.fill()}
    g.restore();
    const a=A0+TAU*from,b=A0+TAU*ringS,on=ringS>.002&&from<.998;
    const arc=(c,w,st,al)=>{c.globalAlpha=al;c.lineWidth=w;c.strokeStyle=st;c.lineCap="round";c.beginPath();c.arc(50,50,RR,a,b);c.stroke();c.globalAlpha=1};
    if(on){arc(g,2.6,sweep(g,col.ring),1);arc(g,1,col.hot,.8)}
    // ── c2: 유리 위 빛 ──
    x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,100,100);x.globalCompositeOperation="lighter";
    const glow=(X,Y,r,al,c=col.glow)=>{const q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(255,255,255,${al})`);q.addColorStop(.28,`rgba(${c},${al*.75})`);q.addColorStop(1,`rgba(${c},0)`);x.fillStyle=q;x.beginPath();x.arc(X,Y,r,0,TAU);x.fill()};
    if(on){
      const br=calm?1:.88+.12*Math.sin(t*1.9);
      for(const [w,al] of [[8,.09],[5.4,.15],[3.4,.24]])arc(x,w,sweep(x,glowHex(col)),al*br);
      arc(x,.8,"#fff",.75*br);
      if(flow)for(let i=0;i<7;i++){const q=a+((i/7+t*.55)%1)*(b-a);x.globalAlpha=.8;x.lineWidth=1.5;x.strokeStyle="#fff";x.beginPath();x.arc(50,50,RR,q,Math.min(b,q+.16));x.stroke();x.globalAlpha=1}   // 띠 빛이 꼭대기로 흘러감
    }
    // 띠 끝 = 지금 읽는 자리: 눈부신 빛 + 용접 불똥
    if(on&&!flow&&ringS<.998){
      const X=50+RR*Math.cos(b),Y=50+RR*Math.sin(b),tx=-Math.sin(b),ty=Math.cos(b),z=isBig?1:1.45,fl=calm?1:.82+.18*Math.sin(t*11)*Math.sin(t*27);
      const tc=mix(glowHex(col),GOLD,ringMix(ringS));glow(X,Y,9.5*z*fl,.75,tc);glow(X,Y,4.2*z,1,tc);
      for(const [q,l] of [[t*.35,8.5],[t*.35+Math.PI/2,6]]){x.save();x.translate(X,Y);x.rotate(q);const e=l*z*fl,w=.42*z;x.fillStyle="rgba(255,255,255,.9)";x.beginPath();x.moveTo(-e,0);x.lineTo(0,-w);x.lineTo(e,0);x.lineTo(0,w);x.closePath();x.fill();x.restore()}   // 십자 빛살
      if(!calm){emit+=dt*(ORB.spark+Math.min(70,Math.abs(ringS-was)/Math.max(dt,.001)*260));
        while(emit>1){emit--;const sp=(11+Math.random()*24)*z,an=(Math.random()-.5)*1.5,out=(Math.random()-.25)*.9,ca=Math.cos(an),sa=Math.sin(an);
          if(sparks.length<90)sparks.push({x:X,y:Y,vx:((tx*ca-ty*sa)+Math.cos(b)*out)*sp,vy:((ty*ca+tx*sa)+Math.sin(b)*out)*sp,l:0,m:.35+Math.random()*.6,w:(.6+Math.random()*.7)*(isBig?1:1.7)})}}
    }
    for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.l+=dt;if(s.l>s.m){sparks.splice(i,1);continue}
      s.vy+=34*dt;const dr=Math.exp(-dt*1.6);s.vx*=dr;s.vy*=dr;s.x+=s.vx*dt;s.y+=s.vy*dt;
      const f=1-s.l/s.m,w=Math.max(s.w*f,1/k);x.lineCap="round";
      x.globalAlpha=Math.min(1,f*1.5);x.strokeStyle="#ffb02e";x.lineWidth=w*1.5;x.beginPath();x.moveTo(s.x-s.vx*.085,s.y-s.vy*.085);x.lineTo(s.x,s.y);x.stroke();
      x.strokeStyle="#fff7d8";x.lineWidth=w;x.beginPath();x.moveTo(s.x-s.vx*.035,s.y-s.vy*.035);x.lineTo(s.x,s.y);x.stroke();x.globalAlpha=1}
    if(streaming){
      x.save();x.beginPath();x.arc(50,50,R+4.4,0,TAU);x.clip();strand(x,2.2,0,.42,"#ffdf8a");x.restore();
      if(sTop===TOP)glow(50,TOP+.6,7.5,.95,"255,220,130");                              // 넘쳐흐르는 입구
      if(hit){const q=1+.18*Math.sin(t*31);x.save();x.translate(50,y1);x.scale(1.7,.62);glow(0,0,7.5*q,.95,"255,214,110");x.restore()}   // 떨어진 자리 물보라
    }
  }
  size();addEventListener("resize",size);requestAnimationFrame(draw);
  return {
    big(on){if(on!==isBig){isBig=on;size()}},
    color(ot){col=ot?COL.ot:COL.nt},
    ring(p,now){ringT=p;if(now)ringS=p},
    level(p){lvT=p},
    pour(ms){flow={t:0,T:ms/1000,from:lvS};ringS=1;sparks.length=0},
    calm:()=>mq.matches
  };
}
