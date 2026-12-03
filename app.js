/* مجوهرات عبد الحنين — دفتر الدفعات */
'use strict';
{
// the shop this install belongs to (editable in settings, synced with Drive)
const SHOP_DEFAULT = {
  ar: 'مجوهرات عبد الحنين', fr: 'Bijouterie ABD ELHANINE',
  svcAr: 'بيع وشراء الذهب والفضة وإصلاح جميع المجوهرات', svcFr: 'Vente et Achat d\u2019Or et d\u2019Argent \u2013 Réparation de tous bijoux',
  addrAr: 'زنقة ابن كثير، رقم 7، سيدي موسى – سلا', addrFr: 'Rue Ibn Kathir, N° 7, Sidi Moussa – Salé',
  phone: '06 10 48 83 92', phone2: '', logo: '', theme: 'gold', badge: 'ring', badgeImg: '',
  footAr: 'نرجو التأكد من اختياركم قبل إتمام الشراء، فالقطع المباعة لا تُسترجع ولا تُستبدل.',
  footFr: 'Merci de vérifier votre choix avant l\u2019achat : les pièces vendues ne sont ni reprises ni échangées.', sat: 0
};
const SHOP_EMPTY = { ar: '', fr: '', svcAr: '', svcFr: '', addrAr: '', addrFr: '', phone: '', phone2: '', logo: '', theme: 'gold', badge: 'ring', badgeImg: '', footAr: '', footFr: '', sat: 0 };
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
  gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12"/>',
  cloud: '<path d="M7 18h10.5a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 6.3 10 4 4 0 0 0 7 18z"/>',
  lockic: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  bellic: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  phoneic: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  finger: '<path d="M12 11v3M7.5 8.5a5.5 5.5 0 0 1 9 2.2M6 13c0-1 .1-2 .5-3M18 13.5c0 2.5-.5 4.6-1.5 6.5M9 21c-1-1.8-1.6-4-1.6-6.5a4.6 4.6 0 0 1 9.2 0M12 17.5c0 1.3-.3 2.5-.8 3.5"/>',
  back: '<path d="M20 6H9l-5 6 5 6h11z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>',
  sync: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.1M14 20h.1M17 17h4v4"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8.5 19z"/><path d="M9 8.5c0 3.5 2.5 6.5 6 6.5l1-1.5-2-1-1 1c-1.2-.5-2.3-1.6-2.8-2.8l1-1-1-2z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- state ---------- */
const S = { shop: { ...SHOP_DEFAULT }, cs: new Map(), key: null, kid: null, kidHex: '', role: 'main', clientId: '', lastSync: 0, gFolder: '', gConnected: false, filter: 'open', device: '', syncState: 'off', syncErr: '' };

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
const normP = p => ({ id: p.id, at: p.at, a: +p.a || 0, t: p.t || 'in', k: p.k || 'cash', d: p.d || '', ph: p.ph || '', n: p.n || '', v: p.v || 0, va: p.va || 0, vr: p.vr || '', pt: p.pt || 0, dir: p.dir || '', g: +p.g || 0, kar: p.kar || '', st: p.st || '' });
const norm = c => ({ id: c.id, kind: c.kind || '', f: { name: '', phone: '', desc: '', total: 0, every: 0, photo: '', lang: 'ar', ...(c.f || {}) }, fat: c.fat || 0, s: c.s || 'open', sat: c.sat || 0, del: c.del || 0, dat: c.dat || 0, nd: c.nd || 0, ndt: c.ndt || 0, c: c.c || Date.now(), u: c.u || 0, p: (c.p || []).map(normP).sort((x, y) => x.at - y.at) });
const pack = c => JSON.parse(JSON.stringify(c, (k, v) => (v === '' || (v === 0 && ['v', 'va', 'del', 'dat', 'every', 'nd', 'ndt', 'g', 'total', 'pt'].includes(k)) || (k === 'k' && v === 'cash')) ? undefined : v));
function merge(a, b) {
  if (!a) return norm(b); if (!b) return a;
  const r = norm(a); b = norm(b);
  if (b.fat > r.fat) { r.f = { ...b.f }; r.fat = b.fat; }
  if (b.sat > r.sat) { r.s = b.s; r.sat = b.sat; }
  if (b.ndt > r.ndt) { r.nd = b.nd; r.ndt = b.ndt; }
  if (b.del && !r.del) { r.del = 1; r.dat = b.dat; }
  const m = new Map(r.p.map(x => [x.id, x]));
  for (const x of b.p) { const y = m.get(x.id); if (!y) { m.set(x.id, { ...x }); continue; } if (x.v && !y.v) { y.v = 1; y.va = x.va; y.vr = x.vr; } if ((x.pt || 0) > (y.pt || 0)) { y.ph = x.ph; y.pt = x.pt; } }
  r.p = [...m.values()].sort((x, y) => x.at - y.at);
  r.c = Math.min(r.c, b.c); r.u = Math.max(r.u, b.u);
  return r;
}
function hasExtra(x, y) {
  if (x.fat > y.fat || x.sat > y.sat || x.ndt > y.ndt || (x.del && !y.del)) return true;
  const ym = new Map(y.p.map(p => [p.id, p]));
  return x.p.some(p => { const q = ym.get(p.id); return !q || (p.v && !q.v) || (p.pt || 0) > (q.pt || 0); });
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
window.addEventListener('popstate', () => { if (document.querySelector('.scrim')) { document.querySelector('.scrim').remove(); return; } if (current === 'set' && S.setPage) { S.setPage = null; renderSettings(); return; } if (current === 'scan' && !S.key) { stopScan(); SETUP.scanFor = null; show('setup'); return; } if (current !== 'list' && current !== 'setup' && current !== 'landing') { renderList(); show('list'); } });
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
const headHTML = () => { const sh = S.shop, ph = phoneLine(); return `<div class="rh gold">${sh.logo ? `<img class="rlogo" data-ph="${esc(sh.logo)}" alt="">` : ''}<div class="ar">${esc(sh.ar)}</div>${sh.fr ? `<div class="fr">${esc(sh.fr)}</div>` : ''}${sh.svcAr ? `<div class="sv">${esc(sh.svcAr)}</div>` : ''}<div class="ad">${esc(sh.addrAr)}${ph ? ` · <span dir="ltr">${esc(ph)}</span>` : ''}</div></div>`; };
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
  if (l) return `<div class="banner bad">${ic('alarm')} متأخر ${l} يوم عن الدفع<small>كان الموعد ${fdate(c.nd)}</small>${c.f.phone ? `<button class="btn wa" data-a="remind">${ic('wa')} تذكير عبر واتساب</button>` : ''}</div>`;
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
  else if (a === 'remind') openWA(c, remindText(c));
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
  const ndDefault = c.f.every ? toDateInput(plusDays(c.f.every)) : c.nd && c.nd > Date.now() ? toDateInput(c.nd) : '';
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
// change or remove the photo of a payment / movement (amounts stay locked)
const photoEditHTML = p => `<div class="row"><button class="btn" data-phc>${ic('camera')} ${p.ph ? 'تبديل الصورة' : 'إضافة صورة'}</button>${p.ph ? '<button class="btn red" data-phd>حذف الصورة</button>' : ''}</div><input type="file" accept="image/*" hidden data-phf>`;
function wirePhotoEdit(el, rec, p, close, reopen, rerender) {
  const c = el.querySelector('[data-phc]'); if (!c) return;
  c.onclick = () => el.querySelector('[data-phf]').click();
  el.querySelector('[data-phf]').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { p.ph = await Photos.add(f); p.pt = Date.now(); await save(rec); rerender(); close(); reopen(); toast('تم تحديث الصورة ✓'); } catch { toast('تعذرت قراءة الصورة'); }
  };
  const d = el.querySelector('[data-phd]');
  if (d) d.onclick = async () => { close(); if (!await ask('حذف الصورة', 'تُحذف الصورة فقط، وتبقى الدفعة كما هي.', 'حذف', true)) return reopen(); p.ph = ''; p.pt = Date.now(); await save(rec); rerender(); reopen(); };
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
  ${c.del ? '' : photoEditHTML(p)}
  <div class="row">${p.v || c.del ? '' : '<button class="btn red" data-void>إلغاء الدفعة</button>'}<button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => {
    hydrateImgs(el); wirePhotoEdit(el, c, p, close, () => payDetail(c, pid), renderCust);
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
      if (!await ask('حذف الملف', `سيُحذف ملف <b>${esc(c.f.name)}</b>. سيختفي من كل هواتف المحل بعد المزامنة.`, 'حذف', true)) return;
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
  <label>لغة الإيصال</label><div class="seg" id="flang"><button type="button" data-l="ar" class="${(f.lang || 'ar') === 'ar' ? 'on' : ''}">العربية</button><button type="button" data-l="fr" class="${f.lang === 'fr' ? 'on' : ''}">Français</button></div>
  <label for="fe">التذكير بالدفع</label><select id="fe">${EVERY.map(([d, t]) => `<option value="${d}" ${(+f.every || 0) === d ? 'selected' : ''}>${t}</option>`).join('')}</select>
  <label for="fnd">موعد الدفعة القادمة (اختياري)</label><input id="fnd" type="date" value="${toDateInput(c ? c.nd : 0)}">` };
}
function readForm(el) {
  const v = { name: el.querySelector('#fn').value.trim(), phone: el.querySelector('#fp').value.trim(), desc: el.querySelector('#fd').value.trim(), total: el.querySelector('#ft').value.trim() ? num(el.querySelector('#ft').value) : 0, every: +el.querySelector('#fe').value || 0, lang: el.querySelector('#flang .on')?.dataset.l || 'ar' };
  if (!v.name) return toast('أدخل اسم الزبون'), null;
  if (v.phone && v.phone.replace(/\D/g, '').length < 9) return toast('رقم الهاتف غير صحيح (أو اتركه فارغاً)'), null;
  if (!(v.total >= 0)) return toast('الثمن غير صحيح'), null;
  return v;
}
function wireForm(el) {
  el.querySelector('#flang').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) el.querySelectorAll('#flang button').forEach(x => x.classList.toggle('on', x === b)); });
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
      if (JSON.stringify(v) !== JSON.stringify({ name: c.f.name, phone: c.f.phone, desc: c.f.desc, total: c.f.total, every: c.f.every, lang: c.f.lang, photo: c.f.photo })) { c.f = v; c.fat = now; }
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
  ${a.del ? '' : photoEditHTML(p)}
  <div class="row">${p.v || a.del ? '' : '<button class="btn red" data-void>إلغاء العملية</button>'}<button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => {
    hydrateImgs(el); el.querySelector('[data-x]').onclick = close; wirePhotoEdit(el, a, p, close, () => moveDetail(a, id), renderArt);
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
  <label>لغة كشف الحساب</label><div class="seg" id="alang"><button type="button" data-l="ar" class="${(f.lang || 'ar') === 'ar' ? 'on' : ''}">العربية</button><button type="button" data-l="fr" class="${f.lang === 'fr' ? 'on' : ''}">Français</button></div>
  <label>صورة</label>${pp.html}` };
}
function artEdit(a) {
  const form = artForm(a);
  sheet(`<h3>${a ? 'تعديل الحرفي' : 'حرفي جديد'}</h3>${form.html}<div class="row"><button class="btn pri gold" data-ok>حفظ</button><button class="btn" data-no>إلغاء</button></div>`, (el, close) => {
    const getPhoto = form.pp.init(el);
    el.querySelector('#alang').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) el.querySelectorAll('#alang button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('[data-no]').onclick = close;
    el.querySelector('[data-ok]').onclick = async () => {
      const v = { lang: el.querySelector('#alang .on')?.dataset.l || 'ar', name: el.querySelector('#an').value.trim(), phone: el.querySelector('#aph').value.trim(), desc: el.querySelector('#ad').value.trim(), total: 0, every: 0 };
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
      if (!await ask('حذف الكناش', `سيُحذف كناش <b>${esc(a.f.name)}</b> من كل هواتف المحل بعد المزامنة.`, 'حذف', true)) return;
      a.del = 1; a.dat = Date.now(); await save(a); toast('تم الحذف'); back();
    }
  }));
}
function artWaText(a) {
  const L = langOf(a), T = LT[L], b = artCalc(a).b;
  const line = (l, v, f) => balState(v) ? `${l}: ${f(Math.abs(v), L)} (${T['b' + balState(v)]})` : `${l}: ${T.b0}`;
  return `${L === 'fr' ? S.shop.fr || S.shop.ar : S.shop.ar}\n${T.stmt} — ${a.f.name}\n${line(T.money, b.cash, dhL)}\n${line(T.gold, b.gold, grL)}\n${line(T.silver, b.silver, grL)}`;
}
const artPhotos = a => { const L = langOf(a), T = LT[L], out = []; if (a.f.photo) out.push({ id: a.f.photo, cap: a.f.name }); artCalc(a).rows.forEach(({ p, n }) => { if (p.ph) out.push({ id: p.ph, cap: `${n} · ${T[p.dir]} · ${fdate(p.at)}${p.v ? ` (${T.void})` : ''}`, sub: T.AK[p.k] + ' — ' + artDetailL(p, L) }); }); return out; };
function artPages(a, issuedAt) {
  const P = PAL(), L = langOf(a), T = LT[L], fr = L === 'fr', k = artCalc(a), rows = k.rows, pages = [];
  const W = 1240, M = v => fr ? W - v : v, A = al => fr ? ({ right: 'left', left: 'right' }[al] || al) : al;
  const cols = [[1170, 1090, T.no], [1090, 860, T.date], [860, 690, T.op], [690, 70, T.det]];
  let i = 0, pageNo = 0;
  do {
    const { cv, x, H } = newPage();
    let y;
    if (pageNo === 0) {
      smallHeader(x, W, T.stmt);
      txt(x, a.f.name, M(W - 70), 300, `800 40px ${FONT_AR}`, P.ink, A('right'), 700);
      txt(x, a.f.phone || '', M(70), 300, `600 30px ${FONT_AR}`, P.acc, A('left'), 400);
      txt(x, `${T.on} ${fdate(issuedAt)} — ${ftime(issuedAt)}`, M(W - 70), 345, `500 24px ${FONT_AR}`, P.muted, A('right'));
      [[T.money, k.b.cash, dhL], [T.gold, k.b.gold, grL], [T.silver, k.b.silver, grL]].forEach(([l, v, f], j) => {
        const s = balState(v), X0 = 1170 - (j + 1) * 360 + 10, X = fr ? W - X0 - 340 : X0, Y = 375;
        rr(x, X, Y, 340, 140, 18); x.fillStyle = s > 0 ? '#e8f0fa' : s < 0 ? '#fdeeee' : '#f4f4f4'; x.fill(); x.strokeStyle = s > 0 ? '#1d5fa8' : s < 0 ? '#b3261e' : '#999'; x.lineWidth = 2.5; x.stroke();
        txt(x, l, X + 170, Y + 40, `700 28px ${FONT_AR}`, P.ink);
        fit(x, s ? f(Math.abs(v), L) : '—', X + 170, Y + 92, 40, FONT_AR, s > 0 ? '#174a85' : s < 0 ? '#8c1d18' : '#555', 'center', 310, 800);
        txt(x, T['b' + s], X + 170, Y + 126, `700 22px ${FONT_AR}`, s > 0 ? '#174a85' : s < 0 ? '#8c1d18' : '#555');
      });
      y = 550;
    } else {
      x.fillStyle = hdGrad(x, 0, 0, W, 110); x.fillRect(0, 0, W, 110);
      txt(x, `${S.shop.ar} — ${a.f.name} (${T.cont})`, W / 2, 70, `700 34px ${FONT_AR}`, P.hd, 'center', 1100);
      y = 150;
    }
    const rh = 52, headH = 56, maxRows = Math.floor((H - 110 - y - headH) / rh), slice = rows.slice(i, i + maxRows);
    rr(x, 70, y, 1100, headH + rh * Math.max(slice.length, 1), 16); x.fillStyle = '#fff'; x.fill();
    x.fillStyle = hdGrad(x, 70, y, 1170, y + headH); x.fillRect(70, y, 1100, headH);
    cols.forEach(([p1, p2, t]) => txt(x, t, M((p1 + p2) / 2), y + 38, `800 26px ${FONT_AR}`, P.hd));
    slice.forEach((r, j) => {
      const Y = y + headH + j * rh, cy = Y + rh / 2 + 9, p = r.p, col = p.v ? '#aaa' : '#111';
      if (j % 2) { x.fillStyle = P.soft; x.fillRect(70, Y, 1100, rh); }
      txt(x, String(r.n), M(1130), cy, `800 24px ${FONT_AR}`, P.acc);
      txt(x, `${fdate(p.at)}  ${ftime(p.at)}`, M(975), cy, `500 22px ${FONT_AR}`, col);
      txt(x, T[p.dir], M(775), cy, `800 24px ${FONT_AR}`, p.v ? '#aaa' : p.dir === 'give' ? '#174a85' : '#1d5b21');
      txt(x, T.AK[p.k] + ' — ' + artDetailL(p, L).replace(/[⁦⁩]/g, '') + (p.v ? ` (${T.void})` : ''), M(670), cy, `600 22px ${FONT_AR}`, col, A('right'), 580);
      if (p.v) { x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(90, cy - 7); x.lineTo(1080, cy - 7); x.stroke(); }
    });
    if (!slice.length) txt(x, T.none, W / 2, y + headH + 34, `500 24px ${FONT_AR}`, '#777');
    rr(x, 70, y, 1100, headH + rh * Math.max(slice.length, 1), 16); x.strokeStyle = P.acc; x.lineWidth = 2.5; x.stroke();
    footerBand(x, W, H, 80, [{ t: addrLine(L), y: 50, f: `700 24px ${FONT_AR}` }]);
    pages.push(cv); i += maxRows; pageNo++;
  } while (i < rows.length);
  return pages;
}
async function artPDF(a, withPhotos) {
  await fontsReady(); await loadLogo();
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

/* ---------- PDF (themes + Arabic / French) ---------- */
const FONT_AR = 'Tajawal, "Noto Naskh Arabic", "Noto Sans Arabic", sans-serif';
const FONT_RQ = '"Aref Ruqaa", "Noto Naskh Arabic", serif';
const FONT_FR = '"Cormorant Garamond", Georgia, serif';
async function fontsReady() { try { await Promise.all(['700 40px "Aref Ruqaa"', '400 30px Tajawal', '700 30px Tajawal', '800 30px Tajawal', '700 30px "Cormorant Garamond"', 'italic 600 30px "Cormorant Garamond"'].map(f => document.fonts.load(f, 'عبد Ab'))); } catch { } }
// receipt palettes: g = header gradient stops, hd = text on header, acc = accents, line = borders, soft = light fill, ink = body text
const PDFTH = {
  gold: { g: ['#fbefc0', '#e6c873', '#f6e3a3', '#c99a3c'], hd: '#1d1203', hd2: '#2a1a04', acc: '#8a6418', line: '#c99a3c', soft: '#fbf6e6', ink: '#111', muted: '#7a6a4d', name: FONT_RQ, fr: FONT_FR, deco: true },
  blue: { g: ['#163f70', '#1d4f8a', '#2f6fb3', '#4f8fd0'], hd: '#ffffff', hd2: '#dbe9fb', acc: '#1d4f8a', line: '#7fa7d6', soft: '#eef4fb', ink: '#0f1e2e', muted: '#5b6f86', name: FONT_RQ, fr: FONT_FR, deco: true },
  green: { g: ['#0b2e1f', '#134a32', '#1b5e3f', '#237a51'], hd: '#ffffff', hd2: '#cfe8d9', acc: '#1b5e3f', line: '#5fae86', soft: '#eef7f1', ink: '#0d1f16', muted: '#557063', name: FONT_RQ, fr: FONT_FR, deco: true },
  mono: { g: ['#000', '#000', '#000', '#000'], hd: '#fff', hd2: '#ddd', acc: '#000', line: '#000', soft: '#f2f2f2', ink: '#000', muted: '#555', name: FONT_AR, fr: FONT_AR, deco: false },
  office: { g: ['#2b579a', '#2b579a', '#2b579a', '#2b579a'], hd: '#fff', hd2: '#dde6f5', acc: '#2b579a', line: '#a6a6a6', soft: '#f2f6fc', ink: '#222', muted: '#666', name: FONT_AR, fr: FONT_AR, deco: false }
};
const PAL = () => PDFTH[S.shop.theme] || PDFTH.gold;
const LT = {
  ar: { rec: 'إيصال رقم', issued: 'تاريخ الإصدار', next: 'الدفعة القادمة', client: 'الزبون', phone: 'الهاتف', required: 'المبلغ المطلوب', collected: 'مجموع ما جمع', no: 'رقم', date: 'التاريخ', pay: 'الدفعة', rem: 'الباقي', cum: 'المجموع', paid: 'مجموع المدفوع', settled: 'خالص — لا يوجد باقي', extra: 'زائد للزبون', count: 'عدد الدفعات', stamp: 'ختم المحل', done: 'مكتمل', latest: 'آخر إيصال يلغي جميع الإيصالات السابقة · شكراً لتفهمكم', refund: 'إرجاع', void: 'ملغاة', p2t: 'رمز الزبون الخاص بك', p2a: 'قدّم هذا الرمز في كل زيارة للمحل', p2b: 'رمز مشفّر ومحمي — لا يُقرأ إلا داخل تطبيق المحل', p2c: 'آخر إيصال يلغي ما قبله', photos: 'صور الملف', product: 'صورة المنتوج', payN: 'دفعة', stmt: 'كشف حساب الحرفي', give: 'أعطيته', take: 'أعطاني', money: 'الفلوس', gold: 'الذهب', silver: 'الفضة', b1: 'لي عنده', 'b-1': 'له عندي', b0: 'متعادل', op: 'العملية', det: 'التفاصيل', none: 'لا توجد عمليات', cont: 'تابع', on: 'بتاريخ', karat: 'عيار', new: 'جديد', old: 'قديم', K: { cash: 'نقود', gold: 'ذهب', silver: 'فضة', item: 'أخرى' }, AK: { cash: 'فلوس', gold: 'ذهب', silver: 'فضة', item: 'أخرى' }, thanks: 'شكراً على ثقتكم', none2: 'لا توجد دفعات' },
  fr: { rec: 'Reçu N°', issued: 'Émis le', next: 'Prochain versement', client: 'Client', phone: 'Tél', required: 'Montant convenu', collected: 'Total versé', no: 'N°', date: 'Date', pay: 'Versement', rem: 'Reste', cum: 'Cumul', paid: 'Total payé', settled: 'Soldé — rien à payer', extra: 'Trop-perçu', count: 'Nombre de versements', stamp: 'Cachet du magasin', done: 'SOLDÉ', latest: 'Le dernier reçu annule les précédents · Merci de votre compréhension', refund: 'Remboursement', void: 'annulé', p2t: 'Votre code client', p2a: 'Présentez ce code à chaque visite', p2b: 'Code chiffré — lisible uniquement par l’application du magasin', p2c: 'le dernier reçu annule les précédents', photos: 'Photos du dossier', product: 'Photo du produit', payN: 'Versement', stmt: 'Relevé de compte', give: 'Donné', take: 'Reçu', money: 'Espèces', gold: 'Or', silver: 'Argent', b1: 'Il me doit', 'b-1': 'Je lui dois', b0: 'Équilibré', op: 'Opération', det: 'Détails', none: 'Aucune opération', cont: 'suite', on: 'Le', karat: 'carat', new: 'neuf', old: 'ancien', K: { cash: 'Espèces', gold: 'Or', silver: 'Argent', item: 'Autre' }, AK: { cash: 'Espèces', gold: 'Or', silver: 'Argent', item: 'Autre' }, thanks: 'Merci pour votre confiance', none2: 'Aucun versement' }
};
const langOf = r => r && r.f && r.f.lang === 'fr' ? 'fr' : 'ar';
const dhL = (n, L) => L === 'fr' ? '⁦' + money(n) + '⁩ DH' : dh(n);
const grL = (n, L) => L === 'fr' ? '⁦' + gnum(n) + ' g⁩' : gr(n);
function payLabelL(p, L) { const T = LT[L]; if (p.t === 'out') return T.refund; if (p.k === 'cash') return ''; return T.K[p.k] + (p.d ? ': ' + p.d : ''); }
function artDetailL(p, L) {
  const T = LT[L];
  if (p.k === 'cash') return dhL(p.a, L);
  if (p.k === 'item') return (p.d || T.AK.item) + (p.a ? ' — ' + dhL(p.a, L) : '');
  return [grL(p.g, L), p.k === 'gold' && p.kar ? (L === 'fr' ? p.kar + ' ' + T.karat + 's' : T.karat + ' ' + p.kar) : '', p.st ? T[p.st] : '', p.d].filter(Boolean).join(' · ');
}
function hdGrad(x, x0, y0, x1, y1) { const P = PAL(), g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, P.g[0]); g.addColorStop(.35, P.g[1]); g.addColorStop(.55, P.g[2]); g.addColorStop(1, P.g[3]); return g; }
const goldGrad = hdGrad;
function rr(x, X, Y, W, H, r) { x.beginPath(); x.roundRect(X, Y, W, H, PAL().deco ? r : Math.min(r, 6)); }
function txt(x, s, X, Y, font, color = '#2a1f0e', align = 'center', maxW) {
  s = String(s ?? '');
  x.font = font; x.fillStyle = color; x.textAlign = align; x.direction = /[؀-ۿ]/.test(s) ? 'rtl' : 'ltr';
  if (maxW) { let t = s; while (x.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -1); if (t !== s) t = t.slice(0, -1) + '…'; s = t; }
  x.fillText(s, X, Y);
}
function fit(x, s, X, Y, size, fam, color, align, maxW, weight = 700) { s = String(s ?? ''); let z = size; x.font = `${weight} ${z}px ${fam}`; while (x.measureText(s).width > maxW && z > 12) { z -= 2; x.font = `${weight} ${z}px ${fam}`; } txt(x, s, X, Y, `${weight} ${z}px ${fam}`, color, align); }
function wrap(x, s, maxW, font) { x.font = font; const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const w of para.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out; }
function corner(x, cx, cy, sx, sy) { x.save(); x.translate(cx, cy); x.scale(sx, sy); x.strokeStyle = PAL().hd; x.globalAlpha = .75; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 90); x.lineTo(0, 0); x.lineTo(90, 0); x.stroke(); x.beginPath(); x.moveTo(14, 60); x.quadraticCurveTo(14, 14, 60, 14); x.stroke(); x.beginPath(); x.arc(30, 30, 8, 0, 7); x.stroke(); x.restore(); }
function drawHeader(x, W, h) {
  x.fillStyle = hdGrad(x, 0, 0, W, h); x.fillRect(0, 0, W, h);
  if (!PAL().deco) return;
  x.strokeStyle = PAL().hd; x.globalAlpha = .75; x.lineWidth = 4; x.strokeRect(22, 22, W - 44, h - 44); x.globalAlpha = 1;
  corner(x, 34, 34, 1, 1); corner(x, W - 34, 34, -1, 1); corner(x, 34, h - 34, 1, -1); corner(x, W - 34, h - 34, -1, -1);
}
function footerBand(x, W, H, h, lines) {
  const P = PAL(); x.fillStyle = hdGrad(x, 0, H - h, W, H); x.fillRect(0, H - h, W, h);
  lines.forEach((l, i) => txt(x, l.t, W / 2, H - h + l.y, l.f, i ? P.hd2 : P.hd, 'center', 1120));
}
const phoneLine = () => [S.shop.phone, S.shop.phone2].filter(Boolean).join('  ·  ');
const addrLine = L => [L === 'fr' ? S.shop.addrFr || S.shop.addrAr : S.shop.addrAr, phoneLine()].filter(Boolean).join('  ·  ');
let PDF_LOGO = null;
async function loadLogo() { PDF_LOGO = null; if (!S.shop.logo) return; const b = await Photos.bytes(S.shop.logo); if (b) try { PDF_LOGO = await createImageBitmap(new Blob([b], { type: 'image/jpeg' })); } catch { } }
function drawLogo(x, cx, cy, r) {
  if (!PDF_LOGO) return false;
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip();
  const im = PDF_LOGO, sc = Math.max(2 * r / im.width, 2 * r / im.height); x.drawImage(im, cx - im.width * sc / 2, cy - im.height * sc / 2, im.width * sc, im.height * sc); x.restore();
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = PAL().hd; x.lineWidth = 4; x.stroke(); return true;
}
// full shop header (Arabic name | logo | French name, services, addresses, phones)
function shopHeader(x, W) {
  const P = PAL(), sh = S.shop, HH = 420; drawHeader(x, W, HH);
  const hasLogo = drawLogo(x, W / 2, 140, 66);
  fit(x, sh.ar, 910, 175, 92, P.name, P.hd, 'center', hasLogo ? 440 : 540);
  if (!hasLogo) { x.fillStyle = P.hd; x.globalAlpha = .6; x.fillRect(612, 80, 3, 120); x.globalAlpha = 1; }
  fit(x, sh.fr || '', 320, 160, 62, P.fr, P.hd, 'center', hasLogo ? 440 : 500);
  fit(x, sh.svcAr || '', W / 2, 255, 36, FONT_AR, P.hd, 'center', 1080, 800);
  fit(x, sh.svcFr || '', W / 2, 300, 30, P.fr, P.hd2, 'center', 1080);
  fit(x, sh.addrAr || '', 900, 350, 24, FONT_AR, P.hd2, 'center', 520); fit(x, sh.addrFr || '', 330, 350, 24, P.fr, P.hd2, 'center', 520);
  const ph = phoneLine(); x.font = `800 34px ${FONT_AR}`; const pw = Math.max(380, x.measureText(ph).width + 120);
  rr(x, W / 2 - pw / 2, 360, pw, 50, 25); x.fillStyle = '#ffffff22'; x.fill(); x.strokeStyle = P.hd; x.lineWidth = 2.5; x.stroke();
  txt(x, ph, W / 2 + 22, 397, `800 34px ${FONT_AR}`, P.hd);
  x.save(); x.translate(W / 2 - pw / 2 + 30, 368); x.scale(1.4, 1.4); x.strokeStyle = P.hd; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(new Path2D('M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z')); x.restore();
  return HH;
}
function smallHeader(x, W, sub) {
  const P = PAL(); drawHeader(x, W, 230);
  const hasLogo = drawLogo(x, 140, 115, 60);
  fit(x, S.shop.ar, W / 2, 112, 76, P.name, P.hd, 'center', hasLogo ? 800 : 1000);
  txt(x, sub || S.shop.fr || '', W / 2, 180, `700 38px ${P.fr}`, P.hd2, 'center', 1000);
}
function newPage() { const W = 1240, H = 1754, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); return { cv, x, W, H }; }

