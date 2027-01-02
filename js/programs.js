/* 별성경 — js/programs.js : 통독 프로그램 목록 + 계산 + 저장(2026-12-30 제이쌤 확정 시안). 통독모드(tong.html)와 첫 화면(js/first.js)이 이 파일 하나를 같이 씀(2026-12-31에 tong/js/에서 옮김)
   ■ 프로그램 더하기 = TONG_PROGRAMS에 한 덩어리 + 표지 그림 img/tong/<id>.webp(756×1344, 글씨 없는 고전 명화)
     books = 읽는 차례(0부터 센 책 번호 [처음, 끝]) — 책을 통째로 읽는 통독
     parts = 읽는 차례를 조각으로(books 대신, 2026-12-31): [책, 장] 장 전체 · [책, 장, 시작절, 끝절] 그 절만(절은 1부터) · 이어진 장은 ...tongCh(책, 처음 장, 끝 장)
       조각은 더 안 자르고 조각 경계에서만 날을 나눔. 장 수는 환산값(읽는 절 수 ÷ 그 장의 절 수)을 더한 것 — 하루 분량·포도알·막대·%가 모두 이 값
     cuts = {날 수:[날마다 첫 조각 번호…, 조각 수]} 손으로 나눈 날(없으면 고르게) · grapeFixed = 포도알 수를 못박음(한 송이로, 알은 마친 분량 비율대로)
     grapeRound = "floor"면 이 통독만 포도알 수를 버림으로(js/grape.js GRAPE의 ch로 나눌 때)
     syl = 개역한글 글자(가~힣) 수 · opts = [날 수, 칩 글, 1회 분량 밑 작은 글(없어도 됨)] · def = 처음 골라 둔 날 수
     pace = [날 수, 칩 글, 하루 장 수] — 하루 장 수로 고르는 기간(2026-12-31). 기간 창에만 나오고, 읽는 중에도 이걸로 바꿀 수 있음(tongRepace)
     h = 타일 높이 · pos = 그림이 잘리는 기준(세로) · bg = 그림이 오기 전 바탕 · up = 그림이 아래쪽에 있으면 글씨를 위로
     mag = 잡지 표지 제호 {mast 영문, issue 작은 글, color, cover 표지 문구(없어도 됨)} — 제호는 작게, 글꼴·표현만 저마다 다르게(home.css .mg-<id>) · first = '처음이라면' 표시 · reward = 완주하면 받는 보상 이름(아래 TONG_REWARDS)
     놓는 차례 = 이 표의 차례 그대로(왼쪽·오른쪽 줄은 tongShelf가 저절로). 1월에만 '1년 신·구·신'이 두 번째 자리로 + '새해를 맞이하며' 칩(2027-01-02 제이쌤)
   ■ 저장 이름 "tong:plans" = {active:[{pid, days, start, done:[1회 분량을 마칠 때마다 그 날짜…], at:다음에 읽을 조각 번호(0부터, tongList의 몇 번째. 2026-12-31 전에는 [책,장] → 불러올 때 바꿈), read:읽은 조각 수(합치기용)}], ended:[{…, end:날짜}]} — active는 TONG_MAX개까지
     '현재 분량'은 달력이 아니라 읽은 장으로(2026-12-30 제이쌤): 더 읽으면 그만큼 앞으로 가고 끝나는 날도 당겨짐, 빠진 날이 있으면 늦춰짐.
     done.length = 마친 회 수(같은 날짜가 여러 번 들어 있어도 맞음). 포도알은 여기서 세지 않고 읽은 장 수(tongGot)로 계산 = 4장에 한 알(2026-12-30 제이쌤, 규칙·숫자는 js/grape.js GRAPE). 예전 시험 기록 "tong:plan"은 안 건드림 */
