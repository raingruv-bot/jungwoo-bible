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
const CARD_HISTORY_KEY="__jeongwooBibleCard",EXIT_HISTORY_KEY="__jeongwooBibleExit";
let cardMenuOpen=false,cardMode="ko",cardHintTimer=0,cardHintEn=false,cardDrawVersion=0,cardHistoryMarker=null,cardHistoryClosing=false,cardHistorySequence=0;
const initialHistoryState=history.state&&typeof history.state==="object"?history.state:{};
let exitHistoryMarker=initialHistoryState[EXIT_HISTORY_KEY]||`exit-${Date.now()}-${++cardHistorySequence}`;
if(!initialHistoryState[EXIT_HISTORY_KEY])history.pushState({...initialHistoryState,[EXIT_HISTORY_KEY]:exitHistoryMarker},"");
const cardVerseCount=(b,c)=>Math.max(vCount("ko",b,c),vCount(cardMode,b,c));
/* 긴 책 제목만 작게(2026-12-17): 제목 글자 폭이 리본 띠의 글자 자리(리본 폭×60%)를 넘으면 딱 들어갈 만큼 줄여요 */
function fitCardTitle(){
  const ref=$("#cards .cref"),text=ref?.querySelector(".ct")?.firstChild;
  if(!text)return;
  ref.style.removeProperty("font-size");
  const range=document.createRange();range.selectNodeContents(text);
  const width=range.getBoundingClientRect().width,room=parseFloat(getComputedStyle(ref,"::before").width)*.6;
  if(width>room&&room>0)ref.style.fontSize=(parseFloat(getComputedStyle(ref).fontSize)*room/width).toFixed(2)+"px";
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
const CARD_BASE_PX=27,CARD_EN_PX=24.3,CARD_MIN_PX=14,CARD_CENTER=.46,CARD_GAP_TITLE=22,CARD_GAP_BOTTOM=28;   // 아래 여백 = .cin padding-bottom(28px, 아래 흐림 24px보다 크게)
function layoutCard(refit=true){
  if(cardV===null)return;
  fitCardTitle();positionCardTitle();
  const box=$("#cards"),body=box.querySelector(".cbody"),inner=box.querySelector(".cin"),node=inner?.firstElementChild,ref=box.querySelector(".cref");
  if(!body||!node||!ref)return;
  const boxRect=box.getBoundingClientRect(),bodyRect=body.getBoundingClientRect();
  const top=ref.getBoundingClientRect().bottom-bodyRect.top+CARD_GAP_TITLE;       // 말씀이 시작할 수 있는 가장 위
  const room=bodyRect.height-top-CARD_GAP_BOTTOM;
  body.style.setProperty("--ft",Math.max(0,top)+"px");   // 위쪽 흐림 자리                                  // 쓸 수 있는 세로 길이
  inner.style.paddingTop="0px";
  const base=Number(node.dataset.base)||CARD_BASE_PX;
  let auto=Number(node.dataset.auto);
  if(refit||!auto){
    const heightAt=px=>{node.style.fontSize=px+"px";return inner.offsetHeight-CARD_GAP_BOTTOM};
    if(heightAt(base)<=room)auto=base;
    else if(heightAt(CARD_MIN_PX)>room)auto=CARD_MIN_PX;
    else{let lo=CARD_MIN_PX,hi=base;for(let i=0;i<9;i++){const mid=(lo+hi)/2;if(heightAt(mid)<=room)lo=mid;else hi=mid}auto=Math.floor(lo*10)/10}
    node.dataset.auto=auto;
  }
  node.style.fontSize=auto*cardFontScale+"px";
  const h=inner.offsetHeight-CARD_GAP_BOTTOM;
  // 아래 설정판이 열려 있으면(2026-12-17): 글자 크기는 그대로, 말씀만 제목과 판 사이 가운데로 올려요. 넘치면 위에 붙이고 스크롤
  const setPanel=wheelNode?.classList.contains("card-settings")&&wheelNode.querySelector(".wheel-panel");
  const limit=setPanel?innerHeight-parseFloat(getComputedStyle(wheelNode).paddingBottom)-setPanel.offsetHeight-bodyRect.top-12:bodyRect.height-CARD_GAP_BOTTOM;
  body.style.paddingBottom=setPanel&&top+h>limit?Math.max(0,bodyRect.height-limit)+"px":"";   // 긴 절일 때만 판 밑까지 스크롤
  const wanted=setPanel?(top+limit-h)/2:boxRect.height*CARD_CENTER-h/2-bodyRect.top+boxRect.top;           // 화면 세로 46% 지점에 말씀 가운데
  const pad=Math.max(top,Math.min(wanted,limit-h));
  inner.style.paddingTop=Math.max(0,pad)+"px";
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
  const source=box.querySelector(mode==="ko"?".cko":".cen");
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
  const button=$("#card-capture");button.disabled=true;
  try{
    const file=await cardImageFile();
    if(navigator.share&&navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file],title:"말씀 카드"})}
      catch(error){if(error.name==="AbortError")return;if(error.name!=="NotAllowedError")throw error;downloadCard(file);toast("말씀 카드를 이미지로 저장했어요")}
    }else{downloadCard(file);toast("말씀 카드를 이미지로 저장했어요")}
  }catch(error){console.error("Card image capture failed:",error);toast("말씀 카드를 캡처하지 못했어요")}
  finally{button.disabled=false}
}
function openCards(){
  if(!data.ko[st.b])return;   // 읽기 화면 본문이 아직 없으면
  const state=history.state&&typeof history.state==="object"?history.state:{};
  cardHistoryMarker=`${Date.now()}-${++cardHistorySequence}`;
  history.pushState({...state,[CARD_HISTORY_KEY]:cardHistoryMarker},"");
  const rows=$$("#main .v"),head=$("header").getBoundingClientRect().bottom;
  cardV=sel.size?Math.min(...sel):Math.max(0,rows.findIndex(r=>r.getBoundingClientRect().bottom>head+30));
  cardMenuOpen=false;cardMode="ko";cardHintEn=false;stopDragSelection();
  $("#hint").classList.remove("show");
  const box=$("#cards");box.hidden=false;document.documentElement.style.overflow="hidden";
  box.innerHTML=CORNERS;
  const refNode=el("div",{className:"cref",role:"button",tabIndex:0,title:"책·장 고르기",onclick:openWheel,onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openWheel()}}});
  refNode.setAttribute("aria-label","책과 장 고르기");
  box.append(el("div",{className:"ctop"}),refNode,el("div",{className:"cbody"}),el("div",{className:"cbot"}));
  drawCard();
  showCardHint();
}
/* 카드 가운데에 4초 동안 뜨는 좌우(장)·상하(절) 안내. Eng 버튼을 누르면 영어로 다시 떠요 */
// 영어는 "Change / chapter" 두 줄로(한 줄이면 화면 폭을 꽉 채워서, 2026-12-17)
const hintText=lines=>el("small",{},...lines.flatMap((t,i)=>i?[el("br"),t]:[t]));
function showCardHint(){
  const box=$("#cards"),en=cardMode==="en";
  if(en)cardHintEn=true;
  clearTimeout(cardHintTimer);box.querySelector(".card-gesture-hint")?.remove();
  const hint=el("div",{className:"card-gesture-hint"},
    el("div",{},cardIcon("h2"),hintText(en?["Change","chapter"]:["장 이동"])),
    el("div",{},cardIcon("v2"),hintText(en?["Change","verse"]:["절 이동"])));
  hint.querySelector("svg").classList.add("a-x");hint.querySelectorAll("svg")[1].classList.add("a-y");
  hint.setAttribute("role","status");hint.setAttribute("aria-live","polite");
  box.append(hint);cardHintTimer=setTimeout(()=>{hint.remove();cardHintTimer=0},4000);
}
function closeCards(fromHistory=false){
  if(cardV===null)return;
  const marker=cardHistoryMarker;cardHistoryMarker=null;
  if(!fromHistory&&marker&&history.state?.[CARD_HISTORY_KEY]===marker){cardHistoryClosing=true;history.back()}
  closeWheel(true);const v=cardV;cardV=null;cardDrawVersion++;clearTimeout(cardHintTimer);cardHintTimer=0;$("#cards").hidden=true;document.documentElement.style.overflow="";
  sel.clear();render(v);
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
  try{await Promise.all(["ko",...(cardMode==="en"?["en"]:[])].map(l=>book(l,st.b)))}catch{if(drawVersion===cardDrawVersion)toast("본문을 불러오지 못했어요");return}
  if(cardV===null||drawVersion!==cardDrawVersion)return;
  const {b,c}=st,v=cardV,box=$("#cards"),top=box.querySelector(".ctop"),reference=box.querySelector(".cref"),body=box.querySelector(".cbody"),bot=box.querySelector(".cbot");
  if(CARD_BACKGROUNDS[b])box.style.setProperty("--card-background",`url("${new URL(CARD_BACKGROUNDS[b],location.href).href}")`); // 온 주소로: 변수 안 url()은 css/cards.css 기준으로 풀려서 css/… 로 잘못 찾음
  else box.style.removeProperty("--card-background");
  box.classList.remove("menu-collapsed");   // 메뉴 줄은 설정 팝업으로 옮겼어요. 아래 절 번호는 늘 보여요(2026-12-17)
  top.textContent="";body.textContent="";bot.textContent="";
  // 리본 안: 한글 모드는 한글 제목(아래 작게 영어), Eng 모드는 영어 제목(아래 작게 한글)
  const enTitle=`${EN[b]} ${c+1}:${v+1}`,koTitle=refKo(b,c,v);
  reference.classList.toggle("en",cardMode==="en");
  reference.replaceChildren(el("span",{className:"ct",textContent:cardMode==="en"?enTitle:koTitle}),el("small",{textContent:cardMode==="en"?koTitle:enTitle}));
  const backButton=el("button",{id:"card-back",className:"card-action",title:"읽기 화면으로 돌아가기",onclick:closeCards},cardIcon("back"));
  backButton.setAttribute("aria-label","읽기 화면으로 돌아가기");
  // 설정(톱니): 아래쪽 판(언어·글자 크기). 책·장은 리본 제목을 누르면(2026-12-17 나눔)
  const gear=$("#aa .gear-icon").cloneNode(true);
  const menuButton=el("button",{className:"card-action card-gear",title:cardMode==="en"?"Settings":"설정",onclick:openCardSettings},gear);
  menuButton.setAttribute("aria-label",cardMode==="en"?"Settings":"설정");
  const captureButton=el("button",{id:"card-capture",className:"card-action",title:"말씀 카드 캡처",onclick:captureCard},cardIcon("camera"));
  captureButton.setAttribute("aria-label","말씀 카드 캡처");
  const actions=el("div",{className:"card-actions"},backButton,menuButton,captureButton);
  top.append(actions);
  const inner=el("div",{className:"cin"});
  // 처음 크기: 한글 27px(2026-12-17 30→27, 읽기 화면 크기와 무관), 영어 24.3px(27→24.3) × 영문 글꼴 겉보기 보정. 글꼴은 읽기 화면 설정을 따라요(굵기는 카드답게 늘 굵게)
  const baseSize=cardMode==="ko"?CARD_BASE_PX:Math.round(CARD_EN_PX*((EFONTS.find(f=>f[0]===st.ef)||EFONTS[0])[3])*10)/10;
  const verseNode=el("div",{className:cardMode==="ko"?"cko":"cen",textContent:verse(cardMode,b,c,v),style:`font-size:${baseSize*cardFontScale}px`});
  verseNode.dataset.base=baseSize;
  inner.append(verseNode);
  if(dir){const [fx,fy]={n:["0px","46px"],p:["0px","-46px"],cn:["70px","0px"],cp:["-70px","0px"]}[dir];inner.style.setProperty("--fx",fx);inner.style.setProperty("--fy",fy)}
  body.append(inner);body.scrollTop=0;requestAnimationFrame(layoutCard);document.fonts?.ready.then(layoutCard);
  const verseCountLabel=el("span",{className:"cverse-count",textContent:`${v+1}/${cardVerseCount(b,c)}`});   // 숫자만(책·장은 위 리본에 있어요)
  bot.append(el("div",{className:"cbot-controls"},verseCountLabel));
}
async function stepCard(d){
  if(cardV===null)return;
  const v=cardV+d;
  if(v>=0&&v<cardVerseCount(st.b,st.c)){cardV=v;navigator.vibrate?.(6);return drawCard(d>0?"n":"p")}
  const p=nextPlace(d);if(!p)return;
  cardCoverTurn(d,()=>{[st.b,st.c]=p;cardV=d>0?0:cardVerseCount(...p)-1;navigator.vibrate?.(8)});   // 절을 넘기다 장이 바뀌어도 겹쳐 덮기
}
function chapterCard(d){
  if(cardV===null)return;
  const p=nextPlace(d);if(!p)return toast(d>0?"마지막 장이에요":"첫 장이에요");
  cardCoverTurn(d,()=>{[st.b,st.c]=p;cardV=0;navigator.vibrate?.(8)});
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
  if(!quiet&&wasSettings&&cardV!==null&&cardMode==="en"&&!cardHintEn)showCardHint();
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
  const modes=[["ko","한글"],["en","Eng"]].map(([m,t])=>el("button",{type:"button",textContent:t,onclick:()=>{
    if(cardMode===m)return;cardMode=m;sync();drawCard();onMode?.()}}));
  seg.append(...modes);
  minus.onclick=()=>cardResize(-.1).then(sync);plus.onclick=()=>cardResize(.1).then(sync);
  minus.setAttribute("aria-label",en?"Smaller text":"글자 작게");plus.setAttribute("aria-label",en?"Larger text":"글자 크게");
  function sync(){
    modes.forEach((x,i)=>x.classList.toggle("on",cardMode===["ko","en"][i]));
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
  const en=cardMode==="en";
  const x=el("button",{type:"button",className:"set-x",textContent:"×",onclick:()=>closeWheel()});
  x.setAttribute("aria-label",en?"Close":"닫기");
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
  const en=cardMode==="en";   // Eng 모드면 책 이름·버튼을 영어로
  const unitOf=b=>en?"":unit(b);
  const unitNode=el("span",{className:"wheel-unit",textContent:unitOf(st.b)});
  // 구약/신약(2026-12-17): 휠에는 고른 쪽 책만. 처음엔 지금 읽는 책이 있는 쪽, off = 그쪽 첫 책 번호
  const NT=39;let testa=keep?keep.testa:st.b<NT?"old":"new",off=testa==="old"?0:NT;
  const chapters=wheelColumn(i=>String(i+1),()=>{});
  const books=wheelColumn(i=>en?EN[off+i]:KO[off+i],i=>{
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
    st.b=b;st.c=c;cardV=0;navigator.vibrate?.(8);drawCard();
  };
  const bookCol=el("div",{className:"wheel-col books"},books.list),chapCol=el("div",{className:"wheel-col chaps"},chapters.list,unitNode);
  const panel=el("div",{className:"wheel-panel"+(en?" en":"")},
    el("div",{className:"wheel-title"},bookIcon(),el("span",{textContent:en?"Go to book & chapter":"책·장 이동하기"})),testaBtn,
    el("div",{className:"wheel-cols"},bookCol,chapCol,el("div",{className:"wheel-band"})),
    el("div",{className:"wheel-actions"},el("button",{textContent:en?"Close":"닫기",onclick:closeWheel}),el("button",{className:"on",textContent:en?"Go":"이동",onclick:choose})));
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label",en?"Book and chapter":"책과 장 고르기");   // 속성으로 넣어야 실제 이름표가 붙어요
  wheelNode=el("div",{id:"wheel",onclick:e=>{if(e.target===wheelNode)closeWheel()}},panel);
  document.body.append(wheelNode);
  if(keep)setTesta(testa,keep.b,keep.c);else setTesta(testa);
}
