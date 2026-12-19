/* ───── 별(★) 탭 ─────
   책 고르기 창의 세 번째 탭 "별": 별명이 붙은 말씀 61줄 + 맨 아래 '성서 속의 7' 박스와 시트.
   js 폴더 앞 파일들의 도우미(el, $, KO, go, showBack)를 그대로 씁니다. 데이터는 data/stars.json, 그림은 img/stars/.
   index.html에서 window.Stars.render(별 칸, #sheet, 돌아온 것인지)로 부릅니다. */
(()=>{
if(window.__framed)return;   // 컴퓨터 화면의 바깥 틀에서는 켜지 않아요(앱은 안쪽 틀에서만)

const VER=typeof APP_VERSION!=="undefined"?APP_VERSION:Date.now();
const pic=p=>"./img/stars/"+p.split("/").pop()+"?v="+VER;   // ?v= : 그림을 바꾸면 폰이 옛 그림을 붙잡지 않게
const PIC_SCALE=.8;   // 폰에서 그림이 윗줄 글자를 가려서 줄였어요(2026-12-15)
let data=null,loading=null;
let listY=0;          // 별 목록 스크롤 위치(다른 탭에 갔다 와도 그대로)
let openGroups=null;  // '7' 시트에서 펼쳐 둔 묶음
let fromSeven=false;  // 마지막으로 '7' 시트에서 이동했는지(돌아올 때 시트를 다시 열어 줘요)
const load=()=>loading||=fetch(`./data/stars.json?v=${VER}`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>data=j).catch(e=>{loading=null;throw e});

const css=document.createElement("style");
css.textContent=`
.book-tabs:has(~.stars-pane:not([hidden])){box-shadow:-16px 0 0 var(--bg),16px 0 0 var(--bg),0 -8px 0 var(--bg)}   /* 별 그림이 탭 옆으로 비쳐 보이지 않게 */
.stars-head{padding:6px 2px 0}
.stars-title{margin:6px 0 2px;font:700 23px/1.3 "Hahmlet","Noto Serif KR",serif;color:var(--ink)}
.stars-desc{font-size:12.5px;color:var(--muted)}
.stars-list{padding:34px 0 calc(124px + env(safe-area-inset-bottom,0px))}
button.star-row{position:relative;display:flex;align-items:center;justify-content:flex-start;gap:0;width:100%;height:64px;min-height:0;margin:0 0 12px;padding:0 12px;background:var(--panel);border:1px solid var(--line);border-radius:16px;box-shadow:none;color:var(--ink);text-align:left;font-weight:400}
button.star-row.plain{height:56px;padding:0 20px}
.star-pic{position:absolute;bottom:-1px;left:-8px;width:104px;display:flex;align-items:flex-end;justify-content:center;pointer-events:none}   /* 그림 아래를 박스 밑선에 붙임(2026-12-16) */
.star-row.right .star-pic{left:auto;right:-8px}
.star-pic img{flex:none;max-width:none}
.star-gap{flex:none}
.star-txt{display:flex;flex-direction:column;align-items:flex-start;flex:1;min-width:0}
.star-txt.r{align-items:flex-end;text-align:right}
.star-name{font:400 17px/1.35 "Hahmlet","Noto Serif KR",serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.star-name-sub{font-size:.82em}
.star-sub{font-size:12.5px;line-height:1.4;color:var(--muted);white-space:nowrap}
.stars-sevenbar{position:fixed;left:0;right:0;bottom:0;z-index:16;background:var(--bg);border-top:1px solid var(--line);padding:12px max(16px,env(safe-area-inset-left,0px)) calc(18px + env(safe-area-inset-bottom,0px))}
button.seven-open{display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;max-width:648px;margin:0 auto;height:68px;padding:0 16px;border:0;border-radius:16px;background:#1f2a44;color:#faf6ec;box-shadow:none;text-align:left;font-weight:400}
button.seven-open img{flex:none;width:88px;height:39px;max-width:none}
.seven-open-txt{display:flex;flex-direction:column;flex:1;min-width:0}
.seven-open-txt b{font:700 17px/1.35 "Hahmlet","Noto Serif KR",serif}
.seven-open-txt small{font-size:12px;color:#d9d2bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
:root[data-skin="navy"] button.seven-open,:root[data-skin="ink"] button.seven-open,:root[data-skin="espresso"] button.seven-open{background:#263a68;border:1px solid #3a5290;color:#f4ecd4}
:root[data-skin="navy"] .seven-open-txt small,:root[data-skin="ink"] .seven-open-txt small,:root[data-skin="espresso"] .seven-open-txt small{color:#d4cfba}
.seven-shade{position:fixed;inset:0;z-index:30;background:rgba(20,32,58,.5);animation:seven-fade .2s ease}
.seven-sheet{position:fixed;left:0;right:0;bottom:0;z-index:31;height:79vh;height:79dvh;max-width:680px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:10px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--bg);color:var(--ink);border-radius:26px 26px 0 0;border-top:1px solid var(--line);box-shadow:0 -6px 28px rgba(0,0,0,.25);overflow-y:auto;overscroll-behavior:contain;animation:seven-up .28s cubic-bezier(.2,.8,.2,1)}
.seven-handle{flex:none;align-self:center;width:40px;height:4px;border-radius:2px;background:var(--line)}
.seven-top{flex:none;display:flex;align-items:center;justify-content:space-between;padding:6px 4px 4px}
.seven-top h2{margin:0;font:700 22px/1.3 "Hahmlet","Noto Serif KR",serif;color:var(--ink)}
.seven-top{position:relative;display:block;padding:4px 0 0}
.seven-top button.seven-close.x-box{position:absolute;right:0;top:4px;margin:0}
/* 제목(2026-12-16 시안 C): 촛대 전체 그림을 반투명 배경으로 깔고, 그 위에 "성서 속의"(위) + 큰 금색 7(아래, 가운데 기둥 위) */
h2.seven-title{position:relative;height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:20px;text-shadow:0 0 4px var(--bg),0 0 10px var(--bg),0 1px 2px rgba(0,0,0,.25)}
h2.seven-title img.seven-bg{position:absolute;left:50%;top:0;transform:translateX(-50%);height:166px;width:auto;max-width:none;opacity:.45;pointer-events:none}
h2.seven-title>span{position:relative;white-space:nowrap}
.seven-7{font:800 58px/1 "Hahmlet","Noto Serif KR",serif;color:#b8862a}
:root[data-skin="navy"] .seven-7,:root[data-skin="ink"] .seven-7,:root[data-skin="espresso"] .seven-7{color:#ecc35a}
.seven-top .seven-group{flex:none;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:6px 16px}
.seven-group.open{padding-bottom:8px}
button.seven-ghead{display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;height:46px;min-height:0;padding:0;border:0;background:none;box-shadow:none;text-align:left}
button.seven-ghead img{flex:none;width:40px;height:40px;max-width:none}
.seven-ghead b{flex:1;font:700 17px/1.3 "Hahmlet","Noto Serif KR",serif}
.seven-ghead svg{flex:none;transition:transform .2s}
.seven-group.open .seven-ghead svg{transform:rotate(180deg)}
.seven-items{border-top:1px solid var(--line);padding-top:4px}
button.seven-item{display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;min-height:38px;padding:3px 0;border:0;background:none;box-shadow:none;text-align:left;font-weight:400}
.seven-num{flex:none;width:22px;height:22px;border-radius:11px;background:var(--ink);color:var(--bg);font-size:12px;display:flex;align-items:center;justify-content:center}
.seven-t{flex:1;min-width:0;font-size:14.5px;line-height:1.35}
.seven-n{flex:none;font-size:12px;color:var(--muted)}
.seven-t{word-break:keep-all}.seven-t .seven-n{white-space:nowrap}
.seven-two{flex:1;min-width:0;display:flex;flex-direction:column}
.seven-two small{font-size:12px;line-height:1.4;color:var(--muted);word-break:keep-all}
.testament-div{display:flex;flex-direction:column;align-items:center;gap:7px;margin:6px 0 18px;text-align:center}.testament-div.pic{margin-bottom:46px}   /* 위아래 여백 같게. 다음 줄에 그림이 있으면 위로 튀어나온 그림과 안 겹치게 46px */
.td-t{display:flex;align-items:center;justify-content:center;gap:6px;font:700 16px/1.2 "Hahmlet","Noto Serif KR",serif;color:var(--ink)}
.td-t svg{width:11px;height:9px;fill:#c9a24a}
.td-mid{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;font-size:12.5px;line-height:1.3;color:var(--muted);letter-spacing:.02em}
.td-mid i{flex:1;max-width:72px;height:1px;background:linear-gradient(90deg,transparent,#c9a24a)}
.td-mid i:last-child{background:linear-gradient(90deg,#c9a24a,transparent)}
@keyframes seven-up{from{transform:translateY(100%)}}
@keyframes seven-fade{from{opacity:0}}
`;
document.body.append(css);   // 앱 기본 스타일보다 뒤에 와야 이겨요(앱 스타일이 body 안에 있음)

const arrow=up=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("width","16");s.setAttribute("height","16");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.innerHTML=`<path d="${up?"M6 15l6-6 6 6":"M6 9l6 6 6-6"}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;return s};

// 성경 위치로 이동: 장 전체면 그 장 맨 위, 절이 있으면 시작 절로 스크롤(잠깐 반짝)
function jump(ref,seven){
  const b=KO.indexOf(ref.book);if(b<0)return;
  fromSeven=seven;
  closeSeven();
  const sheet=$("#sheet");listY=sheet.scrollTop;sheet.hidden=true;
  showBack("stars");
  go(b,ref.chapterStart-1,ref.verseStart?ref.verseStart-1:undefined);
}

// 누른 줄이 아래 '성서 속의 7' 띠(또는 위 탭)에 가려 있으면: 그 줄이 다 보이고 다음 줄 윗부분이 살짝(PEEK) 보이는 자리로 목록을 몰래(바로) 옮겨 두고 곧바로 이동
// → 돌아왔을 때 그 줄이 잘 보여요(2026-12-19 제이쌤, 유월절 줄이 띠에 반쯤 가린 채로 돌아오던 것)
function revealThen(row,fn){
  const sheet=$("#sheet"),bar=document.querySelector(".stars-sevenbar"),tabs=document.querySelector("#sheet .book-tabs");
  const r=row.getBoundingClientRect(),next=row.nextElementSibling,PEEK=14;
  const gap=next?Math.max(0,next.getBoundingClientRect().top-r.bottom):0;
  const bottomLine=(bar&&!bar.hidden?bar.getBoundingClientRect().top:innerHeight)-PEEK-gap,topLine=(tabs?tabs.getBoundingClientRect().bottom:0)+8;
  const d=r.bottom>bottomLine?r.bottom-bottomLine:r.top<topLine?r.top-topLine:0;
  if(Math.abs(d)<1){fn();return}
  const target=Math.max(0,Math.min(sheet.scrollHeight-sheet.clientHeight,sheet.scrollTop+d));
  sheet.scrollTop=target;fn();   // 보이는 움직임 없이 자리만 옮기고 바로 이동 — 그 자리를 기억(listY)해 돌아오면 그 줄이 보여요(제이쌤)
}
function row(s,next){
  const sub=el("span",{className:"star-sub",textContent:`${s.testament} · ${s.refText}`});
  // " - " 뒤 부제(예: 모세의 기적 - 홍해가 갈라짐)는 "-"부터 조금 작게(2026-12-16 제이쌤)
  const cut=s.name.indexOf(" - ");
  const name=cut<0?el("span",{className:"star-name",textContent:s.name})
    :el("span",{className:"star-name"},s.name.slice(0,cut)," ",el("span",{className:"star-name-sub",textContent:s.name.slice(cut+1)}));
  const go=e=>revealThen(e.currentTarget,()=>jump(s,false));
  if(!s.image){
    const right=next?.image&&next.imageSide==="left";   // 바로 다음 줄 그림이 왼쪽이면 오른쪽 맞춤
    return el("button",{className:"star-row plain",onclick:go},el("span",{className:"star-txt"+(right?" r":"")},name,sub));
  }
  // 그림은 시안 크기의 80%, 줄 가운데보다 12px 위에(윗줄 글자를 가리지 않게)
  const size=Math.round((s.imageSize||104)*PIC_SCALE),gap=el("span",{className:"star-gap",style:`width:${40+size/2+Math.round((s.imageGap||0)*PIC_SCALE)}px`});
  const img=el("img",{src:pic(s.image),alt:"",width:size,height:size,loading:"lazy",decoding:"async"});
  img.addEventListener("load",()=>hugBottom(img,size),{once:true});
  const box=el("span",{className:"star-pic"},img);
  const right=s.imageSide==="right";
  const txt=el("span",{className:"star-txt"+(right?" r":"")},name,sub);
  return el("button",{className:"star-row"+(right?" right":""),onclick:go},box,...(right?[txt,gap]:[gap,txt]));
}

// 그림 파일 아래쪽 투명한 여백만큼 내려서, 그려진 부분 바닥이 박스 밑선에 딱 닿게 해요(그림을 바꿔도 자동)
function hugBottom(img,size){
  try{
    const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)return;
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);
    const d=x.getImageData(0,0,w,h).data;
    let y=h-1;
    rows:for(;y>0;y--){for(let i=y*w*4+3,e=i+w*4;i<e;i+=4)if(d[i]>24)break rows}
    img.style.marginBottom=-Math.round((h-1-y)*size/h)+"px";
  }catch{}
}

// 긴 이름(예: 야곱, 얍복 강가에서 씨름하다)이 줄 밖으로 넘치면 0.5px씩 줄여요(최소 13px)
function fitNames(list){
  list.querySelectorAll(".star-name").forEach(n=>{
    n.style.fontSize="";if(!n.isConnected||!n.clientWidth)return;
    let size=parseFloat(getComputedStyle(n).fontSize);
    while(size>13&&n.scrollWidth>n.clientWidth+1){size-=.5;n.style.fontSize=size+"px"}
  });
}

function testamentDivider(pic){
  const tri=up=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 12 10");s.setAttribute("aria-hidden","true");s.innerHTML=`<path d="${up?"M6 1 11 9H1z":"M6 9 11 1H1z"}"/>`;return s};
  const d=el("div",{className:"testament-div"+(pic?" pic":"")},
    el("span",{className:"td-t"},tri(true),"구약"),
    el("span",{className:"td-mid"},el("i"),el("span",{textContent:"약 400년간의 침묵기"}),el("i")),
    el("span",{className:"td-t"},tri(false),"신약"));
  d.setAttribute("role","separator");return d;
}

function closeSeven(){document.querySelectorAll(".seven-shade,.seven-sheet").forEach(x=>x.remove())}
function openSeven(){
  closeSeven();
  const sv=data.sevens;
  if(!openGroups)openGroups=new Set();   // 처음엔 모두 접힌 채로(2026-12-16 제이쌤)
  const shade=el("div",{className:"seven-shade",onclick:closeSeven});
  const close=xBox(closeSeven);close.classList.add("seven-close");   // 앱 공통 X 상자(자리만 이 창 위쪽 오른쪽)
  close.setAttribute("aria-label","닫기");
  // 맨 위: 반투명 촛대 그림 위에 [성서 속의] / [7](금색으로 크게). 닫기 X는 오른쪽 위 작은 상자
  const m=sv.boxTitle.match(/^(.*?)\s*‘7’\s*$/);
  const title=m?el("h2",{className:"seven-title"},el("img",{className:"seven-bg",src:pic(sv.boxBackImage||sv.boxImage),alt:""}),el("span",{textContent:m[1]}),el("span",{className:"seven-7",textContent:"7"})):el("h2",{textContent:sv.boxTitle});
  title.setAttribute("aria-label",sv.boxTitle);
  const sheet=el("div",{className:"seven-sheet"},el("div",{className:"seven-handle"}),el("div",{className:"seven-top"},title,close));
  sheet.setAttribute("role","dialog");sheet.setAttribute("aria-label",sv.boxTitle);
  const draws=[];   // 한 번에 한 박스만 펼침(2026-12-16 제이쌤): 하나를 열면 나머지는 닫고 다시 그림
  for(const g of sv.groups){
    const box=el("div",{className:"seven-group"});
    const draw=()=>{
      const open=openGroups.has(g.id);
      box.className="seven-group"+(open?" open":"");box.textContent="";
      const head=el("button",{className:"seven-ghead",onclick:()=>{const was=open;openGroups.clear();if(!was)openGroups.add(g.id);draws.forEach(f=>f())}},el("img",{src:pic(g.image),alt:""}),el("b",{textContent:g.title}),arrow(false));
      head.setAttribute("aria-expanded",String(open));
      box.append(head);
      if(!open)return;
      // 모든 묶음 한 줄(2026-12-16 제이쌤): 번호 + 제목 - 위치(위치는 작은 회색 글씨)
      box.append(el("div",{className:"seven-items"},...g.items.map(it=>{
        const num=el("span",{className:"seven-num",textContent:String(it.n)});
        const kids=[num,el("span",{className:"seven-t"},it.title,el("span",{className:"seven-n",textContent:` - ${it.refText}`}))];
        return el("button",{className:"seven-item",onclick:()=>jump(it.ref,true)},...kids);
      })));
    };
    draws.push(draw);draw();sheet.append(box);
  }
  document.body.append(shade,sheet);
  if(typeof scrollHint==="function")scrollHint(sheet);   // 더있어요 신호(js/core.js): 위·아래 흐림
}

window.Stars={
  // pane: 별 탭 칸, sheet: #sheet(스크롤 상자), back: "별 목록으로 돌아가기"로 돌아온 것인지
  render(pane,sheet,back){
    pane.textContent="";
    const fill=()=>{
      const head=el("div",{className:"stars-head"},el("div",{className:"stars-title",textContent:"별명이 붙은 말씀들"}),el("div",{className:"stars-desc",textContent:"“산상수훈”, “사랑장”처럼 이름으로 불리는 말씀들"}));
      // 구약 → 신약이 바뀌는 자리에 구분 표시(▲ 구약 / 약 400년간의 침묵기 / ▼ 신약)
      const list=el("div",{className:"stars-list"},...data.stars.flatMap((s,i)=>{
        const r=row(s,data.stars[i+1]),prev=data.stars[i-1];
        return prev&&prev.testament==="구약"&&s.testament==="신약"?[testamentDivider(!!s.image),r]:[r];
      }));
      const sv=data.sevens;
      const bar=el("div",{className:"stars-sevenbar"},el("button",{className:"seven-open",onclick:openSeven},
        el("img",{src:pic(sv.boxImage),alt:""}),
        el("span",{className:"seven-open-txt"},el("b",{textContent:sv.boxTitle}),el("small",{textContent:sv.boxSubtitle})),
        arrow(true)));
      pane.append(head,list,bar);
      if(typeof scrollHint==="function")scrollHint(sheet,{head:document.querySelector("#sheet .book-tabs"),foot:bar,down:false});   // 더있어요 신호: 아래 '성서 속의 7' 띠가 목록을 덮으니 그 위에도 그림자(2026-12-19)
      fitNames(list);document.fonts?.ready.then(()=>fitNames(list));   // 글꼴이 늦게 와도 다시 맞춰요
      sheet.scrollTop=listY;
      if(back&&fromSeven)openSeven();
    };
    if(data)return fill();
    pane.append(el("p",{className:"note",textContent:"별 목록을 불러오는 중이에요…"}));
    load().then(()=>{if(pane.isConnected){pane.textContent="";fill()}}).catch(()=>{pane.textContent="";pane.append(el("p",{className:"note",textContent:"별 목록을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요."}))});
  },
  close:closeSeven
};
// 별 목록을 보고 있을 때 스크롤 위치를 기억해요
$("#sheet").addEventListener("scroll",e=>{if(e.currentTarget.hidden)return;   // 숨긴 뒤 늦게 오는 scroll(위치 0)이 기억한 자리를 덮지 않게(2026-12-19)
  const p=e.currentTarget.querySelector(".stars-pane");if(p&&!p.hidden&&p.childElementCount>1)listY=e.currentTarget.scrollTop},{passive:true});
})();
