/* 별성경 — js/setpanel.js : 위에서 내려오는 설정창 + 상세 상자(색상·크기·속도) (2026-12-26 제이쌤 확정 시안)
   통독모드와 일반읽기가 같이 쓰는 파일이에요(모양은 css/setpanel.css).
   · 위 바(#sp-bar) 손잡이를 아래로 끌면 손가락을 따라 내려와 글을 덮음(30% 넘게 또는 빠르게 = 열림). 그냥 누르면 살짝 흔들려 '끌어 보세요'
   · 닫기 = 밑 손잡이를 위로 끌거나 누르기, 설정창 밖을 만지기·휠, 폰 ◁
   · 글을 거슬러 올릴 때 설정창 끝이 살짝 나왔다 들어감(peek) — 이렇게는 안 열림, 자동넘김 중엔 안 나옴
   · 바꾼 값은 [적용] 없이 바로. 값은 두 모드가 같이 씀(js/core.js LOOK_KEYS)
   createSetPanel({bar, orb, isAuto, onResize, beforeDelete}) → {open, close, back, paint, isOpen}
     onResize = 글자 크기·글꼴이 바뀐 뒤(읽던 줄 다시 맞추기), beforeDelete = AI 엔진을 지우기 직전(읽어주기 멈추기)
     extra = 세 칸 밑에 더 넣을 것, onOpen = 열릴 때마다, lang() = 읽어 줄 언어, isVoice() = 읽어 주는 중인가
   · box("speed"(= '자동설정'), "low"|"card") = 자동넘김·읽어주기 버튼을 길게 눌렀을 때 상자만 바로(설정창 없이, 아래 메뉴 바로 위 | 카드 위) — 2026-12-28 두 창을 하나로 */
const SP_SPD=[.8,1,1.2,1.4,1.6];
const SP_GEAR='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.3 7.3 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.78a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.55-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.05.31-.07.63-.07.94s.02.63.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.21.36.3.61.22l2.39-.96c.49.38 1.03.7 1.62.94l.36 2.54c.04.24.25.42.49.42h3.78c.24 0 .45-.18.49-.42l.36-2.54c.59-.24 1.13-.55 1.62-.94l2.39.96c.23.09.49 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>';
const SP_VOL=w=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${w?'<path d="M16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>':""}</svg>`;
const SP_SUN='<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.85 1.85M16.85 16.85l1.85 1.85M5.3 18.7l1.85-1.85M16.85 7.15l1.85-1.85"/>',SP_ARC='<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 3.8v3.6h-3.6"/>';
// 상자 제목 아이콘(2026-12-29 제이쌤): 색상 = 팔레트, 글꼴 설정 = 큰 가·작은 가, 자동설정 = 자동넘김 버튼의 A 화살표
const SP_TI={bible:'<path d="M12 6.2C10.2 4.9 7.6 4.4 3.6 4.6v13.6c4-.2 6.6.3 8.4 1.6 1.8-1.3 4.4-1.8 8.4-1.6V4.6c-4-.2-6.6.3-8.4 1.6z"/><path d="M12 6.2v13.6"/>',
  color:'<path d="M12 3.2a8.8 8.8 0 0 0 0 17.6c1.5 0 2-1 1.6-2.1-.5-1.4.3-2.6 1.8-2.6h2c2 0 3.4-1.4 3.4-3.6 0-5.2-4-9.3-8.8-9.3z"/><g fill="currentColor" stroke="none"><circle cx="7.4" cy="12.4" r="1.35"/><circle cx="9.4" cy="8" r="1.35"/><circle cx="14" cy="7.2" r="1.35"/><circle cx="17.3" cy="10.6" r="1.35"/></g>',
  size:'<path d="M2.6 19 8.2 5h.6l5.6 14M4.6 14.4h7.8"/><path d="M20.6 12.6V19M20.6 15.8a2.9 3.2 0 1 1-5.8 0 2.9 3.2 0 0 1 5.8 0z"/>',
  speed:'<path d="M4.8 9.2A7.6 7.6 0 0 1 18.4 7.2"/><path d="M18.8 3.9v3.6h-3.6"/><path d="M19.2 14.8a7.6 7.6 0 0 1-13.6 2"/><path d="M5.2 20.1v-3.6h3.6"/><text x="12" y="15.3" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor" stroke="none">A</text>'};
const SP_FONT={ko:["kf",KFONTS,"한글","kb"],en:["ef",EFONTS,"Eng","eb"],memo:["hand",HANDS,"메모","hb"]};
function createSetPanel({bar,orb=null,bible=null,isAuto=()=>false,onResize=()=>{},beforeDelete=()=>{},extra=null,onOpen=()=>{},lang=()=>"ko",isVoice=()=>false}){
  bar.innerHTML='<i></i>';bar.setAttribute("role","button");bar.tabIndex=0;bar.setAttribute("aria-label","설정 열기(아래로 끌기)");
  const cell=(t,k,mid,sub)=>`<div class="cel"><div class="ct">${t}<button type="button" class="gear" data-d="${k}" aria-label="${t} 상세 설정">${SP_GEAR}</button></div>${mid}<div class="sub" data-s="${k}"></div></div>`;
  const wrap=el("div",{id:"sp-wrap"});
  wrap.innerHTML=`<div id="sp"><div class="in"><div class="g">
