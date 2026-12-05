// WORLDS FUNKIN' service worker, build 4. Network-first (always revalidates) with an offline fallback cache.
const BUILD = '4', CACHE = 'wf-' + BUILD, FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "audio.js?v=4", "art.js?v=4", "forest.js?v=4", "game.js?v=4", "art/manifest.json", "art/bf_down.png?v=4", "art/bf_idle.png?v=4", "art/bf_left.png?v=4", "art/bf_miss.png?v=4", "art/bf_right.png?v=4", "art/bf_taunt.png?v=4", "art/bf_up.png?v=4", "art/crowd_almond.png?v=4", "art/crowd_icecream.png?v=4", "art/crowd_party.png?v=4", "art/crowd_pool.png?v=4", "art/cut_after1.png?v=4", "art/cut_after2.png?v=4", "art/cut_after3_1.png?v=4", "art/cut_after3_2.png?v=4", "art/cut_end_1.png?v=4", "art/cut_end_2.png?v=4", "art/cut_intro_1.png?v=4", "art/cut_intro_2.png?v=4", "art/glubbb_idle.png?v=4", "art/icon_bf.png?v=4", "art/icon_bf_lose.png?v=4", "art/nightmare_idle.png?v=4", "art/speakers.png?v=4"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);   // drop every older build's cache
  await self.clients.claim();
  for (const c of await self.clients.matchAll({ type: 'window' })) { try { await c.navigate(c.url); } catch (e) {} }   // open tabs jump to the new build
})()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
