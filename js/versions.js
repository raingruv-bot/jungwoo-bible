/* 별성경 — js/versions.js : 성경 역본 표 + 받기 + [기준 | 대조] 줄 + 저작권·출처 (2026-12-30 제이쌤)
   일반읽기와 통독모드가 같이 쓰는 파일이에요(core.js보다 먼저 불려요).
   · 기준역본(st.ver) = 화면 본문·읽어주기·통독 기록이 따르는 역본 / 대조역본(st.ver2, ""=없음) = 절마다 아래 작은 글씨로
   · 개역한글(ko)만 앱에 기본. 나머지는 역본 칩을 처음 누를 때 책별 파일 66개를 받아 폰에 저장(VER_CACHE — 앱을 업데이트해도 안 지워짐)
   ■ 역본 더하기: tools/make_versions.py로 data/bible/<id>/를 만들고 VERS에 한 줄. 언어가 새로우면 LANG_INFO·BOOK_NAMES에도.
     허락이 확인된 역본만! 개역개정 = 대한성서공회 허락 뒤에. ESV = 넣지 않음(허락을 받아도 AI 음성 읽기 금지). 구역 = 예레미야·에스겔이 다 채워지면
   · 본문 글자는 원본 그대로(굵게·밑줄 같은 강조도 안 넣음). 장·절 나눔이 다른 역본은 '자리'만 개역한글에 맞춰 두고 원래 번호를 작게 보여 줘요(ref.json)
   · 口語訳: 일본에서는 저작권이 끝났지만 미국에서는 남아 있다는 의견이 있음 → 널리 공개하기 전에 확인할 것 */
const VERS=[   // mb = 받는 양(tools/make_versions.py가 알려 줌), src = 저작권·출처 화면의 한 줄
  {id:"ko",lang:"ko",chip:"한글(개역한글)",name:"개역한글",mb:0,src:"성경전서 개역한글판(1961), 대한성서공회"},
  {id:"en",lang:"en",chip:"Eng(BSB)",name:"Berean Standard Bible(BSB)",mb:1.3,src:"berean.bible · 퍼블릭 도메인"},
  {id:"kjv",lang:"en",fl:"uk",chip:"Eng(KJV)",name:"King James Version(KJV)",mb:1.3,src:"ebible.org(eng-kjv) · 퍼블릭 도메인"},
  {id:"web",lang:"en",chip:"Eng(WEB)",name:"World English Bible(WEB)",mb:1.3,src:"ebible.org(engwebp) · 퍼블릭 도메인"},
  {id:"ja",lang:"ja",chip:"日本語(口語訳)",name:"口語訳聖書(1954·1955 초판)",mb:1.5,src:"日本聖書協会 · 글 자료 shingokmg/bible-ja-kougo-1955(CC BY 4.0, 절 자리만 앱에 맞춤)"},
  {id:"es",lang:"es",chip:"Español(RV1909)",name:"Reina-Valera 1909",mb:1.3,src:"ebible.org(spaRV1909) · 퍼블릭 도메인"},
  {id:"fr",lang:"fr",chip:"Français(LSG)",name:"Louis Segond 1910(LSG)",mb:1.4,src:"ebible.org(fraLSG) · 퍼블릭 도메인"}];
/* 개역개정·새번역(2026-12-30 제이쌤: "일단 PC에서만"): 제이쌤 PC(localhost)에서만 칩이 보여요. 본문은 pc-only/ 폴더에만 있고 깃허브·테스트 앱에는 안 올림
   (tools/pc_only_bible.py로 뽑음. 대한성서공회 허락 + 이메일 잠금 뒤에 테스트 앱으로). 받기 없이 폴더에서 바로 읽음 */
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){
  VERS.unshift(   // 개역개정이 맨 앞(2026-12-30 제이쌤): 개역개정 · 개역한글 · 새번역
  {id:"nkrv",lang:"ko",local:true,chip:"한글(개역개정)",name:"개역개정",mb:0,src:"성경전서 개역개정판, 대한성서공회 · 이 PC에서만 시험 중"});
  VERS.splice(2,0,
  {id:"rnksv",lang:"ko",local:true,chip:"한글(새번역)",name:"새번역",mb:0,src:"성경전서 새번역, 대한성서공회 · 이 PC에서만 시험 중"});
}
/* 아주 작은 국기(2026-12-30 제이쌤): 윈도는 국기 이모지가 "KR" 글자로 나와서 그림으로. 역본에 fl이 있으면 그것, 없으면 언어로.
   영어 = 미국에서 나온 BSB·WEB는 성조기, KJV는 영국기 */