${cell("색상","color",'<div class="togs"></div>')}
${cell("크기","size",'<div class="pair"><button type="button" class="b" data-k="-1" aria-label="글자 작게">가<small>−</small></button><button type="button" class="b" data-k="1" aria-label="글자 크게"><small>+</small>가</button></div>')}
${cell("속도","speed",'<div class="pair"><button type="button" class="b" data-v="-1" aria-label="느리게">−</button><button type="button" class="b" data-v="1" aria-label="빠르게">+</button></div>')}
</div><div class="pgrip" role="button" tabindex="0" aria-label="설정 접기"><i></i></div></div></div>`;
  if(extra)wrap.querySelector(".pgrip").before(extra);   // 화면마다 더 넣을 줄(일반읽기 = 언어)
  const mask=el("div",{id:"sp-mask"}),det=el("div",{id:"sp-det"}),db=el("div",{className:"db"});det.setAttribute("role","dialog");det.inert=true;
  document.body.append(wrap,mask,det);
  const sp=wrap.firstElementChild,q=s=>sp.querySelector(s),pg=q(".pgrip");sp.inert=true;
  const isDark=()=>DARKS.includes(skinId()),skin=k=>SKINS.find(x=>x[0]===k)||SKINS[0];
  const spd=()=>{const s=+st.ttsSpd||1;return SP_SPD.reduce((a,x)=>Math.abs(x-s)<Math.abs(a-s)?x:a)};
  const save=()=>stash("pos",st);

  /* 화면 색 토글(2026-12-23 제이쌤 모양): 왼쪽 = 고른 밝은 색, 오른쪽 = 고른 어두운 색, 사선이 미끄러지듯 움직임.
     밝으면 사선이 오른쪽 + 왼쪽 위 글로우 / 어두우면 사선이 왼쪽 + 오른쪽 아래 글로우. 자동이면 구석에 금색 ↻
     누름 = 밝게↔어둡게(수동), 길게 누름 = 다시 자동. 설정창과 색상 상자에 하나씩, 똑같이 */
  const togs=[makeTog(),makeTog()];
  function makeTog(){
    const sun=`<svg viewBox="0 0 24 24">${SP_SUN}</svg>`,arc=`<svg viewBox="0 0 24 24">${SP_ARC}</svg>`;
    const w=el("div",{className:"togw"});w.innerHTML=`<button type="button" class="tog"><i class="l">${sun}</i><i class="r">${sun}</i></button><span class="bdg" aria-hidden="true">${arc}</span><span class="tip">${arc}다시 길게 누르면 자동</span>`;
    const b=w.firstElementChild,tip=w.lastElementChild;let tm=0,held=false,tipT=0;
    b.addEventListener("pointerdown",()=>{held=false;clearTimeout(tm);tm=setTimeout(()=>{held=true;navigator.vibrate?.(15);tip.classList.remove("on");st.skin="auto";look();toast("화면 색 자동(폰 설정)으로 돌아왔어요",2200)},550)});
    for(const k of ["pointerup","pointercancel","pointerleave"])b.addEventListener(k,()=>clearTimeout(tm));
    b.addEventListener("contextmenu",e=>e.preventDefault());
    b.onclick=()=>{if(held){held=false;return}
      const was=st.skin==="auto";st.skin=isDark()?"light":"dark";look();
      if(was){tip.classList.add("on");clearTimeout(tipT);tipT=setTimeout(()=>tip.classList.remove("on"),2400)}};
    return w;
  }
  q(".togs").append(togs[0]);
  function paintTogs(){
    const L=skin(st.light),D=skin(st.dark),auto=st.skin==="auto",dark=isDark();
    for(const w of togs){const b=w.firstElementChild;b.style.cssText=`--tl-bg:${L[2]};--tl-ink:${L[3]};--td-bg:${D[2]};--td-ink:${D[3]}`;
      w.classList.toggle("auto",auto);w.classList.toggle("dk",dark);
      b.setAttribute("aria-label",`화면 색: ${auto?"자동, ":""}지금 ${dark?"어둡게":"밝게"}(누르면 바꿈, 길게 누르면 자동)`)}
  }

  // ── 세 칸 모양 ──
  function paint(){
    paintTogs();
    q("[data-s=color]").textContent=st.skin==="auto"?"자동(폰 설정)":"수동";
    q("[data-s=size]").textContent=st.kpt+"pt";q("[data-s=speed]").textContent=spd().toFixed(1);
    if(dk==="color"&&det.contains(togs[1]))paintColor();else if(dk)paintDet();
  }
  const look=()=>{save();applyLook();paint()};
  const resized=()=>requestAnimationFrame(()=>onResize());
  const setSpd=n=>{st.ttsSpd=st.raSpd=n;save();paint()};   // 속도 하나 = 자동넘김·읽어주기 같이
  sp.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const [lo,hi]=SIZES.kpt,n=Math.max(lo,Math.min(hi,st.kpt+ +b.dataset.k));if(n===st.kpt)return;st.kpt=n;rememberRatio();look();resized()});
  sp.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>setSpd(SP_SPD[Math.max(0,Math.min(SP_SPD.length-1,SP_SPD.indexOf(spd())+ +b.dataset.v))]));
  sysDark.addEventListener?.("change",()=>setTimeout(paint));

  // ── 열고 닫기 ──
  let open=false,drag=null,lift=null;
  const H=()=>sp.offsetHeight;
  const free=()=>{sp.classList.remove("drag");bar.classList.remove("drag");sp.style.transform=""};
  function follow(d){sp.classList.add("drag");bar.classList.add("drag");sp.style.transform=`translateY(${Math.min(0,d-H())}px)`;orb?.up(d>H()*.4)}
  function show(){clearTimeout(nudgeT);open=true;onOpen();paint();free();sp.inert=false;sp.classList.add("on");bar.classList.add("on");orb?.up(true)}
  function close(){closeDet();free();orb?.up(false);open=false;sp.inert=true;sp.classList.remove("on");bar.classList.remove("on")}
  let nudgeT=0;
  function nudge(){bar.classList.remove("nudge");void bar.offsetWidth;bar.classList.add("nudge");follow(14);clearTimeout(nudgeT);nudgeT=setTimeout(close,260)}
  bar.addEventListener("pointerdown",e=>{if(e.button>0)return;clearTimeout(nudgeT);if(open){close();return}paint();drag={y:e.clientY,d:0,t:performance.now()};bar.setPointerCapture(e.pointerId)});
  bar.addEventListener("pointermove",e=>{if(!drag)return;drag.d=Math.max(0,e.clientY-drag.y);follow(drag.d)});
  const drop=()=>{if(!drag)return;const {d,t}=drag;drag=null;const fast=d/(performance.now()-t)>.5;
    if(d>H()*.3||(fast&&d>30))show();else if(d<6)nudge();else close()};
  bar.addEventListener("pointerup",drop);bar.addEventListener("pointercancel",()=>{if(drag){drag=null;close()}});
  bar.addEventListener("wheel",e=>{e.preventDefault();if(e.deltaY<0&&!open)show();else if(e.deltaY>0&&open)close()},{passive:false});
  bar.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open?close():show()}});
  pg.addEventListener("pointerdown",e=>{lift={y:e.clientY,d:0};pg.setPointerCapture(e.pointerId)});
  pg.addEventListener("pointermove",e=>{if(!lift)return;lift.d=Math.min(0,e.clientY-lift.y);sp.classList.add("drag");sp.style.transform=`translateY(${lift.d}px)`});
  const put=()=>{if(!lift)return;const d=-lift.d;lift=null;if(d<6||d>H()*.25)close();else free()};
  pg.addEventListener("pointerup",put);pg.addEventListener("pointercancel",()=>{if(lift){lift=null;free()}});
  pg.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();close();bar.focus()}});
  const outside=e=>open&&!e.target.closest?.("#sp,#sp-det,#sp-mask,#sp-bar,.ask-box,.ask-shade");
  let shut=false;   // 지금 터치가 설정창을 닫은 터치인지 → 그 터치로는 구절을 고르지 않음(js/read.js bindRow, 2026-12-30 제이쌤)
  document.addEventListener("pointerdown",e=>{shut=outside(e);if(shut)close()},true);
  addEventListener("wheel",e=>{if(outside(e))close()},{capture:true,passive:true});

  // ── 살짝 보여 주기: 손으로 글을 거슬러 올릴 때만(앱이 스스로 움직인 스크롤에는 안 나옴) ──
  let lastY=scrollY,peekT=0,peeking=false,handT=-1e9,tY=null;
  const unpeek=()=>{if(!peeking)return;peeking=false;if(!open&&!drag)free()};
  function peek(px){
    if(open||drag||isAuto()||document.querySelector("#sheet:not([hidden]),#search:not([hidden]),#cards:not([hidden]),#pop:not([hidden])"))return;
    peeking=true;sp.classList.remove("drag");sp.style.transform=`translateY(${px-H()}px)`;clearTimeout(peekT);peekT=setTimeout(unpeek,420);
  }
  const inMain=e=>e.target.closest?.("#main");
  document.addEventListener("touchstart",e=>{handT=performance.now();tY=inMain(e)&&e.touches.length===1?e.touches[0].clientY:null},{capture:true,passive:true});
  document.addEventListener("touchmove",e=>{handT=performance.now();if(tY===null||e.touches.length>1)return;
    if(scrollY>0){tY=e.touches[0].clientY;return}   // 맨 위에 닿은 뒤부터 잰 거리
    const d=e.touches[0].clientY-tY;if(d>4)peek(Math.min(36,12+d*.2))},{capture:true,passive:true});
  addEventListener("wheel",e=>{handT=performance.now();if(e.deltaY<0&&scrollY<=0&&inMain(e))peek(30)},{passive:true});
  addEventListener("scroll",()=>{const y=scrollY;if(y<lastY-1&&performance.now()-handT<900)peek(Math.min(30,8+(lastY-y)*.6));lastY=y},{passive:true});

  // ── 상세 상자 ──
  let dk=null,font=null,del=false,poll=0,err="",vo=null,voLang="ko";
  function openDet(k,at=""){dk=k;font=null;del=false;err="";
    det.classList.toggle("low",at==="low");for(const n of [det,mask])n.classList.toggle("card",at==="card");
    if(at==="low")det.style.setProperty("--lo",Math.round(innerHeight-$("nav").getBoundingClientRect().top+8)+"px");
    if(k==="speed"){voLang=langOf(lang());vo=ttsVoicePart({lang:voLang,playing:isVoice,onSwitch:paintDet})}   // 열 때마다 새로(읽던 절·언어에 맞게)
    paintDet();db.scrollTop=0;if(k==="color")fxPlay();det.inert=false;det.classList.add("on");mask.classList.add("on");gears();
    if(k==="speed"&&ttsPack.ok)ttsPack.have().then(()=>{if(dk==="speed")paintDet()})}
  function closeDet(){if(!dk)return;dk=font=null;det.inert=true;det.classList.remove("on");mask.classList.remove("on");gears()}
  // 장넘김 효과 미리 보기(2026-12-29 제이쌤): 버튼 안 작은 화면이 2초 동안 두 번 넘어감. 상자가 열리면 둘 다, 누르면 그 버튼만(css .fxv.play)
  const fxPlay=k=>det.querySelectorAll(".fxv"+(k?"."+k:"")).forEach(v=>{v.classList.remove("play");void v.offsetWidth;v.classList.add("play")});
  const gears=()=>sp.querySelectorAll(".gear").forEach(g=>g.classList.toggle("on",g.dataset.d===dk));
  sp.querySelectorAll(".gear").forEach(g=>g.onclick=()=>openDet(g.dataset.d));
  mask.onclick=closeDet;
  const on=c=>c?" on":"";
  const opt=(t,c,a)=>`<button type="button" class="opt${on(c)}" aria-pressed="${!!c}" ${a}>${t}</button>`;
  const autoT=()=>st.skin==="auto"?"수동 설정":"↻ 자동<small>-폰설정</small>";   // 버튼 글자 = 누르면 될 것(2026-12-29 제이쌤). 지금 자동인지는 해 토글 구석의 금색 ↻로
  const sw=([k,n,bg,ink])=>`<button type="button" class="sw${on((LIGHTS.includes(k)?st.light:st.dark)===k)}" data-skin="${k}" style="--sb:${bg};--si:${ink}" aria-label="${n} 화면 색"><b>가나다</b><small>${n}</small></button>`;
  const rng=(id,name,lo,hi,v,s,l)=>`<div class="rg"><span>${s}</span><input type="range" data-r="${id}" min="${lo}" max="${hi}" step="1" value="${v}" aria-label="${name}"><span>${l}</span></div>`;
  const size=(k,name,ch,a,b,fam)=>`<div class="lab c">${name} 크기</div>`+rng(k,name+" 크기",SIZES[k][0],SIZES[k][1],st[k],...[a,b].map(p=>`<span style="font:400 ${p}px/1 ${fam}">${ch}</span>`));
  function engine(end){   // 아직 안 받았으면 받기 칸을 목소리 위에, 다 받았으면 맨 아래 출처·지우기 줄만(end)
    if(!ttsPack.ok)return end?"":`<div class="eng"><b>AI 목소리</b><p>이 기기에서는 AI 목소리를 쓸 수 없어서 기기 음성으로 읽어요.</p></div>`;
    const mb=ttsPack.mb,busy=ttsPack.busy,have=ttsPack.known;
    const foot=`<div class="ai"><span>${AI.notice.replace("\n","<br>")}</span>${have&&!busy?`<button type="button" class="del" data-a="del">${del?"한 번 더 누르면 지워요":`엔진 지우기(${mb}MB)`}</button>`:""}</div>`;
    if(end)return foot;
    if(have&&!busy)return "";
    return `<div class="lab">AI 목소리 엔진</div><div class="eng"><b>Supertonic 3 · 약 ${mb}MB</b><button type="button" class="go${have?" done":""}" data-a="get"${have||busy?" disabled":""}>${have?"받음 ✓":busy?"받는 중…":err?"이어서 받기":"받기"}</button><div class="prog${busy?" on":""}"><i style="width:${ttsPack.pct}%"></i></div>
