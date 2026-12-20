/* ============================================================
   v6 · Guarda en el celular lo pesado del mapa de calles:
   teselas (mapa-base/teselas), letras (mapa-base/fuentes) y MapLibre (lib/).
   La primera vez se descargan normal; desde la segunda salen del celular al instante.
   Nada más pasa por aquí: la página y los datos siempre se piden nuevos.
   Si se actualizan las teselas o MapLibre, cambiar VERSION para que se vuelvan a bajar.
   ============================================================ */
const VERSION = "mapa-base-20261122-maplibre-5.24.1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("mapa-base-") && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const pedido = e.request, u = new URL(pedido.url);
  if (pedido.method !== "GET" || u.origin !== location.origin || !/\/(mapa-base|lib)\//.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const guardado = await c.match(pedido, { ignoreSearch: true });
    if (guardado) return guardado;
    const r = await fetch(pedido);
    if (r.ok && r.status === 200) c.put(pedido, r.clone()).catch(() => {});
    return r;
  })());
});
