/* 별성경 — js/voice-follow.js : 맞추기 = '들은 글 → 지금 몇 절, 그 절의 몇 %' (2026-12-28, 듀클 요청문)
   듣는 엔진(js/voice.js 끝 '듣기')과 상관없이 글만 받아요. 화면도 몰라요 → 통독모드 👂, 나중에 암송모드·그룹통독도 이것을 써요.
   · vfStart(절 글 목록, {onPos(v,비율), onVerseDone(v), onSkip(v), onAmen()}, 시작 절=0, 언어="ko")   언어 = VF_LANG에 있는 것(ko·en·ja)
   · vfFeed(글, 확정여부, 다른 후보들=[], 듣기 번호=0)   글 = 이번 듣기가 시작된 뒤 지금까지 들은 글 전체
   · vfGoto(v) 손으로 체크해 넘어갔을 때   · vfStop()   · vfInfo() 시험 페이지용
   방법: (한글) 한글만 남겨 음절마다 자모(첫·가운뎃·끝소리)로 비교 → 최근 들은 글의 끝이 '지나온 60여 글자 ~ 다다음 절' 가운데 어디에 가장 잘 맞는지 찾음.
   (2026-12-30) 영어는 낱말마다, 일본어는 가나마다 비교 — 아래 '영어'·'일본어' 구역. 찾는 방법은 셋이 똑같음
   자리는 앞으로만 감(다시 읽어도 체크는 안 풀림). 느낌은 아래 VF 숫자만 고치면 돼요 */
const VF={
  need:.7,        // 체크 기준 '보통': 그 절 글자의 이만큼이 들리고
  cut:.5,         // 읽는 도중 듣기가 끊겼다 다시 켜진 절은 이만큼만 들려도 됨(그 사이 말은 못 들으니까 — 2026-12-29 제이쌤 폰 마 5:31이 69%)
  tail:.5,        // 끝 낱말(뒤 2~4글자)의 이만큼이 들리면 읽은 것
  near:2.6,       // 읽던 자리 바로 다음이면 이 점수부터 믿음(똑같은 글자 하나 = 1점)
  jump:5.5,       // 건너뛴 자리는 더 또렷해야 믿음
  gap:8,          // 이만큼(글자) 넘게 건너뛰면 '건너뛴 자리'
  next:6,         // 다음 절 글자가 이만큼 또렷이 맞으면 지금 절은 넘어감
  recent:60,      // 최근 들은 글자 몇 개로 맞추나
  ahead:2};       // 몇 절 앞까지 찾아보나
const VF_WILD=-1;   // 숫자("6일") = 아무 글자
const VF_AMEN=/[아하][멘맨면민맹]|에이멘|a+men/gi;
/* 언어마다 다른 숫자(min = 절이 아주 짧은 장(이름 목록)에서도 적어도 이만큼 앞까지 찾음 · 한글은 위 VF 그대로). 영어는 낱말 하나가 한 칸이라 작고, 일본어는 가나가 흔해서 조금 더 또렷해야 믿음 */
const VF_LANG={ko:{},
  en:{near:1.9,jump:4,gap:4,next:4,recent:30,far:.02,min:32},
  ja:{near:3.2,jump:7,gap:10,next:8,recent:60}};