<p>${err||"폰 안에서 만드는 AI 목소리예요. 처음 한 번만 받으면 인터넷 없이도 읽어 줘요. 와이파이에서 받는 걸 권해요. 안 받으면 폰 기본 음성으로 읽어요."}</p></div>`;
  }
  function paintDet(){
    const name={color:"색상",size:"글꼴 설정",speed:"자동설정",bible:verOnly?"역본 설정":"역본설정"}[dk];let h="";const eng=voLang==="ko"&&(ttsAI()||!ttsPack.ok);
    if(dk==="color")h=`<div class="seg2 sk"><div class="skt"><div class="togs"></div><small>(길게 누르면 자동설정)</small></div><button type="button" class="opt" data-a="auto">${autoT()}</button></div>
<div class="lab">밝은 화면</div><div class="sws">${SKINS.slice(0,3).map(sw).join("")}</div><div class="lab">어두운 화면</div><div class="sws">${SKINS.slice(3).map(sw).join("")}</div>
<div class="lab">장넘김 효과</div><div class="seg2">${FX.map(k=>opt(`<span class="fxv ${k}" aria-hidden="true"><i>1</i><i>2</i><i>1</i></span>${FXN[k]}`,st.fx===k,`data-fx="${k}"`)).join("")}</div>`;
    else if(dk==="size"){
      const now=k=>{const [key,L]=SP_FONT[k];return L.find(x=>x[0]===st[key])||L[0]};
      h=`<div class="fb3">${Object.keys(SP_FONT).map(k=>`<button type="button" class="fb${on(font===k)}" data-font="${k}"><small>${SP_FONT[k][2]}</small><span style="font-family:'${now(k)[0]}'">${now(k)[1]}</span></button>`).join("")}</div>`;
      if(font){const [key,L,t,bold]=SP_FONT[font];h+=`<div class="fpop"><div class="ph"><b>${t} 글꼴</b><button type="button" class="chk${on(st[bold])}" data-a="bold" role="checkbox" aria-checked="${!!st[bold]}"><i></i>굵게</button></div>${L.map(f=>`<button type="button" class="fi${on(f[0]===st[key])}" data-f="${f[0]}"><span style="font-family:'${f[0]}';font-size:${font==="memo"?19:15}px">${f[1]}</span><small>${typeof f[2]==="string"?f[2]:""}</small></button>`).join("")}</div>`}
      h+=size("kpt","한글","가",12,20,"var(--rko)")+size("mpt","메모","손",15,22,"var(--hand)")+size("ept","영문","a",12,18,"var(--ren)")+
        `<div class="pv"><span class="n">3</span><div><p class="k">너희의 믿음의 역사와 사랑의 수고와…</p><p class="m">메모 · 믿음의 역사, 사랑의 수고</p><p class="e">your work of faith and labor of love</p></div></div>`;
    }else if(dk==="speed")h=`<div class="lab first">읽는 속도 <small>(자동넘김·읽어주기 같이)</small></div><div class="seg2 five">${SP_SPD.map(x=>opt(x.toFixed(1),x===spd(),`data-spd="${x}"`)).join("")}</div>
