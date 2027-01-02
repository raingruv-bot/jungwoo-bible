// 테스트 앱(주소 /jungwoo-bible-test/ 또는 byeol-bible-test.….workers.dev)은 저장 이름을 따로 써요 → 진짜 앱과 서로 지우지 않아요(2026-12-18)
const CACHE_PREFIX = self.location.pathname.startsWith("/jungwoo-bible-test/") || /(^|-)byeol-bible-test\./.test(self.location.hostname) ? "jwb-test-" : "jeongwoo-bible-";
const CACHE_NAME = CACHE_PREFIX + "v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./card-ribbon.webp?v=3",   // 카드 제목 리본(작아서 미리 저장). 그림을 바꾸면 v 숫자를 올려요(css/cards.css·js/cards.js 두 곳도 같이)
  // 화면 모양(CSS) 파일 — 인터넷 없이도 열리게 미리 저장(2026-12-18). v 숫자 = APP_VERSION(tools/bump_version.py가 같이 올려요)
  "./css/base.css?v=2026121790",
  "./css/read.css?v=2026121790",
  "./css/notes.css?v=2026121790",
  "./css/marks.css?v=2026121790",
  "./css/books.css?v=2026121790",
  "./css/search.css?v=2026121790",
  "./css/settings.css?v=2026121790",
  "./css/cards.css?v=2026121790",
  "./css/orb.css?v=2026121790",
  "./css/setpanel.css?v=2026121790",
  "./tong/css/home.css?v=2026121790",
  "./css/recite.css?v=2026121790",
  "./css/first.css?v=2026121790",
  "./css/guide.css?v=2026121790",
  "./img/recite/sky.webp?v=1",   // 암송 하늘 바탕(js/recite.js와 같은 번호)
  "./img/oneul/oneul.webp?v=1",   // 오늘이(js/guide.js ONEUL_SRC와 같은 번호)
  "./img/today/night-sky.webp?v=1",   // 첫 화면 밤하늘(css/first.css와 같은 번호)
  "./img/app-icon.webp?v=1",   // 첫 인사 왼쪽 위 앱 아이콘(js/first.js와 같은 번호)
  "./img/orb-glass.webp?v=1",   // 진행 구슬 유리덮개(js/orb.js와 같은 번호)
  // 성경 장·절 수(작은 파일). 본문을 받기 전에도 장 넘기기·책 고르기를 해요(2026-12-18)
  "./data/bible/counts.js?v=2026121790",
  // 앱 코드(js) 파일 — 기능별로 나뉘어 있어요(2026-12-18). index.html의 목록과 같게
  "./js/versions.js?v=2026121790",
  "./js/core.js?v=2026121790",
  "./js/saved.js?v=2026121790",
  "./js/voice.js?v=2026121790",
  "./js/voice-worker.js?v=2026121790",
  "./js/read.js?v=2026121790",
  "./js/marks.js?v=2026121790",
  "./js/books.js?v=2026121790",
  "./js/search.js?v=2026121790",
  "./js/notes.js?v=2026121790",
  "./js/cards.js?v=2026121790",
  "./img/card-dove.webp?v=1", "./img/scroll.webp?v=2",
  "./js/readauto.js?v=2026121790",
  "./js/settings.js?v=2026121790",
  "./js/orb.js?v=2026121790",
  "./js/setpanel.js?v=2026121790",
  "./js/nav.js?v=2026121790",
  "./js/backup.js?v=2026121790",
  "./js/voice-follow.js?v=2026121790",
  "./js/tiles.js?v=2026121790",
  "./js/guide.js?v=2026121790",
  "./js/recite.js?v=2026121790",
  "./js/grape.js?v=2026121790",
  "./js/programs.js?v=2026121790",
  "./js/lunar.js?v=2026121790",
  "./js/first.js?v=2026121790",
  "./js/login.js?v=2026121790",
  "./js/sched.js?v=2026121790",
  "./js/top.js?v=2026121790",
  "./js/main.js?v=2026121790"
];
const APP_URL = new URL("./index.html", self.registration.scope).href;

