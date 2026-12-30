/* 별성경 — js/start.js : 시작 화면 움직임(2026-12-25 제이쌤)
   별에서 빛꿀과 금가루가 천천히 떨어져 [성경읽기] 버튼 위에 살짝 쌓여요. 느낌은 아래 FX 숫자만 고치면 돼요.
   #st-fx = 글씨·버튼 뒤(떨어지는 것), #st-fx2 = 버튼 앞(쌓이는 것, 손가락은 통과). 시작 화면이 걷히면 스스로 멈춰요. */
(()=>{
const box=document.getElementById("start");if(!box)return;
const FX={
  dust:190,        // 떨어지는 금가루 수
  fall:11,         // 금가루가 떨어지는 시간(초) — 크면 느리게
  honey:[[.30,.80,7.5,0],[.5,.64,10.5,.45],[.70,.80,9,.72]],   // 꿀방울마다 [별 안 가로, 세로, 되풀이(초), 시작 때]
  fall2:3.4,       // 꿀방울이 떨어지는 시간(초)
  size:1,          // 가루·꿀방울 크기
  pile:3.6,        // [성경읽기] 위에 쌓이는 꿀 높이(px)
  drip:12,         // 버튼 앞으로 흘러내리는 길이(px)
  specks:90,       // 버튼 위에 내려앉는 금가루 수
  first:.35,       // 처음부터 쌓여 있는 정도(0~1)
  fill:22          // 다 차오르는 빠르기(초) — 크면 천천히
};
const cv=document.getElementById("st-fx"),g=cv.getContext("2d"),star=box.querySelector(".st-star");
const cv2=document.getElementById("st-fx2"),g2=cv2.getContext("2d"),rd=box.querySelector(".st-read");let B;
let W,H,S;const rnd=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
function fit(){const d=Math.min(2.5,devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);cv2.width=cv.width;cv2.height=cv.height;g2.setTransform(d,0,0,d,0,0);
  const b=box.getBoundingClientRect(),r=star.getBoundingClientRect(),w=star.clientWidth||r.width*.84;S={x:r.left-b.left+r.width/2,y:r.top-b.top+r.height/2,w,m:star.getScreenCTM(),bx:b.left,by:b.top};const q=rd.getBoundingClientRect();B={x:q.left-b.left,y:q.top-b.top,w:q.width,r:18}}
const at=(u,v)=>{const m=S.m,x=u*24,y=v*24;return[m.a*x+m.c*y+m.e-S.bx,m.b*x+m.d*y+m.f-S.by]};
const COL=["255,246,208","255,224,138","247,201,72","232,170,48"];
const GL=document.createElement("canvas");GL.width=GL.height=64;{const q=GL.getContext("2d"),z=q.createRadialGradient(32,32,0,32,32,32);z.addColorStop(0,"rgba(247,201,72,.55)");z.addColorStop(.35,"rgba(247,201,72,.16)");z.addColorStop(1,"rgba(247,201,72,0)");q.fillStyle=z;q.fillRect(0,0,64,64)}
function dot(x,y,r,a,c,sp){g.fillStyle=`rgba(${COL[c]},${a})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.globalAlpha=a;const w=r*5;g.drawImage(GL,x-w,y-w,w*2,w*2);g.globalAlpha=1;
  if(sp){g.strokeStyle=`rgba(${COL[0]},${a*.9})`;g.lineWidth=.6;const l=r*4.2*sp;g.beginPath();g.moveTo(x-l,y);g.lineTo(x+l,y);g.moveTo(x,y-l);g.lineTo(x,y+l);g.stroke()}}
function drop(i,t){const[u,v,P,ph]=FX.honey[i],k=(t/P+ph)%1,n=Math.floor(t/P+ph),[x,y]=at(u,v),R=(2.5+1.1*rnd(i+9,n))*FX.size,L=20+12*rnd(i+3,n),h=.42;
  if(k<h){const f=k/h,e=f*f*(3-2*f);return{x,y,z:y+L*e*e+1,R:R*(.35+.65*e),free:0,a:Math.min(1,f*5)}}
  const s=(k-h)*P,f=s/FX.fall2,X=landX(i),e=f*f*(3-2*f),Z=edge(X)-1;
  return{x:x+(X-x)*e,y,z:y+L+(Z-y-L)*(.4*f+.6*f*f),R,free:1,s,a:f<1?1:0,land:f>=1?s-FX.fall2:-1}}
const landX=i=>Math.max(at(FX.honey[i][0],.8)[0],B.x+[26,43,64][i]);                 // 꿀이 떨어지는 자리(둥근 모서리는 피함)
const edge=x=>{const d=Math.min(x-B.x,B.x+B.w-x);return B.y+(d>=B.r?0:B.r-Math.sqrt(Math.max(0,B.r*B.r-(B.r-d)**2)))};   // 버튼 윗변
const lvl=t=>FX.first+(1-FX.first)*(1-Math.exp(-Math.max(0,t)/FX.fill));                 // 쌓인 정도 0~1
function pile(t){g2.clearRect(0,0,W,H);const v=lvl(t),n=FX.honey.length,X=[];for(let i=0;i<n;i++)X.push(landX(i));
  const a=X[0]-13-3*v,b=X[n-1]+15+7*v,hits=X.map((c,i)=>{const o=drop(i,t+60);return o.land>=0?Math.exp(-o.land*3.2)*Math.cos(o.land*9):0}),
    bump=x=>{let h=0;X.forEach((c,i)=>{const hit=hits[i];h+=[1,.8,.62][i]*Math.exp(-(((x-c)/(9+3*v+2.5*hit))**2))*(1+.35*hit)});return h};
  const ends=x=>Math.min(1,(x-a)/7,(b-x)/7),sm=q=>q<=0?0:Math.sqrt(q*(2-q));
  const up=x=>edge(x)-FX.pile*v*sm(ends(x))*(.35+.65*Math.min(1.25,bump(x)));
  const D=[[X[0]+5,1,3.1],[X[1]+9,.5,2.5],[X[2]-1,.72,2.8]],dn=x=>{let y=edge(x)+2.1*sm(ends(x));return y};
  const L=c=>3+FX.drip*c[1]*Math.max(0,(v-.2)/.8)+.5*Math.sin(t*.6+c[0]);
  g2.save();g2.shadowColor="rgba(120,70,0,.45)";g2.shadowBlur=2*(cv.width/W);g2.shadowOffsetY=1*(cv.width/W);
  const G=g2.createLinearGradient(0,B.y-FX.pile,0,B.y+FX.drip+4);G.addColorStop(0,"#ffd66b");G.addColorStop(.35,"#f3ae32");G.addColorStop(1,"#e2911a");g2.fillStyle=G;
  g2.beginPath();g2.moveTo(a,edge(a));for(let x=a;x<=b;x+=1)g2.lineTo(x,up(x));g2.lineTo(b,edge(b));
  const ds=[...D].sort((p,q)=>q[0]-p[0]);
  for(const c of ds){const[x,,w]=c,l=L(c),y=dn(x);for(let q=Math.min(b,(ds[ds.indexOf(c)-1]?.[0]??b)-w*2);q>x+w*2;q-=1)g2.lineTo(q,dn(q));
    g2.lineTo(x+w*2,dn(x+w*2));g2.quadraticCurveTo(x+w*.85,y+.3,x+w*.8,y+l*.55);g2.lineTo(x+w,y+l);g2.arc(x,y+l,w,0,Math.PI);g2.lineTo(x-w*.8,y+l*.55);g2.quadraticCurveTo(x-w*.85,y+.3,x-w*2,dn(x-w*2))}
  g2.closePath();g2.fill();g2.restore();
  g2.lineCap="round";g2.strokeStyle="rgba(255,250,225,.85)";g2.lineWidth=.9;g2.beginPath();for(let x=X[0]-6;x<=X[1]+3;x+=1){const y=up(x)+1.5;x==X[0]-6?g2.moveTo(x,y):g2.lineTo(x,y)}g2.stroke();   // 윤기
  for(const c of D){const l=L(c),y=dn(c[0])+l;g2.fillStyle="rgba(255,250,225,.85)";g2.beginPath();g2.ellipse(c[0]-c[2]*.35,y-.4,c[2]*.2,c[2]*.42,.2,0,7);g2.fill()}
  for(let i=0;i<FX.specks;i++){const q=j=>rnd(i*5+j,77),on=q(1);if(on>v)continue;                     // 내려앉은 금가루: 왼쪽에 많고 오른쪽으로 갈수록 드문드문
    const x=B.x+13+(B.w-30)*Math.pow(q(2),1.9),r=.45+.75*q(3)**2,inH=x>a&&x<b,y=(inH?up(x):edge(x))-r*.6-(q(4)**3)*2.2,tw=.55+.45*Math.sin(t*(.8+1.8*q(5))+i*2);
    const al=Math.min(1,(v-on)*30);g2.fillStyle=`rgba(${["255,248,214","255,226,130","245,190,60"][i%3]},${al*(.65+.35*tw)})`;g2.beginPath();g2.arc(x,y,r,0,7);g2.fill();
    if(q(3)>.86){g2.strokeStyle=`rgba(255,250,220,${al*tw*.95})`;g2.lineWidth=.6;const l=4.2*tw;g2.beginPath();g2.moveTo(x-l,y);g2.lineTo(x+l,y);g2.moveTo(x,y-l);g2.lineTo(x,y+l);g2.stroke()}}}
function honey(o){if(o.a<=0)return;const{x,y,z,R}=o;g.save();g.globalAlpha=o.a*.95;g.shadowColor="rgba(247,176,50,.85)";g.shadowBlur=R*3*(cv.width/W);
  const top=o.free?z-R*3.6:y,gr=g.createLinearGradient(x-R,0,x+R,0);gr.addColorStop(0,"#ffe9a6");gr.addColorStop(.45,"#ffd873");gr.addColorStop(1,"#e59a1e");g.fillStyle=gr;
  const n=o.free?.05:Math.max(.5,R*.5*(1-Math.min(1,(z-y)/34)*.55)),w=o.free?.05:R*.95;
  g.beginPath();g.moveTo(x-w,top);g.bezierCurveTo(x-n,top+(z-top)*.35,x-n,z-R*1.6,x-R,z);g.arc(x,z,R,Math.PI,0,true);g.bezierCurveTo(x+n,z-R*1.6,x+n,top+(z-top)*.35,x+w,top);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle="rgba(255,253,240,.95)";g.beginPath();g.ellipse(x-R*.34,z-R*.15,R*.2,R*.38,.3,0,7);g.fill();g.restore()}
function draw(t){pile(t);t+=60;g.clearRect(0,0,W,H);g.globalCompositeOperation="lighter";
  for(let i=0;i<FX.dust;i++){const P=FX.fall*(.75+.6*rnd(i,1)),ph=t/P+rnd(i,2),k=ph%1,n=Math.floor(ph),q=j=>rnd(i*7+j,n+3);
    const a0=q(1)*Math.PI*1.15-.07*Math.PI,r0=S.w*(.12+.3*Math.sqrt(q(2))),x0=S.x+Math.cos(a0)*r0,y0=S.y+Math.sin(a0)*r0*.9,D=H*(.22+.48*q(3)),e=k*(.55+.45*k);
    const x=x0+(W*.5-S.x)*(.15+.95*q(4))*e+(q(5)-.5)*W*.30*e+Math.sin(t*(.5+.5*q(6))+i)*5*k,y=y0+D*e;
    const tw=.55+.45*Math.sin(t*(1.2+2.2*q(7))+i*3),a=Math.min(1,k*9)*Math.pow(1-k,.8)*tw,r=(.45+1.15*Math.pow(q(8),4))*FX.size;
    if(a>.02)dot(x,y,r,a,Math.floor(q(9)*3.99),q(8)>.9?tw:0)}
  FX.honey.forEach((c,i)=>{const o=drop(i,t);if(!o.free||!o.a)return;                 // 꿀방울이 지나간 자리에 남는 가루
    for(let j=0;j<16;j++){const b=j/16*2.2;if(b>o.s)break;const p=drop(i,t-b);if(!p.free)break;dot(p.x+(rnd(j,i)-.5)*(4+7*b),p.z-R0(p)+b*7,.5+.5*rnd(j,i+5),(1-b/2.2)*.6*o.a*(.5+.5*Math.sin(t*5+j*2)),j%3)}});
  g.globalCompositeOperation="source-over";FX.honey.forEach((c,i)=>honey(drop(i,t)))}
const R0=p=>p.R*2;
let last=0,t0=null;
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;      // 폰에서 '애니메이션 줄이기'를 켰으면 멈춘 그림만
const again=()=>{if(box.isConnected){fit();if(calm)draw(0)}};
document.fonts?.ready.then(again);document.fonts?.addEventListener?.("loadingdone",again);   // 글꼴이 늦게 오면 별 자리가 바뀌어요
function f(n){
  if(!box.isConnected){removeEventListener("resize",again);return}     // [성경읽기]를 누르면 끝(배터리)
  if(n-last>31){last=n;t0??=n;draw((n-t0)/1000)}
  requestAnimationFrame(f)}
(window.startFx=()=>{addEventListener("resize",again);again();if(!calm)requestAnimationFrame(f)})();   // ◁로 시작 화면에 돌아오면 다시 움직임
})();