function page1(c, k, issuedAt) {
  const { cv, x, W, H } = newPage(), P = PAL(), L = langOf(c), T = LT[L], fr = L === 'fr';
  const M = v => fr ? W - v : v, A = a => fr ? ({ right: 'left', left: 'right' }[a] || a) : a;
  const boxM = (X0, Y, w, h) => { rr(x, fr ? W - X0 - w : X0, Y, w, h, 18); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = P.line; x.lineWidth = 2.5; x.stroke(); };
  shopHeader(x, W);
  txt(x, `${T.rec} ${k.count}`, M(W - 70), 470, `800 28px ${FONT_AR}`, P.acc, A('right'));
  txt(x, `${T.issued}: ${fdate(issuedAt)} — ${ftime(issuedAt)}`, M(70), 470, `500 24px ${FONT_AR}`, P.muted, A('left'));
  if (c.nd && c.s === 'open') txt(x, `${T.next}: ${fdate(c.nd)}`, W / 2 + (fr ? -60 : 60), 470, `800 26px ${FONT_AR}`, lateDays(c) ? '#b3261e' : '#1d5fa8');
  boxM(640, 495, 530, 84); txt(x, T.client + ':', M(1145), 550, `800 32px ${FONT_AR}`, P.ink, A('right')); txt(x, c.f.name, M(fr ? 980 : 1020), 550, `500 32px ${FONT_AR}`, '#000', A('right'), 340);
  boxM(70, 495, 540, 84); txt(x, T.phone + ':', M(585), 550, `800 32px ${FONT_AR}`, P.ink, A('right')); txt(x, c.f.phone || '—', M(120), 550, `500 32px ${FONT_AR}`, '#000', A('left'), 330);
  boxM(70, 598, 1100, 138);
  wrap(x, c.f.desc || '—', 1040, `500 26px ${FONT_AR}`).slice(0, 4).forEach((l, i) => txt(x, l, M(1140), 640 + i * 30, `500 26px ${FONT_AR}`, '#222', A('right')));
  rr(x, 70, 756, 1100, 84, 22); x.fillStyle = hdGrad(x, 70, 756, 1170, 840); x.fill();
  txt(x, (k.hasTotal ? T.required : T.collected) + ':', M(1135), 811, `800 38px ${FONT_AR}`, P.hd, A('right')); fit(x, dhL(k.hasTotal ? k.total : k.paid, L), M(110), 811, 38, FONT_AR, P.hd, A('left'), 600, 800);
  const tY = 862, headH = 64, footTop = H - 150, sumH = 110, stampH = 200;
  const rowsN = Math.max(k.rows.length, 6), rh = Math.min(56, (footTop - 30 - stampH - sumH - (tY + headH)) / rowsN);
  const cols = [[1170, 1060, T.no], [1060, 720, T.date], [720, 390, T.pay], [390, 70, k.hasTotal ? T.rem : T.cum]];
  rr(x, 70, tY, 1100, headH + rh * rowsN, 18); x.fillStyle = '#fff'; x.fill();
  x.save(); rr(x, 70, tY, 1100, headH + rh * rowsN, 18); x.clip(); x.fillStyle = hdGrad(x, 70, tY, 1170, tY + headH); x.fillRect(70, tY, 1100, headH); x.restore();
  cols.forEach(([a, b, t]) => txt(x, t, M((a + b) / 2), tY + 44, `800 30px ${FONT_AR}`, P.hd));
  x.strokeStyle = P.line; x.lineWidth = 1.5;
  for (let i = 0; i <= rowsN; i++) { x.beginPath(); x.moveTo(70, tY + headH + i * rh); x.lineTo(1170, tY + headH + i * rh); x.stroke(); }
  [1060, 720, 390].forEach(cx => { x.beginPath(); x.moveTo(M(cx), tY); x.lineTo(M(cx), tY + headH + rh * rowsN); x.stroke(); });
  rr(x, 70, tY, 1100, headH + rh * rowsN, 18); x.lineWidth = 2.5; x.strokeStyle = P.acc; x.stroke();
  const fs = Math.max(16, Math.min(28, rh * .5));
  for (let i = 0; i < rowsN; i++) {
    const y = tY + headH + i * rh + rh / 2 + fs * .36, r = k.rows[i];
    txt(x, String(i + 1), M(1115), y, `800 ${fs}px ${FONT_AR}`, P.acc);
    if (!r) continue;
    const col = r.p.v ? '#aaa' : r.p.t === 'out' ? '#b3261e' : '#111';
    txt(x, `${fdate(r.p.at)}  ${ftime(r.p.at)}`, M(890), y, `500 ${fs}px ${FONT_AR}`, col);
    const lbl = r.p.t === 'out' ? '− ' + money(r.p.a) + ` (${T.refund})` : r.p.k === 'cash' ? money(r.p.a) : payLabelL(r.p, L) + (r.p.a > 0 ? ' — ' + money(r.p.a) : '');
    txt(x, lbl + (r.p.v ? ` (${T.void})` : ''), M(555), y, `700 ${r.p.k === 'cash' ? fs : fs * .85}px ${FONT_AR}`, col, 'center', 320);
    txt(x, r.p.v ? '—' : money(k.hasTotal ? r.rem : r.cum), M(230), y, `700 ${fs}px ${FONT_AR}`, col);
    if (r.p.v) { x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(M(400), y - fs * .3); x.lineTo(M(1050), y - fs * .3); x.stroke(); }
  }
  const sY = tY + headH + rh * rowsN + 24;
  rr(x, fr ? 70 : 640, sY, 530, 84, 18); x.fillStyle = P.soft; x.fill(); x.strokeStyle = P.line; x.lineWidth = 2; x.stroke();
  fit(x, (k.hasTotal ? T.paid : T.collected) + ': ' + dhL(k.paid, L), M(905), sY + 54, 32, FONT_AR, P.ink, 'center', 500, 800);
  if (k.hasTotal) {
    const done = k.rem <= 0.005 || c.s === 'closed';
    rr(x, fr ? 630 : 70, sY, 540, 84, 18); x.fillStyle = done ? '#e8f4e8' : '#fdeeee'; x.fill(); x.strokeStyle = done ? '#2e7d32' : '#b3261e'; x.stroke();
    fit(x, k.rem <= 0.005 ? (k.rem < -0.005 ? T.extra + ': ' + dhL(-k.rem, L) : T.settled) : T.rem + ': ' + dhL(k.rem, L), M(340), sY + 54, 32, FONT_AR, done ? '#1d5b21' : '#8c1d18', 'center', 500, 800);
  } else {
    rr(x, fr ? 630 : 70, sY, 540, 84, 18); x.fillStyle = P.soft; x.fill(); x.strokeStyle = P.line; x.stroke();
    txt(x, T.count + ': ' + c.p.filter(p => !p.v).length, M(340), sY + 54, `800 32px ${FONT_AR}`, P.ink);
  }
  const bY = footTop - 30 - stampH + 10;
  rr(x, fr ? 70 : 700, bY, 470, stampH - 20, 22); x.strokeStyle = P.acc; x.lineWidth = 2.5; x.stroke();
  txt(x, T.stamp, M(935), bY + 50, `700 32px ${FONT_AR}`, P.acc);
  if (c.s === 'closed') { x.save(); x.translate(M(935), bY + 120); x.rotate(-.12); x.strokeStyle = '#2e7d32'; x.lineWidth = 4; rr(x, -130, -36, 260, 64, 10); x.stroke(); txt(x, T.done, 0, 14, `800 40px ${FONT_AR}`, '#2e7d32'); x.restore(); }
  txt(x, 'Merci pour votre confiance', M(360), bY + 55, `italic 600 46px ${FONT_FR}`, P.acc);
  x.strokeStyle = P.acc; x.lineWidth = 2; x.beginPath(); x.moveTo(M(170), bY + 82); x.lineTo(M(550), bY + 82); x.stroke();
  txt(x, 'شكراً على ثقتكم', M(360), bY + 155, `700 58px ${P.name}`, P.acc);
  footerBand(x, W, H, 150, [{ t: fr ? (S.shop.footFr || '') : (S.shop.footAr || ''), y: 65, f: `700 28px ${FONT_AR}` }, { t: T.latest, y: 108, f: `700 24px ${FONT_AR}` }]);
  return cv;
}
function page2(c, k, issuedAt, url) {
  const { cv, x, W, H } = newPage(), P = PAL(), L = langOf(c), T = LT[L];
  smallHeader(x, W);
  txt(x, T.p2t, W / 2, 340, `800 54px ${FONT_AR}`, P.ink);
  txt(x, c.f.name, W / 2, 410, `500 38px ${FONT_AR}`, P.acc, 'center', 1000);
  const q = qrCanvas(url, 820), S2 = q.width, X = (W - S2) / 2, Y = 460;
  rr(x, X - 24, Y - 24, S2 + 48, S2 + 48, 28); x.fillStyle = hdGrad(x, X, Y, X + S2, Y + S2); x.fill();
  x.imageSmoothingEnabled = false; x.drawImage(q, X, Y);
  const tY = Y + S2 + 90;
  txt(x, T.p2a, W / 2, tY, `800 40px ${FONT_AR}`, P.ink);
  txt(x, T.p2b, W / 2, tY + 60, `500 30px ${FONT_AR}`, P.muted);
  txt(x, `${T.rec} ${k.count} · ${fdate(issuedAt)} ${ftime(issuedAt)} · ${T.p2c}`, W / 2, tY + 110, `500 28px ${FONT_AR}`, P.muted);
  footerBand(x, W, H, 90, [{ t: addrLine(L), y: 55, f: `700 28px ${FONT_AR}` }]);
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
function photoList(c) {
  const L = langOf(c), T = LT[L], out = [];
  if (c.f.photo) out.push({ id: c.f.photo, cap: T.product });
  calc(c).rows.forEach(({ p, n }) => { if (p.ph) out.push({ id: p.ph, cap: `${T.payN} ${n} · ${fdate(p.at)}${p.v ? ` (${T.void})` : ''}`, sub: payLabelL(p, L) || (p.a ? dhL(p.a, L) : '') }); });
  return out;
}
async function photoPages(c, list) {
  list = list || photoList(c); const pages = [], P = PAL(), T = LT[langOf(c)];
  const imgs = [];
  for (const it of list) { const b = await Photos.bytes(it.id); if (b) { try { imgs.push({ ...it, bmp: await createImageBitmap(new Blob([b], { type: 'image/jpeg' })) }); } catch { } } }
  const per = 6, cw = 520, ch = 420;
  for (let i = 0; i < imgs.length; i += per) {
    const { cv, x, W, H } = newPage();
    smallHeader(x, W, T.photos);
    txt(x, c.f.name, W / 2, 285, `700 38px ${FONT_AR}`, P.acc, 'center', 1000);
    imgs.slice(i, i + per).forEach((im, j) => {
      const col = j % 2, row = Math.floor(j / 2), X = col ? 70 : 650, Y = 320 + row * 460;
      rr(x, X - 6, Y - 6, cw + 12, ch + 12, 16); x.fillStyle = P.soft; x.fill(); x.strokeStyle = P.line; x.lineWidth = 2; x.stroke();
      const sc = Math.min(cw / im.bmp.width, ch / im.bmp.height), w = im.bmp.width * sc, h = im.bmp.height * sc;
      x.drawImage(im.bmp, X + (cw - w) / 2, Y + (ch - h) / 2, w, h);
      txt(x, im.cap, X + cw / 2, Y + ch + 34, `700 24px ${FONT_AR}`, P.ink, 'center', cw);
      if (im.sub) txt(x, im.sub, X + cw / 2, Y + ch + 62, `500 20px ${FONT_AR}`, P.muted, 'center', cw);
    });
    footerBand(x, W, H, 80, [{ t: addrLine(langOf(c)), y: 50, f: `700 26px ${FONT_AR}` }]);
    pages.push(cv);
  }
  return pages;
}
async function receiptPDF(c, withPhotos) {
  await fontsReady(); await loadLogo();
  const k = calc(c), now = Date.now(), url = await codeURL(c);
  const pages = [page1(c, k, now), page2(c, k, now, url)];
  if (withPhotos) pages.push(...await photoPages(c));
  const imgs = []; for (const p of pages) imgs.push(await jpeg(p));
  return new File([makePDF(imgs)], `${langOf(c) === 'fr' ? 'Recu' : 'Recu'}_${safeName(c.f.name)}_${k.count}_${today()}.pdf`, { type: 'application/pdf' });
}
function download(file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
// the number as WhatsApp search finds it: digits without the leading 0 or country code (6XXXXXXXX)
function searchNum(p) { const d = intlPhone(p); return d.startsWith('212') ? d.slice(3) : p.replace(/\D/g, ''); }
function intlPhone(p) { let d = p.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 10 && d[0] === '0') d = '212' + d.slice(1); if (d.length === 9 && /^[5-7]/.test(d)) d = '212' + d; return d; }
function waText(c) {
  const k = calc(c), L = langOf(c), T = LT[L], shop = L === 'fr' ? S.shop.fr || S.shop.ar : S.shop.ar;
  const lines = L === 'fr' ? [`Bonjour ${c.f.name},`, `${T.rec} ${k.count}`] : [`مرحباً ${c.f.name}،`, `${T.rec} ${k.count}`];
  if (k.hasTotal) lines.push(`${T.required}: ${dhL(k.total, L)}`, `${T.paid}: ${dhL(k.paid, L)}`, `${T.rem}: ${k.rem > 0.005 ? dhL(k.rem, L) : T.settled}`);
  else lines.push(`${T.collected}: ${dhL(k.paid, L)}`);
  if (c.nd && c.s === 'open') lines.push(`${T.next}: ${fdate(c.nd)}`);
  return [shop, ...lines, T.thanks].join('\n').replace(/[\u2066\u2069]/g, '');
}
function remindText(c) {
  const k = calc(c), L = langOf(c), shop = L === 'fr' ? S.shop.fr || S.shop.ar : S.shop.ar, d = c.nd ? fdate(c.nd) : '';
  const rest = k.hasTotal && k.rem > 0.005 ? (L === 'fr' ? `\nReste à payer : ${dhL(k.rem, L)}` : `\nالباقي: ${dhL(k.rem, L)}`) : '';
  return (L === 'fr' ? `Bonjour ${c.f.name},\nPetit rappel de ${shop} : votre versement était prévu le ${d}.${rest}\nMerci de passer au magasin. Tél : ${phoneLine()}` : `السلام عليكم ${c.f.name}،\nتذكير من ${shop}: كان موعد دفعتكم يوم ${d}.${rest}\nنرجو المرور بالمحل. الهاتف: ${phoneLine()}`).replace(/[\u2066\u2069]/g, '');
}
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
    const tick = async () => { if (!stream) return; try { const r = await d.detect(v); if (r) { stopScan(); navigator.vibrate?.(80); return scanned(r); } } catch { } scanTimer = setTimeout(tick, 220); };
    tick();
  } catch (e) { $('#scanHint').textContent = e.message === 'jsqr' ? 'القارئ يحتاج اتصالاً بالإنترنت أول مرة' : 'تعذر فتح الكاميرا — اسمح بالوصول إليها أو استعمل «من صورة»'; }
}
function scanned(r) {
  if (SETUP.scanFor === 'pair') {
    SETUP.scanFor = null; const m = String(r).match(/#l=([A-Za-z0-9_-]+)/);
    history.replaceState(null, '', baseURL()); show('setup');
    if (!m) return info('رمز غير مناسب', 'هذا ليس رمز ربط. في الهاتف الرئيسي: الإعدادات ← Google Drive ← ربط هاتف آخر.');
    SETUP.pairBlob = m[1]; renderSetup(); return;
  }
  history.replaceState({ v: 'list' }, ''); show('list'); handleCode(r);
}
function stopScan() { clearTimeout(scanTimer); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
$('#scanBtn').onclick = startScan;
$('#scanCancel').onclick = () => { if (!S.key) { stopScan(); SETUP.scanFor = null; history.replaceState(null, '', baseURL()); show('setup'); } else back(); };
$('#scanFile').onclick = () => $('#scanImg').click();
$('#scanImg').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = await getDetector(); const img = await createImageBitmap(f); const r = await d.detect(img); if (!r) return toast('لم يتم العثور على رمز في الصورة'); stopScan(); scanned(r); }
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
  if (!m) return info('رمز غير معروف', 'هذا الرمز ليس من إيصالات هذا المحل.');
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

/* ---------- Drive sync through the shop's Apps Script ---------- */
// The developer's activation server (Apps Script web app URL ending with /exec).
// Leave empty only while testing: then "new shop" needs no developer password.
const DEV_SERVER = '';
const linked = () => !!S.gas;
const canAuto = () => !!S.gas;
function codeGS(secret, folder) {
  return `// دفتر الدفعات — خادم المزامنة مع Google Drive (Apps Script)
// لا تشارك هذا الكود مع أحد: فيه الرمز السري للمحل.
const SECRET = '${secret}';
const FOLDER = '${folder.replace(/'/g, '')}';
const DATA = '${DATA}';
const LINK = 'lien-app-script.txt';

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
    if (bad >= 30) return out_({ ok: false, error: 'locked' });
    if (req.secret !== SECRET) { cache.put('bad', String(bad + 1), 900); return out_({ ok: false, error: 'secret' }); }
    const folder = folder_();
    if (req.action === 'ping') { link_(folder); return out_({ ok: true, photos: true, v: 2 }); }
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
        link_(folder);
        return out_({ ok: true, modified: f.getLastUpdated().getTime() });
      } finally { lock.releaseLock(); }
    }
    if (req.action === 'putPhoto' || req.action === 'getPhoto') {
      if (!/^[\\w-]{6,40}$/.test(req.id)) return out_({ ok: false, error: 'id' });
      const pf = sub_(folder, 'photos'), f = find_(pf, req.id + '.txt');
      if (req.action === 'getPhoto') return out_({ ok: true, data: f ? f.getBlob().getDataAsString() : null });
      if (!f) pf.createFile(req.id + '.txt', req.data, 'text/plain');
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}
function doGet() { return out_({ ok: true, app: 'carnet' }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function folder_() { const it = DriveApp.getFoldersByName(FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER); }
function sub_(folder, name) { const it = folder.getFoldersByName(name); return it.hasNext() ? it.next() : folder.createFolder(name); }
function find_(folder, name) { const it = folder.getFilesByName(name); return it.hasNext() ? it.next() : null; }
// keeps the link of this server in Drive, to restore the app on a new phone
function link_(folder) { if (!find_(folder, LINK)) folder.createFile(LINK, ScriptApp.getService().getUrl() + '\\n', 'text/plain'); }
`;
}
function devCodeGS() {
  return `// دفتر الدفعات — خادم المطور (تفعيل المحلات الجديدة)
// غيّر كلمة السر ثم انشر: Déployer ← Nouveau déploiement ← Application Web ← Moi ← Tout le monde
const DEV_PASSWORD = 'غيّر-هذه-الكلمة';

function doPost(e) {
  const cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
  if (bad >= 10) return out_({ ok: false, error: 'locked' });
  let req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) { }
  if (req.pass !== DEV_PASSWORD) { cache.put('bad', String(bad + 1), 900); return out_({ ok: false, error: 'pass' }); }
  console.log('activation', req.shop || '', new Date());
  return out_({ ok: true });
}
function doGet() { return out_({ ok: true, app: 'carnet-dev' }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;
}
async function post(url, body) {
  let r;
  try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }); }
  catch { throw new Error('gasnet'); }
  if (!r.ok) throw new Error('Apps Script ' + r.status);
  let j; try { j = await r.json(); } catch { throw new Error('gasfmt'); }
  if (!j.ok) throw new Error(j.error || 'gas');
  return j;
}
const gas = (body, cfg = S.gas) => post(cfg.url, { ...body, secret: cfg.secret });
async function decodeRemote(text) {
  if (!text) return { cs: [], shop: null };
  const j = JSON.parse(text); if (j.kid !== S.kidHex) throw new Error('kid');
  const d = await dec(j.data);
  return Array.isArray(d) ? { cs: d.map(norm), shop: null } : { cs: (d.cs || []).map(norm), shop: d.shop || null };
}
async function mergeIn(remote, missing) {
  const rmap = new Map(remote.cs.map(c => [c.id, c])), ids = new Set([...rmap.keys(), ...S.cs.keys()]);
  const localChanged = [], merged = []; let needUpload = missing;
  for (const id of ids) {
    const l = S.cs.get(id), r = rmap.get(id), m = merge(l, r);
    merged.push(m);
    if (!l || compare(m, l) !== 'same') localChanged.push(m);
    if (!r || compare(m, r) !== 'same') needUpload = true;
  }
  if (localChanged.length) { localChanged.forEach(c => S.cs.set(c.id, c)); await store.putMany(localChanged); }
  let shopChanged = false;
  if (remote.shop && (remote.shop.sat || 0) > (S.shop.sat || 0)) { S.shop = { ...SHOP_EMPTY, ...remote.shop }; await meta.set('shop', S.shop); shopChanged = true; }
  else if (!remote.shop || (S.shop.sat || 0) > (remote.shop.sat || 0)) needUpload = true;
  return { merged, localChanged, needUpload, shopChanged };
}
async function fileContent(list) { return JSON.stringify({ app: 'carnet', v: 2, kid: S.kidHex, updatedAt: Date.now(), by: S.device, data: await enc({ cs: list.map(pack), shop: S.shop }) }); }
async function syncGas() {
  for (let i = 0; i < 3; i++) {
    const g = await gas({ action: 'get' });
    const m = await mergeIn(await decodeRemote(g.content), !g.content);
    if (m.shopChanged) applyShop();
    if (!m.needUpload) return m.localChanged.length + (m.shopChanged ? 1 : 0);
    try { await gas({ action: 'put', content: await fileContent(m.merged), base: g.modified }); return m.localChanged.length + (m.shopChanged ? 1 : 0); }
    catch (e) { if (e.message !== 'conflict') throw e; }
  }
  throw new Error('conflict');
}
const syncErrMsg = e => ({ locked: 'محاولات خاطئة كثيرة، الخادم مقفل 15 دقيقة', kid: 'كلمة سر هذا الهاتف تختلف عن كلمة سر البيانات في Drive', secret: 'كلمة السر لا تطابق خادم Apps Script', gasfmt: 'الرابط ليس رابط Apps Script صحيحاً (يجب أن ينتهي بـ /exec، والوصول: Tout le monde)', gasnet: 'تعذر الوصول إلى Apps Script — تحقق من الإنترنت والرابط', conflict: 'تعارض متكرر، أعد المحاولة', pass: 'كلمة سر المطور غير صحيحة' }[e.message] || e.message);
function setSync(st, err = '') {
  S.syncState = st; S.syncErr = err;
  $('#syncDot').className = 'dot ' + ({ ok: 'ok', busy: 'busy', offline: 'warn', err: 'err' }[st] || '');
  const b = $('#authBanner');
  if (st === 'err') b.innerHTML = `<div class="banner bad">خطأ في المزامنة: ${esc(err)}</div>`;
  else if (!linked() && S.role === 'main') b.innerHTML = `<button class="banner info" style="width:100%;text-align:start;cursor:pointer" data-goset="drive">${ic('warn')} البيانات محفوظة في هذا الهاتف فقط — اضغط لربط Google Drive</button>`;
  else b.innerHTML = '';
  if (current === 'set' && S.setPage === 'drive') renderSettings();
}
$('#authBanner').addEventListener('click', e => { const g = e.target.closest('[data-goset]'); if (g) { openSettings(g.dataset.goset); } });
let syncing = null, syncTimer = null;
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync().catch(() => { }), 4000); }
function sync() {
  if (syncing) return syncing;
  syncing = (async () => {
    if (!linked()) return setSync('off');
    if (!navigator.onLine) return setSync('offline');
    setSync('busy');
    try {
      const changed = await syncGas();
      await Photos.upload();
      S.lastSync = Date.now(); await meta.set('lastSync', S.lastSync); await meta.set('dirty', false);
      setSync('ok');
      if (changed) { if (current === 'list') renderList(); if (current === 'cust') renderCust(); if (current === 'art') renderArt(); }
    } catch (e) { setSync('err', syncErrMsg(e)); throw e; }
  })().finally(() => { syncing = null; });
  return syncing;
}
window.addEventListener('online', () => sync().catch(() => { }));
setInterval(() => { if (document.visibilityState === 'visible' && S.key && linked()) sync().catch(() => { }); }, 5 * 60e3);
$('#syncBtn').onclick = async () => {
  if (!linked()) return openSettings('drive');
  try { await sync(); toast(S.syncState === 'ok' ? 'تمت المزامنة ✓' : S.syncState === 'offline' ? 'لا يوجد اتصال بالإنترنت' : 'لم تكتمل المزامنة'); } catch { toast('تعذرت المزامنة'); }
};
async function saveGas(url, secret) {
  url = url.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) { toast('الرابط يجب أن يبدأ بـ https://script.google.com/macros/s/ وينتهي بـ /exec'); return false; }
  const cfg = { url, secret };
  try { await gas({ action: 'ping' }, cfg); }
  catch (e) { info('تعذر الاتصال بـ Apps Script', esc(syncErrMsg(e))); return false; }
  S.gas = cfg; await meta.set('gas', cfg);
  sync().then(() => toast('تم الربط والمزامنة ✓')).catch(() => { });
  return true;
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
function showCodeSheet(code, title = 'كود Apps Script') {
  sheet(`<h3>${esc(title)}</h3><p class="muted">انسخ كل النص والصقه في script.google.com. لا تشاركه مع أحد.</p><textarea id="gsCode" rows="12" dir="ltr" readonly style="font:12px/1.4 ui-monospace,monospace">${esc(code)}</textarea><div class="row"><button class="btn dark" data-c>نسخ</button><button class="btn" data-x>إغلاق</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = close;
    el.querySelector('[data-c]').onclick = async () => { el.querySelector('#gsCode').select(); if (await copyText(code)) toast('تم النسخ ✓'); else toast('حدّد النص وانسخه يدوياً'); };
  });
}
// asks the shop password and checks it against this phone's key
function askShopPassword(title, note) {
  return new Promise(res => sheet(`<h3>${esc(title)}</h3>${note ? `<p class="muted">${note}</p>` : ''}<label for="spw">كلمة سر المحل</label><input id="spw" type="password" autocomplete="current-password"><div class="row"><button class="btn dark" data-ok>متابعة</button><button class="btn" data-x>إلغاء</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = () => { close(); res(null); };
    const go = async () => {
      const b = el.querySelector('[data-ok]'); b.disabled = true; b.textContent = '…';
      const d = await deriveKey(el.querySelector('#spw').value);
      if (hex(d.kid) !== S.kidHex) { b.disabled = false; b.textContent = 'متابعة'; return toast('كلمة السر غير صحيحة'); }
      close(); res(d);
    };
    el.querySelector('[data-ok]').onclick = go;
    el.querySelector('#spw').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }));
}
async function gasSecret() { const s = await meta.get('gasSecret2'); if (s) return s; const d = await askShopPassword('كلمة سر المحل', 'لإنشاء الرمز السري لخادم Apps Script.'); if (!d) return null; await meta.set('gasSecret2', d.gs); return d.gs; }
async function gsFolder() { let f = await meta.get('gsFolder'); if (!f) { f = S.shop.ar === SHOP_DEFAULT.ar ? 'Bijouterie Abd Elhanine' : 'Carnet - ' + (S.shop.fr || S.shop.ar || 'Magasin'); await meta.set('gsFolder', f); } return f; }
async function pairDialog() {
  const url = baseURL() + '#l=' + await enc({ u: S.gas.url, s: S.gas.secret });
  sheet(`<h3>ربط هاتف آخر</h3><p>في الهاتف الجديد: افتح التطبيق ← <b>ربط هاتف ثانوي</b> ← امسح هذا الرمز ← اكتب كلمة سر المحل.</p><div class="qrshow" id="pq"></div><p class="muted">الرمز مشفّر بكلمة سر المحل، ولا يعمل بدونها.</p><div class="row"><button class="btn dark" data-x>إغلاق</button></div>`, (el, close) => { el.querySelector('#pq').appendChild(qrCanvas(url, 600)); el.querySelector('[data-x]').onclick = close; });
}

/* ---------- notification icons (white, no square) ---------- */
const BADGES = {
  ring: '<circle cx="12" cy="14.5" r="6.5"/><path d="M9 5l3-3 3 3-3 2.6z"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12"/>',
  necklace: '<path d="M4 3c0 7 4 11 8 11s8-4 8-11"/><path d="M12 14l-2.5 3 2.5 4 2.5-4z"/>',
  watch: '<circle cx="12" cy="12" r="6"/><path d="M12 9v3l2 1.5M9 6.5L10 2h4l1 4.5M9 17.5l1 4.5h4l1-4.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.2 7.8L20 19M8.2 16.2L20 5"/>'
};
async function badgeURL() {
  const cached = await meta.get('badgeURL'); if (cached && cached.key === (S.shop.badge + '|' + S.shop.badgeImg)) return cached.url;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d');
  if (S.shop.badge === 'custom' && S.shop.badgeImg) {
    const b = await Photos.bytes(S.shop.badgeImg);
    if (b) {
      const bmp = await createImageBitmap(new Blob([b])); const sc = Math.min(80 / bmp.width, 80 / bmp.height);
      x.drawImage(bmp, (96 - bmp.width * sc) / 2, (96 - bmp.height * sc) / 2, bmp.width * sc, bmp.height * sc);
      const d = x.getImageData(0, 0, 96, 96), px = d.data;
      for (let i = 0; i < px.length; i += 4) { const lum = (px[i] + px[i + 1] + px[i + 2]) / 3, a = px[i + 3] < 250 ? px[i + 3] : (lum < 200 ? 255 : 0); px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = a; }
      x.putImageData(d, 0, 0);
    }
  } else {
    const tmp = document.createElement('div'); tmp.innerHTML = `<svg>${BADGES[S.shop.badge] || BADGES.ring}</svg>`;
    x.scale(4, 4); x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineJoin = x.lineCap = 'round';
    for (const el of tmp.firstChild.children) {
      if (el.tagName === 'circle') { x.beginPath(); x.arc(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r'), 0, 7); x.stroke(); }
      else x.stroke(new Path2D(el.getAttribute('d')));
    }
  }
  const url = cv.toDataURL('image/png'); await meta.set('badgeURL', { key: S.shop.badge + '|' + S.shop.badgeImg, url }); return url;
}

/* ---------- late customers: badge + notification ---------- */
async function checkLate() {
  if (!S.key) return;
  const late = [...S.cs.values()].filter(c => lateDays(c) > 0);
  try { late.length ? navigator.setAppBadge?.(late.length) : navigator.clearAppBadge?.(); } catch { }
  if (!late.length || !('Notification' in window) || Notification.permission !== 'granted' || !await meta.get('notif')) return;
  if (await meta.get('notifDay') === today()) return;
  await meta.set('notifDay', today());
  notify(`زبائن متأخرون عن الدفع: ${late.length}`, late.slice(0, 5).map(c => `${c.f.name} (${lateDays(c)} يوم)`).join('، ') + (late.length > 5 ? '…' : ''));
}
async function notify(title, body) {
  try {
    const reg = await navigator.serviceWorker?.ready;
    const opt = { body, tag: 'late', icon: 'icons/icon-192.png', badge: await badgeURL(), dir: 'rtl', lang: 'ar' };
    reg ? reg.showNotification(title, opt) : new Notification(title, opt);
  } catch { }
}
async function registerPeriodic() {
  try { const reg = await navigator.serviceWorker?.ready; if (reg?.periodicSync) await reg.periodicSync.register('late-check', { minInterval: 12 * 36e5 }); } catch { }
}

/* ---------- lock: PIN code and/or fingerprint / face ---------- */
const Lock = {
  on: false, pending: [], entry: '',
  async supported() { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } },
  hiddenAt() { try { return +localStorage.getItem('hiddenAt') || 0; } catch { return 0; } },
  markHidden() { try { localStorage.setItem('hiddenAt', String(Date.now())); } catch { } },
  async active() { return !!(await meta.get('pin') || await meta.get('bio')); },
  async needed() { if (!await this.active()) return false; const after = (await meta.get('lockAfter')) ?? 5 * 60e3; return Date.now() - this.hiddenAt() > after; },
  whenOpen(f) { this.on ? this.pending.push(f) : f(); },
  async pinHash(pin, salt) { const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64u(salt), iterations: 150000, hash: 'SHA-256' }, base, 128))); },
  async setPin(pin) { const salt = b64u(crypto.getRandomValues(new Uint8Array(16))); await meta.set('pin', { salt, h: await this.pinHash(pin, salt), n: pin.length }); await meta.del('pinFail'); },
  async enableBio() {
    if (!await this.supported()) return info('غير متوفر', 'هذا الهاتف أو المتصفح لا يدعم البصمة أو الوجه.');
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: S.shop.fr || 'Carnet' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'carnet-' + (S.device || 'phone'), displayName: (S.shop.ar || 'المحل') + ' — ' + (S.device || 'الهاتف') },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none'
      } });
      await meta.set('bio', { id: b64u(new Uint8Array(cred.rawId)), at: Date.now() }); toast('تم تفعيل البصمة ✓');
    } catch (e) { if (e.name !== 'NotAllowedError') info('تعذر التفعيل', esc(e.message)); }
  },
  async verifyBio() { const bio = await meta.get('bio'); await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64u(bio.id) }], userVerification: 'required', timeout: 60000 } }); },
  async lock() {
    if (this.on || !await this.active()) return;
    this.on = true; this.entry = ''; document.querySelectorAll('.scrim').forEach(x => x.remove()); stopScan();
    const pin = await meta.get('pin'), bio = await meta.get('bio');
    $('#lock').innerHTML = `<div class="lockin">
      ${S.shop.logo ? `<img class="llogo" data-ph="${esc(S.shop.logo)}" alt="">` : `<svg class="lic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`}
      <div class="lname">${esc(S.shop.ar || 'التطبيق مقفل')}</div>
      ${pin ? `<p>أدخل الرمز السري</p><div class="dots">${'<i></i>'.repeat(pin.n)}</div><p class="lmsg" id="lockMsg"></p>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-d="${n}">${n}</button>`).join('')}${bio ? `<button data-bio aria-label="البصمة">${ic('finger')}</button>` : '<span></span>'}<button data-d="0">0</button><button data-del aria-label="مسح">${ic('back')}</button></div>`
      : `<p>التطبيق مقفل</p><button class="btn pri gold" data-bio>${ic('finger')} فتح بالبصمة أو الوجه</button><p class="lmsg" id="lockMsg"></p>`}
      <button class="linkbtn" data-pw>نسيت الرمز؟ افتح بكلمة سر المحل</button></div>`;
    $('#lock').hidden = false; hydrateImgs($('#lock'));
    if (bio && !pin) this.tryBio(true);
  },
  async tryBio(auto) { try { await this.verifyBio(); this.unlock(); } catch { if (!auto) $('#lockMsg').textContent = 'لم يتم التحقق — حاول من جديد'; } },
  async press(d) {
    const pin = await meta.get('pin'); if (!pin) return;
    const fail = await meta.get('pinFail') || { n: 0, until: 0 };
    if (Date.now() < fail.until) { $('#lockMsg').textContent = `انتظر ${Math.ceil((fail.until - Date.now()) / 1000)} ثانية`; return; }
    this.entry += d; this.paint(pin.n);
    if (this.entry.length < pin.n) return;
    const ok = await this.pinHash(this.entry, pin.salt) === pin.h; const tried = this.entry; this.entry = '';
    if (ok && tried) { await meta.del('pinFail'); return this.unlock(); }
    fail.n++; if (fail.n % 5 === 0) fail.until = Date.now() + (fail.n >= 10 ? 5 * 60e3 : 30e3);
    await meta.set('pinFail', fail);
    $('#lock .dots').classList.add('shake'); setTimeout(() => { $('#lock .dots')?.classList.remove('shake'); this.paint(pin.n); }, 400);
    $('#lockMsg').textContent = fail.until > Date.now() ? 'محاولات كثيرة — انتظر قليلاً' : 'الرمز غير صحيح';
  },
  paint(n) { document.querySelectorAll('#lock .dots i').forEach((e, i) => e.classList.toggle('on', i < this.entry.length)); },
  unlock() { this.on = false; $('#lock').hidden = true; $('#lock').innerHTML = ''; this.markHidden(); const q = this.pending; this.pending = []; q.forEach(f => f()); }
};
$('#lock').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.d) Lock.press(b.dataset.d);
  else if ('del' in b.dataset) { Lock.entry = Lock.entry.slice(0, -1); Lock.paint((await meta.get('pin'))?.n || 4); }
  else if ('bio' in b.dataset) Lock.tryBio(false);
  else if ('pw' in b.dataset) { const d = await askShopPassword('فتح بكلمة سر المحل'); if (d) { await meta.del('pinFail'); Lock.unlock(); } }
});
document.addEventListener('keydown', e => { if (Lock.on && /^[0-9]$/.test(e.key)) Lock.press(e.key); });
document.addEventListener('visibilitychange', async () => {
  if (!S.key) return;
  if (document.visibilityState === 'hidden') { if (!Lock.on) Lock.markHidden(); }
  else { if (await Lock.needed()) Lock.lock(); sync().catch(() => { }); checkLate(); if (current === 'list') renderList(); }
});
window.addEventListener('pagehide', () => { if (S.key && !Lock.on) Lock.markHidden(); });
function pinDialog() {
  let first = '';
  const ask = (title, cb) => sheet(`<h3>${esc(title)}</h3><p class="muted">4 إلى 6 أرقام</p><input id="pn1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" style="font-size:28px;letter-spacing:10px;text-align:center"><div class="row"><button class="btn dark" data-ok>متابعة</button><button class="btn" data-x>إلغاء</button></div>`, (el, close) => {
    el.querySelector('[data-x]').onclick = close;
    el.querySelector('[data-ok]').onclick = () => { const v = el.querySelector('#pn1').value; if (!/^\d{4,6}$/.test(v)) return toast('الرمز من 4 إلى 6 أرقام'); close(); cb(v); };
  });
  ask('رمز سري جديد', v => { first = v; ask('أعد كتابة الرمز', async v2 => { if (v2 !== first) return toast('الرمزان غير متطابقين'); await Lock.setPin(v2); toast('تم حفظ الرمز السري ✓'); renderSettings(); }); });
}

