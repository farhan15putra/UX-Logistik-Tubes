const CACHE = 'nexgistic-shell-v3'
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const response = await fetch('/index.html', { cache: 'reload' })
    if (!response.ok) throw new Error('App shell unavailable')
    const html = await response.text()
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^" ]+)"/g)].map((match) => match[1])
    await cache.addAll([...new Set(['/index.html', '/assets/nexgistic-logo.png', '/assets/nexgistic-emblem.png', '/assets/nexgistic-truck.webp', ...assets])])
  })())
})
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('nexgistic-shell-') && key !== CACHE) await caches.delete(key)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/index.html')))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cached = await caches.match(event.request)
      if (cached) return cached
      const response = await fetch(event.request)
      if (response.ok) { const cache = await caches.open(CACHE); await cache.put(event.request, response.clone()) }
      return response
    })())
  }
})
