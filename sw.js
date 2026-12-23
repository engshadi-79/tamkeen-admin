/* عامل الخدمة: يخزّن ملفات الأداة نفسها حتى تفتح بسرعة وعند ضعف الإنترنت.
   البيانات لا تُخزَّن هنا؛ فهي في المتصفح وفي خادم المركز. */
const CACHE = "tamkeen-shell-v313";
const SHELL = [
  "./",
  "./index.html",
  "./styles/theme.css",
  "./styles/fonts.css",
  "./fonts/MaterialSymbolsOutlined.woff2",
  "./styles/executive.css",
  "./styles/center.css",
  "./styles/center-clean.css",
  "./manifest.webmanifest",
  "./assets/letterhead/page.jpg",
  "./assets/logo.png",
  "./assets/logo-white.png",
  "./assets/icon-192.png",
  "./vendor/jszip.min.js",
  "./vendor/exceljs.min.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* طلبات الأداة فقط: الشبكة أولاً ثم النسخة المخزّنة؛ وطلبات الخادم لا تُخزَّن إطلاقاً */
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  /* ملف برقم إصدار (src/x.js?v=7) لا يتغيّر محتواه أبداً: من المخزَّن فوراً بلا شبكة. والرقم الجديد يُجلب ويُحذف سابقه */
  if (!/^(localhost|127\.)/.test(url.hostname) && /^\?v=\d+$/.test(url.search) && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) {
        const old = (await c.keys()).filter((k) => { const u = new URL(k.url); return u.pathname === url.pathname && u.search !== url.search; });
        await Promise.all(old.map((k) => c.delete(k)));
        c.put(e.request, res.clone()).catch(() => {});
      }
      return res;
    }));
    return;
  }
  /* المكتبات المحلية: من المخزَّن فوراً، وتُحدَّث في الخلفية */
  if (/\/vendor\//.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(e.request), net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; });
      if (hit) { net.catch(() => {}); return hit; }
      return net;
    }));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html")))
  );
});
