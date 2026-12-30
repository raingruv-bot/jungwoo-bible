/* 정우의 성경 — js/search.js : 검색: 낱말 검색, 검색 기호, 장절 바로 가기, 최근 검색, 찾은 낱말 표시
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 검색 ───── */
const L="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",V="ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ",T=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
// 자모 변환 값은 한 번 만들면 기억해 다시 써요(2026-12-17): 글자 하나씩(JAMO_CH), 검색어(JAMO_Q). 본문은 색인의 x.j에 남아요
const JAMO_CH=new Map(),JAMO_Q=new Map();
const jamo=s=>s.replace(/[가-힣]/g,ch=>{let j=JAMO_CH.get(ch);if(j===undefined){const n=ch.charCodeAt(0)-44032;j=L[n/588|0]+V[(n%588)/28|0]+T[n%28];JAMO_CH.set(ch,j)}return j});
const jamoQ=w=>{let j=JAMO_Q.get(w);if(j===undefined){j=jamo(w);JAMO_Q.set(w,j)}return j};
/* 낱말 경계(2026-12-17): normS = 띄어쓰기(낱말 사이 한 칸)는 남긴 모양, norm = 띄어쓰기까지 다 지운 모양.
   대시·하이픈·빗금(— – - /)은 낱말 사이로 봐요(him—and, burnt-offering) */
/* 개역개정 낱말 → 이 앱 본문(개역한글) 낱말(2026-12-17). 낱말 첫머리에서만 바꿔요("중하나 병이"의 '나병'은 그대로).
   검색어를 이렇게 바꿔 찾으면 결과 위에 "이 앱 본문은 개역한글이라 '소경'으로 찾았어요"를 보여 줘요(krvSwaps) */
const KRV_PAIRS=[["나병환자","문둥병자"],["나병","문둥병"],["맹인","소경"],["가까웠","가까왔"],["삯꾼","삯군"],["올리브","감람"],["페르시아","바사"],["동정녀","처녀"]];
const KRV_RE=new RegExp("(^| )("+KRV_PAIRS.map(p=>p[0]).join("|")+")","g"),KRV_MAP=Object.fromEntries(KRV_PAIRS);
const krvSwaps=q=>{const s=q.toLowerCase().replace(/[^0-9a-z가-힣\s]/g,"").replace(/\s+/g," ").trim(),out=[];for(const m of s.matchAll(KRV_RE))out.includes(KRV_MAP[m[2]])||out.push(KRV_MAP[m[2]]);return out};
/* 다른 역본(2026-12-30): 악센트는 떼고(gracia·Dios = Diós), 프랑스어 l'Éternel은 낱말 둘로(l + éternel), 일본어는 가나·한자를 그대로 */
const plainLatin=s=>/[à-ÿœ]/.test(s)?s.replace(/œ/g,"oe").replace(/[à-ÿ]/g,c=>c.normalize("NFD")[0]):s;
function normS(s){
  return plainLatin(s.toLowerCase()).replace(/(^|[^a-z0-9])([cdjlmnst]|qu|jusqu|lorsqu|puisqu)['’](?=[a-z])/g,"$1$2 ").replace(/[\-—–―\/…]/g," ").replace(/[^0-9a-z가-힣々぀-ヿ㐀-鿿\s]/g,"").replace(/\s+/g," ").trim()
    .replace(KRV_RE,(m,sp,w)=>sp+KRV_MAP[w])
    .replaceAll("세째","셋째").replaceAll("네째","넷째").replaceAll("하느님","하나님").replaceAll("사다리","사닥다리").replaceAll("침례","세례")
    .replace(/([가-힣])([찌찐찜])/g,(m,a,z)=>(a.charCodeAt(0)-44032)%28===8?a+{찌:"지",찐:"진",찜:"짐"}[z]:m);   // 할찌라 → 할지라
}
const norm=s=>normS(s).replaceAll(" ","");
/* 영어에서 다른 낱말과 함께 쓰면 조건에서 빼는 흔한 낱말(2026-12-17). 이것만 쓰면 그대로 찾아요 */
const EN_STOP=new Set("the a an and or of to in on at for by with from as is was be are were it its that this he his him they them their unto".split(" "));
const stem=w=>{const s=w.replace(/(에게서|에게|에서|으로|은|는|이|가|을|를|의|에|로|와|과|도|만)$/,"");return s.length>=2?s:w};
const index={};
function nearly(text,pat){   // 글자(자모) 하나가 틀려도 찾기
  const m=pat.length;let prev=new Array(m+1);for(let i=0;i<=m;i++)prev[i]=i;
  for(const ch of text){
    let diag=0;
    for(let i=1;i<=m;i++){const up=prev[i],v=Math.min(diag+(pat[i-1]===ch?0:1),up+1,prev[i-1]+1);diag=up;prev[i]=v}
    if(prev[m]<=1)return true;
  }
  return false;
}
// 낱말 첫머리 2글자 모음(한 번만 만들어 둬요) → 자모 하나 차이인 것 중 가장 많이 나오는 낱말
let VOCAB2=null,VOCAB2V="";
function suggest2(w,ver){
  if(!VOCAB2||VOCAB2V!==ver){VOCAB2V=ver;VOCAB2=new Map();for(const x of index[ver]||[])for(const t of x.s.split(" "))if(t.length>=2&&/^[가-힣]{2}/.test(t)){const k=t.slice(0,2);VOCAB2.set(k,(VOCAB2.get(k)||0)+1)}}
  const j=jamoQ(w),dist=(a,b)=>{let prev=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const cur=[i];for(let k=1;k<=b.length;k++)cur[k]=Math.min(prev[k]+1,cur[k-1]+1,prev[k-1]+(a[i-1]===b[k-1]?0:1));prev=cur}return prev[b.length]};
  let best=null,bn=0;
  for(const [k,n] of VOCAB2)if(n>bn&&k!==w&&Math.abs(jamoQ(k).length-j.length)<=1&&dist(jamoQ(k),j)<=1){best=k;bn=n}
  return best;
}
// 영어 낱말 오타(2026-12-20, beleive·shepard): 본문에 나오는 낱말 중 글자 차이가 가장 적고(앞뒤 바뀜도 1로), 같으면 많이 나오는 것.
// 6글자까지는 1글자 차이, 7글자부터는 2글자 차이까지
const VOCABS={};   // 역본마다
function suggestEn(w,ver){
  let VOCAB_EN=VOCABS[ver];
  if(!VOCAB_EN){VOCAB_EN=VOCABS[ver]=new Map();for(const x of index[ver]||[])for(const t of x.s.split(" "))if(/^[a-z]{3,}$/.test(t))VOCAB_EN.set(t,(VOCAB_EN.get(t)||0)+1)}
  if(VOCAB_EN.has(w))return null;
  const osa=(a,b)=>{const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let k=1;k<=b.length;k++)d[i][k]=i?Math.min(d[i-1][k]+1,d[i][k-1]+1,d[i-1][k-1]+(a[i-1]===b[k-1]?0:1),i>1&&k>1&&a[i-1]===b[k-2]&&a[i-2]===b[k-1]?d[i-2][k-2]+1:Infinity):k}return d[a.length][b.length]};
  // 차이가 같으면 앞글자가 더 많이 같은 낱말(오타는 대개 뒤쪽: shepard → shepherd, heard 아님) → 그다음 많이 나오는 낱말
  const lim=w.length>=7?2:1,pre=k=>{let i=0;while(i<3&&i<k.length&&k[i]===w[i])i++;return i};   // 앞 3글자까지만 봐요(grase → grass보다 많이 나오는 grace)
  let best=null,bd=lim+1,bp=-1,bn=0;
  for(const [k,n] of VOCAB_EN){
    if(Math.abs(k.length-w.length)>lim)continue;
    const d=osa(w,k);if(d>bd)continue;const p=pre(k);
    if(d<bd||p>bp||(p===bp&&n>bn)){best=k;bd=d;bp=p;bn=n}
  }
  return bd<=lim?best:null;
}
/* 검색 기호(2026-12-17): -빼기, +꼭(정확히), "따옴표"(붙은 그대로), / 또는(| · OR도 돼요).
   "하나님의 영 - 영광" → 보통 단어 [하나님의, 영] + 빼기 [영광]. 기호 앞뒤 띄어쓰기는 있어도 없어도 돼요 */
