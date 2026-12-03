/* مجوهرات عبد الحنين — دفتر الدفعات */
'use strict';
{
const SHOP = {
  ar: 'مجوهرات عبد الحنين', fr1: 'Bijouterie', fr2: 'ABD ELHANINE',
  services: 'بيع وشراء الذهب والفضة وإصلاح جميع المجوهرات',
  servicesFr: 'Vente et Achat d’Or et d’Argent – Réparation de tous bijoux',
  addrAr: 'زنقة ابن كثير، رقم 7، سيدي موسى – سلا',
  addrFr: 'Rue Ibn Kathir, N° 7, Sidi Moussa – Salé',
  phone: '06 10 48 83 92',
  footer: 'نرجو التأكد من اختياركم قبل إتمام الشراء، فالقطع المباعة لا تُسترجع ولا تُستبدل.'
};
const CFG = window.SHOP_CONFIG || {};
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER = 'Bijouterie Abd Elhanine', DATA = 'bijouterie-data.json', KEEP_BACKUPS = 30;
const FRESH_MS = 15 * 60e3;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const te = new TextEncoder(), td = new TextDecoder();
const b64u = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; };
const uid = () => b64u(crypto.getRandomValues(new Uint8Array(9)));
const money = n => { const v = Math.round((+n || 0) * 100) / 100, [i, d] = Math.abs(v).toFixed(2).split('.'); return (v < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (d !== '00' ? ',' + d : ''); };
const dh = n => '\u2066' + money(n) + '\u2069 درهم';
const pad = n => String(n).padStart(2, '0');
const fdate = t => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const ftime = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const num = v => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : NaN; };

