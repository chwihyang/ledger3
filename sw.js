const V = "lg3-enc-v16", FOG = "fog-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./config.js", "./fbshell.js", "./firebase-app-compat.js", "./firebase-auth-compat.js", "./firebase-firestore-compat.js", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
// 설치할 때는 브라우저 캐시를 건너뛰고 새 파일을 받는다
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== FOG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  const own = u.origin === location.origin, cdn = u.hostname === "cdn.jsdelivr.net";
  if (!own && !cdn) return;
  const root = new URL("./", location).pathname;
  // 게임모드 파일(game/)은 따로 보관: 그림은 한 번 받으면 계속 쓰고, 코드는 인터넷이 되면 새로 받는다
  if (own && u.pathname.startsWith(root + "game/")) {
    const pic = /\.(png|woff2)$/.test(u.pathname);
    e.respondWith(caches.open(FOG).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      if (pic && hit) return hit;
      return fetch(r, { cache: pic ? "default" : "no-store" }).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit || Response.error());
    }));
    return;
  }
  const page = own && (u.pathname === root || u.pathname === root + "index.html");
  // 앱 화면(index.html)은 인터넷이 되면 항상 새로 받고, 안 되면 저장해 둔 것을 쓴다
  if (page) { e.respondWith(fetch(r, { cache: "no-store" }).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put("./index.html", cp)); } return res; }).catch(() => caches.match("./index.html"))); return; }
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(r, { ignoreSearch: own });
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
