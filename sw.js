// WORLDS FUNKIN' service worker, build 9. Network-first (always revalidates) with an offline fallback cache.
const BUILD = '9', CACHE = 'wf-' + BUILD, FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "audio.js?v=9", "art.js?v=9", "forest.js?v=9", "game.js?v=9", "art/manifest.json", "art/bf_down.png?v=9", "art/bf_idle.png?v=9", "art/bf_left.png?v=9", "art/bf_miss.png?v=9", "art/bf_right.png?v=9", "art/bf_taunt.png?v=9", "art/bf_up.png?v=9", "art/crowd_almond.png?v=9", "art/crowd_icecream.png?v=9", "art/crowd_party.png?v=9", "art/crowd_pool.png?v=9", "art/cut_after1.png?v=9", "art/cut_after2.png?v=9", "art/cut_after3_1.png?v=9", "art/cut_after3_2.png?v=9", "art/cut_end_1.png?v=9", "art/cut_end_2.png?v=9", "art/cut_intro_1.png?v=9", "art/cut_intro_2.png?v=9", "art/glubbb_idle.png?v=9", "art/glubbb_idle_v2.png?v=9", "art/glubbb_sheet_v4.webp?v=9", "art/icon_bf.png?v=9", "art/icon_bf_lose.png?v=9", "art/icon_glubbb.png?v=9", "art/icon_glubbb_lose.png?v=9", "art/icon_glubbb_lose_v2.png?v=9", "art/icon_glubbb_lose_v3.png?v=9", "art/icon_glubbb_lose_v4.png?v=9", "art/icon_glubbb_v2.png?v=9", "art/icon_glubbb_v3.png?v=9", "art/icon_glubbb_v4.png?v=9", "art/nightmare_idle.png?v=9", "art/speakers.png?v=9", "art/glubbb_sheet_v4.xml?v=9"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);   // drop every older build's cache
  await self.clients.claim();
  // (open tabs reload themselves on 'controllerchange', see game.js. Never await client.navigate() here: fetches wait for activation to finish = deadlock)
})()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