/* ---------- icons (inline SVG, Bootstrap-style line icons) ---------- */
const ICONS = {
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  warn: '<path d="M12 3.5L22 20.5H2z"/><path d="M12 10v4.5M12 17.6v.1"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 3L2 6M19 3l3 3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  pencil: '<path d="M4 20l1.2-4.8L16 4.4l3.6 3.6L8.8 18.8z"/><path d="M14 6.4l3.6 3.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  up: '<path d="M7 17L17 7M9 7h8v8"/>',
  down: '<path d="M17 7L7 17M15 17H7V9"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- state ---------- */
const S = { cs: new Map(), key: null, kid: null, kidHex: '', role: 'main', clientId: '', lastSync: 0, gFolder: '', gConnected: false, filter: 'open', device: '', syncState: 'off', syncErr: '' };

/* ---------- IndexedDB ---------- */
let dbp;
const db = () => dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('bijouterie', 2);
  r.onupgradeneeded = () => { const d = r.result; for (const [n, o] of [['customers', { keyPath: 'id' }], ['meta'], ['photos', { keyPath: 'id' }]]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, o); };
  r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); location.reload(); }; res(d); };
  r.onerror = () => rej(r.error);
  r.onblocked = () => { const m = document.createElement('div'); m.className = 'blocked'; m.innerHTML = '<b>التطبيق مفتوح في نافذة أخرى بنسخة قديمة</b><br>أغلق كل النوافذ والتبويبات الأخرى للتطبيق (والتطبيق المثبّت إن كان مفتوحاً)، وسيكمل هنا تلقائياً.'; document.body.appendChild(m); r.addEventListener('success', () => m.remove()); };
});
const tx = async (name, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(name, mode), s = t.objectStore(name); let out; const r = fn(s); if (r && 'onsuccess' in r) r.onsuccess = () => out = r.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
const meta = { get: k => tx('meta', 'readonly', s => s.get(k)), set: (k, v) => tx('meta', 'readwrite', s => s.put(v, k)), del: k => tx('meta', 'readwrite', s => s.delete(k)) };
const store = { all: () => tx('customers', 'readonly', s => s.getAll()), putMany: cs => tx('customers', 'readwrite', s => { cs.forEach(c => s.put(c)); }), clear: () => tx('customers', 'readwrite', s => s.clear()) };

/* ---------- crypto ---------- */
async function deriveKey(pw) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
  const p = s => ({ name: 'PBKDF2', salt: te.encode('bijouterie-abd-elhanine/v1/' + s), iterations: 310000, hash: 'SHA-256' });
  const key = await crypto.subtle.deriveKey(p('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const kid = new Uint8Array(await crypto.subtle.deriveBits(p('fingerprint'), base, 16));
  const gs = b64u(new Uint8Array(await crypto.subtle.deriveBits(p('server-secret'), base, 192)));
  return { key, kid, gs };
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
async function zip(bytes, dir) { const s = new Blob([bytes]).stream().pipeThrough(dir ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function enc(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const head = new Uint8Array([1, S.kid[0], S.kid[1]]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, S.key, await zip(te.encode(JSON.stringify(obj)), true)));
  const out = new Uint8Array(15 + ct.length); out.set(head); out.set(iv, 3); out.set(ct, 15);
  return b64u(out);
}
async function dec(str) {
  let b; try { b = unb64u(str); } catch { throw new Error('tamper'); }
  if (b.length < 32 || b[0] !== 1) throw new Error('tamper');
  if (b[1] !== S.kid[0] || b[2] !== S.kid[1]) throw new Error('kid');
  let pt; try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(3, 15), additionalData: b.subarray(0, 3) }, S.key, b.subarray(15)); } catch { throw new Error('tamper'); }
  return JSON.parse(td.decode(await zip(new Uint8Array(pt), false)));
}

/* ---------- records ---------- */
// c = {id, f:{name,phone,desc,total,every,photo}, fat, s, sat, del, dat, nd, ndt, c, u,
//      p:[{id,at,a,t:'in'|'out',k:'cash'|'gold'|'silver'|'item',d,ph,n,v,va,vr}]}
const KINDS = { cash: 'نقود', gold: 'ذهب', silver: 'فضة', item: 'أخرى' };
const normP = p => ({ id: p.id, at: p.at, a: +p.a || 0, t: p.t || 'in', k: p.k || 'cash', d: p.d || '', ph: p.ph || '', n: p.n || '', v: p.v || 0, va: p.va || 0, vr: p.vr || '', dir: p.dir || '', g: +p.g || 0, kar: p.kar || '', st: p.st || '' });
const norm = c => ({ id: c.id, kind: c.kind || '', f: { name: '', phone: '', desc: '', total: 0, every: 0, photo: '', ...(c.f || {}) }, fat: c.fat || 0, s: c.s || 'open', sat: c.sat || 0, del: c.del || 0, dat: c.dat || 0, nd: c.nd || 0, ndt: c.ndt || 0, c: c.c || Date.now(), u: c.u || 0, p: (c.p || []).map(normP).sort((x, y) => x.at - y.at) });
const pack = c => JSON.parse(JSON.stringify(c, (k, v) => (v === '' || (v === 0 && ['v', 'va', 'del', 'dat', 'every', 'nd', 'ndt', 'g', 'total'].includes(k)) || (k === 'k' && v === 'cash')) ? undefined : v));
function merge(a, b) {
  if (!a) return norm(b); if (!b) return a;
  const r = norm(a); b = norm(b);
  if (b.fat > r.fat) { r.f = { ...b.f }; r.fat = b.fat; }
  if (b.sat > r.sat) { r.s = b.s; r.sat = b.sat; }
  if (b.ndt > r.ndt) { r.nd = b.nd; r.ndt = b.ndt; }
  if (b.del && !r.del) { r.del = 1; r.dat = b.dat; }
  const m = new Map(r.p.map(x => [x.id, x]));
  for (const x of b.p) { const y = m.get(x.id); if (!y) m.set(x.id, { ...x }); else if (x.v && !y.v) { y.v = 1; y.va = x.va; y.vr = x.vr; } }
  r.p = [...m.values()].sort((x, y) => x.at - y.at);
  r.c = Math.min(r.c, b.c); r.u = Math.max(r.u, b.u);
  return r;
}
function hasExtra(x, y) {
  if (x.fat > y.fat || x.sat > y.sat || x.ndt > y.ndt || (x.del && !y.del)) return true;
  const ym = new Map(y.p.map(p => [p.id, p]));
  return x.p.some(p => { const q = ym.get(p.id); return !q || (p.v && !q.v); });
}
// how does the scanned code compare with what this phone knows
function compare(local, other) { const l = hasExtra(local, other), o = hasExtra(other, local); return l && o ? 'diverged' : l ? 'older' : o ? 'newer' : 'same'; }
function calc(c) {
  const total = +c.f.total || 0;
  let rem = total, paid = 0, i = 0; const rows = [];
  for (const p of c.p) { if (!p.v) { if (p.t === 'out') { paid -= p.a; rem += p.a; } else { paid += p.a; rem -= p.a; } } rows.push({ p, rem, cum: paid, n: ++i }); }
  const active = c.p.filter(p => !p.v);
  return { total, hasTotal: total > 0, paid, rem, rows, count: c.p.length, last: active.length ? active[active.length - 1].at : c.c };
}
const dayStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
// days late (0 = not late)
function lateDays(c) {
  if (c.kind || c.del || c.s !== 'open' || !c.nd) return 0;
  const k = calc(c); if (k.hasTotal && k.rem <= 0.005) return 0;
  const d = Math.floor((dayStart() - dayStart(c.nd)) / 864e5);
  return d > 0 ? d : 0;
}
const toDateInput = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fromDateInput = s => { if (!s) return 0; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
const plusDays = n => dayStart() + n * 864e5 + 12 * 36e5;
function payLabel(p) {
  if (p.t === 'out') return 'إرجاع';
  if (p.k === 'cash') return '';
  return KINDS[p.k] + (p.d ? ': ' + p.d : '');
}

async function save(c, quiet) {
  if (!quiet) c.u = Date.now();
  S.cs.set(c.id, c); await store.putMany([c]);
  if (!quiet) { await meta.set('dirty', true); scheduleSync(); }
  checkLate();
}

/* ---------- photos: kept on the phone, uploaded once, fetched only when missing ---------- */
const photoStore = { get: id => tx('photos', 'readonly', s => s.get(id)), put: r => tx('photos', 'readwrite', s => s.put(r)) };
async function encBin(bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), head = new Uint8Array([2, S.kid[0], S.kid[1]]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, S.key, bytes));
  const out = new Uint8Array(15 + ct.length); out.set(head); out.set(iv, 3); out.set(ct, 15); return b64u(out);
}
async function decBin(str) {
  const b = unb64u(str); if (b[0] !== 2 || b[1] !== S.kid[0] || b[2] !== S.kid[1]) throw new Error('kid');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(3, 15), additionalData: b.subarray(0, 3) }, S.key, b.subarray(15)));
}
async function shrink(file, max = 1000) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const sc = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .72))).arrayBuffer());
}
const Photos = {
  urls: new Map(),
  async add(file) {
    const b = await shrink(file), id = uid();
    await photoStore.put({ id, b, up: 0 });
    const q = await meta.get('photoQueue') || []; q.push(id); await meta.set('photoQueue', q);
    return id;
  },
  async bytes(id) {
    if (!id) return null;
    const r = await photoStore.get(id); if (r) return r.b;
    if (!S.gas || !navigator.onLine) return null;
    try { const j = await gas({ action: 'getPhoto', id }); if (!j.data) return null; const b = await decBin(j.data); await photoStore.put({ id, b, up: 1 }); return b; }
    catch { return null; }
  },
  async url(id) {
    if (this.urls.has(id)) return this.urls.get(id);
    const b = await this.bytes(id); if (!b) return null;
    const u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); this.urls.set(id, u); return u;
  },
  async upload(limit = 10) {
    if (!S.gas) return;
    const q = await meta.get('photoQueue') || []; if (!q.length) return;
    const done = [];
    for (const id of q.slice(0, limit)) {
      const r = await photoStore.get(id); if (!r) { done.push(id); continue; }
      try { await gas({ action: 'putPhoto', id, data: await encBin(r.b) }); r.up = 1; await photoStore.put(r); done.push(id); }
      catch (e) { S.photoErr = e.message === 'action' ? 'كود Apps Script قديم: حدّثه لرفع الصور' : ''; break; }
    }
    await meta.set('photoQueue', (await meta.get('photoQueue') || []).filter(x => !done.includes(x)));
  }
};
async function hydrateImgs(root) {
  for (const img of root.querySelectorAll('img[data-ph]:not([src])')) {
    const u = await Photos.url(img.dataset.ph);
    if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('span'), { className: 'nophoto', textContent: 'الصورة غير متوفرة الآن' }));
  }
}
function photoViewer(id, caption) {
  sheet(`<h3>${esc(caption || 'صورة')}</h3><img data-ph="${esc(id)}" alt="" style="width:100%;border-radius:12px;display:block"><div class="row"><button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => { el.querySelector('[data-x]').onclick = close; hydrateImgs(el); });
}
// a small photo picker: returns {html, init(el) -> getter}
function photoPicker(key, current, label) {
  return {
    html: `<div class="pp" data-pp="${key}"><button type="button" class="btn" data-pick>${ic('camera')} ${esc(label)}</button><input type="file" accept="image/*" hidden data-file><span class="pv">${current ? `<img data-ph="${esc(current)}" alt=""><button type="button" class="x" data-rm aria-label="حذف الصورة">×</button>` : ''}</span></div>`,
    init(el) {
      const box = el.querySelector(`[data-pp="${key}"]`); let id = current || '', busy = null;
      box.querySelector('[data-pick]').onclick = () => box.querySelector('[data-file]').click();
      box.querySelector('[data-file]').onchange = e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        busy = Photos.add(f).then(nid => { id = nid; box.querySelector('.pv').innerHTML = `<img data-ph="${esc(nid)}" alt=""><button type="button" class="x" data-rm aria-label="حذف الصورة">×</button>`; hydrateImgs(box); }).catch(() => toast('تعذرت قراءة الصورة'));
      };
      box.addEventListener('click', e => { if (e.target.closest('[data-rm]')) { id = ''; box.querySelector('.pv').innerHTML = ''; } });
      hydrateImgs(box);
      return async () => { await busy; return id; };
    }
  };
}

/* ---------- late customers: badge + notification ---------- */
async function checkLate() {
  if (!S.key) return;
  const late = [...S.cs.values()].filter(c => lateDays(c) > 0);
  try { late.length ? navigator.setAppBadge?.(late.length) : navigator.clearAppBadge?.(); } catch { }
  if (!late.length || !('Notification' in window) || Notification.permission !== 'granted' || !await meta.get('notif')) return;
  if (await meta.get('notifDay') === today()) return;
  await meta.set('notifDay', today());
  try {
    const reg = await navigator.serviceWorker?.ready;
    const body = late.slice(0, 5).map(c => `${c.f.name} (${lateDays(c)} يوم)`).join('، ') + (late.length > 5 ? '…' : '');
    const opt = { body, tag: 'late', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', dir: 'rtl', lang: 'ar' };
    reg ? reg.showNotification(`زبائن متأخرون عن الدفع: ${late.length}`, opt) : new Notification(`زبائن متأخرون عن الدفع: ${late.length}`, opt);
  } catch { }
}

/* ---------- UI helpers ---------- */
function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; const ok = / ✓/.test(msg); msg = msg.replace(/ ✓/g, ''); t.textContent = msg; if (ok) t.insertAdjacentHTML('afterbegin', ic('check') + ' '); document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function sheet(html, onMount) {
  const sc = document.createElement('div'); sc.className = 'scrim';
  sc.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { sc.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  sc.addEventListener('click', e => { if (e.target === sc) close(); });
  document.addEventListener('keydown', key);
  document.body.appendChild(sc);
  onMount && onMount(sc.firstElementChild, close);
  const f = sc.querySelector('input,textarea'); f && setTimeout(() => f.focus(), 60);
  return close;
}
const ask = (title, msg, ok = 'تأكيد', danger) => new Promise(res => {
  let done = false;
  const close = sheet(`<h3>${esc(title)}</h3><p>${msg}</p><div class="row"><button class="btn ${danger ? 'red' : 'dark'}" data-ok>${esc(ok)}</button><button class="btn" data-no>إلغاء</button></div>`, (el, cl) => {
    el.querySelector('[data-ok]').onclick = () => { done = true; cl(); res(true); };
    el.querySelector('[data-no]').onclick = () => { cl(); res(false); };
  });
  const obs = new MutationObserver(() => { if (!done && !document.querySelector('.scrim')) { obs.disconnect(); res(false); } });
  obs.observe(document.body, { childList: true });
});
const info = (title, msg) => sheet(`<h3>${esc(title)}</h3><p>${msg}</p><div class="row"><button class="btn dark" data-ok>حسناً</button></div>`, (el, cl) => el.querySelector('[data-ok]').onclick = cl);

let current = 'list';
function show(v) {
  current = v;
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
  $('#dock').style.display = v === 'list' ? '' : 'none';
  $('#topbar').style.display = v === 'landing' ? 'none' : '';
  $('#syncBtn').hidden = $('#setBtn').hidden = !S.key;
  if (v !== 'scan') stopScan();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => { if (document.querySelector('.scrim')) { document.querySelector('.scrim').remove(); return; } if (current !== 'list' && current !== 'setup' && current !== 'landing') { renderList(); show('list'); } });
const go = v => { history.pushState({ v }, ''); show(v); };
const back = () => history.length > 1 ? history.back() : (renderList(), show('list'));

/* ---------- list ---------- */
function renderList() {
  const art = S.tab === 'a';
  $('#custStats').hidden = $('#filters').hidden = art; $('#artStats').hidden = !art;
  $('#newLbl').textContent = art ? 'حرفي جديد' : 'زبون جديد';
  if (art) return renderArtList();
  const q = $('#q').value.trim().toLowerCase().replace(/\s/g, '');
  const all = [...S.cs.values()].filter(c => !c.del && !c.kind);
  let open = 0, rem = 0, late = 0;
  const items = all.map(c => ({ c, k: calc(c), l: lateDays(c) })).map(x => { if (x.c.s === 'open') { open++; if (x.k.hasTotal) rem += Math.max(0, x.k.rem); } if (x.l) late++; return x; })
    .filter(({ c, l }) => S.filter === 'all' || (S.filter === 'late' ? l > 0 : c.s === S.filter))
    .filter(({ c }) => !q || c.f.name.toLowerCase().replace(/\s/g, '').includes(q) || (c.f.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§'))
    .sort((a, b) => S.filter === 'late' ? b.l - a.l : b.c.u - a.c.u);
  $('#stOpen').textContent = open; $('#stRem').textContent = dh(rem); $('#stLate').textContent = late;
  $('#stLateBox').classList.toggle('alert', late > 0);
  $('#list').innerHTML = items.length ? items.map(({ c, k, l }) => {
    const pct = k.hasTotal ? Math.min(100, Math.max(0, k.paid / k.total * 100)) : 0;
    const right = k.hasTotal ? (k.rem > 0 ? dh(k.rem) : ic('check') + ' خالص') : 'جمع ' + dh(k.paid);
    return `<button class="card cust" data-id="${esc(c.id)}"><span class="nm">${esc(c.f.name)}${c.s === 'closed' ? '<span class="tag">مكتمل</span>' : ''}${l ? `<span class="tag late">متأخر ${l} يوم</span>` : ''}</span><span class="rm">${right}</span><span class="ph">${esc(c.f.phone || '—')}</span><span class="lt">${c.nd && c.s === 'open' && !l ? 'الموعد ' + fdate(c.nd) : 'آخر عملية ' + fdate(k.last)}</span>${k.hasTotal ? `<span class="bar"><i style="width:${pct.toFixed(1)}%"></i></span>` : ''}</button>`;
  }).join('') : `<div class="empty">${all.length ? (S.filter === 'late' ? ic('check') + ' لا يوجد زبائن متأخرون' : 'لا توجد نتائج') : 'لا يوجد زبائن بعد.<br>اضغط «زبون جديد» لتسجيل أول ملف.'}</div>`;
}
$('#list').addEventListener('click', e => { const b = e.target.closest('.cust'); if (!b) return; b.dataset.art ? openArt(b.dataset.art) : openCust(b.dataset.id); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; S.tab = b.dataset.t; try { localStorage.setItem('tab', S.tab); } catch { } document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); renderList(); });
$('#q').addEventListener('input', renderList);
$('#filters').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.filter = b.dataset.f; document.querySelectorAll('#filters .chip').forEach(x => x.classList.toggle('on', x === b)); renderList(); });
$('#stLateBox').addEventListener('click', () => $('#filters [data-f=late]').click());

/* ---------- customer view ---------- */
const headHTML = () => `<div class="rh gold"><div class="ar">${SHOP.ar}</div><div class="fr">${SHOP.fr1} ${SHOP.fr2}</div><div class="sv">${SHOP.services}</div><div class="ad">${SHOP.addrAr} · <span dir="ltr">${SHOP.phone}</span></div></div>`;
function scanBanner(sc) {
  if (!sc) return '';
  const fresh = S.role === 'main' || Date.now() - S.lastSync < FRESH_MS;
  const stale = fresh ? '' : `<small>آخر مزامنة لهذا الهاتف: ${S.lastSync ? fdate(S.lastSync) + ' ' + ftime(S.lastSync) : 'لم تتم أبداً'} — قد توجد عمليات أحدث في الهاتف الرئيسي.</small>`;
  const m = {
    same: ['ok', ic('check') + ' الإيصال صحيح ومطابق لآخر وضعية'],
    older: ['bad', `${ic('warn')} إيصال قديم! يحتوي على ${sc.qrCount} عملية، والملف وصل إلى ${sc.localCount}.<small>لا تعتمد على هذا الإيصال. المعلومات المعروضة أسفله هي الصحيحة.</small>`],
    newer: ['info', 'تم تحديث الملف من الإيصال (كانت نسخة هذا الهاتف أقدم)'],
    diverged: ['warn', 'تم دمج عمليات الإيصال مع عمليات هذا الهاتف'],
    imported: ['info', 'زبون جديد على هذا الهاتف — تم استيراده من الإيصال']
  }[sc.state];
  return `<div class="banner ${m[0]}">${m[1]}${sc.state === 'older' ? '' : stale}</div>`;
}
function dueBanner(c) {
  if (c.del || c.s !== 'open' || !c.nd) return '';
  const l = lateDays(c);
  if (l) return `<div class="banner bad">${ic('alarm')} متأخر ${l} يوم عن الدفع<small>كان الموعد ${fdate(c.nd)}</small></div>`;
  const k = calc(c); if (k.hasTotal && k.rem <= 0.005) return '';
  return `<div class="banner info">الدفعة القادمة: ${fdate(c.nd)}</div>`;
}
let curId = null, curScan = null;
function openCust(id, scan) { curId = id; curScan = scan || null; renderCust(); if (current !== 'cust') go('cust'); }
function payCell(p) {
  const lbl = payLabel(p), val = p.a > 0 ? (p.t === 'out' ? '− ' : '') + money(p.a) : '—';
  return `${p.k !== 'cash' && p.t !== 'out' ? `<span class="kind k-${p.k}">${esc(KINDS[p.k])}</span>` : ''}${val}${p.ph ? ` <span aria-label="صورة">${ic('camera')}</span>` : ''}${p.t === 'out' ? '<span class="note">إرجاع</span>' : ''}${p.d ? `<span class="note">${esc(p.d)}</span>` : ''}${p.v ? '<span class="note">ملغاة</span>' : p.n ? `<span class="note">${esc(p.n)}</span>` : ''}`;
}
function renderCust() {
  const c = S.cs.get(curId); if (!c) return;
  const k = calc(c);
  const rows = k.rows.map(({ p, rem, cum, n }) => `<tr class="${p.v ? 'v' : ''} ${p.t === 'out' ? 'o' : ''}" data-p="${esc(p.id)}"><td class="n">${n}</td><td class="d">${fdate(p.at)}<br>${ftime(p.at)}</td><td class="a">${payCell(p)}</td><td class="r">${p.v ? '—' : money(k.hasTotal ? rem : cum)}</td></tr>`).join('');
  $('#v-cust').innerHTML = `${c.del ? '<div class="banner bad">هذا الملف محذوف</div>' : ''}${scanBanner(curScan)}${dueBanner(c)}
  <div class="rcpt">${headHTML()}<div class="rb">
    ${c.f.photo ? `<button class="prod" data-a="photo"><img data-ph="${esc(c.f.photo)}" alt="صورة المنتوج"><span>صورة المنتوج</span></button>` : ''}
    <div class="fields"><div class="fld"><span>الزبون</span><b>${esc(c.f.name)}${c.s === 'closed' ? '<span class="closed-stamp">مكتمل</span>' : ''}</b></div><div class="fld"><span>الهاتف</span><b class="ltr">${esc(c.f.phone || '—')}</b></div>${c.f.desc ? `<div class="fld full"><span>الوصف</span><b style="font-weight:500;white-space:pre-wrap">${esc(c.f.desc)}</b></div>` : ''}</div>
    <div class="amt gold"><span>${k.hasTotal ? 'المبلغ المطلوب' : 'مجموع ما جمع'}</span><b>${dh(k.hasTotal ? k.total : k.paid)}</b></div>
    <table class="pay"><thead class="gold"><tr><th>رقم</th><th>التاريخ</th><th>الدفعة</th><th>${k.hasTotal ? 'الباقي' : 'المجموع'}</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="muted" style="padding:16px">لا توجد دفعات بعد</td></tr>'}</tbody></table>
    ${k.hasTotal ? `<div class="sum"><div><span>مجموع المدفوع</span><b>${dh(k.paid)}</b></div><div class="rem ${k.rem <= 0 ? 'done' : ''}"><span>${k.rem < 0 ? 'زائد للزبون' : 'الباقي'}</span><b>${k.rem <= 0 && k.rem > -0.005 ? ic('check') + ' خالص' : dh(Math.abs(k.rem))}</b></div></div>`
      : `<div class="sum"><div><span>مجموع ما جمع</span><b>${dh(k.paid)}</b></div><div><span>عدد الدفعات</span><b>${c.p.filter(p => !p.v).length}</b></div></div>`}
  </div></div>
  ${c.del ? '' : `<div class="acts">
    <button class="btn pri gold" data-a="pay" style="grid-column:1/-1">+ تسجيل دفعة</button>
    <button class="btn" data-a="send">إرسال الإيصال</button>
    <button class="btn" data-a="qr">عرض الرمز</button>
    <button class="btn" data-a="more" style="grid-column:1/-1">خيارات أخرى</button>
  </div>`}
  <div class="row"><button class="btn wide" data-a="back">رجوع للقائمة</button></div>
  <p class="muted" style="text-align:center">اضغط على أي دفعة لرؤية تفاصيلها · أُنشئ الملف ${fdate(c.c)}</p>`;
  hydrateImgs($('#v-cust'));
}
$('#v-cust').addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a; const tr = e.target.closest('tr[data-p]');
  const c = S.cs.get(curId); if (!c) return;
  if (a === 'pay') payDialog(c, 'in');
  else if (a === 'send') sendDialog(c);
  else if (a === 'qr') qrDialog(c);
  else if (a === 'more') moreDialog(c);
  else if (a === 'photo') photoViewer(c.f.photo, 'صورة المنتوج');
  else if (a === 'back') back();
  else if (tr) payDetail(c, tr.dataset.p);
});

/* guard sensitive actions on the secondary phone */
async function guard(what) {
  if (S.role === 'main' || Date.now() - S.lastSync < FRESH_MS) return true;
  if (navigator.onLine && canAuto()) { try { toast('جاري المزامنة قبل ' + what + '…'); await sync(false); if (Date.now() - S.lastSync < 60e3) return true; } catch { } }
  info('عملية محمية', `<b>${esc(what)}</b> غير مسموح على الهاتف الثانوي إلا بعد مزامنة حديثة مع Drive (أقل من 15 دقيقة)، حتى لا نعتمد على إيصال قديم.<br><br>اتصل بالإنترنت ثم اضغط زر المزامنة أعلى الشاشة، أو قم بالعملية من الهاتف الرئيسي.`);
  return false;
}

function payDialog(c, type) {
  const out = type === 'out', k = calc(c);
  const pp = photoPicker('pay', '', 'صورة (اختياري)');
  const ndDefault = c.f.every ? toDateInput(plusDays(c.f.every)) : '';
  sheet(`<h3>${out ? 'إرجاع مبلغ للزبون' : 'تسجيل دفعة جديدة'}</h3><p class="muted">${esc(c.f.name)} · ${k.hasTotal ? 'الباقي حالياً ' + dh(k.rem) : 'مجموع ما جمع ' + dh(k.paid)}</p>
  ${out ? '' : `<label>نوع الدفعة</label><div class="seg4" id="pk">${Object.entries(KINDS).map(([key, v], i) => `<button type="button" data-k="${key}" class="${i ? '' : 'on'}">${v}</button>`).join('')}</div>
  <div id="pdw" hidden><label for="pd">الوصف *</label><input id="pd" maxlength="80" placeholder="مثلاً: سلسلة ذهب 18، 7 غرام"></div>`}
  <label for="pa" id="pal">المبلغ (درهم)</label><input id="pa" inputmode="decimal" autocomplete="off" placeholder="0">
  <p class="muted" id="pah" hidden style="margin:4px 2px 0">اختياري: إذا كتبت القيمة تُحسب في المدفوع، وإذا تركتها فارغة تُسجَّل الدفعة بدون قيمة.</p>
  <label for="pn">ملاحظة (اختياري)</label><input id="pn" maxlength="60" placeholder="${out ? 'سبب الإرجاع' : 'تحويل، شيك…'}">
  ${out ? '' : `<label>صورة (اختياري)</label>${pp.html}
  <label for="pnd">موعد الدفعة القادمة (اختياري)</label><input id="pnd" type="date" value="${ndDefault}">`}
  <p class="muted">التاريخ والوقت: ${fdate(Date.now())} ${ftime(Date.now())}</p>
  <div class="row"><button class="btn ${out ? 'red' : 'pri gold'}" data-ok>حفظ</button><button class="btn" data-no>إلغاء</button></div>`, (el, close) => {
    let kind = 'cash';
    const getPhoto = out ? async () => '' : pp.init(el);
    el.querySelector('#pk')?.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k;
      el.querySelectorAll('#pk button').forEach(x => x.classList.toggle('on', x === b));
      const item = kind !== 'cash';
      el.querySelector('#pdw').hidden = !item; el.querySelector('#pah').hidden = !item;
      el.querySelector('#pal').textContent = item ? 'القيمة بالدرهم (اختياري)' : 'المبلغ (درهم)';
      if (item) el.querySelector('#pd').focus();
    });
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const raw = el.querySelector('#pa').value.trim(), a = raw ? num(raw) : 0;
      const d = kind === 'cash' ? '' : el.querySelector('#pd').value.trim();
      if (kind === 'cash' && !(a > 0)) { el.querySelector('#pa').focus(); return toast('أدخل مبلغاً صحيحاً'); }
      if (kind !== 'cash' && !d) { el.querySelector('#pd').focus(); return toast('اكتب وصف ما أعطاه الزبون'); }
      if (raw && !(a >= 0)) return toast('القيمة غير صحيحة');
      const ph = await getPhoto(), nd = out ? 0 : fromDateInput(el.querySelector('#pnd').value);
      close();
      const now = Date.now();
      c.p.push(normP({ id: uid(), at: now, a, t: type, k: out ? 'cash' : kind, d, ph, n: el.querySelector('#pn').value.trim() }));
      if (c.s === 'closed' && !out) { c.s = 'open'; c.sat = now; }
      if (!out && nd !== c.nd) { c.nd = nd; c.ndt = now; }
      await save(c); curScan = null; renderCust();
      sendDialog(c, out ? 'تم تسجيل الإرجاع' : 'تم تسجيل الدفعة');
    };
  });
}
function payDetail(c, pid) {
  const p = c.p.find(x => x.id === pid); if (!p) return;
  const kindTxt = p.t === 'out' ? 'إرجاع مبلغ' : KINDS[p.k];
  sheet(`<h3>${esc(kindTxt)}${p.v ? ' <span class="tag late">ملغاة</span>' : ''}</h3>
  <p>${fdate(p.at)} — ${ftime(p.at)}</p>
  ${p.d ? `<p><b>الوصف:</b> ${esc(p.d)}</p>` : ''}
  <p><b>${p.k === 'cash' ? 'المبلغ' : 'القيمة'}:</b> ${p.a > 0 ? dh(p.a) : 'بدون قيمة (لا تُحسب)'}</p>
  ${p.n ? `<p><b>ملاحظة:</b> ${esc(p.n)}</p>` : ''}
  ${p.v ? `<p class="muted">أُلغيت ${fdate(p.va)}${p.vr ? ' — ' + esc(p.vr) : ''}</p>` : ''}
  ${p.ph ? `<img data-ph="${esc(p.ph)}" alt="" style="width:100%;border-radius:12px;margin-top:8px;display:block">` : ''}
  <div class="row">${p.v || c.del ? '' : '<button class="btn red" data-void>إلغاء الدفعة</button>'}<button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => {
    hydrateImgs(el);
    el.querySelector('[data-x]').onclick = close;
    const v = el.querySelector('[data-void]'); if (v) v.onclick = () => { close(); voidDialog(c, pid); };
  });
}
async function voidDialog(c, pid) {
  const p = c.p.find(x => x.id === pid); if (!p || p.v) return;
  if (!await guard('إلغاء دفعة')) return;
  sheet(`<h3>إلغاء دفعة</h3><p>${p.k === 'cash' ? 'دفعة ' + dh(p.a) : esc(payLabel(p))} بتاريخ ${fdate(p.at)} ${ftime(p.at)}</p><p class="muted">لا تُحذف الدفعة، بل تبقى مشطوبة في السجل لحمايتك عند أي خلاف.</p><label for="vr">سبب الإلغاء</label><input id="vr" maxlength="60" placeholder="خطأ في الإدخال…"><div class="row"><button class="btn red" data-ok>إلغاء الدفعة</button><button class="btn" data-no>رجوع</button></div>`, (el, close) => {
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => { p.v = 1; p.va = Date.now(); p.vr = el.querySelector('#vr').value.trim(); close(); await save(c); renderCust(); sendDialog(c, 'تم إلغاء الدفعة.'); };
  });
}
function moreDialog(c) {
  sheet(`<h3>${esc(c.f.name)}</h3><div class="stack">
    <button class="btn" data-m="edit">تعديل المعلومات والموعد</button>
    <button class="btn" data-m="out">إرجاع مبلغ للزبون</button>
    ${c.f.phone ? '<button class="btn" data-m="wa">فتح محادثة واتساب</button>' : ''}
    <button class="btn" data-m="close">${c.s === 'closed' ? 'إعادة فتح الملف' : 'إغلاق الملف (تم التسليم)'}</button>
    <button class="btn red" data-m="del">حذف الملف</button>
    <button class="btn" data-m="x">رجوع</button></div>`, (el, close) => el.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; close();
    if (m === 'edit') editDialog(c);
    else if (m === 'out') { if (await guard('إرجاع المال')) payDialog(c, 'out'); }
    else if (m === 'wa') openWA(c);
    else if (m === 'close') {
      if (!await guard(c.s === 'closed' ? 'إعادة فتح الملف' : 'إغلاق الملف')) return;
      const k = calc(c);
      if (c.s === 'open' && k.hasTotal && k.rem > 0 && !await ask('إغلاق الملف', `ما زال الباقي <b>${dh(k.rem)}</b>. هل تريد الإغلاق رغم ذلك؟`, 'إغلاق')) return;
      c.s = c.s === 'closed' ? 'open' : 'closed'; c.sat = Date.now(); await save(c); renderCust(); toast(c.s === 'closed' ? 'تم إغلاق الملف' : 'تم فتح الملف');
    } else if (m === 'del') {
      if (!await guard('حذف الملف')) return;
      if (!await ask('حذف الملف', `سيُحذف ملف <b>${esc(c.f.name)}</b> من الهاتفين بعد المزامنة. يبقى موجوداً في النسخ الاحتياطية اليومية على Drive.`, 'حذف', true)) return;
      c.del = 1; c.dat = Date.now(); await save(c); toast('تم الحذف'); back();
    }
  }));
}
const EVERY = [[0, 'بدون'], [7, 'كل أسبوع'], [15, 'كل 15 يوماً'], [30, 'كل شهر']];
function custForm(c) {
  const f = c?.f || {};
  const pp = photoPicker('prod', f.photo, 'صورة المنتوج (اختياري)');
  return { pp, html: `<label for="fn">اسم الزبون *</label><input id="fn" value="${esc(f.name)}" autocomplete="off" maxlength="60">
  <label for="fp">رقم الهاتف (اختياري)</label><input id="fp" value="${esc(f.phone)}" inputmode="tel" dir="ltr" style="text-align:right" placeholder="06 00 00 00 00" maxlength="20">
  <label for="fd">الوصف (القطعة، الوزن، العيار…)</label><textarea id="fd" rows="3" maxlength="300">${esc(f.desc)}</textarea>
  <label for="ft">الثمن المتفق عليه (اختياري)</label><input id="ft" value="${f.total ? f.total : ''}" inputmode="decimal" placeholder="اتركه فارغاً إذا كان الزبون يجمع فقط">
  <label>${''}صورة المنتوج</label>${pp.html}
  <label for="fe">التذكير بالدفع</label><select id="fe">${EVERY.map(([d, t]) => `<option value="${d}" ${(+f.every || 0) === d ? 'selected' : ''}>${t}</option>`).join('')}</select>
  <label for="fnd">موعد الدفعة القادمة (اختياري)</label><input id="fnd" type="date" value="${toDateInput(c ? c.nd : 0)}">` };
}
function readForm(el) {
  const v = { name: el.querySelector('#fn').value.trim(), phone: el.querySelector('#fp').value.trim(), desc: el.querySelector('#fd').value.trim(), total: el.querySelector('#ft').value.trim() ? num(el.querySelector('#ft').value) : 0, every: +el.querySelector('#fe').value || 0 };
  if (!v.name) return toast('أدخل اسم الزبون'), null;
  if (v.phone && v.phone.replace(/\D/g, '').length < 9) return toast('رقم الهاتف غير صحيح (أو اتركه فارغاً)'), null;
  if (!(v.total >= 0)) return toast('الثمن غير صحيح'), null;
  return v;
}
function wireForm(el) {
  // choosing a reminder fills the next date if empty
  el.querySelector('#fe').addEventListener('change', e => { const d = +e.target.value, i = el.querySelector('#fnd'); if (d && !i.value) i.value = toDateInput(plusDays(d)); });
}
function editDialog(c) {
  const form = custForm(c);
  sheet(`<h3>تعديل المعلومات</h3>${form.html}<div class="row"><button class="btn dark" data-ok>حفظ</button><button class="btn" data-no>إلغاء</button></div>`, (el, close) => {
    const getPhoto = form.pp.init(el); wireForm(el);
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const v = readForm(el); if (!v) return;
      if (v.total !== c.f.total && !await guard('تغيير المبلغ المطلوب')) return;
      v.photo = await getPhoto();
      const nd = fromDateInput(el.querySelector('#fnd').value), now = Date.now();
      close();
      if (JSON.stringify(v) !== JSON.stringify({ name: c.f.name, phone: c.f.phone, desc: c.f.desc, total: c.f.total, every: c.f.every, photo: c.f.photo })) { c.f = v; c.fat = now; }
      if (nd !== c.nd) { c.nd = nd; c.ndt = now; }
      await save(c); renderCust(); toast('تم الحفظ');
    };
  });
}
function renderNew() {
  const form = custForm();
  $('#v-new').innerHTML = `<h2>زبون جديد</h2><div class="card">${form.html}
  <label for="f1">الدفعة الأولى نقداً (اختياري)</label><input id="f1" inputmode="decimal" placeholder="0">
  <p class="muted">للدفع بالذهب أو سلعة: احفظ الملف ثم «تسجيل دفعة».</p>
  <div class="row"><button class="btn pri gold" data-ok>حفظ وإنشاء الإيصال</button><button class="btn" data-no>إلغاء</button></div></div>`;
  const el = $('#v-new');
  const getPhoto = form.pp.init(el); wireForm(el);
  el.querySelector('[data-no]').onclick = back;
  el.querySelector('[data-ok]').onclick = async () => {
    const v = readForm(el); if (!v) return;
    const digits = v.phone.replace(/\D/g, '');
    const dup = digits && [...S.cs.values()].find(x => !x.del && !x.kind && x.s === 'open' && (x.f.phone || '').replace(/\D/g, '') === digits);
    if (dup && !await ask('رقم موجود', `يوجد ملف مفتوح بنفس الرقم باسم <b>${esc(dup.f.name)}</b>. هل تريد إنشاء ملف جديد آخر؟`, 'إنشاء')) return;
    v.photo = await getPhoto();
    const now = Date.now(), first = num(el.querySelector('#f1').value), nd = fromDateInput(el.querySelector('#fnd').value);
    const c = norm({ id: uid(), f: v, fat: now, s: 'open', sat: now, nd, ndt: nd ? now : 0, c: now, p: first > 0 ? [{ id: uid(), at: now, a: first, t: 'in' }] : [] });
    await save(c);
    history.replaceState({ v: 'cust' }, ''); curId = c.id; curScan = null; renderCust(); show('cust');
    sendDialog(c, 'تم إنشاء الملف');
  };
  go('new');
}

