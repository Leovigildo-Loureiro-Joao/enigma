const CACHE_NAME = 'enigma-shell-v2'
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/Enigmas%20de%20Natal_%20Detetive%20Nevado.svg',
  '/pwa-192.svg',
  '/pwa-512.svg',
  ...JSON.parse('/*__PRECACHE_ASSETS__*/'),
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith('enigma-shell-') && cacheName !== CACHE_NAME,
          )
          .map((cacheName) => caches.delete(cacheName)),
      ),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            await caches.open(CACHE_NAME).then((cache) =>
              cache.put('/', response.clone()),
            )
          }
          return response
        })
        .catch(() => caches.match('/', { ignoreVary: true })),
    )
    return
  }

  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (cachedResponse) =>
        cachedResponse ||
        fetch(request).then(async (response) => {
          if (response.ok) {
            await caches.open(CACHE_NAME).then((cache) =>
              cache.put(request, response.clone()),
            )
          }
          return response
        }),
    ),
  )
})