/* ---------- shop identity: form, themes, apply ---------- */
const THEMES = [['gold', 'ذهبي', '#e6c873', '#8a6418'], ['blue', 'أزرق بارد', '#2f6fb3', '#eaf3ff'], ['green', 'أخضر داكن', '#1b5e3f', '#0d1a14'], ['mono', 'أبيض وأسود', '#000', '#fff'], ['office', 'كلاسيكي (Office)', '#2b579a', '#f3f3f3']];
function applyShop() {
  const sh = S.shop;
  document.documentElement.dataset.th = sh.theme || 'gold';
  document.title = sh.ar || 'دفتر الدفعات';
  $('#brandName').textContent = sh.ar || 'دفتر الدفعات';
  $('#brandSub').textContent = sh.fr || '';
  const lg = $('#brandLogo'); if (sh.logo) { lg.hidden = false; Photos.url(sh.logo).then(u => { if (u) lg.src = u; else lg.hidden = true; }); } else lg.hidden = true;
  const mc = { gold: '#b8892c', blue: '#1d4f8a', green: '#134a32', mono: '#000000', office: '#2b579a' }[sh.theme] || '#b8892c';
  document.querySelector('meta[name=theme-color]').setAttribute('content', mc);
}
function shopForm(sh) {
  const lp = photoPicker('logo', sh.logo, 'شعار المحل (اختياري)');
  const bp = photoPicker('badgei', sh.badgeImg, 'رفع أيقونة PNG');
  const f = (id, label, v, extra = '') => `<label for="${id}">${label}</label><input id="${id}" value="${esc(v || '')}" ${extra}>`;
  return { lp, bp, html: `
  ${f('sar', 'اسم المحل بالعربية *', sh.ar, 'maxlength="50"')}
  ${f('sfr', 'اسم المحل بالفرنسية', sh.fr, 'maxlength="50" dir="ltr"')}
  ${f('ssa', 'الخدمات بالعربية', sh.svcAr, 'maxlength="90"')}
  ${f('ssf', 'الخدمات بالفرنسية', sh.svcFr, 'maxlength="90" dir="ltr"')}
  ${f('saa', 'العنوان بالعربية', sh.addrAr, 'maxlength="90"')}
  ${f('saf', 'العنوان بالفرنسية', sh.addrFr, 'maxlength="90" dir="ltr"')}
  ${f('sp1', 'الهاتف *', sh.phone, 'inputmode="tel" dir="ltr" style="text-align:right" maxlength="20"')}
  ${f('sp2', 'هاتف ثانٍ (اختياري)', sh.phone2, 'inputmode="tel" dir="ltr" style="text-align:right" maxlength="20"')}
  <label>الشعار</label>${lp.html}
  <label>التصميم</label><div class="themes" id="sth">${THEMES.map(([k, n, a, b]) => `<button type="button" data-th="${k}" class="${(sh.theme || 'gold') === k ? 'on' : ''}"><span class="sw" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></span>${n}</button>`).join('')}</div>
  <label>أيقونة الإشعارات</label><div class="badges" id="sbd">${Object.keys(BADGES).map(k => `<button type="button" data-b="${k}" class="${sh.badge === k ? 'on' : ''}" aria-label="${k}"><svg class="ic" viewBox="0 0 24 24">${BADGES[k]}</svg></button>`).join('')}<button type="button" data-b="custom" class="${sh.badge === 'custom' ? 'on' : ''}">صورتي</button></div>
  <div id="bdu" ${sh.badge === 'custom' ? '' : 'hidden'}>${bp.html}<p class="muted">صورة PNG بخلفية شفافة: الشكل يظهر أبيض في شريط الإشعارات.</p></div>
  <details><summary class="muted">نص أسفل الإيصال</summary>
  <label for="sfa">بالعربية</label><textarea id="sfa" rows="2" maxlength="160">${esc(sh.footAr || '')}</textarea>
  <label for="sff">بالفرنسية</label><textarea id="sff" rows="2" maxlength="160" dir="ltr">${esc(sh.footFr || '')}</textarea></details>` };
}
function wireShopForm(el, form, sh) {
  let theme = sh.theme || 'gold', badge = sh.badge || 'ring';
  const getLogo = form.lp.init(el), getBadge = form.bp.init(el);
  el.querySelector('#sth').addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b) return; theme = b.dataset.th; el.querySelectorAll('#sth button').forEach(x => x.classList.toggle('on', x === b)); document.documentElement.dataset.th = theme; });
  el.querySelector('#sbd').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; badge = b.dataset.b; el.querySelectorAll('#sbd button').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('#bdu').hidden = badge !== 'custom'; });
  return async () => {
    const v = (id) => el.querySelector('#' + id).value.trim();
    const r = { ar: v('sar'), fr: v('sfr'), svcAr: v('ssa'), svcFr: v('ssf'), addrAr: v('saa'), addrFr: v('saf'), phone: v('sp1'), phone2: v('sp2'), footAr: v('sfa'), footFr: v('sff'), theme, badge };
    if (!r.ar) { toast('اكتب اسم المحل بالعربية'); return null; }
    if (r.phone.replace(/\D/g, '').length < 9) { toast('أدخل رقم هاتف المحل'); return null; }
    r.logo = await getLogo(); r.badgeImg = await getBadge();
    if (r.badge === 'custom' && !r.badgeImg) r.badge = 'ring';
    return r;
  };
}

