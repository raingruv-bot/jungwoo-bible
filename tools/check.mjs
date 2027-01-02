// 정우의 성경 — 주요 기능 자동 확인(코드 나누기 단계마다 돌려요)
// 쓰는 법: 프로젝트 폴더에서 `python -m http.server 8000`을 켜 두고
//          node tools/check.mjs            (기본: 320×617, 제이쌤 폰 크기)
//          node tools/check.mjs 384 740    (다른 크기)
// 앱 안의 변수·함수는 쓰지 않고 화면 조작(누르기·쓰기·밀기)만으로 확인해요 → 코드를 나눠도 그대로 쓸 수 있어요.
// 결과: 항목마다 ✅/❌, 실패하면 tools/check-out/실패-항목.png 사진을 남겨요.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [W = "320", H = "617"] = process.argv.slice(2);
const APP_URL = process.env.CHECK_URL || "http://localhost:8000/?noframe";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = +(process.env.CHECK_PORT || 9335);   // 320·384를 함께 돌릴 땐 한쪽에 CHECK_PORT=9336
const PART = process.env.CHECK_PART || "";   // tong = 통독모드(1-9·1-11·1-12·1-13·1-14·11-2·11-3)만, main = 나머지만, 1-11처럼 번호 = 그것만, 없으면 모두. 서로 상관없어서 동시에 돌려도 됨(CHECK_PORT는 다르게)
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "check-out");
fs.mkdirSync(OUT, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "jwb-check-"));

const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tgt;
for (let i = 0; i < 60; i++) { try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === "page"); if (tgt) break; } catch {} await sleep(200); }
if (!tgt) { console.log("크롬을 켜지 못했어요"); process.exit(2); }
const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = {}; const errors = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description?.split("\n")[0] || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console.error: " + m.params.args.map(a => a.value ?? a.description).join(" "));
};
const send = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async js => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${js}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split("\n")[0] || "evaluate 오류"); return r.result?.value; };
const shot = async name => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(s.data, "base64")); };
const until = async (js, ms = 4000, what = js) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(js)) return true; } catch {} await sleep(100); } throw new Error("기다려도 안 됨: " + what); };

// 화면 조작 도우미
const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const center = async sel => { const r = await ev(`const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:"center"});const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+Math.min(b.height/2,30)]`); if (!r) throw new Error("못 찾음: " + sel); await sleep(150); return r; };
const tap = async sel => { const [x, y] = await center(sel); await touch("touchStart", x, y); await sleep(60); await touch("touchEnd", x, y); await sleep(350); };
const click = sel => ev(`const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error("못 찾음: ${sel.replace(/"/g, "'")}");e.click();return true`);
const clickText = (sel, text) => ev(`const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.includes(${JSON.stringify(text)}));if(!e)throw new Error("못 찾음: ${text}");e.click();return true`);
const swipe = async (x1, y1, x2, y2) => { await touch("touchStart", x1, y1); for (let i = 1; i <= 8; i++) { await touch("touchMove", x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8); await sleep(25); } await touch("touchEnd", x2, y2); await sleep(700); };
const text = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
const visible = sel => ev(`const e=document.querySelector(${JSON.stringify(sel)});return !!e&&!e.hidden&&getComputedStyle(e).display!=="none"&&e.getBoundingClientRect().height>0`);
const search = async q => { await ev(`const i=document.querySelector("#q");i.value=${JSON.stringify(q)};i.dispatchEvent(new Event("input"));i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}));return 1`); await sleep(1500); };
const dismissHint = async () => { if (await ev(`const h=document.querySelector("#hint");return !!h&&!h.hidden&&getComputedStyle(h).opacity>.05&&getComputedStyle(h).display!=="none"`)) { await tap("#main h1"); await sleep(300); } };
const back = async () => { await ev(`history.back();return 1`); await sleep(600); };
const goRef = async q => { if (!(await visible("#search"))) { await click("#find"); await sleep(400); } await search(q); await click("#results .hit.jump"); await sleep(1200); await click('nav [data-tab="read"]'); await sleep(300); await dismissHint(); };   // [성경 계속 읽기]로 '검색 결과로' 상태를 풀어요