const FLAG=(()=>{const r=(x,y,w,h,f)=>`<path fill="${f}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`,bars=(x,y,a,g)=>`<g transform="translate(${x} ${y}) rotate(${a})">${g.map((b,i)=>b?r(-3,-2.6+i*2,6,1.3,"#111"):r(-3,-2.6+i*2,2.6,1.3,"#111")+r(.4,-2.6+i*2,2.6,1.3,"#111")).join("")}</g>`;
return {
  ko:r(0,0,36,24,"#fff")+`<g transform="rotate(33.7 18 12)"><circle cx="18" cy="12" r="6" fill="#0047a0"/><path fill="#cd2e3a" d="M12 12a6 6 0 0 1 12 0a3 3 0 0 1-6 0a3 3 0 0 0-6 0z"/></g>`+bars(7.2,5.6,-56.3,[1,1,1])+bars(28.8,18.4,-56.3,[0,0,0])+bars(28.8,5.6,56.3,[0,1,0])+bars(7.2,18.4,56.3,[1,0,1]),
  en:r(0,0,36,24,"#fff")+[0,1,2,3].map(i=>r(0,i*6.86,36,3.43,"#c8102e")).join("")+r(0,0,16,13.7,"#1f3a7a")+[3,8,13].flatMap(x=>[3,7,11].map(y=>`<circle cx="${x}" cy="${y}" r="1.1" fill="#fff"/>`)).join(""),
  uk:r(0,0,36,24,"#1f3a7a")+'<path stroke="#fff" stroke-width="5" d="M0 0l36 24M36 0L0 24"/><path stroke="#c8102e" stroke-width="2" d="M0 0l36 24M36 0L0 24"/><path stroke="#fff" stroke-width="8" d="M18 0v24M0 12h36"/><path stroke="#c8102e" stroke-width="4.6" d="M18 0v24M0 12h36"/>',
  ja:r(0,0,36,24,"#fff")+'<circle cx="18" cy="12" r="7.2" fill="#bc002d"/>',
  es:r(0,0,36,24,"#c60b1e")+r(0,6,36,12,"#ffc400"),
  fr:r(0,0,12,24,"#1f3a8a")+r(12,0,12,24,"#fff")+r(24,0,12,24,"#e1283a")}})();
const flagSvg=id=>`<svg class="vr-flag" viewBox="0 0 36 24" fill="none" aria-hidden="true">${FLAG[VER[id].fl||VER[id].lang]||""}</svg>`;
const verDir=id=>`${VER[id]?.local?"pc-only":"data"}/bible/${id}/`;
const VER=Object.fromEntries(VERS.map(v=>[v.id,v]));
// tts = 기기 목소리 언어, key = 고른 기기 목소리를 기억하는 이름, first = 미리 듣기 글
const LANG_INFO={
  ko:{name:"한글",tts:"ko-KR",key:"ttsVk",first:"태초에 하나님이 천지를 창조하시니라"},
  en:{name:"영어",tts:"en-US",key:"ttsVe",first:"In the beginning God created the heavens and the earth."},
  ja:{name:"일본어",tts:"ja-JP",key:"ttsVj",first:"はじめに神は天と地とを創造された。"},
  es:{name:"스페인어",tts:"es-ES",key:"ttsVs",first:"En el principio crió Dios los cielos y la tierra."},
  fr:{name:"프랑스어",tts:"fr-FR",key:"ttsVf",first:"Au commencement, Dieu créa les cieux et la terre."}};