// 성경 본문은 개역한글(4.4MB)만 처음 설치할 때 뒤에서 미리 저장해요(2026-12-30 제이쌤: 다른 역본은 설정에서 고를 때 js/versions.js가 받아 따로 저장)
// 2026-12-18부터 책 한 권씩 파일이 나뉘어 있어요: data/bible/ko/01.json(창세기) … 66.json(요한계시록), 다른 역본도 같아요.
// 앱은 지금 읽는 책만 먼저 받아서 빨리 열리고, 나머지 책은 여기서 천천히 모아 둬요
// 카드 그림 66장(모두 88MB)은 너무 커서 미리 저장하지 않아요. 한 번 본 그림만 아래 cacheFirst가 보관해요
const BIBLE_DATA = ["ko"].flatMap(lang =>
  Array.from({ length: 66 }, (_, b) => `./data/bible/${lang}/${String(b + 1).padStart(2, "0")}.json`));

// 저장해도 되는 답인가(2026-12-29): 로그인 기간이 끝나면 서버가 로그인 화면으로 돌려보내는데, 그 화면을 앱 파일 자리에 저장하면 앱이 망가져요
// → 돌려보낸 답(redirected·opaqueredirect), 다른 사이트의 답, 글·그림 자리에 온 웹페이지(html)는 저장 안 함
function canSave(request, response) {
  if (!response.ok || response.redirected || response.type !== "basic") return false;
  const path = new URL(request.url || request, self.location.href).pathname;
  return path.endsWith("/") || path.endsWith(".html") || !/text\/html/i.test(response.headers.get("content-type") || "");
}
async function addSafe(cache, url) {
  const response = await fetch(url);
  if (!canSave(url, response)) throw new TypeError("저장하지 않음: " + url);
  await cache.put(url, response);
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(APP_SHELL.map(url => addSafe(cache, url))).then(() =>
        // 이미 저장된 건 건너뛰고, 실패해도 설치는 계속(다음에 열 때 다시 저장돼요)
        Promise.allSettled(BIBLE_DATA.map(url => cache.match(url).then(hit => hit || addSafe(cache, url))))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      // 예전 통째 본문 파일(ko.json·en.json, 8MB)은 이제 안 써요 → 폰 저장 공간에서 지워요(2026-12-18)
      .then(() => caches.open(CACHE_NAME))
      .then(cache => Promise.all(["./ko.json", "./en.json"].map(url => cache.delete(url))))
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});

async function saveResponse(request, response) {
  if (!canSave(request, response)) return response;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  } catch (error) {
    console.error("Offline cache write failed:", error);
  }
  return response;
}

async function networkFirst(request) {
  try {
    const response = await saveResponse(request, await fetch(request));
    // 주소가 닫혔거나(404) 서버가 고장 나면(5xx) 저장해 둔 앱으로 — 앱을 옮긴 뒤 옛 주소에서도 '내 기록 내보내기'를 할 수 있게(2026-12-29)
    if (response.status === 404 || response.status >= 500)
      return (await caches.match(request)) || (await caches.match(APP_URL)) || response;
    return response;
  } catch {
    return (await caches.match(request)) ||
      (await caches.match(APP_URL)) ||
      Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    return await saveResponse(request, await fetch(request));
  } catch {
    // 인터넷이 끊겼거나 없는 파일이면 오류를 남기지 않고 조용히 넘어가요
    return Response.error();
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // 버전 확인 파일은 보관하지 않고 항상 서버에서 새로 확인해요
  if (url.pathname.endsWith("/version.json")) return;
  // PC에서만 쓰는 역본(개역개정·새번역)은 보관하지 않아요(2026-12-30)
  if (url.pathname.includes("/pc-only/")) return;
  // 다른 역본은 js/versions.js가 받아 둔 것(bible-text-v1)을 먼저, 없으면 받기만 하고 여기서는 저장 안 함(두 번 저장되지 않게)
  if (/\/data\/bible\/(?!ko\/)[a-z]+\//.test(url.pathname)) {
    event.respondWith(caches.match(request).then(hit => hit || fetch(request)).catch(() => Response.error()));
    return;
  }
  event.respondWith(request.mode === "navigate" ? networkFirst(request) : cacheFirst(request));
});
