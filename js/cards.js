/* 정우의 성경 — js/cards.js : 카드성경: 카드 그리기·넘기기·캡처, 원통 책·장 고르기
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 카드성경 ───── */
const CORNER=`<svg class="corner" viewBox="0 0 60 60" style="POS" aria-hidden="true"><g fill="none" stroke="#a98744" stroke-width="1.4"><path d="M3 58V3H58"/><path d="M9 38V9H38"/><path d="M9 22C22 22 22 22 22 9"/></g><path d="M16 12l4 4-4 4-4-4z" fill="#a98744"/></svg>`;
const CORNERS=[["top","left",""],["top","right","scaleX(-1)"],["bottom","left","scaleY(-1)"],["bottom","right","scale(-1)"]]
  .map(([y,x,t])=>CORNER.replace("POS",`${y}:calc(14px + env(safe-area-inset-${y},0px));${x}:14px;transform:${t||"none"}`)).join("");
const CARD_BACKGROUNDS=[
  "01_genesis.webp?v=2","02_Exodus.webp","03_Leviticus.webp","04_Numbers.webp","05_Deuteronomy.webp",
  "06_Joshua.webp","07_Judges.webp","08_Ruth.webp","09_1_Samuel.webp","10_2_Samuel.webp",
  "11_1_Kings.webp","12_2_Kings.webp","13_1_Chronicles.webp","14_2_Chronicles.webp","15_Ezra.webp",
  "16_Nehemiah.webp","17_Esther.webp","18_Job.webp","19_Psalms.webp?v=2","20_Proverbs.webp",
  "21_Ecclesiastes.webp","22_Song_of_Solomon.webp","23_Isaiah.webp","24_Jeremiah.webp","25_Lamentations.webp",
  "26_Ezekiel.webp","27_Daniel.webp","28_Hosea.webp","29_Joel.webp","30_Amos.webp",
  "31_Obadiah.webp","32_Jonah.webp","33_Micah.webp","34_Nahum.webp","35_Habakkuk.webp",
  "36_Zephaniah.webp","37_Haggai.webp","38_Zechariah.webp","39_Malachi.webp",
  "40_Matthew.webp","41_Mark.webp","42_Luke.webp","43_John.webp","44_Acts.webp",
  "45_Romans.webp","46_1_Corinthians.webp","47_2_Corinthians.webp","48_Galatians.webp","49_Ephesians.webp",
  "50_Philippians.webp","51_Colossians.webp","52_1_Thessalonians.webp","53_2_Thessalonians.webp","54_1_Timothy.webp",
  "55_2_Timothy.webp","56_Titus.webp","57_Philemon.webp","58_Hebrews.webp","59_James.webp",
  "60_1_Peter.webp","61_2_Peter.webp","62_1_John.webp","63_2_John.webp","64_3_John.webp",
  "65_Jude.webp","66_Revelation.webp"
];
let cardMenuOpen=false,cardMode="ko",cardHintTimer=0,cardHintEn=false,cardDrawVersion=0;
/* 폰 ◁ 받침(2026-12-30 제이쌤: 창을 ◁로 닫고 곧바로 ◁를 또 누르면 앱이 꺼졌음)
   크롬은 '화면을 만지지 않고 심은' 뒤로가기 기록을 건너뛰어요 → ◁를 받은 뒤에 심으면 늦음.
   그래서 화면을 만질 때마다 받침을 BACK_KEEP장까지 미리 채워 두고, ◁ 한 번에 한 장씩 써요(받는 곳 = main.js popstate).
   카드·창은 따로 기록을 심지 않아요. 새 창도 history.pushState를 직접 쓰지 말 것 */
const BACK_KEY="__jeongwooBibleExit",BACK_KEEP=8;
const backDepth=s=>{const v=s&&typeof s==="object"?s[BACK_KEY]:0;return typeof v==="number"?v:v?1:0};   // 글자 값 = 예전 버전이 심은 것
let backAt=backDepth(history.state),backLeaving=false;   // backLeaving = 앱을 끝내거나 다른 화면으로 가는 중
function backFill(to=BACK_KEEP){if(!backLeaving)while(backAt<to)history.pushState({[BACK_KEY]:++backAt},"")}
history.scrollRestoration="manual";   // ◁로 창을 닫을 때 크롬이 옛 기록의 스크롤 자리로 되돌려 읽던 곳이 장 맨 위로 튀던 것(2026-12-31)
backFill(1);
for(const t of["pointerup","click","keydown"])addEventListener(t,e=>{if(e.isTrusted&&navigator.userActivation?.isActive!==false)backFill()},true);   // isTrusted = 진짜 손가락만(코드가 대신 누른 click()은 뺌)
const cardVerseCount=vCount;
const cardLang=()=>langOf(cardMode);   // cardMode = 카드에 보이는 역본(js/versions.js)
/* 한글 카드(2026-12-19): 개역한글 "(N절에 포함되어 있음)" 절(23곳, 렘 32:4·5 등)은 앞 절과 한 카드로 묶음 — 리본 "3–5절", 아래 "3–5/44", 넘기면 6절.
   "(없음)" 절(신약 13곳, 마 18:11 등 — BSB도 빈칸)은 안내 카드: "이 절은 본문에 없어요" + 까닭 한 줄(가장 오래된 사본들에 없음). 읽기 화면은 원래 모양 그대로 */