<div class="lab">소리 크기 <small>(앱 소리만 — 폰 볼륨은 폰 옆 버튼)</small></div>${rng("vol","소리 크기",0,100,Math.round(ttsVol()*100),SP_VOL(0),SP_VOL(1))}${eng?engine():""}<div class="vo"></div>${eng?engine(true):""}`;
    det.setAttribute("aria-label",name);
    const act=document.activeElement,keep=det.contains(act)?[...det.querySelectorAll("button,input")].indexOf(act):-1;
    det.innerHTML=`<div class="dh"><b><svg viewBox="0 0 24 24" aria-hidden="true">${SP_TI[dk]}</svg>${name}</b><button type="button" class="x" data-a="x" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;db.innerHTML=h;det.append(db);if(vo&&dk==="speed")db.querySelector(".vo").append(vo);
    if(dk==="color")det.querySelector(".togs").append(togs[1]);
    if(dk==="bible")db.append(bible);   // 역본 고르기(js/versions.js bibleParts)
    if(keep>=0)det.querySelectorAll("button,input")[keep]?.focus({preventScroll:true});   // 다시 그려도 키보드 자리 그대로
    scrollHint(db,{head:det.querySelector(".dh")})();   // 더있어요 신호: 상자가 길면 제목 밑 그림자·맨 아래 흐림
  }
  // 색상 상자는 다시 안 만들고 표시만 바꿈(다시 만들면 사선이 미끄러지는 움직임이 안 보임)
  function paintColor(){
    const mark=(b,c)=>{b.classList.toggle("on",c);if(b.hasAttribute("aria-pressed"))b.setAttribute("aria-pressed",String(c))};
    det.querySelector("[data-a=auto]").innerHTML=autoT();
    det.querySelectorAll("[data-skin]").forEach(b=>mark(b,b.dataset.skin===st.light||b.dataset.skin===st.dark));
    det.querySelectorAll("[data-fx]").forEach(b=>mark(b,b.dataset.fx===st.fx));
  }
  async function getEngine(){
    err="";clearInterval(poll);
    poll=setInterval(()=>{const i=det.querySelector(".prog i");if(i)i.style.width=ttsPack.pct+"%"},200);
    const job=ttsPack.get();paintDet();
    try{await job;st.ttsEng="ai";save();toast("AI 목소리를 받았어요")}
    catch(e){console.warn("AI 목소리 받기",e);err="받다가 멈췄어요. 받은 만큼은 남아 있어서 이어서 받아요.";if(dk!=="speed")toast("AI 목소리를 다 받지 못했어요")}
    finally{clearInterval(poll);if(dk==="speed")paintDet()}
  }
  det.addEventListener("click",async e=>{
    const b=e.target.closest("button");
    if(font&&!e.target.closest(".fpop,.fb")){font=null;paintDet();return}   // 글꼴 목록 밖을 누르면 목록만 닫힘
    if(!b)return;const a=b.dataset;
    if(a.a==="x")return closeDet();
    if(a.a==="auto"){st.skin=st.skin!=="auto"?"auto":isDark()?"dark":"light";return look()}   // 자동을 풀면 지금 보이는 색 그대로 수동
    if(a.skin){if(LIGHTS.includes(a.skin)){st.light=a.skin;if(st.skin==="dark")st.skin="light"}else{st.dark=a.skin;if(st.skin==="light")st.skin="dark"}return look()}
    if(a.fx){st.fx=a.fx;look();fxPlay(a.fx);return toast(a.fx==="slide"?"장이 바뀔 때 옆으로 밀려요":"새 장이 위로 덮여요")}
    if(a.font){font=font===a.font?null:a.font;return paintDet()}
    if(a.f){st[SP_FONT[font][0]]=a.f;font=null;look();return resized()}
    if(a.a==="bold"){const k=SP_FONT[font][3];st[k]=!st[k];look();return resized()}
    if(a.spd)return setSpd(+a.spd);
    if(a.a==="get")return getEngine();
    if(a.a==="del"){
      if(!del){del=true;return paintDet()}
      del=false;b.disabled=true;beforeDelete();
      try{await ttsPack.del();st.ttsEng="web";save();toast("엔진을 지웠어요. 이제 기기 음성으로 읽어요")}
      catch(x){console.warn(x);toast("엔진을 지우지 못했어요. 다시 해 주세요")}
      if(dk==="speed")paintDet();
    }
  });
  // 슬라이더: 끄는 동안 바로 보이고(상자는 다시 안 그림), 손을 떼면 저장하고 읽던 줄을 맞춤
  det.addEventListener("input",e=>{const k=e.target.dataset.r;if(!k)return;st[k]=+e.target.value;
    if(k==="vol"){ttsVolSet();return}applyLook();q("[data-s=size]").textContent=st.kpt+"pt"});
  det.addEventListener("change",e=>{const k=e.target.dataset.r;if(!k)return;if(k!=="vol"){rememberRatio();resized()}save()});
  paint();
  return {open:show,close,paint,box:openDet,get isOpen(){return open||!!dk},get shutTap(){return shut},
    back(){if(font){font=null;paintDet();return true}if(dk){closeDet();return true}if(open){close();return true}return false}};   // 폰 ◁·Esc: 글꼴 목록 → 상세 상자 → 설정창
}
