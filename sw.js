const CACHE_NAME = "cican-arrive-v53";
const APP_FILES = ["./", "./index.html", "./styles.css", "./cican-character-system.css", "./cican-character-system.js", "./cican-ai-engine.js", "./cican-ai-chat.js", "./cican-ai-chat.css", "./data/knowledge-base.json", "./assets/characters/arrival-man.svg", "./assets/characters/arrival-woman.svg", "./assets/characters/garda-guide.svg", "./assets/characters/council-guide.svg", "./assets/characters/work-money-guide.svg", "./assets/characters/health-family-guide.svg", "./assets/characters/rights-justice-guide.svg", "./app.js", "./i18n.js", "./manifest.webmanifest", "./icon.svg", "./assets/characters-hd.png", "./assets/cican.jpg", "./privacy.html", "./sources.html", "./robots.txt", "./sitemap.xml"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    if (new URL(event.request.url).origin === self.location.origin) caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match("./index.html"))));
});