const BOOK_NAMES={   // 한글·영어 이름은 core.js의 KO·EN
  ja:"創世記,出エジプト記,レビ記,民数記,申命記,ヨシュア記,士師記,ルツ記,サムエル記上,サムエル記下,列王紀上,列王紀下,歴代志上,歴代志下,エズラ記,ネヘミヤ記,エステル記,ヨブ記,詩篇,箴言,伝道の書,雅歌,イザヤ書,エレミヤ書,哀歌,エゼキエル書,ダニエル書,ホセア書,ヨエル書,アモス書,オバデヤ書,ヨナ書,ミカ書,ナホム書,ハバクク書,ゼパニヤ書,ハガイ書,ゼカリヤ書,マラキ書,マタイによる福音書,マルコによる福音書,ルカによる福音書,ヨハネによる福音書,使徒行伝,ローマ人への手紙,コリント人への第一の手紙,コリント人への第二の手紙,ガラテヤ人への手紙,エペソ人への手紙,ピリピ人への手紙,コロサイ人への手紙,テサロニケ人への第一の手紙,テサロニケ人への第二の手紙,テモテへの第一の手紙,テモテへの第二の手紙,テトスへの手紙,ピレモンへの手紙,ヘブル人への手紙,ヤコブの手紙,ペテロの第一の手紙,ペテロの第二の手紙,ヨハネの第一の手紙,ヨハネの第二の手紙,ヨハネの第三の手紙,ユダの手紙,ヨハネの黙示録".split(","),
  es:"Génesis,Éxodo,Levítico,Números,Deuteronomio,Josué,Jueces,Rut,1 Samuel,2 Samuel,1 Reyes,2 Reyes,1 Crónicas,2 Crónicas,Esdras,Nehemías,Ester,Job,Salmos,Proverbios,Eclesiastés,Cantares,Isaías,Jeremías,Lamentaciones,Ezequiel,Daniel,Oseas,Joel,Amós,Abdías,Jonás,Miqueas,Nahum,Habacuc,Sofonías,Hageo,Zacarías,Malaquías,San Mateo,San Marcos,San Lucas,San Juan,Hechos,Romanos,1 Corintios,2 Corintios,Gálatas,Efesios,Filipenses,Colosenses,1 Tesalonicenses,2 Tesalonicenses,1 Timoteo,2 Timoteo,Tito,Filemón,Hebreos,Santiago,1 Pedro,2 Pedro,1 Juan,2 Juan,3 Juan,Judas,Apocalipsis".split(","),
  fr:"Genèse,Exode,Lévitique,Nombres,Deutéronome,Josué,Juges,Ruth,1 Samuel,2 Samuel,1 Rois,2 Rois,1 Chroniques,2 Chroniques,Esdras,Néhémie,Esther,Job,Psaumes,Proverbes,Ecclésiaste,Cantique des Cantiques,Ésaïe,Jérémie,Lamentations,Ézéchiel,Daniel,Osée,Joël,Amos,Abdias,Jonas,Michée,Nahum,Habacuc,Sophonie,Aggée,Zacharie,Malachie,Matthieu,Marc,Luc,Jean,Actes,Romains,1 Corinthiens,2 Corinthiens,Galates,Éphésiens,Philippiens,Colossiens,1 Thessaloniciens,2 Thessaloniciens,1 Timothée,2 Timothée,Tite,Philémon,Hébreux,Jacques,1 Pierre,2 Pierre,1 Jean,2 Jean,3 Jean,Jude,Apocalypse".split(",")};
