/* CJS Photography service worker: works offline and keeps content fresh.
   Bump VERSION whenever you want every visitor's cached copy replaced. */
const VERSION = 'v1';
const SHELL = 'cjs-shell-' + VERSION, RUNTIME = 'cjs-runtime-' + VERSION, MAX_RUNTIME = 150;
const PRECACHE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'images/icons/icon-192.png', 'images/icons/icon-512.png'];
const DATA_HOSTS = ['docs.google.com', 'script.google.com', 'script.googleusercontent.com', 'www.googleapis.com'];
const ASSET_HOSTS = ['lh3.googleusercontent.com', 'drive.google.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== RUNTIME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const cacheable = r => r && (r.ok || r.type === 'opaque');
async function put(name, req, res) {
  const c = await caches.open(name);
  await c.put(req, res);
  if (name === RUNTIME) { const ks = await c.keys(); if (ks.length > MAX_RUNTIME) await c.delete(ks[0]); }
}
// Network first, fall back to the saved copy (pages, Sheet data)
const networkFirst = (req, name, fallback) => fetch(req).then(res => { if (cacheable(res)) put(name, req, res.clone()); return res; })
  .catch(() => caches.match(req).then(r => r || (fallback && caches.match(fallback))));
// Saved copy first, refresh in the background (photos, fonts)
const staleWhileRevalidate = req => caches.match(req).then(hit => {
  const net = fetch(req).then(res => { if (cacheable(res)) put(RUNTIME, req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
});

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') return e.respondWith(networkFirst(req, SHELL, new URL('index.html', self.registration.scope).href));
  if (url.origin === location.origin) return e.respondWith(networkFirst(req, SHELL));
  if (DATA_HOSTS.includes(url.hostname)) return e.respondWith(networkFirst(req, RUNTIME));
  if (ASSET_HOSTS.includes(url.hostname)) return e.respondWith(staleWhileRevalidate(req));
});
