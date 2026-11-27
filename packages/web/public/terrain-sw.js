const CACHE = "somankidy-terrain-v1";
const SHELL = "/recensement";
const localAsset = (url) => url.origin === self.location.origin && (
  /^\/(assets|src\/web|src\/shared|node_modules|@fs|@id)\//.test(url.pathname) ||
  /^\/(?:@vite\/client|@react-refresh|favicon\.ico|runable\.js)$/.test(url.pathname)
);

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("somankidy-terrain-") && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener("message", (event) => {
  if (event.data?.kind !== "PREPARE_TERRAIN" || !event.ports[0]) return;
  const port = event.ports[0];
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const assets = [...new Set(event.data.assets)].filter((item) => localAsset(new URL(item, self.location.origin)));
      const shell = await fetch(SHELL, { credentials: "omit", cache: "reload" });
      if (!shell.ok || !shell.headers.get("content-type")?.includes("text/html")) throw new Error("shell");
      const html = await shell.clone().text();
      for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
        const url = new URL(match[1], self.location.origin);
        if (localAsset(url) && !assets.includes(url.href)) assets.push(url.href);
      }
      await Promise.all(assets.map(async (asset) => {
        const response = await fetch(asset, { credentials: "omit" });
        if (!response.ok) throw new Error("asset");
        await cache.put(asset, response);
      }));
      await cache.put(SHELL, shell);
      port.postMessage({ ready: true });
    } catch {
      port.postMessage({ ready: false });
    }
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === SHELL) {
    event.respondWith((async () => {
      try { const r = await fetch(request); if (r.ok) return r; } catch { /* offline */ }
      return (await caches.open(CACHE)).match(SHELL).then((r) => r ?? Response.error());
    })());
  } else if (localAsset(url) && ["script", "style", "image", "font"].includes(request.destination)) {
    event.respondWith((async () => {
      try { const r = await fetch(request); if (r.ok) return r; } catch { /* offline */ }
      return (await caches.open(CACHE)).match(request).then((r) => r ?? Response.error());
    })());
  }
});