const langOf=id=>VER[id]?.lang||(LANG_INFO[id]?id:"ko");          // 역본 → 언어(언어를 그대로 넣어도 됨)
const verClass=id=>({ko:"ko",ja:"ja"})[langOf(id)]||"en";           // 글자 모양: ko 한글 · ja 일본어 · en 알파벳(영어·스페인어·프랑스어)
const bookOf=(id,b)=>{const l=langOf(id);return l==="ko"?KO[b]:l==="en"?EN[b]:BOOK_NAMES[l][b]};
const verTitle=(id,b,c)=>{const l=langOf(id);return l==="ko"?refKo(b,c):l==="ja"?`${bookOf(id,b)} 第${c+1}${b===18?"篇":"章"}`:`${bookOf(id,b)} ${c+1}`};
const verRefText=(id,b,c,v)=>langOf(id)==="ko"?refKo(b,c,v):`${bookOf(id,b)} ${c+1}:${v+1}`;
const verPara=(id,b,c,v,sub)=>{   // 절 글 한 문단. 원래 번호가 다르면 앞에 작게(css [data-rf]::before — 글자에는 안 섞임)
  const p=el("p",{className:verClass(id)+(sub?" sub":""),textContent:verse(id,b,c,v),lang:langOf(id)});p.dataset.ver=id;
  const r=verMap[id]?.ref?.[b]?.[`${c+1}:${v+1}`];if(r)p.dataset.rf=r.startsWith(c+1+":")?r.slice(r.indexOf(":")+1):r;
  return p;
};
/* 장·절 나눔이 다른 곳(data/bible/<id>/ref.json, tools/versions-map.json으로 만듦): ref = 원래 번호, join = 글이 앞(-1)·다음(1) 절에 붙어 있음 */
const verMap={ko:{}},verMapJob={};
const verMapGet=id=>verMap[id]?Promise.resolve():verMapJob[id]||=getJson(verDir(id)+"ref.json").then(j=>{verMap[id]=j},()=>{delete verMapJob[id]});   // 못 받아도 본문은 보임
const verJoin=(id,b,c,v)=>verMap[id]?.join?.[b]?.[`${c+1}:${v+1}`]||0;
const verNone=(id,b,c,v)=>{const j=verJoin(id,b,c,v);return id==="ko"?"(본문 없음)":verMap[id]?.miss?.[b]?.[`${c+1}:${v+1}`]?"(이 시험 파일에 글이 빠진 절)":j<0?"(앞 절과 함께)":j>0?"(다음 절과 함께)":id==="en"?"(BSB 본문에는 없는 절)":"(이 역본에는 없는 절)"};

// ── 받기 ──
const VER_CACHE="bible-text-v1",verGot=new Set(["ko",...VERS.filter(v=>v.local).map(v=>v.id)]);   // 본문을 고쳐서 다시 받게 하려면 v1 → v2(예전 것은 지울 것)
const verAbs=u=>new URL(u,location.href).href;
const verFiles=id=>[...KO.map((_,b)=>bookUrl(id,b)),verDir(id)+"ref.json"].map(verAbs);
let verNow=null;   // 지금 받는 중 {id,n,all,fail}
let verPaint=()=>{};
async function verScan(){   // 폰에 다 받아 둔 역본 찾기
  if(!("caches" in window))return;
  try{
    const c=await caches.open(VER_CACHE);
    // 예전 앱은 BSB를 처음부터 받아 뒀어요 → 다시 안 받게 새 자리로 옮김
    const F=verFiles("en");
    if(await caches.match(F[0])&&!await c.match(F[0])){
      const old=[];for(const k of await caches.keys())if(k!==VER_CACHE)old.push(await caches.open(k));
      for(const u of F.filter(u=>!u.endsWith("/47.json")))for(const o of old){const r=await o.match(u);if(r){await c.put(u,r);await o.delete(u)}}   // 고린도후서(47)는 2026-12-30에 절 자리를 맞춰서 새로 받음
    }
    const have=new Set((await c.keys()).map(r=>r.url));
    for(const v of VERS)if(v.id!=="ko"&&!v.local)verFiles(v.id).every(u=>have.has(u))?verGot.add(v.id):verGot.delete(v.id);
  }catch(e){console.warn("역본 찾기",e)}
  verPaint();
}
// 다 받으면 true. 받은 파일은 남겨 둬서 다시 시도하면 이어서 받아요
async function verGet(id){
  if(verNow&&!verNow.fail)return false;
  const files=verFiles(id),me=verNow={id,n:0,all:files.length,fail:false};verPaint();
  try{
    const c=await caches.open(VER_CACHE),have=new Set((await c.keys()).map(r=>r.url)),left=files.filter(u=>!have.has(u));
    me.n=files.length-left.length;verPaint();
    const one=async u=>{
      const stop=new AbortController(),t=setTimeout(()=>stop.abort(),25000);
      try{
        const r=await fetch(u,{signal:stop.signal,cache:"no-cache"});if(!r.ok||r.redirected)throw new Error("받기 "+r.status);
        const s=await r.text();JSON.parse(s);   // 로그인 화면·깨진 파일은 저장 안 함
        await c.put(u,new Response(s,{headers:{"content-type":"application/json"}}));
      }finally{clearTimeout(t)}
    };
    let bad=null;
    await Promise.all(Array.from({length:6},async()=>{while(left.length&&!bad){const u=left.shift();
      try{await one(u).catch(()=>one(u))}catch(e){bad=e;return}   // 한 번은 저절로 다시
      me.n++;verPaint()}}));
    if(bad)throw bad;
    verGot.add(id);verNow=null;verPaint();return true;
  }catch(e){console.warn("역본 받기",id,e);me.fail=true;verPaint();return false}
}
// 쓰고 있는 역본이 폰에 없으면(예전 설정에서 옮겨 옴, 폰이 저장소를 비움) 뒤에서 조용히 받아 둠
async function verKeep(){await verScan();for(const id of langs())if(!verGot.has(id)&&navigator.onLine!==false&&!verNow){await verGet(id);if(verNow?.fail){verNow=null;verPaint()}}}
addEventListener("load",()=>{if(typeof langs!=="function")return;verScan();setTimeout(verKeep,4000)});