/* ---------- artisans (الحرفيين): two-way ledger, separate balances ---------- */
const ART_K = { cash: 'فلوس', gold: 'ذهب', silver: 'فضة', item: 'أخرى' };
const gnum = v => { const r = Math.round((+v || 0) * 1000) / 1000, [i, d = ''] = Math.abs(r).toString().split('.'); return (r < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : ''); };
const gr = v => '⁦' + gnum(v) + '⁩ غ';
// positive = I gave more than I received = he owes me
function artCalc(a) {
  const b = { cash: 0, gold: 0, silver: 0 }, rows = [];
  a.p.forEach((p, i) => { if (!p.v) { const s = p.dir === 'give' ? 1 : -1; if (p.k === 'gold') b.gold += s * p.g; else if (p.k === 'silver') b.silver += s * p.g; else b.cash += s * p.a; } rows.push({ p, n: i + 1, b: { ...b } }); });
  return { b, rows };
}
const balState = v => Math.abs(v) < 0.0005 ? 0 : v > 0 ? 1 : -1;
const BAL_TXT = { 1: 'لي عنده', '-1': 'له عندي', 0: 'متعادل' };
const balHTML = (label, v, fmt) => { const s = balState(v); return `<div class="bal b${s}"><span>${label}</span><b>${s ? fmt(Math.abs(v)) : '—'}</b><small>${BAL_TXT[s]}</small></div>`; };
const DIR_TXT = { give: 'أعطيته', take: 'أعطاني' };
function artDetail(p) {
  if (p.k === 'cash') return dh(p.a);
  if (p.k === 'item') return (p.d || 'سلعة') + (p.a ? ' — ' + dh(p.a) : '');
  return [gr(p.g), p.k === 'gold' && p.kar ? 'عيار ' + p.kar : '', p.st === 'old' ? 'قديم' : p.st === 'new' ? 'جديد' : '', p.d].filter(Boolean).join(' · ');
}
const artChips = b => [['cash', 'فلوس', dh], ['gold', 'ذهب', gr], ['silver', 'فضة', gr]].filter(([k]) => balState(b[k])).map(([k, l, f]) => `<span class="bchip b${balState(b[k])}">${l} ${f(Math.abs(b[k]))} · ${BAL_TXT[balState(b[k])]}</span>`).join('') || '<span class="bchip b0">متعادل</span>';

