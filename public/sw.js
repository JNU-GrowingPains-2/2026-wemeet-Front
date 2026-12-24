// 하루동화 서비스 워커. 앱처럼 설치되게 하고, 연결이 끊겨도 화면 틀은 뜨게 한다.
// - 화면(HTML)은 항상 네트워크를 먼저 본다. 새로 배포하면 바로 새 화면이 뜬다.
// - /assets/ 의 파일은 이름에 해시가 붙어 바뀌지 않으므로 한 번 받은 것을 다시 쓴다.
// - API·사진·음성(다른 주소)은 손대지 않는다. 아이 정보와 녹음은 기기 캐시에 남기지 않는다.
const CACHE = "harudonghwa-v1";
const SHELL = ["/", "/offline.html", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(async () => (await caches.match("/")) ?? (await caches.match("/offline.html"))),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              void caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