const INCL_RE=/^\(\s*\d+\s*절에\s*포함되어\s*있음\s*\)$/;
// 다른 역본(2026-12-30)도 글이 이웃 절에 붙어 있는 빈 절은 한 카드로(js/versions.js verJoin: -1 = 앞 절에, 1 = 다음 절에)
const cardInc=(b,c,v)=>cardMode==="ko"?INCL_RE.test(String(data.ko[b]?.[c]?.[v]||"").trim()):verJoin(cardMode,b,c,v)<0||v>0&&verJoin(cardMode,b,c,v-1)>0;
const cardTextV=(b,c,v)=>{const z=cardEnd(b,c,v);for(let x=v;x<=z;x++)if(data[cardMode][b]?.[c]?.[x])return x;return v};   // 묶음에서 글이 들어 있는 절
const cardHead=(b,c,v)=>{while(v>0&&cardInc(b,c,v))v--;return v};
const cardEnd=(b,c,v)=>{const n=cardVerseCount(b,c);while(v+1<n&&cardInc(b,c,v+1))v++;return v};
const cardNone=(b,c,v)=>cardMode==="ko"?String(data.ko[b]?.[c]?.[v]||"").trim()==="(없음)":!data[cardMode][b]?.[c]?.[cardTextV(b,c,v)];
/* 긴 책 제목만 작게(2026-12-17): 제목 글자 폭이 리본 띠의 글자 자리(리본 폭×60%)를 넘으면 딱 들어갈 만큼 줄여요 */
function fitCardTitle(){
  const ref=$("#cards .cref"),text=ref?.querySelector(".ct")?.firstChild;
  if(!text)return;
  ref.style.removeProperty("font-size");
  const range=document.createRange();range.selectNodeContents(text);
  const width=range.getBoundingClientRect().width,room=parseFloat(getComputedStyle(ref,"::before").width)*.6;
  if(width>room&&room>0)ref.style.fontSize=(parseFloat(getComputedStyle(ref).fontSize)*room/width).toFixed(2)+"px";
  sizeCardFlags();   // 제목 크기가 바뀌면 깃발 길이도 다시(카드 형광펜)
}
function positionCardTitle(){
  const box=$("#cards"),reference=box.querySelector(".cref");
  if(!reference)return;
  reference.style.removeProperty("transform");
  const titleRect=reference.getBoundingClientRect(),targetCenter=box.clientHeight*.215;
  reference.style.transform=`translateY(${targetCenter-titleRect.top-titleRect.height/2}px)`;
}
let cardPositionFrame=0;
window.addEventListener("resize",()=>{
  if(cardV===null)return;
  cancelAnimationFrame(cardPositionFrame);
  cardPositionFrame=requestAnimationFrame(layoutCard);
});
/* 카드 말씀: 한 화면에 다 들어오게 글자 크기를 맞추고, 세로로 화면 가운데(빛이 모이는 자리)에 놓아요 */
const CARD_LH_FIT=1.72/1.95;   // 한 줄쯤만 넘칠 때 줄 간격을 이만큼까지 좁혀 다 보이게(한글 1.95 → 1.72, 2026-12-20 C안)
const CARD_BASE_PX=27,CARD_EN_PX=24.3,CARD_MIN_PX=20,CARD_TEXT_END=.75,CARD_CENTER=.46,CARD_GAP_TITLE=22,CARD_GAP_BOTTOM=28;   // 아래 여백 = .cin padding-bottom(28px, 아래 흐림 24px보다 크게)
function layoutCard(refit=true){
  if(cardV===null)return;
  fitCardTitle();positionCardTitle();
  const box=$("#cards"),body=box.querySelector(".cbody"),inner=box.querySelector(".cin"),node=inner?.firstElementChild,ref=box.querySelector(".cref");
  if(!body||!node||!ref)return;
  const setPanel=wheelNode?.classList.contains("card-settings")&&wheelNode.querySelector(".wheel-panel");
  const boxRect=box.getBoundingClientRect();
  // 말씀은 화면 세로 75% 선(CARD_TEXT_END, 제이쌤 결정 — 85%는 많았어요)까지만 — 그 아래 그림은 가리지 않게. 더 길면 스크롤 + 아래 꺽쇠(cardMoreHint) (2026-12-19)
  body.style.marginBottom="";
  if(!setPanel){const cut=body.getBoundingClientRect().bottom-(boxRect.top+boxRect.height*CARD_TEXT_END);if(cut>0)body.style.marginBottom=cut+"px"}
  const bodyRect=body.getBoundingClientRect();
  const top=ref.getBoundingClientRect().bottom-bodyRect.top+CARD_GAP_TITLE;       // 말씀이 시작할 수 있는 가장 위
  const room=bodyRect.height-top-CARD_GAP_BOTTOM;
  body.style.setProperty("--ft",Math.max(0,top)+"px");   // 위쪽 흐림 자리                                  // 쓸 수 있는 세로 길이
  inner.style.paddingTop="0px";
  const base=Number(node.dataset.base)||CARD_BASE_PX;
  let auto=Number(node.dataset.auto);
  if(refit||!auto){
    node.style.lineHeight="";
    const heightAt=px=>{node.style.fontSize=px+"px";return inner.offsetHeight-CARD_GAP_BOTTOM};
    // 가장 작게 줄이는 크기 = 20px과 화면 설정 한글 크기 중 큰 쪽(그보다 길면 줄이지 않고 스크롤, 2026-12-19 — 예전 14px은 깨알 같았어요)
    const minPx=Math.min(base,Math.max(CARD_MIN_PX,st.kpt*PT));
    if(heightAt(base)<=room)auto=base;
    else if(heightAt(minPx)>room)auto=minPx;
    else{let lo=minPx,hi=base;for(let i=0;i<9;i++){const mid=(lo+hi)/2;if(heightAt(mid)<=room)lo=mid;else hi=mid}auto=Math.floor(lo*10)/10}
    node.dataset.auto=auto;
    // 가장 작게 해도 넘치면: 줄 간격만 조금씩 좁혀 봐요(최대 1.72배). 그래서 다 들어가면 화살표·스크롤 없이 마지막 줄까지 또렷이(2026-12-20 제이쌤 C안).
    // 그래도 안 들어가는 긴 절(두 줄 이상 넘침)은 원래 줄 간격 그대로 스크롤
    if(heightAt(auto)>room){
      const lh0=parseFloat(getComputedStyle(node).lineHeight)/auto;let ok=false;
      for(let i=1;;i++){const f=Math.max(CARD_LH_FIT,1-i*.005);node.style.lineHeight=(lh0*f).toFixed(3);if(inner.offsetHeight-CARD_GAP_BOTTOM<=room+CARD_GAP_BOTTOM-13){ok=true;break}if(f<=CARD_LH_FIT)break}   // 기준 = 화살표(cardMoreHint)와 같게: 글자 칸 끝이 말씀 칸 아래 12px 위
      if(!ok)node.style.lineHeight="";
    }
  }
  node.style.fontSize=auto*cardFontScale+"px";
  const h=inner.offsetHeight-CARD_GAP_BOTTOM;
  // 아래 설정판이 열려 있으면(2026-12-17): 글자 크기는 그대로, 말씀만 제목과 판 사이 가운데로 올려요. 넘치면 위에 붙이고 스크롤
  const limit=setPanel?innerHeight-parseFloat(getComputedStyle(wheelNode).paddingBottom)-setPanel.offsetHeight-bodyRect.top-12:bodyRect.height-CARD_GAP_BOTTOM;
  body.style.paddingBottom=setPanel&&top+h>limit?Math.max(0,bodyRect.height-limit)+"px":"";   // 긴 절일 때만 판 밑까지 스크롤
  const wanted=setPanel?(top+limit-h)/2:boxRect.height*CARD_CENTER-h/2-bodyRect.top+boxRect.top;           // 화면 세로 46% 지점에 말씀 가운데
  const pad=Math.max(top,Math.min(wanted,limit-h));
  inner.style.paddingTop=Math.max(0,pad)+"px";
  cardMoreHint();
}
// 아래로 더 읽을 게 있으면 말씀 칸 바로 밑에 넓은 꺽쇠 두 개(두 번 깜빡 → 위아래로 살랑). 끝까지 내리면 사라져요
function cardMoreHint(){
  const box=$("#cards"),body=box?.querySelector(".cbody"),more=box?.querySelector(".cmore");
  if(!body||!more)return;
  // 정말 가려진 글자가 있을 때만(2026-12-19): 칸이 몇 px 넘쳐도(흰 막·숨쉬기·아래 여백 때문) 글자 끝이 칸 아래 흐림 절반(12px) 위에 있으면 '다 보임'
  //  → .fits = 스크롤 막음(반 글자쯤 끌리던 것), 꺽쇠·자동 스크롤 없음, 위로 밀면 바로 다음 절(read.js cardGesture)
  // 글자 끝은 '원래 자리'로 재요(offsetTop): 카드가 떠오르는 움직임(arise)·숨쉬기(verseFloat) 도중에 재면 몇 px 아래로 보여서
  //  다 보이는데도 꺽쇠가 뜨던 것(2026-12-20 제이쌤 발견) 고침
  const node=body.querySelector(".cko,.cen"),inner=node?.offsetParent;
  const fits=!node||(inner&&inner!==body?inner.offsetTop:0)+node.offsetTop+node.offsetHeight<=body.clientHeight-12;
  body.classList.toggle("fits",fits);if(fits)body.scrollTop=0;
  const max=body.scrollHeight-body.clientHeight,show=cardV!==null&&!fits&&max>4&&body.scrollTop<max-4;
  if(show)more.style.top=body.getBoundingClientRect().bottom-box.getBoundingClientRect().top+"px";
  more.classList.toggle("on",show);
}
const CARD_SHADOWS=[[4,"#fff"],[12,"#fff"],[24,"#fff"],[42,"#fff6d6"]];   // 카드 말씀 그림자 겹(화면 CSS .cko/.cen과 같게)
function cardIcon(kind){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
  if(kind==="camera"){
    const body=document.createElementNS(ns,"path");
    body.setAttribute("d","M4 8h3l1.5-2h8L18 8h2v11H4z");svg.append(body);
    const lens=document.createElementNS(ns,"circle");
    lens.setAttribute("cx","12");lens.setAttribute("cy","13");lens.setAttribute("r","3.5");svg.append(lens);
  }else{
    const path=document.createElementNS(ns,"path");
    path.setAttribute("d",kind==="back"?"m15 18-6-6 6-6":kind==="up"?"m6 15 6-6 6 6":kind==="h2"?"M3 12h18M7 7.5 2.5 12 7 16.5M17 7.5l4.5 4.5-4.5 4.5":kind==="v2"?"M12 3v18M7.5 7 12 2.5 16.5 7M7.5 17 12 21.5l4.5-4.5":"m6 9 6 6 6-6");svg.append(path);
  }
  return svg;
}
function wrapCardText(ctx,text,maxWidth){
  const lines=[];
  for(const paragraph of String(text).split(/\n/)){
    let line="";
    for(const word of paragraph.split(/\s+/).filter(Boolean)){
      const combined=line?`${line} ${word}`:word;
      if(ctx.measureText(combined).width<=maxWidth){line=combined;continue}
      if(line){lines.push(line);line=""}
      let part="";
      for(const char of Array.from(word)){
        if(part&&ctx.measureText(part+char).width>maxWidth){lines.push(part);part=char}
        else part+=char;
      }
      line=part;
    }
    if(line||!paragraph)lines.push(line);
  }
  return lines;
}
async function cardImageFile(){
  const box=$("#cards"),{width,height}=box.getBoundingClientRect(),{b,c}=st,v=cardV,mode=cardMode;
  if(!width||!height||v===null)throw new Error("Card view is not ready");
  if(document.fonts?.ready)await document.fonts.ready;
  const image=new Image();
  await new Promise((resolve,reject)=>{
    image.onload=resolve;image.onerror=()=>reject(new Error("Card background image could not be loaded"));
    image.src=CARD_BACKGROUNDS[b];
  });
  const scale=Math.min(3,2400/Math.max(width,height),window.devicePixelRatio||1);
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Canvas is unavailable");
  ctx.scale(scale,scale);ctx.fillStyle="#e8dbbb";ctx.fillRect(0,0,width,height);
  const cover=Math.max(width/image.width,height/image.height),imageWidth=image.width*cover,imageHeight=image.height*cover;
  ctx.drawImage(image,(width-imageWidth)/2,(height-imageHeight)/2,imageWidth,imageHeight);
  const glow=ctx.createRadialGradient(width*.5,height*.48,0,width*.5,height*.48,Math.max(width,height)*.58);
  glow.addColorStop(0,"#ffffffb8");glow.addColorStop(.38,"#fffbe866");glow.addColorStop(.72,"#ffefbd22");glow.addColorStop(1,"#ffefbd00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  const drawCorner=(x,y,sx,sy)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);ctx.strokeStyle="#a98744";ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(3,58);ctx.lineTo(3,3);ctx.lineTo(58,3);ctx.moveTo(9,38);ctx.lineTo(9,9);ctx.lineTo(38,9);ctx.moveTo(9,22);ctx.quadraticCurveTo(22,22,22,9);ctx.stroke();
    ctx.beginPath();ctx.moveTo(16,12);ctx.lineTo(20,16);ctx.lineTo(16,20);ctx.lineTo(12,16);ctx.closePath();ctx.fillStyle="#a98744";ctx.fill();ctx.restore();
  };
  drawCorner(14,14,1,1);drawCorner(width-14,14,-1,1);drawCorner(14,height-14,1,-1);drawCorner(width-14,height-14,-1,-1);

  /* 글자는 화면에 실제로 보이는 위치·글꼴·굵기·자간을 그대로 재서 그려요 (화면 = 저장 이미지) */
  const ref=box.querySelector(".cref"),small=ref?.querySelector("small"),body=box.querySelector(".cbody");
  const source=box.querySelector(".cko,.cen");
  if(!ref||!small||!body||!source)throw new Error("Card verse is not ready");
  const titleNode=ref.querySelector(".ct").firstChild,smallNode=small.firstChild,verseNode=source.firstChild;
  const boxRect=box.getBoundingClientRect();
  const lineBoxes=node=>{
    if(!node||node.nodeType!==3)return [];
    const str=node.textContent,range=document.createRange(),lines=[];let cur=null;
    for(let i=0;i<str.length;i++){
      range.setStart(node,i);range.setEnd(node,i+1);
      const r=range.getClientRects()[0];
      if(!r||(!r.width&&!r.height))continue;
      const blank=/\s/.test(str[i]);
      if(!cur||r.top>cur.bottom-r.height*.5){if(blank&&cur)continue;cur={text:"",top:r.top,bottom:r.bottom,left:Infinity,right:-Infinity};lines.push(cur)}
      cur.text+=str[i];
      if(!blank){cur.left=Math.min(cur.left,r.left);cur.right=Math.max(cur.right,r.right)}
    }
    return lines.filter(l=>l.text.trim()).map(l=>({text:l.text.trim(),x:(l.left+l.right)/2-boxRect.left,y:(l.top+l.bottom)/2-boxRect.top,h:l.bottom-l.top}));
  };
  // 글자가 둥둥 떠 있는 애니메이션은 잠깐 멈춰 제자리 위치로 잰 뒤 되돌려요
  const anims=box.getAnimations({subtree:true}).filter(x=>x.animationName==="verseFloat"||x.animationName==="arise");
  const before=anims.map(x=>[x,x.currentTime,x.playState]);
  let titleLines,smallLines,verseLines,refRect,bodyRect,verseRect;
  try{
    anims.forEach(x=>{x.pause();x.currentTime=x.animationName==="arise"?x.effect.getComputedTiming().endTime:0});
    titleLines=lineBoxes(titleNode);smallLines=lineBoxes(smallNode);verseLines=lineBoxes(verseNode);
    refRect=ref.getBoundingClientRect();bodyRect=body.getBoundingClientRect();verseRect=source.getBoundingClientRect();
  }finally{before.forEach(([x,t,state])=>{x.currentTime=t;if(state==="running")x.play()})}
  const refStyle=getComputedStyle(ref),smallStyle=getComputedStyle(small),verseStyle=getComputedStyle(source);
  const fontOf=(st,size=parseFloat(st.fontSize))=>`${st.fontStyle} ${st.fontWeight} ${size}px ${st.fontFamily}`;
  const text=verse(mode,b,c,v),title=refKo(b,c,v),englishTitle=`${EN[b]} ${c+1}:${v+1}`;
  // 글꼴 파일이 아직 안 내려왔으면 캔버스가 다른 글꼴로 그리니, 쓸 글꼴을 먼저 불러와요
  await Promise.all([[fontOf(refStyle),title],[fontOf(smallStyle),englishTitle],[fontOf(verseStyle),text]].map(([f,t])=>document.fonts?.load(f,t).catch(()=>{})));
  const color=verseStyle.color;
  let fontSize=parseFloat(verseStyle.fontSize)||24,lineHeight=parseFloat(verseStyle.lineHeight)||fontSize*1.7;
  const titleBottom=refRect.bottom-boxRect.top;

  // 제목 뒤 리본(화면 .cref::before와 같은 자리·크기)
  {
    const rs=getComputedStyle(ref,"::before"),rw=parseFloat(rs.width),rh=parseFloat(rs.height),rtop=parseFloat(rs.top);
    const ribbon=new Image();
    await new Promise(resolve=>{ribbon.onload=resolve;ribbon.onerror=resolve;ribbon.src="card-ribbon.webp?v=3"});
    if(ribbon.naturalWidth&&rw){
      const cx=refRect.left-boxRect.left+refRect.width/2-rw*.0033,cy=refRect.top-boxRect.top+rtop;
      ctx.save();ctx.shadowColor="rgba(60,40,10,.25)";ctx.shadowBlur=6*scale;ctx.shadowOffsetY=3*scale;
      ctx.drawImage(ribbon,cx-rw/2,cy-rh/2,rw,rh);ctx.restore();
    }
  }
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.shadowBlur=0;   // 리본 위 제목은 그림자 없이
  ctx.fillStyle=refStyle.color;ctx.font=fontOf(refStyle);ctx.letterSpacing=refStyle.letterSpacing==="normal"?"0px":refStyle.letterSpacing;
  ctx.strokeStyle="#c49a3a";ctx.lineWidth=1.1;ctx.lineJoin="round";   // 금테(화면 .ct와 같게: 테두리 먼저, 글자를 위에). 캔버스가 이미 scale배로 키워 그리니 굵기는 화면 px 그대로(2026-12-18: ×scale이면 폰에서 3배 굵어졌어요)
  titleLines.forEach(l=>{ctx.strokeText(l.text,l.x,l.y);ctx.fillText(l.text,l.x,l.y)});
  ctx.shadowColor="#fff";ctx.shadowBlur=8*scale;ctx.fillStyle=smallStyle.color;ctx.font=fontOf(smallStyle);ctx.letterSpacing=smallStyle.letterSpacing==="normal"?"0px":smallStyle.letterSpacing;
  smallLines.forEach(l=>ctx.fillText(l.text,l.x,l.y));
  ctx.shadowBlur=0;

  // 말씀: 화면에서 보이는 줄 나눔 그대로. 너무 길어 화면 밖으로 나가면 이미지 안에 들어가게 줄여요
  ctx.fillStyle=color;ctx.letterSpacing="0px";
  // 그림자만 겹겹이 그린 뒤 글자를 한 번 그려요(글자를 여러 번 겹쳐 그리면 굵어 보여서, 그림자는 화면 밖에 그린 글자에서 옮겨 와요)
  const far=width*4;
  const fillVerse=(t,x,y)=>{
    ctx.save();ctx.shadowOffsetX=far*scale;
    for(const [blur,col] of CARD_SHADOWS){ctx.shadowBlur=blur*scale;ctx.shadowColor=col;ctx.fillText(t,x-far,y)}
    ctx.restore();ctx.fillText(t,x,y);
  };
  const visTop=Math.max(bodyRect.top-boxRect.top,titleBottom+8),visBottom=bodyRect.bottom-boxRect.top;
  const first=verseLines[0],last=verseLines[verseLines.length-1];
  const fits=first&&first.y-first.h/2>=visTop-2&&last.y+last.h/2<=visBottom+2;
  if(fits){
    ctx.font=fontOf(verseStyle);
    verseLines.forEach(l=>fillVerse(l.text,l.x,l.y));
  }else{
    const maxWidth=Math.min(560,width-60),top=visTop+4,bottom=Math.min(visBottom,height-24);
    ctx.font=fontOf(verseStyle,fontSize);
    let lines=wrapCardText(ctx,text,maxWidth),total=lines.length*lineHeight;
    if(total>bottom-top){
      const fit=Math.max(.5,(bottom-top)/total);fontSize*=fit;lineHeight*=fit;
      ctx.font=fontOf(verseStyle,fontSize);lines=wrapCardText(ctx,text,maxWidth);total=lines.length*lineHeight;
    }
    let y=(top+bottom)/2-total/2+lineHeight/2;
    for(const line of lines){fillVerse(line,width/2,y);y+=lineHeight}
  }
  ctx.shadowBlur=0;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob)throw new Error("Card image could not be encoded");
  const filename=`Bible-${EN[b].replace(/[^a-z0-9]+/gi,"-")}-${c+1}-${v+1}.png`;
  return new File([blob],filename,{type:"image/png"});
}
function downloadCard(file){
  const url=URL.createObjectURL(file),link=el("a",{href:url,download:file.name});
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function captureCard(){
  if(cardNone(st.b,st.c,cardV)){toast(cardLang()==="en"?"This verse has no text to capture":"이 절은 본문이 없어서 캡처하지 않아요");return}
  const button=$("#card-capture");button.disabled=true;
  try{
    const sm=$("#cards .cref small"),smLeft=sm?.style.left||"";if(sm)sm.style.left="";   // 깃발 때문에 옮긴 작은 글씨는 캡처에선 가운데로(카드 형광펜)
    let file;try{file=await cardImageFile()}finally{if(sm)sm.style.left=smLeft}
    if(navigator.share&&navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file],title:"말씀 카드"})}
      catch(error){if(error.name==="AbortError")return;if(error.name!=="NotAllowedError")throw error;downloadCard(file);toast("말씀 카드를 이미지로 저장했어요")}
    }else{downloadCard(file);toast("말씀 카드를 이미지로 저장했어요")}
  }catch(error){console.error("Card image capture failed:",error);toast("말씀 카드를 캡처하지 못했어요")}
  finally{button.disabled=false}
}
function openCards(){
  if(!data.ko[st.b])return;   // 읽기 화면 본문이 아직 없으면
  const hand=raHandOff();   // 읽기 화면 자동넘김(🔊)이 켜져 있었으면 카드가 그 절부터 이어서(2026-12-20 제이쌤, js/readauto.js)
  const rows=$$("#main .v"),head=$("header").getBoundingClientRect().bottom;
  cardV=hand?hand.v:sel.size?Math.min(...sel):Math.max(0,rows.findIndex(r=>r.getBoundingClientRect().bottom>head+30));
  cardMenuOpen=false;cardMode=hand?hand.lang:st.ver;cardHintEn=false;autoOn=false;autoVoice=false;autoStart=null;stopDragSelection();
  if(hand){autoOn=true;autoVoice=hand.voice;autoStart={b:st.b,c:st.c,v:cardHead(st.b,st.c,cardV)};autoSpinT0=document.timeline.currentTime;autoWake(true);autoFonts()}
  hideHint();
  const box=$("#cards");box.hidden=false;document.documentElement.style.overflow="hidden";
  box.innerHTML=CORNERS;
  const refNode=el("div",{className:"cref",role:"button",tabIndex:0,title:"책·장 고르기",onclick:openWheel,onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openWheel()}}});
  refNode.setAttribute("aria-label","책과 장 고르기");
  const more=el("div",{className:"cmore",innerHTML:'<svg viewBox="0 0 96 26" aria-hidden="true"><defs><filter id="cmore-glow" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="2.4"/></filter></defs><path class="g" d="M8 4 48 12 88 4"/><path class="g g2" d="M8 13 48 21 88 13"/><path class="l" d="M8 4 48 12 88 4"/><path class="l l2" d="M8 13 48 21 88 13"/></svg>'});   // g = 뒤 금빛 번짐, l = 꺽쇠 선
  box.append(el("div",{className:"ctop"}),refNode,el("div",{className:"cbody",onscroll:cardMoreHint}),el("div",{className:"cbot"}),more);
  drawCard();
  showCardHint();
}
/* 카드 아래쪽에 6초 동안 뜨는 좌우(장)·상하(절) 안내. Eng 버튼을 누르면 영어로 다시 떠요
   (2026-12-21 제이쌤 나안) 가로 두 칸 = [금 동그라미 아이콘][굵은 결과 / 작은 방법], 아이콘은 손가락 동작 흉내(css/settings.css g-lr·g-ud) */