// ── 고르기 ──
// 바꾸기 전 화면 맨 위에 보이던 절을 기억했다가, 바꾼 뒤 그 절이 같은 높이에 오게(2026-12-17)
async function setVers(ver,ver2){
  if(ver2===ver)ver2="";
  if(st.ver===ver&&st.ver2===ver2)return;
  const headBottom=()=>$("header").getBoundingClientRect().bottom;
  const top=tab==="read"?$$("#main .v").find(r=>r.getBoundingClientRect().bottom>headBottom()+24):null;   // 헤더 밑으로 24px 이상 보이는 첫 절
  const v=top?.dataset.verse,r0=top?.getBoundingClientRect(),off=r0?r0.top-headBottom():0;
  st.ver=ver;st.ver2=ver2;verPair();verPaint();await render();
  const row=v!==undefined&&$(`#main .v[data-verse="${v}"]`);
  if(!row)return;
  const r1=row.getBoundingClientRect(),want=headBottom()+Math.max(off,24-r1.height);   // 위로 잘려 있었으면 같은 px만큼, 그래도 24px은 보이게
  window.scrollBy(0,r1.top-want);
  if(sel.size)positionSelectionBar();   // 다시 그린 줄에 선택 막대를 새로 붙여요
}
// 한글로 찾기·바로 가기에 쓸 역본 = 화면에 켜 둔 한글 역본(기준 먼저), 없으면 개역한글
const koVer=()=>langs().find(l=>langOf(l)==="ko")||"ko";
// 검색 등에서 그 역본의 절로 갈 때: 화면에 없는 역본이면 대조로 켜 줌
let verOnly=null;   // 통독모드(역본 하나만)는 고를 수 있는 역본인지 보는 함수를 넣어 둠(tong/js/core.js) → 대조로 켜지 않고 그 역본으로 바꿈
const verShow=id=>{if(langs().includes(id))return;if(verOnly){if(verOnly(id)){st.ver=id;verPair();verPaint()}return}if(id===st.vA&&st.ver===st.vB){st.ver=id;st.ver2=st.vB}else st.ver2=id;verPair();verPaint()};   // 대조만 켜 둔 때 기준 역본의 절로 가면 둘 다

/* 고른 짝(2026-12-30 제이쌤): st.vA = 기준으로 고른 역본, st.vB = 대조로 고른 역본(꺼 둬도 기억, 아직 안 골랐으면 "").
   화면에 보이는 것은 늘 st.ver(본문·읽어주기)·st.ver2(그 아래 작은 줄) — 대조만 켜면 st.ver가 대조 역본이 돼요. 바뀔 때마다 여기서 짝을 맞춤 */
function verPair(){
  if(!VER[st.vA])st.vA=st.ver;
  if(!VER[st.vB])st.vB="";
  if(st.ver2){st.vA=st.ver;st.vB=st.ver2}
  else if(st.ver!==st.vB||st.vA===st.ver){st.vA=st.ver;if(st.vB===st.ver)st.vB=""}   // 아니면 대조만 켜 둔 것 → 그대로
}
// 읽어주기는 하나만 켜져 있을 때만(2026-12-30 제이쌤). 둘 다 켜지면 버튼 d/t, 눌러도 까닭만 알려 줌
const verBoth=()=>!!st.ver2,verOneToast=(n="읽어주기는")=>toast(n+" 기준·대조 중 하나만 켰을 때 돼요",3500);
const verDim=(b,on)=>{b.classList.toggle("dt",on);b.setAttribute("aria-disabled",String(on))};
const verOnA=()=>langs().includes(st.vA),verOnB=()=>!!st.vB&&langs().includes(st.vB);

