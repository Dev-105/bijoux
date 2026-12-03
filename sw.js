const V = 'carnet-v13';
const SHELL = ['./', 'index.html', 'app.js', 'qr.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const RUNTIME = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\//;
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === location.origin) {
    // network first for the app files so updates arrive, cache as fallback (offline)
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r.mode === 'navigate' ? './' : r, cp)); } return res; })
      .catch(() => caches.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })));
  } else if (RUNTIME.test(r.url)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })));
  }
});

// once a day in the background (when the phone allows it): notify about late customers
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('bijouterie'); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); });
const get = (d, st, k) => new Promise(res => { try { const q = d.transaction(st).objectStore(st)[k === undefined ? 'getAll' : 'get'](k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch { res(undefined); } });
const put = (d, st, k, v) => new Promise(res => { try { const t = d.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = res; t.onerror = res; } catch { res(); } });
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ymd = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function lateCheck() {
  const d = await idb();
  try { await lateRun(d); } finally { d.close(); }
}
async function lateRun(d) {
  if (!await get(d, 'meta', 'notif') || await get(d, 'meta', 'notifDay') === ymd()) return;
  const late = (await get(d, 'customers') || []).filter(c => {
    if (c.kind || c.del || (c.s || 'open') !== 'open' || !c.nd) return false;
    const total = +(c.f && c.f.total) || 0;
    if (total > 0) { let rem = total; for (const p of c.p || []) if (!p.v) rem += p.t === 'out' ? +p.a : -(+p.a || 0); if (rem <= 0.005) return false; }
    return day0(Date.now()) > day0(c.nd);
  });
  try { late.length ? self.navigator.setAppBadge && self.navigator.setAppBadge(late.length) : self.navigator.clearAppBadge && self.navigator.clearAppBadge(); } catch (e) { }
  if (!late.length) return;
  await put(d, 'meta', 'notifDay', ymd());
  const days = c => Math.floor((day0(Date.now()) - day0(c.nd)) / 864e5);
  const b = await get(d, 'meta', 'badgeURL');
  await self.registration.showNotification('زبائن متأخرون عن الدفع: ' + late.length, { body: late.slice(0, 5).map(c => c.f.name + ' (' + days(c) + ' يوم)').join('، '), tag: 'late', icon: 'icons/icon-192.png', badge: (b && b.url) || 'icons/badge-96.png', dir: 'rtl', lang: 'ar' });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'late-check') e.waitUntil(lateCheck()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) if ('focus' in w) return w.focus(); return self.clients.openWindow('./'); }));
});