function renderArtList() {
  const q = $('#q').value.trim().toLowerCase().replace(/\s/g, '');
  const all = [...S.cs.values()].filter(c => !c.del && c.kind === 'art').map(a => ({ a, k: artCalc(a) }));
  const tot = { cash: 0, gold: 0, silver: 0 }; all.forEach(({ k }) => { for (const x in tot) tot[x] += k.b[x]; });
  $('#artStats').innerHTML = balHTML('الفلوس', tot.cash, dh) + balHTML('الذهب', tot.gold, gr) + balHTML('الفضة', tot.silver, gr);
  const items = all.filter(({ a }) => !q || a.f.name.toLowerCase().replace(/\s/g, '').includes(q) || (a.f.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '§')).sort((x, y) => y.a.u - x.a.u);
  $('#list').innerHTML = items.length ? items.map(({ a, k }) => `<button class="card cust art" data-art="${esc(a.id)}"><span class="nm">${esc(a.f.name)}</span><span class="lt">${a.p.length ? fdate(a.p[a.p.length - 1].at) : ''}</span><span class="ph">${esc(a.f.phone || '—')}</span><span></span><span class="chips-b">${artChips(k.b)}</span></button>`).join('')
    : `<div class="empty">${all.length ? 'لا توجد نتائج' : 'لا يوجد حرفيون بعد.<br>اضغط «حرفي جديد» لفتح أول كناش.'}</div>`;
}
let curArt = null;
function openArt(id) { curArt = id; renderArt(); if (current !== 'art') go('art'); }
function renderArt() {
  const a = S.cs.get(curArt); if (!a) return;
  const k = artCalc(a);
  const rows = k.rows.slice().reverse().map(({ p, n }) => `<tr class="${p.v ? 'v' : ''}" data-m="${esc(p.id)}"><td class="n">${n}</td><td class="d">${fdate(p.at)}<br>${ftime(p.at)}</td><td><span class="dir d-${p.dir}">${ic(p.dir === 'give' ? 'up' : 'down')} ${DIR_TXT[p.dir]}</span><span class="kind k-${p.k === 'cash' ? 'cash' : p.k}">${ART_K[p.k]}</span></td><td class="a">${artDetail(p)}${p.ph ? ' ' + ic('camera') : ''}${p.v ? '<span class="note">ملغاة</span>' : p.n ? `<span class="note">${esc(p.n)}</span>` : ''}</td></tr>`).join('');
  $('#v-art').innerHTML = `${a.del ? '<div class="banner bad">هذا الكناش محذوف</div>' : ''}
  <div class="rcpt"><div class="rh gold"><div class="ar">${esc(a.f.name)}</div><div class="sv">كناش الحرفي · <span dir="ltr">${esc(a.f.phone || '')}</span></div></div><div class="rb">
    ${a.f.photo || a.f.desc ? `<div class="prod" ${a.f.photo ? 'data-a="photo"' : ''}>${a.f.photo ? `<img data-ph="${esc(a.f.photo)}" alt="">` : ''}<span style="white-space:pre-wrap">${esc(a.f.desc || '')}</span></div>` : ''}
    <div class="bals">${balHTML('الفلوس', k.b.cash, dh)}${balHTML('الذهب', k.b.gold, gr)}${balHTML('الفضة', k.b.silver, gr)}</div>
    ${a.del ? '' : `<div class="acts2"><button class="btn give" data-a="give">${ic('up')} أعطيته</button><button class="btn take" data-a="take">${ic('down')} أعطاني</button></div>`}
    <table class="pay mv"><thead class="gold"><tr><th>رقم</th><th>التاريخ</th><th>العملية</th><th>التفاصيل</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="muted" style="padding:16px">لا توجد عمليات بعد</td></tr>'}</tbody></table>
  </div></div>
  ${a.del ? '' : `<div class="acts"><button class="btn" data-a="send">${ic('share')} كشف الحساب</button><button class="btn" data-a="more">خيارات أخرى</button></div>`}
  <div class="row"><button class="btn wide" data-a="back">رجوع للقائمة</button></div>
  <p class="muted" style="text-align:center">الأحدث في الأعلى · اضغط على أي عملية لرؤية تفاصيلها</p>`;
  hydrateImgs($('#v-art'));
}
$('#v-art').addEventListener('click', e => {
  const a = S.cs.get(curArt); if (!a) return;
  const act = e.target.closest('[data-a]')?.dataset.a, tr = e.target.closest('tr[data-m]');
  if (act === 'give' || act === 'take') moveDialog(a, act);
  else if (act === 'send') artSend(a);
  else if (act === 'more') artMore(a);
  else if (act === 'photo') photoViewer(a.f.photo, a.f.name);
  else if (act === 'back') back();
  else if (tr) moveDetail(a, tr.dataset.m);
});
function moveDialog(a, dir) {
  const pp = photoPicker('mv', '', 'صورة (اختياري)');
  sheet(`<h3><span class="dir d-${dir}">${ic(dir === 'give' ? 'up' : 'down')} ${DIR_TXT[dir]}</span> — ${esc(a.f.name)}</h3>
  <label>النوع</label><div class="seg4" id="mk">${Object.entries(ART_K).map(([key, v], i) => `<button type="button" data-k="${key}" class="${i ? '' : 'on'}">${v}</button>`).join('')}</div>
  <div id="w-g" hidden><label for="mg">الوزن بالغرام *</label><input id="mg" inputmode="decimal" placeholder="0,00">
    <div id="w-kar"><label for="mkar">العيار</label><select id="mkar"><option value="">—</option><option>18</option><option>21</option><option>24</option></select></div>
    <label>الحالة</label><div class="seg4 seg3" id="mst"><button type="button" data-s="new">جديد</button><button type="button" data-s="old">قديم</button><button type="button" data-s="" class="on">—</button></div></div>
  <div id="w-a"><label for="ma" id="mal">المبلغ (درهم) *</label><input id="ma" inputmode="decimal" placeholder="0"></div>
  <div id="w-d" hidden><label for="md" id="mdl">الوصف</label><input id="md" maxlength="80"></div>
  <label for="mn">ملاحظة (اختياري)</label><input id="mn" maxlength="60">
  <label>صورة (اختياري)</label>${pp.html}
  <p class="muted">التاريخ والوقت: ${fdate(Date.now())} ${ftime(Date.now())}</p>
  <div class="row"><button class="btn pri gold" data-ok>حفظ</button><button class="btn" data-no>إلغاء</button></div>`, (el, close) => {
    let kind = 'cash', st = '';
    const getPhoto = pp.init(el);
    const set = () => {
      const metal = kind === 'gold' || kind === 'silver';
      el.querySelector('#w-g').hidden = !metal; el.querySelector('#w-kar').hidden = kind !== 'gold';
      el.querySelector('#w-a').hidden = metal; el.querySelector('#w-d').hidden = kind === 'cash';
      el.querySelector('#mal').textContent = kind === 'item' ? 'القيمة بالدرهم (اختياري — تُحسب في الفلوس)' : 'المبلغ (درهم) *';
      el.querySelector('#mdl').textContent = kind === 'item' ? 'الوصف *' : 'الوصف (اختياري، مثلاً: سلسلة، كاسر)';
    };
    el.querySelector('#mk').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; el.querySelectorAll('#mk button').forEach(x => x.classList.toggle('on', x === b)); set(); });
    el.querySelector('#mst').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st = b.dataset.s; el.querySelectorAll('#mst button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const metal = kind === 'gold' || kind === 'silver';
      const g = metal ? num(el.querySelector('#mg').value) : 0;
      const rawA = el.querySelector('#ma').value.trim(), am = metal ? 0 : rawA ? num(rawA) : 0;
      const d = kind === 'cash' ? '' : el.querySelector('#md').value.trim();
      if (metal && !(g > 0)) { el.querySelector('#mg').focus(); return toast('أدخل الوزن بالغرام'); }
      if (kind === 'cash' && !(am > 0)) { el.querySelector('#ma').focus(); return toast('أدخل المبلغ'); }
      if (kind === 'item' && !d) { el.querySelector('#md').focus(); return toast('اكتب الوصف'); }
      if (!(am >= 0)) return toast('القيمة غير صحيحة');
      const ph = await getPhoto(); close();
      a.p.push(normP({ id: uid(), at: Date.now(), dir, k: kind, g, a: am, kar: kind === 'gold' ? el.querySelector('#mkar').value : '', st: metal ? st : '', d, ph, n: el.querySelector('#mn').value.trim() }));
      await save(a); renderArt(); toast('تم التسجيل ✓');
    };
  });
}
function moveDetail(a, id) {
  const p = a.p.find(x => x.id === id); if (!p) return;
  sheet(`<h3><span class="dir d-${p.dir}">${ic(p.dir === 'give' ? 'up' : 'down')} ${DIR_TXT[p.dir]}</span> — ${ART_K[p.k]}${p.v ? ' <span class="tag late">ملغاة</span>' : ''}</h3>
  <p>${fdate(p.at)} — ${ftime(p.at)}</p><p><b>${artDetail(p)}</b></p>
  ${p.n ? `<p><b>ملاحظة:</b> ${esc(p.n)}</p>` : ''}${p.v ? `<p class="muted">أُلغيت ${fdate(p.va)}${p.vr ? ' — ' + esc(p.vr) : ''}</p>` : ''}
  ${p.ph ? `<img data-ph="${esc(p.ph)}" alt="" style="width:100%;border-radius:12px;margin-top:8px;display:block">` : ''}
  <div class="row">${p.v || a.del ? '' : '<button class="btn red" data-void>إلغاء العملية</button>'}<button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => {
    hydrateImgs(el); el.querySelector('[data-x]').onclick = close;
    const v = el.querySelector('[data-void]');
    if (v) v.onclick = async () => {
      close(); if (!await guard('إلغاء عملية')) return;
      sheet(`<h3>إلغاء العملية</h3><p class="muted">تبقى مشطوبة في الكناش ولا تُحسب.</p><label for="vr">السبب</label><input id="vr" maxlength="60"><div class="row"><button class="btn red" data-ok>إلغاء العملية</button><button class="btn" data-no>رجوع</button></div>`, (e2, c2) => {
        e2.querySelector('[data-no]').onclick = c2;
        e2.querySelector('[data-ok]').onclick = async () => { p.v = 1; p.va = Date.now(); p.vr = e2.querySelector('#vr').value.trim(); c2(); await save(a); renderArt(); toast('تم الإلغاء'); };
      });
    };
  });
}
function artForm(a) {
  const f = a?.f || {}, pp = photoPicker('artp', f.photo, 'صورة (اختياري)');
  return { pp, html: `<label for="an">الاسم *</label><input id="an" value="${esc(f.name)}" maxlength="60" autocomplete="off">
  <label for="aph">رقم الهاتف (اختياري)</label><input id="aph" value="${esc(f.phone)}" inputmode="tel" dir="ltr" style="text-align:right" maxlength="20">
  <label for="ad">ملاحظات (الحرفة، العنوان…)</label><textarea id="ad" rows="2" maxlength="300">${esc(f.desc)}</textarea>
  <label>صورة</label>${pp.html}` };
}
function artEdit(a) {
  const form = artForm(a);
  sheet(`<h3>${a ? 'تعديل الحرفي' : 'حرفي جديد'}</h3>${form.html}<div class="row"><button class="btn pri gold" data-ok>حفظ</button><button class="btn" data-no>إلغاء</button></div>`, (el, close) => {
    const getPhoto = form.pp.init(el);
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const v = { name: el.querySelector('#an').value.trim(), phone: el.querySelector('#aph').value.trim(), desc: el.querySelector('#ad').value.trim(), total: 0, every: 0 };
      if (!v.name) return toast('أدخل الاسم');
      if (v.phone && v.phone.replace(/\D/g, '').length < 9) return toast('رقم الهاتف غير صحيح (أو اتركه فارغاً)');
      v.photo = await getPhoto(); close(); const now = Date.now();
      if (a) { a.f = v; a.fat = now; await save(a); renderArt(); toast('تم الحفظ ✓'); }
      else { const n = norm({ id: uid(), kind: 'art', f: v, fat: now, c: now, p: [] }); await save(n); openArt(n.id); }
    };
  });
}
function artMore(a) {
  sheet(`<h3>${esc(a.f.name)}</h3><div class="stack"><button class="btn" data-m="edit">${ic('pencil')} تعديل المعلومات</button>
  ${a.f.phone ? '<button class="btn" data-m="wa">فتح محادثة واتساب</button>' : ''}
  <button class="btn red" data-m="del">حذف الكناش</button><button class="btn" data-m="x">رجوع</button></div>`, (el, close) => el.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; close();
    if (m === 'edit') artEdit(a);
    else if (m === 'wa') openWA(a, artWaText(a));
    else if (m === 'del') {
      if (!await guard('حذف الكناش')) return;
      if (!await ask('حذف الكناش', `سيُحذف كناش <b>${esc(a.f.name)}</b>. يبقى موجوداً في النسخ الاحتياطية اليومية على Drive.`, 'حذف', true)) return;
      a.del = 1; a.dat = Date.now(); await save(a); toast('تم الحذف'); back();
    }
  }));
}
function artWaText(a) {
  const b = artCalc(a).b, line = (l, v, f) => balState(v) ? `${l}: ${f(Math.abs(v))} (${BAL_TXT[balState(v)]})` : `${l}: متعادل`;
  return `${SHOP.ar}\nكشف الحساب — ${a.f.name}\n${line('الفلوس', b.cash, dh)}\n${line('الذهب', b.gold, gr)}\n${line('الفضة', b.silver, gr)}`;
}
const artPhotos = a => { const out = []; if (a.f.photo) out.push({ id: a.f.photo, cap: a.f.name }); artCalc(a).rows.forEach(({ p, n }) => { if (p.ph) out.push({ id: p.ph, cap: `${n} · ${DIR_TXT[p.dir]} · ${fdate(p.at)}${p.v ? ' (ملغاة)' : ''}`, sub: ART_K[p.k] + ' — ' + artDetail(p) }); }); return out; };
function artPages(a, issuedAt) {
  const W = 1240, H = 1754, k = artCalc(a), rows = k.rows, pages = [];
  const cols = [[1170, 1090, 'رقم'], [1090, 860, 'التاريخ'], [860, 690, 'العملية'], [690, 70, 'التفاصيل']];
  let i = 0, pageNo = 0;
  do {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    let y;
    if (pageNo === 0) {
      drawHeader(x, W, 260);
      txt(x, SHOP.ar, W / 2, 120, `700 80px ${FONT_RQ}`, '#1d1203');
      txt(x, 'كشف حساب الحرفي', W / 2, 200, `800 40px ${FONT_AR}`, '#3d2a08');
      txt(x, a.f.name, W - 70, 330, `800 40px ${FONT_AR}`, '#1d1203', 'right', 700);
      txt(x, a.f.phone || '', 70, 330, `600 30px ${FONT_AR}`, '#5a3e0a', 'left', 400);
      txt(x, `بتاريخ ${fdate(issuedAt)} — ${ftime(issuedAt)}`, W - 70, 375, `500 24px ${FONT_AR}`, '#7a6a4d', 'right');
      [['الفلوس', k.b.cash, dh], ['الذهب', k.b.gold, gr], ['الفضة', k.b.silver, gr]].forEach(([l, v, f], j) => {
        const s = balState(v), X = 1170 - (j + 1) * 360 + 10, Y = 405;
        rr(x, X, Y, 340, 140, 18); x.fillStyle = s > 0 ? '#e8f0fa' : s < 0 ? '#fdeeee' : '#f4f4f4'; x.fill(); x.strokeStyle = s > 0 ? '#1d5fa8' : s < 0 ? '#b3261e' : '#999'; x.lineWidth = 2.5; x.stroke();
        txt(x, l, X + 170, Y + 40, `700 28px ${FONT_AR}`, '#3d2a08');
        fit(x, s ? f(Math.abs(v)) : '—', X + 170, Y + 92, 40, FONT_AR, s > 0 ? '#174a85' : s < 0 ? '#8c1d18' : '#555', 'center', 310, 800);
        txt(x, BAL_TXT[s], X + 170, Y + 126, `700 22px ${FONT_AR}`, s > 0 ? '#174a85' : s < 0 ? '#8c1d18' : '#555');
      });
      y = 580;
    } else {
      x.fillStyle = goldGrad(x, 0, 0, W, 110); x.fillRect(0, 0, W, 110);
      txt(x, `${SHOP.ar} — ${a.f.name} (تابع)`, W / 2, 70, `700 34px ${FONT_AR}`, '#1d1203', 'center', 1100);
      y = 150;
    }
    const rh = 52, headH = 56, maxRows = Math.floor((H - 110 - y - headH) / rh), slice = rows.slice(i, i + maxRows);
    rr(x, 70, y, 1100, headH + rh * Math.max(slice.length, 1), 16); x.fillStyle = '#fff'; x.fill();
    x.fillStyle = goldGrad(x, 70, y, 1170, y + headH); x.fillRect(70, y, 1100, headH);
    cols.forEach(([p1, p2, t]) => txt(x, t, (p1 + p2) / 2, y + 38, `800 26px ${FONT_AR}`, '#1d1203'));
    slice.forEach((r, j) => {
      const Y = y + headH + j * rh, cy = Y + rh / 2 + 9, p = r.p, col = p.v ? '#aaa' : '#111';
      if (j % 2) { x.fillStyle = '#fbf8ee'; x.fillRect(70, Y, 1100, rh); }
      txt(x, String(r.n), 1130, cy, `800 24px ${FONT_AR}`, '#8a6418');
      txt(x, `${fdate(p.at)}  ${ftime(p.at)}`, 975, cy, `500 22px ${FONT_AR}`, col);
      txt(x, DIR_TXT[p.dir], 775, cy, `800 24px ${FONT_AR}`, p.v ? '#aaa' : p.dir === 'give' ? '#174a85' : '#1d5b21');
      txt(x, ART_K[p.k] + ' — ' + artDetail(p).replace(/[⁦⁩]/g, '') + (p.v ? ' (ملغاة)' : ''), 670, cy, `600 22px ${FONT_AR}`, col, 'right', 580);
      if (p.v) { x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(90, cy - 7); x.lineTo(1080, cy - 7); x.stroke(); }
    });
    if (!slice.length) txt(x, 'لا توجد عمليات', W / 2, y + headH + 34, `500 24px ${FONT_AR}`, '#777');
    rr(x, 70, y, 1100, headH + rh * Math.max(slice.length, 1), 16); x.strokeStyle = '#8a6418'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = goldGrad(x, 0, H - 80, W, H); x.fillRect(0, H - 80, W, 80);
    txt(x, `${SHOP.addrAr}  ·  ${SHOP.phone}`, W / 2, H - 30, `700 24px ${FONT_AR}`, '#1d1203');
    pages.push(cv); i += maxRows; pageNo++;
  } while (i < rows.length);
  return pages;
}
async function artPDF(a, withPhotos) {
  await fontsReady();
  const pages = artPages(a, Date.now());
  if (withPhotos) pages.push(...await photoPages(a, artPhotos(a)));
  const imgs = []; for (const p of pages) imgs.push(await jpeg(p));
  return new File([makePDF(imgs)], `Compte_${safeName(a.f.name)}_${today()}.pdf`, { type: 'application/pdf' });
}
const artSend = a => sendDialog(a, 'كشف الحساب', { what: 'كشف الحساب (PDF)', build: w => artPDF(a, w), photos: artPhotos(a).length, wa: artWaText(a) });

/* ---------- QR ---------- */
function baseURL() { const u = new URL(location.href); u.hash = ''; u.search = ''; u.pathname = u.pathname.replace(/index\.html$/, ''); return u.href; }
async function codeURL(c) { return baseURL() + '#c=' + await enc(pack(c)); }
function qrCanvas(text, px) {
  const q = new window.QRCodeLib(-1, window.QRErrorCorrectLevel.M); q.addData(text); q.make();
  const n = q.getModuleCount(), quiet = 4, s = Math.max(2, Math.floor(px / (n + quiet * 2)));
  const cv = document.createElement('canvas'); cv.width = cv.height = s * (n + quiet * 2);
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + quiet) * s, (r + quiet) * s, s, s);
  return cv;
}
async function qrDialog(c) {
  const cv = qrCanvas(await codeURL(c), 600);
  sheet(`<h3>رمز ${esc(c.f.name)}</h3><p class="muted">آخر نسخة: ${calc(c).count} عملية</p><div class="qrshow" id="qrs"></div><div class="row"><button class="btn dark" data-ok>إغلاق</button></div>`, (el, close) => { el.querySelector('#qrs').appendChild(cv); el.querySelector('[data-ok]').onclick = close; });
}

/* ---------- PDF ---------- */
const FONT_AR = 'Tajawal, "Noto Naskh Arabic", "Noto Sans Arabic", sans-serif';
const FONT_RQ = '"Aref Ruqaa", "Noto Naskh Arabic", serif';
const FONT_FR = '"Cormorant Garamond", Georgia, serif';
async function fontsReady() { try { await Promise.all(['700 40px "Aref Ruqaa"', '400 30px Tajawal', '700 30px Tajawal', '800 30px Tajawal', '700 30px "Cormorant Garamond"', 'italic 600 30px "Cormorant Garamond"'].map(f => document.fonts.load(f, 'عبد Ab'))); } catch { } }
function goldGrad(x, x0, y0, x1, y1) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fbefc0'); g.addColorStop(.35, '#e6c873'); g.addColorStop(.55, '#f6e3a3'); g.addColorStop(1, '#c99a3c'); return g; }
function rr(x, X, Y, W, H, r) { x.beginPath(); x.roundRect(X, Y, W, H, r); }
function txt(x, s, X, Y, font, color = '#2a1f0e', align = 'center', maxW) {
  x.font = font; x.fillStyle = color; x.textAlign = align; x.direction = /[؀-ۿ]/.test(s) ? 'rtl' : 'ltr';
  if (maxW) { let t = s; while (x.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -1); if (t !== s) t = t.slice(0, -1) + '…'; s = t; }
  x.fillText(s, X, Y);
}
function fit(x, s, X, Y, size, fam, color, align, maxW, weight = 700) { let z = size; x.font = `${weight} ${z}px ${fam}`; while (x.measureText(s).width > maxW && z > 12) { z -= 2; x.font = `${weight} ${z}px ${fam}`; } txt(x, s, X, Y, `${weight} ${z}px ${fam}`, color, align); }
function wrap(x, s, maxW, font) { x.font = font; const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const w of para.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }
function corner(x, cx, cy, sx, sy) { x.save(); x.translate(cx, cy); x.scale(sx, sy); x.strokeStyle = '#5a3e0a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 90); x.lineTo(0, 0); x.lineTo(90, 0); x.stroke(); x.beginPath(); x.moveTo(14, 60); x.quadraticCurveTo(14, 14, 60, 14); x.stroke(); x.beginPath(); x.arc(30, 30, 8, 0, 7); x.stroke(); x.restore(); }
function drawHeader(x, W, h) {
  x.fillStyle = goldGrad(x, 0, 0, W, h); x.fillRect(0, 0, W, h);
  x.strokeStyle = '#5a3e0a'; x.lineWidth = 4; x.strokeRect(22, 22, W - 44, h - 44);
  corner(x, 34, 34, 1, 1); corner(x, W - 34, 34, -1, 1); corner(x, 34, h - 34, 1, -1); corner(x, W - 34, h - 34, -1, -1);
}
function page1(c, k, issuedAt) {
  const W = 1240, H = 1754, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const HH = 420; drawHeader(x, W, HH);
  fit(x, SHOP.ar, 900, 175, 92, FONT_RQ, '#1d1203', 'center', 540);
  x.fillStyle = '#5a3e0a'; x.fillRect(612, 80, 3, 120);
  fit(x, SHOP.fr1, 330, 118, 62, FONT_FR, '#1d1203', 'center', 500); fit(x, SHOP.fr2, 330, 186, 62, FONT_FR, '#1d1203', 'center', 500);
  fit(x, SHOP.services, W / 2, 255, 36, FONT_AR, '#1d1203', 'center', 1080, 800);
  fit(x, SHOP.servicesFr, W / 2, 300, 30, FONT_FR, '#2a1a04', 'center', 1080);
  fit(x, SHOP.addrAr, 900, 350, 24, FONT_AR, '#2a1a04', 'center', 520); fit(x, SHOP.addrFr, 330, 350, 24, FONT_FR, '#2a1a04', 'center', 520);
  rr(x, W / 2 - 190, 360, 380, 50, 25); x.fillStyle = '#fff8'; x.fill(); x.strokeStyle = '#5a3e0a'; x.lineWidth = 2.5; x.stroke();
  txt(x, SHOP.phone, W / 2 + 20, 397, `800 34px ${FONT_AR}`, '#1d1203');
  x.save(); x.translate(W / 2 - 150, 368); x.scale(1.4, 1.4); x.strokeStyle = '#1d1203'; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(new Path2D('M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z')); x.restore();
  // meta
  txt(x, `إيصال رقم ${k.count}`, W - 70, 470, `800 28px ${FONT_AR}`, '#8a6418', 'right');
  txt(x, `تاريخ الإصدار: ${fdate(issuedAt)} — ${ftime(issuedAt)}`, 70, 470, `500 24px ${FONT_AR}`, '#7a6a4d', 'left');
  if (c.nd && c.s === 'open') txt(x, `الدفعة القادمة: ${fdate(c.nd)}`, W / 2 + 60, 470, `800 26px ${FONT_AR}`, lateDays(c) ? '#b3261e' : '#1d5fa8');
  // fields
  const box = (X, Y, w, h) => { rr(x, X, Y, w, h, 18); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#c99a3c'; x.lineWidth = 2.5; x.stroke(); };
  box(640, 495, 530, 84); txt(x, 'الزبون:', 1145, 550, `800 32px ${FONT_AR}`, '#2a1f0e', 'right'); txt(x, c.f.name, 1020, 550, `500 32px ${FONT_AR}`, '#000', 'right', 360);
  box(70, 495, 540, 84); txt(x, 'الهاتف:', 585, 550, `800 32px ${FONT_AR}`, '#2a1f0e', 'right'); txt(x, c.f.phone || '—', 120, 550, `500 32px ${FONT_AR}`, '#000', 'left', 330);
  box(70, 598, 1100, 138);
  const dl = wrap(x, c.f.desc || '—', 1040, `500 26px ${FONT_AR}`).slice(0, 4);
  dl.forEach((l, i) => txt(x, l, 1140, 640 + i * 30, `500 26px ${FONT_AR}`, '#222', 'right'));
  // amount band
  rr(x, 70, 756, 1100, 84, 22); x.fillStyle = goldGrad(x, 70, 756, 1170, 840); x.fill(); x.strokeStyle = '#8a6418'; x.lineWidth = 2.5; x.stroke();
  txt(x, k.hasTotal ? 'المبلغ المطلوب:' : 'مجموع ما جمع:', 1135, 811, `800 38px ${FONT_AR}`, '#1d1203', 'right'); fit(x, dh(k.hasTotal ? k.total : k.paid), 110, 811, 38, FONT_AR, '#1d1203', 'left', 600, 800);
  // table
  const tX = 70, tW = 1100, tY = 862, headH = 64;
  const footTop = H - 150, sumH = 110, stampH = 200;
  const rowsN = Math.max(k.rows.length, 6), avail = footTop - 30 - stampH - sumH - (tY + headH);
  const rh = Math.min(56, avail / rowsN);
  const cols = [[1170, 1060, 'رقم'], [1060, 720, 'التاريخ'], [720, 390, 'الدفعة'], [390, 70, k.hasTotal ? 'الباقي' : 'المجموع']];
  rr(x, tX, tY, tW, headH + rh * rowsN, 18); x.fillStyle = '#fff'; x.fill();
  x.save(); rr(x, tX, tY, tW, headH + rh * rowsN, 18); x.clip();
  x.fillStyle = goldGrad(x, tX, tY, tX + tW, tY + headH); x.fillRect(tX, tY, tW, headH);
  x.restore();
  cols.forEach(([a, b, t]) => txt(x, t, (a + b) / 2, tY + 44, `800 32px ${FONT_AR}`, '#1d1203'));
  x.strokeStyle = '#c99a3c'; x.lineWidth = 1.5;
  for (let i = 0; i <= rowsN; i++) { x.beginPath(); x.moveTo(tX, tY + headH + i * rh); x.lineTo(tX + tW, tY + headH + i * rh); x.stroke(); }
  [1060, 720, 390].forEach(cx => { x.beginPath(); x.moveTo(cx, tY); x.lineTo(cx, tY + headH + rh * rowsN); x.stroke(); });
  rr(x, tX, tY, tW, headH + rh * rowsN, 18); x.lineWidth = 2.5; x.strokeStyle = '#8a6418'; x.stroke();
  const fs = Math.max(16, Math.min(28, rh * .5));
  for (let i = 0; i < rowsN; i++) {
    const y = tY + headH + i * rh + rh / 2 + fs * .36, r = k.rows[i];
    txt(x, String(i + 1), 1115, y, `800 ${fs}px ${FONT_AR}`, '#8a6418');
    if (!r) continue;
    const col = r.p.v ? '#aaa' : r.p.t === 'out' ? '#b3261e' : '#111';
    txt(x, `${fdate(r.p.at)}  ${ftime(r.p.at)}`, 890, y, `500 ${fs}px ${FONT_AR}`, col);
    const lbl = r.p.t === 'out' ? '− ' + money(r.p.a) + ' (إرجاع)' : r.p.k === 'cash' ? money(r.p.a) : payLabel(r.p) + (r.p.a > 0 ? ' — ' + money(r.p.a) : '');
    txt(x, lbl + (r.p.v ? ' (ملغاة)' : ''), 555, y, `700 ${r.p.k === 'cash' ? fs : fs * .85}px ${FONT_AR}`, col, 'center', 320);
    txt(x, r.p.v ? '—' : money(k.hasTotal ? r.rem : r.cum), 230, y, `700 ${fs}px ${FONT_AR}`, col);
    if (r.p.v) { x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(400, y - fs * .3); x.lineTo(1050, y - fs * .3); x.stroke(); }
  }
  // summary
  const sY = tY + headH + rh * rowsN + 24;
  rr(x, 640, sY, 530, 84, 18); x.fillStyle = '#fbf6e6'; x.fill(); x.strokeStyle = '#c99a3c'; x.lineWidth = 2; x.stroke();
  fit(x, (k.hasTotal ? 'مجموع المدفوع: ' : 'مجموع ما جمع: ') + dh(k.paid), 905, sY + 54, 32, FONT_AR, '#1d1203', 'center', 500, 800);
  if (k.hasTotal) {
    const done = k.rem <= 0.005 || c.s === 'closed';
    rr(x, 70, sY, 540, 84, 18); x.fillStyle = done ? '#e8f4e8' : '#fdeeee'; x.fill(); x.strokeStyle = done ? '#2e7d32' : '#b3261e'; x.stroke();
    fit(x, k.rem <= 0.005 ? (k.rem < -0.005 ? 'زائد للزبون: ' + dh(-k.rem) : 'خالص — لا يوجد باقي') : 'الباقي: ' + dh(k.rem), 340, sY + 54, 32, FONT_AR, done ? '#1d5b21' : '#8c1d18', 'center', 500, 800);
  } else {
    rr(x, 70, sY, 540, 84, 18); x.fillStyle = '#fbf6e6'; x.fill(); x.strokeStyle = '#c99a3c'; x.stroke();
    txt(x, 'عدد الدفعات: ' + c.p.filter(p => !p.v).length, 340, sY + 54, `800 32px ${FONT_AR}`, '#1d1203');
  }
  // stamp + thanks
  const bY = footTop - 30 - stampH + 10;
  rr(x, 700, bY, 470, stampH - 20, 22); x.strokeStyle = '#8a6418'; x.lineWidth = 2.5; x.stroke();
  txt(x, 'ختم المحل', 935, bY + 50, `700 32px ${FONT_AR}`, '#5a3e0a');
  if (c.s === 'closed') { x.save(); x.translate(935, bY + 120); x.rotate(-.12); x.strokeStyle = '#2e7d32'; x.lineWidth = 4; rr(x, -130, -36, 260, 64, 10); x.stroke(); txt(x, 'مكتمل', 0, 14, `800 40px ${FONT_AR}`, '#2e7d32'); x.restore(); }
  txt(x, 'Merci pour votre confiance', 360, bY + 55, `italic 600 46px ${FONT_FR}`, '#6b4a12');
  x.strokeStyle = '#8a6418'; x.lineWidth = 2; x.beginPath(); x.moveTo(170, bY + 82); x.lineTo(550, bY + 82); x.stroke();
  txt(x, 'شكراً على ثقتكم', 360, bY + 155, `700 58px ${FONT_RQ}`, '#6b4a12');
  // footer
  x.fillStyle = goldGrad(x, 0, footTop, W, H); x.fillRect(0, footTop, W, H - footTop);
  x.strokeStyle = '#5a3e0a'; x.lineWidth = 4; x.strokeRect(22, footTop + 18, W - 44, H - footTop - 40);
  txt(x, SHOP.footer, W / 2, footTop + 65, `700 28px ${FONT_AR}`, '#1d1203', 'center', 1100);
  txt(x, 'آخر إيصال يلغي جميع الإيصالات السابقة · شكراً لتفهمكم', W / 2, footTop + 108, `700 24px ${FONT_AR}`, '#3d2c0c');
  return cv;
}
function page2(c, k, issuedAt, url) {
  const W = 1240, H = 1754, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  drawHeader(x, W, 230);
  txt(x, SHOP.ar, W / 2, 125, `700 80px ${FONT_RQ}`, '#1d1203');
  txt(x, `${SHOP.fr1} ${SHOP.fr2}`, W / 2, 185, `700 40px ${FONT_FR}`, '#1d1203');
  txt(x, 'رمز الزبون الخاص بك', W / 2, 340, `800 54px ${FONT_AR}`);
  txt(x, c.f.name, W / 2, 410, `500 38px ${FONT_AR}`, '#5a3e0a', 'center', 1000);
  const q = qrCanvas(url, 820), S2 = q.width, X = (W - S2) / 2, Y = 460;
  rr(x, X - 24, Y - 24, S2 + 48, S2 + 48, 28); x.fillStyle = goldGrad(x, X, Y, X + S2, Y + S2); x.fill();
  x.imageSmoothingEnabled = false; x.drawImage(q, X, Y);
  const tY = Y + S2 + 90;
  txt(x, 'قدّم هذا الرمز في كل زيارة للمحل', W / 2, tY, `800 40px ${FONT_AR}`);
  txt(x, 'رمز مشفّر ومحمي — لا يُقرأ إلا داخل تطبيق المحل', W / 2, tY + 60, `500 30px ${FONT_AR}`, '#7a6a4d');
  txt(x, `إيصال رقم ${k.count} · ${fdate(issuedAt)} ${ftime(issuedAt)} · آخر إيصال يلغي ما قبله`, W / 2, tY + 110, `500 28px ${FONT_AR}`, '#7a6a4d');
  x.fillStyle = goldGrad(x, 0, H - 90, W, H); x.fillRect(0, H - 90, W, 90);
  txt(x, `${SHOP.addrAr}  ·  ${SHOP.phone}`, W / 2, H - 35, `700 28px ${FONT_AR}`, '#1d1203');
  return cv;
}
async function jpeg(cv) { const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); return { bytes: new Uint8Array(await b.arrayBuffer()), w: cv.width, h: cv.height }; }
function makePDF(imgs) {
  const parts = []; let len = 0; const offs = [];
  const push = b => { if (typeof b === 'string') b = te.encode(b); parts.push(b); len += b.length; };
  const obj = (i, body) => { offs[i] = len; push(`${i} 0 obj\n`); body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%âãÏÓ\n');
  const n = imgs.length, PW = 595.28, PH = 841.89;
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push(`<< /Type /Pages /Kids [${imgs.map((_, k) => `${3 + k * 3} 0 R`).join(' ')}] /Count ${n} >>`));
  imgs.forEach((j, k) => {
    const p = 3 + k * 3, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(p, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
    obj(p + 1, () => push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(p + 2, () => { push(`<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.bytes.length} >>\nstream\n`); push(j.bytes); push('\nendstream'); });
  });
  const total = 3 + n * 3, xr = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
const safeName = s => s.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 40) || 'client';
// photos of the file, collected in order: product first, then each payment
function photoList(c) {
  const out = [];
  if (c.f.photo) out.push({ id: c.f.photo, cap: 'صورة المنتوج' });
  calc(c).rows.forEach(({ p, n }) => { if (p.ph) out.push({ id: p.ph, cap: `دفعة ${n} · ${fdate(p.at)}${p.v ? ' (ملغاة)' : ''}`, sub: payLabel(p) || (p.a ? dh(p.a) : '') }); });
  return out;
}
async function photoPages(c, list) {
  list = list || photoList(c); const pages = [];
  const imgs = [];
  for (const it of list) { const b = await Photos.bytes(it.id); if (b) { try { imgs.push({ ...it, bmp: await createImageBitmap(new Blob([b], { type: 'image/jpeg' })) }); } catch { } } }
  if (!imgs.length) return pages;
  const W = 1240, H = 1754, per = 6, cw = 520, ch = 420;
  for (let i = 0; i < imgs.length; i += per) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    drawHeader(x, W, 200);
    txt(x, SHOP.ar, W / 2, 112, `700 70px ${FONT_RQ}`, '#1d1203');
    txt(x, 'صور الملف', W / 2, 165, `800 34px ${FONT_AR}`, '#3d2a08');
    txt(x, c.f.name, W / 2, 262, `700 38px ${FONT_AR}`, '#5a3e0a', 'center', 1000);
    imgs.slice(i, i + per).forEach((im, j) => {
      const col = j % 2, row = Math.floor(j / 2), X = col ? 70 : 650, Y = 310 + row * 470;
      rr(x, X - 6, Y - 6, cw + 12, ch + 12, 16); x.fillStyle = '#fbf6e6'; x.fill(); x.strokeStyle = '#c99a3c'; x.lineWidth = 2; x.stroke();
      const sc = Math.min(cw / im.bmp.width, ch / im.bmp.height), w = im.bmp.width * sc, h = im.bmp.height * sc;
      x.drawImage(im.bmp, X + (cw - w) / 2, Y + (ch - h) / 2, w, h);
      txt(x, im.cap, X + cw / 2, Y + ch + 34, `700 24px ${FONT_AR}`, '#2a1f0e', 'center', cw);
      if (im.sub) txt(x, im.sub, X + cw / 2, Y + ch + 62, `500 20px ${FONT_AR}`, '#7a6a4d', 'center', cw);
    });
    x.fillStyle = goldGrad(x, 0, H - 80, W, H); x.fillRect(0, H - 80, W, 80);
    txt(x, `${SHOP.addrAr}  ·  ${SHOP.phone}`, W / 2, H - 30, `700 26px ${FONT_AR}`, '#1d1203');
    pages.push(cv);
  }
  return pages;
}
async function receiptPDF(c, withPhotos) {
  await fontsReady();
  const k = calc(c), now = Date.now(), url = await codeURL(c);
  const pages = [page1(c, k, now), page2(c, k, now, url)];
  if (withPhotos) pages.push(...await photoPages(c));
  const imgs = []; for (const p of pages) imgs.push(await jpeg(p));
  return new File([makePDF(imgs)], `Recu_${safeName(c.f.name)}_${k.count}_${today()}.pdf`, { type: 'application/pdf' });
}
function download(file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
// the number as WhatsApp search finds it: digits without the leading 0 or country code (6XXXXXXXX)
function searchNum(p) { const d = intlPhone(p); return d.startsWith('212') ? d.slice(3) : p.replace(/\D/g, ''); }
function intlPhone(p) { let d = p.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 10 && d[0] === '0') d = '212' + d.slice(1); if (d.length === 9 && /^[5-7]/.test(d)) d = '212' + d; return d; }
function waText(c) { const k = calc(c); return `${SHOP.ar}\nمرحباً ${c.f.name}،\nإيصال رقم ${k.count}\n` + (k.hasTotal ? `المبلغ المطلوب: ${dh(k.total)}\nمجموع المدفوع: ${dh(k.paid)}\nالباقي: ${k.rem > 0.005 ? dh(k.rem) : 'خالص'}` : `مجموع ما جمع: ${dh(k.paid)}`) + (c.nd && c.s === 'open' ? `\nالدفعة القادمة: ${fdate(c.nd)}` : '') + `\nشكراً على ثقتكم.`; }
function openWA(c, text) { const a = document.createElement('a'); a.href = `https://wa.me/${intlPhone(c.f.phone)}?text=${encodeURIComponent(text || waText(c))}`; a.target = '_blank'; a.rel = 'noopener'; a.click(); }
function sendDialog(c, title = 'إرسال الإيصال', opt = {}) {
  let file = null, gen = 0;
  const nPh = opt.photos ?? photoList(c).length, buildPDF = opt.build || (w => receiptPDF(c, w));
  let withPhotos = nPh > 0 && (() => { try { return localStorage.getItem('pdfPhotos') !== '0'; } catch { return true; } })();
  const hasPhone = !!(c.f.phone || '').replace(/\D/g, '');
  sheet(`<h3>${esc(title)}</h3><p>أرسل ${opt.what || 'الإيصال الجديد (PDF + الرمز)'} إلى <b>${esc(c.f.name)}</b>${hasPhone ? ` · <span dir="ltr">${esc(c.f.phone)}</span>` : ''}</p>
  ${nPh ? `<label class="tgl"><input type="checkbox" id="wph" ${withPhotos ? 'checked' : ''}><span>إضافة صفحة الصور (${nPh})</span></label>` : ''}
  <p class="muted" id="pst">جاري تجهيز الملف…</p>
  <div class="stack"><button class="btn pri gold" data-s="share" disabled>مشاركة PDF${hasPhone ? ' عبر واتساب' : ''}</button>
  ${hasPhone ? `<p class="muted" style="margin:0">عند المشاركة يُنسخ رقم الزبون تلقائياً: في واتساب اضغط ${ic('search')} والصقه.</p>
  <button class="btn" data-s="wa">فتح محادثة الزبون في واتساب</button>` : '<p class="muted" style="margin:0">لا يوجد رقم هاتف: اختر المستلم يدوياً، أو احفظ الملف.</p>'}
  <button class="btn" data-s="dl" disabled>حفظ PDF في الهاتف</button>
  <button class="btn" data-s="x">لاحقاً</button></div>`, async (el, close) => {
    const build = async () => {
      const my = ++gen; file = null;
      el.querySelectorAll('[data-s=share],[data-s=dl]').forEach(b => b.disabled = true);
      el.querySelector('#pst').textContent = 'جاري تجهيز الملف…';
      try {
        const f = await buildPDF(withPhotos); if (my !== gen) return; file = f;
        el.querySelector('#pst').textContent = `جاهز (${Math.round(f.size / 1024)} KB)${hasPhone ? '. في واتساب اختر الزبون من القائمة.' : '.'}`;
        el.querySelectorAll('[data-s=share],[data-s=dl]').forEach(b => b.disabled = false);
      } catch (err) { console.error(err); el.querySelector('#pst').textContent = 'تعذر إنشاء الملف: ' + err.message; }
    };
    el.querySelector('#wph')?.addEventListener('change', e => { withPhotos = e.target.checked; try { localStorage.setItem('pdfPhotos', withPhotos ? '1' : '0'); } catch { } build(); });
    el.addEventListener('click', async e => {
      const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return;
      if (s === 'x') return close();
      if (s === 'wa') return openWA(c, opt.wa);
      if (!file) return;
      if (s === 'dl') return download(file);
      if (hasPhone) { const num = searchNum(c.f.phone); copyText(num).then(ok => ok && toast(`تم نسخ الرقم ${num} — الصقه في بحث واتساب`, 4000)); }
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: file.name }); } catch (err) { if (err.name !== 'AbortError') { download(file); toast('تعذرت المشاركة، تم حفظ الملف بدلها'); } }
      } else { download(file); toast('المشاركة غير مدعومة هنا — تم حفظ الملف، أرفقه في واتساب'); }
    });
    build();
  });
}