/* ---------- settings: menu + sections ---------- */
function openSettings(page) { if (current !== 'set') go('set'); if (page) history.pushState({ v: 'set', p: page }, ''); S.setPage = page || null; renderSettings(); }
const SET_PAGES = [
  ['shop', 'gem', 'المحل', 'الاسم، العنوان، الهواتف، الشعار، التصميم'],
  ['drive', 'cloud', 'Google Drive', 'الربط، المزامنة، ربط هاتف آخر'],
  ['security', 'lockic', 'الأمان', 'الرمز السري، البصمة، مدة الإقفال'],
  ['notif', 'bellic', 'الإشعارات', 'تذكير الزبائن المتأخرين'],
  ['backup', 'download', 'نسخة يدوية', 'تصدير واستيراد ملف مشفّر'],
  ['device', 'phoneic', 'هذا الهاتف', 'النوع، الاسم، بصمة كلمة السر']
];
function renderSettings() {
  const p = S.setPage, el = $('#v-set');
  if (!p) {
    const st = { ok: 'متصل', busy: 'جاري المزامنة…', offline: 'بدون إنترنت', err: 'خطأ', off: 'غير مربوط' }[S.syncState] || '';
    el.innerHTML = `<h2>الإعدادات</h2><div class="menu">${SET_PAGES.map(([k, i, t, s]) => `<button class="mi" data-p="${k}"><span class="mic">${ic(i)}</span><span class="mt"><b>${t}</b><small>${k === 'drive' ? esc(st) + ' · ' : ''}${s}</small></span>${ic('chev')}</button>`).join('')}</div>
    <div class="row"><button class="btn wide" data-a="back">رجوع</button></div>`;
    return;
  }
  const head = t => `<div class="shead"><button class="iconbtn" data-a="menu" aria-label="رجوع">${ic('chev')}</button><h2>${t}</h2></div>`;
  if (p === 'shop') {
    const form = shopForm(S.shop);
    el.innerHTML = head('المحل') + `<div class="card">${form.html}<div class="row"><button class="btn pri gold" data-a="saveShop">حفظ</button></div></div>`;
    const read = wireShopForm(el, form, S.shop);
    el.querySelector('[data-a=saveShop]').onclick = async () => {
      const r = await read(); if (!r) return;
      S.shop = { ...S.shop, ...r, sat: Date.now() }; await meta.set('shop', S.shop); await meta.del('badgeURL');
      await meta.set('dirty', true); scheduleSync(); applyShop(); toast('تم حفظ معلومات المحل ✓'); S.setPage = null; renderSettings();
    };
  } else if (p === 'drive') {
    const st = { ok: 'متصل', busy: 'جاري المزامنة…', offline: 'بدون إنترنت', err: 'خطأ: ' + S.syncErr, off: 'غير مربوط' }[S.syncState] || S.syncState;
    el.innerHTML = head('Google Drive') + `<div class="card">
      <p style="margin:0 0 4px">الحالة: <b>${esc(st)}</b></p>
      <p class="muted" style="margin:0 0 8px">آخر مزامنة: ${S.lastSync ? fdate(S.lastSync) + ' ' + ftime(S.lastSync) : '—'}</p>
      ${S.photoErr ? `<div class="banner warn">${esc(S.photoErr)}</div>` : ''}
      ${S.gas ? `<div class="stack"><button class="btn dark" data-a="syncNow">${ic('sync')} مزامنة الآن</button>
        ${S.role === 'main' ? `<button class="btn" data-a="pair">${ic('qr')} ربط هاتف آخر</button>` : ''}
        ${S.role === 'main' ? `<button class="btn" data-a="showCode">${ic('code')} كود Apps Script (للتحديث)</button>` : ''}</div>
        <details style="margin-top:12px"><summary class="muted">تغيير الرابط أو إلغاء الربط</summary>
        <label for="gasUrl">رابط Apps Script</label><input id="gasUrl" dir="ltr" value="${esc(S.gas.url)}" autocomplete="off">
        <div class="row"><button class="btn" data-a="gasSave">حفظ وتجربة</button><button class="btn red" data-a="gasOff">إلغاء الربط</button></div></details>`
      : S.role === 'main' ? `<p style="margin:0">الربط مع Drive (مرة واحدة، 5 دقائق) بحساب Gmail الخاص بالمحل:</p>
      <ol class="steps"><li>اضغط «نسخ الكود».</li><li>افتح <b dir="ltr">script.google.com</b> بحساب المحل ← Nouveau projet ← امسح كل شيء والصق الكود ← حفظ.</li><li><b>Déployer ← Nouveau déploiement</b> ← النوع: <b>Application Web</b> ← Exécuter en tant que: <b>Moi</b> ← Accès: <b>Tout le monde</b> ← Déployer ← وافق على الأذونات.</li><li>انسخ الرابط الذي ينتهي بـ <span dir="ltr">/exec</span> والصقه هنا.</li></ol>
      <div class="row"><button class="btn" data-a="copyCode">${ic('code')} نسخ الكود</button><button class="btn" data-a="showCode">عرض الكود</button></div>
      <label for="gasUrl">رابط Apps Script</label><input id="gasUrl" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off">
      <div class="row"><button class="btn dark" data-a="gasSave">حفظ وتجربة</button></div>`
      : '<p class="muted">هذا هاتف ثانوي: يُربط من الهاتف الرئيسي (ربط هاتف آخر).</p>'}
      <p class="muted">البيانات مشفّرة في ملف واحد داخل Drive المحل، مع مجلد للصور. يُحفظ رابط الخادم أيضاً في ملف «lien-app-script.txt» في نفس المجلد، لاسترجاع التطبيق على هاتف جديد.</p></div>`;
  } else if (p === 'security') {
    el.innerHTML = head('الأمان') + `<div class="card" id="secCard"><p class="muted">…</p></div>`;
    (async () => {
      const pin = await meta.get('pin'), bio = await meta.get('bio'), sup = await Lock.supported(), after = (await meta.get('lockAfter')) ?? 5 * 60e3;
      $('#secCard').innerHTML = `<h3 class="sh3">${ic('lockic')} الرمز السري</h3>
        ${pin ? `<p class="muted">مفعّل (${pin.n} أرقام)</p><div class="row"><button class="btn" data-a="pinSet">تغيير الرمز</button><button class="btn red" data-a="pinOff">حذف الرمز</button></div>` : '<p class="muted">رمز من 4 إلى 6 أرقام يُطلب عند فتح التطبيق.</p><div class="row"><button class="btn dark" data-a="pinSet">تفعيل الرمز السري</button></div>'}
        <h3 class="sh3">${ic('finger')} البصمة أو الوجه</h3>
        ${bio ? '<p class="muted">مفعّلة</p><div class="row"><button class="btn red" data-a="bioOff">إلغاء البصمة</button></div>' : sup ? '<div class="row"><button class="btn dark" data-a="bioOn">تفعيل البصمة</button></div>' : '<p class="muted">غير مدعومة في هذا الهاتف أو المتصفح.</p>'}
        <h3 class="sh3">مدة الإقفال</h3><select id="lockAfter">${[[0, 'فوراً عند الخروج'], [60e3, 'بعد دقيقة'], [5 * 60e3, 'بعد 5 دقائق'], [15 * 60e3, 'بعد 15 دقيقة']].map(([v, t]) => `<option value="${v}" ${v === after ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <p class="muted">إذا نسيت الرمز، يمكن الفتح دائماً بكلمة سر المحل.</p>`;
    })();
  } else if (p === 'notif') {
    el.innerHTML = head('الإشعارات') + `<div class="card" id="notifCard"></div>`;
    (async () => {
      const on = !!await meta.get('notif'), can = 'Notification' in window, perm = can ? Notification.permission : 'denied';
      const late = [...S.cs.values()].filter(c => lateDays(c) > 0).length;
      $('#notifCard').innerHTML = `<p style="margin:0">الزبائن المتأخرون الآن: <b>${late}</b> — يظهر عددهم في القائمة وعلى أيقونة التطبيق.</p>
      ${!can ? '<p class="muted">هذا المتصفح لا يدعم الإشعارات.</p>' : on && perm === 'granted'
        ? `<p class="muted">الإشعارات مفعّلة ${ic('check')} — إشعار مرة في اليوم عند فتح التطبيق، وفي الخلفية إذا سمح الهاتف بذلك.</p><div class="row"><button class="btn" data-a="notifTest">تجربة</button><button class="btn red" data-a="notifOff">إيقاف</button></div>`
        : perm === 'denied' ? '<p class="muted">الإشعارات ممنوعة لهذا التطبيق. فعّلها من إعدادات الهاتف ← التطبيقات ← Chrome ← الإشعارات.</p>'
        : `<div class="row"><button class="btn dark" data-a="notifOn">تفعيل الإشعارات</button></div>`}
      <p class="muted">أيقونة الإشعار تُختار من «المحل».</p>`;
    })();
  } else if (p === 'backup') {
    el.innerHTML = head('نسخة يدوية') + `<div class="card"><div class="row" style="margin-top:0"><button class="btn" data-a="exp">${ic('download')} تصدير ملف</button><button class="btn" data-a="imp">استيراد ملف</button></div><input type="file" id="impF" accept=".json,application/json" hidden><p class="muted">ملف مشفّر بكلمة سر المحل. الاستيراد يدمج البيانات ولا يحذف شيئاً.</p><p class="muted" id="persist"></p></div>`;
    navigator.storage?.persisted?.().then(x => { const e = $('#persist'); if (e) e.textContent = x ? 'التخزين الدائم مفعّل (المتصفح لن يحذف البيانات تلقائياً).' : 'التخزين الدائم غير مفعّل — ثبّت التطبيق على الشاشة الرئيسية لتفعيله.'; });
  } else if (p === 'device') {
    el.innerHTML = head('هذا الهاتف') + `<div class="card">
      <p style="margin:0">النوع: <b>${S.role === 'main' ? 'الهاتف الرئيسي' : 'هاتف ثانوي'}</b></p>
      <p class="muted">الهاتف الرئيسي وحده يربط هواتف أخرى. الهاتف الثانوي يحتاج مزامنة حديثة للعمليات الحساسة.</p>
      ${S.role !== 'main' ? '<div class="row"><button class="btn" data-a="makeMain">جعل هذا الهاتف رئيسياً</button></div>' : ''}
      <label for="dev">اسم الهاتف</label><input id="dev" value="${esc(S.device)}" maxlength="30">
      <p style="margin:14px 0 0">بصمة كلمة السر: <span class="fp">${S.kidHex}</span></p><p class="muted">نفس البصمة على كل هواتف المحل.</p>
      <p class="muted">عدد الملفات: ${[...S.cs.values()].filter(c => !c.del).length}</p>
      <button class="btn red wide" data-a="reset">مسح بيانات هذا الهاتف</button></div>`;
  }
}
$('#v-set').addEventListener('click', async e => {
  const mi = e.target.closest('[data-p]'); if (mi) return openSettings(mi.dataset.p);
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a;
  if (a === 'back') back();
  else if (a === 'menu') history.back();
  else if (a === 'syncNow') sync().then(() => toast('تمت المزامنة ✓')).catch(() => { });
  else if (a === 'pair') pairDialog();
  else if (a === 'copyCode' || a === 'showCode') { const sec = await gasSecret(); if (!sec) return; const code = codeGS(sec, await gsFolder()); if (a === 'copyCode' && await copyText(code)) toast('تم نسخ الكود ✓ — الصقه في script.google.com'); else showCodeSheet(code); }
  else if (a === 'gasSave') { const sec = S.gas?.secret || await gasSecret(); if (sec && await saveGas($('#gasUrl').value, sec)) renderSettings(); }
  else if (a === 'gasOff') { if (await ask('إلغاء الربط', 'سيتوقف هذا الهاتف عن المزامنة مع Drive. البيانات تبقى في الهاتف وفي Drive.', 'إلغاء الربط', true)) { S.gas = null; await meta.del('gas'); setSync('off'); renderSettings(); } }
  else if (a === 'pinSet') pinDialog();
  else if (a === 'pinOff') { if (await askShopPassword('حذف الرمز السري')) { await meta.del('pin'); toast('تم حذف الرمز'); renderSettings(); } }
  else if (a === 'bioOn') { await Lock.enableBio(); renderSettings(); }
  else if (a === 'bioOff') { await meta.del('bio'); toast('تم إلغاء البصمة'); renderSettings(); }
  else if (a === 'notifOn') { const pm = await Notification.requestPermission(); if (pm === 'granted') { await meta.set('notif', true); await meta.del('notifDay'); registerPeriodic(); checkLate(); toast('تم تفعيل الإشعارات ✓'); } renderSettings(); }
  else if (a === 'notifOff') { await meta.set('notif', false); renderSettings(); }
  else if (a === 'notifTest') { await meta.del('notifDay'); const n = [...S.cs.values()].filter(c => lateDays(c) > 0).length; if (n) checkLate(); else notify(S.shop.ar || 'دفتر الدفعات', 'الإشعارات تعمل ✓ — لا يوجد زبائن متأخرون الآن.'); }
  else if (a === 'exp') { download(new File([await fileContent([...S.cs.values()])], `carnet-backup-${today()}.json`, { type: 'application/json' })); }
  else if (a === 'imp') $('#impF').click();
  else if (a === 'makeMain') { if (await ask('الهاتف الرئيسي', 'اجعل هاتفاً واحداً فقط رئيسياً. هل هذا هو الهاتف الرئيسي للمحل؟', 'نعم')) { S.role = 'main'; await meta.set('role', 'main'); renderSettings(); } }
  else if (a === 'reset') {
    if (!await ask('مسح بيانات هذا الهاتف', 'سيُحذف كل شيء من هذا الهاتف فقط. تأكد أن المزامنة مع Drive تمت قبل ذلك.', 'مسح', true)) return;
    if (!await askShopPassword('تأكيد المسح')) return;
    await store.clear(); await tx('photos', 'readwrite', s => s.clear()); await tx('meta', 'readwrite', s => s.clear()); try { localStorage.clear(); } catch { } location.reload();
  }
});
$('#v-set').addEventListener('change', async e => {
  if (e.target.id === 'dev') { S.device = e.target.value.trim(); await meta.set('device', S.device); }
  if (e.target.id === 'lockAfter') { await meta.set('lockAfter', +e.target.value); toast('تم الحفظ'); }
  if (e.target.id === 'impF') {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const r = await decodeRemote(await f.text()); const m = await mergeIn(r, false); if (m.shopChanged) applyShop(); await meta.set('dirty', true); scheduleSync(); toast(`تم استيراد ${r.cs.length} ملف`); }
    catch (err) { info('تعذر الاستيراد', err.message === 'kid' ? 'هذا الملف مشفّر بكلمة سر مختلفة.' : 'الملف غير صالح.'); }
  }
});
$('#setBtn').onclick = () => openSettings(null);
$('#newBtn').onclick = () => S.tab === 'a' ? artEdit(null) : renderNew();

/* ---------- onboarding: new shop / restore / pair ---------- */
const SETUP = { step: 'start', shop: null, pairBlob: '' };
function renderSetup() {
  const el = $('#v-setup'), st = SETUP.step;
  const top = `<div class="obhead">${ic('gem')}<b>دفتر الدفعات</b><small>Carnet de paiements</small></div>`;
  if (st === 'start') {
    el.innerHTML = top + `<div class="obgrid">
      <button class="ob" data-s="dev">${ic('plus')}<b>تفعيل محل جديد</b><small>يحتاج كلمة سر المطور</small></button>
      <button class="ob" data-s="restore">${ic('sync')}<b>استرجاع محل موجود</b><small>رابط Apps Script + كلمة سر المحل</small></button>
      <button class="ob" data-s="pair">${ic('qr')}<b>ربط هاتف ثانوي</b><small>امسح الرمز من الهاتف الرئيسي</small></button></div>`;
  } else if (st === 'dev') {
    el.innerHTML = top + `<div class="card"><h2 style="margin-top:0">تفعيل محل جديد</h2>
      ${DEV_SERVER ? '<label for="dpw">كلمة سر المطور</label><input id="dpw" type="password" autocomplete="off">' : '<div class="banner warn">وضع التطوير: لم يُضبط خادم المطور (DEV_SERVER)، لذلك لا تُطلب كلمة سر المطور.</div>'}
      <div class="row"><button class="btn pri gold" data-a="devGo">متابعة</button><button class="btn" data-a="home">رجوع</button></div></div>`;
  } else if (st === 'shop') {
    const form = shopForm(SETUP.shop || { ...SHOP_EMPTY });
    el.innerHTML = top + `<div class="card"><h2 style="margin-top:0">معلومات المحل</h2><p class="muted">تظهر في التطبيق وفي إيصالات الزبائن. يمكن تعديلها لاحقاً.</p>${form.html}
      <div class="row"><button class="btn pri gold" data-a="shopNext">التالي</button><button class="btn" data-a="home">إلغاء</button></div></div>`;
    const read = wireShopForm(el, form, SETUP.shop || SHOP_EMPTY);
    el.querySelector('[data-a=shopNext]').onclick = async () => { const r = await read(); if (!r) return; SETUP.shop = { ...SHOP_EMPTY, ...r }; SETUP.step = 'pw'; renderSetup(); };
  } else if (st === 'pw') {
    el.innerHTML = top + `<div class="card"><h2 style="margin-top:0">كلمة سر المحل</h2>
      <p class="muted">تشفّر كل البيانات والإيصالات. <b>إذا نُسيت فلا يمكن استرجاع البيانات</b>، فاكتبها في ورقة واحفظها.</p>
      <label for="pw1">كلمة السر</label><input id="pw1" type="password" autocomplete="new-password" placeholder="8 أحرف على الأقل">
      <label for="pw2">تأكيد كلمة السر</label><input id="pw2" type="password" autocomplete="new-password">
      <label for="sdev">اسم هذا الهاتف</label><input id="sdev" placeholder="هاتف المحل" maxlength="30">
      <div class="row"><button class="btn pri gold" data-a="create">إنشاء المحل</button><button class="btn" data-a="back2">رجوع</button></div></div>`;
  } else if (st === 'restore') {
    el.innerHTML = top + `<div class="card"><h2 style="margin-top:0">استرجاع محل موجود</h2>
      <ol class="steps"><li>افتح تطبيق <b>Google Drive</b> بحساب المحل.</li><li>في مجلد المحل افتح الملف <b dir="ltr">lien-app-script.txt</b> وانسخ الرابط.</li><li>الصقه هنا واكتب كلمة سر المحل.</li></ol>
      <label for="rurl">رابط Apps Script</label><input id="rurl" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off">
      <label for="rpw">كلمة سر المحل</label><input id="rpw" type="password" autocomplete="current-password">
      <label>نوع هذا الهاتف</label><div class="seg" id="rrole"><button data-r="main" class="on">الهاتف الرئيسي</button><button data-r="sec">هاتف ثانوي</button></div>
      <div class="row"><button class="btn pri gold" data-a="restoreGo">استرجاع</button><button class="btn" data-a="home">رجوع</button></div></div>`;
  } else if (st === 'pair') {
    el.innerHTML = top + `<div class="card"><h2 style="margin-top:0">ربط هاتف ثانوي</h2>
      ${SETUP.pairBlob ? `<div class="banner ok">${ic('check')} تمت قراءة رمز الربط</div><label for="ppw">كلمة سر المحل</label><input id="ppw" type="password" autocomplete="current-password"><label for="pdev">اسم هذا الهاتف</label><input id="pdev" placeholder="هاتف ثانوي" maxlength="30">
        <div class="row"><button class="btn pri gold" data-a="pairGo">ربط</button><button class="btn" data-a="home">رجوع</button></div>`
      : `<p>في الهاتف الرئيسي: الإعدادات ← Google Drive ← <b>ربط هاتف آخر</b>، ثم امسح الرمز هنا.</p><div class="row"><button class="btn pri gold" data-a="pairScan">${ic('qr')} مسح رمز الربط</button><button class="btn" data-a="home">رجوع</button></div>`}</div>`;
  }
}
async function finishSetup({ key, kid, gs }, role, device, gasCfg, shop) {
  await meta.set('key', key); await meta.set('kid', kid); await meta.set('gasSecret2', gs); await meta.set('role', role);
  await meta.set('device', device || (role === 'main' ? 'الهاتف الرئيسي' : 'هاتف ثانوي'));
  if (gasCfg) await meta.set('gas', gasCfg);
  if (shop) await meta.set('shop', shop);
  try { await navigator.storage?.persist?.(); } catch { }
  SETUP.step = 'start'; SETUP.shop = null; SETUP.pairBlob = '';
  await boot();
}
$('#v-setup').addEventListener('click', async e => {
  const s = e.target.closest('[data-s]'); if (s) { SETUP.step = s.dataset.s; return renderSetup(); }
  const rb = e.target.closest('#rrole button'); if (rb) { $('#v-setup').querySelectorAll('#rrole button').forEach(x => x.classList.toggle('on', x === rb)); return; }
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, el = $('#v-setup');
  const busy = (on, label) => { t.disabled = on; if (label) t.textContent = label; };
  if (a === 'home') { SETUP.step = 'start'; SETUP.pairBlob = ''; applyShop(); renderSetup(); }
  else if (a === 'back2') { SETUP.step = 'shop'; renderSetup(); }
  else if (a === 'devGo') {
    if (DEV_SERVER) {
      busy(true, 'جاري التحقق…');
      try { await post(DEV_SERVER, { pass: el.querySelector('#dpw').value }); }
      catch (err) { busy(false, 'متابعة'); return info('لم يتم التفعيل', { pass: 'كلمة سر المطور غير صحيحة.', locked: 'محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.', gasnet: 'التفعيل يحتاج اتصالاً بالإنترنت.' }[err.message] || esc(syncErrMsg(err))); }
    }
    SETUP.step = 'shop'; renderSetup();
  } else if (a === 'create') {
    const p1 = el.querySelector('#pw1').value, p2 = el.querySelector('#pw2').value;
    if (p1.length < 8) return toast('كلمة السر قصيرة (8 أحرف على الأقل)');
    if (p1 !== p2) return toast('كلمتا السر غير متطابقتين');
    busy(true, 'جاري التجهيز…');
    const d = await deriveKey(p1);
    await finishSetup(d, 'main', el.querySelector('#sdev').value.trim(), null, { ...SETUP.shop, sat: Date.now() });
    info('تم إنشاء المحل', `بصمة كلمة السر: <span class="fp">${hex(d.kid)}</span><br><br>اكتب كلمة السر وهذه البصمة في ورقة.<br><br>الخطوة التالية: الإعدادات ← <b>Google Drive</b> لربط حفظ البيانات.`);
  } else if (a === 'restoreGo') {
    const url = el.querySelector('#rurl').value.trim(), pw = el.querySelector('#rpw').value, role = el.querySelector('#rrole .on').dataset.r;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return toast('الرابط يجب أن يبدأ بـ https://script.google.com/macros/s/ وينتهي بـ /exec');
    if (pw.length < 8) return toast('اكتب كلمة سر المحل');
    busy(true, 'جاري التحقق…');
    const d = await deriveKey(pw);
    try { await gas({ action: 'ping' }, { url, secret: d.gs }); }
    catch (err) { busy(false, 'استرجاع'); return info('لم يتم الاسترجاع', { secret: 'كلمة سر المحل غير صحيحة.', locked: 'محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.', gasnet: 'يحتاج اتصالاً بالإنترنت، أو الرابط غير صحيح.' }[err.message] || esc(syncErrMsg(err))); }
    await finishSetup(d, role, '', { url, secret: d.gs }, null);
    toast('جاري جلب البيانات من Drive…', 3500);
  } else if (a === 'pairScan') { SETUP.scanFor = 'pair'; startScan(); }
  else if (a === 'pairGo') {
    const pw = el.querySelector('#ppw').value; if (pw.length < 8) return toast('اكتب كلمة سر المحل');
    busy(true, 'جاري الربط…');
    const d = await deriveKey(pw);
    S.key = d.key; S.kid = d.kid; S.kidHex = hex(d.kid);
    let v; try { v = await dec(SETUP.pairBlob); } catch (err) { S.key = null; busy(false, 'ربط'); return info('لم يتم الربط', err.message === 'kid' ? 'كلمة سر المحل غير صحيحة.' : 'رمز الربط غير صالح.'); }
    try { await gas({ action: 'ping' }, { url: v.u, secret: v.s }); } catch (err) { S.key = null; busy(false, 'ربط'); return info('لم يتم الربط', esc(syncErrMsg(err))); }
    S.key = null;
    await finishSetup(d, 'sec', el.querySelector('#pdev').value.trim(), { url: v.u, secret: v.s }, null);
    toast('تم الربط ✓ جاري جلب البيانات…', 3500);
  }
});

/* ---------- customer landing (opened from a receipt QR without the app) ---------- */
function renderLanding() {
  $('#v-landing').innerHTML = `<div class="landing"><div class="card" style="text-align:center">
  <div class="obhead">${ic('qr')}<b>إيصال مشفّر</b><small>Reçu chiffré</small></div>
  <p>هذا الرمز خاص بملف دفعاتك لدى المحل، وهو مشفّر ولا يُقرأ إلا داخل تطبيق المحل الذي أصدره.</p>
  <p class="muted">تفاصيل دفعاتك موجودة في الصفحة الأولى من ملف PDF الذي توصلت به. احتفظ بآخر إيصال وقدّمه في زيارتك القادمة.</p>
  <p class="muted" dir="ltr">Ce code est votre reçu chiffré. Le détail de vos paiements se trouve à la première page du PDF reçu.</p></div>
  <p style="margin-top:18px"><a href="${esc(baseURL())}" id="ownerLink" style="font-size:13px;color:var(--muted)">صاحب المحل؟ افتح التطبيق</a></p></div>`;
  $('#ownerLink').onclick = e => { e.preventDefault(); history.replaceState(null, '', baseURL()); SETUP.step = 'start'; renderSetup(); show('setup'); };
}

/* ---------- boot ---------- */
async function boot() {
  S.key = await meta.get('key'); const kid = await meta.get('kid');
  const hashCode = /^#[cl]=/.test(location.hash) ? location.hash : '';
  S.shop = { ...SHOP_EMPTY, ...(await meta.get('shop') || (S.key ? SHOP_DEFAULT : SHOP_EMPTY)) };
  applyShop();
  if (!S.key || !kid) {
    if (hashCode.startsWith('#c=')) { renderLanding(); show('landing'); }
    else { if (hashCode.startsWith('#l=')) { SETUP.step = 'pair'; SETUP.pairBlob = hashCode.slice(3); history.replaceState(null, '', baseURL()); } renderSetup(); show('setup'); }
    return;
  }
  if (!await meta.get('shop')) await meta.set('shop', S.shop);
  S.kid = kid; S.kidHex = hex(kid);
  S.role = await meta.get('role') || 'main'; S.gas = await meta.get('gas') || null; S.lastSync = await meta.get('lastSync') || 0;
  S.device = await meta.get('device') || '';
  S.cs = new Map((await store.all()).map(c => [c.id, norm(c)]));
  try { S.tab = localStorage.getItem('tab') || 'c'; } catch { S.tab = 'c'; }
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === S.tab));
  history.replaceState({ v: 'list' }, '', baseURL());
  renderList(); show('list');
  setSync(linked() ? 'ok' : 'off');
  if (await Lock.needed()) Lock.lock();
  checkLate(); if (await meta.get('notif')) registerPeriodic();
  if (hashCode) Lock.whenOpen(() => handleCode(hashCode));
  if (linked()) sync().catch(() => { });
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
window.__app = { S, enc, dec, merge, compare, calc, receiptPDF, artPDF, artCalc, handleCode, norm, pack, codeGS, devCodeGS, Lock };
boot().catch(e => { document.body.innerHTML = `<p style="padding:20px">تعذر تشغيل التطبيق: ${esc(e.message)}</p>`; });
}
