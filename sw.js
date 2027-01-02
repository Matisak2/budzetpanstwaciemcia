/* Budżet M&W – service worker: the app opens without internet, and an update never mixes old and new files.
   App files (SHELL): always the complete set of one version from this cache. A new version = a new CACHE name: the browser installs
   the new worker, which downloads the WHOLE set first (one failed file = the install fails and the old version simply stays);
   only then it takes over, and the page reloads itself (js/app.js, controllerchange). That is why CACHE must go up with every change
   (the robot checks it – tests/cache.mjs). Other own files: network first. Firebase SDK (versioned URLs) and fonts: cache first.
   Firestore/Auth traffic is never touched. */
const CACHE = 'budzet-mw-v140';
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const SHELL = ['./', './index.html', './style.css', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './js/app.js', './js/util.js', './js/data.js', './js/art.js', './js/logic.js', './js/charts.js', './js/cats.js', './js/guide.js', './js/help.js', './js/pay.js', './js/inv.js', './js/today.js', './js/report.js', './js/close.js',
  './js/core.js', './js/sheet.js', './js/actions.js', './js/salary.js', './js/savings.js', './js/debts.js', './js/analysis.js', './js/todayui.js', './js/facts.js', './js/usage.js', './js/advisor.js', './js/advisorui.js', './js/meters.js', './js/forecast.js', './js/shared.js'];
const SHELL_URLS = new Set(SHELL.map(u => new URL(u, self.location.href).pathname));
const SDK_FILES = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => SDK + f);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    await Promise.all(SDK_FILES.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* the files of this version: from the cache (the page itself is stored under ./index.html, so any start URL works);
   missing from the cache (e.g. it was cleared) – from the network */
async function shellFirst(req, key) {
  const c = await caches.open(CACHE);
  const hit = await c.match(key, { ignoreSearch: true }) || (key === './index.html' && await c.match('./'));
  return hit || networkFirst(req, key);
}

/* other same-origin files */
async function networkFirst(req, key) {
  const c = await caches.open(CACHE);
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const res = await fetch(req, { signal: ctl.signal, cache: 'no-cache' });
    clearTimeout(t);
    if (res.ok) await c.put(key, res.clone());
    return res;
  } catch (err) {
    return (await c.match(key, { ignoreSearch: true })) || (key === './index.html' && await c.match('./')) || Response.error();
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await c.put(req, res.clone());
  return res;
}

/* the demo (/demo/) uses the same js/ files: a demo page always takes them from the network, never from this cache –
   so an open demo never mixes its own new files with an older offline copy of the app */
async function demoPage(id) {
  if (!id) return false;
  const c = await self.clients.get(id);
  return !!c && new URL(c.url).pathname.includes('/demo/');
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && /\/demo(\/|$)/.test(url.pathname)) return; // the demo is never cached (it must not replace the real app offline)
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(shellFirst(req, './index.html'));
  } else if (url.origin === location.origin) {
    e.respondWith((async () => await demoPage(e.clientId) ? fetch(req) : SHELL_URLS.has(url.pathname) ? shellFirst(req, req) : networkFirst(req, req))());
  } else if (url.href.startsWith(SDK) || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req));
  }
});

/* 🔔 notifications sent by the automat (Web Push): show them, and a tap opens the app at the right place */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Budżet M&W', {
    body: d.body || '', icon: './icon-192.png', badge: './icon-192.png', tag: d.tag || 'mw', renotify: true, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if (c.url.startsWith(self.registration.scope) && !c.url.includes('/demo/')) { c.postMessage({ go: url }); return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
