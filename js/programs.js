/* 별성경 — js/programs.js : 통독 프로그램 목록 + 계산 + 저장(2026-12-30 제이쌤 확정 시안). 통독모드(tong.html)와 첫 화면(js/first.js)이 이 파일 하나를 같이 씀(2026-12-31에 tong/js/에서 옮김)
   ■ 프로그램 더하기 = TONG_PROGRAMS에 한 덩어리 + 표지 그림 img/tong/<id>.webp(756×1344, 글씨 없는 고전 명화)
     books = 읽는 차례(0부터 센 책 번호 [처음, 끝]) — 책을 통째로 읽는 통독
     parts = 읽는 차례를 조각으로(books 대신, 2026-12-31): [책, 장] 장 전체 · [책, 장, 시작절, 끝절] 그 절만(절은 1부터) · 이어진 장은 ...tongCh(책, 처음 장, 끝 장)
       조각은 더 안 자르고 조각 경계에서만 날을 나눔. 장 수는 환산값(읽는 절 수 ÷ 그 장의 절 수)을 더한 것 — 하루 분량·포도알·막대·%가 모두 이 값
     grapeRound = "floor"면 이 통독만 포도알 수를 버림으로(js/grape.js GRAPE의 ch로 나눌 때)
     syl = 개역한글 글자(가~힣) 수 · opts = [날 수, 칩 글, 1회 분량 밑 작은 글(없어도 됨)] · def = 처음 골라 둔 날 수
     pace = [날 수, 칩 글, 하루 장 수] — 하루 장 수로 고르는 기간(2026-12-31). 기간 창에만 나오고, 읽는 중에도 이걸로 바꿀 수 있음(tongRepace)
     h = 타일 높이 · col = 왼쪽 A/오른쪽 B 줄 · pos = 그림이 잘리는 기준(세로) · bg = 그림이 오기 전 바탕 · up = 그림이 아래쪽에 있으면 글씨를 위로
     mag = 잡지 표지 제호 {mast 영문, issue 작은 글, color, cover 표지 문구(없어도 됨)} — 제호는 작게, 글꼴·표현만 저마다 다르게(home.css .mg-<id>) · first = '처음이라면' 표시
   ■ 저장 이름 "tong:plans" = {active:[{pid, days, start, done:[1회 분량을 마칠 때마다 그 날짜…], at:다음에 읽을 조각 번호(0부터, tongList의 몇 번째. 2026-12-31 전에는 [책,장] → 불러올 때 바꿈), read:읽은 조각 수(합치기용)}], ended:[{…, end:날짜}]} — active는 TONG_MAX개까지
     '현재 분량'은 달력이 아니라 읽은 장으로(2026-12-30 제이쌤): 더 읽으면 그만큼 앞으로 가고 끝나는 날도 당겨짐, 빠진 날이 있으면 늦춰짐.
     done.length = 마친 회 수(같은 날짜가 여러 번 들어 있어도 맞음). 포도알은 여기서 세지 않고 읽은 장 수(tongGot)로 계산 = 4장에 한 알(2026-12-30 제이쌤, 규칙·숫자는 js/grape.js GRAPE). 예전 시험 기록 "tong:plan"은 안 건드림 */
