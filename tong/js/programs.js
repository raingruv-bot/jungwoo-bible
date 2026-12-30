/* 통독모드 — tong/js/programs.js : 통독 프로그램 목록 + 계산 + 저장(2026-12-30 제이쌤 확정 시안)
   ■ 프로그램 더하기 = TONG_PROGRAMS에 한 덩어리 + 표지 그림 img/tong/<id>.webp(756×1344, 글씨 없는 고전 명화)
     books = 읽는 차례(0부터 센 책 번호 [처음, 끝]) · syl = 개역한글 글자(가~힣) 수 · opts = [날 수, 칩 글] · def = 처음 골라 둔 날 수
     h = 타일 높이 · col = 왼쪽 A/오른쪽 B 줄 · pos = 그림이 잘리는 기준(세로) · bg = 그림이 오기 전 바탕 · up = 그림이 아래쪽에 있으면 글씨를 위로
     mag = 잡지 표지 제호 {mast 영문, issue 작은 글, color, cover 표지 문구(없어도 됨)} — 제호는 작게, 글꼴·표현만 저마다 다르게(home.css .mg-<id>) · first = '처음이라면' 표시
   ■ 저장 이름 "tong:plans" = {active:[{pid, days, start, done:[1회 분량을 마칠 때마다 그 날짜 = 포도알…], at:[책,장] = 다음에 읽을 장, read:읽은 장 수(합치기용)}], ended:[{…, end:날짜}]} — active는 TONG_MAX개까지
     '현재 분량'은 달력이 아니라 읽은 장으로(2026-12-30 제이쌤): 더 읽으면 그만큼 앞으로 가고 끝나는 날도 당겨짐, 빠진 날이 있으면 늦춰짐.
     포도알은 '1회 분량'마다 한 알(2026-12-30 제이쌤) — 하루에 여러 알, 한 송이도 됨. 그래서 done.length = 마친 회 수, 같은 날짜가 여러 번 들어 있어도 맞음. 예전 시험 기록 "tong:plan"은 안 건드림 */
