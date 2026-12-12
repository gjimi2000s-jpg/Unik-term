'use strict';

const cacheName = 'unik-term-kuleta-v1';
const scope = new URL(self.registration.scope);
const index = new URL('index.html', scope);
const icon = new URL('ikona.png', scope);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([index,icon].map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

async function loadApp(request) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(request, {cache:'no-cache', signal:controller.signal});
    if (response.ok && !response.redirected) {
      try {
        const cache = await caches.open(cacheName);
        await cache.put(index, response.clone());
      } catch (error) {
        console.warn('Nuk u përditësua kopja për përdorim pa internet.', error);
      }
      return response;
    }
    if (response.status < 500) return response;
  } catch {
    // Use the saved page when the network is unavailable.
  } finally {
    clearTimeout(timeout);
  }

  const cached = await caches.match(index, {cacheName});
  return cached || new Response('Hape Kuletën me internet për ta përgatitur për përdorim pa internet.', {
    status:503,
    headers:{'Content-Type':'text/plain; charset=utf-8'}
  });
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.url === icon.href) {
    event.respondWith(caches.match(icon,{cacheName}).then(cached => cached || fetch(event.request)));
    return;
  }
  if (event.request.mode !== 'navigate') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || (url.pathname !== scope.pathname && url.pathname !== index.pathname)) return;
  event.respondWith(loadApp(event.request));
});
