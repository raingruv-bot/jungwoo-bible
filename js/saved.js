/* 정우의 성경 — js/saved.js : 저장: 형광펜 색·메모·마이노트를 폰(또는 클라우드)에 적기, 장 박스 리본
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 저장 (색·메모·마이노트) ───── */
const info=k=>saved.get(k);
const isKept=d=>!!d&&(d.n??(d.color==null&&!d.memo));          // 예전에 저장한 구절은 '담은 구절'
// 메모는 언어와 상관없이 장·절에 하나(빨·파·초 3칸). 화면에서는 맨 먼저 보이는 구절(한글이 있으면 한글) 밑에 붙어요
const hasMemo=d=>!!d?.memo&&MKEY.some(k=>d.memo[k]);
const hasColor=d=>Number.isInteger(d?.color)&&d.color>=0&&d.color<6;
// 예전의 영어 메모(memoEn)는 같은 색 칸으로 합쳐요. 한글 메모가 이미 있으면 다음 줄에 이어 붙여서 하나도 잃지 않아요
const mergeMemo=d=>{
  if(!d?.memoEn)return d;
  const memo={...(d.memo||{})};
  MKEY.forEach(k=>{const e=d.memoEn[k];if(e)memo[k]=memo[k]?memo[k]+"\n"+e:e});
  const {memoEn,...rest}=d;
  return {...rest,memo:Object.keys(memo).length?memo:null};
};
// 고후 13:14(예전 BSB에만 있던 자리)에 저장한 것은 같은 말씀이 있는 13:13으로(2026-12-30 절 자리 맞춤). 13:13에도 있으면 그대로 둬요
const moveSaved=xs=>{const a="b46c12v13",z="b46c12v12";return xs.some(([k])=>k===z)?xs:xs.map(([k,d])=>k===a&&d?[z,{...d,v:12}]:[k,d])};
const loadSaved=entries=>new Map(moveSaved(entries).map(([key,d])=>[key,mergeMemo(Number.isInteger(d?.color)&&d.color===6?{...d,color:5}:d)]));
const queue={};
function canEdit(){if(col&&!ready){toast("마이노트를 불러오는 중이에요. 잠시 뒤에 다시 눌러 주세요");return false}return true}
function put(key,item){
  const before=saved.get(key);
  if(item&&!isKept(item)&&!hasColor(item)&&!hasMemo(item))item=null;
  item?saved.set(key,item):saved.delete(key);
  const job=async()=>{
    try{
      if(col)item?await col.doc(key).set(item):await col.doc(key).delete();
      else localStorage.setItem("saved",JSON.stringify([...saved]));
      return true;
    }catch{
      if(saved.get(key)===(item||undefined)){before?saved.set(key,before):saved.delete(key);refresh()}
      toast("저장하지 못했어요. 다시 해 주세요");return false;
    }
  };
  return queue[key]=(queue[key]||Promise.resolve()).then(job);
}
function change(b,c,v,patch){
  const key=id(b,c,v),old=info(key);
  const base=old?{...old,n:isKept(old)}:{b,c,v,n:false};
  return put(key,{...base,...patch,b,c,v,t:Date.now()});
}

/* ───── 리본 ───── */
const dot=i=>el("i",{style:`background:var(--r${i})`});
const colorSet=test=>[...new Set([...saved.values()].filter(d=>hasColor(d)&&test(d)).map(d=>d.color))].sort((x,y)=>x-y);
// 장 박스 밑 깃발: 이 장에 쓰인 형광펜 색만 하나씩, 빨주노초파보 순서로 (최대 6개)
const chapterColors=(b,c)=>colorSet(d=>d.b===b&&d.c===c);
const ribbons=list=>el("span",{className:"rib"},...list.map(dot));