const TONG_MAX=2,TONG_WPM={eye:400,loud:280};   // 동시에 할 수 있는 통독 수, 1분에 읽는 글자 수(눈으로 / 소리 내어)
const TONG_PROGRAMS=[
  {id:"john",kick:"WEEKLY JOHN",title:"주간 요한복음",range:"요한복음 21장",books:[[42,42]],syl:34625,opts:[[7,"7일"]],def:7,h:200,bg:"#1d3350",col:"A",pos:"70%",first:true,
    mag:{mast:"the Weekly",issue:"JOHN · 7-DAY ISSUE",color:"#7a1d1d",cover:"이번 주 특집 · 말씀이 육신이 되다"},
    desc:"한 주 동안 요한복음 한 권을 읽어요. 통독을 처음 시작하는 분께 가장 좋은 첫걸음이에요."},
  {id:"jesus",kick:"MONTHLY JESUS",title:"월간 지저스",range:"마태·마가·누가·요한 89장",books:[[39,42]],syl:142568,opts:[[14,"2주"],[21,"3주"],[28,"4주"]],def:21,h:230,bg:"#43282b",col:"B",pos:"35%",
    mag:{mast:"MONTHLY",issue:"JESUS · 4 GOSPELS",color:"#14203a",cover:"4인 4색 특집 인터뷰 · 마태 마가 누가 요한"},
    desc:"네 복음서로 예수님의 삶을 한 달 안에 따라가요. 2주, 3주, 4주 중에 골라요."},
  {id:"moses",kick:"THE HEART OF MOSES",title:"모세의 마음으로",range:"창세기~신명기 187장",books:[[0,4]],syl:242383,opts:[[15,"15일"],[30,"30일"],[50,"50일"],[90,"90일"]],def:30,h:260,bg:"#3b3122",col:"A",pos:"70%",
    mag:{mast:"Moses",issue:"the heart of",color:"#5a3218"},
    desc:"모세오경 다섯 권을 모세의 마음으로 읽어요. 보름부터 석 달까지 골라요."},
  {id:"nt",kick:"NEW TESTAMENT",title:"신약 통독",range:"마태복음~요한계시록 260장",books:[[39,65]],syl:315651,opts:[[30,"30일"],[60,"60일"],[100,"100일"]],def:60,h:280,bg:"#22374c",col:"B",pos:"75%",up:true,
    mag:{mast:"N.E.W",issue:"TESTAMENT · 27 BOOKS",color:"#f6e7c4"},
    desc:"신약 27권을 마태복음부터 요한계시록까지 읽어요."},
  {id:"ot",kick:"OLD TESTAMENT",title:"구약 통독",range:"창세기~말라기 929장",books:[[0,38]],syl:1006090,opts:[[100,"100일"],[182,"6개월"],[365,"1년"]],def:365,h:330,bg:"#2f3a26",col:"A",pos:"70%",up:true,
    mag:{mast:"OLD",issue:"TESTAMENT · 39 BOOKS",color:"#f6e7c4"},
    desc:"구약 39권을 창세기부터 말라기까지 차례대로 읽어요."},
  {id:"nto",kick:"NEW → OLD",title:"신구약 통독",range:"신약 먼저, 이어서 구약 · 1,189장",books:[[39,65],[0,38]],syl:1321741,opts:[[182,"6개월"],[365,"1년"],[730,"2년"]],def:365,h:360,bg:"#2a2843",col:"B",pos:"65%",up:true,
    mag:{mast:"New & Old",issue:"NEW FIRST, THEN OLD",color:"#f6e7c4"},
    desc:"마태복음에서 요한계시록까지 읽고, 이어서 창세기에서 말라기까지 읽어요."},
  {id:"all",kick:"GENESIS → REVELATION",title:"태초부터 계시까지",range:"창세기~요한계시록 66권 · 1,189장",books:[[0,65]],syl:1321741,opts:[[182,"6개월"],[365,"1년"],[730,"2년"]],def:365,h:360,bg:"#3a2c18",col:"A",pos:"50%",
    mag:{mast:"BIBLE",issue:"GENESIS → REVELATION",color:"#4b3413"},
    desc:"성경 66권을 창세기부터 요한계시록까지 차례대로 읽는 정통 통독이에요."}
];
const tongProg=id=>TONG_PROGRAMS.find(p=>p.id===id);
// 읽는 차례 [[책, 장], …](한 번 만들면 기억)
const tongLists={};
const tongList=id=>tongLists[id]||=tongProg(id).books.flatMap(([a,z])=>Array.from({length:z-a+1},(_,i)=>a+i)).flatMap(b=>Array.from({length:chCount(b)},(_,c)=>[b,c]));

/* ── 계산 ── */
const tongDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,"0")).join("-");   // 폰 시간으로 오늘
// i번째 날(0부터)의 첫 장 = floor(i × 전체 장 ÷ 날 수) — 고르게 나누기
const tongFrom=(id,days,i)=>Math.floor(i*tongList(id).length/days);
function tongCalc(id,days){   // 기간 고르기 창의 네 칸
  const p=tongProg(id),C=tongList(id).length,lo=Math.floor(C/days),hi=Math.ceil(C/days),min=w=>Math.max(1,Math.round(p.syl/days/w));
  return {perDay:!lo?"1장 안팎":lo===hi?`${lo}장`:`${lo}~${hi}장`,eye:min(TONG_WPM.eye),loud:min(TONG_WPM.loud),end:tongEndDay(days),grapes:`${tongBunches(days)}송이 (${days}알)`};
}
function tongEndDay(left){   // 오늘부터 left일째 날
  const t=new Date(),e=new Date(t.getFullYear(),t.getMonth(),t.getDate()+left-1);
  return (e.getFullYear()!==t.getFullYear()?e.getFullYear()+"년 ":"")+`${e.getMonth()+1}월 ${e.getDate()}일`;
}
const tongBunches=days=>Math.max(1,Math.round(days/12));   // js/grape.js plan()과 같은 규칙
function tongGrapes(days,m){   // "2송이 (13알)" = 알이 하나라도 달린 송이 수(송이 i는 floor(i×날÷송이)번째 알부터)
  const N=tongBunches(days);let k=0;while(k<N&&m>Math.floor(k*days/N))k++;return `${k}송이 (${m}알)`;
}
// [[42,6],[42,7],[42,8]] → "요한복음 7~9장", 두 책이면 "…28장, …1~2장"
function tongRange(list){
  const g=[];for(const [b,c] of list){const l=g[g.length-1];if(l&&l.b===b)l.z=c;else g.push({b,a:c,z:c})}
  return g.map(({b,a,z})=>`${KO[b]} ${a+1}${z>a?"~"+(z+1):""}${unit(b)}`).join(", ");
}

