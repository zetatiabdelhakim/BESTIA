// Keeps the whole game on the device. The network answers first when it exists, so a new version arrives at once.
// Only the recordings come from the device first: they are large. Give CACHE a new number when they change.
const CACHE = "bestia-10";
const FILES = [
  "./", "index.html", "style.css", "app.js", "game.js", "duels.js", "figures.js", "touch.js", "sound.js",
  "data/en.json", "data/fr.json", "data/ar.json", "manifest.webmanifest", "icon.svg",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "fonts/philosopher-700.woff2", "fonts/philosopher-700-ext.woff2", "fonts/ysabeau.woff2", "fonts/ysabeau-ext.woff2", "fonts/el-messiri-arabic.woff2",
  "voice/en.json", "voice/en.bin", "voice/fr.json", "voice/fr.bin", "voice/ar.json", "voice/ar.bin",
];

addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => skipWaiting())));
addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
  await clients.claim();
})()));

addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(event.request.url.includes("/voice/") ? kept(event.request) : fresh(event.request));
});
async function fresh(request) {
  const cache = await caches.open(CACHE);
  try {
    const answer = await fetch(request, { signal: AbortSignal.timeout(3000) });
    if (answer.ok) cache.put(request, answer.clone());
    return answer;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? Response.error();
  }
}
async function kept(request) {
  const cache = await caches.open(CACHE), mine = await cache.match(request);
  if (mine) return mine;
  const answer = await fetch(request);
  if (answer.ok) cache.put(request, answer.clone());
  return answer;
}