const TONG_MAX=2,TONG_WPM={eye:400,loud:280};   // 동시에 할 수 있는 통독 수, 1분에 읽는 글자 수(눈으로 / 소리 내어)
const TONG_LOW=4;   // 어느 날이든 하루 분량이 이 장 수보다 적어지는 기간은 넣지 않음(2026-12-31 제이쌤 "4장 정도 되어야 읽어내리는 맛"). 어기면 PC에서 열 때 콘솔에 경고 + 자동 확인 1-13. 이미 시작한 통독은 예전 기간 그대로 끝까지
const tongCh=(b,a,z)=>Array.from({length:z-a+1},(_,i)=>[b,a+i]);   // 이어진 장: 책 번호(0부터), 처음 장~끝 장(1부터)
// 다윗의 마음으로: 시편을 사건과 같은 날에 붙이려고 손으로 나눈 날짜별 묶음(2027-01-02 제이쌤 — 고르게 나누지 말고 그대로)
const DAVID_DAYS = [
  [[8,16], [8,17], [8,18], [8,19], [18,59]],  // 1일째
  [[8,20], [8,21], [18,56], [18,34]],  // 2일째
  [[8,22], [18,52], [18,142], [8,23], [18,54]],  // 3일째
  [[8,24], [18,57], [8,25], [8,26], [18,7]],  // 4일째
  [[8,27], [8,28], [8,29], [8,30]],  // 5일째
  [[8,31], [9,1], [9,2], [9,3]],  // 6일째
  [[9,4], [9,5], [9,6], [18,24], [9,7]],  // 7일째
  [[9,8], [18,60], [9,9], [9,10]],  // 8일째
  [[9,11], [9,12], [18,51], [18,32]],  // 9일째
  [[9,13], [9,14], [9,15], [18,3], [18,4]],  // 10일째
  [[9,16], [18,63], [9,17], [18,55]],  // 11일째
  [[9,18], [9,19], [9,20], [9,21]],  // 12일째
  [[9,22], [9,23], [9,24], [18,30]],  // 13일째
  [[10,1], [12,28], [12,29], [18,72], [10,2,1,12]],  // 14일째 (다윗의 마지막 날들)
];
const TONG_PROGRAMS=[
  {id:"mark4",kick:"MARK · 4 DAYS",title:"마가복음 4일",range:"마가복음 16장",books:[[40,40]],syl:25215,opts:[[4,"4일"]],def:4,h:200,bg:"#3a2a1c",pos:"60%",first:true,reward:"lamb_staff",
    desc:"가장 짧은 복음서, 나흘 분량에 한 권을 마칩니다"},
  {id:"john",kick:"WEEKLY JOHN",title:"주간 요한복음",range:"요한복음 21장",books:[[42,42]],syl:34625,opts:[[5,"5일"]],def:5,h:200,bg:"#1d3350",pos:"70%",
    mag:{mast:"the Weekly",issue:"JOHN · 5-DAY ISSUE",color:"#7a1d1d",cover:"이번 주 특집 · 말씀이 육신이 되다"},
    desc:"예수님의 마음을, 닷새 분량을 읽으며 깊이 들여다봅니다."},
  {id:"paul12",kick:"PAUL · JOURNEYS I–II",title:"바울 1·2차 전도여행",range:"사도행전 13~18장 · 갈라디아서 · 데살로니가전후서",syl:20117,opts:[[3,"3일"],[4,"4일"]],def:4,h:235,bg:"#3a2638",pos:"0%",up:true,
    parts:[...tongCh(43,13,14),...tongCh(47,1,6),[43,15,1,35],[43,15,36,41],...tongCh(43,16,17),[43,18,1,17],...tongCh(51,1,5),...tongCh(52,1,3),[43,18,18,22]],
    desc:"바나바와 처음 떠난 길과 유럽으로 건너간 두 번째 길을 이어서 따라가요. 갈라디아서와 데살로니가전후서를 쓴 자리에서 읽어요."},
  {id:"paul3",kick:"PAUL · JOURNEY III",title:"바울 3차 전도여행",range:"사도행전 18~21장 · 고린도전후서 · 로마서",syl:51438,opts:[[7,"7일"],[10,"10일"]],def:10,h:220,bg:"#3a2e1c",pos:"60%",up:true,
    parts:[[43,18,23,28],[43,19],...tongCh(45,1,16),[43,20,1,2],...tongCh(46,1,13),...tongCh(44,1,16),[43,20,3,38],[43,21,1,16]],
    desc:"에베소에서 예루살렘까지 세 번째 길이에요. 고린도전후서와 로마서를 쓴 자리에서 읽어요."},
  {id:"johnheart",kick:"THE HEART OF JOHN",title:"사도 요한의 마음으로",range:"요한복음 · 요한서신 · 요한계시록 50장",syl:59332,opts:[[7,"7일"],[10,"10일"],[12,"12일"]],def:12,h:285,bg:"#1f3a3d",pos:"0%",up:true,grapeRound:"floor",mag:{mast:"John",issue:"the heart of",color:"#f6dfa6"},
    parts:[...tongCh(42,1,21),...tongCh(61,1,5),[62,1],[63,1],...tongCh(65,1,22)],
    desc:"사랑받는 제자 요한이 쓴 다섯 권을 모아 읽어요(전통적으로 요한이 썼다고 보는 책들이에요)."},
  {id:"david",kick:"THE HEART OF DAVID",title:"다윗의 마음으로",range:"사무엘상 16장~사무엘하 24장 · 다윗의 시편 · 약 61장",syl:70673,opts:[[14,"14일"]],def:14,h:285,bg:"#2c2a3e",pos:"50%",grapeFixed:12,
    parts:DAVID_DAYS.flat(),cuts:{14:DAVID_DAYS.reduce((r,d)=>[...r,r.at(-1)+d.length],[0])},
    // 시편 앞 작은 카드(이 통독으로 읽을 때만, tong/js/flow.js tfPsalm): 시편 번호:[글, 1 = 표제에 적힘(없으면 해석)]
    psalms:{
    59:["사울이 사람을 보내 다윗의 집을 지키던 밤",1],
    56:["블레셋 사람이 가드에서 다윗을 잡았을 때",1],
    34:["아기스 왕 앞에서 미친 체하다 쫓겨났을 때",1],
    52:["에돔 사람 도엑이 사울에게 고했을 때",1],
    142:["굴에 숨어 있을 때",1],
    54:["십 사람이 다윗이 숨은 곳을 사울에게 알렸을 때",1],
    57:["사울을 피해 굴에 있을 때",1],
    7:["베냐민 사람 구시의 말 때문에",1],
    60:["요압이 소금 골짜기에서 에돔을 쳤을 때",1],
    51:["밧세바 일 뒤, 선지자 나단이 찾아왔을 때",1],
    3:["아들 압살롬을 피해 도망할 때",1],
    63:["유다 광야에 있을 때",1],
    24:["언약궤가 예루살렘에 들어오던 날로 흔히 봅니다"],
    32:["나단의 책망 뒤, 용서받은 기쁨의 노래로 흔히 봅니다"],
    4:["압살롬을 피하던 밤의 기도로 흔히 봅니다"],
    55:["아히도벨의 배신 때로 흔히 봅니다"],
    30:["전염병이 그친 뒤 성전 터를 산 때로 흔히 봅니다"],
    72:["다윗의 기도가 끝나는 시, 솔로몬이 왕이 되는 자리"]},
    desc:"다윗의 이야기를 읽다가, 그때 다윗이 드린 시편을 그 자리에서 이어 읽어요."},
  {id:"jesus",kick:"MONTHLY JESUS",title:"월간 지저스",range:"마태·마가·누가·요한 89장",books:[[39,42]],syl:142568,opts:[[14,"2주"],[21,"3주"]],def:21,h:230,bg:"#43282b",pos:"35%",
    mag:{mast:"MONTHLY",issue:"JESUS · 4 GOSPELS",color:"#14203a",cover:"4인 4색 특집 인터뷰 · 마태 마가 누가 요한"},
    desc:"네 복음서로 예수님의 삶을 한 달 안에 따라가요. 2주와 3주 중에 골라요."},
  {id:"moses",kick:"THE HEART OF MOSES",title:"모세의 마음으로",range:"창세기~신명기 187장",books:[[0,4]],syl:242383,opts:[[15,"15일"],[30,"30일"],[45,"45일"]],def:30,h:260,bg:"#3b3122",pos:"70%",
    mag:{mast:"Moses",issue:"the heart of",color:"#5a3218"},
    desc:"모세오경 다섯 권을 모세의 마음으로 읽어요. 보름부터 45일까지 골라요."},
  {id:"nt",kick:"NEW TESTAMENT",title:"신약 통독",range:"마태복음~요한계시록 260장",books:[[39,65]],syl:315651,opts:[[30,"30일"],[60,"60일"]],def:60,h:280,bg:"#22374c",pos:"75%",up:true,
    mag:{mast:"N.E.W",issue:"TESTAMENT · 27 BOOKS",color:"#f6e7c4"},
    desc:"신약 27권을 마태복음부터 요한계시록까지 읽어요."},
  {id:"ot",kick:"OLD TESTAMENT",title:"구약 통독",range:"창세기~말라기 929장",books:[[0,38]],syl:1006090,opts:[[100,"100일"],[182,"6개월"],[212,"7개월"]],def:212,h:330,bg:"#2f3a26",pos:"70%",up:true,
    mag:{mast:"OLD",issue:"TESTAMENT · 39 BOOKS",color:"#f6e7c4"},
    desc:"구약 39권을 창세기부터 말라기까지 차례대로 읽어요."},
  {id:"nto",kick:"NEW → OLD",title:"신구약 통독",range:"신약 먼저, 이어서 구약 · 1,189장",books:[[39,65],[0,38]],syl:1321741,opts:[[182,"6개월"],[273,"9개월"]],def:273,h:360,bg:"#2a2843",pos:"65%",up:true,
    mag:{mast:"New & Old",issue:"NEW FIRST, THEN OLD",color:"#f6e7c4"},
    desc:"마태복음에서 요한계시록까지 읽고, 이어서 창세기에서 말라기까지 읽어요."},
  {id:"all",kick:"GENESIS → REVELATION",title:"태초부터 계시까지",range:"창세기~요한계시록 66권 · 1,189장",books:[[0,65]],syl:1321741,opts:[[60,"2개월"],[91,"3개월"],[182,"6개월"],[273,"9개월"]],pace:[[297,"하루 4장",4],[198,"하루 6장",6],[148,"하루 8장",8],[118,"하루 10장",10],[99,"하루 12장",12]],def:273,h:360,bg:"#3a2c18",pos:"50%",
    mag:{mast:"BIBLE",issue:"GENESIS → REVELATION",color:"#4b3413"},
    desc:"성경 66권을 창세기부터 요한계시록까지 차례대로 읽는 정통 통독이에요."},
  {id:"nton",kick:"ONE YEAR · NEW → OLD → NEW",title:"1년 신·구·신",range:"신약 → 구약 → 다시 신약 · 1,449장",books:[[39,65],[0,38],[39,65]],syl:1637392,opts:[[182,"6개월"],[273,"9개월"],[362,"1년","362일 · 하루 4장"]],def:362,h:380,bg:"#24382e",pos:"55%",up:true,
    desc:"신약을 읽고, 구약을 지나, 다시 신약으로 돌아와요. 하루 4장으로 1년 동안 신약은 두 번, 구약은 한 번 읽어요."}
];
/* 편집자의 한마디(2027-01-02 제이쌤이 직접 다듬은 글 — 한 글자도 고치지 말 것). 아래에서 같은 id 통독에 alt(사진 설명)·note(문단)로 들어감. 사진 = img/tong/note/<id>.webp(756×486, 다시 자르지 말 것)
   아직 없는 통독(david)은 글만 기다리고 있다가, TONG_PROGRAMS에 그 id가 생기면 저절로 붙음 */