/* ── 저장 ── */
const tongOkPlan=e=>!!e&&!!tongProg(e.pid)&&Number.isInteger(e.days)&&e.days>0;
const tongRead=e=>Math.max(0,tongList(e.pid).findIndex(x=>x[0]===e.at?.[0]&&x[1]===e.at?.[1]));   // 읽은 장 수 = 다음에 읽을 장의 차례
// i번째 장(0부터)이 들어 있는 분량 번호(0부터)
function tongPart0(id,days,i){let d=Math.floor(i*days/tongList(id).length);while(d<days-1&&tongFrom(id,days,d+1)<=i)d++;while(tongFrom(id,days,d)>i)d--;return d}
const tongDay=e=>tongPart0(e.pid,e.days,tongRead(e));   // 지금 몇 번째 분량(0부터)
const tongAll=(()=>{
  const r=load("plans",{})||{},arr=x=>Array.isArray(x)?x:[];
  const fix=e=>{
    const x={...e,done:arr(e.done).slice(0,e.days)},L=tongList(e.pid),min=tongFrom(e.pid,e.days,Math.min(x.done.length,e.days-1));
    if(tongRead(x)<min)x.at=[...L[min]];   // 자리가 없거나 포도알보다 뒤처져 있으면 맞춤
    while(x.done.length<tongDay(x))x.done.push(x.done.at(-1)||x.start||tongDate());return x;   // 하루 한 알이던 때(2026121669까지) 더 읽은 몫도 채움
  },a=arr(r.active).filter(tongOkPlan).map(fix);
  return {...r,active:a.filter(e=>e.done.length<e.days),ended:[...arr(r.ended),...a.filter(e=>e.done.length>=e.days)]};
})();
const tongSave=()=>{for(const e of tongAll.active)e.read=tongRead(e);stash("plans",tongAll)};
const tongTimes=id=>tongAll.ended.filter(e=>e?.pid===id).length;   // 이 통독을 끝낸 횟수
function tongPortion(e){const i=tongDay(e);return tongList(e.pid).slice(tongFrom(e.pid,e.days,i),tongFrom(e.pid,e.days,i+1))}   // 현재 분량
const tongDoneToday=e=>tongRead(e)-tongFrom(e.pid,e.days,tongDay(e));   // 현재 분량에서 마친 장 수
// 끝나는 날 = 남은 분량을 하루 1회씩. 오늘 포도알을 받았으면 남은 분량은 내일부터 셈
const tongEnd=e=>tongEndDay(e.days-tongDay(e)+(e.done.includes(tongDate())?1:0));
function tongBegin(id,days){
  if(tongAll.active.length>=TONG_MAX||tongAll.active.some(e=>e.pid===id))return null;
  const e={pid:id,days,start:tongDate(),done:[],at:[...tongList(id)[0]]};
  tongAll.active.push(e);tongSave();return e;
}
