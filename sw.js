/* 2026-11-23「加到主畫面」App 用的小幫手（Service Worker）
   - 只處理本站的 GET 請求，一律「先上網拿最新的」，拿不到（離線）才用上次存的。
   - 所以改網站後客人打開 App 一定是最新版，不會卡在舊畫面。
   - Firebase、CDN 等外部請求完全不碰。 */
const CACHE = 'project-cd-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // 打開頁面時一律跟伺服器確認有沒有新版（沒改只回一個很小的「沒變」），避免手機一直拿到舊頁面
    // redirect: 'manual'：網址少了結尾斜線時伺服器會轉址，要交給瀏覽器自己轉，不然整頁打不開
    const live = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }) : fetch(req);
    event.respondWith(
        live
            .then((res) => {
                if (res.ok && res.type === 'basic') {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put(req, copy));
                }
                return res;
            })
            .catch(() =>
                caches.match(req).then((hit) =>
                    hit || (req.mode === 'navigate' ? caches.match('./') : Response.error())
                )
            )
    );
});
