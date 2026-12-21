/* 정우의 성경 — js/notes.js : 복사, 마이노트 화면
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 복사 ───── */
async function verseText(b,c,vs){
  await Promise.all(langs().map(l=>book(l,b)));
  const range=vs.length>1&&vs[vs.length-1]-vs[0]===vs.length-1?`${vs[0]+1}-${vs[vs.length-1]+1}`:vs.map(v=>v+1).join(",");
  return langs().map(l=>{
    const body=vs.map(v=>(vs.length>1?`${v+1} `:"")+(data[l][b][c][v]||"")).join("\n");
    return `${l==="en"?EN[b]:KO[b]} ${c+1}:${range}\n${body}\n(${l==="en"?"BSB":"개역한글"})`;
  }).join("\n\n");
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);toast("복사했어요")}
  catch{
    const a=el("textarea",{value:t});document.body.append(a);a.select();
    let ok=false;try{ok=document.execCommand("copy")}catch{}
    a.remove();
    if(ok)return toast("복사했어요");
    const box=el("textarea",{value:t,readOnly:true,rows:10});
    popup(el("div",{className:"x-head"},el("p",{textContent:"아래 글을 길게 눌러 복사해 주세요."}),xBox(closePop)),box);
    box.select();
  }
}

/* ───── 마이노트 ───── */
/* "손글씨 메모" 글자가 버튼 밖으로 나가면 0.5px씩 줄여서 딱 맞춰요(글꼴마다 폭이 달라서) */
function fitHandChip(box){
  const s=box.querySelector(".hand-chip");if(!s||!s.isConnected)return;
  s.style.fontSize="";
  const btn=s.parentElement,pad=getComputedStyle(btn),room=btn.clientWidth-parseFloat(pad.paddingLeft)-parseFloat(pad.paddingRight)-2;
  let size=parseFloat(getComputedStyle(s).fontSize);
  while(size>10&&s.getBoundingClientRect().width>room){size-=.5;s.style.fontSize=size+"px"}
}
// 마이노트 제목 아이콘(2026-12-20 제이쌤: 예전 것은 투박해 보여서): 가는 선 책갈피 + 연한 바탕 + 둥근 청록 M
function notesIcon(){
  const t=document.createElement("template");
  t.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" class="notes-ic"><path class="bm" d="M7 3.25h10c.69 0 1.25.56 1.25 1.25v15.6c0 .4-.45.64-.78.41L12 16.9l-5.47 3.61c-.33.23-.78-.01-.78-.41V4.5c0-.69.56-1.25 1.25-1.25z"/><path class="mm" d="M9.1 12.6V7.6l2.9 3.3 2.9-3.3v5"/></svg>';
  return t.content.firstChild;
}
async function renderNotes(){
  // 담아 둔 구절이 있는 책만 받아요(2026-12-18)
  const need=[st.b,...[...saved.values()].map(d=>d.b).filter(b=>Number.isInteger(b)&&b>=0&&b<66)];
  try{await Promise.all(["ko",...langs()].map(l=>books(l,need)))}catch{return fail()}
  // 한글 본문에 없는 절(영어에만 있는 절)을 담아 두었으면 영어 본문도 불러와요(화면을 비우기 전에)
  if(!langs().includes("en")&&[...saved.values()].some(d=>!data.ko[d.b]?.[d.c]?.[d.v])){try{await books("en",need)}catch{}}
  if(tab!=="notes")return;
  const m=$("#main");m.textContent="";
  // 위 구간(제목·고르기 버튼·깃발+정렬 탭)은 화면 위에 붙어 있고, 아래 목록만 스크롤돼요
  const head=el("div",{className:"note-head"});m.append(head);
  scrollHint(document.scrollingElement,{head,down:false});   // 더있어요 신호: 위로 숨으면 머리(깃발 줄) 밑 그림자
  head.append(el("h1",{className:"icon-heading notes-title",style:"margin-top:env(safe-area-inset-top,0px)"},notesIcon(),el("span",{textContent:"마이노트"})));
  const pickF=f=>{filter=f;undo=null;renderNotes()};
  const chips=el("div",{className:"chips nw note-filter"});
  [["all","전체"],["kept","담은 구절"],["memo","메모"]].forEach(([k,t])=>chips.append(el("button",{className:filter===k?"on":"",onclick:()=>pickF(k)},...(k==="kept"?[el("b",{className:"m-chip",textContent:"M"})," ",t]:k==="memo"?[el("span",{className:"hand-chip",textContent:"손글씨 메모"})]:[t]))));
  const dots=el("div",{className:"chips ribs"});
  COLORS.forEach(([,name],i)=>{const x=el("button",{className:filter===i?"on":"",onclick:()=>pickF(i)},dot(i));x.setAttribute("aria-label",name+" 형광펜");dots.append(x)});
  // 정렬 탭: 형광펜 깃발 오른쪽. 성경순/최근순 두 줄, 지금 고른 쪽이 진하게 + 아래 줄(목록 가까이) + ⇅
  // 탭 아래가 트여 있고, 탭 테두리가 깃발 밑으로 가로선이 되어 이어져요(다이어리 위쪽 탭처럼)
  const [other,cur]=order==="recent"?["성경순","최근순"]:["최근순","성경순"];
  const sort=el("button",{className:"sort-btn",onclick:()=>{order=order==="recent"?"bible":"recent";renderNotes()}},
    el("span",{className:"so-t"},el("span",{textContent:other}),el("span",{className:"cur",textContent:cur})),
    el("i",{className:"so-a",textContent:"⇅"}));
  sort.setAttribute("aria-label","정렬 바꾸기 (지금 "+cur+")");
  const flagRow=el("div",{className:"flag-row"},dots,sort);
  head.append(chips,flagRow);
  fitHandChip(chips);document.fonts?.ready.then(()=>fitHandChip(chips));   // 손글씨 글꼴이 늦게 내려와도 다시 맞춰요
  if(col&&!ready){m.append(el("p",{className:"note",textContent:"마이노트를 불러오는 중이에요…"}));if(!saved.size)return}
  if(undo){const [k,old]=undo;m.append(el("button",{className:"undo-glow",textContent:"방금 빼기 한거 다시 담기",onclick:()=>{undo=null;put(k,old);refresh()}}))}
  const match=d=>filter==="all"?true:filter==="kept"?isKept(d):filter==="memo"?hasMemo(d):d.color===filter;
  // 한글이나 영어 중 한쪽에라도 있는 절이면 보여요(예: 고후 13:14는 영어에만 있음). 영어를 안 불러왔으면 필요할 때만 불러와요
  const inKo=d=>!!data.ko[d.b]?.[d.c]?.[d.v],inEn=d=>!!data.en?.[d.b]?.[d.c]?.[d.v];
  const list=[...saved].filter(([,d])=>match(d)&&(inKo(d)||inEn(d)))
    .sort((x,y)=>order==="recent"?y[1].t-x[1].t:x[1].b-y[1].b||x[1].c-y[1].c||x[1].v-y[1].v);
  if(!list.length)m.append(el("p",{className:"note",textContent:"여기는 아직 비어 있어요. 읽기 화면에서 구절을 선택해 형광펜으로 색칠하면 여기에서 볼 수 있어요."}));
  const removeLabel="빼기";
  for(const [key,d] of list){
    const {b,c,v}=d;
    // 메모는 장·절에 하나. 맨 위 구절(한글이 보이면 한글) 바로 밑에 붙여요
    const memos=MKEY.flatMap((k,i)=>d.memo?.[k]?[el("div",{className:"memo m"+i,textContent:d.memo[k]})]:[]);
    const shownLangs=langs().filter(l=>!!data[l]?.[b]?.[c]?.[v]);   // 본문이 있는 언어만(한쪽에만 있는 절)
    const verses=(shownLangs.length?shownLangs:["en"]).flatMap((l,i)=>{
      const p=el("p",{className:l,textContent:verse(l,b,c,v)});
      if(hasColor(d)){p.style.backgroundColor=`var(--h${d.color})`;p.style.setProperty("--hline",`var(--l${d.color})`)}
      return i===0?[p,...memos]:[p];
    });
    const card=el("div",{className:"card",style:"cursor:pointer"},el("b",{textContent:refKo(b,c,v)}),...verses);
    card.onclick=e=>{if(!e.target.closest("button"))viewFromNotes(b,c,v)};   // 카드를 누르면 그 구절로
    // 아이콘 버튼(보기·복사·메모·빼기), 정사각형으로 오른쪽에 붙여요
    const act=(name,svg,onclick)=>{const x=el("button",{title:name,onclick},svg,el("small",{textContent:name}));x.setAttribute("aria-label",name);return x};
    const ico=html=>{const t=document.createElement("template");t.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${html}</svg>`;return t.content.firstChild};
    card.append(el("div",{className:"note-acts"},
      act("보기",ico('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),()=>viewFromNotes(b,c,v)),
      act("복사",titleIcon("copy"),async()=>copyText(await verseText(b,c,[v]))),
      act("메모",titleIcon("memo"),()=>openMemo(b,c,v)),
      act(removeLabel,ico('<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5"/>'),()=>{
        if(!canEdit())return;
        const old={...d,n:isKept(d)};undo=[key,old];
        if(filter==="all")put(key,null);
        else change(b,c,v,filter==="kept"?{n:false}:filter==="memo"?{memo:null}:{color:null});
        refresh();
      })));
    m.append(card);
  }
}
