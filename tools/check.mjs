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
const PART = process.env.CHECK_PART || "";   // tong = 통독모드(1-9·1-11·1-12·1-13)만, main = 나머지만, 1-11처럼 번호 = 그것만, 없으면 모두. 서로 상관없어서 동시에 돌려도 됨(CHECK_PORT는 다르게)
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
  if (/^\d/.test(PART) ? PART !== no : PART && (PART === "tong") !== ["1-9", "1-11", "1-12", "1-13"].includes(no)) return;
  const before = errors.length;
  try { await fn(); if (errors.length > before) throw new Error("화면 오류: " + errors.slice(before).join(" / ")); results.push([no, name, true]); console.log(`✅ ${no} ${name}`); }
  catch (e) { results.push([no, name, false, e.message]); console.log(`❌ ${no} ${name} — ${e.message}`); try { await shot(`실패-${W}-${no}`); } catch {} }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 2, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Page.navigate", { url: APP_URL }); await sleep(1500);
await ev(`localStorage.clear();return 1`);
await send("Page.reload", { ignoreCache: true });
await until(`return document.querySelectorAll("#main .v").length>20`, 15000, "본문이 뜨기");
await sleep(800);

if (/^\d/.test(PART) && !["1-1", "1-9", "1-11", "1-12", "1-13"].includes(PART)) { await tap("#start .st-read"); await dismissHint(); await sleep(3000); }   // 한 항목만 따로 돌릴 땐 시작 화면부터 걷기
// ── 1. 읽기 ──
await check("1-1", "시작 화면 → [성경읽기] 한 번 → 창세기 1장 31절", async () => {
  ok(await visible("#start .st-read") && await visible("#start .st-tong"), "시작 화면 두 버튼이 안 보임");
  await tap("#start .st-read"); await sleep(300);
  ok(!(await ev(`return !!document.querySelector("#start")`)), "[성경읽기]를 눌렀는데 시작 화면이 남음");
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
  ok(names.map(x => x.replace(/\d+/, "")).join() === "검색,카드,메모,자동넘김,읽어주기" && (w => w[0] === 46 && w[3] === 46 && w[4] === 46 && w[1] > 60 && Math.abs(w[1] - w[2]) < 2)(names.map(x => +x.replace(/\D+/, ""))), "아래 메뉴 다섯 칸이 아니거나 크기(작게·크게·크게·작게·작게)가 다름: " + names);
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

await check("8-3", "설정창 내 기록: 내보내면 메모가 든 파일, 가져오면 지운 메모가 돌아옴, 테스트 앱 파일은 막음", async () => {
  await click("#aa"); await sleep(500);
  ok(await ev(`const r=document.querySelector("#sp .in").getBoundingClientRect(),b=[...document.querySelectorAll("#sp .sp-bk button")];return r.bottom<innerHeight&&b.map(x=>x.textContent).join()==="내보내기,가져오기"`), "내 기록 줄이 없거나 설정창이 화면을 넘침");
  await ev(`window.keep0=localStorage.saved;await change(0,0,2,{memo:{r:"옮길 메모"}});const c=URL.createObjectURL,k=HTMLAnchorElement.prototype.click;URL.createObjectURL=b=>{window.bkBlob=b;return "blob:x"};HTMLAnchorElement.prototype.click=function(){window.bkName=this.download};document.querySelector(".sp-bk button").click();URL.createObjectURL=c;HTMLAnchorElement.prototype.click=k;window.bkFile=JSON.parse(await bkBlob.text());return 1`);
  ok(await ev(`return /^별성경-기록-\\d{8}\\.json$/.test(bkName)&&JSON.stringify(bkFile.data.saved).includes("옮길 메모")`), "내보낸 파일에 메모가 없음");
  ok(await ev(`await change(0,0,2,{memo:null});const m=bkMerge(bkFile.data);return !localStorage.saved.includes("옮길 메모")&&JSON.stringify(m.saved).includes("옮길 메모")`), "가져와도 메모가 안 돌아옴");
  await ev(`bkAsk({...bkFile,env:"test"});return 1`); ok((await text(".ai-dlg")).includes("테스트 앱에서 내보낸"), "테스트 앱 파일을 막지 않음");
  await click(".ai-dlg .ask-row button"); await touch("touchStart", 3, 520); await sleep(60); await touch("touchEnd", 3, 520); await sleep(400);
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
await check("9-1", "아무 창도 없을 때 ◁ → 시작 화면, 거기서 ◁ → '앱을 종료할까요?', [성경읽기] → 보던 자리", async () => {
  let asked = "";
  await ev(`window.scrollTo(0,300);return 1`); await sleep(300);
  const y0 = await ev(`return Math.round(scrollY)`);
  await ev(`document.querySelector("#read-auto").click();return 1`); await sleep(600);
  await back();
  ok(await visible("#start .st-read"), "◁ 했는데 시작 화면이 안 나옴");
  const y1 = await ev(`return Math.round(scrollY)`); await sleep(500);
  ok(await ev(`return Math.round(scrollY)`) === y1 && !(await ev(`return document.querySelector("#read-auto").classList.contains("run")`)), "시작 화면 뒤에서 자동넘김이 계속 감");
  await send("Page.enable");
  const wait = new Promise(r => { const h = e => { const m = JSON.parse(e.data); if (m.method === "Page.javascriptDialogOpening") { asked = m.params.message; send("Page.handleJavaScriptDialog", { accept: false }); r(); } }; ws.addEventListener("message", h); setTimeout(r, 2500); });
  await back(); await wait;
  ok(asked.includes("종료"), "종료 물음이 안 뜸");
  ok(await visible("#start .st-read"), "종료 [취소] 뒤에 시작 화면이 아님");
  await tap("#start .st-read");
  ok(!(await ev(`return !!document.querySelector("#start")`)) && Math.abs(await ev(`return Math.round(scrollY)`) - y1) < 2 && y0 > 0, "[성경읽기]로 보던 자리에 안 돌아옴");
  await back(); ok(await visible("#start .st-read"), "두 번째 ◁가 시작 화면으로 안 감");
  await tap("#start .st-read");
  // 위 손잡이: 화면 맨 위에서 떨어져 있고, 가운데가 아닌 오른쪽 끝을 끌어도 열림
  ok(await ev(`return document.querySelector("#sp-bar i").getBoundingClientRect().top>=20`), "손잡이가 화면 맨 위에 붙어 있음");
  await swipe(+W - 25, 42, +W - 25, 220);
  ok(await ev(`return document.querySelector("#sp").classList.contains("on")`), "오른쪽 끝을 끌면 설정창이 안 열림");
  await back(); ok(!(await ev(`return document.querySelector("#sp").classList.contains("on")`)) && !(await ev(`return !!document.querySelector("#start")`)), "◁가 설정창만 닫지 않음");
  // 설정창이 내려와 있을 때 구절을 누르면(짧게·길게) 창만 닫히고, 그다음 터치부터 골라짐(2026-12-30)
  const low = () => ev(`const r=[...document.querySelectorAll("#main .v")].map(v=>v.getBoundingClientRect()).find(r=>r.top>innerHeight*.5&&r.top+12<innerHeight-70);return [r.left+r.width/2,r.top+10]`);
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
const seedPlan = (b, c, days = 42) => ev(`localStorage.setItem("tong:plans",JSON.stringify({active:[{pid:"nt",days:60,start:"2026-10-01",done:Array.from({length:${days}},(_,i)=>"2025-01-"+i),at:[${b},${c}]}],ended:[]}));return 1`);
const readToday = async () => { await until(`return !!document.querySelector("#th.on .th-read")`, 10000, "통독 첫 화면"); await click("#th .th-read"); };
// ── 통독모드(시작 화면에서 꾹 누르기) — 다른 페이지로 가니 맨 마지막에 ──
await check("1-9", "통독모드: 짧게 떼면 취소, 3초 꾹 → 아래 [LCD][읽어주기][자동넘김][음성인식], 자동넘김 → 금빛 줄·체크 동그라미, 손잡이 바·구슬·설정창", async () => {
  await send("Page.navigate", { url: APP_URL }); await until(`return !!document.querySelector("#start .st-tong")`, 8000, "시작 화면");
  await seedPlan(51, 0);
  const [x, y] = await center("#start .st-tong");
  await touch("touchStart", x, y); await sleep(1200);
  ok(await ev(`return document.querySelector("#start .st-tong").classList.contains("hold")`), "누르는 동안 채워지는 표시가 없음");
  await touch("touchEnd", x, y); await sleep(2500);
  ok(await ev(`return !location.pathname.includes("tong")&&!!document.querySelector("#start")&&!document.querySelector("#start .st-tong").classList.contains("hold")`), "1.2초에 뗐는데 취소가 안 됨");
  await touch("touchStart", x, y); await sleep(3500); await touch("touchEnd", x, y);
  await until(`return location.pathname.endsWith("tong.html")`, 6000, "통독모드로"); await readToday();
  await until(`return location.pathname.endsWith("tong.html")&&document.querySelectorAll("#main .v").length>5`, 10000, "통독모드 화면");
  // (2026-12-23) 아래 탭 = [LCD 현재 수동넘김 중][읽어주기][자동넘김][음성인식], [카드로 읽기][검색][마이노트]는 숨김
  ok(await ev(`return ["#tf-lcd","#tf-tts","#tf-auto","#tf-ear"].every(s=>{const r=document.querySelector(s)?.getBoundingClientRect();return r&&r.width>0})&&!document.querySelector("nav [data-tab=read]").offsetWidth&&!document.querySelector("#find").offsetWidth`), "아래 탭이 [LCD][읽어주기][자동넘김][음성인식]이 아님");
  ok((await text("#tf-lcd b")) === "수동넘김 중", "LCD가 '수동넘김 중'이 아님");
  await ev(`document.querySelector("#tf-auto").click()`);
  await until(`return document.querySelector("#tf-line").classList.contains("on")&&document.querySelector("#tf-chk").classList.contains("show")&&document.querySelector("#tf-lcd b").textContent==="자동넘김 중"`, 4000, "자동넘김 → 금빛 줄·체크 동그라미");
  await ev(`document.querySelector("#tf-auto").click()`);
  ok(await ev(`return !document.querySelector("#tf-line").classList.contains("on")&&!!document.querySelector("#main .tf-amen")`), "수동으로 돌아가도 줄이 남거나 장 끝 아멘 알약이 없음");
  ok(!(await ev(`return !!document.querySelector("#start")`)), "통독모드에 시작 화면이 뜸");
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
  ok(await ev(`return !location.pathname.endsWith("tong.html")&&!!document.querySelector("#start .st-read")`), "◁가 시작 화면으로 바로 안 감");
});

await check("1-11", "황금 포도: 오늘 마지막 장 아멘 → 포도알 한 알 → [아멘] → 다음 장, 같은 날 더 읽으면 또 한 알, ◁로 포도나무 닫기", async () => {
  const at5 = async seed => {   // 오늘 분량 마지막 장(살전 4장) 끝에서 알약 밀기
    await send("Page.navigate", { url: APP_URL }); await until(`return !!document.querySelector("#start .st-tong")`, 8000, "시작 화면");
    if (seed) await seedPlan(51, 3);
    await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await readToday(); await until(`return document.querySelector("#main h1")?.textContent.includes(${JSON.stringify(seed ? "전서 4장" : "후서 3장")})`, 8000, "오늘 마지막 장");
    await until(`const o=document.querySelector("#orb").classList;return !o.contains("big")&&!o.contains("pre")`, 6000, "구슬이 작아지기"); await sleep(500);
    await ev(`scrollTo(0,1e6)`); await until(`return document.querySelector("#main .tf-amen").classList.contains("ready")`, 3000, "아멘 알약"); await sleep(300);
  };
  const slide = async () => { const [x, y] = await ev(`const r=document.querySelector("#main .tf-amen .knob").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`); await swipe(x, y, x + 150, y); };
  const days = () => ev(`return JSON.parse(localStorage.getItem("plans")).active[0].done.length`), golds = () => ev(`return document.querySelectorAll("#gp-mini .bf").length`);
  await at5(true);
  ok(await days() === 42 && await golds() === 6, "42일 마쳤는데 이번 송이가 6알이 아님: " + await golds());
  await slide();
  await until(`return document.querySelector("#gp-cel").classList.contains("say")`, 9000, "축하 화면 글");
  ok(await days() === 43 && await golds() === 7 && (await text("#gp-cel p")).includes("7/12알"), "포도알 한 알이 안 남음: " + await text("#gp-cel p"));
  await sleep(600); await ev(`window.__w=innerWidth;const t0=performance.now();(function f(){__w=Math.max(__w,innerWidth);if(performance.now()-t0<5000)requestAnimationFrame(f)})();return 1`); await until(`return !!document.querySelector(".th-more")`, 5000, "계속 읽을까요 물음"); await sleep(500); await tap(".th-more .on");
  await until(`return document.querySelector("#main h1").textContent.includes("전서 5장")&&document.querySelector("#orb .no").textContent==="5"&&document.querySelector("#orb .tb2").textContent==="0%"&&!document.querySelector("#gp-cel").classList.contains("on")`, 5000, "[아멘] 뒤 살전 5장·금물 0%");
  await sleep(1200); ok(await ev(`return !document.querySelector(".ai-dlg")&&document.querySelector("#tf-lcd").textContent.includes("수동넘김")`), "수동으로 읽었는데 계속 읽을게요 뒤 수동이 아님");
  await tap("#gp-mini"); await sleep(500); ok(await ev(`return __w`) === +W, "장이 넘어가는 동안 화면 폭이 넓어짐(작은 송이·구슬이 밀림): " + await ev(`return __w`));
  ok(await ev(`return document.querySelector("#gp-vine").classList.contains("on")&&document.querySelector("#gp-vine small").textContent.includes("송이 중 3송이")`), "작은 송이를 눌러도 포도나무가 안 열림");
  await back(); ok(await ev(`return location.pathname.endsWith("tong.html")&&!document.querySelector("#gp-vine").classList.contains("on")`), "◁가 포도나무만 닫지 않음");
  // 같은 날 다음 분량(살전 5~살후 3장)까지 다 읽으면 또 한 알(2026-12-30 제이쌤: 읽은 만큼)
  await ev(`const p=JSON.parse(localStorage.getItem("plans"));p.active[0].at=[52,2];localStorage.setItem("plans",JSON.stringify(p));return 1`);
  await at5(); await slide(); await until(`return document.querySelector("#gp-cel").classList.contains("say")`, 9000, "같은 날 두 번째 축하");
  ok(await days() === 44 && await golds() === 8 && (await text("#gp-cel p")).includes("8/12알"), "같은 날 더 읽었는데 포도알이 안 늘어남: " + await text("#gp-cel p"));
  await until(`return !!document.querySelector(".th-more")`, 5000, "계속 읽을까요 물음"); await sleep(500); await tap(".th-more .ask-row button:last-child"); await sleep(500); ok(await visible("#th") && (await text(".th-card")).includes("디모데전서 1"), "오늘은 여기까지 뒤 첫 화면·다음 분량이 아님");
  // 통독 마지막 장으로 이어서 넘어와도 아멘 알약이 살아 있어야(2026-12-30 제이쌤: 요 21장에서 아멘이 안 됐음)
  await seedPlan(65, 20); await send("Page.reload"); await readToday(); await until(`return document.querySelector("#main h1")?.textContent.includes("계시록 21장")`, 8000, "계 21장"); await ev(`await go(65,21,0);return 1`); await sleep(500);
  ok(await ev(`const a=document.querySelector("#main .tf-amen");return !a.classList.contains("last")&&a.textContent.includes("1회끝")`), "마지막 장의 아멘 알약을 밀 수 없음");
});

// 가짜 크롬 음성인식(점점 긴 글을 되풀이하고 가끔 끊김)으로
await check("1-12", "통독 음성인식: 처음 안내 → 읽으면 저절로 체크(건너뛴 절은 초록 없음)·동그라미 눌러 체크 → '아멘' → 다음 장, 조용하면 쉬었다 이어 듣기, 마이크 거절이면 자동넘김", async () => {
  await send("Page.navigate", { url: APP_URL }); await until(`return !!document.querySelector("#start .st-tong")`, 8000, "시작 화면");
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

await check("1-13", "통독 첫 화면: 0/2 → 주간 요한복음 7일(3장·약 12분·1송이) 시작 → 카드 → 하나 더 → 세 번째는 막힘 → ◁", async () => {
  await send("Page.navigate", { url: APP_URL }); await until(`return !!document.querySelector("#start .st-tong")`, 8000, "시작 화면"); await ev(`localStorage.removeItem("tong:plans");return 1`);
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return document.querySelectorAll("#th.on .th-tile").length===7`, 9000, "타일 7개"); await sleep(600);
  ok((await text(".th-h")) === "현재 나의 통독0 / 2" && await visible(".th-none"), "맨 위가 '현재 나의 통독 0 / 2'가 아님");
  const sheet = () => ev(`return document.querySelector("#th .th-shade").classList.contains("on")`);
  await tap("[data-pid=john]"); ok(await sheet() && /3장.*약 12분.*약 18분.*1송이 \(7알\)/.test(await text(".th-calc")), "기간 창 계산이 다름: " + await text(".th-calc"));
  await back(); ok(!(await sheet()) && await visible("#th"), "◁가 기간 창만 닫지 않음");
  await tap("[data-pid=john]"); await tap(".th-start"); await sleep(500);
  ok(!(await sheet()) && (await text(".th-card")).includes("1회째 · 7회 중") && (await text(".th-card")).includes("요한복음 1~3장"), "시작했는데 카드가 없음: " + await text(".th-card"));
  ok(await ev(`return document.querySelector("[data-pid=john]").disabled`) && (await text("[data-pid=john]")).includes("진행 중") && (await text(".th-read")) === "바로 읽기", "진행 중인 타일이 d/t가 아님");
  await tap(".th-ended"); ok((await text(".th-flash")) === "아직 통독을 마친 적이 없어요", "끝낸 통독 안내가 다름: " + await text(".th-flash"));
  await tap("[data-pid=moses]"); await tap(".th-start"); await sleep(500); await tap("[data-pid=nt]");
  ok((await text(".th-h")).includes("2 / 2") && await ev(`return document.querySelector(".th-start").disabled`) && await visible(".th-why"), "두 개인데 세 번째가 안 막힘");
  await back(); await tap(".th-card .x-box"); ok((await text(".th-quit")).includes("정말로 통독을 포기하려 하시나요?"), "포기 물음이 안 뜸"); await tap(".th-quit .on"); ok((await text(".th-h")).includes("2 / 2"), "포기 안 해요인데 바뀜");
  await click(".th-card:nth-of-type(2) .th-read"); await until(`return document.querySelector("#main h1")?.textContent.includes("창세기 1장")`, 8000, "모세 → 창세기 1장");
  await click("#th-go"); ok(await visible("#th"), "‹가 첫 화면으로 안 감"); await back(); await sleep(1500);
  ok(await ev(`return !location.pathname.endsWith("tong.html")`), "첫 화면에서 ◁가 시작 화면으로 안 감");
  await send("Page.navigate", { url: APP_URL.replace("/?", "/tong.html?") }); await until(`return document.querySelectorAll("#th.on .th-card").length===2`, 9000, "카드 2개"); await tap(".th-card .x-box"); await tap(".th-quit .ask-row button:last-child"); ok((await text(".th-h")).includes("1 / 2") && !(await text(".th-cur")).includes("요한복음"), "정말로 포기했는데 카드가 남음");
});

// 결과
const bad = results.filter(r => !r[2]);
console.log(`\n${results.length}개 중 ${results.length - bad.length}개 통과` + (bad.length ? ` · 실패 ${bad.length}개(사진: tools/check-out)` : " · 모두 통과 🎉"));
ws.close(); chrome.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(bad.length ? 1 : 0);