function showCardHint(){
  const box=$("#cards"),en=cardLang()==="en";
  if(en)cardHintEn=true;
  clearTimeout(cardHintTimer);box.querySelector(".card-gesture-hint")?.remove();
  const hint=el("div",{className:"card-gesture-hint"},
    el("div",{},el("i",{className:"g-lr"},cardIcon("h2")),el("em",{},el("b",{},en?"Chapter":"장 이동"),el("small",{},en?"swipe sideways":"좌우로 쓸기"))),
    el("div",{},el("i",{className:"g-ud"},cardIcon("v2")),el("em",{},el("b",{},en?"Verse":"절 이동"),el("small",{},en?"swipe up/down":"위아래로 쓸기"))));
  hint.setAttribute("role","status");hint.setAttribute("aria-live","polite");
  box.append(hint);cardHintTimer=setTimeout(()=>{hint.remove();cardHintTimer=0},6000);   // 2026-12-21 4 → 5 → 6초(또렷한 시간 +1초씩)
}
function closeCards(){
  if(cardV===null)return;
  closeWheel(true);closeAutoBack();stopAuto();autoStart=null;const v=cardV;cardV=null;cardDrawVersion++;clearTimeout(cardHintTimer);cardHintTimer=0;$("#cards").hidden=true;document.documentElement.style.overflow="";
  sel.clear();if(hmCardKeep)return hmCardBack();return render(v);
}
// 카드 글자 크기 ±10%(70~150%). 긴 절을 내려 읽던 자리는 그대로
function cardResize(delta){
  const body=$("#cards .cbody"),scroll=body?.scrollTop||0;
  cardFontScale=Math.max(.7,Math.min(1.5,Math.round((cardFontScale+delta)*10)/10));st.cs=cardFontScale;
  return drawCard().then(()=>{if(body)body.scrollTop=scroll});
}
async function drawCard(dir){
  const drawVersion=++cardDrawVersion;
  stash("pos",st);
  try{await Promise.all([...new Set(["ko",cardMode])].map(l=>book(l,st.b)))}catch{if(drawVersion===cardDrawVersion)toast("본문을 불러오지 못했어요");return}
  if(cardV===null||drawVersion!==cardDrawVersion)return;
  cardV=cardHead(st.b,st.c,cardV);   // 묶인 절이면 묶음 첫 절로
  const {b,c}=st,v=cardV,end=cardEnd(b,c,v),none=cardNone(b,c,v),span=end>v?`–${end+1}`:"",box=$("#cards"),top=box.querySelector(".ctop"),reference=box.querySelector(".cref"),body=box.querySelector(".cbody"),bot=box.querySelector(".cbot");
  if(CARD_BACKGROUNDS[b])box.style.setProperty("--card-background",`url("${new URL(CARD_BACKGROUNDS[b],location.href).href}")`); // 온 주소로: 변수 안 url()은 css/cards.css 기준으로 풀려서 css/… 로 잘못 찾음
  else box.style.removeProperty("--card-background");
  box.classList.remove("menu-collapsed");   // 메뉴 줄은 설정 팝업으로 옮겼어요. 아래 절 번호는 늘 보여요(2026-12-17)
  top.textContent="";body.textContent="";bot.textContent="";box.querySelector(".cmore")?.classList.remove("on");   // 새 절이면 꺽쇠도 처음부터 다시 깜빡
  // 리본 안: 한글 모드는 한글 제목(아래 작게 영어), Eng 모드는 영어 제목(아래 작게 한글)
  const koCard=cardLang()==="ko",sub=koCard?"en":cardMode,enTitle=`${bookOf(sub,b)} ${c+1}:${v+1}${span}`,koTitle=refKo(b,c,v).replace(/절$/,"")+span+"절";
  reference.classList.toggle("en",verClass(cardMode)==="en");reference.classList.toggle("ja",verClass(cardMode)==="ja");
  reference.replaceChildren(el("span",{className:"ct",lang:cardLang(),textContent:koCard?koTitle:enTitle}),el("small",{textContent:koCard?enTitle:koTitle}));
  cardFlags();   // 형광펜·M 깃발(아래 '카드 형광펜')
  const backButton=el("button",{id:"card-back",className:"card-action",title:"읽기 화면으로 돌아가기",onclick:()=>cardBack()},cardIcon("back"));
  backButton.setAttribute("aria-label","읽기 화면으로 돌아가기");
  // 설정(톱니): 아래쪽 판(언어·글자 크기). 책·장은 리본 제목을 누르면(2026-12-17 나눔)
  const gear=$("#aa .gear-icon").cloneNode(true);
  const menuButton=el("button",{className:"card-action card-gear",title:cardLang()==="en"?"Settings":"설정",onclick:()=>{stopAuto();openCardSettings()}},gear);   // 설정을 열면 자동읽기 멈춤
  menuButton.setAttribute("aria-label",cardLang()==="en"?"Settings":"설정");
  const captureButton=el("button",{id:"card-capture",className:"card-action",title:"말씀 카드 캡처",onclick:captureCard},cardIcon("camera"));
  captureButton.setAttribute("aria-label","말씀 카드 캡처");
  const autoButton=el("button",{id:"card-auto",className:"card-action",title:cardLang()==="en"?"Auto-read":"자동읽기",onclick:()=>toggleAuto()},autoIcon());
  autoButton.setAttribute("aria-label",cardLang()==="en"?"Auto-read":"자동읽기");
  // 🔊 읽어 주기(2026-12-20): 읽기 화면과 같은 [자동읽기( 🔊] 모양, 조금 작게. 길게 누르면 빠르기·목소리 창(두 화면 같은 값)
  const ttsButton=el("button",{id:"card-tts",className:"card-action",title:cardLang()==="en"?"Read aloud":"읽어 주기",onclick:cardTtsTap},$("#read-tts svg").cloneNode(true));
  ttsButton.setAttribute("aria-label",cardLang()==="en"?"Read aloud":"읽어 주기");
  for(const b of [autoButton,ttsButton])holdPress(b,()=>openTtsSet(b));   // 길게 누르기 = 속도·목소리 상자(2026-12-28 하나로 합침)
  const actions=el("div",{className:"card-actions"},backButton,el("span",{className:"card-ragrp"},autoButton,ttsButton),menuButton,captureButton);
  top.append(actions);
  const inner=el("div",{className:"cin"});
  // 처음 크기: 한글 27px(2026-12-17 30→27, 읽기 화면 크기와 무관), 영어 24.3px(27→24.3) × 영문 글꼴 겉보기 보정. 글꼴은 읽기 화면 설정을 따라요(굵기는 카드답게 늘 굵게)
  const baseSize=verClass(cardMode)!=="en"?CARD_BASE_PX:Math.round(CARD_EN_PX*((EFONTS.find(f=>f[0]===st.ef)||EFONTS[0])[3])*10)/10;
  const miss=!!verMap[cardMode]?.miss?.[b]?.[`${c+1}:${v+1}`];
  const verseNode=none
    ?el("div",{className:"cko cnone",style:`font-size:${baseSize*cardFontScale}px`},
        el("span",{className:"cnone-note",textContent:cardLang()==="en"?"This verse is not in the text":miss?"이 절은 시험 파일에 글이 빠졌어요":"이 절은 본문에 없어요"}),
        el("span",{className:"cnone-why",textContent:cardLang()==="en"?"It is missing from the earliest manuscripts, so this translation leaves it out.":miss?"성서공회 본문 파일을 받으면 채워져요.":"가장 오래된 사본들에 없어서 본문에서 뺀 절이에요."}))
    :el("div",{className:{ko:"cko",ja:"cko ja",en:"cen"}[verClass(cardMode)],lang:cardLang(),textContent:verse(cardMode,b,c,cardTextV(b,c,v)),style:`font-size:${baseSize*cardFontScale}px`});
  verseNode.dataset.base=baseSize;
  inner.append(verseNode);
  if(dir){const [fx,fy]={n:["0px","46px"],p:["0px","-46px"],cn:["70px","0px"],cp:["-70px","0px"]}[dir];inner.style.setProperty("--fx",fx);inner.style.setProperty("--fy",fy)}
  body.append(inner);body.scrollTop=0;requestAnimationFrame(layoutCard);document.fonts?.ready.then(layoutCard);
  const verseCountLabel=el("span",{className:"cverse-count",textContent:`${v+1}${span}/${cardVerseCount(b,c)}`});   // 숫자만(책·장은 위 리본에 있어요)
  bot.append(el("div",{className:"cbot-controls"},verseCountLabel));
  autoPaint();   // 자동읽기 중이면 버튼 돌기·숨쉬기 + 진행 알약을 이 절 길이로 다시
}
async function stepCard(d,auto){
  if(cardV===null)return;
  if(!auto)stopAuto();   // 손으로 넘기면 = 이제 손으로 읽겠다는 뜻 → 자동읽기 멈춤
  const v=d>0?cardEnd(st.b,st.c,cardV)+1:cardV-1;   // 묶음은 건너뛰고(앞으로 가면 drawCard가 묶음 첫 절로)
  if(v>=0&&v<cardVerseCount(st.b,st.c)){cardV=v;navigator.vibrate?.(6);return drawCard(d>0?"n":"p")}
  const p=nextPlace(d);if(!p)return;
  cardCoverTurn(d,()=>{cardKeep();[st.b,st.c]=p;const s=!auto&&chRecall(...p);cardV=s?s.v:d>0?0:cardVerseCount(...p)-1;navigator.vibrate?.(8)});   // 절을 넘기다 장이 바뀌어도 겹쳐 덮기. 기억한 자리가 있으면 그리로(자동읽기는 늘 첫 절)
}
function chapterCard(d){
  if(cardV===null)return;
  stopAuto();
  const p=nextPlace(d);if(!p)return toast(d>0?"마지막 장이에요":"첫 장이에요");
  cardCoverTurn(d,()=>{cardKeep();[st.b,st.c]=p;const s=chRecall(...p);cardV=s?s.v:0;navigator.vibrate?.(8)});
}
// 장을 넘기기 전 카드 자리 기억(js/read.js chKeep — 읽기 화면과 같이). 첫 절(긴 절이면 안 내린 채)에서 넘기면 기억 안 함
function cardKeep(){chKeep(st.b,st.c,cardV>0||($("#cards .cbody")?.scrollTop||0)>4?{v:cardV}:null)}
/* ───── 카드성경 자동읽기(2026-12-19) ─────
   뒤로 버튼 옆 둥근 버튼(순환 화살표 + A)을 누르면 절이 저절로 넘어가요. 마지막 절이면 다음 장으로.
   도는 동안: 화살표가 빙글빙글 + 버튼이 말씀 글자와 같은 박자(4초, verseFloat)로 살짝 숨쉼, 아래 "1/6" 뒤에 진행 알약이 차오름.
   손으로 넘기거나(절·장) 책·장 이동을 하면 멈춤. 멈춘 뒤 '뒤로'를 누르면 "어느 구절로 돌아갈까요?"(시작한 구절 / 멈춘 구절) */
