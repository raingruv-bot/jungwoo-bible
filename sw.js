const CACHE_NAME = "jeongwoo-bible-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./card-ribbon.webp?v=2",   // 카드 제목 리본(작아서 미리 저장). 그림을 바꾸면 v 숫자를 올려요(index.html 두 곳도 같이)
  // 화면 모양(CSS) 파일 — 인터넷 없이도 열리게 미리 저장(2026-12-18). v 숫자 = APP_VERSION(tools/bump_version.py가 같이 올려요)
  "./css/base.css?v=2026121478",
  "./css/read.css?v=2026121478",
  "./css/notes.css?v=2026121478",
  "./css/marks.css?v=2026121478",
  "./css/books.css?v=2026121478",
  "./css/search.css?v=2026121478",
  "./css/settings.css?v=2026121478",
  "./css/cards.css?v=2026121478"
];
const APP_URL = new URL("./index.html", self.registration.scope).href;

// 성경 본문(한글 4.5MB·영어 3.9MB)도 처음 설치할 때 미리 저장해요 → 인터넷 없이도 두 언어 다 보임(2026-12-17)
// 카드 그림 66장(모두 88MB)은 너무 커서 미리 저장하지 않아요. 한 번 본 그림만 아래 cacheFirst가 보관해요
const BIBLE_DATA = ["./ko.json", "./en.json"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL).then(() =>
        // 이미 저장된 건 건너뛰고, 실패해도 설치는 계속(다음에 열 때 다시 저장돼요)
        Promise.allSettled(BIBLE_DATA.map(url => cache.match(url).then(hit => hit || cache.add(url))))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("jeongwoo-bible-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function saveResponse(request, response) {
  if (!response.ok) return response;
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
    return await saveResponse(request, await fetch(request));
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
  event.respondWith(request.mode === "navigate" ? networkFirst(request) : cacheFirst(request));
});