// 확인 목록 — CHECKLIST.md와 같은 번호
const results = [];
async function check(no, name, fn) {
  if (/^\d/.test(PART) ? (PART.endsWith("-") ? !no.startsWith(PART) : PART !== no) : PART && (PART === "tong") !== ["1-9", "1-11", "1-12", "1-13", "1-14", "1-15", "11-2", "11-3"].includes(no)) return;
  const before = errors.length;
  try { await fn(); if (errors.length > before) throw new Error("화면 오류: " + errors.slice(before).join(" / ")); results.push([no, name, true]); console.log(`✅ ${no} ${name}`); }
  catch (e) { results.push([no, name, false, e.message]); console.log(`❌ ${no} ${name} — ${e.message}`); try { await shot(`실패-${W}-${no}`); } catch {} }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 2, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
// 주일에 돌려도 똑같게: 주일 말풍선(12-8)은 오늘 닫은 것으로. 12-8만 tipTest를 켜고, fakeDay가 있으면 그 날짜로 여기게 함
await send("Page.enable"); await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{const f=localStorage.getItem("fakeDay");if(f){const D=Date,d=new D(f+"T09:00:00")-D.now();window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+d)}static now(){return D.now()+d}}}
if(!localStorage.getItem("guideTest"))localStorage.setItem("guide",'{"tourDone":true,"seen":["tong","read","recite","sched"],"tips":["read","tong","recite"],"version":1}');   // 사용법 안내는 다 본 것으로(12-9만 guideTest로 켬)
if(!localStorage.getItem("tipTest")){const n=new Date();localStorage.setItem("sundayTipClosed",JSON.stringify([n.getFullYear(),n.getMonth()+1,n.getDate()].map(v=>String(v).padStart(2,"0")).join("-")))}}catch{}` });
await send("Page.navigate", { url: APP_URL }); await sleep(1500);
await ev(`localStorage.clear();return 1`);
await send("Page.reload", { ignoreCache: true });
await until(`return document.querySelectorAll("#main .v").length>20`, 15000, "본문이 뜨기");
await sleep(800);

if (/^\d/.test(PART) && !["1-1", "1-9", "1-11", "1-12", "1-13", "1-14", "1-15", "11-2", "11-3"].includes(PART)) { await clickText("#oi button", "나중에 할게요"); await tap("#hm [data-go=read]"); await sleep(300); await dismissHint(); await sleep(3000); }   // 한 항목만 따로 돌릴 땐 첫 인사·첫 화면부터 걷기
// ── 1. 읽기 ──
await check("1-1", "앱을 열면 바로 오늘이 첫 인사 → [나중에 할게요] → 첫 화면 → [성경 읽기] → 창세기 1장 31절", async () => {
  ok(!(await ev(`return !!document.querySelector("#start,#boot")`)) && (await text("#oi")).includes("저는 별성경 속에 사는, 말씀친구 오늘이라고 해요"), "앱을 열었는데 첫 인사가 안 나옴");
  await clickText("#oi button", "나중에 할게요"); await sleep(300); ok(await visible("#hm") && !(await visible("#oi")) && (await text("#hm")).includes("내일부터는") && await ev(`return [...document.querySelectorAll("#hm .hm-peek")].some(x=>x.naturalWidth>0)`), "첫 화면이나 오늘이 그림이 안 나옴");
  await tap("#hm [data-go=read]"); await sleep(300); ok(!(await visible("#hm")) && await visible("#hint"), "[성경 읽기]를 눌렀는데 첫 화면이 남거나 처음 안내가 없음");
  await dismissHint();
  ok((await text("#main h1")).includes("창세기"), "제목에 창세기가 없음");
  ok(await ev(`return document.querySelectorAll("#main .v").length`) === 31, "절 수가 31이 아님");
});
await check("1-2", "다음 장 › / 이전 장 ‹", async () => {
  await click("#next"); await until(`return document.querySelector("#main h1").textContent.includes("2")`); await sleep(900);   // 넘김 효과가 끝날 때까지
  await click("#prev"); await until(`return document.querySelector("#main h1").textContent.includes("1")&&document.querySelectorAll("#main .v").length===31`);
});
const verPick = (role, id) => ev(`if(!document.querySelector("#sp-det.on .vr-box"))document.querySelector(".vr-open").click();const g=document.querySelector("#sp-det .vr-box");g.querySelector('[data-role="${role}"]').click();g.querySelector('.vr-c[data-ver="${id}"]').click();return 1`);   // [역본설정] 상자를 열고 고름(열어 둔 채). role: ver = 기준, ver2 = 대조
const verTog = role => ev(`document.querySelector('.vr-tog [data-role="${role}"]').click();return 1`);   // 첫 창 [기준|대조]
const verOn = (a, b = "") => until(`const p=[...document.querySelectorAll('#main .v:first-of-type p')].map(x=>x.dataset.ver);return p.join()==="${b ? a + "," + b : a}"`, 40000, `기준 ${a} · 대조 ${b || "없음"}`);
await check("1-3", "역본: [역본설정]에서 기준·대조 고르기(처음 누를 때 받기), [기준|대조] 켜고 끄기, 같은 역본은 못 고름, 받기 실패 → 다시 시도, 인터넷 없이", async () => {
  await verTog("ver2"); ok(await ev(`return document.querySelector("#sp-det.on .vr-box [data-role=ver2]").classList.contains("on")`), "대조를 안 골랐는데 [대조]를 눌러도 고르는 화면이 안 열림");
  await send("Network.enable"); await send("Network.setBlockedURLs", { urls: ["*data/bible/en/3*"] });
  await verPick("ver2", "en"); await until(`return !!document.querySelector(".vr-again")`, 40000, "받기 실패 안내"); await verOn("ko");
  await send("Network.setBlockedURLs", { urls: [] }); await click(".vr-again"); await verOn("ko", "en");
  ok(await ev(`return document.querySelector('.vr-c[data-ver="ko"]').disabled&&!document.querySelector("#read-auto").disabled`), "대조에서 개역한글(기준)이 흐리지 않거나 자동넘김이 막힘");
  await click('.vr-box [data-role="ver"]'); ok(await ev(`return document.querySelector('.vr-c[data-ver="en"]').disabled`), "기준에서 BSB(대조)가 흐리지 않음");
  await verPick("ver2", "ja"); await verOn("ko", "ja"); await verPick("ver", "en"); await verOn("en", "ja");
  ok((await text("#main h1")).startsWith("Genesis"), "기준이 BSB인데 제목이 영어가 아님");
  await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  ok(await ev(`return (await(await caches.match(new URL("data/bible/ja/66.json",location.href).href)).json()).length===22`), "받은 일본어가 폰에 없음");
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await click(".vr-src"); await sleep(300); const src = await text("#pop .src-list"); ok(src.includes("개역한글") && src.includes("BSB") && src.includes("口語訳") && !src.includes("RV"), "출처에 받은 역본만 안 나옴: " + src); await back();
  await verPick("ver", "ko"); await verOn("ko", "ja"); await back(); ok(await ev(`return !document.querySelector("#sp-det").classList.contains("on")`), "◁로 역본설정 상자가 안 닫힘");
  await verTog("ver"); await verOn("ja"); await verTog("ver"); await verOn("ko", "ja");            // 기준 끔 → 다시 켬
  await verTog("ver2"); await verOn("ko"); await verTog("ver"); await verOn("ja");                  // 대조 끔 → 혼자 켜진 기준을 또 누르면 반대쪽으로
  await verTog("ver2"); await verOn("ko"); await verTog("ver2"); await verOn("ko", "ja"); await verTog("ver2"); await verOn("ko");
});
await check("1-4", "책 고르기 → 출애굽기 3장", async () => {
  await until(`return !document.querySelector("#orb").classList.contains("big")`, 6000, "구슬이 작아짐"); await click("#orb .hit"); await until(`return !document.querySelector("#sheet").hidden`);
  ok(await ev(`return document.querySelectorAll("#sheet .book-option").length===39`), "구약 책 39권이 아님");
  // 초성 서랍(2026-12-31): 열면 잠깐 보였다가 1초 안에 사라지고, ㅊ을 누르면 창세기·출애굽기만, ◁면 다시 모두
  const choH = `return document.querySelector("#sheet .cho").offsetHeight-10`;
  ok(await ev(choH) > 60, "책 목록을 열었는데 초성이 안 보임"); await until(choH + `===0`, 2500, "초성이 저절로 사라짐");
  await clickText("#sheet .book-tab", "구약"); await sleep(80); await clickText("#sheet .cho .cho-in button", "ㅊ"); await sleep(400);
  ok(await ev(`return document.querySelectorAll("#sheet .book-option").length===2`), "ㅊ을 눌렀는데 두 권만 안 남음");
  await back(); ok(await ev(`return !document.querySelector("#sheet").hidden&&document.querySelectorAll("#sheet .book-option").length===39`), "◁로 모두 보기가 안 됨");
  await clickText("#sheet .book-option", "출애굽기"); await sleep(500);
  await clickText("#sheet .grid.num button", "3"); await sleep(1000);
  ok((await text("#main h1")).includes("출애굽기 3"), "출애굽기 3장으로 안 감: " + await text("#main h1"));
});
await check("1-5", "읽기 화면 자동넘김: 켜면 내려가고, 만지면 멈춤", async () => {
  await ev(`window.scrollTo(0,0);return 1`); await sleep(300);
  await click("#read-auto"); await sleep(300);
  ok(await ev(`return document.querySelector("#read-auto").classList.contains("run")`), "자동넘김 버튼이 안 켜짐");
  await ev(`window.__y0=scrollY;return 1`);
  await until(`return scrollY>window.__y0+20`, 40000);   // 화면 반쯤 읽은 뒤 내려가기 시작
  const ln = () => ev(`const l=document.querySelector("#ra-line"),y=l.getBoundingClientRect().top;return l.classList.contains("on")&&y>=document.querySelector("header").getBoundingClientRect().bottom-1&&y<document.querySelector("nav").getBoundingClientRect().top`);
  ok(await ln(), "금빛 줄이 읽는 화면 안에 안 보임");
  await touch("touchStart", 3, 300); await sleep(60); await touch("touchEnd", 3, 300); await sleep(400);   // 본문을 만지면
  ok(!(await ln()), "멈췄는데 금빛 줄이 남음");
  ok(await ev(`return !document.querySelector("#read-auto").classList.contains("run")`), "만져도 안 멈춤");
  const y=await ev(`return scrollY`); await sleep(1200);
  ok(Math.abs(await ev(`return scrollY`)-y)<2, "멈춘 뒤에도 계속 내려감");
  await ev(`window.scrollTo(0,0);return 1`);
});

await check("1-6", "자동넘김·🔊 길게 누르기 → 톱니와 같은 자동설정 상자(1.2배 바로), 🔊 = 소리 켜기·끄기", async () => {
  const [x, y] = await center("#read-auto");
  await touch("touchStart", x, y); await sleep(900); await touch("touchEnd", x, y); await sleep(400);
  const box = () => ev(`return document.querySelector("#sp-det").classList.contains("on")`);
  ok(await box() && (await text("#sp-det .dh b")).endsWith("자동설정"), "길게 눌러도 자동설정 상자가 안 뜸");
  ok(!(await ev(`return raOn`)), "길게 눌렀는데 자동넘김이 켜짐");
  await click("#sp-det [data-spd='1.2']"); await sleep(200);
  ok(await ev(`return st.ttsSpd===1.2&&st.raSpd===1.2`), "1.2를 눌러도 바로 안 바뀜");
  await click("#sp-det [data-spd='1']"); await sleep(200);
  await clickText("#sp-det .ai-seg button", "품질우선"); ok(await ev(`return st.aiQ==="clear"`), "품질이 바로 안 바뀜");
  await clickText("#sp-det .ai-seg button", "기기 음성"); ok(await ev(`return st.ttsEng==="web"&&!!document.querySelector("#sp-det .pitch-val").offsetWidth`), "기기 음성으로 바꿔도 높낮이가 안 보임");
  await clickText("#sp-det .ai-seg button", "AI 목소리"); await ev(`st.aiQ="auto";return 1`);
  await click("#sp-det [data-a=x]"); await sleep(300); ok(!(await box()), "X를 눌러도 상자가 안 닫힘");
  { const [a, b] = await center("#read-tts"); await touch("touchStart", a, b); await sleep(900); await touch("touchEnd", a, b); await sleep(400); }
  ok(await box() && !(await ev(`return raOn`)), "🔊를 길게 눌러도 상자가 안 뜨거나 읽기가 켜짐");
  await ev(`closeTopLayer();return 1`); await sleep(300); ok(!(await box()), "◁로 상자가 안 닫힘");
  await ev(`window.scrollTo(0,0);return 1`); await sleep(300);
  // 시험용 브라우저엔 목소리가 없어서 가짜 목소리(절마다 2초)로
  await ev(`st.ttsEng="web";let tm=null,cu=null;speechSynthesis.speak=u=>{cu=u;setTimeout(()=>u.onstart?.(),0);tm=setTimeout(()=>{cu=null;u.onend?.()},2000)};speechSynthesis.cancel=()=>{clearTimeout(tm);if(cu){const x=cu;cu=null;x.onerror?.({error:"interrupted"})}};return 1`);
  await tap("#read-tts"); await sleep(400);
  ok(await ev(`return raOn&&raVoice&&document.querySelector("#read-tts").classList.contains("run")`), "🔊를 눌러도 자동넘김+소리가 안 켜짐");
  { const [a, b] = await center("#read-tts"); await touch("touchStart", a, b); await sleep(900); await touch("touchEnd", a, b); await sleep(400); }   // 읽는 도중에 열고 바꿔도 안 멈춤
  await tap("#sp-det [data-spd='1.4']"); await sleep(200); await tap("#sp-det [data-spd='1']"); await sleep(200); await tap("#sp-det [data-a=x]"); await sleep(400);
  ok(await ev(`return raOn&&raVoice&&!setPanel.isOpen`), "읽는 중에 상자를 열고 닫았더니 읽기가 멈춤");
  await tap("#read-tts"); await sleep(300);
  ok(await ev(`return !raOn&&!raVoice&&!ttsNow&&!document.querySelector("#read-auto").classList.contains("run")`), "🔊를 다시 눌렀을 때 자동넘김까지 함께 꺼지지 않음");
  await tap("#read-tts"); await sleep(400); ok(await ev(`return raOn&&raVoice`), "껐다가 다시 눌러도 안 켜짐");
  await touch("touchStart", 3, 300); await sleep(60); await touch("touchEnd", 3, 300); await sleep(400);
  ok(!(await ev(`return raOn`)), "만져도 안 멈춤");
  await ev(`window.scrollTo(0,0);return 1`);
  // 읽어주기 = 기준·대조 중 하나만 켰을 때만(2026-12-30)
  await tap("#read-tts"); await sleep(400); await ev(`await setVers("ko","en");return 1`); await sleep(400);
  ok(await ev(`return !raVoice&&!ttsNow&&document.querySelector("#read-tts").matches(".dt:not(.run)")`), "읽는 중에 둘 다 켰는데 읽어주기가 안 꺼지거나 안 흐려짐");
  await ev(`raStop();return 1`); await tap("#read-tts"); await sleep(300);
  ok(await ev(`return !raOn`) && (await text("#toast")).includes("하나만"), "둘 다 켰는데 읽어주기가 눌림");
  await ev(`await setVers("en","");return 1`); ok(await ev(`return !document.querySelector("#read-tts").classList.contains("dt")`), "하나만 켜도 읽어주기가 흐림");
  await ev(`await setVers("ko","");window.scrollTo(0,0);return 1`);
});
await check("1-7", "🔊 읽는 중 [카드로 읽기] → 카드가 그 절부터 끊김 없이 이어 읽음, 뒤로 → 읽기 화면에서 이어 읽음", async () => {
  await tap("#read-tts"); await sleep(700);   // (1-6의 가짜 목소리 그대로, 제목·절마다 2초)
  ok(await ev(`return raOn&&raVoice&&!ttsNow`), "1절보다 장 제목을 먼저 읽지 않음");   // 2026-12-25: 장 제목 → 0.6초 → 1절
  await until(`return !!ttsNow`, 5000, "장 제목 다음 1절 읽기"); await sleep(200);
  const v = await ev(`window.__t=ttsNow;return ttsNow&&ttsNow.v`);
  ok(v !== null && v !== undefined, "🔊를 눌러도 읽지 않음");
  await tap("nav button.card-go"); await sleep(300);
  ok(await ev(`return !document.querySelector("#cards").hidden`), "카드가 안 열림");
  ok(await ev(`return autoOn&&autoVoice&&!!document.querySelector("#card-tts.on")&&!raOn`), "카드에서 자동읽기+🔊가 안 켜짐");
  ok(await ev(`return ttsNow===__t&&cardV===${v}`), "읽던 절을 끊고 다시 읽거나 다른 절 카드가 열림");
  await sleep(2200);
  ok(await ev(`return cardV>${v}&&autoVoice`), "목소리가 끝나도 다음 절로 안 넘어감");
  await tap("#card-back"); await sleep(1200);
  ok(await ev(`return document.querySelector("#cards").hidden&&raOn&&raVoice`), "뒤로 와서 이어 읽지 않음");
  await touch("touchStart", 3, 300); await sleep(60); await touch("touchEnd", 3, 300); await sleep(400);
  ok(!(await ev(`return raOn||autoOn`)), "만져도 안 멈춤");
  // 카드 🔊도 다시 누르면 자동읽기까지 함께 꺼짐, 자동읽기만 켜져 있으면 소리를 붙임(2026-12-30)
  const cardOn = () => ev(`return [autoOn,autoVoice,!!ttsNow,!!document.querySelector("#card-auto.on"),!!document.querySelector("#card-tts.on")].map(Number).join("")`);
  await tap("nav button.card-go"); await sleep(300); await tap("#card-tts"); ok((await cardOn()).startsWith("11"), "카드 🔊가 안 켜짐");
  await tap("#card-tts"); ok(await cardOn() === "00000", "카드 🔊를 다시 눌러도 자동읽기까지 안 꺼짐: " + await cardOn());
  await tap("#card-auto"); ok((await cardOn()).startsWith("10"), "카드 자동읽기만 켜기가 안 됨"); await tap("#card-tts"); ok((await cardOn()).startsWith("11"), "자동읽기에 소리가 안 붙음");
  await tap("#card-tts"); ok(await cardOn() === "00000", "소리를 붙였다가 꺼도 자동읽기까지 안 꺼짐"); await tap("#card-back"); await sleep(500);
  ok(await ev(`return document.querySelector("#cards").hidden&&!raOn`), "끈 뒤 뒤로 가면 카드가 안 닫히거나 읽기가 다시 켜짐");
  await ev(`window.scrollTo(0,0);return 1`);
});

await check("1-8", "장 넘김 자리 기억: 10절쯤 읽다 → 다음 장 → 이전 장 = 10절 그 자리", async () => {
  await ev(`window.scrollTo(0,0);return 1`); await sleep(200);
  await ev(`const r=document.querySelector('#main .v[data-verse="9"]');const hb=document.querySelector("header").getBoundingClientRect().bottom;window.scrollBy(0,r.getBoundingClientRect().top-hb-30);return 1`); await sleep(300);
  const before = await ev(`return JSON.stringify(readSpot())`);
  const c0 = await ev(`return st.c`);
  await ev(`document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));return 1`); await sleep(900);
  ok(await ev(`return st.c===${c0}+1&&scrollY<=8`), "다음 장이 맨 위에서 시작하지 않음");
  await ev(`document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));return 1`); await sleep(900);
  const after = await ev(`return JSON.stringify(readSpot())`);
  ok(await ev(`return st.c===${c0}`) && before === after, "돌아왔는데 읽던 자리가 아님: " + before + " → " + after);
  await ev(`window.scrollTo(0,0);return 1`); await sleep(200);
});

await check("1-10", "구슬: 띠 = 이 장, 물 = 이 책의 어디쯤, 다 읽고 넘기면 부어짐 · 덜 읽으면 숫자만 / 손잡이 끌면 설정창(언어 줄) / 아래 메뉴 다섯 칸", async () => {
  const orb = () => ev(`const o=document.querySelector("#orb");return {ring:+o.dataset.ring,pour:!!o.dataset.pour,big:o.classList.contains("big"),pc:document.querySelector("#orb .tb2").textContent,no:document.querySelector("#orb .no").textContent}`);
  const names = await ev(`return [...document.querySelectorAll("nav .nb")].map(b=>b.querySelector(".nm").textContent+Math.round(b.offsetWidth))`);
  ok(/^검색,메모,카드(로 읽기| 읽기)?,자동넘김,읽어주기$/.test(names.map(x => x.replace(/\d+/, "")).join()) && await ev(`const n=document.querySelector("nav .card-go .nm");return n.offsetHeight<22&&n.getBoundingClientRect().right<=n.parentNode.getBoundingClientRect().right`) && (w => w[0] === 46 && w[3] === 46 && w[4] === 46 && w[1] === 46 && w[2] >= 80)(names.map(x => +x.replace(/\D+/, ""))), "아래 메뉴 다섯 칸이 아니거나 크기(카드만 크게)가 다름: " + names);
  ok(await ev(`const h=document.querySelector("header").getBoundingClientRect().height;return h>30&&h<42`), "위가 얇은 바 하나가 아님");
  const n = await ev(`return chCount(st.b)`), c = await ev(`return st.c+1`);
  await ev(`scrollTo(0,0);return 1`); await sleep(400);
  const o0 = await orb(); ok(o0.ring < .05 && o0.no === String(c) && o0.pc === Math.round(c / n * 100) + "%", "맨 위에서 구슬이 다름: " + JSON.stringify(o0));
  await click("#next"); await sleep(1200);
  const o1 = await orb(); ok(!o1.pour && !o1.big && o1.no === String(c + 1), "덜 읽고 넘겼는데 부어지거나 숫자가 안 바뀜: " + JSON.stringify(o1));
  await ev(`scrollTo(0,1e6);return 1`); await sleep(400); ok((await orb()).ring === 1, "끝까지 내려도 띠가 안 참");
  await click("#next"); await until(`return !!document.querySelector("#orb").dataset.pour`, 2000, "띠가 부어지는 장면");
  await until(`return !document.querySelector("#orb").dataset.pour&&!document.querySelector("#orb").classList.contains("big")`, 6000, "구슬이 다시 작아짐");
  const o2 = await orb(); ok(o2.no === String(c + 2) && o2.ring < .05, "부은 뒤 새 장 숫자·빈 띠가 아님: " + JSON.stringify(o2));
  const [hx, hy] = await center("#orb .hit"); await touch("touchStart", hx, hy); await sleep(800); await touch("touchEnd", hx, hy); await sleep(500);
  ok(await ev(`return !document.querySelector("#sheet").hidden&&!!document.querySelector("#sheet .ch-head")&&document.querySelectorAll("#sheet .grid.num button").length===${n}`), "구슬을 길게 눌러도 지금 책의 장 고르기가 안 열림");
  ok(await ev(`const y=[...document.querySelectorAll("#sheet .grid.num button")].map(b=>b.getBoundingClientRect());return y.length<6||y[4].top===y[0].top&&y[5].top>y[0].top&&y[0].width>40`), "장 번호가 한 줄에 다섯 칸이 아님(다른 화면 모양이 샘)");   // 2027-01-01
  await back(); ok(await ev(`return document.querySelector("#sheet").hidden`), "◁로 장 고르기가 안 닫힘");
  await swipe(W / 2, 12, W / 2, 170); await sleep(600);
  ok(await ev(`return document.querySelector("#sp").classList.contains("on")&&!!document.querySelector("#sp .sp-vers").offsetWidth`), "손잡이를 끌어도 설정창·역본 줄이 안 보임");
  await back(); ok(await ev(`return !document.querySelector("#sp").classList.contains("on")`), "◁로 설정창이 안 닫힘");
  await ev(`window.scrollTo(0,0);return 1`);
});

// ── 2. 검색 ──
await check("2-1", "낱말 검색 '목자' → 99개, 책별 칩", async () => {
  await click("#find"); await until(`return !document.querySelector("#search").hidden`);
  await search("목자");
  const notes = await ev(`return [...document.querySelectorAll("#results .note")].map(n=>n.textContent).join(" | ")`);   // 맨 위에 '별명' 줄이 먼저 올 수 있어요(2026-12-18)
  ok(/(^| )99개/.test(notes), "99개가 아님: " + notes);
  ok(await ev(`return document.querySelectorAll("#results .bchip").length>3`), "책별 칩이 없음");
});
await check("2-2", "장절 바로 가기 '요 3:16-18' → 본문 3절, 누르면 요한복음 3장 + 테두리", async () => {
  await search("요 3:16-18");
  ok(await ev(`return document.querySelectorAll("#results .hit.jump .jv").length===3`), "본문 3절이 안 보임");
  await click("#results .hit.jump"); await sleep(1200);
  ok((await text("#main h1")).includes("요한복음 3"), "요한복음 3장으로 안 감");
  ok(await ev(`return !!document.querySelector(".range-mark")`), "테두리가 없음");
});
await check("2-3", "검색 기호 '하나님의 영 -영광' → 영광 빠짐", async () => {
  await click("#find"); await sleep(400); await search("하나님의 영 -영광");
  ok(await ev(`const h=[...document.querySelectorAll("#results .hit:not(.jump) span")];return h.length>0&&h.every(s=>!s.textContent.includes("영광"))`), "영광이 든 절이 나옴");
});
await check("2-4", "결과 누르면 본문 + 찾은 낱말 연한 형광, [성경 계속 읽기]로 꺼짐", async () => {
  await search("목자"); await click("#results .hit:not(.jump)"); await sleep(1200);
  ok(await ev(`return document.querySelectorAll("#main mark.find-mark").length>0`), "형광 표시가 없음");
  await click('nav [data-tab="read"]'); await sleep(400);
  ok(await ev(`return document.querySelectorAll("#main mark.find-mark").length===0`), "형광 표시가 안 꺼짐");
});
await check("2-5", "최근 검색(검색창 비우면 위에 보임)", async () => {
  await click("#find"); await sleep(400); await search("");
  const r = await ev(`return [...document.querySelectorAll(".rq-go")].map(b=>b.textContent).join(",")`);
  ok(r.includes("목자"), "최근 검색에 목자가 없음: " + r);
  await click("#search .x-box"); await sleep(300);
});
await check("2-6", "오타 안내 '은헤'·'beleive'·'shepard' → 혹시 은혜·believe·shepherd, 거꾸로 쓴 '요 3:18-16' → 3:16-18", async () => {
  await click("#find"); await sleep(400);
  const sug = async q => { await search(q); await sleep(1200); return ev(`return document.querySelector("#results .suggest .sh-ex")?.textContent||""`); };
  ok((await sug("은헤")) === "은혜", "'은헤'에 '혹시 은혜' 안내가 없음");
  ok((await sug("beleive")) === "believe", "'beleive'에 '혹시 believe' 안내가 없음");
  ok((await sug("shepard")) === "shepherd", "'shepard'에 '혹시 shepherd' 안내가 없음");
  await search("요 3:18-16");
  ok(await ev(`return document.querySelectorAll("#results .hit.jump .jv").length===3&&document.querySelector("#results .hit.jump b").textContent.includes("16-18")`), "거꾸로 쓴 범위를 3:16-18로 못 찾음");
  await click("#search .x-box"); await sleep(300);
});

// ── 3·4. 형광펜·메모 (창세기 1장) ──
await check("3-1", "절 눌러 고르기 → 아래 막대", async () => {
  await goRef("창 1:1");
  await tap("#main .v:nth-of-type(1)");
  ok(await visible("#bar"), "선택 막대가 안 뜸");
});
await check("3-2", "형광펜 칠하기·지우기", async () => {
  await click("#highlight"); await until(`return document.querySelectorAll("#pop .pal button").length===6`);
  await ev(`document.querySelectorAll("#pop .pal button")[2].click();return 1`); await sleep(500);
  ok(await ev(`return document.querySelector("#main .v").style.backgroundColor.includes("--h2")`), "노란 형광펜이 안 칠해짐");
  ok((await ev(`return localStorage.getItem("saved")||""`)).length > 2, "폰에 저장이 안 됨");
  await tap("#main .v:nth-of-type(1)"); await click("#highlight"); await sleep(400);
  await clickText("#pop button", "색 지우기"); await sleep(500);
  ok(await ev(`return !document.querySelector("#main .v").style.backgroundColor`), "형광펜이 안 지워짐");
});
await check("4-1", "메모 쓰기·저장 → 절 밑에 보임", async () => {
  await tap("#main .v:nth-of-type(2)"); await click("#memo"); await until(`return !!document.querySelector("#pop textarea")`);
  await ev(`const a=document.querySelector("#pop textarea");a.value="확인용 메모";a.dispatchEvent(new Event("input"));return 1`);
  await clickText("#pop button", "저장"); await sleep(500);
  ok((await ev(`return [...document.querySelectorAll("#main .v")][1].querySelector("button.memo")?.textContent||""`)).includes("확인용 메모"), "메모가 절 밑에 안 보임");
});
await check("4-2", "메모 글씨 누르면 고치기 창 → 지우고 저장", async () => {
  await ev(`[...document.querySelectorAll("#main .v")][1].querySelector("button.memo").click();return 1`); await until(`return !!document.querySelector("#pop textarea")`);
  await ev(`const a=document.querySelector("#pop textarea");a.value="";a.dispatchEvent(new Event("input"));return 1`);
  await clickText("#pop button", "저장"); await sleep(500);
  ok(await ev(`return ![...document.querySelectorAll("#main .v")][1].querySelector("button.memo")`), "메모가 안 지워짐");
});

// ── 5. 마이노트 ──
await check("5-1", "마이노트 담기 → 마이노트에 보임 → 빼기", async () => {
  await tap("#main .v:nth-of-type(3)"); await click("#keep"); await sleep(600);
  await click('nav [data-tab="notes"]'); await sleep(900);
  ok((await text("#main")).includes("창세기"), "마이노트에 담은 구절이 없음");
  ok((await text('nav [data-tab="read"]')).trim()==="성경" && !(await ev(`return document.querySelector('nav [data-tab="read"]').classList.contains("card-go")`)), "마이노트 탭 둘째 칸이 [성경]이 아님");
  await clickText("#main .note-acts button", "빼기"); await sleep(600);
  await click('nav [data-tab="read"]'); await sleep(900);
});

// ── 6. 별 탭 ──
await check("6-1", "별 탭 목록 → 항목 누르면 이동 → [별 목록으로] 돌아오기", async () => {
  await click("#where"); await until(`return !document.querySelector("#sheet").hidden`);
  await click("#sheet button.star-tab"); await until(`return document.querySelectorAll("#sheet .star-row").length>20`, 6000, "별 목록");
  await click("#sheet .star-row"); await sleep(1200);
  ok(await ev(`return document.querySelector("#sheet").hidden`), "별 목록이 안 닫힘");
  ok((await text('nav [data-tab="notes"]')).includes("별"), "아래 탭에 [별 목록으로]가 없음");
  await click('nav [data-tab="notes"]'); await sleep(800);
  ok(await ev(`return !document.querySelector("#sheet").hidden&&document.querySelectorAll("#sheet .star-row").length>20`), "별 목록으로 안 돌아옴");
  await back(); ok(await ev(`return document.querySelector("#sheet").hidden`), "◁로 별 목록이 안 닫힘");
});

// ── 7. 카드성경 ──
await check("7-1", "카드 열기 → 리본 제목·말씀·n/전체", async () => {
  await goRef("시 23:1");
  await click("nav button.card-go"); await until(`const c=document.querySelector("#cards");return !!c&&!c.hidden&&getComputedStyle(c).display!=="none"`);
  await sleep(800);
  ok((await text("#cards .cref")).includes("시편"), "리본 제목에 시편이 없음");
  ok(!(await visible("#cardbtn")), "위 [카드] 버튼이 아직 있음");
  ok((await text("#cards .cverse-count")).includes("1/6"), "1/6이 아님: " + await text("#cards .cverse-count"));
});
await check("7-2", "위로 밀면 다음 절(2/6)", async () => {
  await swipe(+W * .5, +H * .62, +W * .5, +H * .2); await sleep(400);
  ok((await text("#cards .cverse-count")).includes("2/6"), "2/6이 아님: " + await text("#cards .cverse-count"));
});
await check("7-3", "왼쪽으로 밀면 다음 장(시편 24편, 겹쳐 덮기)", async () => {
  await swipe(+W * .85, +H * .5, +W * .1, +H * .5); await sleep(900);
  ok((await text("#cards .cref")).includes("24"), "시편 24편으로 안 감: " + await text("#cards .cref"));
  ok(await ev(`return document.querySelectorAll("#cards").length===1`), "넘김용 복사본이 남아 있음");
});
await check("7-4", "톱니 → 설정판 열고 ×로 닫기", async () => {
  await click("#cards .card-gear"); await until(`return !!document.querySelector("#wheel.card-settings")&&!document.querySelector("#wheel").hidden`);
  await click("#wheel .x-box"); await sleep(500);
  ok(await ev(`const w=document.querySelector("#wheel");return !w||w.hidden||!w.classList.contains("card-settings")||getComputedStyle(w).display==="none"`), "설정판이 안 닫힘");
});
await check("7-5", "◁로 카드 닫기", async () => {
  await back(); await sleep(400);
  ok(await ev(`const c=document.querySelector("#cards");return !c||c.hidden||getComputedStyle(c).display==="none"`), "카드가 안 닫힘");
});
await check("7-6", "자동읽기: 저절로 다음 절 → 멈춤 → 뒤로 = 돌아갈 구절 고르기", async () => {
  await click("nav button.card-go"); await until(`const c=document.querySelector("#cards");return !!c&&!c.hidden&&getComputedStyle(c).display!=="none"`);
  await sleep(800);
  const first = await text("#cards .cverse-count");
  await click("#card-auto"); await sleep(300);
  ok(await ev(`return !!document.querySelector("#card-auto.on")&&!!document.querySelector("#cards .auto-pill")`), "자동읽기 버튼이 안 켜짐(금색·진행 알약 없음)");
  await until(`return document.querySelector("#cards .cverse-count")?.textContent!==${JSON.stringify(first)}`, 15000);
  await click("#card-auto"); await sleep(300);
  ok(await ev(`return !document.querySelector("#card-auto.on")&&!document.querySelector("#cards .auto-pill")`), "다시 눌러도 안 멈춤");
  await click("#card-back"); await until(`return !!document.querySelector("#auto-back .ab-opt")`);
  ok((await text("#auto-back")).includes("어느 구절로 돌아갈까요"), "돌아갈 구절 고르기 창이 안 뜸");
  await clickText("#auto-back button", "자동넘김을 시작한 구절"); await sleep(600);
  ok(await ev(`const c=document.querySelector("#cards");return !c||c.hidden||getComputedStyle(c).display==="none"`), "고른 뒤 카드가 안 닫힘");
});
await check("7-7", "카드 형광펜: 말씀 길게 → 창(색·구절 담기·복사), 자동읽기 멈춤 → 노랑·담기 = 리본 밑 깃발, 지우면 사라짐", async () => {
  await click("nav button.card-go"); await until(`return !!document.querySelector("#cards .cko")`, 6000); await sleep(1200);
  await click("#card-auto"); await sleep(300);
  const hold = async () => { const [x, y] = await ev(`const b=document.querySelector("#cards .cko").getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]`); await touch("touchStart", x, y); await sleep(800); await touch("touchEnd", x, y); await sleep(500); };
  await hold();
  ok(await visible("#pop .pal") && (await text("#pop")).includes("구절 담기") && (await text("#pop")).includes("복사"), "길게 눌러도 형광펜 창이 안 뜸");
  ok(await ev(`return !document.querySelector("#card-auto.on")`), "자동읽기가 안 멈춤");
  await ev(`document.querySelectorAll("#pop .pal button")[2].click();return 1`); await sleep(500);
  await hold(); await click("#pop .cm-keep"); await sleep(700);
  ok(await ev(`const f=document.querySelector("#cards .cref .ct .cflags");return !!f&&f.children.length===2&&!!f.querySelector("i.m")`), "리본 밑 색·M 깃발이 안 보임");
  await hold(); await clickText("#pop button", "색 지우기"); await sleep(500);
  await hold(); await click("#pop .cm-keep"); await sleep(700);
  ok(await ev(`return !document.querySelector("#cards .cflags")`), "지웠는데 깃발이 남음");
  await back(); await sleep(600);
});

// ── 8. 화면 설정 ──
await check("8-1", "설정창 색상 토글: 누를 때마다 밝게↔어둡게, 길게 누르면 자동", async () => {
  await click("#aa"); await until(`return document.querySelector("#sp").classList.contains("on")`); await sleep(500);
  const skin = () => ev(`return document.documentElement.dataset.skin`), s0 = await skin();
  await click("#sp .tog"); await sleep(300); const a = await skin();
  await click("#sp .tog"); await sleep(300); const b = await skin();
  ok(a !== b && b === s0 && await ev(`return st.skin!=="auto"`), `토글로 화면 색이 안 바뀜(${s0} → ${a} → ${b})`);
  const [x, y] = await center("#sp .tog"); await touch("touchStart", x, y); await sleep(800); await touch("touchEnd", x, y); await sleep(300);
  ok(await ev(`return st.skin==="auto"`), "길게 눌러도 자동으로 안 돌아옴");
  await back(); ok(await ev(`return !document.querySelector("#sp").classList.contains("on")`), "◁로 설정창이 안 닫힘");
});
await check("8-2", "설정창 크기 +/−: 바로 바뀌고 읽던 절이 제자리에", async () => {
  const size = () => ev(`return getComputedStyle(document.documentElement).getPropertyValue("--size").trim()`), s0 = await size();
  await ev(`const r=document.querySelector('#main .v[data-verse="9"]');window.scrollBy(0,r.getBoundingClientRect().top-document.querySelector("header").getBoundingClientRect().bottom-30);return 1`); await sleep(400);
  const v0 = await ev(`return readSpot().v`);
  await click("#aa"); await sleep(500);
  await click('#sp [data-k="1"]'); await sleep(400); await click('#sp [data-k="1"]'); await sleep(500);
  ok(await size() !== s0, "크기 +를 눌러도 글자가 안 커짐");
  ok(await ev(`return readSpot().v`) === v0, "글자 크기를 바꿨더니 읽던 절이 달라짐");
  await click('#sp [data-k="-1"]'); await sleep(300); await click('#sp [data-k="-1"]'); await sleep(300);
  ok(await size() === s0, "원래 크기로 안 돌아옴");
  await touch("touchStart", 3, 520); await sleep(60); await touch("touchEnd", 3, 520); await sleep(400);
  ok(await ev(`return !document.querySelector("#sp").classList.contains("on")`), "창 밖을 만져도 안 닫힘");
  await ev(`window.scrollTo(0,0);return 1`);
});

await check("8-3", "내 정보 안 내 기록: 담은 구절·형광펜·메모 개수, 내보내면 메모가 든 파일, 가져오면 지운 메모가 돌아옴, 테스트 앱 파일은 막음", async () => {
  await click("#aa"); await sleep(500);
  ok(await ev(`return document.querySelector("#sp .in").getBoundingClientRect().bottom<innerHeight&&!document.querySelector("#sp").textContent.includes("백업하기")`), "설정창이 화면을 넘치거나 내보내기가 남아 있음");
  await click(".pf-open"); await sleep(300); const cnt = () => ev(`return document.querySelector(".pf-bk p").textContent.match(/\\d+/g).map(Number)`), c0 = await cnt(); ok((await text(".pf-bk p")) === `현재 ${c0[0]}개의 담은 구절, ${c0[1]}개의 형광펜, ${c0[2]}개의 손글씨 메모가 있습니다.` && (await ev(`return [...document.querySelectorAll(".pf-bk button")].map(x=>x.textContent).join()`)) === "백업하기,복원하기", "내 기록 칸이 다름: " + await text(".pf-bk"));
  await ev(`window.keepS=[...saved];await change(0,0,3,{n:true});await change(0,0,4,{color:2});await change(0,0,5,{memo:{r:"가"}});pfOpen();return 1`); const c1 = await cnt(); ok(c1[0] === c0[0] + 1 && c1[1] === c0[1] + 1 && c1[2] === c0[2] + 1, "개수가 안 맞음: " + c0 + " → " + c1); await ev(`for(const v of [3,4,5])await change(0,0,v,{n:false,color:null,memo:null});return 1`);
  await ev(`window.keep0=localStorage.saved;await change(0,0,2,{memo:{r:"옮길 메모"}});const c=URL.createObjectURL,k=HTMLAnchorElement.prototype.click;URL.createObjectURL=b=>{window.bkBlob=b;return "blob:x"};HTMLAnchorElement.prototype.click=function(){window.bkName=this.download};document.querySelector(".pf-bk button").click();URL.createObjectURL=c;HTMLAnchorElement.prototype.click=k;window.bkFile=JSON.parse(await bkBlob.text());return 1`);
  ok(await ev(`return /^별성경-기록-\\d{8}\\.json$/.test(bkName)&&JSON.stringify(bkFile.data.saved).includes("옮길 메모")`), "내보낸 파일에 메모가 없음");
  ok(await ev(`await change(0,0,2,{memo:null});const m=bkMerge(bkFile.data);return !localStorage.saved.includes("옮길 메모")&&JSON.stringify(m.saved).includes("옮길 메모")`), "가져와도 메모가 안 돌아옴");
  await ev(`bkAsk({...bkFile,env:"test"});return 1`); ok((await text(".ai-dlg")).includes("테스트 앱에서 백업한"), "테스트 앱 파일을 막지 않음");
  await click(".ai-dlg .ask-row button"); await ev(`oiClose();return 1`); await sleep(300);
  // 가져온 뒤 시작 화면이 아니라 보던 자리로(2026-12-31)
  const file = await ev(`return JSON.stringify(bkFile)`), was = await ev(`return [st.b,st.c,scrollY]`); await ev(`await go(18,22,0);await go(0,2,0);window.scrollTo(0,500);return 1`); await sleep(400); const at = await ev(`return readSpot().v`);
  await ev(`bkAsk(${file});return 1`); await click(".ai-dlg .ask-row button"); await sleep(400); await until(`return document.querySelector("#toast").textContent.includes("기록을 복원했어요")`, 15000, "가져온 뒤 알림"); await sleep(500);
  ok(await ev(`return !document.querySelector("#hm.on,#oi.on")&&st.b===0&&st.c===2&&Math.abs(readSpot().v-${at})<=0`), "가져온 뒤 보던 자리로 안 돌아옴");
  await ev(`await go(${was[0]},${was[1]});window.scrollTo(0,${was[2]});return 1`); await sleep(400);   // 다음 시험을 위해 원래 자리로
});

await check("8-5", "복원하기: 새로 적은 것이 있을 때만 [합치기][지우고 되돌리기], 끈 쪽은 그대로, 되돌린 뒤 [복원 취소하기]", async () => {
  const KS = ["saved", "schedule", "tong:plans", "recite", "profile"], raw = () => ev(`return ${JSON.stringify(KS)}.map(k=>localStorage.getItem(k))`), dlg = () => text(".ai-dlg"), keep = await raw();
  const reload = async b => { await clickText(".ai-dlg button", b); await sleep(500); await until(`return typeof bkAsk==="function"&&!document.querySelector("#toast").hidden&&/복원|되돌렸/.test(document.querySelector("#toast").textContent)`, 15000, b + " 뒤 알림"); await sleep(300); };
  await ev(`await change(0,0,2,{memo:{r:"옛 메모"}});const s=scClean(load("schedule",null));s.custom=[{id:"old",kind:"meet",title:"옛 약속",year:2027,month:3,day:1,repeat:"once"}];stash("schedule",s);window.F=bkMake();return 1`); const F = await ev(`return JSON.stringify(F)`), base = await raw();
  await ev(`bkAsk(${F});return 1`); ok((await dlg()).includes("말씀 기록") && (await dlg()).includes("복원하기") && !(await dlg()).includes("합치기"), "바뀐 것이 없는데 물음: " + await dlg()); await back();
  const write = `await change(0,0,2,{memo:{r:"새 메모"}});await change(0,0,6,{n:true});await change(0,0,7,{color:1});const s=scClean(load("schedule",null));s.custom.push({id:"new",kind:"meet",title:"새 약속",year:2027,month:3,day:2,repeat:"once"});stash("schedule",s);return 1`;
  await ev(write); const now = await raw(); await ev(`bkAsk(${F});return 1`); ok((await dlg()).includes("담은 구절 1개 · 형광펜 1개 · 메모 1개 · 일정 1개"), "새로 적은 것의 개수가 다름: " + await dlg()); await shot("8-5_restore");
  await click('.bk-chk[data-g="word"]'); ok(!(await dlg()).includes("담은 구절 1개") && (await dlg()).includes("일정 1개"), "말씀을 꺼도 셈"); await click('.bk-chk[data-g="sched"]'); ok(await ev(`return document.querySelector(".bk-low button").disabled`), "둘 다 꺼도 눌림"); await click('.bk-chk[data-g="word"]');
  await reload("지우고 되돌리기"); const a = await raw(); ok(a[0].includes("옛 메모") && !a[0].includes("새 메모") && !a[0].includes("b0c0v6") && a[1] === now[1], "말씀만 되돌리기가 다름: " + a.slice(0, 2));
  await ev(`pfOpen();return 1`); await click(".bk-undo"); await reload("복원 취소하기"); const u = await raw(); ok(u[0] === now[0] && u[1] === now[1] && await ev(`return localStorage.getItem("bkUndo")===null`), "복원 취소로 안 돌아옴");
  await ev(`bkAsk(${F});return 1`); await reload("합치기"); const m = await raw(); ok(["옛 메모", "새 메모", "b0c0v6", "b0c0v7"].every(x => m[0].includes(x)) && m[1].includes("옛 약속") && m[1].includes("새 약속"), "합치기에서 잃은 것이 있음: " + m.slice(0, 2));
  await ev(`bkAsk(${F});return 1`); await reload("지우고 되돌리기"); const e = await raw(); ok(!e[0].includes("새 메모") && !e[1].includes("새 약속") && e[1].includes("옛 약속") && e[2] === base[2], "모두 되돌리기가 다름: " + e.slice(0, 2));
  await ev(`const k=${JSON.stringify(keep)},n=${JSON.stringify(KS)};n.forEach((x,i)=>k[i]===null?localStorage.removeItem(x):localStorage.setItem(x,k[i]));localStorage.removeItem("bkUndo");return 1`); await send("Page.reload"); await sleep(1500); await until(`return typeof hmOff==="function"&&typeof setPanel!=="undefined"`, 9000, "다시 열기"); await ev(`hmOff();hideHint();return 1`); await sleep(500);
});

await check("8-4", "설정창 업데이트 체크: 최신이면 ✓, 새 버전이면 금빛 단추 → '업데이트할까요?' → [나중에]·◁, 인터넷이 없으면 다시 확인", async () => {
  const row = () => ev(`const r=document.querySelector(".sp-upd");return r.querySelector("small").textContent+"|"+r.querySelector("button").className`), fake = v => ev(`window.fetch0=window.fetch0||fetch;window.fetch=(u,o)=>/version\\.json/.test(u)?${v ? `Promise.resolve(new Response('{"version":'+(${v})+'}'))` : `Promise.reject(Error("끊김"))`}:fetch0(u,o);return 1`);
  const press = async () => { await click(".sp-upd button"); await sleep(900); };
  await fake("APP_VERSION"); await click("#aa"); await sleep(600); ok((await row()) === await ev(`return "최신 버전이에요 · "+APP_VERSION+"|upd-ok"`), "최신일 때: " + await row());
  await fake("APP_VERSION+1"); await press(); ok((await row()) === "새 버전이 나왔어요|upd-new" && (await text(".ai-dlg")).includes("업데이트할까요?"), "새 버전일 때: " + await row());
  await clickText(".ai-dlg button", "나중에"); ok(!(await visible(".ai-dlg")), "[나중에]로 안 닫힘"); await click(".sp-upd button"); await sleep(200); ok(await visible(".ai-dlg"), "다시 눌러도 안 물음"); await back(); ok(!(await visible(".ai-dlg")) && await ev(`return setPanel.isOpen`), "◁가 물음만 닫지 않음");
  await ev(`setPanel.close();return 1`); await sleep(500); await fake(""); await click("#aa"); await sleep(600); ok((await row()) === "인터넷 연결을 확인해 주세요|upd-re", "인터넷이 없을 때: " + await row()); await fake("APP_VERSION"); await press(); ok((await row()).endsWith("upd-ok"), "다시 확인이 안 됨");
  ok(await ev(`return document.querySelector("#sp .in").getBoundingClientRect().bottom<innerHeight`), "설정창이 화면을 넘침"); await ev(`window.fetch=fetch0;setPanel.close();return 1`); await sleep(500);
});

// ── 11. 암송모드(js/recite.js) ──
await check("11-1", "암송 담기: 떨어진 절은 안내만, 이어진 2절은 한 구절, 담긴 구절은 연습으로, 내보내기·합치기에 암송 기록", async () => {
  await goRef("요 3:16"); await sleep(400);
  const pick = async (...n) => { await ev(`sel=new Set([${n}]);refresh();paintBar();return 1`); await sleep(200); };
  const items = () => ev(`return (JSON.parse(localStorage.getItem("recite")||"null")?.items||[]).map(i=>i.id+"/"+i.program).join()`);
  await pick(15, 17); await click("#recite-add"); await sleep(200);
  ok((await text("#toast")).includes("이어진 절만") && await items() === "", "떨어진 절인데 담기거나 안내가 없음: " + await items());
  await pick(15, 16); ok(await ev(`const b=[...document.querySelectorAll("#bar button")];return b.length===6&&b.every(x=>x.getBoundingClientRect().right<=innerWidth)`), "막대 버튼이 화면을 넘침");
  await click("#recite-add"); await sleep(400);
  ok(await items() === "b42c2v15-16/mine" && (await text("#toast")).includes("요 3:16~17"), "이어진 2절이 한 구절로 안 담김: " + await items());
  await pick(15, 16); ok(await ev(`return document.querySelector("#recite-add").getAttribute("aria-label")`) === "암송 목록에 있어요", "담긴 구절인데 버튼이 그대로");
  await click("#recite-add"); await until(`return !!document.querySelector("#rc-card.on .cref .ct")`, 5000, "담긴 구절 → 연습 카드");
  ok((await text("#rc-card .ct")).includes("요한복음 3장 16–17절"), "리본 제목이 다름: " + await text("#rc-card .ct"));
  await back(); ok(!(await visible("#rc-card")) && await visible("#main"), "◁가 연습 카드를 안 닫음");
  ok(await ev(`return JSON.stringify(bkMake().data.recite||"").includes("b42c2v15-16")`), "내보내기에 암송 기록이 없음");
  ok(await ev(`const D=rcRead(),x=JSON.parse(JSON.stringify(D));x.items[0].lv=3;x.items[0].due="2027-01-01";const m=rcMerge(D,x),k=rcMerge(x,D);return m.items.length===1&&m.items[0].lv===3&&k.items[0].lv===3`), "합칠 때 더 많이 외운 쪽이 안 남음");
  await ev(`localStorage.removeItem("recite");rcBar();await go(0,0,0);return 1`); await sleep(800);   // 뒤따르는 시험이 창세기 1장에서 시작하게
});

// ── 10. 블루투스 키보드 ──
const KC = { Tab: 9, Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
const key = async (k, shift) => { const p = { key: k, code: k, windowsVirtualKeyCode: KC[k], modifiers: shift ? 8 : 0 }; await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...p }); if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(400); };
const act = () => ev(`const a=document.activeElement;return (a.className||a.id||a.tagName)+"|"+(a.querySelector?.(".n")?.textContent||a.textContent.trim().slice(0,12))`);
await check("10-1", "키보드: 책 상자 Enter → 화살표로 책 고르기 → Esc, Tab으로 본문 → ↓ 다음 절 → Enter 고르기 → Esc → → 다음 장", async () => {
  await ev(`document.querySelector("#orb .hit").focus();return 1`);
  await key("Enter"); await until(`return !document.querySelector("#sheet").hidden`);
  ok((await act()).startsWith("book-option on"), "책 창이 열렸는데 지금 책에 안 들어감: " + await act());
  await key("ArrowDown"); ok(/^book-option\|/.test(await act()), "↓로 다른 책에 안 감: " + await act());
  await key("Escape"); ok(await ev(`return document.querySelector("#sheet").hidden`), "Esc로 책 창이 안 닫힘");
  for (let i = 0; i < 20 && !(await act()).startsWith("v|"); i++) await key("Tab");
  const a = await act(); ok(a.startsWith("v|"), "Tab으로 본문에 못 들어감: " + a);
  await key("ArrowDown"); const b = await act(); ok(b.startsWith("v|") && +b.split("|")[1] === +a.split("|")[1] + 1, "↓로 다음 절에 안 감: " + a + " → " + b);
  await key("Enter"); ok(await ev(`return document.activeElement.classList.contains("sel")`), "Enter로 절이 안 골라짐");
  await key("Escape"); ok(!(await ev(`return document.querySelector("#main .v.sel")`)), "Esc로 선택이 안 풀림");
  const h = await text("#main h1"); await key("ArrowRight"); await sleep(600);
  ok((await text("#main h1")) !== h, "→로 장이 안 넘어감");
  ok((await act()).startsWith("v|"), "장을 넘긴 뒤 본문에 하이라이트가 안 남음: " + await act());
  await key("ArrowLeft"); await sleep(600);
});

// ── 9. 폰 ◁ ──
// 9-2는 9-1(창이 하나도 없어야 함)보다 먼저 해요
await check("9-2", "신약 탭 → 책 → [책 다시 고르기]·◁ 둘 다 신약 책 목록으로", async () => {
  const tab = `return [...document.querySelectorAll(".book-tabs .book-tab")].find(x=>x.classList.contains("on"))?.textContent.replace(/[^가-힣]/g,"")`;
  await click("#where"); await until(`return !document.querySelector("#sheet").hidden`);
  await clickText("#sheet .book-tab", "신약"); await sleep(400);
  await clickText("#sheet .book-option", "요한복음"); await sleep(500);
  await click("#sheet button.rebook"); await sleep(500);
  ok(await ev(tab) === "신약", "[책 다시 고르기]가 신약으로 안 돌아감: " + await ev(tab));
  await clickText("#sheet .book-option", "로마서"); await sleep(500);
  await back(); await sleep(600);
  ok(!(await ev(`return document.querySelector("#sheet").hidden`)) && await ev(tab) === "신약", "◁가 신약 책 목록으로 안 돌아감");
  await back(); await sleep(600);
  ok(await ev(`return document.querySelector("#sheet").hidden`), "책 목록에서 ◁ 했는데 창이 안 닫힘");
});
await check("9-1", "아무 창도 없을 때 ◁ → 첫 화면, 거기서 ◁ → '앱을 종료할까요?', [성경 읽기] → 보던 자리", async () => {
  let asked = "";
  await ev(`window.scrollTo(0,300);return 1`); await sleep(300);
  const y0 = await ev(`return Math.round(scrollY)`);
  await ev(`document.querySelector("#read-auto").click();return 1`); await sleep(600);
  await back();
  ok(await visible("#hm"), "◁ 했는데 첫 화면이 안 나옴");
  const y1 = await ev(`return Math.round(scrollY)`); await sleep(500);
  ok(await ev(`return Math.round(scrollY)`) === y1 && !(await ev(`return document.querySelector("#read-auto").classList.contains("run")`)), "첫 화면 뒤에서 자동넘김이 계속 감");
  await send("Page.enable");
  const wait = new Promise(r => { const h = e => { const m = JSON.parse(e.data); if (m.method === "Page.javascriptDialogOpening") { asked = m.params.message; send("Page.handleJavaScriptDialog", { accept: false }); r(); } }; ws.addEventListener("message", h); setTimeout(r, 2500); });
  await back(); await wait;
  ok(asked.includes("종료"), "종료 물음이 안 뜸");
  ok(await visible("#hm"), "종료 [취소] 뒤에 첫 화면이 아님");
  await tap("#hm [data-go=read]");
  ok(!(await visible("#hm")) && Math.abs(await ev(`return Math.round(scrollY)`) - y1) < 2 && y0 > 0, `[성경읽기]로 보던 자리에 안 돌아옴(처음 ${y0} · 첫 화면 ${y1} · 지금 ${await ev(`return Math.round(scrollY)+" "+document.querySelector("#hm").className`)})`);
  await back(); ok(await visible("#hm"), "두 번째 ◁가 첫 화면으로 안 감");
  await tap("#hm [data-go=read]");
  // 위 손잡이: 화면 맨 위에서 떨어져 있고, 가운데가 아닌 오른쪽 끝을 끌어도 열림
  ok(await ev(`return document.querySelector("#sp-bar i").getBoundingClientRect().top>=20`), "손잡이가 화면 맨 위에 붙어 있음");
  await swipe(+W - 25, 42, +W - 25, 220);
  ok(await ev(`return document.querySelector("#sp").classList.contains("on")`), "오른쪽 끝을 끌면 설정창이 안 열림");
  await back(); ok(!(await ev(`return document.querySelector("#sp").classList.contains("on")`)) && !(await visible("#hm")), "◁가 설정창만 닫지 않음");
  // 설정창이 내려와 있을 때 구절을 누르면(짧게·길게) 창만 닫히고, 그다음 터치부터 골라짐(2026-12-30)
  const low = () => ev(`const r=[...document.querySelectorAll("#main .v")].map(v=>v.getBoundingClientRect()).find(r=>r.top>Math.max(innerHeight*.5,document.querySelector("#sp").getBoundingClientRect().bottom)&&r.top+12<innerHeight-70);return [r.left+r.width/2,r.top+10]`);
  const press = async (x, y, ms) => { await touch("touchStart", x, y); await sleep(ms); await touch("touchEnd", x, y); await sleep(400); };
  for (const ms of [60, 800]) {
    await swipe(+W - 25, 42, +W - 25, 220); ok(await ev(`return setPanel.isOpen`), "설정창이 안 열림");
    const [x, y] = await low();
    ok(await ev(`return !!document.elementFromPoint(${x},${y})?.closest("#main .v")`), "누를 구절이 설정창에 가려 있음");
    await press(x, y, ms);
    ok(await ev(`return !setPanel.isOpen&&sel.size===0`), "설정창을 닫는 터치로 구절이 골라짐(" + ms + "ms)");
    await press(x, y, ms); ok(await ev(`return sel.size===1`), "설정창을 닫은 뒤 구절이 안 골라짐(" + ms + "ms)");
    await press(x, y, 60); ok(await ev(`return sel.size===0`), "고른 구절이 안 풀림");
  }
});

// 통독 첫 화면(2026-12-30)이 먼저 나오니: 신약 60일 통독 43일째(오늘 = 살전 1~4장)를 [책, 장] 자리로 심고 [바로 읽기]
const atStart = async (url = APP_URL) => { await ev(`localStorage.setItem("profile",'{"onboardingDone":true}');return 1`); await send("Page.navigate", { url }); await until(`return typeof hmStart==="function"&&!!document.querySelector("#hm.on .hm-card")`, 9000, "앱을 열면 첫 화면"); };   // 첫 인사는 마친 것으로
const seedPlan = (b, c, days = 42) => ev(`localStorage.setItem("tong:plans",JSON.stringify({active:[{pid:"nt",days:60,start:"2026-10-01",done:Array.from({length:${days}},(_,i)=>"2025-01-"+i),at:[${b},${c}]}],ended:[]}));return 1`);
const readToday = async () => { await until(`return !!document.querySelector("#th.on .th-read")`, 10000, "통독 첫 화면"); await click("#th .th-read"); };
// ── 12. 첫 화면·첫 인사·일정관리(js/first.js·js/sched.js, 2026-12-31) ──
const setVal = (sel, v) => ev(`const i=document.querySelector(${JSON.stringify(sel)});i.value=${JSON.stringify(v)};i.dispatchEvent(new Event("input"));return 1`);
const stored = k => ev(`return JSON.parse(localStorage.getItem("${k}"))`);
await check("12-1", "첫 인사: 이름·직분 바꿀 때마다 부르는 이름, 교회 비워도 됨 → 첫 화면 '통독을 시작해 볼까요?' → 설정창 [내 정보](하루 분량은 없음)에서 교회", async () => {
  await ev(`for(const k of ["profile","schedule","tong:plans","recite"])localStorage.removeItem(k);return 1`); await send("Page.navigate", { url: APP_URL }); await until(`return !!document.querySelector("#oi.on .oi-1")`, 9000, "첫 인사"); await clickText("#oi button", "반가워요"); const call = () => text("#oi .pf-call"), chip = k => ev(`document.querySelector('#oi [data-k="${k}"]').click();return 1`);
  ok(await ev(`return [...document.querySelectorAll("#oi .ol-body>:not(.oi-foot),#oi .oi-foot>:not(.oi-stick)")].every((x,i,a)=>{const r=x.getBoundingClientRect();return r.width>innerWidth-40&&(!i||r.top>=a[i-1].getBoundingClientRect().bottom)})`), "둘째 장이 위아래 한 줄로 안 놓임");
  ok(await ev(`const b=document.querySelector(".oi-stick button"),at=y=>{oi.scrollTop=y;const r=b.getBoundingClientRect();return Math.round(innerHeight-r.bottom)},a=at(0),z=at(9999),d=document.querySelector(".oi-2 .oi-dots").getBoundingClientRect().bottom<b.getBoundingClientRect().top;oi.scrollTop=0;return a===z&&a<40&&d`), "확인 버튼이 화면 맨 아래에 안 붙어 있음"); ok(await call() === "친구 님", "이름이 없을 때 '친구 님'이 아님"); await setVal("#pf-name", "정우"); ok(await call() === "정우 님", "이름만 = 정우 님이 아님");
  for (const [k, w] of [["집사", "정우 집사님"], ["청년", "정우 청년"], ["학생", "정우 학생"], ["none", "정우 님"]]) { await chip(k); ok(await call() === w, `${k} → ${await call()}`); }
  await chip("custom"); await setVal("#pf-custom", "선교사"); ok(await call() === "정우 선교사님", "직접 입력: " + await call()); await chip("집사");
  await back(); ok((await text("#oi")).includes("말씀친구 오늘이"), "◁가 앞 장으로 안 감"); await clickText("#oi button", "반가워요"); ok(await call() === "정우 집사님", "◁ 뒤에 적은 이름이 사라짐");
  await clickText("#oi button", "이렇게 불러 줘요"); ok((await text("#oi")).includes("정우 집사님, 출석하시는 교회를"), "셋째 장이 다름"); await clickText("#oi button", "다음 화면으로"); await sleep(300); ok(await visible("#gd.ask"), "첫 인사 뒤 한 바퀴 묻기가 없음"); await tap("#gd .gd-later");
  await sleep(300); ok(await visible("#hm") && !(await visible("#oi")) && (await text("#hm .hm-card.invite")).includes("시작해 볼까요?") && / \((월|화|수|목|금|토|주일)\)$/.test(await text("#hm .hm-top small")), "첫 인사 뒤 첫 화면이 다름: " + await text("#hm"));
  const p = await stored("profile"), pl = (await stored("tong:plans"))?.active || []; ok(p.name === "정우" && p.title === "집사" && p.church === "" && !("dailyChapters" in p) && p.onboardingDone && !pl.length, "저장한 값이 다름: " + JSON.stringify([p, pl]));
  await tap("#hm [data-go=read]"); await dismissHint(); await ev(`setPanel.open();return 1`); await sleep(400); ok((await text(".pf-open")) === "정우 집사님 ›", "설정창 내 정보 줄: " + await text(".pf-open"));
  await click(".pf-open"); await sleep(300); await setVal("#pf-church", "동탄 ○○교회"); ok(!(await text("#oi")).includes("하루 분량"), "내 정보에 하루 분량이 남아 있음"); ok((await text("#oi .pf-view")) === "이렇게 부를게요정우 집사님수정" && (await text("#oi")).includes("어디로도 보내지"), "내 정보 모양이 다름: " + await text("#oi")); await clickText("#oi button", "저장하기"); await sleep(300);
  ok((await stored("profile")).church === "동탄 ○○교회", "내 정보의 교회가 안 바뀜"); ok(!(await visible("#oi")), "내 정보가 안 닫힘");
  await ev(`pfOpen();return 1`); await sleep(200); ok((await text("#oi")).includes("동탄 ○○교회수정") && !(await text("#oi")).includes("어디로도 보내지") && !(await visible("#pf-name")) && !(await visible("#pf-church")), "교회를 적은 뒤 한 줄 + [수정]이 아님: " + await text("#oi"));
  await ev(`document.querySelectorAll("#oi .pf-fix")[0].click();document.querySelector("#oi .pf-fix").click();return 1`); await setVal("#pf-name", "민수"); await setVal("#pf-church", "새 교회"); ok(!(await text("#oi")).includes("어디로도 보내지"), "교회를 고칠 때 설명이 나옴"); await clickText("#oi button", "저장하기"); await sleep(200);
  ok(await ev(`const p=pfRead();return p.name+p.title+p.church`) === "민수집사새 교회", "[수정]으로 바꾼 값이 안 담김"); await ev(`pfSave({...pfRead(),name:"정우",church:"동탄 ○○교회"});pfPaintRow();return 1`);
  await ev(`tongAll=tongLoad();tongBegin("all",99);return 1`); await back(); await sleep(300); ok(await visible("#hm") && (await ev(`return document.querySelector("#hm .hm-card").getAttribute("aria-label")`)).includes("창세기 1~12장"), "첫 화면에 통독 프로그램의 분량(12장)이 안 보임");
});
await check("12-2", "첫 화면: 검색 → ◁, 오늘의 말씀 누르면 카드로 → ◁ → 첫 화면(읽던 자리 그대로), 다가오는 일정", async () => {
  await until(`return !!document.querySelector(".hm-qt").dataset.ref`, 9000, "오늘의 말씀"); await tap("#hm [data-go=find]"); ok(await visible("#search"), "검색이 안 열림"); await back(); ok(!(await visible("#search")) && await visible("#hm"), "검색에서 ◁가 첫 화면으로 안 감");
  ok(await ev(`return document.querySelectorAll(".hm-soon .ol-day").length===3`) && (await ev(`return document.querySelector(".hm-soon .hm-sq").getAttribute("aria-label")`)).includes("통독, 창세기 13~24장") && / \d+:\d+/.test(await text(".hm-qt strong")), "다가오는 일정이 다름: " + await text(".hm-soon"));
  await tap("#hm [data-go=read]"); await dismissHint(); await ev(`await go(18,22,0);await go(0,2,0);window.scrollTo(0,500);return 1`); await sleep(300); const at = await ev(`return readSpot().v`); await back(); await until(`return !!document.querySelector(".hm-qt").dataset.ref`, 9000, "오늘의 말씀");
  const [b, c, v] = (await ev(`return document.querySelector(".hm-qt").dataset.ref`)).split(",").map(Number); await click(".hm-qt"); await until(`return !document.querySelector("#cards").hidden`, 5000, "오늘의 말씀 카드"); await sleep(500); ok(await ev(`return st.b===${b}&&st.c===${c}&&cardV===cardHead(${b},${c},${v})`), "카드가 오늘의 말씀 절이 아님");
  await back(); await sleep(500); ok(!(await visible("#cards")) && await visible("#hm"), "카드에서 ◁가 첫 화면으로 안 감"); await tap("#hm [data-go=read]"); await sleep(300); ok(await ev(`return st.b===0&&st.c===2&&readSpot().v===${at}`), "오늘의 말씀을 본 뒤 읽던 자리가 바뀜: " + await ev(`return [st.b,st.c,readSpot().v,${at}].join()`)); await back();
});
await check("12-3", "일정관리 첫 설정: 여쭙기 → 요일 → 시간(30분·같은 시간·자주 쓰는 시간) → 봉사 → 저장 → 주간·월간, 다시 안 물음", async () => {
  await tap("#hm [data-go=sched]"); ok((await text("#sc .ol-sheet")).includes("참석하시는 예배 스케줄을 여쭤봐도 될까요?"), "여쭙기 창이 안 뜸"); await back(); ok(await visible("#hm") && !(await visible("#sc")), "여쭙기에서 ◁가 첫 화면으로 안 감");
  await tap("#hm [data-go=sched]"); await clickText("#sc .ol-sheet button", "아니요"); await back(); await tap("#hm [data-go=sched]"); ok(!(await visible("#sc .ol-sheet")), "[아니요] 뒤에 또 물음");
  await click(".sc-cfg"); const S = "#sc .sc-set"; ok((await text(S)).includes("고른 요일: 아직 없어요"), "처음부터 고른 요일이 있음"); await clickText(S + " button", "매일"); ok(await ev(`return document.querySelectorAll(".sc-circ .on").length`) === 7, "매일이 일곱 개가 아님");
  await clickText(S + " button", "주일 · 수 · 금"); ok((await text(S)).includes("고른 요일: 수요일, 금요일, 주일"), "고른 요일 글이 다름"); await clickText(S + " button", "다음");
  const ln = k => `.sc-ln[data-k="${k}"]`, tm = async k => await text(ln(k) + " .ap") + " " + await text(ln(k) + " .tm"), on = k => ev(`return document.querySelector('${ln(k)} .chk').classList.contains("on")`);
  ok(await tm("wed-eve") === "PM 7:00" && await tm("sun-noon") === "AM 11:00" && await tm("sun-dawn") === "AM 6:00" && await on("wed-eve") && await on("sun-noon") && !(await on("wed-dawn")) && !(await on("sun-eve")), "처음 채워 둔 시간표가 다름");
  await click(ln("wed-eve") + " .pm:last-child"); ok(await tm("wed-eve") === "PM 7:30" && await tm("fri-eve") === "PM 7:30" && await tm("sun-eve") === "PM 7:30" && await tm("sun-noon") === "AM 11:00", "같은 시간 스위치가 켜졌는데 같이 안 바뀜");
  await click(".sc-sw"); await click(ln("fri-eve") + " .tap"); await clickText(".sc-card .often:not([hidden]) button", "PM 9:00"); ok(await tm("fri-eve") === "PM 9:00" && await tm("wed-eve") === "PM 7:30", "스위치를 껐는데 같이 바뀌거나 칩이 안 됨");
  { await ev(`document.querySelector('${ln("wed-eve")}').scrollIntoView({block:"center"});return 1`); const [x, y] = await ev(`const r=document.querySelector('${ln("wed-eve")} .pm').getBoundingClientRect();return [r.left+20,r.top+20]`); await touch("touchStart", x, y); await sleep(1300); await touch("touchEnd", x, y); await sleep(200); const t = await tm("wed-eve"); ok(t !== "PM 7:30" && t !== "PM 7:00", "길게 눌러도 빨리 안 넘어감: " + t); }
  await clickText(S + " button", "다음"); await clickText(S + " button", "있어요"); await clickText(S + " button", "다음"); ok((await text(S)).includes("3 / 3"), "빈 봉사인데 넘어감"); await clickText(S + " button", "찬양팀 연습"); await click(".sc-serves [data-k=sat]"); await clickText(S + " button", "+ 하나 더"); await ev(`document.querySelectorAll(".sc-serves .sc-card")[1].querySelector("[data-k=QT]").click();return 1`); ok(await ev(`return document.querySelectorAll(".sc-serves .sc-card")[1].querySelectorAll(".sc-circ .on").length===7&&["기도회","중보기도"].every(k=>!!document.querySelector('.sc-serves [data-k="'+k+'"]'))`), "QT가 매일로 안 되거나 기도회가 없음"); await clickText(S + " button", "다음");
  ok(/수경건QTAM 6:00.*예배수요예배.*금.*예배금요기도회PM 9:00.*토.*봉사찬양팀 연습PM 7:00.*주일.*예배주일 낮예배AM 11:00/.test(await text(S)), "저장 확인 글이 다름: " + await text(S)); await clickText(S + " button", "저장하기"); await sleep(300);
  const D = await stored("schedule"); ok(D.asked && D.sameTimeForAll === false && D.services.length === 3 && D.services.some(x => x.day === "fri" && x.kind === "eve" && x.label === "금요기도회" && x.time === "21:00") && JSON.stringify(D.serve) === '[{"label":"찬양팀 연습","days":["sat"],"time":"19:00"},{"label":"QT","days":["mon","tue","wed","thu","fri","sat","sun"],"time":"06:00"}]', "저장한 값이 다름: " + JSON.stringify(D));
  await ev(`scSel=rcMonday(rcDate());scPaint();return 1`); ok(/수요예배/.test(await text("#sc .sc-list")) && /찬양팀 연습/.test(await text("#sc .sc-list")) && await ev(`return document.querySelectorAll(".sc-week button").length`) === 7, "주간 목록에 안 보임");
  // AM·PM 누르면 바뀜 + 정해진 봉사를 누르면 그것 하나만 고치는 창(첫 설정이 아님), ◁ = 일정관리 그대로
  const F = "#sc .ol-sheet", serve = () => ev(`return JSON.stringify(scRead().serve)`), s0 = await serve(), openQT = async () => { await ev(`[...document.querySelectorAll("#sc .sc-list .sc-it")].find(b=>b.textContent.includes("찬양팀 연습")).click();return 1`); await sleep(300); };
  await openQT(); ok((await text(F + " h2")) === "일정 수정" && !(await visible(S)) && await ev(`return document.querySelectorAll("${F} .sc-circ .on").length`) === 1, "봉사를 눌렀을 때 일정 수정 창이 아님"); await back(); await sleep(200); ok(await visible("#sc .sc-week") && !(await visible(F)) && !(await visible(S)) && await serve() === s0, "일정 수정에서 ◁가 일정관리로 안 감");
  await openQT(); const ap = () => text(F + " .ap"); ok(await ap() === "PM", "처음이 PM이 아님"); await tap(F + " .ap"); ok(await ap() === "AM" && (await text(F + " .tm")) === "7:00", "AM으로 안 바뀜"); await click(F + " [data-k=fri]"); await clickText(F + " .sc-2 button", "저장하기"); await sleep(200);
  ok(await ev(`const v=scRead().serve[0];return v.time+v.days.join()+v.label`) === "07:00fri,sat찬양팀 연습", "일정 수정이 저장 안 됨: " + await serve()); await ev(`scEdit(D=>D.serve=${s0});scPaint();return 1`);
  await clickText("#sc .seg2 button", "월간"); ok(await ev(`return document.querySelectorAll(".sc-cal button .dots i").length`) >= 12, "월간에 점이 없음"); await click("#sc .sc-nav .arr:last-child"); await back(); const hmT = await text("#hm"), wd = await ev(`return hmDate(rcDate()).w`);   // 넣은 예배·봉사가 첫 화면에도 바로(2026-12-31)
  ok(await visible("#hm") && /QTam6:00/.test(await text("#hm .hm-sched")) && (await ev(`return document.querySelectorAll(".hm-soon .hm-ev").length`)) >= 3 && [["수요예배", 2], ["금요기도회", 4], ["찬양팀 연습", 5], ["주일 낮예배", 6]].every(([n, d]) => hmT.includes(n) === ((d - wd + 7) % 7 <= 3)), "첫 화면에 예배·봉사가 제대로 안 보임: " + hmT);
  ok((await text(".hm-top h1")) === "정우 집사님의" && (await text(".hm-top small")) === await ev(`const x=hmDate(rcDate());return x.y+"년 "+x.m+"월 "+x.d+"일 ("+["월","화","수","목","금","토","주일"][x.w]+")"`), "맨 윗줄이 다름: " + await text(".hm-top")); await click(".hm-soon .hm-ev"); await sleep(300); ok(await visible("#sc") && await ev(`return scSel>rcDate()`), "첫 화면 일정을 눌러도 일정관리의 그날이 안 열림"); await back();
  await tap("#hm [data-go=sched]"); ok(!(await visible("#sc .ol-sheet")) && await visible(".sc-cal"), "또 묻거나 마지막에 본 월간이 아님"); await clickText("#sc .seg2 button", "주간");
});
await check("12-4", "일정 넣기: 약속·음력 생일·디데이(성탄절까지·세례 받은 날로부터) → 누르면 고치기·지우기(한 번 더 묻기)", async () => {
  const F = "#sc .ol-sheet", kind = k => ev(`document.querySelector('${F} .kinds [data-k=${k}]').click();return 1`), n = () => ev(`return scRead().custom.length`);
  await tap(".sc-plus"); await kind("meet"); ok((await text(F + " .clock .ap")) + (await text(F + " .clock .tm")) === "PM12:30", "약속 처음 시간이 12:30이 아님"); await clickText(F + " button", "넣기"); ok(await n() === 0, "이름 없이 들어감"); await setVal("#sc-title", "점심 약속"); await click(F + " .sc-2 .go"); await sleep(300); ok((await text("#sc .sc-list")).includes("점심 약속pm12:30"), "약속이 목록에 없음");
  await tap(".sc-plus"); await setVal("#sc-title", "○○ 집사님"); await clickText(F + " button", "음력"); await ev(`document.querySelectorAll('${F} .num')[0].querySelector("button:last-child").click();return 1`); ok(/다음은 양력 \d{4}년 \d+월 \d+일/.test(await text(F)), "음력을 양력으로 안 바꿈"); await click(F + " .sc-2 .go");
  ok(await ev(`return lunarToSolar(2027,1,1)==="2027-02-07"&&lunarToSolar(2026,8,15)==="2026-09-25"&&scHit({kind:"bday",lunar:true,month:8,day:15,repeat:"year"},"2026-09-25")`), "설날·추석이 다름");
  // 디데이 = 종류가 아니라 체크: 앞날이면 '까지', 지난 날이면 '부터'(2026-12-31 제이쌤)
  await tap(".sc-plus"); ok(!(await text(F + " .kinds")).includes("디데이"), "종류에 아직 디데이가 있음"); await kind("anniv"); await setVal("#sc-title", "성탄절"); ok(await ev(`return !document.querySelector("${F} .pf-say.dd")`), "체크 전인데 디데이 글이 보임"); await click(F + " .dd-ck");
  const say = () => text(F + " .pf-say.dd b"), yr = up => ev(`document.querySelectorAll('${F} .num')[0].querySelector("button:${up ? "last" : "first"}-child").click();return 1`);
  ok(await say() === "오늘이 성탄절이에요!", "오늘: " + await say()); await yr(true); ok(/^성탄절까지 36[56]일$/.test(await say()), "앞날: " + await say()); await yr(false); await yr(false); ok(/^성탄절부터 36[67]일째$/.test((await say()).replace("로부터", "부터")), "지난 날: " + await say()); await yr(true); await yr(true); ok(await ev(`return document.querySelector("${F} .tp.on").dataset.k`) === "sky", "처음 테이프 색이 하늘이 아님"); await click(F + " .tp[data-k=lav]"); ok(await ev(`return [...document.querySelectorAll("${F} .pre button")].map(b=>b.textContent+(b.classList.contains("on")?"*":"")).join()`) === "3일 전,일주일 전*,한 달 전,3개월 전,오늘부터", "미리 보여 주기 선택지·기본값이 다름"); await clickText(F + " .pre button", "오늘부터"); await click(F + " .sc-2 .go"); ok(await ev(`const x=scRead().custom.at(-1);return x.kind==="anniv"&&x.dd&&x.ddNext&&x.tapeColor==="lav"`), "디데이 표시가 저장 안 됨");
  ok(await ev(`const e=(repeat,month,day,kind="meet")=>({kind,repeat,year:2026,month,day});return [scHit(e("month",1,31),"2026-02-28"),scHit(e("month",1,31),"2026-02-27"),scHit(e("month",1,31),"2025-12-31"),scHit(e("week",12,31),"2027-01-07"),scHit(e("week",12,31),"2026-12-24"),scHit(e("once",12,31),"2027-12-31"),scHit(e("year",12,31),"2027-12-31"),scHit(e("year",2,29,"bday"),"2027-02-28"),scHit(e("year",2,29,"bday"),"2028-02-29"),scHit(e("year",2,29,"bday"),"2028-02-28")].map(Number).join("")`) === "1001001110", "되풀이(말일·매주·2월 29일)가 다름");
  ok(await ev(`const t=rcDate(),x=hmDate(rcPlus(t,5)),D=p=>scClean({custom:[{kind:"meet",title:"가",year:x.y,month:x.m,day:x.d,time:"12:00",previewDays:p}]});return hmSched(rcPlus(t,5),5,D(7)).length===1&&hmSched(rcPlus(t,5),5,D(3)).length===0`), "미리 보여 주기(일주일·3일)가 안 맞음");
  // 디데이는 고른 기간 안에서만, 지난 날부터 세는 것은 늘. 옛 '그날만'(0) → 3일 전
  ok(await ev(`const old=localStorage.schedule,t=rcDate(),it=(k,p)=>{const x=hmDate(rcPlus(t,k));return {id:k+"_"+p,kind:"anniv",title:"날",year:x.y,month:x.m,day:x.d,repeat:"once",dd:true,previewDays:p}};
    localStorage.schedule=JSON.stringify({custom:[it(3,0),it(4,0),it(7,7),it(8,7),it(30,30),it(31,30),it(90,90),it(91,90),it(400,9999),it(-9,3)]});const a=[...(ddRow(true)?.querySelectorAll(".dd")||[])].map(b=>b.dataset.id).join(),n=ddRow().querySelectorAll(".dd").length,z=scRead().custom[0].previewDays;localStorage.schedule=old;return a+"|"+n+"|"+z`) === "3_0,7_7,30_30,90_90,400_9999,-9_3|10|3", "디데이가 고른 기간대로 안 보임");
  ok(await ev(`const old=localStorage.schedule,t=rcDate(),x=hmDate(rcPlus(t,5)),z=hmDate(t),it=(title,x)=>({id:title,kind:"bday",title,year:x.y,month:x.m,day:x.d,repeat:"year",dd:true,previewDays:9999});localStorage.schedule=JSON.stringify({custom:[it("김집사님",x),it("어머니 생신",x),it("아버지",z)]});
    const r=[...ddRow(true).querySelectorAll(".dd")].map(b=>b.textContent+(b.querySelector(".cake")?"*":"")).join();localStorage.schedule=old;return r`) === "오늘이 아버지 생일이에요!*,김집사님 -5일*,어머니 -5일*", "생일 디데이가 짧게 안 나옴");
  // 테이프 색: 저절로(생일 분홍·앞날 하늘·지난 날 민트), 고른 색이 먼저, 얇게(28px)
  ok(await ev(`const old=localStorage.schedule,t=rcDate(),it=(kind,k,o)=>{const x=hmDate(rcPlus(t,k));return {id:kind+k,kind,title:"날",year:x.y,month:x.m,day:x.d,repeat:kind==="bday"?"year":"once",dd:true,previewDays:9999,...o}};localStorage.schedule=JSON.stringify({custom:[it("bday",1),it("anniv",2),it("anniv",-3),it("etc",4,{tapeColor:"lemon"}),it("etc",5,{tapeColor:"없는색"})]});
    const r=[...ddRow(true).querySelectorAll(".dd")].map(b=>b.dataset.tape).join();localStorage.schedule=old;return r`) === "pink,sky,lemon,sky,mint", "테이프 색이 다름");
  const dd = await ev(`const g=(o,t)=>scDd(scClean({custom:[{title:"성탄절",year:2026,month:12,day:25,dd:true,kind:"anniv",repeat:"once",...o}]}).custom[0],t).text,p={kind:"dday",ddMode:"plus",title:"세례 받은 날",year:2016,month:5,day:15},o={kind:"dday",ddMode:"minus",yearly:true};
    return [g(p,"2026-12-31"),g(o,"2026-12-31"),g({},"2026-12-24"),g({},"2026-12-25"),g({},"2026-12-26"),g({repeat:"year",ddNext:true},"2026-12-26"),g({kind:"bday",repeat:"year",title:"어머니"},"2026-12-26"),g({kind:"bday",repeat:"year",lunar:true,month:8,day:15,title:"어머니"},"2026-09-24"),g({kind:"meet",repeat:"week",title:"모임"},"2026-12-27"),scRo("생일"),scRo("우리")].join("|")`);
  ok(dd === "세례 받은 날로부터 3,883일째|성탄절까지 359일|성탄절까지 1일|오늘이 성탄절이에요!|성탄절로부터 2일째|성탄절까지 364일|어머니 생일까지 364일|어머니 생일까지 1일|모임까지 5일|로|로", "디데이 글이 다름: " + dd);
  await back(); ok(await ev(`return [...document.querySelectorAll("#hm .hm-in>:not(.hint-edge)")].map(x=>x.className.split(" ")[0]).filter(x=>x!=="hm-late").join()`) === "hm-top,hm-today,hm-sched,dd-row,hm-soon", "첫 화면 차례가 다름"); ok(await ev(`const b=document.querySelector("#hm .dd"),q=getComputedStyle(b,"::after");return b.dataset.tape==="lav"&&parseFloat(q.height)===28&&b.offsetHeight===44`), "첫 화면 테이프 색·두께가 다름"); ok(/성탄절/.test(await text("#hm .dd-row")) && /점심 약속pm12:30/.test(await text("#hm .hm-sched")), "첫 화면에 디데이 줄이나 오늘 약속이 없음"); await click("#hm .dd"); await sleep(300); ok(await visible(F) && await ev(`return document.querySelector("#sc-title").value`) === "성탄절", "디데이를 눌러도 고치기가 안 열림");
  await clickText(F + " button", "지우기"); ok(await n() === 3 && (await text(".ai-dlg")).includes("정말 지울까요?"), "지우기 전에 안 물음"); await clickText(".ai-dlg button", "지우기"); await sleep(300); ok(await n() === 2 && await visible("#hm") && !(await visible("#sc")) && !(await visible("#hm .dd-row")), "지운 뒤 첫 화면으로 안 돌아옴");
});
await check("12-6", "[내 정보] → 첫 인사 다시 보기(테스트용): 처음처럼 빈칸, 끝까지 해도 내 정보·통독 기록은 그대로", async () => {
  const keep = () => ev(`return JSON.stringify(["profile","schedule","tong:plans","recite"].map(k=>localStorage.getItem(k)))`), open = async () => { await ev(`pfOpen();return 1`); await sleep(200); await clickText("#oi button", "첫 인사 다시 보기"); await sleep(200); };
  const k0 = await keep();
  await open(); ok((await text("#oi")).includes("말씀친구 오늘이"), "첫 인사가 안 나옴"); await clickText("#oi button", "반가워요"); ok((await text("#oi .pf-call")) === "친구 님", "빈칸으로 시작하지 않음"); await setVal("#pf-name", "다른이");
  await clickText("#oi button", "이렇게 불러 줘요"); await setVal("#pf-church", "다른교회"); await clickText("#oi button", "저장해 주세요"); await sleep(300); await tap("#gd .gd-later"); ok(JSON.parse(k0)[0].includes("정우") && await visible("#hm") && !(await visible("#oi")) && (await keep()) === k0, "다시 본 뒤 기록이 바뀌었거나 첫 화면이 아님");
  await open(); await back(); await sleep(300); ok(await visible("#hm") && !(await visible("#oi")) && (await keep()) === k0, "다시 보기 첫 장에서 ◁가 첫 화면으로 안 감");
});
await check("12-5", "기록 내보내기·가져오기: 내 정보·일정이 담기고 돌아옴, 그 칸이 없는 옛 파일도 됨", async () => {
  const r = await ev(`const f=bkMake(),had=!!f.data.profile&&!!f.data.schedule,p=localStorage.profile,s=localStorage.schedule;localStorage.removeItem("profile");localStorage.removeItem("schedule");
    const m=bkMerge(JSON.parse(JSON.stringify(f.data)));const old={...f.data};delete old.profile;delete old.schedule;const o=bkMerge(old);localStorage.profile=p;localStorage.schedule=s;const k=bkMerge(old);
    return {had,name:m.profile.name,church:m.profile.church,sv:m.schedule.services.length,serve:m.schedule.serve.length,cu:m.schedule.custom.length,oldNew:!o.profile?.onboardingDone&&!o.schedule?.asked,keep:!k.profile||k.profile.name==="정우"}`);
  ok(r.had && r.name === "정우" && r.church === "동탄 ○○교회" && r.sv === 3 && r.serve === 2 && r.cu === 2 && r.oldNew && r.keep, "가져온 값이 다름: " + JSON.stringify(r));
});
await check("12-8", "주일 말풍선: 주일에만·예배가 없을 때만 → [다음에]·밖·◁로 닫으면 오늘은 그만, 다음 주일에 다시 → [지금 등록하기]·일정 칸 = 요일 고르기 → 저장하면 다시는 안 뜸", async () => {
  const keep = await ev(`return [localStorage.schedule,localStorage.profile]`), T = "#hm .hm-tip", closed = () => stored("sundayTipClosed"), TRY = APP_URL + (APP_URL.includes("?") ? "&" : "?") + "sundaytip=1";
  const open = async (day, url = APP_URL) => { await ev(`localStorage.setItem("tipTest","1");localStorage.setItem("fakeDay","${day}");return 1`); await atStart(url); await sleep(1500); return visible(T); }, SUN = "2027-01-10", SUN2 = "2027-01-17", SAT = "2027-01-16";
  try {
    await ev(`localStorage.removeItem("schedule");localStorage.removeItem("sundayTipClosed");return 1`);
    ok(!(await open(SAT)), "토요일인데 뜸"); ok(await open(SUN), "주일인데 안 뜸"); ok((await text(T)) === "오늘이예배 일정을 등록해두시면 별성경 앱이 알려드려요!다음에지금 등록하기", "글이 다름: " + await text(T));
    const g = await ev(`const t=document.querySelector("${T}"),r=t.getBoundingClientRect(),b=document.querySelector("#hm [data-go=sched]").getBoundingClientRect(),x=r.left+parseFloat(t.style.getPropertyValue("--tail"));return {in:r.left>=0&&r.right<=innerWidth,tail:Math.abs(x-b.left-b.width/2)<3,gap:b.top-r.bottom,h:[...t.querySelectorAll("button")].map(k=>k.offsetHeight),fs:[...t.querySelectorAll("p,b,button")].map(k=>parseFloat(getComputedStyle(k).fontSize))}`); ok(g.in && g.tail && g.h.every(h => h >= 44) && g.fs.every(f => f >= 16), "자리·크기가 다름: " + JSON.stringify(g));
    await clickText(T + " button", "다음에"); ok(!(await visible(T)) && await closed() === SUN && !(await ev(`return !!document.querySelector("#hm .ring")`)), "[다음에]로 안 닫힘"); ok(!(await open(SUN)), "닫았는데 같은 날 또 뜸"); ok(await open(SUN2), "다음 주일에 안 뜸");
    await tap("#hm [data-go=find]"); ok(!(await visible(T)) && !(await visible("#search")) && await closed() === SUN2, "밖을 눌렀을 때 말풍선만 닫히지 않음");
    await ev(`localStorage.removeItem("sundayTipClosed");return 1`); ok(await open(SUN), "지운 뒤 안 뜸"); await back(); ok(!(await visible(T)) && await visible("#hm") && await closed() === SUN, "◁로 말풍선만 안 닫힘");
    ok(await open(SAT, TRY), "?sundaytip=1인데 안 뜸"); await tap("#hm [data-go=sched]"); ok((await text("#sc .sc-set")).includes("어느 요일에 예배 드리세요?") && !(await visible("#sc .ol-sheet")), "일정 칸이 요일 고르기로 안 감"); await back(); ok(await visible("#hm") && !(await visible("#sc")), "요일 고르기에서 ◁가 첫 화면으로 안 감"); await sleep(1200); ok(!(await visible(T)), "닫았는데 바로 또 뜸");
    ok(await open(SUN, TRY), "닫은 날인데 ?sundaytip=1로 안 뜸"); await clickText(T + " button", "지금 등록하기"); const S = "#sc .sc-set button"; await clickText(S, "주일만"); await clickText(S, "다음"); await clickText(S, "다음"); await clickText(S, "없어요"); await clickText(S, "다음"); await clickText(S, "저장하기"); await sleep(300); ok((await stored("schedule")).services.length === 1 && await closed() === "done", "저장이 안 됨");
    await click("#sc .sc-cfg"); await back(); ok(await visible("#sc") && !(await visible("#sc .sc-set")), "저장한 뒤 설정에서 ◁가 일정관리로 안 감"); ok(!(await open(SUN2, TRY)), "저장했는데 ?sundaytip=1로 뜸"); await ev(`localStorage.removeItem("schedule");return 1`); ok(!(await open(SUN2)), "한 번 저장했는데 예배를 지운 뒤 또 뜸");
  } finally { await ev(`const [s,p]=${JSON.stringify(keep)};s?localStorage.schedule=s:localStorage.removeItem("schedule");if(p)localStorage.profile=p;localStorage.removeItem("tipTest");localStorage.removeItem("fakeDay");return 1`); await send("Page.navigate", { url: APP_URL }); await sleep(1500); }
});
await check("12-9", "사용법 안내: 첫 인사 끝 → 오늘이 한 바퀴(다음·이전·밝힌 곳 누르기·어두운 곳은 그대로·건너뛰기) → 금빛 점 → 첫 방문 안내 한 번만 → 오늘이 꾹·설정에서 다시 보기, [나중에 할게요]면 안 뜸", async () => {
  const keep = await ev(`return JSON.stringify(Object.fromEntries(["profile","guide","tong:plans","schedule"].map(k=>[k,localStorage.getItem(k)])))`), G = () => stored("guide"), num = () => ev(`return document.querySelector("#gd .gd-row span")?.textContent||""`), dots = () => ev(`return [...document.querySelectorAll("#hm .gd-dot")].map(d=>d.parentNode.dataset.go).join()`);
  const fresh = async (set = "") => { await ev(`localStorage.setItem("guideTest","1");localStorage.removeItem("guide");localStorage.removeItem("tong:plans");${set};return 1`); await send("Page.navigate", { url: "about:blank" }); await sleep(200); await send("Page.navigate", { url: APP_URL }); await until(`return typeof hmStart==="function"&&!!document.querySelector("#hm.on,#oi.on")&&!document.querySelector("#boot")`); await sleep(700); };
  try {
    // [나중에 할게요] = 한 바퀴 없음, 금빛 점은 있음
    await fresh(`localStorage.removeItem("profile")`); await tap("#oi .oi-later"); await sleep(500);
    ok(!await visible("#gd") && (await G()).tourDone === true && await dots() === "tong,read,recite,sched", "[나중에 할게요] 뒤 모습이 다름: " + await dots());
    // 끝까지 마치면 한 바퀴. 통독을 안 골랐으면 5장
    await fresh(`localStorage.removeItem("profile")`); await tap("#oi .go"); await tap("#oi .go"); await tap("#oi .go"); await sleep(400);
    ok(await visible("#gd.ask"), "첫 인사 뒤에 한 바퀴 묻기가 안 뜸");
    await send("Page.reload"); await sleep(300); await until(`return typeof hmStart==="function"&&!!document.querySelector("#gd.ask")`); await sleep(500);   // 묻는 중에 앱이 꺼졌어도 다시
    await tap("#gd .go"); ok(await num() === "1 / 5" && !await ev(`return [...document.querySelectorAll("#gd button")].some(b=>b.textContent==="이전")`), "1장이 다름: " + await num());
    await touch("touchStart", 30, 90); await sleep(50); await touch("touchEnd", 30, 90); await sleep(300); ok(await num() === "1 / 5", "어두운 곳을 눌렀는데 넘어감");
    await sleep(200); await tap("#gd .gd-hole"); ok(await num() === "2 / 5" && await visible("#hm.on"), "밝힌 곳을 눌러도 안 넘어감: " + await num());
    await ev(`[...document.querySelectorAll("#gd button")].find(b=>b.textContent==="이전").click();return 1`); ok(await num() === "1 / 5", "[이전]이 안 됨");
    for (let i = 2; i <= 5; i++) { await tap("#gd .gd-box .go"); await sleep(350); ok(await num() === i + " / 5", i + "장이 안 나옴");
      ok(await ev(`const r=q=>document.querySelector(q).getBoundingClientRect(),h=r(".gd-hole"),b=r(".gd-box");return b.top>=0&&b.bottom<=innerHeight&&(b.bottom<=h.top||b.top>=h.bottom)`), i + "장 말풍선이 밝힌 곳을 가림"); }
    await tap("#gd .gd-box .go"); ok(!await visible("#gd") && (await G()).tourDone === true && /다시 볼 수/.test(await text("#toast")), "[다 봤어요]로 안 끝남");
    await fresh(); ok(!await visible("#gd"), "한 바퀴가 또 뜸");
    // 첫 방문 안내: 한 번만, 점도 사라짐, 한 번에 안내 하나만
    await tap("#hm [data-go=read]"); await sleep(600); ok(await visible("#gd.visit") && !await ev(`return document.querySelector("#hint").classList.contains("show")`), "읽기 첫 방문 안내가 없거나 다른 안내와 겹침");
    await tap("#gd .go"); await ev("hmShow();return 1"); await sleep(300); ok(await dots() === "tong,recite,sched", "읽기 점이 안 사라짐: " + await dots());
    await tap("#hm [data-go=read]"); await sleep(600); ok(!await visible("#gd"), "읽기 안내가 또 나옴"); await ev("hideHint();hmShow();return 1"); await sleep(300);
    await tap("#hm [data-go=recite]"); await sleep(900); ok(await visible("#gd.visit"), "암송 첫 방문 안내가 없음"); await tap("#gd .go"); await ev("rcBack();return 1"); await sleep(300);
    await tap("#hm [data-go=sched]"); await sleep(500); ok(!await visible("#gd"), "일정관리에 안내가 뜸"); await ev("hmShow();scShut();sc.classList.remove('on');return 1");
    await tap("#hm [data-go=tong]"); await until(`return typeof tongHomeOn==="function"&&!!document.querySelector("#gd.visit")`); await sleep(500); await tap("#gd .go"); ok((await G()).tips.sort().join() === "read,recite,tong" && (await G()).seen.length === 4, "본 것이 덜 적힘: " + JSON.stringify(await G()));
    // 다시 보기: 오늘이 꾹 → 점 다시 켜기 / 설정창 → 한 바퀴
    await fresh(); ok(await dots() === "tong,read,recite,sched", "처음 상태가 아님"); await ev(`gdSave({seen:["tong","read","recite","sched"],tips:["read"]});gdDots();return 1`);
    const [x, y] = await center("#hm .hm-peek"); await touch("touchStart", x, y); await sleep(800); await touch("touchEnd", x, y); await sleep(600); ok(await visible(".ask-box .gd-two"), "오늘이를 꾹 눌러도 창이 안 뜨거나 바로 닫힘");
    await tap(".gd-two button:last-child"); ok(!await visible(".ask-box") && await dots() === "tong,read,recite,sched" && !(await G()).tips.length, "[금빛 점 다시 켜기]가 안 됨");
    await ev(`gdSave({tips:["read"]});return 1`); await tap("#hm [data-go=read]"); await sleep(500); await ev("hideHint();setPanel.open();return 1"); await sleep(700); await tap(".gd-set button"); await sleep(500);
    ok(await visible("#gd.ask") && await visible("#hm.on"), "설정의 [한 바퀴 둘러보기]가 안 됨"); await tap("#gd .go"); await tap("#gd .gd-skip"); ok(!await visible("#gd"), "[건너뛰기]가 안 됨");
    // 주일 말풍선은 한 바퀴가 끝난 뒤에
    await fresh(`localStorage.setItem("tipTest","1");localStorage.setItem("fakeDay","2027-01-10");localStorage.removeItem("sundayTipClosed");localStorage.removeItem("schedule");localStorage.setItem("guide",'{"tourDone":false}')`); await sleep(1300);
    ok(await visible("#gd.ask") && !await visible("#hm .hm-tip"), "주일 말풍선이 한 바퀴와 겹침"); await tap("#gd .gd-later"); await sleep(1700); ok(await visible("#hm .hm-tip"), "한 바퀴 뒤에 주일 말풍선이 안 뜸");
  } finally { await ev(`const o=${keep};for(const k in o)o[k]===null?localStorage.removeItem(k):localStorage.setItem(k,o[k]);for(const k of ["guideTest","tipTest","fakeDay"])localStorage.removeItem(k);return 1`); await atStart(); }
});
await check("12-7", "첫 화면 이름 → [내 정보] 카카오 로그인 칸: 내 기록 바로 위, 왜·무엇을 받는지 → 로그인된 모양 → [로그아웃]해도 기록 그대로(서버는 가짜)", async () => {
  await ev(`hmShow();return 1`); await click(".hm-me"); ok((await text("#oi h1")) === "내 정보", "첫 화면의 이름을 눌러도 내 정보가 안 열림");
  await ev(`localStorage.removeItem("login");window.__f=window.fetch;window.fetch=(u,o)=>String(u).includes("/api/")?Promise.resolve(new Response('{"nickname":"정우","ok":true}')):__f(u,o);pfOpen();return 1`); const t = await text("#oi .lg");
  ok(t.includes("그룹통독과 축하하기는 카카오 로그인을 해야") && t.includes("닉네임만 받아요") && await visible("#oi .lg-go") && await ev(`return document.querySelector("#oi .lg").nextElementSibling.classList.contains("pf-bk")`), "로그인 칸이 다름: " + t);
  await ev(`localStorage.setItem("login",'{"token":"x","nickname":"정우"}');pfOpen();return 1`); await sleep(300); ok((await text("#oi .lg")) === "카카오 로그인 중정우 님로그아웃", "로그인 뒤 모양: " + await text("#oi .lg"));
  const p = JSON.stringify(await stored("profile")); await click("#oi .lg-out"); await sleep(200); ok(await visible("#oi .lg-go") && (await stored("login")) === null && JSON.stringify(await stored("profile")) === p, "[로그아웃] 뒤가 다름"); await ev(`window.fetch=__f;oiClose();return 1`);
});

// ── 통독모드(첫 화면 [통독]) — 다른 페이지로 가니 맨 마지막에 ──
await check("1-9", "통독모드: 첫 화면 [통독] 한 번 → 아래 [LCD][읽어주기][자동넘김][음성인식], 자동넘김 → 금빛 줄·체크 동그라미, 손잡이 바·구슬·설정창, ◁ → 첫 화면", async () => {
  await seedPlan(51, 0); await atStart(); ok((await ev(`return document.querySelector("#hm .hm-card").getAttribute("aria-label")`)).includes("데살로니가전서"), "첫 화면 통독 칸에 오늘 분량이 없음: " + await text("#hm .hm-card"));
  await tap("#hm [data-go=tong]");
  await until(`return location.pathname.endsWith("tong.html")`, 6000, "통독모드로"); await readToday();
  await until(`return location.pathname.endsWith("tong.html")&&document.querySelectorAll("#main .v").length>5`, 10000, "통독모드 화면");
  // (2026-12-23) 아래 탭 = [LCD 현재 수동넘김 중][읽어주기][자동넘김][음성인식], [카드로 읽기][검색][마이노트]는 숨김
  ok(await ev(`return ["#tf-lcd","#tf-tts","#tf-auto","#tf-ear"].every(s=>{const r=document.querySelector(s)?.getBoundingClientRect();return r&&r.width>0})&&!document.querySelector("nav [data-tab=read]").offsetWidth&&!document.querySelector("#find").offsetWidth`), "아래 탭이 [LCD][읽어주기][자동넘김][음성인식]이 아님");
  ok((await text("#tf-lcd b")) === "수동넘김 중", "LCD가 '수동넘김 중'이 아님");
  await ev(`document.querySelector("#tf-auto").click()`);
  await until(`return document.querySelector("#tf-line").classList.contains("on")&&document.querySelector("#tf-chk").classList.contains("show")&&document.querySelector("#tf-lcd b").textContent==="자동넘김 중"`, 4000, "자동넘김 → 금빛 줄·체크 동그라미");
  await ev(`document.querySelector("#tf-auto").click()`);
  ok(await ev(`return !document.querySelector("#tf-line").classList.contains("on")&&!!document.querySelector("#main .tf-amen")`), "수동으로 돌아가도 줄이 남거나 장 끝 아멘 알약이 없음");
  // (2026-12-26) 위 얇은 손잡이 바 + 진행 구슬 + 끌어 내리는 설정창
  const has = (s, c) => ev(`return document.querySelector(${JSON.stringify(s)}).classList.contains(${JSON.stringify(c)})`);
  ok(await ev(`const h=document.querySelector("header").getBoundingClientRect().height;return h>30&&h<42&&!document.querySelector("header .wrap").offsetWidth`), "위 메뉴가 얇은 바 하나가 아님");
  await until(`return !document.querySelector("#orb").classList.contains("big")`, 6000, "구슬이 작아지기");
  ok((await text("#orb .bk")) === "살전" && (await text("#orb .no")) === "1", "작은 구슬 글자가 '살전 1'이 아님");
  const cx = W / 2;
  await touch("touchStart", cx, 12); await sleep(60); await touch("touchEnd", cx, 12); await sleep(700);
  ok(!(await has("#sp", "on")), "손잡이를 그냥 눌렀는데 설정창이 열림");
  await swipe(cx, 12, cx, 160); await sleep(600);
  ok(await has("#sp", "on") && await has("#orb", "up"), "손잡이를 끌어 내려도 설정창이 안 열리거나 구슬이 안 비킴");
  for (const k of ["color", "size", "speed"]) {
    await click(`#sp .gear[data-d=${k}]`); await sleep(350);
    ok(await ev(`const d=document.querySelector("#sp-det");return d.classList.contains("on")&&d.scrollHeight<=d.clientHeight+1&&${k==="speed"}|d.querySelector(".db").scrollHeight<=d.querySelector(".db").clientHeight+1`), k + " 상자가 안 뜨거나 한 화면에 안 들어감");
    if (k === "size") {
      await click("#sp-det [data-font=memo]"); await click("#sp-det [data-a=bold]");
      ok(await ev(`return !!document.querySelector("#sp-det .fpop")&&JSON.parse(localStorage.look).hb===true&&JSON.parse(localStorage.look).kb!==true`), "메모만 따로 굵게가 안 됨");
      await click("#sp-det [data-a=bold]"); await click("#sp-det .fpop .fi.on");
      ok(!(await ev(`return !!document.querySelector("#sp-det .fpop")`)), "글꼴을 골라도 목록이 안 닫힘");
    }
    if (k === "speed") { await click("#sp-det [data-spd='1.2']"); ok((await text("#sp [data-s=speed]")) === "1.2", "속도 1.2가 바로 안 바뀜"); await click("#sp-det [data-spd='1']"); }
    await click("#sp-det [data-a=x]"); await sleep(250);
  }
  // (2026-12-26) 화면 색 토글: 설정창과 색상 상자에 똑같이(사선·글로우), 누르면 바뀌고 길게 누르면 자동
  const togs = () => ev(`const m=[...document.querySelectorAll("#sp .togw,#sp-det .togw")].map(w=>w.className);return m.length===2&&m[0]===m[1]?m[0]:"다름 "+m`);
  await click("#sp .gear[data-d=color]"); await sleep(350); const t0 = await togs();
  await click("#sp-det .tog"); await sleep(700); const t1 = await togs();
  ok(!t0.startsWith("다름") && t0.includes("dk") !== t1.includes("dk") && !t1.includes("auto"), "색상 상자 토글을 눌러도 두 토글이 같이 안 바뀜: " + t0 + " → " + t1);
  { const [x, y] = await center("#sp-det .tog"); await touch("touchStart", x, y); await sleep(750); await touch("touchEnd", x, y); await sleep(200); }
  ok((await togs()).includes("auto"), "토글을 길게 눌러도 자동이 안 됨");
  { const A = "#sp-det [data-a=auto]", s0 = await ev(`return document.documentElement.dataset.skin`), a = await text(A);   // 자동 상태에서 시작
    await click(A); await sleep(200); const b = await text(A), s1 = await ev(`return st.skin+" "+document.documentElement.dataset.skin`);
    await click(A); await sleep(200); const c = await text(A);
    ok(a === "수동 설정" && b.includes("자동-폰설정") && c === a && /^(light|dark) /.test(s1) && s1.endsWith(" " + s0) && await ev(`return st.skin==="auto"`), "자동 ↔ 수동 버튼이 번갈아 안 바뀜: " + [a, b, c, s1]); }
  // (2026-12-29) 토글이 [↻ 자동]의 왼쪽, 장넘김 효과 버튼은 누른 것만 미리 보기가 움직임
  ok((await center("#sp-det .tog"))[0] < (await center("#sp-det [data-a=auto]"))[0], "해 토글이 자동 버튼 왼쪽에 없음");
  { const fx0 = await ev(`return st.fx`); await sleep(2300); await click("#sp-det [data-fx=cover]"); await sleep(500);
    ok(await ev(`const n=k=>document.querySelector("#sp-det .fxv."+k).getAnimations({subtree:true}).filter(a=>a.playState==="running").length;return n("cover")===3&&n("slide")===0`), "누른 효과만 움직이지 않음");
    await click(`#sp-det [data-fx=${fx0}]`); }
  await click("#sp-det [data-a=x]"); await sleep(250); await click("#sp .tog"); const skin = await ev(`return document.documentElement.dataset.skin`);
  await touch("touchStart", W / 2, H - 120); await sleep(60); await touch("touchEnd", W / 2, H - 120); await sleep(500);   // 역본 줄이 생겨 창이 길어짐(2026-12-30)
  ok(!(await has("#sp", "on")), "설정창 밖을 만져도 안 접힘");
  await click("#orb .hit"); await sleep(300); ok(await has("#orb", "big"), "작은 구슬을 눌러도 안 커짐");
  await until(`const o=document.querySelector("#orb");if(o.querySelector(".rail").classList.contains("up"))window.__zero=1;return !o.classList.contains("big")`, 5000, "구슬이 저절로 작아지기");
  ok(!(await ev(`return !!window.__zero`)), "0%인데 '오늘분량 0%'를 보여 줌");
  await click("#orb .hit"); await sleep(300);
  await click("#orb .hit"); await sleep(700); ok(!(await has("#orb", "big")), "커진 구슬을 눌러도 안 작아짐");
  // (2026-12-26) 띠 = 이 장(스크롤 따라), 금빛 물 = 오늘 마친 장(스크롤로는 그대로) → 장이 넘어가면 띠가 부어지며 물이 20%로
  const orb = () => ev(`return {ring:+document.querySelector("#orb").dataset.ring,today:document.querySelector("#orb .tb2").textContent,no:document.querySelector("#orb .no").textContent}`);
  await ev(`scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.5)`); await sleep(500);
  const mid = await orb(); ok(mid.ring > .2 && mid.ring < .8 && mid.today === "0%", "스크롤하면 띠만 차고 금물은 0%여야 함: " + JSON.stringify(mid));
  await ev(`scrollTo(0,1e6)`); await sleep(500);
  ok(await ev(`return document.querySelector("#main .tf-amen").classList.contains("ready")&&!document.querySelector("#main .v.tf-done")`), "읽지 않고 끝까지 내리기만 했는데 절 숫자가 초록(읽음)이 됨");
  // 읽던 자리는 따로(tong:pos), 메모 등(saved)과 화면 색·글꼴·크기·속도(look)는 같이
  await click("#next"); await sleep(1200);
  await until(`return !!document.querySelector("#orb").dataset.pour`, 3000, "띠가 안으로 부어지는 장면");
  await until(`return document.querySelector("#orb .no").textContent==="2"&&document.querySelector("#orb .tb2").textContent==="25%"&&!document.querySelector("#orb").dataset.pour`, 4000, "부어진 뒤 2장·오늘분량 25%");
  ok(await ev(`return !!localStorage["tong:pos"]&&localStorage["tong:pos"]!==localStorage["pos"]`), "통독모드 자리가 따로 저장 안 됨(tong:pos)");
  await swipe(cx, 12, cx, 160); await sleep(500); await back();
  ok(await ev(`return location.pathname.endsWith("tong.html")&&!document.querySelector("#sp").classList.contains("on")`), "설정창이 열렸을 때 ◁가 설정창만 닫지 않음");
  await back(); ok(await ev(`return location.pathname.endsWith("tong.html")&&document.querySelector("#th").classList.contains("on")`) && (await text("#th .th-orb")) === "1/4", "읽기에서 ◁가 통독 첫 화면으로 안 가거나 카드가 1/4이 아님");
  await back(); await sleep(1500);
  ok(await ev(`return document.documentElement.dataset.skin===${JSON.stringify(skin)}`), "통독모드에서 바꾼 화면 색이 일반읽기에 안 이어짐");
  ok(await ev(`return !location.pathname.endsWith("tong.html")&&document.querySelector("#hm").classList.contains("on")`), "◁가 첫 화면으로 바로 안 감");
});