// 한 절 보여 주는 시간(초) = base + 글자 수 × 글자당 초(띄어쓰기는 안 셈), 짧아도 min초. 빠르기를 바꾸려면 여기 숫자만
const AUTO_READ={base:1.5,ko:.19,en:.06,ja:.17,es:.06,fr:.06,min:4,hold:2000};   // 한글 .19(.18 빠름 · .2·.21 느림, 제이쌤 2026-12-19), hold = 긴 절 끝 멈춤(ms, 3초 → 2초)
const autoPer=lang=>AUTO_READ[langOf(lang)];   // 글자당 초(lang = 역본 또는 언어)
const autoSecsBase=(text,lang)=>Math.max(AUTO_READ.min,AUTO_READ.base+String(text||"").replace(/\s/g,"").length*autoPer(lang));   // 1배 기준
const raSpeed=()=>st.raSpd||1;   // 읽는 빠르기 배율(자동넘김 버튼 길게 누르기, 2026-12-20) — 읽기 화면 자동넘김·카드 자동읽기 같이
const autoSecs=(text,lang)=>autoSecsBase(text,lang)/raSpeed();
let autoOn=false,autoVoice=false,autoStart=null,autoAnim=null,autoSpinT0=0,autoLock=null,autoBackNode=null;
function autoIcon(){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.classList.add("auto-ic");
  const ring=document.createElementNS(ns,"g");ring.classList.add("ring");
  for(const d of ["M4.8 9.2A7.6 7.6 0 0 1 18.4 7.2","M18.8 3.9v3.6h-3.6","M19.2 14.8a7.6 7.6 0 0 1-13.6 2","M5.2 20.1v-3.6h3.6"]){const p=document.createElementNS(ns,"path");p.setAttribute("d",d);ring.append(p)}
  const a=document.createElementNS(ns,"text");
  for(const [k,v] of Object.entries({x:"12",y:"15.3","text-anchor":"middle","font-size":"9.5","font-weight":"800",fill:"currentColor",stroke:"none"}))a.setAttribute(k,v);
  a.textContent="A";svg.append(ring,a);return svg;
}
// 버튼·알약을 지금 상태대로. drawCard가 버튼을 새로 만들 때마다 불러요(돌기는 처음 누른 때 기준이라 절이 바뀌어도 끊기지 않아요)
function autoPaint(){
  autoAnim?.cancel();autoAnim=null;
  const btn=$("#card-auto"),label=$("#cards .cverse-count"),cam=$("#card-capture"),tb=$("#card-tts");
  if(cam)cam.disabled=autoOn;   // 자동읽기 중엔 캡처 못 누름(흐리게)
  if(tb){tb.classList.toggle("on",autoOn&&autoVoice);tb.setAttribute("aria-pressed",String(autoOn&&autoVoice))}
  if(btn){btn.classList.toggle("on",autoOn);btn.setAttribute("aria-pressed",String(autoOn));btn.getAnimations({subtree:true}).forEach(a=>a.cancel())}
  label?.querySelector(".auto-pill")?.remove();
  if(!autoOn||cardV===null)return;
  const fill=el("i");label?.append(el("span",{className:"auto-pill"},fill));
  if(btn&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
    const spin=btn.querySelector(".ring").animate([{transform:"rotate(0deg)"},{transform:"rotate(360deg)"}],{duration:4800,iterations:Infinity});
    spin.startTime=autoSpinT0;   // (위아래 둥실둥실은 뺌 — 🔊와 붙은 모양이 어긋나서, 2026-12-20 제이쌤)
  }
  // 🔊 켜짐(2026-12-20): 시간 대신 목소리가 끝나면 다음 절로. 읽기 화면에서 읽던 목소리는 끊지 않고 이어받아요(ttsNow)
  const {b,c}=st,v=cardV,tv=cardTextV(b,c,v),text=verse(cardMode,b,c,tv),base=autoSecsBase(text,cardMode);
  const speak=autoVoice&&!cardNone(b,c,v)&&!ttsSkip(text);
  const ms=(speak?base*ttsRatio:base/raSpeed())*1000;   // 목소리면 알약은 '예상' 시간(넘기는 건 목소리 끝)
  const a=autoAnim=fill.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:ms,fill:"forwards"});
  if(speak){
    const done=d=>{ttsLearn(d,base);setTimeout(()=>{if(autoOn&&autoVoice&&cardV===v&&st.b===b&&st.c===c)autoNext()},350)};   // 절 사이 숨 한 번
    const fail=e=>{autoVoice=false;ttsFailToast(e);if(autoOn)autoPaint()};
    if(ttsNow&&ttsNow.lang===cardMode&&ttsNow.b===b&&ttsNow.c===c&&ttsNow.v===tv){ttsNow.done=done;ttsNow.fail=fail}
    else ttsPlay(cardMode,b,c,tv,done,fail);
  }else a.finished.then(()=>{if(autoAnim===a&&autoOn&&cardV===v&&st.b===b&&st.c===c)autoNext()},()=>{});
  // 긴 절(한 화면을 넘으면) = 읽는 속도에 맞춰 스크롤(2026-12-19 제이쌤):
  //  처음 화면에 보이는 글자를 절반쯤 읽었을 때 천천히 스크롤 시작(눈이 화면 가운데쯤에 머물게) → 나머지 글자를 읽는 빠르기로 거의 일정하게 내림
  //  → 끝에서 AUTO_READ.hold(2초) + 일찍 시작한 만큼 더 멈춤(그 사이 아래 남은 줄을 마저 읽어요).
  //  (예전엔 전체 시간의 1/3·1/4·1/5에 시작했는데, 다 읽고 기다리다가 급히 지나가는 느낌이었어요)
  const body=$("#cards .cbody");let plan=null;
  const roll=()=>{
    if(autoAnim!==a||!body?.isConnected)return;
    if(!plan){   // 첫 그림 때(layoutCard가 글자 크기를 정한 뒤) 한 번 계산
      plan={max:body.scrollHeight-body.clientHeight};
      const node=body.querySelector(".cko,.cen");
      if(!body.classList.contains("fits")&&plan.max>2&&node){
        const per=autoPer(cardMode)*1000*(speak?ttsRatio:1/raSpeed()),chars=text.replace(/\s/g,"").length;
        const textH=node.offsetHeight||1,lineH=parseFloat(getComputedStyle(node).lineHeight)||textH;
        const seenH=Math.max(0,body.clientHeight-(node.getBoundingClientRect().top-body.getBoundingClientRect().top)-24);   // 처음 보이는 높이(아래 흐림 24px 빼고)
        const seen=Math.min(chars,chars*seenH/textH),line=chars*lineH/textH;
        const late=Math.max(0,seen-line)*per;   // 예전 시작(한 줄 남았을 때) — 끝나는 때 기준(+hold)은 이걸로 그대로
        plan.s0=seen/2*per;plan.s1=plan.s0+Math.max(500,(chars-seen)*per);
        const total=Math.max(ms,late+Math.max(500,(chars-seen)*per)+AUTO_READ.hold);
        if(total>ms)a.effect.updateTiming({duration:total});   // 알약도 늘어난 시간에 맞춰 차요
      }
    }
    if(plan.max>2&&plan.s1){
      const f=Math.min(1,Math.max(0,((a.currentTime||0)-plan.s0)/(plan.s1-plan.s0)));
      const e=.8*f+.2*(f<.5?2*f*f:1-2*(1-f)*(1-f));   // 거의 일정한 빠르기 + 처음·끝만 살짝 부드럽게(가운데 1.2배)
      body.scrollTop=e*(body.scrollHeight-body.clientHeight);
    }
    if(a.playState==="running")requestAnimationFrame(roll);
  };
  requestAnimationFrame(roll);
}
function autoNext(){
  if(cardEnd(st.b,st.c,cardV)+1>=cardVerseCount(st.b,st.c)&&!nextPlace(1)){stopAuto();toast(cardLang()==="en"?"This is the last verse":"마지막 절이에요");return}
  stepCard(1,true);
}
function toggleAuto(voice=false){
  if(autoOn){stopAuto();return}
  autoOn=true;autoVoice=voice;autoStart={b:st.b,c:st.c,v:cardV};autoSpinT0=document.timeline.currentTime;
  autoWake(true);autoPaint();autoFonts();
  if(!st.raHint){st.raHint=1;stash("pos",st);toast(cardLang()==="en"?"Long-press the auto-read or 🔊 button to change speed or voice":"자동읽기·🔊 버튼을 길게 누르면 빠르기·목소리를 바꿀 수 있어요",4000)}
}
// 카드 🔊: 꺼져 있으면 자동읽기와 함께 시작(이 절부터), 자동읽기만 켜져 있으면 소리를 붙임
function cardTtsTap(){
  if(!ttsReady()){toast("이 브라우저는 읽어 주기를 못 해요");return}
  if(!autoOn){toggleAuto(true);return}
  if(autoVoice){stopAuto();return}   // 켜진 버튼을 다시 누르면 자동읽기까지 함께 꺼짐(2026-12-30 제이쌤, 읽기 화면·통독모드와 같게)
  autoVoice=true;
  autoPaint();
}
function stopAuto(){
  if(!autoOn)return;
  autoOn=false;autoVoice=false;ttsStop();autoPaint();autoWake(false);
}
// 자동읽기 중엔 화면이 저절로 꺼지지 않게(지원하는 폰만, 안 되면 그냥 넘어가요)
async function autoWake(on){
  try{
    if(on){if(!autoLock&&navigator.wakeLock)autoLock=await navigator.wakeLock.request("screen");if(!autoOn&&!raOn){autoLock?.release();autoLock=null}}   // raOn = 읽기 화면 자동넘김(js/readauto.js)
    else{const l=autoLock;autoLock=null;await l?.release()}
  }catch{autoLock=null}
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&(autoOn||raOn)){autoLock=null;autoWake(true)}});   // 다른 앱에 갔다 오면 폰이 풀어 버려서 다시
// 팝업 글자를 미리 받아 둠(구글 한글 글꼴은 글자 묶음별로 받아서, 안 받은 글자 '뒤'만 다른 글꼴로 보였어요)
function autoFonts(extra=""){
  const t="뒤로가기 어느 구절로 돌아갈까요? 자동넘김을 시작한 현재 멈춘 구절 편 장 절 0123456789 "+KO.join("")+extra;
  return Promise.race([Promise.all(["700 19px Hahmlet","600 13px Hahmlet","400 13.5px 'Noto Sans KR'","700 15px 'Noto Sans KR'"].map(f=>document.fonts?.load(f,t))),new Promise(r=>setTimeout(r,700))]).catch(()=>{});
}
// 카드 '뒤로'(버튼·폰 ◁·Esc): 자동읽기로 자리가 바뀌었으면 어디로 돌아갈지 물어요
function cardBack(){
  if(cardV===null)return;
  if(hmCardKeep){closeCards();return}   // 첫 화면 '오늘의 말씀'에서 온 카드 = 묻지 않고 첫 화면으로(js/first.js)
  const s=autoStart;
  if(autoOn&&autoVoice){cardBackReading();return}   // 🔊 읽는 중 = 읽기 화면에서 그 절부터 이어 읽기
  if(!s||(s.b===st.b&&s.c===st.c&&s.v===cardV)){closeCards();return}
  stopAuto();
  openAutoBack();
}
// 카드 → 읽기 화면, 목소리는 끊지 않고(2026-12-20 제이쌤). 돌아가는 사이에 그 절을 다 읽었으면 다음 절부터
async function cardBackReading(){
  const cur=ttsNow,{b,c}=st,v=cardV,lang=cardMode;let fin=!cur;
  if(cur)cur.done=()=>{fin=true};
  autoOn=false;autoVoice=false;autoAnim?.cancel();autoAnim=null;   // 자동읽기만 끝(소리·화면 켜짐은 그대로 → stopAuto 안 부름)
  await closeCards();
  if(st.ver!==lang)await setVers(lang,st.ver2===lang?st.ver:st.ver2);
  if(st.b!==b||st.c!==c||tab!=="read")return;
  const nx=fin?cardEnd(b,c,v)+1:v;
  if(nx>=cardVerseCount(b,c)){autoWake(false);return}   // 장 끝까지 다 읽었으면 그냥 멈춤
  raResume(nx);
}
function closeAutoBack(){autoBackNode?.remove();autoBackNode=null}
async function openAutoBack(){
  if(autoBackNode||cardV===null)return;
  const s=autoStart,en=cardLang()==="en",here={b:st.b,c:st.c,v:cardV};
  const ref=p=>verRefText(cardMode,p.b,p.c,p.v);
  const T=en?{t:"Go back",q:"Which verse should we return to?",a:"Where auto-read started",b:"Where it stopped"}:{t:"뒤로가기",q:"어느 구절로 돌아갈까요?",a:"자동넘김을 시작한 구절",b:"현재 멈춘 구절"};
  const node=autoBackNode=el("div",{id:"auto-back",onclick:e=>{if(e.target===node)closeAutoBack()}});
  await autoFonts(Object.values(T).join("")+ref(s)+ref(here));
  if(autoBackNode!==node||cardV===null)return;
  const pick=p=>{closeAutoBack();if(p){st.b=p.b;st.c=p.c;cardV=p.v}closeCards()};
  const x=xBox(closeAutoBack,en?"Close":"닫기","card");
  const panel=el("div",{className:"ab-panel"},
    el("div",{className:"ab-hd"},el("span",{className:"ab-ic"},cardIcon("back")),el("h3",{textContent:T.t}),x),
    el("p",{className:"ab-sub",textContent:T.q}),
    el("button",{type:"button",className:"ab-opt",textContent:T.a,onclick:()=>pick(s)}),el("span",{className:"ab-ref",textContent:ref(s)}),
    el("button",{type:"button",className:"ab-opt",textContent:T.b,onclick:()=>pick(null)}),el("span",{className:"ab-ref",textContent:ref(here)}));
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label",T.t);
  node.append(panel);document.body.append(node);
}
/* 카드에서 장이 바뀔 때 '겹쳐 덮기'(2026-12-17 시험): 읽기 화면 coverTurn과 같은 방식.
   지금 카드를 복사해 두고, 다음 장은 오른쪽에서 위로 덮고(지금 장은 왼쪽으로 살짝 밀리며 어두워짐),
   이전 장은 지금 카드가 오른쪽으로 걷히며 아래 장이 밝아져요. 절만 바뀔 때는 예전처럼 글자만 움직여요 */