/* ---------- scanner ---------- */
let stream = null, scanTimer = null, detector = null, jsqrP = null;
const loadJsQR = () => jsqrP ??= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; s.onload = res; s.onerror = () => { jsqrP = null; rej(new Error('jsqr')); }; document.head.appendChild(s); });
async function getDetector() {
  if (detector) return detector;
  if ('BarcodeDetector' in window) { try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return detector = { detect: async src => (await d.detect(src))[0]?.rawValue }; } } catch { } }
  await loadJsQR();
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
  return detector = { detect: async src => { const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height; if (!w) return; const sc = Math.min(1, 1000 / Math.max(w, h)); cv.width = w * sc; cv.height = h * sc; x.drawImage(src, 0, 0, cv.width, cv.height); return window.jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height)?.data; } };
}
async function startScan() {
  go('scan'); $('#scanHint').textContent = 'وجّه الكاميرا نحو الرمز';
  try {
    const d = await getDetector();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    const v = $('#video'); v.srcObject = stream; await v.play();
    const tick = async () => { if (!stream) return; try { const r = await d.detect(v); if (r) { stopScan(); navigator.vibrate?.(80); history.replaceState({ v: 'list' }, ''); show('list'); return handleCode(r); } } catch { } scanTimer = setTimeout(tick, 220); };
    tick();
  } catch (e) { $('#scanHint').textContent = e.message === 'jsqr' ? 'القارئ يحتاج اتصالاً بالإنترنت أول مرة' : 'تعذر فتح الكاميرا — اسمح بالوصول إليها أو استعمل «من صورة»'; }
}
function stopScan() { clearTimeout(scanTimer); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
$('#scanBtn').onclick = startScan;
$('#scanCancel').onclick = back;
$('#scanFile').onclick = () => $('#scanImg').click();
$('#scanImg').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = await getDetector(); const img = await createImageBitmap(f); const r = await d.detect(img); if (!r) return toast('لم يتم العثور على رمز في الصورة'); stopScan(); history.replaceState({ v: 'list' }, ''); show('list'); handleCode(r); }
  catch { toast('تعذرت قراءة الصورة'); }
};
async function handleCode(text) {
  const lk = String(text).match(/#l=([A-Za-z0-9_-]+)/);
  if (lk) {
    let v; try { v = await dec(lk[1]); } catch (e) { return info('رمز ربط غير صالح', e.message === 'kid' ? 'كلمة سر هذا الهاتف تختلف عن كلمة سر الهاتف الرئيسي.' : 'هذا الرمز غير صالح.'); }
    if (await saveGas(v.u, v.s)) { toast('تم ربط هذا الهاتف بـ Drive ✓'); if (current === 'set') renderSettings(); }
    return;
  }
  const m = String(text).match(/#c=([A-Za-z0-9_-]+)/);
  if (!m) return info('رمز غير معروف', 'هذا الرمز ليس من إيصالات مجوهرات عبد الحنين.');
  let qr;
  try { qr = norm(await dec(m[1])); }
  catch (e) {
    return info(e.message === 'kid' ? 'كلمة سر مختلفة' : 'رمز مزوّر أو معدّل', e.message === 'kid' ? 'هذا الإيصال صدر بكلمة سر محل مختلفة عن كلمة سر هذا الهاتف. تأكد أن بصمة كلمة السر هي نفسها في الإعدادات على الهاتفين.' : '<b>لا تُكمل أي عملية.</b> هذا الرمز لم يصدر من تطبيق المحل أو تم تعديله.');
  }
  if (S.role !== 'main' && navigator.onLine && canAuto()) { try { await sync(false); } catch { } }
  const lc = S.cs.get(qr.id); let state;
  if (!lc) { await save(qr, true); await meta.set('dirty', true); scheduleSync(); state = 'imported'; }
  else { state = compare(lc, qr); if (state === 'newer' || state === 'diverged') { await save(merge(lc, qr), true); await meta.set('dirty', true); scheduleSync(); } }
  const now = S.cs.get(qr.id);
  openCust(qr.id, { state, qrCount: qr.p.length, localCount: now.p.length });
}

/* ---------- Google Drive sync ---------- */
const Drive = {
  tok: null, exp: 0, gisP: null, client: null,
  valid() { return !!this.tok && Date.now() < this.exp - 60e3; },
  loadGIS() { return this.gisP ??= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = res; s.onerror = () => { this.gisP = null; rej(new Error('gis')); }; document.head.appendChild(s); }); },
  async auth(interactive) {
    if (this.valid()) return true;
    if (!S.clientId) throw new Error('noclient');
    if (!interactive) return false;
    // full-page redirect: popups do not return to an installed app on Android
    const state = uid(); await meta.set('oauthState', state);
    const p = new URLSearchParams({ client_id: S.clientId, redirect_uri: baseURL(), response_type: 'token', scope: SCOPE, include_granted_scopes: 'true', state });
    if (!S.gConnected) p.set('prompt', 'consent');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
    return new Promise(() => { });
  },
  async api(url, opt = {}) {
    const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + this.tok } });
    if (r.status === 401) { this.tok = null; meta.del('gtok'); throw new Error('auth'); }
    if (!r.ok) throw new Error('Drive ' + r.status);
    return r;
  },
  async find(q) { const r = await this.api(API + '/files?' + new URLSearchParams({ q, fields: 'files(id,name,modifiedTime)', pageSize: '200', spaces: 'drive' })); return (await r.json()).files || []; },
  async folder() {
    if (S.gFolder) return S.gFolder;
    let f = (await this.find(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`))[0];
    if (!f) f = await (await this.api(API + '/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json();
    S.gFolder = f.id; await meta.set('gFolder', f.id); return f.id;
  },
  async read(id) { return (await this.api(API + `/files/${id}?alt=media`)).text(); },
  async create(name, parent, content) {
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify({ name, parents: [parent], mimeType: 'application/json' })], { type: 'application/json' }));
    fd.append('file', new Blob([content], { type: 'application/json' }));
    return (await this.api(UP + '/files?uploadType=multipart&fields=id', { method: 'POST', body: fd })).json();
  },
  async update(id, content) { return this.api(UP + `/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content }); },
  async remove(id) { return this.api(API + `/files/${id}`, { method: 'DELETE' }); }
};
function setSync(st, err = '') {
  S.syncState = st; S.syncErr = err;
  $('#syncDot').className = 'dot ' + ({ ok: 'ok', busy: 'busy', 'need-auth': 'warn', offline: 'warn', err: 'err' }[st] || '');
  const b = $('#authBanner');
  if (st === 'need-auth' && !S.gas && S.clientId) b.innerHTML = `<button class="banner warn" style="width:100%;text-align:start;cursor:pointer" id="reauth">انتهت جلسة Google — اضغط هنا لإعادة الاتصال والمزامنة</button>`;
  else if (st === 'err') b.innerHTML = `<div class="banner bad">خطأ في المزامنة: ${esc(err)}</div>`;
  else if (!linked()) b.innerHTML = `<button class="banner info" style="width:100%;text-align:start;cursor:pointer" data-goset>المزامنة مع Google Drive غير مفعّلة — اضغط للإعداد</button>`;
  else b.innerHTML = '';
  if (current === 'set') renderSettings();
}
$('#authBanner').addEventListener('click', e => { if (e.target.closest('#reauth')) sync(true).catch(() => { }); if (e.target.closest('[data-goset]')) { renderSettings(); go('set'); } });
async function fileContent(list) { return JSON.stringify({ app: 'bijouterie-abd-elhanine', v: 1, kid: S.kidHex, updatedAt: Date.now(), by: S.device, data: await enc(list.map(pack)) }); }
let syncing = null, syncTimer = null;
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false).catch(() => { }), 4000); }
const linked = () => !!(S.gas || S.clientId);
const canAuto = () => !!S.gas || Drive.valid();
function codeGS(secret) {
  return `// مجوهرات عبد الحنين — خادم المزامنة مع Google Drive
// لا تشارك هذا الكود مع أحد: فيه الرمز السري للمحل.
const SECRET = '${secret}';
const FOLDER = '${FOLDER}';
const DATA = '${DATA}';
const KEEP = ${KEEP_BACKUPS};

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
    if (bad >= 30) return out_({ ok: false, error: 'locked' });
    if (req.secret !== SECRET) { cache.put('bad', String(bad + 1), 900); return out_({ ok: false, error: 'secret' }); }
    const folder = folder_();
    if (req.action === 'ping') return out_({ ok: true, photos: true });
    if (req.action === 'putPhoto' || req.action === 'getPhoto') {
      if (!/^[\\w-]{6,40}$/.test(req.id)) return out_({ ok: false, error: 'id' });
      const pf = sub_(folder, 'photos'), f = find_(pf, req.id + '.txt');
      if (req.action === 'getPhoto') return out_({ ok: true, data: f ? f.getBlob().getDataAsString() : null });
      if (!f) pf.createFile(req.id + '.txt', req.data, 'text/plain');
      return out_({ ok: true });
    }
    if (req.action === 'get') {
      const f = find_(folder, DATA);
      return out_({ ok: true, content: f ? f.getBlob().getDataAsString() : null, modified: f ? f.getLastUpdated().getTime() : 0 });
    }
    if (req.action === 'put') {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        let f = find_(folder, DATA);
        if (f && req.base && f.getLastUpdated().getTime() > req.base) return out_({ ok: false, error: 'conflict' });
        if (f) f.setContent(req.content); else f = folder.createFile(DATA, req.content, 'application/json');
        backup_(folder, req.content);
        return out_({ ok: true, modified: f.getLastUpdated().getTime() });
      } finally { lock.releaseLock(); }
    }
    return out_({ ok: false, error: 'action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}
function doGet() { return out_({ ok: true, app: 'bijouterie' }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function folder_() { const it = DriveApp.getFoldersByName(FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER); }
function sub_(folder, name) { const it = folder.getFoldersByName(name); return it.hasNext() ? it.next() : folder.createFolder(name); }
function find_(folder, name) { const it = folder.getFilesByName(name); return it.hasNext() ? it.next() : null; }
function backup_(folder, content) {
  const name = 'backup-' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyy-MM-dd') + '.json';
  const f = find_(folder, name);
  if (f) f.setContent(content); else folder.createFile(name, content, 'application/json');
  const list = [], it = folder.getFiles();
  while (it.hasNext()) { const x = it.next(); if (/^backup-\\d{4}-\\d\\d-\\d\\d\\.json$/.test(x.getName())) list.push(x); }
  list.sort(function (a, b) { return b.getName().localeCompare(a.getName()); });
  list.slice(KEEP).forEach(function (x) { x.setTrashed(true); });
}
`;
}
async function gas(body, cfg = S.gas) {
  let r;
  try { r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, secret: cfg.secret }), redirect: 'follow' }); }
  catch { throw new Error('gasnet'); }
  if (!r.ok) throw new Error('Apps Script ' + r.status);
  let j; try { j = await r.json(); } catch { throw new Error('gasfmt'); }
  if (!j.ok) throw new Error(j.error || 'gas');
  return j;
}
// reads both formats: the old list, and the newer {cs, shop} object
const unpackData = d => (Array.isArray(d) ? d : (d && d.cs) || []).map(norm);
async function decodeRemote(text) { if (!text) return []; const j = JSON.parse(text); if (j.kid !== S.kidHex) throw new Error('kid'); return unpackData(await dec(j.data)); }
async function mergeIn(remote, missing) {
  const rmap = new Map(remote.map(c => [c.id, c])), ids = new Set([...rmap.keys(), ...S.cs.keys()]);
  const localChanged = [], merged = []; let needUpload = missing;
  for (const id of ids) {
    const l = S.cs.get(id), r = rmap.get(id), m = merge(l, r);
    merged.push(m);
    if (!l || compare(m, l) !== 'same') localChanged.push(m);
    if (!r || compare(m, r) !== 'same') needUpload = true;
  }
  if (localChanged.length) { localChanged.forEach(c => S.cs.set(c.id, c)); await store.putMany(localChanged); }
  return { merged, localChanged, needUpload };
}
async function syncGas() {
  for (let i = 0; i < 3; i++) {
    const g = await gas({ action: 'get' });
    const m = await mergeIn(await decodeRemote(g.content), !g.content);
    if (!m.needUpload) return m.localChanged.length;
    try { await gas({ action: 'put', content: await fileContent(m.merged), base: g.modified }); return m.localChanged.length; }
    catch (e) { if (e.message !== 'conflict') throw e; }
  }
  throw new Error('conflict');
}
async function syncDrive() {
  const folder = await Drive.folder();
  const files = await Drive.find(`'${folder}' in parents and trashed=false`);
  const main = files.find(f => f.name === DATA);
  const m = await mergeIn(main ? await decodeRemote(await Drive.read(main.id)) : [], !main);
  let content = null;
  if (m.needUpload) { content = await fileContent(m.merged); main ? await Drive.update(main.id, content) : await Drive.create(DATA, folder, content); }
  const bname = `backup-${today()}.json`;
  if (!files.some(f => f.name === bname)) {
    await Drive.create(bname, folder, content || await fileContent(m.merged));
    const backups = files.filter(f => /^backup-\d{4}-\d\d-\d\d\.json$/.test(f.name)).sort((a, b) => b.name.localeCompare(a.name));
    for (const old of backups.slice(KEEP_BACKUPS - 1)) await Drive.remove(old.id).catch(() => { });
  }
  return m.localChanged.length;
}
const syncErrMsg = e => ({ locked: 'محاولات خاطئة كثيرة، الخادم مقفل 15 دقيقة', kid: 'كلمة سر هذا الهاتف تختلف عن كلمة سر البيانات في Drive', secret: 'الرمز السري لا يطابق كود Apps Script — انسخ الكود من جديد', gasfmt: 'الرابط ليس رابط Apps Script صحيحاً (يجب أن ينتهي بـ /exec، والوصول: Anyone)', gasnet: 'تعذر الوصول إلى Apps Script — تحقق من الإنترنت والرابط', conflict: 'تعارض متكرر، أعد المحاولة' }[e.message] || e.message);
function sync(interactive) {
  if (syncing) return syncing;
  syncing = (async () => {
    if (!linked()) return setSync('off');
    if (!navigator.onLine) return setSync('offline');
    if (!S.gas) {
      try { if (!await Drive.auth(interactive)) return setSync('need-auth'); }
      catch (e) { setSync('err', authMsg(e)); throw e; }
    }
    setSync('busy');
    try {
      const changed = S.gas ? await syncGas() : await syncDrive();
      if (S.gas) await Photos.upload();
      S.lastSync = Date.now(); await meta.set('lastSync', S.lastSync); await meta.set('dirty', false);
      setSync('ok');
      if (changed) { if (current === 'list') renderList(); if (current === 'cust') renderCust(); }
    } catch (e) {
      if (e.message === 'auth') setSync('need-auth'); else setSync('err', syncErrMsg(e));
      throw e;
    }
  })().finally(() => { syncing = null; });
  return syncing;
}
function authMsg(e) { return { noclient: 'لم يتم إدخال Client ID', access_denied: 'تم رفض الإذن' }[e.message] || e.message; }
window.addEventListener('online', () => sync(false).catch(() => { }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.key) sync(false).catch(() => { }); });
setInterval(() => { if (document.visibilityState === 'visible' && S.key && canAuto()) sync(false).catch(() => { }); }, 5 * 60e3);
$('#syncBtn').onclick = async () => {
  if (!linked()) { renderSettings(); return go('set'); }
  try { await sync(true); toast(S.syncState === 'ok' ? 'تمت المزامنة ✓' : S.syncState === 'offline' ? 'لا يوجد اتصال بالإنترنت' : 'لم تكتمل المزامنة'); } catch (e) { toast('تعذرت المزامنة'); }
};

