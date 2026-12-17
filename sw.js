/************************************************************
 * Service Worker：讓記分板可以安裝成 App，離線時仍看得到上次的資料
 *
 * - 網頁與 data/scores.json：先連網拿最新的，連不上或太慢才用快取，
 *   所以平常改 index.html 或更新資料都不用動這個檔案
 * - 圖示 / manifest：先用快取，同時在背景更新
 * - Chart.js / Google Fonts：網址固定，有快取就直接用
 *
 * 改了快取規則才需要把 VERSION 加 1；升級 Chart.js 時 CHART_URL 要跟 index.html 一起改。
 ************************************************************/
const VERSION = 1;

// der46.github.io 底下的其他專案共用同一份 Cache Storage，用前綴區分，清理時只刪自己的
const CACHE_PREFIX = "cm-master-board-";
const CACHE = `${CACHE_PREFIX}v${VERSION}`;

const NETWORK_TIMEOUT = 4000;

const SCOPE = self.registration.scope;
const SHELL_URL = SCOPE;
const DATA_URL = new URL("data/scores.json", SCOPE).href;
const CHART_URL = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js";
const ASSETS = ["manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"]
    .map(path => new URL(path, SCOPE).href);

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);

        await cache.addAll([SHELL_URL, DATA_URL]);

        // 這些抓不到也不影響安裝，之後用到時會再補
        await Promise.allSettled([CHART_URL, ...ASSETS].map(url => cache.add(url)));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();

        await Promise.all(keys
            .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
            .map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

async function fetchAndCache(request, key) {
    const response = await fetch(request);

    if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(key, response.clone());
    }

    return response;
}

// 加上標記，讓網頁知道這是快取裡的舊資料
function markAsCached(response) {
    const headers = new Headers(response.headers);
    headers.set("X-From-Cache", "1");

    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function networkFirst(event, key) {
    const network = fetchAndCache(event.request, key);

    // 逾時改用快取後，仍讓下載在背景跑完，下次開啟就是新的
    event.waitUntil(network.catch(() => {}));

    const cached = await (await caches.open(CACHE)).match(key);
    if (!cached) return network;

    let timer;
    const timeout = new Promise(resolve => {
        timer = setTimeout(resolve, NETWORK_TIMEOUT);
    });

    try {
        const response = await Promise.race([network, timeout]);
        if (response && response.status < 500) return response;
    } catch {
        // 離線：改用下面的快取
    } finally {
        clearTimeout(timer);
    }

    return markAsCached(cached);
}

async function cacheFirst(request) {
    const cached = await (await caches.open(CACHE)).match(request.url);
    return cached || fetchAndCache(request, request.url);
}

async function staleWhileRevalidate(event) {
    const { request } = event;
    const cached = await (await caches.open(CACHE)).match(request.url);
    const network = fetchAndCache(request, request.url);

    if (!cached) return network;

    event.waitUntil(network.catch(() => {}));
    return cached;
}

self.addEventListener("fetch", event => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    const page = url.origin + url.pathname;

    if (request.mode === "navigate") {
        // 篩選條件都在 ?query 裡，同一份網頁共用一份快取
        if (page === SHELL_URL || page === `${SCOPE}index.html`) {
            event.respondWith(networkFirst(event, SHELL_URL));
        }
        return;
    }

    if (page === DATA_URL) {
        event.respondWith(networkFirst(event, DATA_URL));
    } else if (url.hostname === "cdn.jsdelivr.net" || url.hostname === "fonts.gstatic.com") {
        event.respondWith(cacheFirst(request));
    } else if (ASSETS.includes(page) || url.hostname === "fonts.googleapis.com") {
        event.respondWith(staleWhileRevalidate(event));
    }
});
