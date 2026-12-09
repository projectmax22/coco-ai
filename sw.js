const CACHE_NAME = "coco-ai-v1";
const ARQUIVOS_CACHE = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS_CACHE))
    );
});

self.addEventListener("fetch", (event) => {
    // Não guarda chamadas da API do Gemini no cache
    if (event.request.url.includes("generativelanguage.googleapis.com")) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then((respostaCache) => {
            return respostaCache || fetch(event.request);
        })
    );
});