let cardTurning=false;
async function cardCoverTurn(d,move){
  const box=$("#cards");
  if(cardTurning||matchMedia("(prefers-reduced-motion:reduce)").matches){move();return drawCard(d>0?"cn":"cp")}
  cardTurning=true;
  const ghost=box.cloneNode(true);ghost.setAttribute("aria-hidden","true");ghost.style.pointerEvents="none";   // id도 같이 복사돼 #cards 모양 그대로(body 맨 뒤라 $("#cards")는 진짜를 가리켜요)
  ghost.querySelector(".card-gesture-hint")?.remove();
  ghost.querySelectorAll(".cin,.cko,.cen").forEach(n=>n.style.animation="none");   // 복사본 글자는 그 자리에 가만히
  const body=box.querySelector(".cbody"),gbody=ghost.querySelector(".cbody");
  ghost.style.zIndex=d>0?"13":"15";
  document.body.append(ghost);if(body&&gbody)gbody.scrollTop=body.scrollTop;
  document.documentElement.style.overflowX=document.body.style.overflowX="clip";
  try{
    move();await drawCard();
    const shadow="-10px 0 24px rgba(0,0,0,.28)",ease="cubic-bezier(.2,.8,.2,1)",dur=420;
    let a,b;
    if(d>0){
      a=box.animate([{transform:"translateX(100%)",boxShadow:shadow},{transform:"none",boxShadow:shadow}],{duration:dur,easing:ease});
      b=ghost.animate([{},{transform:"translateX(-25%)",filter:"brightness(.6)"}],{duration:dur,easing:ease,fill:"forwards"});
    }else{
      b=ghost.animate([{boxShadow:shadow},{transform:"translateX(100%)",boxShadow:shadow}],{duration:dur,easing:ease,fill:"forwards"});
      a=box.animate([{transform:"translateX(-25%)",filter:"brightness(.6)"},{transform:"none",filter:"none"}],{duration:dur,easing:ease});
    }
    await Promise.all([waitFor(a),waitFor(b)]);
  }finally{
    ghost.remove();document.documentElement.style.overflowX=document.body.style.overflowX="";cardTurning=false;
  }
}

