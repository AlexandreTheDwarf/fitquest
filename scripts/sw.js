const CACHE = "fitquest-shell-__REVISION__"
const FILES = __FILES__
const base = self.registration.scope
const index = new URL("index.html", base).href

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(FILES.map((path) => new Request(new URL(path, base), { cache: "reload" }))),
      ),
  )
})
// Vérifier les fichiers de cette version uniquement. Une éventuelle réparation
// passe par une nouvelle installation atomique, jamais un mélange de versions.
async function checkCache(port) {
  try {
    const cache = await caches.open(CACHE)
    const entries = new Set((await cache.keys()).map((req) => req.url))
    port.postMessage(FILES.every((path) => entries.has(new URL(path, base).href)))
  } catch {
    port.postMessage(false)
  }
}
self.addEventListener("message", (event) => {
  if (event.data === "CHECK_CACHE" && event.ports[0]) event.waitUntil(checkCache(event.ports[0]))
  if (event.data === "INSTALL_UPDATE") event.waitUntil(self.skipWaiting())
})
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("fitquest-shell-") && key !== CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET" || !req.url.startsWith(base)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const cached = await cache.match(req.mode === "navigate" ? index : req, { ignoreVary: true })
      return cached || fetch(req)
    })(),
  )
})
self.addEventListener("notificationclick", (event) => {
  if (event.notification.tag !== "fitquest-walk") return
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window" })
      const app = windows.find((client) => client.url.startsWith(base))
      if (app) return app.focus()
      return self.clients.openWindow(base)
    })(),
  )
})
