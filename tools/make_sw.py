"""Rebuilds sw.js, art/manifest.json and the ?v= build number in index.html. Run before every publish:  python3 tools/make_sw.py 4
The build number changes the cache name, so every visitor's old offline copy is replaced; the new service worker takes over
immediately and reloads open tabs, so nobody keeps playing an old build."""
import os, re, sys, json
root = os.path.join(os.path.dirname(__file__), '..'); os.chdir(root)
v = sys.argv[1] if len(sys.argv) > 1 else '1'
files = sorted(f for f in os.listdir('art') if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')) and not f.startswith(('glubbb_sheet_v3', 'glubbb_sheet_v4', 'glubbb_sheet_v5', 'glubbb_colored_')))
json.dump(files, open('art/manifest.json', 'w'), indent=0)
h = open('index.html').read(); h = re.sub(r'(audio|art|forest|game)\.js\?v=\w+', lambda m: f'{m.group(1)}.js?v={v}', h); open('index.html', 'w').write(h)
a = open('art.js').read(); a = re.sub(r"const ART_VER = '\w+';", f"const ART_VER = '{v}';", a); open('art.js', 'w').write(a)
lst = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', f'audio.js?v={v}', f'art.js?v={v}', f'forest.js?v={v}', f'game.js?v={v}', 'art/manifest.json'] + [f'art/{f}?v={v}' for f in files] + [f'art/{f}?v={v}' for f in sorted(os.listdir('art')) if f.endswith('.xml') and not f.startswith(('glubbb_sheet_v3', 'glubbb_sheet_v4', 'glubbb_sheet_v5', 'glubbb_colored_'))]
open('sw.js', 'w').write(f"""// WORLDS FUNKIN' service worker, build {v}. Network-first (always revalidates) with an offline fallback cache.
const BUILD = '{v}', CACHE = 'wf-' + BUILD, FILES = {json.dumps(lst)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {{ cache: 'reload' }})).catch(() => {{}})))).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil((async () => {{
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);   // drop every older build's cache
  await self.clients.claim();
  // (open tabs reload themselves on 'controllerchange', see game.js. Never await client.navigate() here: fetches wait for activation to finish = deadlock)
}})()); }});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, {{ cache: 'no-cache' }}).then(r => {{ if (r.ok) {{ const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }} return r; }})
    .catch(() => caches.match(e.request).then(r => r || caches.match(e.request, {{ ignoreSearch: true }}))));
}});
""")
print('build', v, len(files), 'art files')