await check("1-11", "황금 포도: 오늘 마지막 장 아멘 → 포도알 한 알 → [아멘] → 다음 장, 같은 날 더 읽으면 또 한 알(4장에 한 알), ◁로 포도나무 닫기", async () => {
  const at5 = async seed => {   // 오늘 분량 마지막 장(살전 4장) 끝에서 알약 밀기
    await atStart();
    if (seed) await seedPlan(51, 3);
    await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await readToday(); await until(`return document.querySelector("#main h1")?.textContent.includes(${JSON.stringify(seed ? "전서 4장" : "후서 3장")})`, 8000, "오늘 마지막 장");
    await until(`const o=document.querySelector("#orb").classList;return !o.contains("big")&&!o.contains("pre")`, 6000, "구슬이 작아지기"); await sleep(500);
    await ev(`scrollTo(0,1e6)`); await until(`return document.querySelector("#main .tf-amen").classList.contains("ready")`, 3000, "아멘 알약"); await sleep(300);
  };
  const slide = async () => { const [x, y] = await ev(`const r=document.querySelector("#main .tf-amen .knob").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`); await swipe(x, y, x + 150, y); };
  const days = () => ev(`return JSON.parse(localStorage.getItem("plans")).active[0].done.length`), golds = () => ev(`return document.querySelectorAll("#gp-mini .bf").length`);
  await at5(true);
  ok(await days() === 42 && await golds() === 3, "신약 185장을 마쳤는데 이번 송이가 3알이 아님: " + await golds());
  await slide();
  await until(`return document.querySelector("#gp-cel").classList.contains("say")`, 9000, "축하 화면 글");
  ok(await days() === 43 && await golds() === 3 && (await text("#gp-cel p")).includes("3/11알"), "포도알 한 알이 안 남음: " + await text("#gp-cel p"));
  await sleep(600); await ev(`window.__w=innerWidth;const t0=performance.now();(function f(){__w=Math.max(__w,innerWidth);if(performance.now()-t0<5000)requestAnimationFrame(f)})();return 1`); await until(`return !!document.querySelector(".th-more")`, 5000, "계속 읽을까요 물음"); await sleep(500); await tap(".th-more .on");
  await until(`return document.querySelector("#main h1").textContent.includes("전서 5장")&&document.querySelector("#orb .no").textContent==="5"&&document.querySelector("#orb .tb2").textContent==="0%"&&!document.querySelector("#gp-cel").classList.contains("on")`, 5000, "[아멘] 뒤 살전 5장·금물 0%");
  await sleep(1200); ok(await ev(`return !document.querySelector(".ai-dlg")&&document.querySelector("#tf-lcd").textContent.includes("수동넘김")`), "수동으로 읽었는데 계속 읽을게요 뒤 수동이 아님");
  await tap("#gp-mini"); await sleep(500); ok(await ev(`return __w`) === +W, "장이 넘어가는 동안 화면 폭이 넓어짐(작은 송이·구슬이 밀림): " + await ev(`return __w`));
  ok(await ev(`return document.querySelector("#gp-vine").classList.contains("on")&&document.querySelector("#gp-vine small").textContent.includes("6송이 중 4송이")`), "작은 송이를 눌러도 포도나무가 안 열림");
  await back(); ok(await ev(`return location.pathname.endsWith("tong.html")&&!document.querySelector("#gp-vine").classList.contains("on")`), "◁가 포도나무만 닫지 않음");
  // 같은 날 다음 분량(살전 5~살후 3장)까지 다 읽으면 또 한 알(2026-12-30 제이쌤: 읽은 만큼)
  await ev(`const p=JSON.parse(localStorage.getItem("plans"));p.active[0].at=[52,2];localStorage.setItem("plans",JSON.stringify(p));return 1`);
  await at5(); await slide(); await until(`return document.querySelector("#gp-cel").classList.contains("say")`, 9000, "같은 날 두 번째 축하");
  ok(await days() === 44 && await golds() === 4 && (await text("#gp-cel p")).includes("4/11알"), "같은 날 더 읽었는데 포도알이 안 늘어남: " + await text("#gp-cel p"));
  await until(`return !!document.querySelector(".th-more")`, 5000, "계속 읽을까요 물음"); await sleep(500); await tap(".th-more .ask-row button:last-child"); await sleep(500); ok(await visible("#th") && (await text(".th-card")).includes("디모데전서 1"), "오늘은 여기까지 뒤 첫 화면·다음 분량이 아님");
  // 통독 마지막 장으로 이어서 넘어와도 아멘 알약이 살아 있어야(2026-12-30 제이쌤: 요 21장에서 아멘이 안 됐음)
  await seedPlan(65, 20); await send("Page.reload"); await readToday(); await until(`return document.querySelector("#main h1")?.textContent.includes("계시록 21장")`, 8000, "계 21장"); await ev(`await go(65,21,0);return 1`); await sleep(500);
  ok(await ev(`const a=document.querySelector("#main .tf-amen");return !a.classList.contains("last")&&a.textContent.includes("1회끝")`), "마지막 장의 아멘 알약을 밀 수 없음");
});