/* 설정창 첫 줄 = [역본설정][기준|대조](.row), [역본설정]을 누르면 열리는 상자 속 = .box(js/setpanel.js가 제목·X를 붙임).
   [기준|대조]는 예전 [한글|Eng]처럼: 따로 켜고 끔, 둘 다 켜면 같이 보임, 하나만 켜진 것을 또 누르면 반대쪽으로.
   통독모드(verOnly)는 기준·대조 없이 하나만(2026-12-30 제이쌤): .row = [톱니 역본 설정][(한) 현재 개역한글 — 보여 주기만], 상자에는 음성인식이 되는 역본만.
   onSet = 바꾸기 직전(통독모드가 읽던 것을 정리), open = 상자 열기, close = 설정창 닫기 */
function bibleParts({onSet=()=>{},open=()=>{},close=()=>{}}={}){
  let role="ver",want="";
  const press=(b,on)=>{b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))};
  const short=id=>{const [a,z]=VER[id].chip.split("(");return z&&/^(Eng|한글)$/.test(a)?z.slice(0,-1):a};   // 작은 이름: Eng(BSB) → BSB, 한글(개역한글) → 개역한글
  const pair=mk=>{const g=el("div",{className:"vr-seg"}),B=[["ver","기준"],["ver2","대조"]].map(([k,t])=>{const b=el("button",{type:"button",onclick:()=>mk(k)},el("span",{textContent:t}),el("small"));b.dataset.role=k;return b});g.append(...B);g.setAttribute("role","group");return [g,B]};
  // ── 첫 줄 ──
  const show=k=>{role=k;paint();open()};
  const [tog,T]=pair(k=>{
    const a=verOnA(),b=verOnB(),mine=k==="ver"?a:b;
    if(!st.vB)return show(k);                       // 대조를 아직 안 골랐으면 고르는 화면으로
    const A=!mine||k==="ver2",B=!mine||k==="ver";   // 켜진 쪽을 누름 = 반대쪽만 남음, 꺼진 쪽을 누름 = 둘 다
    const miss=[A&&st.vA,B&&st.vB].find(id=>id&&!verGot.has(id));
    if(miss){show(miss===st.vA?"ver":"ver2");return pick(miss)}   // 폰이 저장소를 비웠으면 다시 받기
    onSet();setVers(A?st.vA:st.vB,A&&B?st.vB:"");
  });
  tog.setAttribute("aria-label","보이는 역본");tog.classList.add("vr-tog");
  const bare=id=>VER[id].chip.match(/\((.+)\)/)?.[1]||VER[id].chip,full=id=>`${VER[id].lang==="ko"?"한국어":LANG_INFO[VER[id].lang].name} - ${bare(id)}`;   // 한국어 - 개역한글, 영어 - BSB
  const now=el("div",{className:"vr-now"},el("i"),el("span",{},el("small",{textContent:"현재"}),el("b")));now.setAttribute("role","status");   // 누르는 것이 아니라 보여 주는 창(아래 '수동넘김 중'과 같은 모양): (한) 현재 / 개역한글
  const row=el("div",{className:"sp-vers"},el("button",{type:"button",className:"vr-open",onclick:()=>show("ver")},verOnly?"역본 설정":"역본설정"),verOnly?now:tog);
  if(verOnly)row.firstChild.insertAdjacentHTML("afterbegin",SP_GEAR);   // 톱니 + 역본 설정(2026-12-30 제이쌤)
  // ── 상자 ──
  const [seg,R]=pair(k=>{role=k;paint()});seg.setAttribute("aria-label","고를 대상");
  seg.className="vr-tabs fpk-tabs";seg.setAttribute("role","tablist");for(const b of R)b.setAttribute("role","tab");   // 상자 속 기준·대조는 켜고 끄기가 아니라 탭(2026-12-30 제이쌤) — 모양은 글꼴 고르기 탭(css/settings.css .fpk-tabs)
  const chips=el("div",{className:"vr-chips"}),prog=el("div",{className:"vr-prog",hidden:true});prog.setAttribute("role","status");
  const apply=(k,id)=>{onSet();
    if(k==="ver2")return setVers(st.vA,id);
    const b=verOnB()?st.vB:"";st.vA=id;return setVers(id,b)};
  const taken=(k,id)=>k==="ver"?verOnB()&&id===st.vB:id===st.vA;   // 기준과 대조에 같은 역본은 못 고름
  const get=async(k,id)=>{
    want=k+id;const done=await verGet(id);
    if(!done){if(verNow?.fail&&!box.isConnected)toast(`${VER[id].chip} 받기가 멈췄어요. [역본설정]에서 다시 시도해 주세요`);return}
    if(want!==k+id)return;
    toast(`${VER[id].chip} 받기 완료! 이제 인터넷 없이도 읽어요`);
    if(!taken(k,id))await apply(k,id);
  };
  const pick=id=>{
    if(!verGot.has(id)){if(verNow&&!verNow.fail){toast("먼저 받던 역본을 다 받은 뒤에 눌러 주세요");return}get(role,id);return}
    want="";if(verNow?.fail)verNow=null;apply(role,id);paint();
  };
  const C=VERS.filter(v=>!verOnly||verOnly(v.id)).map(v=>{const b=el("button",{type:"button",className:"vr-c",lang:v.lang,onclick:()=>pick(v.id)},el("span",{textContent:verOnly?full(v.id):v.chip}),el("small"));b.firstChild.insertAdjacentHTML("afterbegin",flagSvg(v.id));b.dataset.ver=v.id;return b});
  chips.append(...C);
  const box=el("div",{className:"vr-box"},verOnly?"":seg,chips,prog,el("button",{type:"button",className:"vr-src",textContent:"저작권·출처",onclick:()=>{close();openSources()}}));
  function paint(){
    const on=[verOnA(),verOnB()],nm=[short(st.vA),st.vB?short(st.vB):"없음"],cur=role==="ver"?st.vA:st.vB;
    now.querySelector("i").textContent={ko:"한",en:"영",ja:"일"}[langOf(st.ver)]||LANG_INFO[langOf(st.ver)].name[0];now.querySelector("b").textContent=bare(st.ver);now.setAttribute("aria-label","현재 역본 "+full(st.ver));
    T.forEach((b,i)=>{press(b,on[i]);b.lastChild.textContent=nm[i]});tog.classList.toggle("both",on[0]&&on[1]);
    R.forEach((b,i)=>{const o=b.dataset.role===role;b.classList.toggle("on",o);b.setAttribute("aria-selected",String(o));b.lastChild.textContent=nm[i]});
    C.forEach(b=>{const id=b.dataset.ver,v=VER[id],got=verGot.has(id);
      press(b,id===cur);b.disabled=taken(role,id);
      b.lastChild.textContent=got?"":`↓${v.mb}MB`;
      b.setAttribute("aria-label",v.name+(got?"":`, 받기 ${v.mb}메가바이트`)+(b.disabled?`, ${role==="ver"?"대조":"기준"}역본으로 쓰는 중`:""))});
    prog.hidden=!verNow;
    if(verNow){const {id,n,all,fail}=verNow,pc=Math.floor(n/all*100);
      if(fail)prog.replaceChildren(el("span",{textContent:`${VER[id].chip} 받기가 멈췄어요. 인터넷을 확인해 주세요.`}),el("button",{type:"button",className:"vr-again",textContent:"다시 시도",onclick:()=>{const k=want.endsWith(id)?want.slice(0,-id.length):role;get(k||role,id)}}));
      else{let i=prog.querySelector("i");if(!i){prog.replaceChildren(el("span"),el("div",{className:"vr-bar"},el("i")));i=prog.querySelector("i")}
        prog.firstChild.textContent=`${VER[id].chip} 받는 중 ${pc}%`;i.style.width=pc+"%"}}
  }
  verPaint=paint;paint();
  return {row,box};
}
// 저작권·출처: 받아 둔 역본마다 이름과 출처 한 줄
function openSources(){
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading"},el("span",{textContent:"저작권·출처"})),xBox(closePop)),
    el("div",{className:"src-list"},...VERS.filter(v=>verGot.has(v.id)).map(v=>el("p",{lang:v.lang},el("b",{textContent:v.name}),el("small",{textContent:v.src})))));
}