/* ---------- biometric lock (WebAuthn: fingerprint / face / phone PIN) ---------- */
const LOCK_AFTER = 5 * 60e3;
const Lock = {
  on: false, pending: [],
  async supported() { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } },
  hiddenAt() { try { return +localStorage.getItem('hiddenAt') || 0; } catch { return 0; } },
  markHidden() { try { localStorage.setItem('hiddenAt', String(Date.now())); } catch { } },
  async enable() {
    if (!await this.supported()) return info('غير متوفر', 'هذا الهاتف أو المتصفح لا يدعم القفل بالبصمة.');
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'Bijouterie Abd Elhanine' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'bijouterie-' + (S.device || 'phone'), displayName: SHOP.ar + ' — ' + (S.device || 'الهاتف') },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000, attestation: 'none'
      } });
      await meta.set('bio', { id: b64u(new Uint8Array(cred.rawId)), at: Date.now() });
      toast('تم تفعيل القفل بالبصمة ✓'); renderSettings();
    } catch (e) { if (e.name !== 'NotAllowedError') info('تعذر التفعيل', esc(e.message)); }
  },
  async disable() {
    if (!await ask('إلغاء القفل بالبصمة', 'لن يطلب التطبيق البصمة عند فتحه على هذا الهاتف.', 'إلغاء القفل', true)) return;
    await meta.del('bio'); toast('تم إلغاء القفل'); renderSettings();
  },
  async verify() {
    const bio = await meta.get('bio'); if (!bio) return true;
    await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64u(bio.id) }], userVerification: 'required', timeout: 60000 } });
    return true;
  },
  async lock() {
    if (this.on || !await meta.get('bio')) return;
    this.on = true; document.querySelectorAll('.scrim').forEach(x => x.remove()); stopScan();
    $('#lock').hidden = false; $('#lockMsg').textContent = '';
    this.tryUnlock(true);
  },
  async tryUnlock(auto) {
    try { await this.verify(); this.unlock(); }
    catch (e) { $('#lockMsg').textContent = auto ? '' : 'لم يتم التحقق — حاول من جديد، أو افتح بكلمة سر المحل.'; }
  },
  unlock() {
    this.on = false; $('#lock').hidden = true; this.markHidden();
    const q = this.pending; this.pending = []; q.forEach(f => f());
  },
  async needed() { return !!await meta.get('bio') && Date.now() - this.hiddenAt() > LOCK_AFTER; },
  whenOpen(f) { this.on ? this.pending.push(f) : f(); }
};
$('#lockBtn').onclick = () => Lock.tryUnlock(false);
$('#lockPw').onclick = () => sheet(`<h3>فتح بكلمة سر المحل</h3><input id="lpw" type="password" autocomplete="current-password"><div class="row"><button class="btn dark" data-ok>فتح</button><button class="btn" data-x>إلغاء</button></div>`, (el, close) => {
  el.querySelector('[data-x]').onclick = close;
  el.querySelector('[data-ok]').onclick = async () => {
    const b = el.querySelector('[data-ok]'); b.disabled = true; b.textContent = '…';
    const d = await deriveKey(el.querySelector('#lpw').value);
    if (hex(d.kid) !== S.kidHex) { b.disabled = false; b.textContent = 'فتح'; return toast('كلمة السر غير صحيحة'); }
    close(); Lock.unlock();
  };
});
document.addEventListener('visibilitychange', async () => {
  if (!S.key) return;
  if (document.visibilityState === 'hidden') { if (!Lock.on) Lock.markHidden(); }
  else if (await Lock.needed()) Lock.lock();
});
window.addEventListener('pagehide', () => { if (S.key && !Lock.on) Lock.markHidden(); });

