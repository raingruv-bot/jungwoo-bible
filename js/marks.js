/* 정우의 성경 — js/marks.js : 형광펜·메모 팝업: 색 고르기, 메모 쓰기·고치기
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 팝업: 색칠, 메모 ───── */
function clearMemoFocus(){
  if(!memoFocus)return;
  memoFocus.paragraph.classList.remove("memo-focus-language");
  memoFocus.copy.remove();
  memoFocus=null;
}
function positionMemoFocus(){
  if(!memoFocus||$("#pop").hidden)return;
  const box=$("#pop .box");
  if(!box||!memoFocus.row.isConnected)return;
  const top=$("header").getBoundingClientRect().bottom+12;
  const bottom=box.getBoundingClientRect().top-12;
  const rect=memoFocus.paragraph.getBoundingClientRect();
  const delta=rect.height>bottom-top?rect.top-top:rect.top<top?rect.top-top:rect.bottom>bottom?rect.bottom-bottom:0;
  if(delta)window.scrollBy(0,delta);
  const source=memoFocus.paragraph.getBoundingClientRect(),copy=memoFocus.copy;
  copy.style.left=source.left+"px";copy.style.top=source.top+"px";
  copy.style.width=source.width+"px";copy.style.height=source.height+"px";
}
function compositeColor(foreground,background){
  const f=foreground.match(/[\d.]+/g).map(Number),b=background.match(/[\d.]+/g).map(Number);
  const fa=f[3]??1,ba=b[3]??1,alpha=fa+ba*(1-fa);
  return `rgb(${[0,1,2].map(i=>Math.round((f[i]*fa+b[i]*ba*(1-fa))/alpha)).join(", ")})`;
}
function focusMemoVerse(b,c,v,lang){
  clearMemoFocus();
  if(tab!=="read"||b!==st.b||c!==st.c)return;
  const row=$(`#main .v[data-verse="${v}"]`),paragraph=row?.querySelector(`p.${lang}`);
  if(!row||!paragraph)return;
  paragraph.classList.add("memo-focus-language");
  const style=getComputedStyle(paragraph),copy=paragraph.cloneNode(true);
  ["font","color","lineHeight","letterSpacing","textAlign","wordBreak","overflowWrap","whiteSpace","padding","boxSizing","opacity","outline","outlineOffset","borderRadius","boxShadow"].forEach(key=>copy.style[key]=style[key]);
  copy.style.margin="0";
  copy.classList.add("memo-focus-copy");
  copy.style.backgroundColor=compositeColor(getComputedStyle(row).backgroundColor,getComputedStyle(document.body).backgroundColor);
  $("#pop").append(copy);
  memoFocus={row,paragraph,copy};
  positionMemoFocus();
}
// p._guard: 닫기 전에 물어볼 게 있으면 false를 돌려주고 스스로 물어봐요(화면 설정: 적용 안 한 변경 → "바꾼 설정을 취소할까요?", 2026-12-19)
function closePop(){const p=$("#pop"),shade=$("#pop-backdrop");if(p._guard&&p._guard()===false)return;p._guard=null;clearMemoFocus();p.hidden=true;shade.hidden=true;p.textContent="";p.classList.remove("lite","ra-top","ra-bot");shade.classList.remove("lite")}
function popup(...kids){const p=$("#pop"),shade=$("#pop-backdrop");p._guard=null;p.textContent="";p.classList.remove("lite","ra-top","ra-bot");shade.classList.remove("lite");const box=el("div",{className:"box"},...kids);p.append(el("div",{className:"wrap"},box));
  requestAnimationFrame(()=>{if(box.isConnected&&!box.classList.contains("fixed"))scrollHint(box,{down:!box.querySelector(".memo-save-row")})});   // 더있어요 신호(메모 창은 [취소][저장] 줄이 아래 끝이라 위 흐림만)
  shade.hidden=false;p.hidden=false}