/* ───── 카드성경: 책·장을 원통처럼 돌려 고르기 ───── */
const WHEEL_ITEM=44;
let wheelNode=null;
// quiet: 카드를 닫을 때. 아니면 설정에서 Eng로 바꾸고 닫았을 때 영어 사용법을 한 번만 보여 줘요(2026-12-17)
function closeWheel(quiet){
  if(!wheelNode)return;
  const wasSettings=wheelNode.classList.contains("card-settings");
  wheelNode.remove();wheelNode=null;
  if(wasSettings&&cardV!==null)layoutCard(false);
  if(!quiet&&wasSettings&&cardV!==null&&cardLang()==="en"&&!cardHintEn)showCardHint();
}
function wheelColumn(label,onSettle){
  const list=el("div",{className:"wheel-list",role:"listbox"});
  let items=[],timer=0,frame=0,last=-1;
  const index=()=>Math.max(0,Math.min(items.length-1,Math.round(list.scrollTop/WHEEL_ITEM)));
  const paint=()=>{
    frame=0;const pos=list.scrollTop/WHEEL_ITEM;
    items.forEach((it,i)=>{
      const d=i-pos,ad=Math.abs(d);
      if(ad>3.6){it.style.visibility="hidden";it.classList.remove("cur");return}
      it.style.visibility="";
      it.style.transform=`perspective(420px) rotateX(${-Math.max(-1,Math.min(1,d/3))*68}deg) scale(${1-Math.min(.3,ad*.1)})`;
      it.style.opacity=String(Math.max(.25,1-ad*.24));
      it.classList.toggle("cur",ad<.5);
    });
  };
  list.addEventListener("scroll",()=>{
    if(!frame)frame=requestAnimationFrame(paint);
    const i=index();if(i!==last){last=i;navigator.vibrate?.(3)}
    clearTimeout(timer);timer=setTimeout(()=>onSettle(index()),120);
  },{passive:true});
  const fill=(count,at)=>{
    list.textContent="";
    items=Array.from({length:count},(_,i)=>el("div",{className:"wheel-item",role:"option",textContent:label(i),onclick:()=>list.scrollTo({top:i*WHEEL_ITEM,behavior:"smooth"})}));
    list.append(...items);list.scrollTop=at*WHEEL_ITEM;last=at;paint();
  };
  return {list,index,fill};
}
/* 설정 팝업 아래칸(2026-12-17): 성경 한글/Eng, 글자 크기. 누르면 바로 뒤 카드에 반영(책·장은 [이동]을 눌러야) */
function wheelOptions(en,onMode){
  const seg=el("div",{className:"wseg"}),pct=el("b"),gl=en?"a":"가",minus=el("button",{type:"button"},el("span",{className:"g-s",textContent:gl}),"−"),plus=el("button",{type:"button"},"+",el("span",{className:"g-l",textContent:gl}));   // 작게는 작은 글자, 크게는 큰 글자(영어 모드는 a)
  // 카드에서 볼 역본(2026-12-30): 기준·대조 역본 + 개역한글 + 받아 둔 영어 하나. 이름은 짧게(한글 · Eng · 日本語 …, 영어가 둘이면 BSB · KJV)
  const ids=[...new Set([st.ver,st.ver2,"ko",[st.ver,st.ver2,"en","kjv","web"].find(m=>langOf(m)==="en"&&verGot.has(m))])].filter(m=>m&&(verGot.has(m)||langs().includes(m)));
  const many=ids.filter(m=>langOf(m)==="en").length>1,kos=ids.filter(m=>langOf(m)==="ko").length>1,short=m=>langOf(m)==="ko"?kos?VER[m].name:"한글":many&&langOf(m)==="en"?m==="en"?"BSB":m.toUpperCase():VER[m].chip.split("(")[0];
  const modes=ids.map(m=>el("button",{type:"button",textContent:short(m),onclick:()=>{
    if(cardMode===m)return;cardMode=m;sync();drawCard();onMode?.()}}));
  seg.append(...modes);
  minus.onclick=()=>cardResize(-.1).then(sync);plus.onclick=()=>cardResize(.1).then(sync);
  minus.setAttribute("aria-label",en?"Smaller text":"글자 작게");plus.setAttribute("aria-label",en?"Larger text":"글자 크게");
  function sync(){
    modes.forEach((x,i)=>x.classList.toggle("on",cardMode===ids[i]));
    pct.textContent=Math.round(cardFontScale*100)+"%";minus.disabled=cardFontScale<=.7;plus.disabled=cardFontScale>=1.5;
  }
  sync();
  return el("div",{className:"wheel-opts"},
    el("span",{className:"lab",textContent:en?"Language":"언어"}),seg,
    el("span",{className:"lab",textContent:en?"Text size":"글자 크기"}),el("div",{className:"wsize"},minus,pct,plus));
}
// 책 아이콘(펼친 책, 외곽선)
function bookIcon(){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","book-icon");
  path.setAttribute("d","M12 6.5C10.3 5.2 7.6 4.6 3.5 4.8v13c4.1-.2 6.8.4 8.5 1.7 1.7-1.3 4.4-1.9 8.5-1.7v-13c-4.1-.2-6.8.4-8.5 1.7ZM12 6.5v13");
  svg.append(path);return svg;
}
/* 카드 설정(톱니, 2026-12-17): 화면 아래(말씀 밑, 아래 그림 위)에 언어·글자 크기 판. 말씀을 보면서 바로 바꿔요 */
function openCardSettings(){
  if(cardV===null||wheelNode)return;
  const en=cardLang()==="en";
  const x=xBox(()=>closeWheel(),en?"Close":"닫기","card");
  const panel=el("div",{className:"wheel-panel"+(en?" en":"")},
    el("div",{className:"wheel-title"},$("#aa .gear-icon").cloneNode(true),el("span",{textContent:en?"Settings":"설정"}),x),
    wheelOptions(en,()=>{closeWheel(true);openCardSettings();wheelNode?.classList.add("re")}));
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label",en?"Card settings":"카드 설정");
  wheelNode=el("div",{id:"wheel",className:"card-settings",onclick:e=>{if(e.target===wheelNode)closeWheel()}},panel);
  document.body.append(wheelNode);
  layoutCard(false);
}
// keep: 설정창 안에서 한글/Eng를 바꿔 창을 그 언어로 다시 열 때, 휠에 고르던 책·장·구약신약을 그대로
function openWheel(keep){
  if(!keep||keep.b==null)keep=null;
  if(cardV===null||wheelNode)return;
  let shownBook=keep?keep.b:st.b;
  const en=cardLang()==="en";   // Eng 모드면 책 이름·버튼을 영어로
  const unitOf=b=>en?"":unit(b);
  const unitNode=el("span",{className:"wheel-unit",textContent:unitOf(st.b)});
  // 구약/신약(2026-12-17): 휠에는 고른 쪽 책만. 처음엔 지금 읽는 책이 있는 쪽, off = 그쪽 첫 책 번호
  const NT=39;let testa=keep?keep.testa:st.b<NT?"old":"new",off=testa==="old"?0:NT;
  const chapters=wheelColumn(i=>String(i+1),()=>{});
  const books=wheelColumn(i=>bookOf(cardMode,off+i),i=>{
    const b=off+i;if(b===shownBook)return;
    shownBook=b;unitNode.textContent=unitOf(b);chapters.fill(chCount(b),0);   // 책을 바꾸면 1장부터
  });
  const T={old:en?"Old":"구약",new:en?"New":"신약"};
  const testaBtn=el("button",{type:"button",className:"wheel-testa",onclick:()=>setTesta(testa==="old"?"new":"old")});
  // 쪽을 바꾸면: 지금 읽는 책이 있는 쪽이면 언제나 그 책·그 장, 다른 쪽이면 첫 책 1장
  function setTesta(t,kb,kc){
    testa=t;off=t==="old"?0:NT;
    const here=st.b>=off&&st.b<(t==="old"?NT:KO.length);
    shownBook=kb??(here?st.b:off);unitNode.textContent=unitOf(shownBook);
    books.fill(t==="old"?NT:KO.length-NT,shownBook-off);chapters.fill(chCount(shownBook),kc??(here?st.c:0));
    const other=t==="old"?"new":"old";
    testaBtn.replaceChildren(el("span",{className:"so-t"},el("span",{textContent:T[other]}),el("span",{className:"cur",textContent:T[t]})),el("i",{className:"so-a",textContent:"⇅"}));
    testaBtn.setAttribute("aria-label",(en?"Switch testament (now ":"구약·신약 바꾸기 (지금 ")+T[t]+")");
  }
  const choose=()=>{
    const b=off+books.index(),c=b===shownBook?Math.min(chapters.index(),chCount(b)-1):0;
    closeWheel();
    if(b===st.b&&c===st.c)return;
    stopAuto();st.b=b;st.c=c;cardV=0;navigator.vibrate?.(8);drawCard();
  };
  const bookCol=el("div",{className:"wheel-col books"},books.list),chapCol=el("div",{className:"wheel-col chaps"},chapters.list,unitNode);
  const panel=el("div",{className:"wheel-panel"+(en?" en":"")},
    el("div",{className:"wheel-title"},bookIcon(),el("span",{textContent:en?"Go to book & chapter":"책·장 이동하기"}),testaBtn,xBox(()=>closeWheel(),en?"Close":"닫기","card")),
    el("div",{className:"wheel-cols"},bookCol,chapCol,el("div",{className:"wheel-band"})),
    el("div",{className:"wheel-actions"},el("button",{className:"on",textContent:en?"Go":"이동",onclick:choose})));
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label",en?"Book and chapter":"책과 장 고르기");   // 속성으로 넣어야 실제 이름표가 붙어요
  wheelNode=el("div",{id:"wheel",onclick:e=>{if(e.target===wheelNode)closeWheel()}},panel);
  document.body.append(wheelNode);
  if(keep)setTesta(testa,keep.b,keep.c);else setTesta(testa);
}

