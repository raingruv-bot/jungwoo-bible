/* 별성경 — js/tiles.js : 프로그램 타일과 '아래에서 올라오는 창' — 통독 첫 화면(tong/js/home.js)과 암송 첫 화면(js/recite.js)이 같이 씀(2026-12-31)
   모양은 tong/css/home.css(.th-*). 앱마다 다른 것(그림·칩·누르면 할 일)만 밖에서 넘겨요 */
const thBtn=(cls,onclick,...kids)=>el("button",{type:"button",className:cls,onclick},...kids),thDiv=(cls,...kids)=>el("div",{className:cls},...kids),thSpan=(cls,...kids)=>el("span",{className:cls},...kids);
/* 타일 하나: p = {title, range, kick, h 높이, bg, mag 잡지 제호(없어도 됨), up 글씨를 위로}
   img = 표지 그림, chips = 칩 목록(노드), cls = 더할 이름, off = 못 누름(진행 중), label = 읽어 주는 이름 */
function thTileBox(p,{img,chips=[],onclick,cls="",off=false,label=p.title}){
  const b=thBtn("th-tile"+(p.mag?" mag mg-"+p.id:"")+(p.up?" up":"")+(cls?" "+cls:""),onclick,img,
    p.mag?thSpan("th-mast",el("b",{},...p.mag.mast.split(/(&)/).map(x=>x==="&"?el("i",{textContent:x}):x)),el("small",{textContent:p.mag.issue})):thSpan("th-kick"+(p.kick.length>14?" long":""),p.kick.length>22?p.kick.replace(" · ","\n"):p.kick),
    thSpan("th-t",...(p.mag?.cover?[thSpan("th-cover",p.mag.cover)]:[]),el("strong",{textContent:p.title}),thSpan("th-range",p.range),thSpan("th-chips",...chips)));
  b.style.cssText=`height:${p.h}px;background:${p.bg}`+(p.mag?`;--mast:${p.mag.color}`:"");b.setAttribute("aria-label",label);b.dataset.pid=p.id;b.disabled=off;return b;
}
// tail(새 통독 자리)은 늘 더 짧은 줄 끝의 빈자리에(2027-01-01 제이쌤)
const thColumns=(list,tile,tail)=>{
  const cols=["A","B"].map(k=>list.filter(p=>p.col===k)),H=cols.map(c=>c.reduce((n,p)=>n+(p.h||200)+10,0)),box=cols.map(c=>thDiv("",...c.map(tile)));
  box[H[0]<H[1]?0:1].append(tail);return thDiv("th-cols",...box)};
const thCell=(t,v,cls="",sub)=>thDiv("",el("small",{textContent:t}),el("b",{className:cls,textContent:v}),...(sub?[el("small",{textContent:sub})]:[]));   // 창 안 계산 상자의 한 칸
// 아래로 밀어 닫기: 창이 맨 위까지 올라와 있을 때만(내용이 길면 스크롤이 먼저)
function thSheetDrag(sheet,close){
  let y0=null,x0=0,dy=0,t0=0;
  sheet.addEventListener("touchstart",e=>{y0=e.touches.length===1&&(sheet.scrollTop<=0||e.target.closest(".th-grab"))?e.touches[0].clientY:null;x0=e.touches[0].clientX;dy=0;t0=Date.now()},{passive:true});
  sheet.addEventListener("touchmove",e=>{
    if(y0===null)return;const d=e.touches[0].clientY-y0;
    if(!dy&&(d<8||Math.abs(e.touches[0].clientX-x0)>d)){if(d<-8)y0=null;return}
    e.preventDefault();dy=Math.max(1,d);sheet.style.transition="none";sheet.style.transform=`translateY(${dy}px)`;
  },{passive:false});
  const up=()=>{if(y0===null)return;y0=null;sheet.style.transition="";if(dy>90||dy>30&&dy/(Date.now()-t0)>.5)close();else sheet.style.transform=""};
  sheet.addEventListener("touchend",up);sheet.addEventListener("touchcancel",up);
}
