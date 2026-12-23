// FinData Terminal v20.0 全市场85+基金超市与自由组合旗舰版离线缓存 Service Worker
const CACHE_NAME = 'findata-terminal-v20-fund-supermarket-cache';
const CORE_ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. 带构建内容哈希的 /assets/* 静态资源：Cache-First 极速秒开（断网 0ms 加载）
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.status === 200 && resp.type === 'basic') {
            const cloned = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, cloned));
          }
          return resp;
        });
      })
    );
    return;
  }

  // 2. HTML 导航与入口资源：Network-First（有网强制校验拿到最新上线版，断网秒回退本地缓存）
  event.respondWith(
    fetch(req, { cache: req.mode === 'navigate' ? 'no-cache' : 'default' })
      .then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const cloned = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, cloned));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