const TONG_MAX=2,TONG_WPM={eye:400,loud:280};   // 동시에 할 수 있는 통독 수, 1분에 읽는 글자 수(눈으로 / 소리 내어)
const TONG_LOW=4;   // 어느 날이든 하루 분량이 이 장 수보다 적어지는 기간은 넣지 않음(2026-12-31 제이쌤 "4장 정도 되어야 읽어내리는 맛"). 어기면 PC에서 열 때 콘솔에 경고 + 자동 확인 1-13. 이미 시작한 통독은 예전 기간 그대로 끝까지
const tongCh=(b,a,z)=>Array.from({length:z-a+1},(_,i)=>[b,a+i]);   // 이어진 장: 책 번호(0부터), 처음 장~끝 장(1부터)
const TONG_PROGRAMS=[
  {id:"john",kick:"WEEKLY JOHN",title:"주간 요한복음",range:"요한복음 21장",books:[[42,42]],syl:34625,opts:[[5,"5일"]],def:5,h:200,bg:"#1d3350",col:"A",pos:"70%",first:true,
    mag:{mast:"the Weekly",issue:"JOHN · 5-DAY ISSUE",color:"#7a1d1d",cover:"이번 주 특집 · 말씀이 육신이 되다"},
    desc:"닷새 동안 요한복음 한 권을 읽어요. 통독을 처음 시작하는 분께 가장 좋은 첫걸음이에요."},
  {id:"paul12",kick:"PAUL · JOURNEYS I–II",title:"바울 1·2차 전도여행",range:"사도행전 13~18장 · 갈라디아서 · 데살로니가전후서",syl:20117,opts:[[3,"3일"],[4,"4일"]],def:4,h:200,bg:"#3a2638",col:"B",pos:"60%",
    parts:[...tongCh(43,13,14),...tongCh(47,1,6),[43,15,1,35],[43,15,36,41],...tongCh(43,16,17),[43,18,1,17],...tongCh(51,1,5),...tongCh(52,1,3),[43,18,18,22]],
    desc:"바나바와 처음 떠난 길과 유럽으로 건너간 두 번째 길을 이어서 따라가요. 갈라디아서와 데살로니가전후서를 쓴 자리에서 읽어요."},
  {id:"paul3",kick:"PAUL · JOURNEY III",title:"바울 3차 전도여행",range:"사도행전 18~21장 · 고린도전후서 · 로마서",syl:51438,opts:[[7,"7일"],[10,"10일"]],def:10,h:220,bg:"#3a2e1c",col:"A",pos:"60%",up:true,
    parts:[[43,18,23,28],[43,19],...tongCh(45,1,16),[43,20,1,2],...tongCh(46,1,13),...tongCh(44,1,16),[43,20,3,38],[43,21,1,16]],
    desc:"에베소에서 예루살렘까지 세 번째 길이에요. 고린도전후서와 로마서를 쓴 자리에서 읽어요."},
  {id:"johnheart",kick:"THE HEART OF JOHN",title:"사도 요한의 마음으로",range:"요한복음 · 요한서신 · 요한계시록 50장",syl:59332,opts:[[7,"7일"],[10,"10일"],[12,"12일"]],def:12,h:220,bg:"#1f3a3d",col:"B",pos:"40%",grapeRound:"floor",
    parts:[...tongCh(42,1,21),...tongCh(61,1,5),[62,1],[63,1],...tongCh(65,1,22)],
    desc:"사랑받는 제자 요한이 쓴 다섯 권을 모아 읽어요(전통적으로 요한이 썼다고 보는 책들이에요)."},
  {id:"jesus",kick:"MONTHLY JESUS",title:"월간 지저스",range:"마태·마가·누가·요한 89장",books:[[39,42]],syl:142568,opts:[[14,"2주"],[21,"3주"]],def:21,h:230,bg:"#43282b",col:"B",pos:"35%",
    mag:{mast:"MONTHLY",issue:"JESUS · 4 GOSPELS",color:"#14203a",cover:"4인 4색 특집 인터뷰 · 마태 마가 누가 요한"},
    desc:"네 복음서로 예수님의 삶을 한 달 안에 따라가요. 2주와 3주 중에 골라요."},
  {id:"moses",kick:"THE HEART OF MOSES",title:"모세의 마음으로",range:"창세기~신명기 187장",books:[[0,4]],syl:242383,opts:[[15,"15일"],[30,"30일"],[45,"45일"]],def:30,h:260,bg:"#3b3122",col:"A",pos:"70%",
    mag:{mast:"Moses",issue:"the heart of",color:"#5a3218"},
    desc:"모세오경 다섯 권을 모세의 마음으로 읽어요. 보름부터 45일까지 골라요."},
  {id:"nt",kick:"NEW TESTAMENT",title:"신약 통독",range:"마태복음~요한계시록 260장",books:[[39,65]],syl:315651,opts:[[30,"30일"],[60,"60일"]],def:60,h:280,bg:"#22374c",col:"B",pos:"75%",up:true,
    mag:{mast:"N.E.W",issue:"TESTAMENT · 27 BOOKS",color:"#f6e7c4"},
    desc:"신약 27권을 마태복음부터 요한계시록까지 읽어요."},
  {id:"ot",kick:"OLD TESTAMENT",title:"구약 통독",range:"창세기~말라기 929장",books:[[0,38]],syl:1006090,opts:[[100,"100일"],[182,"6개월"],[212,"7개월"]],def:212,h:330,bg:"#2f3a26",col:"A",pos:"70%",up:true,
    mag:{mast:"OLD",issue:"TESTAMENT · 39 BOOKS",color:"#f6e7c4"},
    desc:"구약 39권을 창세기부터 말라기까지 차례대로 읽어요."},
  {id:"nto",kick:"NEW → OLD",title:"신구약 통독",range:"신약 먼저, 이어서 구약 · 1,189장",books:[[39,65],[0,38]],syl:1321741,opts:[[182,"6개월"],[273,"9개월"]],def:273,h:360,bg:"#2a2843",col:"B",pos:"65%",up:true,
    mag:{mast:"New & Old",issue:"NEW FIRST, THEN OLD",color:"#f6e7c4"},
    desc:"마태복음에서 요한계시록까지 읽고, 이어서 창세기에서 말라기까지 읽어요."},
  {id:"all",kick:"GENESIS → REVELATION",title:"태초부터 계시까지",range:"창세기~요한계시록 66권 · 1,189장",books:[[0,65]],syl:1321741,opts:[[60,"2개월"],[91,"3개월"],[182,"6개월"],[273,"9개월"]],pace:[[297,"하루 4장",4],[198,"하루 6장",6],[148,"하루 8장",8],[118,"하루 10장",10],[99,"하루 12장",12]],def:273,h:360,bg:"#3a2c18",col:"A",pos:"50%",
    mag:{mast:"BIBLE",issue:"GENESIS → REVELATION",color:"#4b3413"},
    desc:"성경 66권을 창세기부터 요한계시록까지 차례대로 읽는 정통 통독이에요."},
  {id:"nton",kick:"ONE YEAR · NEW → OLD → NEW",title:"1년 신·구·신",range:"신약 → 구약 → 다시 신약 · 1,449장",books:[[39,65],[0,38],[39,65]],syl:1637392,opts:[[182,"6개월"],[273,"9개월"],[362,"1년","362일 · 하루 4장"]],def:362,h:380,bg:"#24382e",col:"B",pos:"55%",up:true,
    desc:"신약을 읽고, 구약을 지나, 다시 신약으로 돌아와요. 하루 4장으로 1년 동안 신약은 두 번, 구약은 한 번 읽어요."}
];
const tongProg=id=>TONG_PROGRAMS.find(p=>p.id===id);
// 읽는 차례 = 조각 [[책, 장] 또는 [책, 장, 시작절, 끝절], …](책·장은 0부터, 절은 1부터. 한 번 만들면 기억)
const tongLists={};
const tongList=id=>tongLists[id]||=tongProg(id).parts?.map(([b,c,...v])=>[b,c-1,...v])||tongProg(id).books.flatMap(([a,z])=>Array.from({length:z-a+1},(_,i)=>a+i)).flatMap(b=>Array.from({length:chCount(b)},(_,c)=>[b,c]));