// 가짜 크롬 음성인식(점점 긴 글을 되풀이하고 가끔 끊김)으로
await check("1-12", "통독 음성인식: 처음 안내 → 읽으면 저절로 체크(건너뛴 절은 초록 없음)·동그라미 눌러 체크 → '아멘' → 다음 장, 조용하면 쉬었다 이어 듣기, 마이크 거절이면 자동넘김", async () => {
  await atStart();
  await ev(`const p=JSON.parse(localStorage.getItem("tong:pos")||"{}");delete p.tfEarHint;localStorage.setItem("tong:pos",JSON.stringify({...p,b:51,c:0}));return 1`); await seedPlan(51, 0);
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await readToday(); await until(`return document.querySelector("#main h1")?.textContent.includes("전서 1장")&&!document.querySelector("#orb").classList.contains("big")`, 9000, "살전 1장");
  await ev(`window.SR=null;window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){SR=this;this.rs=[];setTimeout(()=>this.onstart?.(),10)}abort(){this.onend?.()}
    say(t){const a=[{transcript:t}];a.isFinal=true;this.rs.push(a);this.onresult?.({results:this.rs})}};
    window.verses=(await(await fetch("data/bible/ko/52.json")).json())[0];
    window.readOut=async t=>{let acc="";for(const w of t.split(" ")){acc+=(acc?" ":"")+w;SR.say(acc);await new Promise(r=>setTimeout(r,60))}SR.onend();await new Promise(r=>setTimeout(r,320))};return 1`);
  const green = () => ev(`return [...document.querySelectorAll("#main .v")].map((v,i)=>v.classList.contains("tf-done")?i+1:0).filter(Boolean).join()`), lcd = () => text("#tf-lcd b");
  await ev(`document.querySelector("#tf-ear").click()`);
  ok(await ev(`return document.querySelector(".ai-dlg")?.textContent.includes("구글")&&!SR`), "처음에 '소리가 구글로 간다'는 안내 없이 마이크가 켜짐");
  await click(".ai-dlg .ask-row button"); await until(`return !!SR`, 2000, "듣기 시작"); ok(await lcd() === "음성인식 중", "LCD가 '음성인식 중'이 아님");
  await sleep(1800); ok(await green() === "", "아무 말도 안 했는데 체크됨");
  const y0 = await ev(`return scrollY`);
  const under = () => ev(`const r=tfRows()[tfCur],y=tfLine.getBoundingClientRect().top;return Math.abs(y-tfUnder(r))<3?tfCur+1:"줄 "+y+" / 첫 줄 밑 "+tfUnder(r)`);   // 글로우 줄 = 읽을 절 첫 줄의 밑줄(2026-12-30)
  await sleep(1800); { const u = await under(); ok(u === 1, "시작할 때 줄이 1절 첫 줄 밑에 없음: " + u); }
  await ev(`await readOut(verses[0]);return 1`); await sleep(1100); { const u = await under(); ok(u === 2, "1절 체크 뒤 줄이 2절 첫 줄 밑에 없음: " + u); }
  await ev(`await readOut(verses[1]);await readOut(verses[2]);return 1`); await sleep(900);
  ok(await green() === "1,2,3", "1~3절을 읽었는데 체크가 " + await green()); ok(await ev(`return scrollY`) > y0, "읽어도 스크롤이 안 내려감");
  ok(await ev(`return [...CSS.highlights.get("tf-heard")].map(String).join("").replace(/\\s/g,"").length`) > 100, "알아들은 글자가 초록으로 안 바뀜");
  await ev(`await readOut(verses[4]);return 1`); await sleep(900); ok(await green() === "1,2,3,5", "4절을 건너뛰고 5절을 읽었는데 체크가 " + await green());
  const [x, y] = await center("#tf-chk"); await touch("touchStart", x, y); await sleep(80); await touch("touchEnd", x, y); await sleep(900);
  ok(await green() === "1,2,3,5,6", "동그라미를 눌러도 6절이 체크 안 됨: " + await green());
  // 말이 없으면 대기(마이크는 켠 채 깜빡) → 다시 읽으면 바로 이어짐 → 더 오래 조용하면 종료 + 만질 때까지 안내 → 누르면 읽던 데부터
  const blink = () => ev(`return ["#tf-ear","#tf-auto"].filter(s=>document.querySelector(s).classList.contains("blink")).length`);
  await ev(`LISTEN.idle=.6;const h=verses[6].length/2|0;window.half=[verses[6].slice(0,h),verses[6].slice(h)];SR.say(half[0]);await new Promise(r=>setTimeout(r,900));return 1`);
  ok(await lcd() === "음성인식 대기" && await blink() === 2 && await ev(`return listenOn()`), "조용한데 '음성인식 대기'(마이크는 켠 채 두 버튼 깜빡)가 아님: " + await lcd());
  await ev(`LISTEN.quiet=1.2;SR.say(half[0].slice(-4));return 1`); ok(await lcd() === "음성인식 중" && await blink() === 0, "대기 중에 다시 읽어도 바로 안 이어짐");
  await sleep(1500); ok(await lcd() === "수동넘김 중" && !(await ev(`return listenOn()||document.querySelector("#tf-auto").classList.contains("on")`)), "오래 조용해도 음성인식·자동넘김이 안 꺼짐");
  await sleep(2500); ok(await ev(`return !!document.querySelector("#tf-note")`) && (await text("#tf-note")).includes("음성이 인지되지 않아 음성인식을 종료했어요"), "종료 안내가 없거나 만지기 전에 사라짐");
  await ev(`LISTEN.idle=10;LISTEN.quiet=90;SR=null;return 1`); await tap("#tf-ear"); await until(`return !!SR`, 1500, "다시 듣기");
  await sleep(600); ok(await lcd() === "음성인식 중" && !(await ev(`return !!document.querySelector("#tf-note")`)), "다시 눌러도 안 듣거나 안내가 남음");
  await ev(`await readOut(half[1]);return 1`); await sleep(800); ok(await green() === "1,2,3,5,6,7", "7절을 반 읽고 꺼졌다가 나머지를 읽었는데 체크가 " + await green());
  await ev(`for(let i=7;i<verses.length;i++)await readOut(verses[i]);return 1`); await until(`return document.querySelector("#main .tf-amen").classList.contains("ready")`, 5000, "마지막 절 뒤 아멘 알약");
  ok(await green() === "1,2,3,5,6,7,8,9,10", "끝까지 읽었는데 체크가 " + await green());
  await ev(`SR.say("아멘");return 1`); await until(`return document.querySelector("#main h1").textContent.includes("전서 2장")`, 4000, "'아멘' → 2장");
  await sleep(1500); ok(await ev(`return CSS.highlights.get("tf-heard").size`) === 0, "다음 장에 앞 장 초록 글자가 남음"); ok(await lcd() === "음성인식 중" && await green() === "", "다음 장에서 음성인식이 이어지지 않거나 벌써 체크됨");
  await ev(`verses=(await(await fetch("data/bible/ko/52.json")).json())[1];await readOut(verses[0]);return 1`); await sleep(700); ok(await green() === "1", "2장 1절을 읽어도 체크가 안 됨: " + await green());
  await ev(`SR.onerror({error:"not-allowed"});return 1`); ok(await lcd() === "자동넘김 중" && (await text("#toast")).includes("마이크"), "마이크를 못 쓰는데 안내·자동넘김이 없음");
  const off = () => ev(`return document.querySelector("#tf-lcd b").textContent==="수동넘김 중"&&!document.querySelector("#tf-auto").classList.contains("on")`);
  await ev(`document.querySelector("#tf-ear").click()`); await sleep(300); ok(await lcd() === "음성인식 중", "두 번째부터는 안내 없이 바로 들어야 함");
  await ev(`document.querySelector("#tf-ear").click()`); ok(await off() && !(await ev(`return listenOn()`)), "음성인식 중에 다시 눌러도 자동넘김이 안 꺼짐");
  await ev(`st.ttsEng="web";speechSynthesis.speak=()=>{};document.querySelector("#tf-tts").click()`); ok(await lcd() === "읽어주기 중", "읽어주기가 안 켜짐");
  await ev(`document.querySelector("#tf-tts").click()`); ok(await off(), "읽어주기 중에 다시 눌러도 자동넘김이 안 꺼짐");
  // 역본은 하나만(2026-12-30 제이쌤): [역본설정][한국어 - 개역한글], 상자엔 음성인식 되는 역본만, 성경읽기의 기준·대조는 그대로
  await ev(`const L=JSON.parse(localStorage.look);Object.assign(L,{ver:"es",ver2:"ko",vA:"es",vB:"ko"});localStorage.look=JSON.stringify(L);document.querySelector(".vr-open").click();return 1`);
  ok(await text(".sp-vers .vr-now") === "한현재개역한글" && await text(".sp-vers .vr-open") === "역본 설정" && !(await ev(`return !!document.querySelector("button.vr-now")`)) && !(await ev(`return !!document.querySelector(".vr-tog,.vr-box .vr-seg")`)), "통독 역본 칸이 [역본 설정][(한) 현재 개역한글]이 아님: " + await text(".sp-vers"));
  ok(await ev(`const c=[...document.querySelectorAll(".vr-box .vr-c")].map(b=>b.dataset.ver);return ["ko","en","kjv","web","ja"].every(v=>c.includes(v))&&!c.includes("es")&&!c.includes("fr")`), "음성인식 되는 역본만 나오지 않음");
  await click('.vr-box .vr-c[data-ver="en"]'); await until(`return document.querySelector("#main .v p").dataset.ver==="en"&&document.querySelector("#main .v").querySelectorAll("p").length===1`, 40000, "BSB로 바뀌기");
  ok(await text(".sp-vers .vr-now") === "영현재BSB", "고른 역본이 안 보임: " + await text(".sp-vers .vr-now"));
  ok(await ev(`const L=JSON.parse(localStorage.look);return L.ver+L.ver2+L.vA+L.vB+st.ver2`) === "eskoesko", "통독에서 역본을 바꿨더니 성경읽기의 기준·대조가 바뀜");
  await ev(`tfPanel.close();await setVers("ko");return 1`);
  // 영어·일본어 역본도(2026-12-30): 구글이 적어 주는 모양(소문자·부호 없음·조금 틀림, 일본어는 가나 대신 한자)으로 들려줌
  for (const [ver, lang, heard, want] of [["en", "en-US", ["call sylvanas and timothy to the church of the thessalonians in god the father and the lord jesus christ grace and peace to you", "we always thank god for all of you remembering you in our players"], "1,2"], ["kjv", "en-US", ["paul and silvanus and timotheus unto the church of the thessalonians which is in god the father and in the lord jesus christ grace be unto you and peace from god our father and the lord jesus christ"], "1"], ["ja", "ja-JP", ["パウロとシル ワノとテモテから父なる神と主イエスキリストとにある テサロニケ人たちの教会へ 恵と平安とが あなた方にあるように", "私たちは犬の時にあなた方を覚え あなた方一同のことをいつも神に感謝し"], "1,2"]]) {
    await ev(`tfSetMode("man");await verGet("${ver}");SR=null;await setVers("${ver}","");await go(51,0,0);scrollTo(0,0);return 1`); await sleep(900); const g0 = await green();
    ok(!(await ev(`return document.querySelector("#tf-ear").classList.contains("dt")`)), ver + " 역본에서 음성인식이 흐림");
    await ev(`document.querySelector("#tf-ear").click();return 1`); await until(`return !!SR`, 2000, ver + " 듣기"); ok(await ev(`return SR.lang`) === lang, ver + "인데 듣는 말이 " + await ev(`return SR.lang`)); await sleep(1500);
    for (const h of heard) { await ev(`await readOut(${JSON.stringify(h)});return 1`); await sleep(900); }
    ok(await ev(`return tfCur`) === heard.length && await ev(`return [...CSS.highlights.get("tf-heard")].map(String).join("").length`) > 60, ver + ": 읽어도 다음 절로 안 가거나 초록이 없음(" + await ev(`return tfCur`) + ", 체크 " + g0 + " → " + await green() + ")");
  }
  await ev(`tfSetMode("man");await setVers("ko","");return 1`);
  // 괄호로 통째 싸인 절(요 4:2)도 읽고 체크(2026-12-30 제이쌤이 찾음)
  await ev(`SR=null;await go(42,3,0);scrollTo(0,0);return 1`); await sleep(900); await ev(`document.querySelector("#tf-ear").click();return 1`); await until(`return !!SR`, 2000, "요 4장 듣기"); await sleep(1500);
  await ev(`await readOut(data.ko[42][3][0]);return 1`); await sleep(900); ok(await ev(`return tfCur`) === 1, "요 4:1을 읽은 뒤 4:2(괄호 절)에 안 머묾: " + await ev(`return tfCur`));
  await ev(`await readOut(data.ko[42][3][1]);return 1`); await sleep(900); ok(await ev(`return tfCur`) === 2 && await ev(`return document.querySelectorAll("#main .v")[1].classList.contains("tf-done")`), "요 4:2(괄호 절)를 읽어도 체크가 안 됨");
  await ev(`tfSetMode("man");return 1`);
});

