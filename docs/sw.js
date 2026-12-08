/* Offline shell for Mainichi. CACHE is stamped by build.sh, so a rebuild retires the old one. */
const CACHE = "mainichi-20261208163509";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg",
              "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
/* How long the page waits for the network before opening the copy it already has. */
const FRESH_MS = 3000;

/* `reload` skips the browser's own HTTP cache, which GitHub Pages lets keep a copy for
   ten minutes: without it a new cache could be filled with the previous build. */
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* The page itself is network first. The whole app is inline in index.html, so this one
   request decides which version opens. It used to be cache first like everything else:
   a launch after a deploy opened the copy from the last visit and only refreshed that
   copy in the background, so every update showed up on the second launch, not the
   first. Now the network is asked first, with `no-cache` so the browser revalidates
   rather than reusing its ten-minute copy. The cache is still what opens on a train
   with no signal: straight away when offline, or after FRESH_MS without an answer. */
function pageFirst(req) {
  const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(r => {
    if (!r || !r.ok) return null;
    /* Cloned now, before the page starts reading the body: a clone taken later, inside
       the cache callback, fails silently and the offline copy never updates. */
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put("./index.html", copy));
    /* A navigation may not be answered with a redirected response; copy it if it was. */
    return r.redirected
      ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers })
      : r;
  }).catch(() => null);
  const saved = () => caches.match("./index.html").then(hit => hit || caches.match("./"));
  const late = new Promise(done => setTimeout(() => done(null), FRESH_MS));
  return Promise.race([net, late]).then(r => r || saved().then(hit => hit || net))
    .then(r => r || Response.error());
}

/* Everything else is cache first: the icons and fonts never change between visits.
   Anything fetched successfully is kept, which picks up the Google Fonts files on the
   first run. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(pageFirst(e.request));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit => {
      if (hit) {
        if (url.origin === location.origin) {
          fetch(e.request).then(r => {
            if (r && r.ok) caches.open(CACHE).then(c => c.put(e.request, r));
          }).catch(() => {});
        }
        return hit;
      }
      return fetch(e.request).then(r => {
        if (r && (r.ok || r.type === "opaque")) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