/* ---------- settings ---------- */
async function gasSecret() {
  const s = await meta.get('gasSecret2'); if (s) return s;
  return new Promise(res => sheet(`<h3>كلمة سر المحل</h3><p class="muted">اكتب كلمة سر المحل لإنشاء الرمز السري لخادم Apps Script.</p><input id="gp" type="password" autocomplete="current-password"><div class="row"><button class="btn dark" data-ok>متابعة</button><button class="btn" data-x>إلغاء</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = () => { close(); res(null); };
    el.querySelector('[data-ok]').onclick = async () => {
      const b = el.querySelector('[data-ok]'); b.disabled = true; b.textContent = '…';
      const d = await deriveKey(el.querySelector('#gp').value);
      if (hex(d.kid) !== S.kidHex) { b.disabled = false; b.textContent = 'متابعة'; return toast('كلمة السر غير صحيحة'); }
      await meta.set('gasSecret2', d.gs); close(); res(d.gs);
    };
  }));
}
function renderSettings() {
  const st = { ok: 'متصل', busy: 'جاري المزامنة…', 'need-auth': 'يحتاج إعادة الاتصال', offline: 'بدون إنترنت', err: 'خطأ: ' + S.syncErr, off: 'غير مفعّل' }[S.syncState] || S.syncState;
  const gasBlock = S.gas ? `<p style="margin:0 0 6px">متصل عبر <b>Apps Script</b> — بدون تسجيل دخول.</p>
    <div class="row"><button class="btn dark" id="syncNow">مزامنة الآن</button><button class="btn" id="pair">ربط هاتف آخر</button></div>
    <details style="margin-top:10px"><summary class="muted">تغيير الرابط أو إلغاء الربط</summary>
      <label for="gasUrl">رابط Apps Script</label><input id="gasUrl" dir="ltr" value="${esc(S.gas.url)}" autocomplete="off">
      <div class="row"><button class="btn" id="gasSave">حفظ وتجربة</button><button class="btn red" id="gasOff">إلغاء الربط</button></div></details>`
    : `<p style="margin:0">الربط الدائم مع Drive عبر Apps Script (مرة واحدة، 5 دقائق):</p>
    <ol style="padding-inline-start:20px;margin:8px 0;line-height:1.7">
      <li>اضغط «نسخ الكود».</li>
      <li>افتح <b dir="ltr">script.google.com</b> بحساب المحل ← <b>Nouveau projet</b> ← امسح كل شيء والصق الكود ← حفظ.</li>
      <li><b>Déployer ← Nouveau déploiement</b> ← النوع: <b>Application Web</b> ← Exécuter en tant que: <b>Moi</b> ← Accès: <b>Tout le monde</b> ← Déployer ← وافق على الأذونات.</li>
      <li>انسخ <b>URL de l'application Web</b> (ينتهي بـ <span dir="ltr">/exec</span>) والصقه هنا.</li>
    </ol>
    <div class="row"><button class="btn" id="copyCode">نسخ الكود</button><button class="btn" id="showCode">عرض الكود</button></div>
    <label for="gasUrl">رابط Apps Script</label><input id="gasUrl" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off">
    <div class="row"><button class="btn dark" id="gasSave">حفظ وتجربة</button></div>
    <p class="muted">هاتف ثانوي؟ لا تنسخ أي شيء: في الهاتف الرئيسي اضغط «ربط هاتف آخر»، ثم هنا اضغط «مسح QR» وامسح الرمز.</p>`;
  $('#v-set').innerHTML = `<h2>الإعدادات</h2>
  <h3>نوع هذا الهاتف</h3><div class="card"><div class="seg" id="roleSeg"><button data-r="main" class="${S.role === 'main' ? 'on' : ''}">الهاتف الرئيسي<small>كل العمليات مسموحة</small></button><button data-r="sec" class="${S.role !== 'main' ? 'on' : ''}">هاتف ثانوي<small>العمليات الحساسة بعد المزامنة</small></button></div></div>
  <h3>المزامنة مع Google Drive</h3><div class="card">
    <p style="margin:0 0 4px">الحالة: <b>${esc(st)}</b></p>
    <p class="muted" style="margin:0 0 8px">آخر مزامنة: ${S.lastSync ? fdate(S.lastSync) + ' ' + ftime(S.lastSync) : '—'}</p>
    ${gasBlock}
    ${S.photoErr ? `<div class="banner warn" style="margin-top:10px">${esc(S.photoErr)}<small>انسخ الكود من جديد والصقه مكان القديم في Apps Script، ثم: Déployer ← Gérer les déploiements ← ${ic('pencil')} ← Version: Nouvelle version ← Déployer. الرابط لا يتغير.</small></div>` : ''}
    ${S.gas ? '' : `<details style="margin-top:12px"><summary class="muted">الطريقة القديمة (Client ID — تحتاج تسجيل الدخول كل ساعة)</summary>
      <label for="cid">Client ID</label><input id="cid" dir="ltr" value="${esc(S.clientId)}" placeholder="xxxx.apps.googleusercontent.com" autocomplete="off">
      <div class="row"><button class="btn" id="cidSave">حفظ والاتصال</button><button class="btn" id="syncNow">مزامنة الآن</button></div></details>`}
    <p class="muted">البيانات تُحفظ مشفّرة في مجلد «${FOLDER}» داخل Drive، مع نسخة يومية لآخر ${KEEP_BACKUPS} يوماً.</p>
  </div>
  ${S.gas && !CFG.gasUrl ? `<h3>${ic('warn')} قفل التطبيق</h3><div class="card" style="border-color:var(--amber)"><p style="margin:0">التطبيق ما زال مفتوحاً: أي شخص يفتح الموقع يستطيع تفعيله. لقفله، افتح ملف <b dir="ltr">config.js</b> في GitHub ← ${ic('pencil')} ← امسح ما فيه والصق هذا ← Commit changes:</p><textarea readonly rows="3" dir="ltr" style="font:12px ui-monospace,monospace;margin-top:8px">${esc(cfgText())}</textarea><div class="row"><button class="btn dark" id="copyCfg">نسخ</button></div></div>` : ''}
  <h3>كلمة سر المحل</h3><div class="card"><p style="margin:0">بصمة كلمة السر: <span class="fp">${S.kidHex}</span></p><p class="muted">يجب أن تكون نفس البصمة على الهاتفين. إن اختلفت، فكلمة السر ليست نفسها.</p>
  <button class="btn wide" id="emKey">تحميل مفتاح الطوارئ</button><p class="muted">ملف يفتح كل البيانات بدون كلمة السر (مع برنامج decrypt.py). احفظه في الحاسوب أو USB فقط، ولا ترسله لأحد.</p></div>
  <h3>تذكير المتأخرين</h3><div class="card" id="notifCard"></div>
  <h3>القفل بالبصمة</h3><div class="card" id="bioCard"><p class="muted" style="margin:0">جاري التحقق…</p></div>
  <h3>نسخة احتياطية يدوية</h3><div class="card"><div class="row" style="margin-top:0"><button class="btn" id="exp">تصدير ملف</button><button class="btn" id="imp">استيراد ملف</button></div><input type="file" id="impF" accept=".json,application/json" hidden><p class="muted">ملف مشفّر بكلمة سر المحل. الاستيراد يدمج البيانات ولا يحذف شيئاً.</p><p class="muted" id="persist"></p></div>
  <h3>هذا الهاتف</h3><div class="card"><label for="dev">اسم الهاتف</label><input id="dev" value="${esc(S.device)}" maxlength="30"><p class="muted">عدد الملفات: ${[...S.cs.values()].filter(c => !c.del).length}</p><button class="btn red wide" id="reset">مسح بيانات هذا الهاتف</button></div>
  <div class="row"><button class="btn wide" id="setBack">رجوع</button></div>`;
  (async () => {
    const card = $('#notifCard'); if (!card) return;
    const on = !!await meta.get('notif'), can = 'Notification' in window, perm = can ? Notification.permission : 'denied';
    const late = [...S.cs.values()].filter(c => lateDays(c) > 0).length;
    card.innerHTML = `<p style="margin:0">الزبائن المتأخرون الآن: <b>${late}</b> — يظهر عددهم في القائمة وعلى أيقونة التطبيق.</p>
      ${!can ? '<p class="muted">هذا المتصفح لا يدعم الإشعارات.</p>' : on && perm === 'granted'
        ? `<p class="muted">الإشعارات مفعّلة ${ic('check')} — إشعار مرة في اليوم عند فتح التطبيق، ومرة في اليوم في الخلفية إذا سمح الهاتف بذلك.</p><div class="row"><button class="btn" id="notifTest">تجربة</button><button class="btn red" id="notifOff">إيقاف</button></div>`
        : perm === 'denied' ? '<p class="muted">الإشعارات ممنوعة لهذا التطبيق. فعّلها من إعدادات الهاتف ← التطبيقات ← Chrome ← الإشعارات.</p>'
        : '<div class="row"><button class="btn dark" id="notifOn">تفعيل الإشعارات</button></div>'}`;
  })();
  (async () => {
    const card = $('#bioCard'); if (!card) return;
    const bio = await meta.get('bio'), ok = await Lock.supported();
    card.innerHTML = bio
      ? `<p style="margin:0">مفعّل ${ic('check')} — يطلب التطبيق البصمة أو الوجه إذا بقي مغلقاً أكثر من 5 دقائق.</p><div class="row"><button class="btn red" id="bioOff">إلغاء القفل</button></div>`
      : ok ? `<p style="margin:0">اطلب البصمة أو الوجه عند فتح التطبيق بعد أكثر من 5 دقائق. خاص بهذا الهاتف فقط.</p><div class="row"><button class="btn dark" id="bioOn">تفعيل القفل بالبصمة</button></div>`
      : `<p class="muted" style="margin:0">هذا الهاتف أو المتصفح لا يدعم القفل بالبصمة.</p>`;
  })();
  navigator.storage?.persisted?.().then(p => { const e = $('#persist'); if (e) e.textContent = p ? 'التخزين الدائم مفعّل (المتصفح لن يحذف البيانات تلقائياً)' : 'التخزين الدائم غير مفعّل — ثبّت التطبيق على الشاشة الرئيسية لتفعيله.'; });
}
function emergencyKey() {
  sheet(`<h3>مفتاح الطوارئ</h3><p>هذا الملف يفتح <b>كل بيانات المحل</b> بدون كلمة السر. من يملكه يقرأ كل شيء.</p><p class="muted">احفظه في الحاسوب أو في USB بجانب decrypt.py، ولا ترسله في واتساب أو البريد.</p><label for="ekp">كلمة سر المحل</label><input id="ekp" type="password" autocomplete="current-password"><div class="row"><button class="btn dark" data-ok>تحميل</button><button class="btn" data-x>إلغاء</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const b = el.querySelector('[data-ok]'); b.disabled = true; b.textContent = '…';
      const pw = el.querySelector('#ekp').value;
      const d = await deriveKey(pw);
      if (hex(d.kid) !== S.kidHex) { b.disabled = false; b.textContent = 'تحميل'; return toast('كلمة السر غير صحيحة'); }
      const base = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
      const raw = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: te.encode('bijouterie-abd-elhanine/v1/key'), iterations: 310000, hash: 'SHA-256' }, base, 256));
      const txt = `BIJOUTERIE ABD ELHANINE — CLE D'URGENCE (secret)\nkid=${S.kidHex}\nkey=${hex(raw).toLowerCase()}\ndate=${today()}\n`;
      download(new File([txt], 'bijouterie-cle-urgence.txt', { type: 'text/plain' })); close(); toast('تم تحميل مفتاح الطوارئ');
    };
  });
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
function showCodeSheet(code) {
  sheet(`<h3>كود Apps Script</h3><p class="muted">انسخ كل النص والصقه في script.google.com. لا تشاركه مع أحد.</p><textarea id="gsCode" rows="12" dir="ltr" readonly style="font:12px/1.4 ui-monospace,monospace">${esc(code)}</textarea><div class="row"><button class="btn dark" data-c>نسخ</button><button class="btn" data-x>إغلاق</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = close;
    el.querySelector('[data-c]').onclick = async () => { const ta = el.querySelector('#gsCode'); ta.select(); if (await copyText(code)) toast('تم نسخ الكود ✓'); else toast('حدّد النص وانسخه يدوياً'); };
  });
}
const cfgText = () => `window.SHOP_CONFIG = {\n  gasUrl: '${S.gas ? S.gas.url : ''}'\n};\n`;
async function saveGas(url, secret) {
  url = url.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) { toast('الرابط يجب أن يبدأ بـ https://script.google.com/macros/s/ وينتهي بـ /exec'); return false; }
  const cfg = { url, secret };
  try { await gas({ action: 'ping' }, cfg); }
  catch (e) { info('تعذر الاتصال بـ Apps Script', esc(syncErrMsg(e))); return false; }
  S.gas = cfg; await meta.set('gas', cfg);
  sync(false).then(() => toast('تم الربط والمزامنة ✓')).catch(() => { });
  return true;
}
async function pairDialog() {
  const url = baseURL() + '#l=' + await enc({ u: S.gas.url, s: S.gas.secret });
  sheet(`<h3>ربط هاتف آخر</h3><p>في الهاتف الثانوي (بعد إعداده بنفس كلمة السر): اضغط <b>مسح QR</b> ووجّه الكاميرا نحو هذا الرمز.</p><div class="qrshow" id="pq"></div><p class="muted">الرمز مشفّر بكلمة سر المحل، ولا يعمل إلا على هاتف يعرفها.</p><div class="row"><button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => { el.querySelector('#pq').appendChild(qrCanvas(url, 600)); el.querySelector('[data-x]').onclick = close; });
}
$('#v-set').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.r) { if (t.dataset.r === 'main' && S.role !== 'main' && !await ask('الهاتف الرئيسي', 'اجعل هاتفاً واحداً فقط رئيسياً. هل هذا هو الهاتف الرئيسي للمحل؟', 'نعم')) return; S.role = t.dataset.r; await meta.set('role', S.role); renderSettings(); }
  else if (t.id === 'copyCode' || t.id === 'showCode') { const sec = await gasSecret(); if (!sec) return; const code = codeGS(sec); if (t.id === 'copyCode' && await copyText(code)) toast('تم نسخ الكود ✓ — الصقه في script.google.com'); else showCodeSheet(code); }
  else if (t.id === 'gasSave') { const sec = await gasSecret(); if (sec && await saveGas($('#gasUrl').value, sec)) renderSettings(); }
  else if (t.id === 'copyCfg') { if (await copyText(cfgText())) toast('تم النسخ ✓'); else showCodeSheet(cfgText()); }
  else if (t.id === 'gasOff') { if (await ask('إلغاء الربط', 'سيتوقف هذا الهاتف عن المزامنة مع Drive. البيانات تبقى في الهاتف وفي Drive.', 'إلغاء الربط', true)) { S.gas = null; await meta.del('gas'); setSync('off'); renderSettings(); } }
  else if (t.id === 'pair') pairDialog();
  else if (t.id === 'cidSave') { const v = $('#cid').value.trim(); if (v && !/\.apps\.googleusercontent\.com$/.test(v)) return toast('الـ Client ID يجب أن ينتهي بـ .apps.googleusercontent.com'); S.clientId = v; await meta.set('clientId', v); if (v) sync(true).then(() => toast('تم الاتصال والمزامنة ✓')).catch(() => { }); else setSync('off'); }
  else if (t.id === 'syncNow') sync(true).then(() => toast('تمت المزامنة ✓')).catch(() => { });
  else if (t.id === 'exp') { const f = new File([await fileContent([...S.cs.values()])], `bijouterie-backup-${today()}.json`, { type: 'application/json' }); download(f); }
  else if (t.id === 'imp') $('#impF').click();
  else if (t.id === 'reset') { if (await ask('مسح بيانات هذا الهاتف', 'سيُحذف كل شيء من هذا الهاتف فقط (الزبائن وكلمة السر والإعدادات). تأكد أن المزامنة مع Drive تمت قبل ذلك.', 'مسح', true)) { await store.clear(); await tx('photos', 'readwrite', s => s.clear()); for (const k of ['key', 'kid', 'role', 'clientId', 'lastSync', 'gFolder', 'gtok', 'gConnected', 'dirty', 'device', 'gas', 'gasSecret', 'gasSecret2', 'bio', 'notif', 'notifDay', 'photoQueue']) await meta.del(k); location.reload(); } }
  else if (t.id === 'emKey') emergencyKey();
  else if (t.id === 'notifOn') { const p = await Notification.requestPermission(); if (p === 'granted') { await meta.set('notif', true); await meta.del('notifDay'); registerPeriodic(); checkLate(); toast('تم تفعيل الإشعارات ✓'); } renderSettings(); }
  else if (t.id === 'notifOff') { await meta.set('notif', false); renderSettings(); }
  else if (t.id === 'notifTest') { await meta.del('notifDay'); const n = [...S.cs.values()].filter(c => lateDays(c) > 0).length; if (n) checkLate(); else { const reg = await navigator.serviceWorker?.ready; reg?.showNotification('مجوهرات عبد الحنين', { body: 'الإشعارات تعمل ✓ — لا يوجد زبائن متأخرون الآن.', icon: 'icons/icon-192.png', dir: 'rtl', lang: 'ar' }); } }
  else if (t.id === 'bioOn') Lock.enable();
  else if (t.id === 'bioOff') Lock.disable();
  else if (t.id === 'setBack') back();
});
$('#v-set').addEventListener('change', async e => {
  if (e.target.id === 'dev') { S.device = e.target.value.trim(); await meta.set('device', S.device); }
  if (e.target.id === 'impF') {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j.kid !== S.kidHex) throw new Error('kid'); const list = unpackData(await dec(j.data)); const ch = []; for (const r of list) { const m = merge(S.cs.get(r.id), r); ch.push(m); S.cs.set(m.id, m); } await store.putMany(ch); await meta.set('dirty', true); scheduleSync(); toast(`تم استيراد ${list.length} ملف`); }
    catch (err) { info('تعذر الاستيراد', err.message === 'kid' ? 'هذا الملف مشفّر بكلمة سر مختلفة.' : 'الملف غير صالح.'); }
  }
});
$('#setBtn').onclick = () => { renderSettings(); go('set'); };
$('#newBtn').onclick = () => S.tab === 'a' ? artEdit(null) : renderNew();