await check("1-13", "통독 첫 화면: 0/2 → 주간 요한복음 5일(4~5장·약 17분·1송이 5알) 시작 → 카드 → 하나 더 → 세 번째는 막힘 → ◁", async () => {
  await atStart(); await ev(`localStorage.removeItem("tong:plans");return 1`);
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return document.querySelectorAll("#th.on .th-tile").length===13`, 9000, "타일 13개"); await sleep(600);
  ok(await ev(`return tongTooLight().join()`) === "", "하루 4장보다 적은 기간이 있음: " + await ev(`return tongTooLight().join()`));
  ok((await text(".th-h")) === "현재 나의 통독0 / 2" && await visible(".th-none"), "맨 위가 '현재 나의 통독 0 / 2'가 아님");
  const sheet = () => ev(`return document.querySelector("#th .th-shade").classList.contains("on")`);
  // 마가복음 4일(2027-01-02): 맨 앞, '처음이라면', 보상 글, 1월에만 1년 신·구·신이 두 번째
  const rest = "john,paul12,paul3,johnheart,david,jesus,moses,nt,ot,nto,all";
  ok(await ev(`return tongShelf(1).map(p=>p.id).join()`) === "mark4,nton," + rest && await ev(`return [2,12].every(m=>tongShelf(m).map(p=>p.id).join()==="mark4,${rest},nton")`), "타일 차례가 다름");
  ok(await ev(`return document.querySelector(".th-tile").dataset.pid==="mark4"&&[...document.querySelectorAll(".th-chips .first")].filter(i=>i.textContent==="처음이라면").map(i=>i.closest(".th-tile").dataset.pid).join()==="mark4"&&tongShelf(1)[1].tag==="새해를 맞이하며"&&tongShelf(2).every(p=>!p.tag)`) && (await text(".th-none")).includes("나흘짜리 마가복음 4일"), "마가복음 4일이 맨 앞·처음이라면이 아님");
  await tap("[data-pid=mark4]"); ok(/1회 분량\s*4장.*약 16분.*약 23분.*1송이 \(4알\)/.test(await text(".th-calc")) && (await text(".th-gift")).includes("새끼양 한 마리와 목양 지팡이"), "마가 창이 다름: " + await text(".th-calc")); await back();
  await tap("[data-pid=john]"); ok(await sheet() && /4~5장.*약 17분.*약 25분.*1송이 \(5알\)/.test(await text(".th-calc")), "기간 창 계산이 다름: " + await text(".th-calc"));
  await back(); ok(!(await sheet()) && await visible("#th"), "◁가 기간 창만 닫지 않음");
  await tap("[data-pid=john]"); await tap(".th-nl"); ok(await visible(".th-note.on") && (await text(".th-note h2")) === "주간 요한복음" && (await text(".tn-body button")) === "닫기", "편집자의 한마디가 안 열림"); await back(); ok(!(await visible(".th-note")) && await sheet(), "한마디에서 ◁가 기간 창으로 안 돌아감");
  await tap(".th-start"); await sleep(500); ok(await visible(".th-note.on") && (await text(".tn-body button.first")) === "1일째 시작하기", "시작했는데 한마디가 저절로 안 뜸"); await back(); ok((await text(".th-flash")).includes("시작했어요"), "◁로 돌아왔는데 시작했다는 알림이 없음");
  ok(!(await sheet()) && (await text(".th-card")).includes("1회째 · 5회 중") && (await text(".th-card")).includes("요한복음 1~4장"), "시작했는데 카드가 없음: " + await text(".th-card"));
  ok(await ev(`return document.querySelector("[data-pid=john]").disabled`) && (await text("[data-pid=john]")).includes("진행 중") && (await text(".th-read")) === "바로 읽기", "진행 중인 타일이 d/t가 아님");
  await tap(".th-ended"); ok((await text(".th-flash")) === "아직 통독을 마친 적이 없어요", "끝낸 통독 안내가 다름: " + await text(".th-flash"));
  await tap("[data-pid=moses]"); await tap(".th-start"); await sleep(500); await back(); await tap(".th-nb"); ok(await visible(".th-note.on"), "카드에서 한마디가 안 열림"); await tap(".tn-body button"); ok(!(await visible(".th-note")) && await visible("#th"), "[닫기]가 첫 화면으로 안 돌아감"); await tap("[data-pid=nt]");
  ok((await text(".th-h")).includes("2 / 2") && await ev(`return document.querySelector(".th-start").disabled`) && await visible(".th-why"), "두 개인데 세 번째가 안 막힘");
  await back(); await tap(".th-card .x-box"); ok((await text(".th-quit")).includes("정말로 통독을 포기하려 하시나요?"), "포기 물음이 안 뜸"); await tap(".th-quit .on"); ok((await text(".th-h")).includes("2 / 2"), "포기 안 해요인데 바뀜");
  await click(".th-card:nth-of-type(2) .th-read"); await until(`return document.querySelector("#main h1")?.textContent.includes("창세기 1장")`, 8000, "모세 → 창세기 1장");
  await click("#th-go"); ok(await visible("#th"), "‹가 첫 화면으로 안 감"); await back(); await sleep(1500);
  ok(await ev(`return !location.pathname.endsWith("tong.html")`), "통독 첫 화면에서 ◁가 첫 화면으로 안 감");
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return document.querySelectorAll("#th.on .th-card").length===2`, 9000, "카드 2개"); await tap(".th-card .x-box"); await tap(".th-quit .ask-row button:last-child"); ok((await text(".th-h")).includes("1 / 2") && !(await text(".th-cur")).includes("요한복음"), "정말로 포기했는데 카드가 남음");
});