const vfCan=lang=>lang in VF_LANG;
let vf=null,vfL="ko",vfN=VF;   // vfN = 지금 언어의 숫자
/* 글 → 칸 [{u:비교할 값, i, j}] (i~j = 글에서의 자리, 화면의 초록 칠이 씀). 양쪽(본문·들은 글)을 늘 같은 규칙으로 */
function vfUnits(t,lang="ko"){
  t=String(t||"");const o=[];
  if(lang==="ko"){for(const m of t.matchAll(/[가-힣]|\d+/g))o.push({u:m[0]>="가"?m[0].charCodeAt(0)-0xac00:VF_WILD,i:m.index,j:m.index+m[0].length});return o}
  if(lang==="ja"){
    for(const m of t.matchAll(/[\d０-９〇一二三四五六七八九十百千万,，]*[\d０-９〇一二三四五六七八九十百千万]|[ぁ-ゖァ-ヶ一-龥々]/g)){
      const c=m[0],i=m.index,j=i+c.length;
      if(/[\d０-９〇一二三四五六七八九十百千万]$/.test(c)){o.push({u:VF_WILD,i,j});continue}
      for(const k of VF_YOMI[c]||c){let u=k.charCodeAt(0);if(u>=0x30a1&&u<=0x30f6)u-=96;o.push({u,i,j})}   // 가타카나 → 히라가나
    }
    return o;
  }
  for(const m of t.matchAll(/\d[\d,]*|[a-z]+(?:['’][a-z]+)*/gi)){
    const w=m[0].toLowerCase().replace(/['’]/g,""),i=m.index,j=i+m[0].length,l=o[o.length-1];
    if(/^\d/.test(w)&&w!=="1"||VF_NUM.has(w)){if(l&&l.u===VF_WILD&&/^[\s-]+$/.test(t.slice(l.j,i)))l.j=j;else o.push({u:VF_WILD,i,j})}   // 수(twelve·12)는 한 덩이로
    else o.push({u:vfWord(w==="1"?"one":w),i,j});
  }
  return o;
}
const vfNorm=(t,lang="ko")=>vfUnits(t,lang).map(x=>x.u);
// ── 영어: 낱말마다 번호. 옛말(KJV)은 요즘 말로, 한국 발음으로 헷갈리는 소리(r·l, f·p, v·b, th·s, z·j)는 묶어서도 비교 ──
const VF_NUM=new Set("two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred hundreds thousand thousands".split(" "));
const VF_OLD={thee:"you",thou:"you",ye:"you",thy:"your",thine:"your",hath:"has",doth:"does",saith:"says",art:"are",wilt:"will",shalt:"shall",hast:"have",dost:"do",didst:"did",canst:"can",unto:"to",yea:"yes",yeah:"yes",labour:"labor",saviour:"savior",favour:"favor",honour:"honor",neighbour:"neighbor",spake:"spoke",cannot:"cant"};
const VF_COMMON=new Set("the a an and of to in he i that is for it you his him was be not on at by as with my me your are".split(" "));   // 어디에나 있는 말 = 자리를 찾는 데는 덜 믿음
const vfWId=new Map(),vfWs=[],vfSims=new Map();
function vfWord(w){
  w=VF_OLD[w]||(w.length>5&&w.endsWith("eth")?w.slice(0,-3):w);
  let n=vfWId.get(w);if(n===undefined){n=vfWs.length;vfWId.set(w,n);
    vfWs.push({w,c:VF_COMMON.has(w),k:w.replace(/ph/g,"f").replace(/th/g,"s").replace(/ck|c(?![eiy])|q/g,"k").replace(/c/g,"s").replace(/ee|ea|ie|y/g,"i").replace(/r/g,"l").replace(/f/g,"p").replace(/v/g,"b").replace(/z/g,"j").replace(/(.)\1/g,"$1")})}
  return n;
}
function vfNear(a,b){   // 두 낱말이 얼마나 같은 글자인지 0~1(고쳐야 할 글자 수로)
  const m=a.length,n=b.length;let p=[...Array(n+1).keys()];
  for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}
  return 1-p[n]/Math.max(m,n);
}
function vfSimEn(a,b){
  if(a===b)return a===VF_WILD?1:vfWs[a].c?.8:1;
  if(a===VF_WILD||b===VF_WILD)return /^(to|too|for|one)$/.test(vfWs[a===VF_WILD?b:a].w)?.7:.3;   // "to"를 2로 적기도 함
  if(a>b)[a,b]=[b,a];const k=a*1e6+b;let s=vfSims.get(k);
  if(s===undefined){const x=vfWs[a],y=vfWs[b],l=Math.min(x.w.length,y.w.length);
    s=x.k===y.k?.85:l<3?0:Math.max(vfNear(x.w,y.w),vfNear(x.k,y.k)*.92);if(l===3&&s<.8)s=Math.min(s,.5);vfSims.set(k,s)}
  return s;
}
/* ── 일본어: 가나마다. 口語訳은 가나로 쓴 말이 많은데(わたしたち) 구글은 한자로 적어 줌(私たち) → 자주 나오는 한자는 양쪽 다 가나로 바꿔서 비교.
   한 한자에 읽는 법이 여럿이면 하나로만(양쪽이 같은 규칙이라 괜찮음). 여기 없는 한자는 한자끼리 */
const VF_YOMI=Object.fromEntries("私わたし 僕わたし 方がた 達たち 事こと 言い 云い 行い 往い 時とき 此こ 其そ 居い 来き 為ため 故ゆえ 者もの 物もの 見み 観み 聞き 聴き 知し 誰だれ 他ほか 外ほか 様よう 皆みな 通とおり 等ら 如ごと 共とも 供とも 又また 亦また 全すべ 総すべ 凡すべ 出で 入い 有あ 在あ 無な 亡な 成な 上うえ 下した 中なか 内うち 前まえ 後のち 間あいだ 神かみ 主しゅ 人ひと 子こ 父ちち 母はは 印しるし 徴しるし 証あかし 明あか 賜たま 給たま 崇あが 伏ふ 牧ぼく 乏とぼ 慈いつく 恵めぐ 恩めぐ 憐あわれ 哀あわれ 遣つか 使つか 召め 仰おお 命いのち 語かた 話はな 答こた 応こた 問と 尋たず 訊たず 思おも 想おも 願ねが 祈いの 祷いの 生う 産う 食た 飲の 取と 捕と 執と 持も 立た 建た 座すわ 住す 歩あゆ 走はし 帰かえ 返かえ 変か 代か 替か 受う 与あた 捧ささ 献ささ 殺ころ 死し 罪つみ 義ぎ 霊れい 例れい 声こえ 顔かお 目め 眼め 手て 足あし 口くち 耳みみ 心こころ 家いえ 国くに 町まち 街まち 村むら 道みち 山やま 川かわ 河かわ 水みず 火ひ 日ひ 陽ひ 夜よる 朝あさ 地ち 天てん 海うみ 木き 樹き 石いし 岩いわ 金きん 銀ぎん 王おう 民たみ 名な 年とし 歳とし 長なが 永なが 大おお 多おお 小ちい 少すく 高たか 良よ 善よ 好よ 悪わる 新あたら 古ふる 正ただ 強つよ 弱よわ 近ちか 遠とお 早はや 速はや 初はじ 始はじ 終お 最も 尚なお 猶なお 但ただ 只ただ 唯ただ 若も 今いま 度たび 先さき 度ど 然しか 併しか 即すなわち 必かなら 決けっ 更さら 尽つく 貴あなた 御み 己おのれ 彼かれ 女おんな 男おとこ 兄きょう 弟だい 友とも 敵てき 剣つるぎ 杖つえ 鞭むち 杯さかずき 盃さかずき 頭かしら 首くび 髪かみ 油あぶら 魂たましい 影かげ 陰かげ 谷たに 緑みどり 宮みや 汀みぎわ 災わざわ 恐おそ 怖おそ 畏おそ 慰なぐさ 溢あふ 限かぎ 伴ともな 導みちび 置お 起お 覚おぼ 開ひら 閉と 書か 読よ 教おし 学まな 守まも 救すく 助たす 信しん 愛あい 望のぞ 喜よろこ 悦よろこ 悲かな 泣な 笑わら 怒いか 苦くる 病やまい 癒いや 清きよ 聖せい 精せい 汚けが 穢けが 光ひかり 闇やみ 暗くら 力ちから 栄さか 誉ほま 讃ほ 賛ほ 褒ほ".split(" ").reverse().map(x=>[x[0],x.slice(1)]));
// 가나 묶음: 탁음·작은 글자는 거의 같은 소리
const VF_KANA={};for(const g of "かが きぎ くぐ けげ こご さざ しじぢ すずづ せぜ そぞ ただ ちぢ つづっ てで とど はばぱわ ひびぴ ふぶぷ へべぺえ ほぼぽ あぁ いぃひ うぅ えぇ おぉを やゃ ゆゅ よょ わゎは んむ".split(" "))for(const a of g)for(const b of g)if(a!==b)VF_KANA[a.charCodeAt(0)+","+b.charCodeAt(0)]=.8;
const vfSimJa=(a,b)=>a===b?1:a===VF_WILD||b===VF_WILD?.5:a>=0x4e00||b>=0x4e00?.35:VF_KANA[a+","+b]||.1;
const vfSimOf=(a,b)=>vfL==="ko"?vfSim(a,b):vfL==="en"?vfSimEn(a,b):vfSimJa(a,b);
// ── 한글 ──
// 비슷한 소리 묶음: 첫소리(ㄱㄲㅋ·ㄷㄸㅌ·ㅂㅃㅍ·ㅅㅆ·ㅈㅉㅊ·ㅇㅎ), 가운뎃소리(ㅐㅔㅖㅒ·ㅙㅚㅞ·ㅗㅛ·ㅓㅕ·ㅏㅑ·ㅜㅠㅡ·ㅣㅟㅢ), 끝소리(ㄱㄷㅂ·ㄴㅁㅇ·ㄹ)
const VF_CHO=[0,0,1,2,2,3,4,5,5,6,6,7,8,8,8,0,2,5,7],VF_JUNG=[0,1,0,1,2,1,2,1,3,0,4,4,3,5,2,4,6,5,5,6,6];
const VF_JONG=[0,1,1,1,2,2,2,1,3,1,2,3,3,3,1,3,2,1,1,1,1,2,1,1,1,1,1,1];
function vfSim(a,b){   // 0(다름) ~ 1(같음)
  if(a===b)return 1;if(a===VF_WILD||b===VF_WILD)return .65;
  const c1=a/588|0,c2=b/588|0,j1=(a%588)/28|0,j2=(b%588)/28|0,f1=a%28,f2=b%28;
  return (c1===c2?.4:VF_CHO[c1]===VF_CHO[c2]?.28:0)+(j1===j2?.4:VF_JUNG[j1]===VF_JUNG[j2]?.3:0)+(f1===f2?.2:VF_JONG[f1]===VF_JONG[f2]?.12:0);
}
function vfStart(texts,on,v=0,lang="ko"){
  vfL=vfCan(lang)?lang:"ko";vfN={...VF,...VF_LANG[vfL]};
  const S=[],at=[],tail=[];   // S = 장 전체 음절, at[v] = 절이 시작하는 자리
  // 읽지 않는 절 = "(없음)"·"(N절에 포함되어 있음)" 같은 안내뿐(js/voice.js ttsSkip, 읽어주기와 같은 기준). 괄호로 통째 싸인 진짜 말씀(요 4:2 등)은 읽음(2026-12-30 제이쌤이 찾음)
  for(const t of texts){at.push(S.length);const skip=vfL==="ko"?ttsSkip(t):/[가-힣]/.test(t||""),n=skip?[]:vfNorm(t,vfL),w=skip?[]:vfNorm(String(t).trim().split(/\s+/).pop(),vfL);
    S.push(...n);tail.push(Math.min(n.length,Math.max(2,Math.min(4,w.length))))}
  at.push(S.length);
  vf={S,at,tail,n:texts.length,hit:new Uint8Array(S.length),done:new Set(),v:0,pos:0,on:on||{},ses:null,cut:-1,amen:0,text:"",score:0,end:false,ownAmen:vfAmens(vfLast(texts[texts.length-1]))>0};
  vfGoto(v);
}
function vfGoto(v){if(!vf)return;vf.v=v;vf.pos=Math.max(vf.pos,vf.at[Math.min(v,vf.n)]);vf.pos=Math.max(vf.at[Math.min(v,vf.n)],Math.min(vf.pos,vf.S.length));vfBlank();if(vf.v>=vf.n)vfEnd()}
function vfStop(){vf=null}
const vfLen=v=>vf.at[v+1]-vf.at[v];
function vfBlank(){while(vf.v<vf.n&&!vfLen(vf.v)){const v=vf.v++;vf.on.onSkip?.(v)}}   // "(없음)"·"(N절에 포함되어 있음)"은 읽을 글이 없음
function vfEnd(){vf.end=true;vf.amen=vfAmens(vf.text)+(vf.ownAmen&&!vf.hit[vf.S.length-1]?1:0)}   // 마지막 절까지 마침: 이제부터 새로 들린 '아멘'만(절이 '아멘'으로 끝나기도 해서 — 그 아멘을 아직 못 들었으면 하나 더 기다림)
const VF_AMENS={ko:VF_AMEN,en:/\ba+h?[ -]?men\b/gi,ja:/[アあ][ーぁァ]*[メめ][ーぇェ]*[ンん]/g};
const vfAmens=t=>((vfL==="en"?String(t):String(t).replace(/\s/g,"")).match(VF_AMENS[vfL])||[]).length;
const vfLast=(t,n=4)=>vfL==="ko"?String(t).replace(/\s/g,"").slice(-n):String(t).slice(-8);   // 글 맨 끝(아멘이 있나 볼 자리)
const vfCount=(a,b)=>{let c=0;for(let i=a;i<b;i++)c+=vf.hit[i];return c};
const vfCov=v=>vfLen(v)?vfCount(vf.at[v],vf.at[v+1])/vfLen(v):1;
const vfTail=v=>vf.tail[v]?vfCount(vf.at[v+1]-vf.tail[v],vf.at[v+1])/vf.tail[v]:1;
// 들은 글 H의 끝이 [lo,hi) 어디에서 끝나는지: 느슨한 맞춤(빠진 글자·끼어든 글자 허용), 시작은 어디든
function vfAlign(H,lo,hi){
  const m=H.length,n=hi-lo;if(!m||!n)return null;
  const W=n+1,D=new Float32Array((m+1)*W),B=new Uint8Array((m+1)*W);
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
    const k=i*W+j,d=D[k-W-1]+(vfSimOf(H[i-1],vf.S[lo+j-1])-.55)*2.2,u=D[k-W]-.55,l=D[k-1]-.55;
    let x=0,b=0;if(d>x){x=d;b=1}if(u>x){x=u;b=2}if(l>x){x=l;b=3}D[k]=x;B[k]=b;
  }
  let best=null,top=-9;
  for(let i=Math.max(1,m-2);i<=m;i++)for(let j=1;j<=n;j++){   // 방금 들은 말(끝 세 글자)에서 끝나는 것만. 읽던 자리에서 멀수록 조금 깎음
    const s=D[i*W+j]-(m-i)*.2-Math.abs(lo+j-vf.pos)*(vfN.far||.012);if(D[i*W+j]>0&&s>top){top=s;best=[i,j]}}
  if(!best)return null;
  const hits=[];let [i,j]=best,k;const score=D[i*W+j],end=lo+j;
  while((k=B[i*W+j])){if(k===1){if(vfSimOf(H[i-1],vf.S[lo+j-1])>=.6)hits.push(lo+j-1);i--;j--}else if(k===2)i--;else j--}
  return {score,rank:top,end,start:lo+j,hits};
}
function vfFeed(text,final=false,alts=[],ses=0){
  if(!vf)return;
  if(ses!==vf.ses){if(vf.ses!==null)vf.cut=vf.v;vf.ses=ses;vf.amen=0}   // 듣기가 다시 켜짐 = 글도 처음부터
  vf.text=text;
  if(vf.end){if([text,...alts].some(t=>vfAmens(t)>vf.amen)){vf.amen=99;vf.on.onAmen?.()}return}
  // 뒤로는 들은 글이 다 들어갈 만큼(후렴이 되풀이되는 시 136편에서 한 절씩 밀리지 않게), 앞으로는 다다음 절까지
  const lo=Math.max(0,Math.min(vf.at[Math.max(0,vf.v-1)],vf.pos-vfN.recent-15)),hi=Math.max(vf.at[Math.min(vf.n,vf.v+1+vfN.ahead)],vfN.min?Math.min(vf.S.length,vf.pos+vfN.min):0);
  let r=null;
  for(const t of new Set([text,...alts])){const a=vfAlign(vfNorm(t,vfL).slice(-vfN.recent),lo,hi);if(a&&(!r||a.rank>r.rank))r=a}
  vf.score=r?r.score:0;
  // 마지막 절 끝을 놓쳤어도 절반 넘게 읽고 '아멘'이라고 하면 마친 것(절이 아멘으로 끝나는 장은 빼고)
  if(vf.v===vf.n-1&&!vf.ownAmen&&vfCov(vf.v)>=.5&&[text,...alts].some(t=>vfAmens(vfLast(t,5)))){
    const v=vf.v++;vf.done.add(v);vfEnd();vf.amen=99;vf.on.onVerseDone?.(v);vf?.on.onAmen?.();return}
  if(!r||r.score<(r.start>vf.pos+vfN.gap?vfN.jump:vfN.near))return;
  for(const i of r.hits)vf.hit[i]=1;
  const p0=vf.pos;vf.pos=Math.max(vf.pos,r.end);
  // 절 마치기: 넉넉히 읽었고 끝 낱말도 들림 → 체크. 이미 다음 절을 또렷이 읽는 중이면: 넉넉히 읽었으면 체크, 아니면 건너뛴 절
  while(vf&&vf.v<vf.n){
    const v=vf.v,cov=vfCov(v),e=vf.at[v+1],past=vfCount(e,Math.min(vf.S.length,e+40))>=Math.min(vfN.next,Math.max(3,vf.S.length-e));
    const last=e>=vf.S.length;
    if(cov>=(v===vf.cut?vfN.cut:vfN.need)&&(vfTail(v)>=vfN.tail||(!last&&past)))vf.done.add(v);
    else if(last||!past)break;
    vf.v++;vf.pos=Math.max(vf.pos,e);
    vf.done.has(v)?vf.on.onVerseDone?.(v):vf.on.onSkip?.(v);
    if(vf)vfBlank();
  }
  if(!vf)return;
  if(vf.v>=vf.n){vfEnd();
    // 마지막 절 끝과 '아멘'이 한 덩어리로 왔으면 그 아멘도 들은 것(절이 아멘으로 끝나는 장은 아멘이 두 번 이어질 때, 2026-12-30)
    if([text,...alts].some(t=>vfAmens(vfLast(t,vf.ownAmen?6:5))>=(vf.ownAmen?2:1))){vf.amen=99;vf.on.onAmen?.()}
    return}
  if(vf.pos!==p0)vf.on.onPos?.(vf.v,Math.max(0,Math.min(1,(vf.pos-vf.at[vf.v])/vfLen(vf.v))));
}
const vfInfo=()=>vf&&{v:vf.v,pos:vf.pos,score:vf.score,end:vf.end,cov:vf.v<vf.n?vfCov(vf.v):1,tail:vf.v<vf.n?vfTail(vf.v):1,hit:vf.hit,at:vf.at};