const SEARCH_OPS=/["“”|/+]|(^|\s)-|\s(OR|AND)\s/i;   // AND·and는 '모두'(그냥 띄어 쓴 것과 같아요), or도 '또는'(2026-12-17)
function parseQuery(q){
  const r={plain:[],must:[],not:[],any:[]};
  const rest=q.replace(/[“”]/g,'"').replace(/(^|\s)([+-]?)\s*"([^"]+)"/g,(m,sp,op,ph)=>{(op==="-"?r.not:r.must).push(ph);return " "});
  const toks=rest.replace(/\//g,"|").split(/\s+/).filter(Boolean),items=[];   // / 도 '또는'(폰 자판에서 | 찾기 어려워서)
  for(let i=0;i<toks.length;i++){
    let t=toks[i];
    const mid=i>0&&i<toks.length-1;   // 낱말 사이에 있을 때만 기호로 봐요("and"·"or" 하나만 쓰면 그 낱말을 찾아요)
    if(t==="|"||t==="OR"||(t==="or"&&mid)){items.push({or:true});continue}
    if(/^and$/i.test(t)&&mid)continue;
    if((t==="-"||t==="+")&&i+1<toks.length)t+=toks[++i];
    if(t[0]==="-"&&t.length>1){r.not.push(t.slice(1));continue}
    if(t[0]==="+"&&t.length>1){r.must.push(t.slice(1));continue}
    if(t.includes("|")){items.push({alts:t.split("|").filter(Boolean)});continue}
    if(t!=="-"&&t!=="+")items.push({w:t});
  }
  const out=[];
  for(let k=0;k<items.length;k++){
    const it=items[k];
    if(!it.or){out.push(it);continue}
    const prev=out.pop(),next=items[k+1];
    if(prev&&next&&!next.or){k++;out.push({alts:[...(prev.alts||[prev.w]),...(next.alts||[next.w])]})}else if(prev)out.push(prev);
  }
  out.forEach(it=>it.alts?r.any.push(it.alts):r.plain.push(it.w));
  return r;
}
/* fuzzy=false면 정확히 맞는 것만 찾아요(글자를 치는 동안). 꼭 맞는 게 적어 비슷한 구절을 찾아야 하면 needFuzzy:true */
function find(lang,q,fuzzy=true){
  const idx=index[lang]||=data[lang].flatMap((book,b)=>book.flatMap((ch,c)=>ch.map((t,v)=>{const s=normS(t);return {b,c,v,t,s:" "+s+" ",n:s.replaceAll(" ","")}})));
  const [a,z]={all:[0,66],old:[0,39],new:[39,66],book:[st.b,st.b+1]}[scope];
  // 영어는 낱말 첫머리부터 맞아야 해요(grace → graces·gracious ○, disgrace ×). 한글은 띄어쓰기를 지운 본문에서(조사가 붙어도, 띄어쓰기가 틀려도)
  const en=verClass(lang)==="en",ja=langOf(lang)==="ja",nt=en?normS:norm,has=en?(x,w)=>x.s.includes(" "+w):(x,w)=>x.n.includes(w);
  const pq=parseQuery(q),must=pq.must.map(nt).filter(Boolean),not=pq.not.map(nt).filter(Boolean),any=pq.any.map(g=>g.map(nt).filter(Boolean)).filter(g=>g.length);
  const pool=idx.filter(x=>x.b>=a&&x.b<z&&x.t&&must.every(w=>has(x,w))&&!not.some(w=>has(x,w))&&any.every(g=>g.some(w=>has(x,w))));
  const marks=[...must,...any.flat()];
  let words=pq.plain.map(nt).filter(Boolean);
  if(langOf(lang)==="en"){const rest=words.filter(w=>!EN_STOP.has(w));if(rest.length<words.length&&(rest.length||must.length||any.length))words=rest}   // the·a·and… 는 다른 낱말과 함께면 빼요
  if(!words.length)return {hits:must.length||any.length?pool.map(x=>({...x,level:0})):[],words:marks};   // 기호로만 찾으면(+믿음, 목자|양) 조건에 맞는 절 전부
  const joined=words.join(""),stems=langOf(lang)==="ko"?words.map(stem):words;
  const seen=new Set(),hits=[];
  const add=(x,level)=>{if(!seen.has(x)){seen.add(x);hits.push({...x,level})}};
  if(en)for(const x of pool){if(words.every(w=>has(x,w)))add(x,0)}
  else{   // 한글: 한 낱말(어절) 안에서 맞은 절 먼저 → 낱말 사이를 넘어 맞은 절("나병" → "중하나 병이")은 뒤에
    for(const x of pool)if(!ja&&words.every(w=>x.s.includes(" "+w)))add(x,0);   // 낱말 첫머리부터 맞는 절 먼저("나라" → "나라가" ○, "드러나라"는 뒤로)
    for(const x of pool)if(words.every(w=>x.s.includes(w)))add(x,ja?0:.5);
    for(const x of pool)if(stems.every(w=>x.s.includes(w)))add(x,1);
    for(const x of pool)if(words.every(w=>x.n.includes(w))||x.n.includes(joined))add(x,1.5);
    for(const x of pool)if(stems.every(w=>x.n.includes(w)))add(x,1.6);
  }
  // 여러 단어로 찾으면(2026-12-17): 단어들이 입력한 순서대로 가까이 붙은 절부터.
  // "하나님 나라" → 붙은 절, "하나님의 나라"(한두 글자 사이) → 조금 떨어진 절 → 멀리·순서가 다른 절. 같은 거리면 성경 순서
  if(words.length>1){
    const gapOf=(n,ws)=>{   // 띄어쓰기를 뺀 본문에서, 단어들 사이에 낀 글자 수가 가장 적은 경우(순서대로 없으면 아주 멀리)
      let best=Infinity;
      for(let i=n.indexOf(ws[0]);i>=0&&best>0;i=n.indexOf(ws[0],i+1)){
        let pos=i+ws[0].length,gap=0;
        for(const w of ws.slice(1)){const j=n.indexOf(w,pos);if(j<0){gap=Infinity;break}gap+=n.slice(pos,j)==="의"?.5:j-pos;pos=j+w.length}   // "하나님의 나라"처럼 '의'로 이어지면 거의 붙은 것으로
        best=Math.min(best,gap);
      }
      return Math.min(best,12);   // 12글자 넘게 떨어지면 다 같은 '먼' 절로 쳐요
    };
    const rank=new Map(hits.map(h=>[h,gapOf(h.n,h.level?stems:words)]));
    hits.sort((p,q)=>p.level-q.level||rank.get(p)-rank.get(q));
  }
  if(hits.length<5&&!fuzzy)return {hits,words:[...new Set([...words,...stems,...marks])],needFuzzy:true};
  if(hits.length<5){   // 비슷한 구절(2026-12-17): 모든 단어가 정확히 또는 비슷하게(글자 하나 틀림) 들어간 절만,
    // 글자 하나만 틀린 말이면 검색어 앞쪽 반이나 뒤쪽 반은 꼭 그대로 들어 있어요 → 그런 절만 nearly로 자세히 봐요(빠르게)
    const pats=stems.map(w=>{const j=jamoQ(w),k=en?w:j,h=k.length>>1;return {w,j,a:k.slice(0,h),b:k.slice(h)}}),scored=[];   // 정확히 맞은 단어가 많은 절 → 긴 단어가 맞은 절 → 성경 순서
    for(const x of pool){
      if(seen.has(x))continue;
      let exact=0,score=0,ok=true;
      for(const p of pats){
        if(has(x,p.w)){exact++;score+=p.j.length}
        else if((en||ja?p.w.length>=5:p.w.length>=3)&&p.j.length<=40&&(en?(x.s.includes(p.a)||x.s.includes(p.b))&&x.s.split(" ").some(t=>t&&nearly(t.slice(0,p.w.length+1),p.w)):((x.j||=jamo(x.n)).includes(p.a)||x.j.includes(p.b))&&nearly(x.j,p.j)))score+=p.j.length/2;   // 영어는 낱말 첫머리에서만 비슷하게
        else{ok=false;break}   // 한 단어라도 없으면 빼요
      }
      if(ok)scored.push([x,exact,score]);
    }
    scored.sort((p,q)=>q[1]-p[1]||q[2]-p[2]).slice(0,200).forEach(([x])=>add(x,2));   // 한글 2글자 낱말("나는", "빛과")은 오타 허용 안 해요
  }
  // 그래도 0개면(2026-12-17): 낱말이 가장 많이 맞는 절부터(절반 이상, 두 낱말 이상 맞은 절만). "하나님이 세상을 이렇게 사랑하사" → 요 3:16
  if(!hits.length&&words.length>1){
    const ws=words.map((w,i)=>[w,stems[i]]),need=Math.max(2,Math.ceil(words.length/2)),scored=[];
    for(const x of pool){
      let cnt=0,len=0;
      for(const [w,st2] of ws)if(has(x,w)||has(x,st2)){cnt++;len+=st2.length}
      if(cnt>=need)scored.push([x,cnt,len]);
    }
    scored.sort((p,q)=>q[1]-p[1]||q[2]-p[2]).slice(0,100).forEach(([x])=>add(x,3));
  }
  // 2글자 한글 낱말 하나로 찾았는데 없으면(목짜·사량) 본문에 많이 나오는 비슷한 2글자 낱말을 권해요(2026-12-17)
  // 2026-12-20: 낱말 사이를 넘어 엉뚱하게 잡힌 절(level 1.5·1.6)뿐이어도("은헤" → "…은 헤…") 안내해요
  const one=words.length===1&&!must.length&&!any.length;
  const suggest=one&&!en&&!hits.some(h=>h.level<1.5)&&words[0].length===2&&/^[가-힣]+$/.test(words[0])?suggest2(words[0],lang)
    // 영어(2026-12-20): 정확히 맞는 절이 없고 비슷한 구절(level 2)뿐이거나 없으면 "혹시 believe를 찾으셨나요?"
    :one&&en&&!hits.some(h=>h.level<2)&&/^[a-z]{4,}$/.test(words[0])?suggestEn(words[0],lang):null;
  return {hits,words:[...new Set([...words,...stems,...marks])],suggest};
}
function highlighted(text,words){
  const out=document.createDocumentFragment();
  const LAT={a:"[aà-å]",c:"[cç]",e:"[eè-ë]",i:"[iì-ï]",n:"[nñ]",o:"[oò-ö]",u:"[uù-ü]"};   // 악센트가 붙은 글자도 같이
  const esc=w=>(/^[a-z0-9]/i.test(w)?"(?<![a-zà-ÿ0-9]|[a-z0-9][a-tv-z0-9]['’])":"")+[...w].map(ch=>ch===" "?"[^a-z0-9]+":LAT[ch]||ch.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("[\\s'’]*");   // 영어는 낱말 첫머리부터만 칠해요
  const re=words.length&&new RegExp("("+words.sort((a,b)=>b.length-a.length).map(esc).join("|")+")","i");
  (re?text.split(re):[text]).forEach((part,i)=>out.append(i%2?el("mark",{textContent:part}):part));
  return out;
}
function openSearch(){
  const s=$("#search");s.hidden=false;
  if(s.firstChild){return}
  const input=el("input",{type:"search",id:"q",value:query,placeholder:"예: 목자, 사랑 하나님, grace",enterKeyHint:"search"});
  input.setAttribute("aria-label","성경 검색");
  const seg=el("div",{className:"seg"}),out=el("div",{id:"results"});
  [["all","전체"],["old","구약"],["new","신약"],["book","지금 책"]].forEach(([k,t])=>seg.append(el("button",{textContent:t,className:scope===k?"on":"",onclick:e=>{scope=k;shown=40;[...seg.children].forEach(x=>x.classList.toggle("on",x===e.currentTarget));run()}})));
  const close=xBox(()=>{s.hidden=true;s.textContent="";if(backTo==="search")hideBack()},"검색 닫기");
  s.append(el("div",{className:"wrap"},el("div",{className:"row",style:"padding-top:10px"},input,close),el("div",{className:"row",style:"margin-top:8px"},seg),out));
  let timer,slow;input.oninput=()=>{clearTimeout(timer);clearTimeout(slow);
    timer=setTimeout(()=>{query=input.value;shown=40;run(false)},350);   // 치는 동안(0.35초 멈춤): 정확히 맞는 것만
    slow=setTimeout(()=>{if(fuzzyWait&&query===input.value)run()},1000)};   // 1초 넘게 멈추면 비슷한 구절까지
  input.onkeydown=e=>{if(e.key==="Enter"){clearTimeout(timer);clearTimeout(slow);query=input.value;addRecent(query);run();input.blur()}};
  input.focus();run();
}
/* 최근 검색 5개(2026-12-17): 폰에 저장(localStorage "recentQ"). Enter를 누르거나 결과를 눌러 본문으로 갈 때 기억해요 */
const recentQ=()=>{try{const a=JSON.parse(localStorage.getItem("recentQ")||"[]");return Array.isArray(a)?a:[]}catch{return []}};
const saveRecent=a=>{try{localStorage.setItem("recentQ",JSON.stringify(a.slice(0,5)))}catch{}};
function addRecent(q){q=(q||"").trim();if(q)saveRecent([q,...recentQ().filter(x=>x!==q)])}
function recentBox(){
  const rq=recentQ();if(!rq.length)return "";
  const redo=()=>{if(!query.trim())run()};
  return el("div",{className:"recent-q"},
    el("div",{className:"rq-head"},el("b",{textContent:"최근 검색"}),el("button",{className:"rq-clear",type:"button",textContent:"모두 지우기",onclick:()=>{saveRecent([]);redo()}})),
    el("div",{className:"rq-list"},...rq.map(q=>{
      const x=el("button",{className:"rq-x",type:"button",textContent:"×",onclick:()=>{saveRecent(recentQ().filter(y=>y!==q));redo()}});x.setAttribute("aria-label",q+" 지우기");
      return el("span",{className:"rq"},el("button",{className:"rq-go",type:"button",textContent:q,onclick:()=>{const i=$("#q");if(i)i.value=q;query=q;shown=40;run()}}),x)})));
}
/* 본문에서 찾은 낱말 연한 형광 표시(2026-12-17): 검색 결과를 눌러 가면 켜지고, [성경 계속 읽기]·검색 닫기(hideBack)로 꺼져요 */
let findMarks=null;   // {lang, words}
function paintFindMarks(){
  if(!findMarks||tab!=="read")return;
  for(const p of $$(`#main .v p[data-ver="${findMarks.lang}"]`)){
    if(p.childNodes.length!==1||p.firstChild.nodeType!==3)continue;
    const f=highlighted(p.textContent,[...findMarks.words]);
    f.querySelectorAll("mark").forEach(m=>m.className="find-mark");
    if(f.querySelector("mark")){p.textContent="";p.append(f)}
  }
}
function clearFindMarks(){findMarks=null;$$("#main mark.find-mark").forEach(m=>{const p=m.parentNode;m.replaceWith(m.textContent);p.normalize()})}
/* 검색창이 비어 있을 때 보여 주는 사용 설명서(2026-12-17). 예시를 누르면 바로 그 검색어로 찾아요 */
function searchHelp(){
  const ex=t=>{const b=el("button",{className:"sh-ex",type:"button",textContent:t,onclick:()=>{const i=$("#q");if(i)i.value=t;query=t;shown=40;run()}});return b};
  const item=(title,desc,...exs)=>el("div",{className:"sh-item"},el("b",{textContent:title}),el("p",{textContent:desc}),exs.length?el("div",{className:"sh-exs"},...exs.map(ex)):"");
  return el("div",{className:"search-help"},
    el("h3",{textContent:"검색 사용법"}),
    item("기본","단어를 띄어 쓰면 모든 단어가 들어간 구절을 찾아요. 띄어쓰기가 틀려도 찾고, 3글자 이상 낱말은 글자 하나가 달라도 비슷한 구절을 찾아 줘요. 2글자 낱말이나 영어 낱말이 틀리면 '혹시 ○○를 찾으셨나요?'로 알려 줘요(은헤 → 은혜, beleive → believe). 단어 사이에 AND를 써도 같아요.","사랑 하나님","목자","사랑 AND 믿음"),
    item("- 빼기","단어 앞에 -를 붙이면 그 단어가 들어간 구절은 빼요. 예를 들어 '영'으로 찾으면 '영광'이 든 구절도 함께 나오는데, 그럴 때 쓰면 좋아요.","하나님의 영 -영광"),
    item("+ 꼭","단어 앞에 +를 붙이면 그 단어가 꼭, 정확히 들어간 구절만 보여 줘요.","사랑 +믿음"),
    item('" " 그대로','따옴표로 묶으면 그 말이 띄어쓰기만 빼고 그대로 붙어 있는 구절만 찾아요.','"하나님의 나라"'),
    item("/ 또는","단어 사이에 /(또는 OR·or)를 넣으면 둘 중 하나라도 들어간 구절을 찾아요.","형제 / 자매","기쁨 / 즐거움 -슬픔"),
    item("장·절 바로 가기","책 이름(줄임말도 돼요)과 장·절을 쓰면 그 구절 본문을 바로 보여 줘요. 범위는 - 또는 ~, 여러 구절은 쉼표(,)나 세미콜론(;)으로 이어 써요. 누르면 첫 절로 가고 끝 절까지 테두리를 쳐 줘요. 책 이름만 쓰면 그 책 1장으로 가는 버튼이 나오고, 한 장짜리 책(유다서 등)은 숫자 하나가 절이에요.","요 3:16","요 3:16-18","롬 8:28,31","요 3:16; 롬 8:28","시 23","Jn 3:16","창세기","유다서 3"),
    item("★ 별명","'별' 탭에 있는 말씀 별명으로도 찾아요. 이름의 일부만 써도 돼요.","믿음장","사랑장","주기도문","산상수훈","참회시"),
    item("영어로 찾기","영어로 쓰면 화면에 켜 둔 영어 역본에서(안 켰으면 받아 둔 영어 역본에서) 찾아요. 한글과 영어를 섞으면 따로따로 찾아요. 일본어·스페인어·프랑스어도 그 역본을 켜 두면 찾아요.","grace","사랑 love"),
    el("p",{className:"note",textContent:"위의 [전체·구약·신약·지금 책] 버튼으로 찾을 범위를 고를 수 있어요."}));
}
// 폰 키보드 높이(화면 아래를 덮은 만큼)를 --kb로(2026-12-17). 키보드가 화면을 줄이지 않고 위에 덮는 폰에서 필요해요
if(window.visualViewport){
  // --kb = 키보드가 덮은 높이, --vvh = 키보드 위로 보이는 높이. 검색 결과 아래 여백, 메모 창 위치·높이에 써요
  const kb=()=>{const v=visualViewport,r=document.documentElement.style,h=Math.max(0,Math.round(innerHeight-v.height-v.offsetTop));
    r.setProperty("--kb",h+"px");r.setProperty("--vvh",Math.round(v.height)+"px");requestAnimationFrame(positionMemoFocus)};
  visualViewport.addEventListener("resize",kb);visualViewport.addEventListener("scroll",kb);
}
/* 별명 검색(2026-12-18): '별' 탭 목록(data/stars.json)의 이름으로 찾기. "믿음장", "사랑장", "주기도문", "참회시" 등
   별 61개 + '성서 속의 7' 묶음 이름·말씀 이름. 띄어쓰기·따옴표·줄표는 빼고, 이름 안에 들어 있으면 찾아요(2글자 이상) */
let nickList=null,nickLoading=null;
const loadNicks=()=>nickList?Promise.resolve(nickList):nickLoading||=fetch(`./data/stars.json?v=${APP_VERSION}`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{
    const L=[];
    (j.stars||[]).forEach(s=>L.push({name:s.name.replace(/[‘’]/g,""),sub:s.refText,ref:s}));
    (j.sevens?.groups||[]).forEach(g=>(g.items||[]).forEach(it=>it.ref&&L.push({name:it.title,sub:it.refText,group:g.title,ref:it.ref})));
    return nickList=L}).catch(()=>{nickLoading=null;return []});   // 못 받아도 낱말 검색은 그대로
const nickKey=t=>t.replace(/[\s‘’'"“”\-–—·,.?!]/g,"").toLowerCase();
function findNicks(q){
  const k=nickKey(q);if(k.length<2||!nickList||SEARCH_OPS.test(q))return [];
  return nickList.filter(n=>nickKey(n.name).includes(k)||(n.group&&nickKey(n.group).includes(k)));
}
function nickButton(n){
  const r=n.ref,b=KO.indexOf(r.book);if(b<0)return "";
  const c=r.chapterStart-1,v=r.verseStart?r.verseStart-1:undefined;
  const marks=v===undefined?null:r.chapterEnd===r.chapterStart?[[v,(r.verseEnd||r.verseStart)-1]]:[[v,v]];
  return el("button",{className:"hit jump nick",onclick:async()=>{$("#search").hidden=true;showBack("search");addRecent(query);await go(b,c,v,marks)}},
    el("b",{textContent:"★ "+n.name}),el("small",{className:"jref",textContent:n.sub+(n.group?" · "+n.group:"")}));
}
// 어느 역본에서 찾나(2026-12-30): 한글 = 켜 둔 한글 역본(koVer), 가나·한자 = 口語訳, 알파벳 = 화면에 켜 둔 역본(없으면 받아 둔 것 중 첫째, 그것도 없으면 BSB 받기 안내)
const LATIN=/[a-zà-ÿœ]/i,KANA=/[぀-ヿ㐀-鿿]/;
const verReady=id=>verOnly(id)&&verGot.has(id)||langs().includes(id);
function qVers(q){
  if(/[가-힣ㄱ-ㅎ]/.test(q))return [koVer()];
  if(KANA.test(q))return ["ja"];
  if(!LATIN.test(q))return [koVer()];
  const on=langs().filter(l=>verClass(l)==="en"),got=VERS.find(v=>verClass(v.id)==="en"&&verGot.has(v.id));
  return on.length?on:[got?got.id:"en"];
}
function needVer(id){   // 아직 안 받은 역본: [받기] 버튼
  const b=el("button",{className:"sh-ex",type:"button",textContent:`${VER[id].chip} 받기 (${VER[id].mb}MB)`,onclick:async()=>{b.disabled=true;b.textContent="받는 중…";
    if(await verGet(id))run();else if(b.isConnected){b.disabled=false;b.textContent="다시 시도"}}});
  return el("div",{},el("p",{className:"note",textContent:`이 글자로 찾으려면 ${VER[id].name}을(를) 먼저 받아야 해요. 한 번만 받으면 돼요.`}),el("div",{className:"sh-exs"},b));
}
let runId=0,fuzzyWait=false;   // fuzzyWait: 빠른 검색에서 비슷한 구절 찾기를 미뤄 둔 상태
async function run(fuzzy=true){
  const out=$("#results");if(!out)return;
  const q=query.trim(),mine=++runId;out.textContent="";fuzzyWait=false;
  if(!q){out.append(recentBox(),searchHelp());return}   // 최근 검색이 사용법 위에
  out.append(el("p",{className:"note",textContent:"찾는 중…"}));
  // 장절 바로 가기(2026-12-17): "요 3:16", "요한복음 3장 16절", "시 23", "John 3:16" → 맨 위에 '바로 가기' 하나만
  // 범위(16-18, 16~18)·여러 구절(28,31 / ;)도 알아들어요. 같은 장끼리 한 칸에 본문을 모두 보여 주고, 장이 다르면 칸을 따로
  // "요1"·"요 1"(2·3도)은 요한복음 1장도, 요한일서 1장도 될 수 있어서 바로 가기를 둘 다(2026-12-18). 붙여 쓰면 요한일서, 띄어 쓰면 요한복음이 위
  const yo=q.match(/^요(\s*)([123])$/),refs=yo?(()=>{const n=+yo[2],jn={b:42,c:n-1,v:null},ep={b:60+n,c:0,v:null};return yo[1]?[jn,ep]:[ep,jn]})():parseRefs(q);
  if(refs?.err){out.textContent="";out.append(el("p",{className:"note",textContent:refs.err+" 장·절을 다시 확인해 주세요."}));return}
  if(refs){
    const key=plainLatin(q.toLowerCase().replace(/[\d\s:.,;~\-]+$/,"").replace(/\s/g,"")),ask=qVers(q).length>1&&langs().find(l=>BOOK_NAMES[langOf(l)]?.some(n=>plainLatin(n.toLowerCase().replace(/\s/g,""))===key))||qVers(q)[0],lang=verReady(ask)?ask:st.ver,koT=langOf(ask)==="ko",other=koT?"en":ask;   // 본문은 볼 수 있는 역본으로, 이름은 쓴 글자대로
    // 바로 가기는 그 책만 받아요(66권을 다 받지 않아도 돼요, 2026-12-18)
    try{await books(lang,refs.map(r=>r.b))}catch{out.textContent="본문을 불러오지 못했어요. 다시 검색해 주세요.";return}
    if(mine!==runId)return;
    out.textContent="";
    const groups=[];
    for(const r of refs){const g=groups[groups.length-1];if(g&&!g.cross&&r.c2===undefined&&r.v!==null&&g.b===r.b&&g.c===r.c&&g.items[0].v!==null)g.items.push(r);else groups.push({b:r.b,c:r.c,cross:r.c2!==undefined,items:[r]})}
    const span=(a,z)=>a===z?`${a+1}`:`${a+1}-${z+1}`;
    groups.forEach((g,gi)=>{
      const {b,c}=g,first=g.items[0],whole=first.v===null;
      let ko,en;
      if(whole){const z=first.cEnd;ko=`${KO[b]} ${c+1}${z?"-"+(z+1):""}${unit(b)}`;en=`${bookOf(other,b)} ${c+1}${z?"–"+(z+1):""}`}
      else if(g.cross){ko=`${KO[b]} ${c+1}${unit(b)} ${first.v+1}절 - ${first.c2+1}${unit(b)} ${first.v2+1}절`;en=`${bookOf(other,b)} ${c+1}:${first.v+1}–${first.c2+1}:${first.v2+1}`}
      else{const vs=g.items.map(r=>span(r.v,r.v2)).join(", ");ko=`${KO[b]} ${c+1}${unit(b)} ${vs}절`;en=`${bookOf(other,b)} ${c+1}:${vs}`}
      // 보여 줄 절(최대 40절). 장을 넘는 범위는 첫 장의 그 절부터 장 끝까지
      const lines=[];
      if(!whole){
        const list=g.cross?Array.from({length:Math.max(0,vmaxOf(b,c)-first.v)},(_,i)=>first.v+i):g.items.flatMap(r=>Array.from({length:r.v2-r.v+1},(_,i)=>r.v+i));
        for(const vv of list.slice(0,40)){const t=data[lang]?.[b]?.[c]?.[vv];if(t)lines.push(el("span",{className:"jv"},el("i",{textContent:vv+1}),t))}
        if(g.cross)lines.push(el("span",{className:"jv more",textContent:`… ${first.c2+1}${unit(b)} ${first.v2+1}절까지는 본문에서 이어 읽어요`}));
        else if(list.length>40)lines.push(el("span",{className:"jv more",textContent:`… 외 ${list.length-40}절`}));
      }
      if(whole&&first.cEnd)lines.push(el("span",{className:"jv more",textContent:`${c+1}${unit(b)}으로 가요. ${first.cEnd+1}${unit(b)}까지는 '다음 장으로'를 눌러 이어 읽어요`}));
      const marks=whole?null:g.cross?[[first.v,first.v]]:g.items.map(r=>[r.v,r.v2]);
      out.append(el("button",{className:"hit jump",onclick:async()=>{
          verShow(lang);
          $("#search").hidden=true;showBack("search");await go(b,c,whole?undefined:first.v,marks)}},
        el("b",{textContent:(gi&&!yo?"":"바로 가기 → ")+(koT?ko:en)}),el("small",{className:"jref",textContent:koT?en:ko}),...lines));
    });
    return;
  }
  // 한글과 영어를 섞어 쓰면("사랑 love") 두 언어를 따로 찾아요
  const ws=q.split(/\s+/),koQ=ws.filter(w=>/[가-힣ㄱ-ㅎ]/.test(w)).join(" "),enQ=ws.filter(w=>LATIN.test(w)&&!/[가-힣]/.test(w)).join(" ");
  const ops=SEARCH_OPS.test(q);   // 기호를 쓰면 언어를 나누지 않고, 한글이 있으면 한글 성경에서
  const all=!ops&&koQ&&enQ?[[koVer(),koQ],...qVers(enQ).map(l=>[l,enQ])]:qVers(q).map(l=>[l,q]);
  const groups=all.filter(([l])=>verReady(l)),lack=all.find(([l])=>!verReady(l))?.[0];
  try{await Promise.all([...groups.map(([l])=>bible(l)),loadNicks()])}catch{out.textContent="본문을 불러오지 못했어요. 다시 검색해 주세요.";return}
  await new Promise(r=>setTimeout(r,20));
  if(mine!==runId)return;
  out.textContent="";
  // 책 이름만 쓰면("창세기", "요한복음", "Genesis") 맨 위에 1장으로 가는 버튼(2026-12-17). 아래 낱말 검색 결과도 그대로 보여 줘요
  const ob=bookOnly(q);
  if(ob!==null){const ko=/[가-힣]/.test(q);
    out.append(el("button",{className:"hit jump",onclick:async()=>{const l=ko?koVer():qVers(q)[0];if(verReady(l))verShow(l);$("#search").hidden=true;showBack("search");await go(ob,0)}},
      el("b",{textContent:ko?`${KO[ob]} 1${unit(ob)}으로 가기 →`:`Go to ${bookOf(qVers(q)[0],ob)} 1 →`}),el("small",{className:"jref",textContent:ko?`${EN[ob]} 1`:`${KO[ob]} 1${unit(ob)}`})))}
  const nicks=ob===null?findNicks(q):[];   // 별명이 맞으면 맨 위에(아래 낱말 검색 결과도 그대로)
  if(nicks.length){out.append(el("p",{className:"note",textContent:`별명 ${nicks.length}개 · 누르면 그 말씀으로 가요.`}));nicks.slice(0,20).forEach(n=>out.append(nickButton(n)))}
  const top=ob!==null||nicks.length>0;   // 맨 위에 바로 가기가 있으면 비슷한 구절 찾기는 안 해요
  if(lack&&!(ob!==null||nicks.length))out.append(needVer(lack));
  for(const [lang,gq] of groups){
    const {hits,words,needFuzzy,suggest}=find(lang,gq,fuzzy&&!top);if(needFuzzy&&!top)fuzzyWait=true;   // 책 이름만 쓰면 비슷한 구절은 안 찾아요
    if(top&&!hits.length&&groups.length===1)continue;
    const sw=lang==="ko"?krvSwaps(gq):[];
    if(sw.length)out.append(el("p",{className:"note krv-note",textContent:`이 앱 본문은 개역한글이라 ${sw.map(w=>`'${w}'`).join(", ")}${(n=>n%28===0||n%28===8?"로":"으로")(sw[sw.length-1].slice(-1).charCodeAt(0)-44032)} 찾았어요.`}));   // 책 이름 버튼만 있으면 '찾은 구절이 없어요'는 안 써요
    const loose=hits.length&&hits[0].level>=2,some=hits.length&&hits[0].level>=3,head=all.length>1?(langOf(lang)==="ko"?`한글 성경 "${gq}" · `:`${VER[lang].chip} "${gq}" · `):"";
    out.append(el("p",{className:"note",textContent:head+(needFuzzy&&!hits.length?"비슷한 구절을 찾으려면 잠깐 기다리거나 검색(Enter)을 눌러 주세요.":!hits.length?(suggest?"찾은 구절이 없어요.":"찾은 구절이 없어요. 더 짧은 단어로 찾아보세요."):(some?"모든 낱말이 든 구절이 없어, 낱말이 많이 맞는 구절부터 보여드려요. ":loose?"꼭 맞는 구절이 없어 비슷한 구절을 보여드려요. ":"")+`${hits.length.toLocaleString()}개 · 누르면 본문으로 가요.`)}));
    if(ops){const p=parseQuery(gq),parts=[];   // 어떤 조건으로 찾았는지 한 줄로
      if(p.must.length)parts.push("꼭: "+p.must.join(", "));if(p.any.length)parts.push("또는: "+p.any.map(g=>g.join(" / ")).join(", "));if(p.not.length)parts.push("뺌: "+p.not.join(", "));
      if(parts.length)out.append(el("p",{className:"note search-cond",textContent:parts.join(" · ")}))}
    if(suggest){const t=suggest;out.append(el("div",{className:"sh-exs suggest"},el("span",{textContent:"혹시 "}),el("button",{className:"sh-ex",type:"button",textContent:t,onclick:()=>{const i=$("#q");if(i)i.value=t;query=t;shown=40;run()}}),el("span",{textContent:(/[가-힣]$/.test(t)?((t.charCodeAt(t.length-1)-44032)%28?"을":"를"):/(m|n|l|ng)$/.test(t)?"을":"를")+" 찾으셨나요?"})))}
    const box=el("div"),more=el("button",{textContent:"더 보기",style:"width:100%;margin-top:12px"});
    let n=0,list=hits;
    // 책별 개수 칩(2026-12-17): [전체 120] [시편 40] [요한복음 12] … 많은 책부터. 누르면 그 책 결과만
    const counts=new Map();hits.forEach(h=>counts.set(h.b,(counts.get(h.b)||0)+1));
    if(counts.size>1){
      const row=el("div",{className:"book-chips"});
      const chip=(b,label,k)=>el("button",{className:"bchip"+(b===null?" on":""),type:"button",onclick:e=>{
          [...row.children].forEach(c=>c.classList.toggle("on",c===e.currentTarget));
          list=b===null?hits:hits.filter(h=>h.b===b);box.textContent="";n=0;page(40)}},label,el("b",{textContent:k.toLocaleString()}));
      row.append(chip(null,"전체",hits.length));
      [...counts].sort((p,q)=>q[1]-p[1]||p[0]-q[0]).forEach(([b,k])=>row.append(chip(b,bookOf(lang,b),k)));
      out.append(row);
    }
    out.append(box);
    const page=to=>{
      for(const h of list.slice(n,to)){
        box.append(el("button",{className:"hit",onclick:async()=>{verShow(lang);$("#search").hidden=true;showBack("search");
            addRecent(query);findMarks={lang,words:[...words]};await go(h.b,h.c,h.v)}},
          el("b",{textContent:verRefText(lang,h.b,h.c,h.v)}),el("span",{},highlighted(h.t,words))));
      }
      n=Math.min(to,list.length);if(groups.length===1&&list===hits)shown=Math.max(40,n);
      more.remove();if(n<list.length)box.append(more);
    };
    more.onclick=()=>page(n+40);
    page(groups.length===1?shown:40);
  }
}
/* 장절 읽기: 책 이름(한글·영어, 줄임말 포함) + 장 [+ 절]. 맞는 장·절이 실제로 있을 때만 */
const BOOK_KEYS=new Map();
// 많이 쓰는 다른 줄임말(2026-12-17): 책 번호 = 0 창세기 … 65 요한계시록
const BOOK_ALIASES={0:"Gn,Ge",1:"Ex",2:"Lv,Le",3:"Nu,Nm",4:"Dt",5:"Jos,Jsh",6:"Jdg,Jg",7:"Rt,Ru",8:"1Sa",9:"2Sa",10:"1Ki",11:"2Ki",12:"1Ch",13:"2Ch",
  14:"Ezr",15:"Ne",16:"Es,Est",17:"Jb",18:"Psa,Psalm,Pss",19:"Pr,Prv",20:"Ec,Ecc",21:"Sng,SoS,Song of Songs",22:"Is",23:"Je",24:"La",25:"Eze,Ezk",
  26:"Dn",27:"Ho",28:"Jl",29:"Am",30:"Ob",31:"Jon,Jnh",32:"Mi",33:"Na",34:"Hab",35:"Zep",36:"Hg",37:"Zec",38:"Ml",
  39:"Mt,Mat,마태",40:"Mk,Mr,Mrk,마가",41:"Lk,Lu,누가",42:"Jn,Jhn,Joh,요한",43:"Ac",44:"Ro,Rm",45:"1Co",46:"2Co",47:"Ga",48:"Ep",49:"Php,Phl",50:"Cl",
  51:"1Th",52:"2Th",53:"1Ti",54:"2Ti",55:"Tit",56:"Phm",58:"Jm",59:"1Pe,1Pt",60:"2Pe,2Pt",
  61:"요일,요한1서,요1서,1요,1Jn,1Jo,I John",62:"요이,요한2서,요2서,2요,2Jn,2Jo,II John",63:"요삼,요한3서,요3서,3요,3Jn,3Jo,III John",64:"Jud,Jd",65:"Re,Rv,Revelations"};   // 마태·마가·누가·요한·1요·I John·Revelations(2026-12-17)
[KO,KO_ABBR,EN,EN_ABBR,...Object.values(BOOK_NAMES)].forEach(list=>list.forEach((n,b)=>{const k=n.replace(/\s/g,"").toLowerCase();for(const x of [k,plainLatin(k),k.replace(/^san(?=mateo|marcos|lucas|juan)/,"")])if(!BOOK_KEYS.has(x))BOOK_KEYS.set(x,b)}));
Object.entries(BOOK_ALIASES).forEach(([b,names])=>names.split(",").forEach(n=>{const k=n.replace(/\s/g,"").toLowerCase();if(!BOOK_KEYS.has(k))BOOK_KEYS.set(k,+b)}));
const BOOK_ONLY=new Map();
[KO,EN,...Object.values(BOOK_NAMES)].forEach(list=>list.forEach((n,b)=>{const k=n.replace(/\s/g,"").toLowerCase();for(const x of [k,plainLatin(k)])BOOK_ONLY.has(x)||BOOK_ONLY.set(x,b)}));
Object.entries(BOOK_ALIASES).forEach(([b,names])=>names.split(",").forEach(n=>{const k=n.replace(/\s/g,"").toLowerCase();if(/[가-힣]/.test(k)?k.length>=2:k.length>=4)BOOK_ONLY.has(k)||BOOK_ONLY.set(k,+b)}));
const bookOnly=q=>{const b=BOOK_ONLY.get(q.replace(/\s/g,"").toLowerCase());return b===undefined?null:b};
const vmaxOf=vCount;
/* 장절 여러 개·범위(2026-12-17): "요 3:16-18", "요 3:16~18", "요한복음 3장 16-18절", "롬 8:28,31", "요 3:16; 롬 8:28", "마 5:1-7:29".
   돌려주는 것: [{b,c,v,v2,c2}] — v가 null이면 장 전체, c2가 있으면 장을 넘는 범위. 하나라도 못 알아들으면 null(그러면 단어 검색) */
function parseRefs(q){
  const segs=q.trim().replace(/第?\s*(\d+)\s*[章篇]/g,"$1장 ").replace(/(\d)\s*節/g,"$1절").replace(/[～〜~–—－]/g,"-").replace(/；/g,";").replace(/，/g,",").replace(/[：︰]/g,":").replace(/．/g,".").split(";").map(x=>x.trim()).filter(Boolean);
  if(!segs.length)return null;
  const out=[];let book=null;
  for(const seg of segs){
    // 책 이름과 장절을 나눌 자리: 숫자가 시작하는 곳마다 "앞 = 책 이름, 뒤 = 장절 글자만"인지 봐요(요한1서·1 John처럼 이름에 숫자가 있어도 돼요)
    // (2026-12-17) 뒤쪽 자리부터 봐서 "요1 4:8"은 요한일서(요1)로 먼저 알아들어요. "요 3 16"의 "요 3"처럼 띄어 쓴 숫자로 끝나는 이름은 건너뛰어요
    let b=null,rest=null;
    for(let i=seg.length-1;i>=0;i--){
      if(!/\d/.test(seg[i])||(i&&/\d/.test(seg[i-1])))continue;
      const raw=seg.slice(0,i).trimEnd();if(/\s\d+$/.test(raw))continue;
      const name=raw.replace(/\s/g,"").toLowerCase(),r=seg.slice(i);
      if(!/^[\d\s:.,\-장편절]+$/.test(r))continue;
      const k=name?BOOK_KEYS.get(name):book;   // 책 이름이 없으면("; 17") 앞 책 그대로
      if(k===undefined||k===null)continue;
      b=k;rest=r;break;
    }
    if(b===null||!BIBLE_VN.ko[b])return null;
    book=b;
    if(!/[:.장편]/.test(rest))rest=rest.replace(/^\s*(\d+)\s+(\d+)/,"$1:$2");   // "창 1 1" → 1:1, "요 3 16-18" → 3:16-18
    const r=rest.replace(/\s*(장|편)\s*/g,":").replace(/절/g,"").replace(/\s+/g,"").replace(/\./g,":").replace(/:(?=[,\-]|$)/g,"");
    let ch=null;
    // 없는 장·절이면(2026-12-17) {err:"요한복음은 21장까지 있어요"}로 알려 줘요. 한 장짜리 책(오바댜·빌레몬서·요한이서·삼서·유다서)은 숫자 하나 = 절
    const nch=chCount(b),one=nch===1&&!/[장편]/.test(rest);
    const jo=w=>{const n=w.charCodeAt(w.length-1)-44032;return w+(n>=0&&n<11172&&n%28===0?"는":"은")};
    const chErr=()=>({err:`${jo(KO[b])} ${nch}${unit(b)}까지 있어요.`}),
      vErr=c=>({err:nch===1?`${jo(KO[b])} 1${unit(b)}뿐이고 ${vmaxOf(b,0)}절까지 있어요.`:`${KO[b]} ${jo(c+1+unit(b))} ${vmaxOf(b,c)}절까지 있어요.`});
    const okC=c=>c>=0&&c<nch,okV=(c,v)=>v>=0&&v<vmaxOf(b,c);
    if(one)ch=0;
    for(const item of r.split(",").filter(Boolean)){
      let m;
      if((m=item.match(/^(\d+):(\d+)-(\d+):(\d+)$/))){   // 장을 넘는 범위 5:1-7:29
        const c=+m[1]-1,v=+m[2]-1,c2=+m[3]-1,v2=+m[4]-1;
        if(!okC(c)||!okC(c2))return chErr();if(!okV(c,v))return vErr(c);if(!okV(c2,v2))return vErr(c2);
        if(c2<c||(c2===c&&v2<v)){out.push(c2===c?{b,c,v:v2,v2:v}:{b,c:c2,v:v2,c2:c,v2:v});ch=c;continue}   // 거꾸로 쓴 범위(7:29-5:1)는 바로잡아요(2026-12-20)
        out.push(c2===c?{b,c,v,v2}:{b,c,v,c2,v2});ch=c2;
      }else if((m=item.match(/^(\d+):(\d+)(?:-(\d+))?$/))){   // 장:절 또는 장:절-절
        const c=+m[1]-1,v=+m[2]-1,v2=m[3]?+m[3]-1:v;
        if(!okC(c))return chErr();if(!okV(c,v))return vErr(c);if(!okV(c,v2))return vErr(c);
        out.push(v2<v?{b,c,v:v2,v2:v}:{b,c,v,v2});ch=c;   // 거꾸로 쓴 범위(3:18-16)는 3:16-18로(2026-12-20)
      }else if((m=item.match(/^(\d+)(?:-(\d+))?$/))){   // 앞에 장이 나왔으면 절(31, 16-18), 아니면 장(시 23)
        if(ch!==null){const v=+m[1]-1,v2=m[2]?+m[2]-1:v;if(!okV(ch,v)||!okV(ch,v2))return vErr(ch);out.push(v2<v?{b,c:ch,v:v2,v2:v}:{b,c:ch,v,v2})}
        else{let c=+m[1]-1,c2=m[2]?+m[2]-1:c;if(!okC(c)||!okC(c2))return chErr();if(c2<c)[c,c2]=[c2,c];out.push(c2>c?{b,c,v:null,cEnd:c2}:{b,c,v:null});ch=null}   // 거꾸로 쓴 장 범위("창 3-1")도 바로잡아요   // "창 1-3" → 1장으로 가고 "1-3장"이라고 보여 줘요
      }else return null;
    }
  }
  return out.length?out:null;
}