function openColors(v){
  if(!canEdit())return;
  const {b,c}=st,targets=sel.has(v)?[...sel].sort((a,z)=>a-z):[v];
  const now=info(id(b,c,v))?.color;
  const apply=color=>{closePop();targets.forEach(x=>change(b,c,x,{color}));sel.clear();refresh();paintBar()};
  const pal=el("div",{className:"pal"},...COLORS.map(([short,name],i)=>{const x=el("button",{textContent:short,className:now===i?"on":"",style:`background-color:var(--h${i});--hline:var(--l${i})`,onclick:()=>apply(i)});x.setAttribute("aria-label",name+" 형광펜");return x}));
  popup(el("div",{className:"x-head"},el("b",{className:"icon-heading"},titleIcon("highlight"),el("span",{textContent:"형광펜 | "}),el("span",{textContent:refKo(b,c,v)+(targets.length>1?` 등 총 ${targets.length}절`:""),style:"font-family:var(--ko)"})),xBox(closePop)),pal,
    el("div",{className:"row"},el("button",{textContent:"색 지우기",style:"flex:1",onclick:()=>apply(null)})));
}
const TOUCH_ONLY=matchMedia("(hover:none) and (pointer:coarse)").matches;   // 손가락으로만 쓰는 기기(폰·태블릿)
function openMemo(b,c,v){
  if(!canEdit())return;
  const d=info(id(b,c,v));
  const draft={...(d?.memo||{})};   // 메모는 언어와 상관없이 이 장·절에 하나
  const holder=el("div",{style:"display:flex;flex-direction:column;gap:10px"});
  let undoMemo=null;
  const fitters=[];
  const draw=()=>{
    holder.textContent="";
    fitters.length=0;
    const updateActions=[];
    MKEY.forEach((k,i)=>{
      const field=el("div",{className:"memo-field"});
      const a=el("textarea",{rows:1,maxLength:2000,value:draft[k]||"",placeholder:`${MEMOS[i]} 메모`,id:"memo-"+k,className:"m"+i});
      a.dataset.orig=d?.memo?.[k]||"";   // 뒤로가기 때 고친 게 있는지 비교용
      a.setAttribute("aria-label",`${MEMOS[i]} 메모`);
      const fit=()=>{
        a.style.height="auto";
        a.style.height=Math.min(a.scrollHeight+2,window.innerHeight*.35)+"px";
        positionMemoFocus();
      };
      const actions=el("div",{className:"memo-actions"});
      const update=()=>{
        actions.textContent="";
        const clear=el("button",{type:"button",className:"memo-clear",textContent:"×",title:`${MEMOS[i]} 메모 지우기`,onclick:()=>{
          if(!a.value){
            if(undoMemo?.key===k){undoMemo=null;updateActions.forEach(fn=>fn())}
            return;
          }
          undoMemo={key:k,value:a.value};draft[k]="";a.value="";fit();
          updateActions.forEach(fn=>fn());
        }});
        clear.setAttribute("aria-label",`${MEMOS[i]} 메모 지우기`);
        actions.append(clear);
        if(undoMemo?.key===k){
          const undo=el("button",{type:"button",textContent:"되살리기",onclick:()=>{
            draft[k]=undoMemo.value;a.value=undoMemo.value;undoMemo=null;fit();
            updateActions.forEach(fn=>fn());
          }});
          undo.setAttribute("aria-label",`${MEMOS[i]} 메모 되살리기`);actions.append(undo);
        }
      };
      updateActions.push(update);update();
      a.oninput=()=>{
        draft[k]=a.value;fit();
        if(undoMemo?.key===k){undoMemo=null;updateActions.forEach(fn=>fn())}
      };
      a.onkeydown=e=>{
        // 키보드 있는 PC: Enter 저장, Shift+Enter 줄바꿈. 터치 폰: Enter는 줄바꿈, 저장은 [저장] 버튼으로만(폰 키보드엔 Shift+Enter가 없어요)
        if(TOUCH_ONLY)return;
        if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();save()}
      };
      field.append(a,actions);holder.append(field);
      fitters.push(fit);
      if(holder.isConnected)fit();
    });
  };
  const clean=o=>{const r={};MKEY.forEach(k=>{const t=(o[k]||"").trim();if(t)r[k]=t});return Object.keys(r).length?r:null};
  const save=()=>{
    closePop();sel.clear();
    change(b,c,v,{memo:clean(draft)}).then(ok=>{if(ok)toast("메모를 저장했어요")});refresh();paintBar();
  };
  draw();
  popup(el("b",{className:"icon-heading"},titleIcon("memo"),el("span",{textContent:"메모 | "}),el("span",{textContent:refKo(b,c,v),style:"font-family:var(--ko)"})),holder,el("div",{className:"row memo-save-row"},
    el("button",{textContent:"취소",style:"flex:1",onclick:closePop}),
    el("button",{textContent:"저장",className:"on",style:"flex:2",onclick:save})));
  fitters.forEach(fit=>fit());
  focusMemoVerse(b,c,v,langs()[0]);   // 메모가 붙는 구절(맨 위 언어)을 비춰 줘요
}
