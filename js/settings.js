/* 정우의 성경 — js/settings.js : 화면 설정(Aa): 화면 색·글꼴·글자 크기, 처음 안내 팝업
   (코드 나누기 4단계, 2026-12-18) index.html이 js 파일을 차례대로 불러요. 앞 파일의 함수·변수를 그대로 써요. */
/* ───── 화면 설정 (Aa, 2026-12-18 '보기 설정'에서 이름 바꿈) ───── */
const sysDark=matchMedia("(prefers-color-scheme:dark)");
function skinId(){
  if(st.skin==="light")return st.light;
  if(st.skin==="dark")return st.dark;
  const t=document.documentElement.dataset.theme;
  return t==="dark"||(t!=="light"&&sysDark.matches)?st.dark:st.light;
}
function applyLook(){
  const r=document.documentElement,h=HANDS.find(x=>x[0]===st.hand)||HANDS[0],ef=EFONTS.find(f=>f[0]===st.ef)||EFONTS[0];
  const px=pt=>(pt*PT).toFixed(2)+"px";
  r.style.setProperty("--size",px(st.kpt));r.style.setProperty("--esize",px(st.ept));r.style.setProperty("--msize",px(st.mpt));
  r.style.setProperty("--hand",`"${h[0]}","Gowun Batang",cursive`);
  r.style.setProperty("--hs",h[2]);r.style.setProperty("--hw",h[3]);
  r.style.setProperty("--rko",`"${st.kf}","Noto Serif KR",serif`);r.style.setProperty("--ren",`"${st.ef}",Georgia,serif`);r.style.setProperty("--rkw",st.kb?700:400);
  r.style.setProperty("--efs",ef[3]);
  r.dataset.skin=skinId();
  inkGap();
  setThemeColor(getComputedStyle(r).getPropertyValue("--bg").trim());
}
/* 한/Eng 보기에서 영어 줄 첫 글자가 한글 줄보다 왼쪽으로 튀어나와 보이는 것 맞추기(2026-12-18)
   글꼴마다 글자 왼쪽에 빈 틈이 있는데 한글 글꼴이 영어보다 커요. 글자들의 평균 틈(글자 크기에 대한 비율)을 재서
   --kink(한글)·--eink(영어)로 두면 css/read.css가 그 차이만큼 영어 줄을 오른쪽으로 들여요.
   굵은 한글 줄은 눈으로 볼 때 경계가 조금 더 안쪽에 있어 보여서, 한글 글자 크기의 4%만큼 더 들여요(폰 사진으로 맞춤) */
