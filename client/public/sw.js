// Lets NutriMetric open without a connection, by keeping its files and the last answers from the server on the device.
// Not in the page inside Claude (npm run build:claude).
const APP = 'nutrimetric-app';
const ANSWERS = 'nutrimetric-answers'; // src/api/client.js deletes this when someone logs in or out
const PATIENCE = 4000; // With a weak signal, show the saved copy after this many milliseconds.
let patience = PATIENCE;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const page = await fetch('/');
      const html = await page.clone().text();
      const cache = await caches.open(APP);
      await cache.put('/', page);
      await cache.addAll([...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(([, path]) => path));
    })()
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const isPage = (res) => Boolean(res.headers.get('Content-Type')?.includes('text/html'));

/** The newest answer if it comes in time, or else the saved one, marked with X-Saved. */
async function freshOrSaved(event, name, key, worthKeeping = () => true) {
  const cache = await caches.open(name);
  const saved = await cache.match(key, { ignoreVary: true });
  const fresh = fetch(event.request).then(async (res) => {
    patience = PATIENCE;
    if ((res.ok || res.type === 'opaque') && worthKeeping(res)) await cache.put(key, res.clone());
    return res;
  });
  event.waitUntil(fresh.catch(() => {}));
  if (!saved) return fresh;
  const answers = [fresh.catch(() => null)];
  // Just after a change (src/api/client.js), a slow answer is still better than one from before it.
  if (event.request.cache !== 'reload') answers.push(new Promise((resolve) => setTimeout(resolve, patience)));
  const res = await Promise.race(answers);
  if (!res) patience = 300; // The signal is bad, so don't wait as long for the next ones.
  if (res || saved.type === 'opaque') return res ?? saved;
  return new Response(saved.body, { headers: [...saved.headers, ['X-Saved', '1']] });
}

/** For files whose name changes whenever they do. */
// shortcut: files of old versions stay, about 0.3 MB per update. Clear them out here if updates become frequent.
async function savedOrFresh(request) {
  const cache = await caches.open(APP);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  const res = await fetch(request);
  if (res.ok && !isPage(res)) await cache.put(request, res.clone()); // A file that is gone is answered with the page.
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, hostname, pathname } = new URL(request.url);
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') event.respondWith(freshOrSaved(event, APP, '/', isPage));
  else if (hostname === 'fonts.gstatic.com' || (origin === location.origin && pathname.startsWith('/assets/'))) {
    event.respondWith(savedOrFresh(request));
  } else if (origin === location.origin && pathname.startsWith('/api/')) event.respondWith(freshOrSaved(event, ANSWERS, request.url));
  else if (origin === location.origin || hostname === 'fonts.googleapis.com') event.respondWith(freshOrSaved(event, APP, request.url));
});

// Sent on the morning of a shopping day, without any text (server/src/services/push.js).
self.addEventListener('push', (event) =>
  event.waitUntil(self.registration.showNotification('Shopping day', { body: 'Tap to see what to buy.', icon: '/icon-192.png', tag: 'shopping' }))
);

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/grocery'));
});
