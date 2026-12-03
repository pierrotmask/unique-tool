/* ツミコミ3D サービスワーカー（担当は /tsumikomi… のファイルだけ） */
const VERSION = '2026.12.03.2';
const CACHE = 'tsumikomi-' + VERSION;
const CORE = ['./tsumikomi.html', './tsumikomi-three.module.min.js', './tsumikomi.webmanifest', './tsumikomi-icon-192.png', './tsumikomi-icon-512.png', './tsumikomi-apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(new Request(u, {cache: 'reload'}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tsumikomi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const mine = url => url.origin === self.location.origin && /\/tsumikomi[^/]*$/.test(url.pathname);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (!mine(url)) return;
  const isHTML = req.mode === 'navigate' || url.pathname.endsWith('.html');
  if (isHTML) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const net = fetch(req, {cache: 'no-store'}).then(r => { if (r.ok && !url.searchParams.has('check')) cache.put(url.pathname, r.clone()); return r; });
      const timeout = new Promise(res => setTimeout(() => res(null), 4000));
      try {
        const r = await Promise.race([net, timeout]);
        if (r) return r;
      } catch (_) {}
      const hit = await cache.match(url.pathname) || await cache.match(req, {ignoreSearch: true});
      if (hit) return hit;
      return net;
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, {ignoreSearch: true});
    const net = fetch(req).then(r => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('', {status: 504});
  })());
});