await check("1-15", "다윗의 마음으로: 14일 하나·포도 1송이 (12알) → 1일째 삼상 16~19장·시 59편 → 시편 앞 작은 카드(이 통독에서만)", async () => {
  const open = async () => { await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return !!document.querySelector("#th.on .th-tile")`, 9000, "통독 첫 화면"); await sleep(600); };
  const h1 = t => until(`return document.querySelector("#main h1")?.textContent.startsWith(${JSON.stringify(t)})`, 9000, t);
  await atStart(); await ev(`localStorage.removeItem("tong:plans");return 1`); await open();
  ok(await ev(`return document.querySelector("[data-pid=david]").offsetHeight===285&&document.querySelector("[data-pid=david]").textContent.includes("14일")`), "타일이 없음");
  await tap("[data-pid=david]"); ok(await ev(`return document.querySelectorAll("#th .th-opts button").length===1`) && /4~5장.*약 13분.*약 18분.*1송이 \(12알\)/.test(await text(".th-calc")), "기간 창 계산이 다름: " + await text(".th-calc"));
  await tap(".th-start"); ok((await text(".th-note h2")) === "다윗의 마음으로" && (await text(".th-card")).includes("현재 사무엘상 16~19장, 시편 59편"), "한마디·1일째 분량이 다름: " + await text(".th-card"));
  await tap(".tn-body button.first"); await h1("사무엘상 16장"); ok(!(await visible(".tf-psalm")), "사무엘상에 시편 카드가 보임");
  await ev(`localStorage.setItem("tong:plans",JSON.stringify({active:[{pid:"david",days:14,start:"2026-12-01",done:["2026-12-01","2026-12-02"],at:10},{pid:"ot",days:100,start:"2026-12-01",done:[],at:0}],ended:[]}));return 1`); await open();
  await click("#th .th-read"); await h1("시편 52편"); ok((await text(".tf-psalm")) === "표제에돔 사람 도엑이 사울에게 고했을 때", "시편 카드가 다름: " + await text(".tf-psalm"));
  ok(await ev(`[st.b,st.c]=nextPlace(1);await render();return document.querySelector("#main h1").textContent.startsWith("시편 142편")&&tongIs(nextPlace(1),8,22)`), "시 52 → 시 142 → 삼상 23 차례가 아님");
});
await check("1-14", "바울 1·2차 전도여행(절 단위 조각): 4일 창(4~5장·약 13분·1송이 5알) → 첫날 행 13장~갈 3장 → 예전 7일짜리로 읽던 분은 그대로 3일째 끝 15장 1~35절 → 아멘 → 계속 → 15장 36~41절 → 16장", async () => {
  const open = async () => { await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return !!document.querySelector("#th.on .th-tile")`, 9000, "통독 첫 화면"); await sleep(600); };
  await atStart(); await ev(`localStorage.removeItem("tong:plans");return 1`); await open();
  await tap("[data-pid=paul12]"); ok(/4~5장.*약 13분.*약 18분.*1송이 \(5알\)/.test(await text(".th-calc")), "기간 창 계산이 다름: " + await text(".th-calc"));
  await tap(".th-start"); await sleep(500); ok((await text(".th-card")).includes("현재 사도행전 13~14장, 갈라디아서 1~3장"), "첫날 분량이 다름: " + await text(".th-card")); await tap(".tn-body button.first"); await until(`return !document.querySelector("#th.on")&&document.querySelector("#main h1")?.textContent.includes("사도행전 13장")`, 9000, "[1일째 시작하기] → 사도행전 13장");
  // 없어진 7일 기간으로 시작했던 통독: 그대로 이어짐. 3일째 마지막 조각(차례로 8번)부터
  await ev(`localStorage.setItem("tong:plans",JSON.stringify({active:[{pid:"paul12",days:7,start:"2026-12-01",done:["2026-12-01","2026-12-02"],at:8}],ended:[]}));return 1`); await open();
  const rows = () => ev(`const n=[...document.querySelectorAll("#main .v .n")].map(e=>e.textContent);return n[0]+"~"+n.at(-1)`), h1 = t => until(`return document.querySelector("#main h1")?.textContent.startsWith(${JSON.stringify(t)})`, 9000, t);
  const amen = async () => { await until(`return !document.querySelector("#orb.big,#orb.pre")`, 9000, "구슬 작아짐"); await sleep(300); await ev(`scrollTo(0,1e6);return 1`); await until(`return !!document.querySelector("#main .tf-amen.ready")`, 5000, "아멘 알약"); await sleep(300); const [x, y] = await center("#main .tf-amen .knob"); await touch("touchStart", x, y); for (let i = 1; i <= 8; i++) { await touch("touchMove", x + 20 * i, y); await sleep(20); } await touch("touchEnd", x + 160, y); };
  await click("#th .th-read"); await h1("사도행전 15장 1~35절"); ok(await rows() === "1~35", "1~35절만 보여야 하는데: " + await rows());
  await sleep(1200); await amen(); await until(`return !!document.querySelector(".th-more")`, 15000, "계속 읽을까요"); await sleep(300); await tap(".th-more .on");
  await h1("사도행전 15장 36~41절"); ok(await rows() === "36~41", "36~41절만 보여야 하는데: " + await rows());
  await sleep(1200); await amen(); await h1("사도행전 16장"); ok(await rows() === "1~40", "16장 전체가 아님: " + await rows()); await sleep(2500);
  await click("#th-go"); ok((await text(".th-card")).includes("현재 사도행전 15장 36절~18장 17절") && (await text(".th-orb")) === "1/4", "4일째 카드가 다름: " + await text(".th-card"));
  await ev(`localStorage.removeItem("tong:plans");return 1`);
});