/* ── 계산 ── */
const tongDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,"0")).join("-");   // 폰 시간으로 오늘
// i번째 날(0부터)의 첫 장 = floor(i × 전체 장 ÷ 날 수) — 고르게 나누기
// 조각 목록이면 누적 장 수(환산값)가 i × 전체 ÷ 날 수에 가장 가까운 조각 경계
const tongFrom=(id,days,i)=>tongProg(id).parts?tongCut(id,days)[i]:Math.floor(i*tongList(id).length/days);
// 누적 장 수 [0, 첫 조각까지, …, 전체]: 장 전체 = 1, 조각 = 읽는 절 수 ÷ 그 장의 절 수(통째 장만 있으면 0,1,2,…)
const tongCums={},tongCum=id=>tongCums[id]||=tongList(id).reduce((r,[b,c,a,z])=>(r.push(Math.round((r.at(-1)+(a?(z-a+1)/vCount(b,c):1))*1e6)/1e6),r),[0]);
const tongSize=id=>tongCum(id).at(-1);   // 이 통독의 전체 장 수(환산값)
// 조각 경계에서만 k칸으로 고르게: 칸마다 첫 조각 번호(맨 뒤에 조각 수), 칸마다 조각이 적어도 하나
const tongCuts={};
function tongCut(id,k){
  const cum=tongCum(id),n=cum.length-1,key=id+k;if(tongCuts[key])return tongCuts[key];
  const r=[0];for(let i=1;i<k;i++){
    const t=i*cum[n]/k;let j=r[i-1]+1;while(j<n-(k-i)&&Math.abs(cum[j+1]-t)<Math.abs(cum[j]-t))j++;
    r.push(j);
  }
  return tongCuts[key]=[...r,n];
}
// 포도 계산에 더 알려 줄 것(js/grape.js grapePlan): 버림인지, 포도알 경계도 조각 끝에 맞추기
const tongGrapeOpts={},tongGrapeOpt=id=>tongGrapeOpts[id]||=tongProg(id).parts?{floor:tongProg(id).grapeRound==="floor",cut:k=>tongCut(id,k).map(i=>tongCum(id)[i])}:{};
const tongLeast=(id,days)=>Math.round(1e3*Math.min(...Array.from({length:days},(_,i)=>tongCum(id)[tongFrom(id,days,i+1)]-tongCum(id)[tongFrom(id,days,i)])))/1e3;   // 가장 적은 날의 장 수
const tongTooLight=()=>TONG_PROGRAMS.flatMap(p=>[...p.opts,...p.pace||[]].filter(([d])=>tongLeast(p.id,d)<TONG_LOW).map(([d])=>`${p.title} ${d}일: 가장 적은 날 ${tongLeast(p.id,d)}장`));
if(typeof location!=="undefined"&&location.hostname==="localhost")setTimeout(()=>{const l=tongTooLight();if(l.length)console.warn("하루 4장보다 적은 기간이 있어요",l)},3000);
function tongCalc(id,days){   // 기간 고르기 창의 네 칸
  const p=tongProg(id),C=tongSize(id),lo=Math.floor(C/days),hi=Math.ceil(C/days),min=w=>Math.max(1,Math.round(p.syl/days/w));
  return {perDay:!lo?"1장 안팎":lo===hi?`${lo}장`:`${lo}~${hi}장`,eye:min(TONG_WPM.eye),loud:min(TONG_WPM.loud),end:tongEndDay(days),grapes:tongGrapes(id,C)};
}
function tongEndDay(left){   // 오늘부터 left일째 날
  const t=new Date(),e=new Date(t.getFullYear(),t.getMonth(),t.getDate()+left-1);
  return (e.getFullYear()!==t.getFullYear()?e.getFullYear()+"년 ":"")+`${e.getMonth()+1}월 ${e.getDate()}일`;
}
function tongGrapes(id,m){   // m장을 마친 통독의 "2송이 (13알)" = 알이 하나라도 달린 송이 수(다 찬 알), 규칙은 js/grape.js
  const g=grapeGot(grapePlan(tongSize(id),tongGrapeOpt(id)),m);return `${g.on}송이 (${g.k}알)`;
}
// [[42,6],[42,7],[42,8]] → "요한복음 7~9장", 두 책이면 "…28장, …1~2장"
function tongRange(list){
  // 조각이면 "사도행전 15장 1~35절", 바로 이어지는 조각은 하나로 "사도행전 15장 36절~18장 17절"(v = 첫 절, w = 끝 절, 0이면 장 처음·끝)
  const g=[];for(const [b,c,s=1,e=0] of list){
    const v=s>1?s:0,w=e&&e<vCount(b,c)?e:0,l=g[g.length-1];
    if(l&&l.b===b&&(v?l.z===c&&l.w===v-1:!l.w&&l.z===c-1)){l.z=c;l.w=w}else g.push({b,a:c,v,z:c,w});
  }
  return g.map(({b,a,v,z,w})=>{
    const u=unit(b),n=KO[b]+" ";
    if(!v&&!w)return n+`${a+1}${z>a?"~"+(z+1):""}${u}`;
    if(a===z)return n+`${a+1}${u} ${tongVv(v||1,w||vCount(b,a))}`;
    return n+`${a+1}${u}${v?` ${v}절`:""}~${z+1}${u}${w?` ${w}절`:""}`;
  }).join(", ");
}
const tongVv=(a,z)=>`${a}${z>a?"~"+z:""}절`;