const TONG_NOTES={
  mark4:{alt:"두루마리에 글을 쓰는 마가와 이야기를 들려주는 베드로",note:[
    "통독이 아직 낯선 분께, 가장 가볍게 첫걸음을 떼실 수 있도록 마련한 길이 마가복음 4일입니다. 마가복음은 네 복음서 가운데 가장 짧고, 많은 학자들이 '가장 먼저 쓰인 복음서'로 봅니다. 하루 4장씩, 나흘이면 복음서 한 권을 처음부터 끝까지 읽으실 수 있습니다.",
    "마가복음에는 '곧' 이라는 말이 유난히 자주 나옵니다. 예수님께서는 쉬지 않고 이 마을 저 마을로 다니시며 병든 이를 고치시고 말씀을 전하십니다. 그 바쁜 걸음을 따라가다 보면, 왕중의 왕인 그분께서, 섬김을 받으러 왕으로 오신 것이 아니라 도리어 종의 마음으로 섬기러 오셨다고 말씀하신 그 은혜(막 10:45)를 만나게 되실겁니다.",
    "나흘 분량을 다 읽으시면 별성경의 마스코트 오늘이가 앞으로 섬기며 키워나갈 새끼양 한 마리와 목양 지팡이를 받습니다. 작은 첫걸음이지만, 그 어린양과 함께 성경 전체로 나아가는 걸음의 시작이 되기를 기도 드립니다."]},
  john:{alt:"글을 쓰는 사도 요한",note:[
    "4대 복음서중에 가장 영적인 책이라는 얘기를 듣는 것이 바로 요한복음 입니다. 요한은 이 책을 쓴 까닭을 예수께서 하나님의 아들 그리스도이심을 믿게 하려는 것이라고 직접 밝혀요(요 20:31). 내 의지로 믿는게 아니라 성령의 힘으로 '믿어지는' 역사가 임하실 것을 믿습니다.",
    "닷새분량이면 한 권이 끝납니다. 짧지만 '영성이 충만해진다'는 기쁨을 맛보기에는 충분하다고 생각했습니다.",
    "읽다가 예수님이 '나는 ~이다' 하고 말씀하시는 곳이 나오면 잠깐 멈추어 묵상해보시길 권면 드립니다. 모두 일곱 번 나오고, 별성경의 성경읽기에서 ‘별목록’ 에도 언급되어 있습니다."]},
  paul12:{alt:"감옥에서 찬송하는 바울과 실라",note:[
    "바울의 편지는 책상에서 쓴 논문이 아니라 길 위에서 쓴 편지입니다. 그래서 사도행전으로 바울의 발걸음을 따라가다가, 그 길에서 쓴 편지를 쓴 자리에 끼워 읽도록 엮어 보았습니다.",
    "첫 여행에서 세운 갈라디아 교회들에 보낸 편지, 데살로니가에서 쫓겨난 뒤 그 교회를 그리워하며 쓴 편지를 읽게 돼요. 편지 속 걱정과 그리움이 어디서 왔는지, 바울의 마음이 보이실겁니다.",
    "사도행전 16장부터 '우리'라는 말이 나오는 곳을 눈여겨보세요. 이 책을 쓴 누가가 바울과 함께 동역하며 걷기 시작한 자리예요."]},
  paul3:{alt:"바닷가에서 무릎 꿇은 작별 기도",note:[
    "세 번째 여행에서 바울은 에베소에 3년 가까이 머물렀고, 이 여행 동안 가장 긴 편지들을 썼어요. 사도행전을 따라가다 고린도전후서와 로마서를 쓴 자리에 끼워 넣었어요.",
    "다툼과 아픔이 많던 고린도 교회를 다독이던 목자의 마음이, 로마서에서는 복음 전체를 차근차근 펼치는 글로 이어져요. 한 사람이 한 여행길에서 쓴 글이라는 걸 느끼며 읽어 보시길 권면 드립니다.",
    "로마서는 생각할 거리가 많아 읽는 걸음이 느려지기 쉬우니, 일단은 한호흡으로 쭈욱 읽어나간다는 마음으로 달려보시기 바랍니다."]},
  johnheart:{alt:"예수님 품에 기댄 제자",note:[
    "'예수께서 사랑하시는 제자'로 불린 요한이 썼다고 전해지는 다섯 권을 한데 모았어요. 복음서에서 예수님을 만나고, 편지에서 '서로 사랑하라'는 사도 요한의 엄하면서도 뜨거운 당부의 말을 듣고, 계시록에서 마지막 날의 소망을 바라보는 순서로 꾸며봤어요.",
    "요한의 글에는 빛, 생명, 사랑, 진리 같은 낱말이 거듭 나와요. 책이 바뀌어도 같은 낱말이 이어지는 걸 보면, 예수님의 사랑을 담뿍 받아 뜨거운 빛으로 차오른 요한의 마음이 보여요.",
    "계시록은 계시의 모든 퍼즐을 풀려는 마음 보다는, 끝내 이기시는 어린양을 할렐루야 외치며 바라보는 마음으로 읽어 보시길 권면 드립니다."]},
  jesus:{alt:"무리 앞에 서신 예수님",note:[
    "예수님의 같은 공생애를, 네 사람의 다른 눈으로 기록했어요. 마태는 약속하신 왕으로, 마가는 섬기러 오신 분으로, 누가는 잃은 사람을 찾으시는 분으로, 요한은 하나님의 아들로 예수님을 보여 줘요.",
    "네 복음서를 이어 읽으면 같은 사건이 조금씩 다르게 그려진 곳이 보여요. 그 다름은, 예수님 한 분을 서로 다른 각도에서 입체적으로 보여 준다는 걸 경험해 보셨으면 해서 엮었어요.",
    "같은 에피소드가 서로 다른 복음서에서 발견되면 '이번엔 어떤 디테일이 다르지?' 하고 찾아 보시는것도 즐거우실듯 해요."]},
  moses:{alt:"돌판과 지팡이를 든 모세",note:[
    "성경의 첫 다섯 권은 전통적으로 모세가 기록했다고 전해집니다. 천지창조에서 시작해, 광야 끝 모압 평지에서 모세가 마지막 당부를 남기기까지, 이스라엘이 하나님의 백성이 되어 가는 여정을 한 호흡에 담았습니다.",
    "레위기와 민수기에서 읽는 걸음이 무거워지는 분이 많습니다. 그럴 때는 '이 규례를 주신 하나님은 어떤 분이신가'를 물으며 읽어 보시면 어떨까요? 딱딱해 보이던 규례 속에서 백성을 거룩하게 빚어 가시는 하나님의 마음이 보이실 겁니다.",
    "신명기는 약속의 땅을 눈앞에 두고도 들어가지 못하는 모세가 다음 세대에게 남긴 눈물 어린 당부입니다. 어떤 성경학자는 이렇게 말하기도 합니다. 모세가 이스라엘 백성과 함께 약속의 땅에 들어갔다면 영웅화, 신격화 되어 하나님 위에 세워졌을 지도 모른다고요. 모세의 마음을 헤아리며 마지막 장까지 읽어 보시길 권면 드립니다."]},
  nt:{alt:"물고기를 끌어올리는 제자들과 예수님",note:[
    "마태복음에서 요한계시록까지, 예수님이 오신 날부터 다시 오실 날까지를 순서대로 읽습니다. 복음서로 예수님을 만나고, 사도행전으로 교회가 온 땅에 퍼져 가는 걸 보고, 서신서로 그 교회들의 기쁨과 아픔을 들여다보게 됩니다.",
    "한 번 끝까지 읽고 나면, 따로따로 알던 구절들이 어느 이야기 속에 있었는지 제자리를 찾아가는 기쁨을 맛보실 거예요.",
    "서신서는 편지를 받는 교회의 한 사람이 되어 읽어 보세요. 첫인사와 끝인사에 나오는 낯선 이름 하나하나가, 복음을 위해 자신을 내려놓고 하나님의 길로 함께 달려간 동역자들이었습니다."]},
  ot:{alt:"일곱 촛대와 언약궤",note:[
    "창세기에서 말라기까지, 성경에 놓인 순서 그대로 39권을 읽습니다. 예수님과 사도들이 날마다 읽고 인용하시던 성경이 바로 이 구약입니다.",
    "율법에서 역사로, 시와 지혜에서 예언으로 이어지는 흐름을 따라가다 보면, 한 민족의 길고 굴곡진 이야기 속에서 오실 메시아를 기다리는 마음이 점점 깊어지는 걸 느끼실 수 있을 겁니다.",
    "족보나 숫자가 길게 이어지는 곳은 읽어주기 기능에 맡기고 흘려 들으셔도 괜찮습니다. 멈추지 않고 주님께 약속드린 분량 끝까지 이어 가는 것, 그것이 통독의 힘이니까요."]},
  nto:{alt:"돌이 굴려진 빈 무덤",note:[
    "신약을 먼저 읽고, 이어서 구약으로 들어갑니다. 예수님을 먼저 만나고 구약을 펼치면, 창세기부터 말라기까지 곳곳에서 그분을 가리키는 약속과 그림자가 눈에 들어오기 시작합니다.",
    "성경 전체에 처음 도전하시는 분이 긴 구약 앞에서 지쳐 멈추지 않도록, 익숙한 복음서로 문을 열어 두었습니다.",
    "구약을 읽다가 '이 말씀, 신약에서 만났었는데' 싶은 곳이 나오면 형광펜으로 표시해 두시길 권합니다. 다 읽고 나면 그 자국들이 신약과 구약을 잇는 다리가 되어 있을 거예요."]},
  all:{alt:"빛나는 새 예루살렘",note:[
    "'태초에'로 시작해 '아멘'으로 끝나는 66권을 성경에 놓인 순서 그대로 읽는, 가장 정통적인 통독입니다. 많은 분들이 '언젠가 한 번은' 하고 마음에 품어 온 바로 그 길입니다.",
    "처음과 끝이 만나는 순간을 꼭 맛보시길 바랍니다. 창세기에서 잃어버린 생명나무가 요한계시록 마지막 장에서 다시 나타나는 그 감격은, 끝까지 걸어온 분만이 누릴 수 있습니다.",
    "하루 빠졌다고 포기하지 마세요. 별성경은 달력 날짜가 아니라 마친 날 수로 세기 때문에, 다음 날 그 자리에서 다시 이어 가시면 됩니다."]},
  nton:{alt:"엠마오로 가는 길의 세 사람",note:[
    "한 해에 성경을 한 번 읽는 대신, 신약으로 시작해 구약을 지나 다시 신약으로 돌아오는 길을 엮었습니다. 한 해 동안 신약을 두 번 만나시게 됩니다.",
    "처음 읽는 신약이 예수님을 만나는 시간이라면, 다시 읽는 신약은 구약을 지나온 눈으로 '이 말씀이 거기서 왔구나' 하고 알아보는 시간입니다. 같은 본문이 두 번째에 얼마나 새롭게 다가오는지 꼭 느껴 보시길 바랍니다.",
    "표지 그림은 엠마오로 가는 길입니다. 부활하신 예수님께서 모세와 모든 선지자의 글로 자기에 관한 것을 풀어 주셨던 그 길 위의 제자들처럼, 마음이 뜨거워지는 한 해가 되시길 기도합니다."]},
  david:{alt:"양 떼 곁의 목동 다윗",note:[
    "사무엘서를 읽다 보면 다윗이 무엇을 했는지는 잘 보이지만, 그때 어떤 마음이었는지는 잘 보이지 않습니다. 그 마음은 시편에 고스란히 남아 있습니다. 그래서 사건을 읽고, 바로 그때 드린 기도를 이어 읽도록 엮어 보았습니다.",
    "쫓기던 밤의 두려움, 죄가 드러났을 때의 통곡, 아들에게 쫓겨나던 날의 기도를 따라가다 보면, 시편이 노래책이 아니라 한 사람의 일기처럼 읽히실 겁니다.",
    "시편 앞에 나오는 작은 카드가 그 시가 어느 날의 기도인지 알려 드립니다. 제목(표제)에 그날이 적힌 시는 모두 13편인데, 그중 시편 18편은 사무엘하 22장과 거의 같은 노래라서 사무엘하에서 한 번만 읽습니다. 그 밖의 시는 많은 해석자들이 그때의 시로 보는 시입니다. 다윗과 함께 울고 또 찬양하는 시간이 되시길 기도 하겠습니다."]}
};
for(const p of TONG_PROGRAMS)Object.assign(p,TONG_NOTES[p.id]);
// 완주 보상(2027-01-02 제이쌤): 지금은 글과 작은 표시만. 완주하면 그 기록(ended)에 reward로 남음 → 나중에 오늘이(Rive)가 tongRewards()를 보고 지팡이를 듦
const TONG_REWARDS={lamb_staff:{icon:"🐑",text:"끝까지 읽으면 오늘이가 새끼양 한 마리와 목양 지팡이를 받아요"}};
const tongRewards=()=>[...new Set(tongAll.ended.map(e=>e?.reward).filter(Boolean))];   // 받은 보상 이름들
// 첫 화면에 놓는 차례 + 왼쪽 A/오른쪽 B 줄: 차례대로 그때 더 짧은 줄에. month = 기기 날짜의 달(1~12)
function tongShelf(month=new Date().getMonth()+1){
  const L=[...TONG_PROGRAMS],H={A:0,B:0};
  if(month===1)L.splice(1,0,...L.splice(L.findIndex(p=>p.id==="nton"),1));
  return L.map(p=>{const col=H.A<=H.B?"A":"B";H[col]+=p.h+10;return {...p,col,...(month===1&&p.id==="nton"?{tag:"새해를 맞이하며"}:{})}});
}
const tongProg=id=>TONG_PROGRAMS.find(p=>p.id===id);
// 읽는 차례 = 조각 [[책, 장] 또는 [책, 장, 시작절, 끝절], …](책·장은 0부터, 절은 1부터. 한 번 만들면 기억)
const tongLists={};
const tongList=id=>tongLists[id]||=tongProg(id).parts?.map(([b,c,...v])=>[b,c-1,...v])||tongProg(id).books.flatMap(([a,z])=>Array.from({length:z-a+1},(_,i)=>a+i)).flatMap(b=>Array.from({length:chCount(b)},(_,c)=>[b,c]));

/* ── 계산 ── */
const tongDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,"0")).join("-");   // 폰 시간으로 오늘
// i번째 날(0부터)의 첫 장 = floor(i × 전체 장 ÷ 날 수) — 고르게 나누기
// 조각 목록이면 누적 장 수(환산값)가 i × 전체 ÷ 날 수에 가장 가까운 조각 경계
const tongFrom=(id,days,i)=>tongProg(id).cuts?.[days]?tongProg(id).cuts[days][i]:tongProg(id).parts?tongCut(id,days)[i]:Math.floor(i*tongList(id).length/days);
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
const tongGrapeOpts={},tongGrapeOpt=id=>tongGrapeOpts[id]||=tongProg(id).parts?{floor:tongProg(id).grapeRound==="floor",fixed:tongProg(id).grapeFixed,cut:k=>tongCut(id,k).map(i=>tongCum(id)[i])}:{};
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