await check("11-2", "암송모드: 첫 화면 [암송] → 프로그램 시작 → 다섯 계단 → 말하기로 확인 → 새 별 → 하루 뒤 오늘 복습 → 기억남·잊음 → 하늘", async () => {
  await atStart();
  await ev(`for(const k of ["tong:plans","reciteTest:v1","reciteTest:day"])localStorage.removeItem(k);return 1`);
  await atStart(APP_URL + "&rctest"); await sleep(1000);
  await tap("#hm [data-go=recite]"); await until(`return document.querySelectorAll("#rc.on .th-tile").length===8`, 6000, "암송 타일 8개(내 구절 + 7)");
  const D = () => ev(`return JSON.parse(localStorage.getItem("reciteTest:v1"))`), sky = () => visible("#rc-sky"), card = () => visible("#rc-card");
  const day = n => ev(`localStorage.setItem("reciteTest:day","${n}");rcPaint();return rcToday()`);
  await tap("#rc [data-pid=star16]"); const calc = await text("#rc .th-calc"); ok(/6구절.*약 7분.*6개/.test(calc), "하루 구절 창 계산이 다름: " + calc);
  await clickText("#rc .th-opts button", "2구절"); await sleep(200); ok((await text("#rc .th-calc")).includes("약 10분"), "2구절로 바꿔도 시간이 그대로"); await clickText("#rc .th-opts button", "1구절");
  await back(); ok(await visible("#rc") && await ev(`return !document.querySelector("#rc .th-shade").classList.contains("on")`), "◁가 창만 닫지 않음");
  await tap("#rc [data-pid=star16]"); await tap("#rc .th-start"); await until(`return !!document.querySelector("#rc-card.on .cko .w")`, 5000, "연습 카드");
  ok((await text(".rc-top span")).includes("여호와는 나의 목자 · 6절 중 1절") && (await D()).items.length === 1, "첫 카드·새 구절 하나가 아님");
  // 아직 안 온 계단은 못 누름, 듣기(가짜 기기 목소리로 세 번)를 마치면 [한 번 더 듣기 | 다음 단계로]
  const open = () => ev(`return [...document.querySelectorAll(".rc-stair")].filter(s=>!s.disabled).length`), btns = () => ev(`return [...document.querySelectorAll(".rc-guide .rc-b")].map(b=>b.textContent.trim()).join("|")`);
  await tap(".rc-stair:nth-child(4)"); ok(await open() === 1 && (await text(".rc-no")) === "1/5", "1계단인데 다른 계단이 열려 있음");
  await ev(`window.said=[];ttsStop();ttsPlay=(l,b,c,v,done)=>{said.push(v);setTimeout(done,40)};RC.rest=.05;return 1`); await click(".rc-play button"); await until(`return said.length===3&&!rcS.play`, 4000, "듣기 세 번"); await sleep(400); ok(await ev(`return said.length`) === 3, "세 번 넘게 읽음");
  ok(await btns() === "한 번 더 듣기|다음 단계로" && await open() === 2, "다 들은 뒤 버튼이 다름: " + await btns()); await clickText(".rc-b", "한 번 더 듣기"); await until(`return said.length===4&&!rcS.play`, 3000, "한 번 더 듣기"); await sleep(300); ok(await ev(`return said.length`) === 4, "한 번 더가 한 번이 아님");
  await clickText(".rc-b", "다음 단계로"); ok((await text(".rc-no")) === "2/5" && (await text("#rc-card .cko")).includes("부족함이"), "2계단에 글이 다 안 보임");
  // 2계단: 읽으며 확인(가짜 음성인식) → 금빛 → 3계단이 열림
  await ev(`window.SR=null;window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){SR=this;this.rs=[];setTimeout(()=>this.onstart?.(),10)}abort(){this.onend?.()}say(t){const a=[{transcript:t}];a.isFinal=true;this.rs.push(a);this.onresult?.({results:this.rs})}};return 1`);
  await clickText(".rc-b", "읽으며 확인"); ok((await text(".ai-dlg")).includes("구글") && !(await ev(`return !!SR`)), "마이크 켜기 전 안내가 없음"); await click(".ai-dlg .on"); await until(`return !!SR`, 2000, "읽기 듣기 시작"); await sleep(200);
  ok((await text("#rc-card .cko")).includes("부족함이") && await ev(`return !document.querySelector(".cko.rc-veil")`), "읽는 동안 글이 숨음"); await ev(`SR.say("여호와는 나의 목자시니 내가 부족함이 없으리로다");return 1`); await sleep(400);
  ok(await btns() === "한 번 더 읽기|다음 단계로" && await open() === 3 && !(await ev(`return listenOn()`)) && await ev(`return document.querySelectorAll(".cko .lit").length`) > 4, "다 읽었는데 3계단이 안 열림: " + await btns()); await clickText(".rc-b", "다음 단계로");
  const stair = async k => { await tap(`.rc-stair:nth-child(${k})`); return text("#rc-card .cko"); };
  ok((await stair(1)).length && (await text(".rc-no")) === "1/5" && await open() === 3, "지나온 계단으로 못 내려감"); await stair(3); const h1 = await ev(`return document.querySelectorAll(".cko .hid").length`); await click(".rc-guide .rc-b"); const h2 = await ev(`return document.querySelectorAll(".cko .hid").length`); ok(h1 > 0 && h2 > h1, `더 가리기가 안 늘어남 ${h1}→${h2}`);
  await tap(".cko .hid"); ok(await ev(`return !!document.querySelector(".cko .hid.peek")`), "빈칸을 눌러도 안 보임"); await sleep(1600); ok(await ev(`return !document.querySelector(".cko .hid.peek")`), "빈칸이 다시 안 가려짐");
  await clickText(".rc-b", "다음 단계로"); ok((await text("#rc-card .cko")).startsWith("여○○○ 나○ 목○○○") && await open() === 4, "4계단 첫 글자가 다름"); await clickText(".rc-b", "다음 단계로"); ok(!(await text("#rc-card .cko")).includes("여") && (await text(".rc-no")) === "5/5" && (await D()).items[0].step === 5, "5계단이 아님");
  // 옆으로 밀면 다음 구절, 되밀면 이전
  await swipe(250, 300, 90, 300); ok((await text("#rc-card .ct")).includes("2절") && (await D()).items.length === 1, "밀어도 2절이 아니거나 구경만 했는데 담김"); await swipe(90, 300, 250, 300); ok((await text("#rc-card .ct")).includes(" 1절"), "되밀어도 1절이 아님");
  // 말하기로 확인(가짜 음성인식)
  await ev(`SR=null;return 1`); await clickText(".rc-b", "말하기로 확인"); await until(`return !!SR`, 2000, "듣기 시작"); await sleep(200);
  await ev(`SR.say("여호와는 나의 목자시니");return 1`); await sleep(200); ok(await ev(`return document.querySelectorAll(".cko .lit").length`) === 3, "들린 낱말 3개가 금빛이 아님");
  await ev(`SR.say("여호와는 나의 목자시니 내가 부족함이 없으리로다");return 1`); await until(`return document.querySelector(".g-ok")?.getAttribute("aria-pressed")==="true"`, 3000, "[기억남]이 눌린 채 채점"); ok(!(await ev(`return listenOn()`)), "다 외웠는데 마이크가 켜져 있음");
  await click(".rc-b.main"); await sleep(300); ok((await text(".ai-dlg")).includes("하늘에 새 별이 떴어요") && (await text(".ai-dlg")).includes("오늘이가 작은 선물"), "새 별 창이 없음");
  let i = (await D()).items[0]; const t0 = await ev(`return rcToday()`), plus = n => ev(`return rcPlus("${t0}",${n})`); ok(i.lv === 1 && i.first === t0 && i.due === await plus(1), "lv1·내일 복습이 아님: " + JSON.stringify(i));
  await click(".ai-dlg .on"); await until(`return document.querySelectorAll("#rc-sky.on .rc-star").length===1`, 4000, "하늘에 별 하나"); ok((await text(".rc-nums")) === "외운 구절 1오늘 뜬 별 1" && (await text(".rc-cs.front .rc-nm")) === "여호와는 나의 목자", "하늘 숫자·맨 앞 별자리가 다름: " + await text("#rc-sky")); await sleep(2100);
  const mv = () => ev(`return getComputedStyle(document.querySelector(".rc-star .rc-sv")).animationName`); ok(await mv() === "rcTw", "별이 안 반짝임"); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); ok(await mv() === "none", "동작 줄이기인데 별이 반짝임"); await send("Emulation.setEmulatedMedia", { features: [] });
  ok(await ev(`const b=document.querySelector(".rc-star").getBoundingClientRect(),c=document.querySelector(".rc-sv use").getBoundingClientRect();return Math.abs(b.left+b.width/2-c.left-c.width/2)<3&&Math.abs(b.top+b.height/2-c.top-c.height/2)<3`), "별빛이 제자리에서 벗어남");
  const [sx, sy] = await ev(`const r=document.querySelector(".rc-star").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`); await touch("touchStart", sx, sy); await sleep(60); await touch("touchEnd", sx, sy); await sleep(400); ok((await text(".rc-tell")).includes("시편 23편 1절") && (await text(".rc-tell")).includes("부족함이"), "별을 눌러도 구절이 안 나옴");
  await back(); ok(!(await sky()) && await visible("#rc"), "◁가 하늘만 닫지 않음");
  // 하루 뒤: 오늘 복습 → 힌트 → 헷갈림이 먼저 눌림 → 기억남으로 바꿔 저장(2일 뒤)
  ok(!(await visible(".rc-go")), "오늘 막 외운 것이 오늘 복습에 나옴"); await day(1); ok((await text(".rc-today")).includes("시 23:1") && (await text(".rc-go")).includes("1구절 복습 시작"), "하루 뒤 오늘 복습에 안 나옴");
  await tap(".rc-go"); await sleep(600); ok((await text(".rc-no")) === "5/5" && !(await text("#rc-card .cko")).includes("여"), "복습이 떠올리기부터가 아님"); await clickText(".rc-b", "힌트"); ok((await text("#rc-card .cko")).startsWith("여○○○"), "첫 힌트가 첫 글자가 아님");
  await clickText(".rc-b", "확인"); ok(await ev(`return document.querySelector(".g-meh").getAttribute("aria-pressed")`) === "true", "힌트를 봤는데 [헷갈림]이 먼저 안 눌림"); await click(".g-ok"); await click(".rc-b.main"); await sleep(400);
  i = (await D()).items[0]; ok(i.lv === 2 && i.due === await plus(3) && !(await card()), "복습 기억남이 lv2·2일 뒤가 아님: " + JSON.stringify(i));
  await day(3); await tap(".rc-go"); await sleep(600); await clickText(".rc-b", "확인"); await click(".g-miss"); await sleep(400); i = (await D()).items[0]; ok(i.lv === 1 && i.due === await plus(4), "잊음이 한 칸 안 내려감: " + JSON.stringify(i));
  // 잊은 것은 그날 한 번 더: 바로 뒤 카드로 나오고, 그만두면 하늘에 떠 있고, 떠올리면 내려감(칸은 그대로)
  ok(await card() && (await text(".rc-top span")).includes("2구절 중 2번째"), "잊은 구절이 한 번 더 안 나옴"); await back(); ok((await text(".rc-go")).includes("1구절"), "그만뒀는데 오늘 복습에서 사라짐");
  await tap(".rc-tosky"); await sleep(2300); ok(await ev(`return document.querySelectorAll("#rc-sky .rc-star.up.on").length===1&&!document.querySelector(".rc-cs.front")`) && (await text(".rc-star.up b")).startsWith("시 23:1"), "잊은 별이 앞으로 안 떠오름");
  await tap(".rc-meet"); await sleep(600); await clickText(".rc-b", "확인"); await click(".g-ok"); await sleep(700); i = (await D()).items[0]; ok(i.lv === 1 && !i.again && await sky() && await ev(`return !document.querySelector(".rc-star.up")&&!!document.querySelector(".rc-cs.front")`), "다시 떠올렸는데 별이 안 내려감: " + JSON.stringify(i));
  // 날이 지날수록 뒤로, 그래도 복습 날이 지난 별은 할 때까지 앞에
  ok(await ev(`const D=rcRead(),i=D.items.find(x=>x.lv),t=i.last,f=n=>rcFar(i,rcPlus(t,n));return f(0)===0&&f(1)===.5&&f(3)>f(1)&&rcDue(D,rcPlus(t,200)).length===1`), "뒤로 밀리는 셈이 다름"); await back();
  // 뒤쪽 별자리를 누르면 앞으로, 빈 하늘을 누르면 제자리
  await ev(`const D=rcRead();for(const id of ["star56","star59"])rcProg(id).verses.forEach(v=>{const i=rcPut(D,v,id);i.lv=3;i.last=i.first=rcPlus(rcToday(),-2);i.due=rcPlus(rcToday(),2)});rcSave(D);await rcSky();return 1`); await sleep(2100);
  const [bx, by] = await ev(`const r=document.querySelector("[data-cs=star59]").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`); await touch("touchStart", bx, by); await sleep(60); await touch("touchEnd", bx, by); await sleep(2100); ok((await text(".rc-cs.front .rc-nm")) === "전신 갑주", "뒤의 별자리를 눌러도 앞으로 안 나옴"); ok(await ev(`return getComputedStyle(document.querySelector(".rc-cs.front .rc-nm")).opacity`) === "1", "앞 별자리 이름이 안 보임");
  ok(await ev(`return [...document.querySelectorAll(".rc-cs.front .rc-star")].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})`), "앞 별자리가 화면을 넘침"); await back(); await sleep(300);
  ok(await ev(`const D=rcRead(),i=D.items.find(x=>x.lv),g=[];for(let k=0;k<7;k++){const t=i.due;rcGrade(D,i,"ok",t);g.push(rcDays(t,i.due))}return g.join()==="2,4,8,16,30,30,30"&&D.items.length>0`), "복습 간격이 1·2·4·8·16·30이 아님");
  ok(await ev(`const D=rcClean({items:Array.from({length:9},(_,k)=>({id:"b0c0v"+k+"-"+k,b:0,c:0,v1:k,v2:k,lv:1,due:"2026-01-0"+(k+1)}))});return rcDue(D,"2026-02-01").length===5`), "하루 복습이 5구절을 넘음");
  await ev(`const D=rcRead();D.items[0].due=rcToday();rcSave(D);return 1`); await back(); await sleep(400); ok(await visible("#hm") && !(await visible("#rc")), "◁가 암송에서 첫 화면으로 안 감"); ok((await text("#hm .hm-rec")).includes("별 1개 복습"), "첫 화면에 떠오른 별 표시가 없음: " + await text("#hm .hm-rec")); await tap("#hm [data-go=read]"); ok(await visible("#main .v"), "[성경 읽기]가 안 됨");
});
await check("11-3", "통독: 오늘 분량을 마치면 '오늘 암송 복습 N구절' → 복습 카드, 복습할 게 없으면 안 뜸 / 길게 누르기 창의 [암송에 담기]", async () => {
  await atStart(); await seedPlan(51, 3);
  await ev(`localStorage.setItem("recite",JSON.stringify({v:1,items:[{id:"b42c2v15-15",b:42,c:2,v1:15,v2:15,ver:"개역한글",program:"mine",added:"2026-01-01",step:5,lv:2,due:"2026-01-03",last:"2026-01-01",first:"2026-01-01",hist:[]}],days:[],rest:[]}));return 1`);
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return !!document.querySelector("#th.on .th-read")`, 9000, "통독 첫 화면"); ok(!(await visible(".rc-remind")), "분량을 안 마쳤는데 암송 복습 버튼이 뜸");
  await click("#th .th-read"); await until(`return document.querySelector("#main h1")?.textContent.includes("전서 4장")`, 8000, "살전 4장"); await until(`const o=document.querySelector("#orb").classList;return !o.contains("big")&&!o.contains("pre")`, 6000, "구슬이 작아지기"); await sleep(500);
  const [hx, hy] = await center("#main .v:nth-of-type(2)"); await touch("touchStart", hx, hy); await sleep(900); await touch("touchEnd", hx, hy); await sleep(400); ok((await text(".rc-take")).includes("암송에 담기"), "길게 누른 창에 [암송에 담기]가 없음"); await click(".rc-take"); await sleep(500);
  ok(await ev(`return JSON.parse(localStorage.getItem("recite")).items.some(i=>i.b===51&&i.c===3&&i.program==="mine")`), "통독에서 담은 구절이 저장에 없음");
  await ev(`scrollTo(0,1e6)`); await until(`return document.querySelector("#main .tf-amen").classList.contains("ready")`, 3000, "아멘 알약"); await sleep(300);
  const [x, y] = await ev(`const r=document.querySelector("#main .tf-amen .knob").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`); await swipe(x, y, x + 150, y);
  await until(`return !!document.querySelector(".th-more")`, 12000, "계속 읽을까요 물음"); await sleep(500); ok((await text(".th-more")).includes("오늘 암송 복습 1구절"), "암송 복습 버튼이 없음: " + await text(".th-more"));
  await clickText(".th-more button", "오늘 암송 복습"); await until(`return document.querySelector("#rc-card.on .ct")?.textContent.includes("요한복음 3장 16절")`, 6000, "복습 카드"); await clickText(".rc-b", "확인"); await click(".g-ok"); await sleep(500);
  ok(await ev(`return JSON.parse(localStorage.getItem("recite")).items.find(i=>i.b===42).lv`) === 3, "복습이 저장 안 됨"); await back(); ok(await visible("#th") && !(await visible(".rc-remind")), "복습을 마쳤는데 버튼이 남음");
  await ev(`localStorage.removeItem("recite");return 1`);
});

// 결과
const bad = results.filter(r => !r[2]);
console.log(`\n${results.length}개 중 ${results.length - bad.length}개 통과` + (bad.length ? ` · 실패 ${bad.length}개(사진: tools/check-out)` : " · 모두 통과 🎉"));
ws.close(); chrome.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(bad.length ? 1 : 0);