function inkGap(){
  const kf=`${st.kb?700:400} 100px "${st.kf}"`,ef=`400 100px "${st.ef}"`,r=document.documentElement.style;
  const avg=(font,chars)=>{const c=(inkGap.c||=document.createElement("canvas").getContext("2d"));c.font=font;
    return [...chars].reduce((s,ch)=>s-c.measureText(ch).actualBoundingBoxLeft,0)/chars.length/100};
  const set=()=>{try{r.setProperty("--kink",avg(kf,"내것몸줄없사하그이여너주모구우저아나또만").toFixed(4));r.setProperty("--eink",avg(ef,"Iabtnhwsoefgdmpcly").toFixed(4))}catch{}};
  if(!document.fonts?.load)return;
  Promise.all([document.fonts.load(kf,"내것몸줄없사하그이여너주모구우저아나또만"),document.fonts.load(ef,"Iabtnhwsoefgdmpcly")]).then(set,set);
}
// 폰 맨 위 띠 색 = 지금 화면 배경색(어두운 화면에서 띠만 밝게 보이지 않게, 2026-12-17)
function setThemeColor(color){
  if(!color)return;
  let m=document.querySelector('meta[name="theme-color"]');
  if(!m){m=document.createElement("meta");m.name="theme-color";document.head.append(m)}
  m.content=color;
}
sysDark.addEventListener?.("change",()=>{if(st.skin==="auto")applyLook()});
new MutationObserver(()=>{if(st.skin==="auto")applyLook()}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
/* 글꼴 고르기 창(보기 설정 위에 뜨는 가운데 팝업): [한글|English|메모] 탭, 한글만 '굵게', 아래 미리보기. 적용을 눌러야 바뀌어요 */
function openFontPicker(done){
  const pick={kf:st.kf,ef:st.ef,kb:st.kb,hand:st.hand};
  let lang="ko";
  const close=()=>{shade.remove();box.remove()};
  const shade=el("div",{className:"fpk-shade",onclick:close});
  const tabs=el("div",{className:"fpk-tabs"}),grid=el("div",{className:"fpk-grid"});
  const chk=el("button",{className:"fpk-chk",onclick:()=>{pick.kb=!pick.kb;draw()}},el("i"),"굵게");
  chk.setAttribute("role","checkbox");
  const subText=el("small");
  const pvK=el("p",{className:"k",textContent:"태초에 하나님이 천지를 창조하시니라"});
  const pvM=el("div",{className:"m",textContent:"메모 · 은혜 가득한 하루"});
  const pvE=el("p",{className:"e",textContent:"In the beginning God created the heavens and the earth."});
  const x=el("button",{className:"fpk-x",textContent:"✕",onclick:close});x.setAttribute("aria-label","닫기");
  const box=el("div",{className:"fpk"},
    el("div",{className:"fpk-bar"},el("b",{textContent:"글꼴 고르기"}),x),
    tabs,el("div",{className:"fpk-bar fpk-sub"},subText,chk),grid,
    el("div",{className:"fpk-pv"},el("small",{textContent:"미리보기"}),pvK,pvM,pvE),
    el("div",{className:"fpk-bar",style:"gap:8px"},el("button",{textContent:"취소",style:"flex:1",onclick:close}),
      el("button",{className:"on",textContent:"적용",style:"flex:2",onclick:()=>{Object.assign(st,pick);close();done()}})));
  box.setAttribute("role","dialog");box.setAttribute("aria-label","글꼴 고르기");
  const TABS=[["ko","한글"],["en","English"],["memo","메모"]];
  TABS.forEach(([k,n])=>tabs.append(el("button",{textContent:n,onclick:()=>{lang=k;draw()}})));
  function draw(){
    [...tabs.children].forEach((b,i)=>b.classList.toggle("on",TABS[i][0]===lang));
    chk.style.visibility=lang==="ko"?"visible":"hidden";   // 굵게는 한글만
    chk.classList.toggle("checked",pick.kb);chk.setAttribute("aria-checked",String(pick.kb));
    subText.textContent=lang==="memo"?"메모 손글씨 · 견본 크기는 비슷하게 맞췄어요":"견본 글자는 22px 기준으로 보여요";
    grid.textContent="";
    if(lang==="memo")HANDS.forEach(([f,name,s,w])=>grid.append(el("button",{className:"fpk-opt"+(f===pick.hand?" sel":""),onclick:()=>{pick.hand=f;draw()}},
      el("span",{textContent:"은혜 가득한 하루",style:`font:${w} ${(18*s).toFixed(1)}px/1.2 "${f}",cursive`}),el("small",{textContent:name}))));
    else (lang==="ko"?KFONTS:EFONTS).forEach(([f,name,,s])=>grid.append(el("button",{className:"fpk-opt"+(f===(lang==="ko"?pick.kf:pick.ef)?" sel":""),onclick:()=>{lang==="ko"?pick.kf=f:pick.ef=f;draw()}},
      el("span",{textContent:lang==="ko"?"가나다 은혜":"Grace",style:`font-family:"${f}";font-weight:${lang==="ko"&&pick.kb?700:400};font-size:${lang==="en"?(22*(s||1)).toFixed(1):22}px`}),el("small",{textContent:name}))));
    const ef=EFONTS.find(f=>f[0]===pick.ef)||EFONTS[0],h=HANDS.find(f=>f[0]===pick.hand)||HANDS[0];
    // 미리보기 크기는 보기 설정에서 정한 크기 그대로(한글 kpt / 메모 mpt / 영어 ept, 글꼴별 겉보기 보정 포함)
    pvK.style.fontFamily=`"${pick.kf}"`;pvK.style.fontWeight=pick.kb?700:400;pvK.style.fontSize=(st.kpt*PT).toFixed(2)+"px";
    pvE.style.fontFamily=`"${pick.ef}"`;pvE.style.fontSize=(st.ept*PT*ef[3]).toFixed(2)+"px";pvE.style.lineHeight=(st.ept*PT*1.5).toFixed(2)+"px";
    pvM.style.font=`${h[3]} ${(st.mpt*PT*h[2]).toFixed(2)}px/${(st.mpt*PT*1.2).toFixed(2)}px "${h[0]}",cursive`;   // 줄 간격은 글꼴과 상관없이 같게
  }
  draw();
  document.body.append(shade,box);
}
function openSettings(){
  const hd=t=>el("h3",{className:"sh",textContent:t});
  const prev=el("div",{className:"v pair prev"},el("span",{className:"n",textContent:"1"}),el("div",{},
    el("p",{className:"ko",textContent:"태초에 하나님이 창조하시니라"}),
    el("button",{className:"memo m0",textContent:"메모 · 은혜 가득한 하루"}),
    el("button",{className:"memo m1",textContent:"memo · grace and peace"}),
    el("p",{className:"en",textContent:"In the beginning God created"})));
  // 크기 조절 한 묶음: [작게] 16pt [크게]. key = kpt(한글) / ept(영어) / mpt(메모)
  const labels={};
  const ctl=(key,minus,plus,name)=>{
    const bump=d=>{const [lo,hi]=SIZES[key];st[key]=Math.max(lo,Math.min(hi,st[key]+d));rememberRatio();changed()};
    const b=(d,kids,t)=>{const x=el("button",{className:"sz",onclick:()=>bump(d)},...kids);x.setAttribute("aria-label",`${name} ${t}`);return x};
    labels[key]=el("span",{className:"sz-label"});
    return el("div",{className:"ctl"},b(-1,minus,"작게"),labels[key],b(1,plus,"크게"));
  };
  const g=(t,s,f="")=>el("span",{textContent:t,style:`font-size:${s}px;${f}`});
  const SERIF="font-family:'Source Serif 4',Georgia,serif",HANDF=()=>`font-family:"${st.hand}",cursive;font-weight:400`;
  const fontBtn=el("button",{className:"font-pick",onclick:()=>openFontPicker(changed)},el("b",{className:"aa",textContent:"Aa"}),"글꼴 선택");
  const handM=g("손",17),handP=g("손",22);
  // 배치(제이쌤 확정): [글꼴 | 한글 크기] / [메모 크기 | 영어 크기]
  const sizes=el("div",{className:"size-grid"},
    hd("글꼴"),hd("한글 크기"),
    fontBtn,ctl("kpt",[g("가",13),"−"],["+",g("가",16)],"한글 글자"),
    hd("메모 크기"),hd("영어 크기"),
    ctl("mpt",[handM,"−"],["+",handP],"메모 글자"),
    ctl("ept",[g("a",13,SERIF),"−"],["+",g("a",18,SERIF)],"영어 글자"));   // 대문자 A 대신 작은 a 둘(크기만 다르게, 2026-12-17)
  const head=el("div",{className:"stk"},
    el("div",{className:"row settings-title"},
      el("div",{className:"settings-title-label"},$("#aa .gear-icon").cloneNode(true),el("b",{textContent:"화면 설정"})),
      el("button",{textContent:"닫기",onclick:closePop})));
  const tag=(b,k,v)=>{b.dataset[k]=v;return b};
  const sw=([k,n,bg,ink,acc])=>{const b=el("button",{className:"sw",onclick:()=>{   // 밝은 색은 밝은 쪽, 어두운 색은 어두운 쪽만 바꿔요. 수동이면 고른 쪽 화면으로
      if(LIGHTS.includes(k)){st.light=k;if(st.skin==="dark")st.skin="light"}else{st.dark=k;if(st.skin==="light")st.skin="dark"}changed()}},el("b",{textContent:"가나다"}),el("i"),el("small",{textContent:n}));b.style.cssText=`--sw-bg:${bg};--sw-ink:${ink};--sw-acc:${acc}`;b.setAttribute("aria-label",n+" 화면 색");return tag(b,"k",k)};
  // 자동: 가운데 사선을 기준으로 왼쪽 아이보리 / 오른쪽 남색, 글자도 같은 선에서 색이 바뀌어요
  // [↻ 자동-폰설정]: '-폰설정'은 작게(B안, 2026-12-18). 폰(터치 + 화면 짧은 쪽 600px 미만)이면 '폰설정', 태블릿·컴퓨터면 '기기설정'
  const isPhone=matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<600;
  const auto=el("button",{className:"opt auto-skin",onclick:()=>{st.skin="auto";changed()}},el("span",{},"↻ 자동",el("small",{className:"auto-sub",textContent:isPhone?"-폰설정":"-기기설정"})));
  // 수동: 누를 때마다 다크 ↔ 브라이트. 켜져 있으면 지금 고른 색(바탕·글자)으로 보이고 앞에 ☀/☾
  const manIcon=el("i",{className:"man-ic"}),manual=el("button",{className:"opt man-skin",onclick:()=>{st.skin=st.skin==="dark"?"light":"dark";changed()}},manIcon,"수동 설정");
  const fxs=FX.map(f=>tag(el("button",{className:"opt",textContent:FXN[f],onclick:()=>{st.fx=f;changed()}}),"f",f));
  const body=el("div",{className:"sbody"},
    el("h3",{className:"sh",textContent:"글자 설정",style:"color:var(--ink);font-size:15px"}),sizes,prev,
    hd("화면 색"),el("div",{className:"grid two skin-mode"},auto,manual),el("div",{className:"grid"},...SKINS.slice(0,3).map(sw)),el("div",{className:"grid"},...SKINS.slice(3).map(sw)),
    ...(IS_SAMSUNG?[el("p",{className:"samsung-tip",textContent:"삼성 인터넷에서 화면이 너무 어둡거나 글씨가 안 보이면: 아래 메뉴(≡) → '밝게 보기'를 눌러 주세요. 폰이 다크 모드면 앱이 알아서 어두운 화면으로 보여 줘요."})]:[]),
    hd("페이지 넘김 효과"),el("div",{className:"grid two"},...fxs),
    // 맨 아래 작게: 지금 버전 · 서버(깃허브) 버전. 서버가 더 새것일 때만 [최신 버전 받기](2026-12-17)
    verRow());
  popup(head,body);
  const pop=$("#pop");pop.classList.add("lite");$("#pop-backdrop").classList.add("lite");pop.querySelector(".box").classList.add("fixed");
  const sync=()=>{
    for(const k in labels){labels[k].textContent="";labels[k].append(String(st[k]),el("small",{textContent:"pt"}))}
    handM.style.cssText=`font-size:17px;${HANDF()}`;handP.style.cssText=`font-size:22px;${HANDF()}`;   // '손'은 고른 손글씨로
    const on=(a,k,v)=>pop.querySelectorAll(`[data-${a}]`).forEach(b=>b.classList.toggle("on",b.dataset[a]===String(v)));
    pop.querySelectorAll("[data-k]").forEach(b=>b.classList.toggle("on",b.dataset.k===st.light||b.dataset.k===st.dark));   // 밝은 줄 하나, 어두운 줄 하나
    auto.classList.toggle("on",st.skin==="auto");
    const man=st.skin!=="auto",ms=SKINS.find(x=>x[0]===skinId());
    manual.classList.toggle("on",man);manIcon.textContent=man?(st.skin==="dark"?"☾":"☀"):"◐";
    manual.style.cssText=man?`--sw-bg:${ms[2]};--sw-ink:${ms[3]};--sw-acc:${ms[4]}`:"";
    manual.setAttribute("aria-label",man?`수동 설정: 지금 ${st.skin==="dark"?"다크":"브라이트"}, 누르면 ${st.skin==="dark"?"브라이트":"다크"}로`:"수동 설정");
    on("f","f",st.fx);
  };
  function changed(){stash("pos",st);applyLook();sync()}
  sync();
}

/* 안내 팝업: 읽기 화면에 들어오면 아래쪽에 떠 있다가, 화면을 터치하면 천천히 사라져요 */
function showHint(){
  if(tab!=="read"||sel.size||cardV!==null)return;
  $("#hint").classList.remove("slow");
  $("#hint").classList.add("show");
}
// 안내가 떠 있을 때 화면을 누르면 안내는 바로 꺼지고, 그 터치로는 구절이 선택되지 않아요(hintTap, 2026-12-17)
let hintTap=false;
document.addEventListener("pointerdown",()=>{
  const h=$("#hint");hintTap=h.classList.contains("show");if(!hintTap)return;
  h.classList.remove("slow","show");h.classList.add("now");void h.offsetWidth;h.classList.remove("now");
},{capture:true,passive:true});

/* 삼성 인터넷 '어둡게 보기' 안내(2026-12-18): 이 기능은 앱이 그린 어두운 화면 위에 한 번 더 어둡게 칠해요(color-scheme 알림도 안 들어요).
   앱은 그 메뉴가 켜졌는지 알 수 없어서, 삼성 인터넷 + 어두운 화면일 때 한 번만 알려 줘요. 화면 설정 '화면 색' 아래에도 늘 한 줄 있어요 */
const IS_SAMSUNG=/SamsungBrowser/i.test(navigator.userAgent);
function samsungDarkTip(){
  if(!IS_SAMSUNG||!sysDark.matches||load("samsungTip",false)||!$("#pop").hidden||cardV!==null)return;
  stash("samsungTip",true);
  popup(el("b",{className:"icon-heading",textContent:"화면이 너무 어둡게 보이나요?"}),
    el("p",{className:"samsung-tip-body",textContent:"삼성 인터넷의 '어둡게 보기'가 켜져 있으면, 이 앱의 어두운 화면 위에 한 번 더 어둡게 칠해져서 글씨가 잘 안 보일 수 있어요."}),
    el("p",{className:"samsung-tip-body"},"아래 메뉴(≡)에서 ",el("b",{textContent:"'밝게 보기'"}),"를 눌러 주세요. 폰이 다크 모드면 앱이 알아서 어두운 화면으로 보여 줘요."),
    el("p",{className:"samsung-tip-body small",textContent:"이 안내는 한 번만 떠요. 화면 설정(⚙ Aa) '화면 색' 아래에서 다시 볼 수 있어요."}),
    el("button",{className:"on",textContent:"알겠어요",onclick:closePop}));
}
setTimeout(samsungDarkTip,1800);