/* ---------- setup ---------- */
function renderSetup() {
  let role = 'main';
  const locked = !!CFG.gasUrl;
  const mainNote = locked ? 'اكتب كلمة سر المحل. يتحقق منها خادم المحل، ثم تُجلب كل البيانات من Drive.' : 'كلمة السر تشفّر الأكواد والنسخ الاحتياطية. <b>إذا نُسيت فلا يمكن استرجاع البيانات</b>، فاكتبها في ورقة واحفظها في مكان آمن.';
  $('#v-setup').innerHTML = `<div class="rcpt" style="margin-bottom:12px">${headHTML()}</div>
  <div class="card"><h2 style="margin-top:0">${locked ? 'تفعيل التطبيق' : 'إعداد التطبيق'}</h2>
  <p class="muted" style="margin-top:0">${locked ? 'هذا التطبيق خاص بمحل مجوهرات عبد الحنين، ولا يعمل إلا بكلمة سر المحل.' : 'مرة واحدة فقط على هذا الهاتف.'}</p>
  <label>نوع هذا الهاتف</label>
  <div class="seg" id="sRole"><button data-r="main" class="on">الهاتف الرئيسي<small>${locked ? 'هاتف صاحب المحل' : 'أول هاتف في المحل'}</small></button><button data-r="sec">هاتف ثانوي<small>هاتف إضافي</small></button></div>
  <label for="pw1">كلمة سر المحل</label><input id="pw1" type="password" autocomplete="${locked ? 'current-password' : 'new-password'}" placeholder="8 أحرف على الأقل">
  <div id="pw2w" ${locked ? 'hidden' : ''}><label for="pw2">تأكيد كلمة السر</label><input id="pw2" type="password" autocomplete="new-password"></div>
  <p class="muted" id="sNote">${mainNote}</p>
  <label for="sdev">اسم هذا الهاتف</label><input id="sdev" placeholder="هاتف المحل" maxlength="30">
  <div class="row"><button class="btn pri gold wide" id="sGo">${locked ? 'تفعيل' : 'بدء الاستعمال'}</button></div></div>`;
  const el = $('#v-setup');
  el.querySelector('#sRole').onclick = e => { const b = e.target.closest('button'); if (!b) return; role = b.dataset.r; el.querySelectorAll('#sRole button').forEach(x => x.classList.toggle('on', x === b)); if (!locked) el.querySelector('#pw2w').hidden = role !== 'main'; el.querySelector('#sNote').innerHTML = role === 'main' || locked ? mainNote : 'اكتب نفس كلمة سر الهاتف الرئيسي، ثم تأكد أن «بصمة كلمة السر» في الإعدادات هي نفسها على الهاتفين.'; };
  el.querySelector('#sGo').onclick = async () => {
    const p1 = el.querySelector('#pw1').value, p2 = el.querySelector('#pw2').value;
    if (p1.length < 8) return toast('كلمة السر قصيرة (8 أحرف على الأقل)');
    if (!locked && role === 'main' && p1 !== p2) return toast('كلمتا السر غير متطابقتين');
    const b = el.querySelector('#sGo'); b.disabled = true; b.textContent = locked ? 'جاري التحقق…' : 'جاري التجهيز…';
    const { key, kid, gs } = await deriveKey(p1);
    if (locked) {
      try { await gas({ action: 'ping' }, { url: CFG.gasUrl, secret: gs }); }
      catch (e) {
        b.disabled = false; b.textContent = 'تفعيل';
        return info('لم يتم التفعيل', { secret: 'كلمة السر غير صحيحة.', locked: 'محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.', gasnet: 'التفعيل يحتاج اتصالاً بالإنترنت.' }[e.message] || esc(syncErrMsg(e)));
      }
      await meta.set('gas', { url: CFG.gasUrl, secret: gs });
    }
    await meta.set('key', key); await meta.set('kid', kid); await meta.set('gasSecret2', gs); await meta.set('role', role); await meta.set('device', el.querySelector('#sdev').value.trim() || (role === 'main' ? 'الهاتف الرئيسي' : 'هاتف ثانوي'));
    try { await navigator.storage?.persist?.(); } catch { }
    await boot();
    if (locked) toast('تم التفعيل ✓ جاري جلب البيانات…', 3500);
    else info('تم الإعداد', `بصمة كلمة السر: <span class="fp">${hex(kid)}</span><br><br>${role === 'main' ? 'اكتب كلمة السر وهذه البصمة في ورقة واحفظها في المحل.' : 'قارن هذه البصمة مع الهاتف الرئيسي (الإعدادات ← كلمة سر المحل).'}<br><br>للمزامنة مع Drive: الإعدادات ${ic('gear')} ← المزامنة مع Google Drive.`);
  };
}

/* ---------- customer landing (opened from a receipt QR without the app) ---------- */
function renderLanding() {
  $('#v-landing').innerHTML = `<div class="landing"><div class="rcpt">${headHTML()}
  <h2 style="margin:18px 0 6px">إيصال مجوهرات عبد الحنين</h2>
  <p>هذا الرمز خاص بملف دفعاتك لدى المحل، وهو مشفّر ولا يُقرأ إلا داخل تطبيق المحل.</p>
  <p class="muted">تفاصيل دفعاتك (المبلغ المطلوب، المدفوع، الباقي) موجودة في الصفحة الأولى من ملف PDF الذي توصلت به. احتفظ بآخر إيصال وقدّمه في زيارتك القادمة.</p>
  <p class="muted">Ce code est votre reçu chiffré. Le détail de vos paiements se trouve à la première page du PDF reçu.</p>
  <p><b>${SHOP.addrAr}</b><br><a href="tel:+212${SHOP.phone.replace(/\s/g, '').slice(1)}" dir="ltr">${SHOP.phone}</a></p>
  <p style="font:700 34px 'Aref Ruqaa',serif;color:#6b4a12;margin:6px 0">شكراً على ثقتكم</p></div>
  <p style="margin-top:18px"><a href="${esc(baseURL())}" id="ownerLink" style="font-size:13px;color:var(--muted)">صاحب المحل؟ افتح التطبيق</a></p></div>`;
  $('#ownerLink').onclick = e => { e.preventDefault(); history.replaceState(null, '', baseURL()); renderSetup(); show('setup'); };
}

async function registerPeriodic() {
  try { const reg = await navigator.serviceWorker?.ready; if (reg?.periodicSync) await reg.periodicSync.register('late-check', { minInterval: 12 * 36e5 }); } catch { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.key) { checkLate(); if (current === 'list') renderList(); } });
/* ---------- boot ---------- */
async function boot() {
  S.key = await meta.get('key'); const kid = await meta.get('kid');
  const hashCode = /^#[cl]=/.test(location.hash) ? location.hash : '';
  let authMsgAfter = '';
  if (/[#&](access_token|error)=/.test(location.hash) && !hashCode) {
    const h = new URLSearchParams(location.hash.slice(1)), st = await meta.get('oauthState');
    await meta.del('oauthState');
    if (h.get('access_token') && st && h.get('state') === st) {
      await meta.set('gtok', { t: h.get('access_token'), e: Date.now() + (+h.get('expires_in') || 3600) * 1000 }); await meta.set('gConnected', true);
    } else authMsgAfter = h.get('error') === 'access_denied' ? 'تم رفض الإذن من Google' : 'تعذر الاتصال بـ Google: ' + (h.get('error') || 'state');
    history.replaceState(null, '', baseURL());
  }
  if (!S.key || !kid) { if (hashCode) { renderLanding(); show('landing'); } else { renderSetup(); show('setup'); } return; }
  S.kid = kid; S.kidHex = hex(kid);
  S.role = await meta.get('role') || 'main'; S.clientId = await meta.get('clientId') || ''; S.gas = await meta.get('gas') || null; if (CFG.gasUrl && S.gas && S.gas.url !== CFG.gasUrl) S.gas = { ...S.gas, url: CFG.gasUrl }; S.lastSync = await meta.get('lastSync') || 0;
  S.gFolder = await meta.get('gFolder') || ''; S.gConnected = !!await meta.get('gConnected'); S.device = await meta.get('device') || '';
  const gt = await meta.get('gtok'); if (gt && gt.e > Date.now() + 60e3) { Drive.tok = gt.t; Drive.exp = gt.e; }
  S.cs = new Map((await store.all()).map(c => [c.id, norm(c)]));
  try { S.tab = localStorage.getItem('tab') || 'c'; } catch { S.tab = 'c'; }
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === S.tab));
  history.replaceState({ v: 'list' }, '', baseURL());
  renderList(); show('list');
  setSync(!linked() ? 'off' : canAuto() ? 'ok' : 'need-auth');
  if (await Lock.needed()) Lock.lock();
  checkLate(); if (await meta.get('notif')) registerPeriodic();
  if (hashCode) Lock.whenOpen(() => handleCode(hashCode));
  if (authMsgAfter) toast(authMsgAfter, 4000);
  if (canAuto()) sync(false).catch(() => { });
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
window.__app = { S, enc, dec, merge, compare, calc, receiptPDF, artPDF, artCalc, handleCode, norm, pack };
boot().catch(e => { document.body.innerHTML = `<p style="padding:20px">تعذر تشغيل التطبيق: ${esc(e.message)}</p>`; });
}