/* ── 저장 ── */
const tongOkPlan=e=>!!e&&!!tongProg(e.pid)&&Number.isInteger(e.days)&&e.days>0;
// 읽은 조각 수 = 다음에 읽을 조각의 번호(예전 기록 [책, 장]이면 그 장의 차례)
const tongRead=e=>{const L=tongList(e.pid);return Math.max(0,Array.isArray(e.at)?L.findIndex(x=>x[0]===e.at[0]&&x[1]===e.at[1]):Number.isInteger(e.at)&&e.at<L.length?e.at:0)};
const tongGot=e=>e.done.length>=e.days?tongSize(e.pid):tongCum(e.pid)[tongRead(e)];   // 마친 장 수(완주했으면 전부) = 포도알의 바탕
// i번째 장(0부터)이 들어 있는 분량 번호(0부터)
function tongPart0(id,days,i){let d=Math.floor(i*days/tongList(id).length);while(d<days-1&&tongFrom(id,days,d+1)<=i)d++;while(tongFrom(id,days,d)>i)d--;return d}
const tongDay=e=>tongPart0(e.pid,e.days,tongRead(e));   // 지금 몇 번째 분량(0부터)
const tongLoad=()=>{
  const r=load("tong:plans",{})||{},arr=x=>Array.isArray(x)?x:[];
  const fix=e=>{
    const x={...e,done:arr(e.done).slice(0,e.days),at:tongRead(e)},min=tongFrom(e.pid,e.days,Math.min(x.done.length,e.days-1));
    if(x.at<min)x.at=min;   // 자리가 없거나 마친 회 수보다 뒤처져 있으면 맞춤
    while(x.done.length<tongDay(x))x.done.push(x.done.at(-1)||x.start||tongDate());return x;   // 하루 한 알이던 때(2026121669까지) 더 읽은 몫도 채움
  },a=arr(r.active).filter(tongOkPlan).map(fix);
  return {...r,active:a.filter(e=>e.done.length<e.days),ended:[...arr(r.ended),...a.filter(e=>e.done.length>=e.days)]};
};
let tongAll=tongLoad();   // 첫 화면은 통독에 다녀오면 다시 읽음(tongAll=tongLoad())
const tongSave=()=>{for(const e of tongAll.active)e.read=tongRead(e);stash("tong:plans",tongAll)};
const tongTimes=id=>tongAll.ended.filter(e=>e?.pid===id).length;   // 이 통독을 끝낸 횟수
function tongPortion(e){const i=tongDay(e);return tongList(e.pid).slice(tongFrom(e.pid,e.days,i),tongFrom(e.pid,e.days,i+1))}   // 현재 분량
const tongDoneToday=e=>tongRead(e)-tongFrom(e.pid,e.days,tongDay(e));   // 현재 분량에서 마친 조각(장) 수
// 끝나는 날 = 남은 분량을 하루 1회씩. 오늘 1회 분량을 마쳤으면 남은 분량은 내일부터 셈
const tongEnd=e=>tongEndDay(e.days-tongDay(e)+(e.done.includes(tongDate())?1:0));
function tongBegin(id,days){
  if(tongAll.active.length>=TONG_MAX||tongAll.active.some(e=>e.pid===id))return null;
  const e={pid:id,days,start:tongDate(),done:[],at:0};
  tongAll.active.push(e);tongSave();return e;
}
// 읽던 자리는 그대로 두고 기간만 바꿈. 마친 회 수(done)는 새 기간에서 이미 지난 분량 수에 맞춤(안 맞추면 불러올 때 자리가 앞으로 튐)
function tongRepace(e,days){
  e.days=days;const n=tongDay(e);
  if(e.done.length>n)e.done=n?e.done.slice(-n):[];
  while(e.done.length<n)e.done.push(e.done.at(-1)||e.start);
  tongSave();return e;
}
/* ── 날짜로 보기(첫 화면·일정관리) ── */
const tongSlice=(e,i)=>i>=0&&i<e.days?tongList(e.pid).slice(tongFrom(e.pid,e.days,i),tongFrom(e.pid,e.days,i+1)):null;   // i번째 분량(0부터)
const tongAhead=(e,k)=>tongSlice(e,tongDay(e)+k-(e.done.includes(tongDate())?1:0));   // 오늘부터 k일 뒤(1~)에 읽을 분량: 하루 1회씩으로 어림
const tongDid=(e,date)=>e.done.flatMap((d,i)=>d===date?[tongSlice(e,i)]:[]).filter(Boolean);   // 그날 마친 분량들
function tongFruit(e){   // 지금 분량을 마치면 새로 다 차는 열매(포도알) 수
  const pl=grapePlan(tongSize(e.pid),tongGrapeOpt(e.pid));
  return grapeGot(pl,tongCum(e.pid)[tongFrom(e.pid,e.days,tongDay(e)+1)]).k-grapeGot(pl,tongGot(e)).k;
}