/* ───── 카드 형광펜(2026-12-21 제이쌤) ─────
   말씀을 길게 누르면(0.55초, 10px 넘게 움직이면 취소, 두 손가락이면 취소) 형광펜 창: 빨주노초파보 · [색 지우기] · [M 구절 담기/빼기] · [복사].
   자동읽기 중이면 멈춰요. 카드에선 말씀 글자를 칠하지 않고, 리본 제목(.ct) 오른쪽 밑에 작은 색 깃발 + 담았으면 청록 M 깃발(cardFlags).
   저장은 읽기 화면과 같은 saved(change) — 읽기 화면·마이노트에도 그대로 보여요. 캡처(cardImageFile)에는 깃발을 그리지 않아요 */
function cardFlags(){
  const ct=$("#cards .cref .ct");if(!ct||cardV===null)return;
  ct.querySelector(".cflags")?.remove();
  const d=info(id(st.b,st.c,cardV));if(!d)return;
  const kids=[];
  if(hasColor(d))kids.push(el("i",{style:`background:var(--r${d.color})`}));
  if(isKept(d))kids.push(el("i",{className:"m",textContent:"M"}));
  if(kids.length){const f=el("span",{className:"cflags"},...kids);f.setAttribute("aria-hidden","true");ct.append(f);requestAnimationFrame(sizeCardFlags)}
}
// 깃발 끝 = 리본 밑 영어(한글) 작은 글씨의 밑단(글자 바닥선)에 딱 맞춤(2026-12-21 제이쌤). 글꼴·크기가 바뀌어도 화면에서 재서 맞춰요
function sizeCardFlags(){
  const f=$("#cards .cref .cflags"),sm=$("#cards .cref small");if(!f||!sm)return;
  // 자리 정하기(2026-12-21 가장 긴 제목들로 시험): ① 깃발 오른쪽 끝은 리본 오른쪽 꼬리(말린 곳) 앞까지만 — 넘으면 꼬리 뒤에 숨어 안 보였음
  // ② 밑 작은 글씨(아가 "Song of Solomon 8:14", Eng 카드의 한글 등)가 길면 깃발을 글씨 끝 4px 오른쪽으로(①까지) 비키고,
  //    그래도 자리가 모자라면 작은 글씨를 그만큼 왼쪽으로 옮겨요(캡처 때는 captureCard가 잠깐 가운데로 되돌려요)
  const ref=$("#cards .cref");f.style.right="";sm.style.left="";
  const rw=parseFloat(getComputedStyle(ref,"::before").width)||ref.offsetWidth,rr=ref.getBoundingClientRect();
  const limit=rr.left+rr.width/2-rw*.0033+rw*.235,r=document.createRange();r.selectNodeContents(sm);
  const smRight=r.getBoundingClientRect().right,fr=f.getBoundingClientRect();
  let dx=Math.max(0,fr.right-limit);   // 왼쪽으로 옮길 만큼(①)
  const clash=smRight+4-(fr.left-dx);
  if(clash>0){const right=Math.min(clash,limit-(fr.right-dx));dx-=right;const rest=clash-right;
    if(rest>0){sm.style.position="relative";sm.style.left=`-${rest.toFixed(1)}px`}}
  if(dx)f.style.right=`calc(.5em + ${dx.toFixed(1)}px)`;
  const probe=el("i",{style:"display:inline-block;width:0;height:0;vertical-align:baseline"});sm.append(probe);
  const base=probe.getBoundingClientRect().bottom;probe.remove();
  const h=base-f.getBoundingClientRect().top;if(h>8)f.style.setProperty("--fh",h.toFixed(1)+"px");
}
function openCardMarks(){
  if(cardV===null||cardNone(st.b,st.c,cardV)||!canEdit())return;
  if(autoOn)stopAuto();   // 자동읽기 중이면 멈춤
  const {b,c}=st,v=cardV,end=cardEnd(b,c,v),en=cardLang()==="en";
  const d=info(id(b,c,v)),now=d&&hasColor(d)?d.color:null,kept=!!d&&isKept(d);
  const done=job=>{closePop();Promise.resolve(job).then(()=>{cardFlags();refresh()})};
  const title=!(cardLang()==="ko")?`${bookOf(cardMode,b)} ${c+1}:${v+1}${end>v?"–"+(end+1):""}`:refKo(b,c,v).replace(/절$/,"")+(end>v?"–"+(end+1):"")+"절";
  const pal=el("div",{className:"pal"},...COLORS.map(([short,name],i)=>{const x=el("button",{textContent:short,className:now===i?"on":"",style:`background-color:var(--h${i});--hline:var(--l${i})`,onclick:()=>done(change(b,c,v,{color:i}))});x.setAttribute("aria-label",name+" 형광펜");return x}));
  const keep=el("button",{className:"cm-keep",onclick:()=>done(change(b,c,v,{n:!kept}).then(ok=>{if(ok)toast(kept?"마이노트에서 뺐어요":"마이노트에 담았어요")}))},el("b",{className:"m-chip",textContent:"M"}),kept?" 구절 빼기":" 구절 담기");
  const copy=el("button",{onclick:async()=>{closePop();const L=cardMode;await book(L,b);
    const vs=[];for(let x=v;x<=end;x++)vs.push(x);
    copyText(`${bookOf(L,b)} ${c+1}:${v+1}${end>v?"-"+(end+1):""}\n${vs.map(x=>data[L][b][c][x]||"").filter(Boolean).join(langOf(L)==="ja"?"":" ")}\n(${VER[L].name})`)}},"복사");
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading"},titleIcon("highlight"),el("span",{textContent:"형광펜 | "}),el("span",{textContent:title,style:"font-family:var(--ko)"})),xBox(closePop)),pal,
    el("div",{className:"row card-mark-row"},el("button",{textContent:"색 지우기",onclick:()=>done(change(b,c,v,{color:null}))}),keep,copy),rcTakeBtn(b,c,v,end,closePop));
}
(function cardHold(node){
  let tm=0,x0=0,y0=0,ids=new Set(),held=false;
  const cancel=()=>{clearTimeout(tm);tm=0};
  // 창이 뜬 뒤에도 손가락은 아직 화면에 있어서, 폰이 그 밑 글자(창 제목 '장' 등)를 길게 누르기 '글자 선택'으로 잡았음(2026-12-21 제이쌤)
  // → 창이 뜬 때부터 손을 뗄 때까지 글자 선택을 막고, 떼면 혹시 잡힌 선택도 지워요
  const unselect=()=>{try{getSelection()?.removeAllRanges()}catch{}};
  document.addEventListener("selectstart",e=>{if(held)e.preventDefault()},true);
  document.addEventListener("contextmenu",e=>{if(held)e.preventDefault()},true);
  node.addEventListener("pointerdown",e=>{
    ids.add(e.pointerId);cancel();
    if(ids.size!==1||cardV===null||!e.target.closest(".cbody")||e.target.closest("button"))return;
    x0=e.clientX;y0=e.clientY;
    tm=setTimeout(()=>{tm=0;held=true;unselect();navigator.vibrate?.(15);holdSwallow=Date.now()+600;openCardMarks()},550);
  });
  node.addEventListener("pointermove",e=>{if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10)cancel()});
  for(const k of ["pointerup","pointercancel"])addEventListener(k,e=>{ids.delete(e.pointerId);cancel();if(held){held=false;unselect();setTimeout(unselect,50)}},true);   // 창 위에서 떼도 잡히게 window에서
  node.addEventListener("contextmenu",e=>{if(e.target.closest(".cbody"))e.preventDefault()});   // 길게 누를 때 폰 메뉴·글자 선택이 뜨지 않게
})($("#cards"));
