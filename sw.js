// Offline shell: network first, cached copy when there is no connection. GitHub API calls are never cached.
const C = 'app-v2', SHELL = ['./', 'app.js?v=2', 'store.js?v=2', 'style.css?v=2', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith('app-')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: !font });
    if (font && hit) return hit;
    try {
      const r = await fetch(e.request, { ...(!font && { cache: 'no-cache' }), ...(hit && { signal: AbortSignal.timeout(4000) }) });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (x) { if (hit) return hit; throw x; }
  })());
});
