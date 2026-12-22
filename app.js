'use strict';
/* ───────── utilitários ───────── */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => /^(https?:|data:image\/|data\/)/i.test(u || '') ? esc(u) : '';
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = n => n.toLocaleString('pt-BR');
const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', down: '<path d="m7 10 5 5 5-5"/>', right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>', fan: '<path d="M3 16a9 9 0 0 1 18 0M8 16a4 4 0 0 1 8 0M12 7v5"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', tree: '<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 8c0 5 6 3 6 8 0-5 6-3 6-8"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', path: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', out: '<path d="M7 17 17 7M9 7h8v8"/>', target: '<circle cx="12" cy="12" r="6"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  cmp: '<rect x="3" y="5" width="7" height="14" rx="1"/><rect x="14" y="5" width="7" height="14" rx="1"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', up: '<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>', trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/* datas: "1825-12-02", "1825-12", "1825"; "~" na frente = aproximada */
const yr = d => { const m = /^~?(\d{3,4})/.exec(d || ''); return m ? +m[1] : null; };
const fd = d => { if (!d) return ''; const c = d[0] === '~' ? 'c. ' : '', p = d.replace('~', '').split('-').map(Number); return c + [p[2], p[1] && MES[p[1] - 1], p[0]].filter(Boolean).join(' '); };
const fy = d => d ? (d[0] === '~' ? 'c. ' : '') + yr(d) : '';
const pdate = s => { // aceita 02/12/1825, 12/1825, 1825, c. 1825, 1825-12-02
  s = (s || '').trim(); if (!s) return ''; const c = /^(~|c\.?\s|ca\.?\s|cerca)/i.test(s) ? '~' : ''; s = s.replace(/^[^\d]+/, '');
  let m; const z = n => String(n).padStart(2, '0');
  if (m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s)) return +m[2] > 12 || +m[1] > 31 ? null : `${c}${m[3]}-${z(m[2])}-${z(m[1])}`;
  if (m = /^(\d{1,2})\/(\d{4})$/.exec(s)) return +m[1] > 12 ? null : `${c}${m[2]}-${z(m[1])}`;
  if (/^\d{4}(-\d\d){0,2}$/.test(s)) return c + s; return null;
};
const idate = d => d ? (d[0] === '~' ? 'c. ' : '') + d.replace('~', '').split('-').reverse().join('/') : '';
const life = p => p.b && p.x ? `${fy(p.b)} – ${fy(p.x)}` : p.b ? `Nasc. ${fy(p.b)}` : p.x ? `Morte ${fy(p.x)}` : '';
const inits = n => { const w = n.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(x => /^\p{Lu}/u.test(x)); return ((w[0] || '?')[0] + (w.length > 1 ? w.at(-1)[0] : '')); };
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3600); };

/* ───────── dados + armazenamento local (IndexedDB) ───────── */
let DB, KEY;
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('arvore', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const save = async () => { };
const vazio = () => ({ name: 'Minha família', root: null, people: {}, places: {}, arts: [], events: [] });
async function abrir(key) {
  KEY = key; let d = null; 
  if (key === 'minha' && window.FAMILIA && !Object.keys(d?.people || {}).length) d = JSON.parse(JSON.stringify(window.FAMILIA));
  DB = d || (key === 'exemplo' ? JSON.parse(JSON.stringify(window.EXEMPLO)) : vazio());
  try { localStorage.arvore = key; } catch { } reset();
}
function carregar(d) { DB = { ...vazio(), ...d }; KEY = 'minha'; try { localStorage.arvore = KEY; } catch { } save(); reset(); }
let kids = {}, ev = [], cells = [], byId = {}, depth = 0, sex = {};
function index() {
  kids = {}; sex = {};
  for (const [id, p] of Object.entries(DB.people)) { p.id = id; for (const k of ['f', 'm']) if (p[k]) { (kids[p[k]] ||= []).push(id); sex[p[k]] = k; } if (p.s) sex[id] = p.s; }
  ev = [];
  for (const p of Object.values(DB.people)) {
    if (p.b || p.bp) ev.push({ p: p.id, d: p.b, t: 'Nascimento', pl: p.bp });
    if (p.x || p.xp) ev.push({ p: p.id, d: p.x, t: 'Morte', pl: p.xp });
    for (const s of p.sp || []) if (s.d || s.pl) ev.push({ p: p.id, d: s.d, t: 'Casamento com ' + (DB.people[s.o]?.n || '?'), pl: s.pl, o: s.o });
  }
  DB.events.forEach(e => ev.push(e)); layoutTree();
}
const evOf = id => ev.filter(e => e.p === id).sort((a, b) => (yr(a.d) ?? 9999) - (yr(b.d) ?? 9999) || (a.d || '').localeCompare(b.d || ''));
const artOf = id => DB.arts.filter(a => a.people?.includes(id));
const P = id => DB.people[id], pn = id => P(id)?.n || '?';
function rel(id) {
  const g = byId[id]?.[0]?.g, f = sex[id] === 'm';
  if (id === DB.root) return 'Centro da árvore'; if (!g) return kids[id] ? '' : '';
  const t = [, ['Pai', 'Mãe'], ['Avô', 'Avó'], ['Bisavô', 'Bisavó'], ['Trisavô', 'Trisavó'], ['Tetravô', 'Tetravó']][g];
  return t ? t[+f] : `Antepassad${f ? 'a' : 'o'} · ${g + 1}ª geração`;
}
const av = (id, c = '') => { const p = P(id); return `<span class="av ${c}">${p?.img ? `<img src="${url(p.img)}" alt="" loading="lazy">` : esc(inits(p?.n || '?'))}</span>`; };
const who = ids => `<div class="who">${ids.filter(P).slice(0, 4).map(i => `<button data-p="${esc(i)}">${av(i, 'xs')}${esc(pn(i))}</button>`).join('')}</div>`;

/* ───────── árvore em leque ───────── */
const R0 = 84, RW = 108, MODES = { leque: ['Leque', 210], meia: ['Meia-lua', 180], circulo: ['Círculo', 360] };
let mode = 'leque', maxG = 0, cam = { x: 0, y: 0, s: .3 }, hov = null, W = 0, H = 0, focus = null;
const fan = $('#fan'), fx = fan.getContext('2d');
const COL = { r: [[211, 199, 182], [179, 200, 215]], q: [[211, 199, 182], [187, 217, 182], [179, 200, 215], [214, 186, 189]] };
function layoutTree() {
  cells = []; byId = {}; depth = 0; if (!P(DB.root)) return;
  const T = MODES[mode][1] * Math.PI / 180, A = -Math.PI / 2 - T / 2;
  const add = (id, g, i, path) => {
    const w = T / 2 ** g, c = { id, g, a: A + i * w, b: A + (i + 1) * w, i, ch: [], up: path, hip: path && (path.hip || (P(path.id).h ? path.id : null)) };
    cells.push(c); (byId[id] ||= []).push(c); depth = Math.max(depth, g); if (g >= (DB.lim || 19)) return c;
    const p = P(id); for (const [k, j] of [['f', 0], ['m', 1]]) {
      const n = p[k]; if (!P(n)) continue; let loop = false; for (let q = c; q; q = q.up) if (q.id === n) loop = true;
      if (!loop) c.ch.push(add(n, g + 1, i * 2 + j, c));
    } return c;
  };
  add(DB.root, 0, 0, null); for (const l of Object.values(byId)) l.sort((x, y) => x.g - y.g); if (!maxG || maxG > depth) maxG = depth;
}
const r1 = g => g ? R0 + (g - 1) * RW : 0, r2 = g => R0 + g * RW;
const colOf = c => { if (c.hip) return '#edeae0'; const q = c.g === 1 ? COL.r[c.i] : COL.q[Math.floor(c.i / 2 ** (c.g - 2))], t = clamp((c.g - 2) * .045, 0, .5); return `rgb(${q.map((v, k) => Math.round(v + ([247, 247, 241][k] - v) * t))})`; };
const imgs = {}; const img = (src, cb) => { if (!src) return null; let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.onload = cb; i.src = src; } return i.complete && i.naturalWidth ? i : null; };
function size(c, x) { const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } x.setTransform(d, 0, 0, d, 0, 0); return [w, h]; }
let raf = 0; const paint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (view === 'tree') drawFan(); if (view === 'places') drawMap(); }); };
function drawFan() {
  [W, H] = size(fan, fx); fx.fillStyle = '#f7f7f1'; fx.fillRect(0, 0, W, H); if (!cells.length) return;
  const { x: cx, y: cy, s } = cam, batches = new Map(), labels = [];
  const inside = cx > 0 && cx < W && cy > 0 && cy < H, cor = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => [x - cx, y - cy]);
  const rMax = Math.max(...cor.map(p => Math.hypot(...p))) / s, rMin = inside ? 0 : Math.hypot(Math.max(0, -cx, cx - W), Math.max(0, -cy, cy - H)) / s;
  let lo = -9, hi = 9; const mid = Math.atan2(H / 2 - cy, W / 2 - cx), wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  if (!inside) { const d = cor.map(p => wrap(Math.atan2(p[1], p[0]) - mid)); lo = Math.min(...d); hi = Math.max(...d); }
  const vis = c => { if (inside) return true; const m = wrap((c.a + c.b) / 2 - mid), h = (c.b - c.a) / 2; return h > 1 || (m + h >= lo && m - h <= hi); };
  const runs = new Map(), flush = (k, c) => {
    let b = batches.get(k); if (!b) batches.set(k, b = { p: new Path2D(), l: new Path2D(), px: 0 }); b.px = Math.max(b.px, c.px);
    for (const p of c.px >= 3 ? [b.p, b.l] : [b.p]) { p.moveTo(cx + Math.cos(c.a) * r1(c.g) * s, cy + Math.sin(c.a) * r1(c.g) * s); p.arc(cx, cy, r1(c.g) * s, c.a, c.b); p.arc(cx, cy, r2(c.g) * s, c.b, c.a, true); p.closePath(); }
  };
  const walk = c => {
    if (c.g > maxG || r1(c.g) > rMax || !vis(c)) return;
    if (c.g && r2(c.g) >= rMin) {
      const px = (c.b - c.a) * r1(c.g) * s, k = colOf(c), l = runs.get(k);
      if (px < 3 && l && Math.abs(l.b - c.a) < 1e-9) l.b = c.b; else { if (l) flush(k, l); runs.set(k, { g: c.g, a: c.a, b: c.b, px }); if (px >= 3) { flush(k, runs.get(k)); runs.delete(k); } }
      if (px > 7 && RW * s > 22) labels.push(c);
    }
    if ((c.b - c.a) * r2(c.g) * s < .35) { if (c.ch[0]) walk(c.ch[0]); } else c.ch.forEach(walk);
  };
  walk(cells[0]); runs.forEach((l, k) => flush(k, l));
  for (const [k, b] of batches) { fx.fillStyle = k; fx.fill(b.p); if (b.px >= 3) { fx.strokeStyle = `rgba(250,250,245,${clamp(b.px / 14, .25, .9)})`; fx.lineWidth = clamp(b.px / 20, .4, 1.2); fx.stroke(b.l); } }
  for (const c of [focus, hov]) if (c && c.g && c.g <= maxG) { fx.beginPath(); fx.arc(cx, cy, r1(c.g) * s, c.a, c.b); fx.arc(cx, cy, r2(c.g) * s, c.b, c.a, true); fx.closePath(); fx.fillStyle = 'rgba(60,45,30,.13)'; fx.fill(); fx.strokeStyle = 'rgba(60,45,30,.6)'; fx.lineWidth = 1; fx.stroke(); }
  fx.textAlign = 'center'; fx.textBaseline = 'middle';
  for (const c of labels) {
    const a = (c.a + c.b) / 2, r = (r1(c.g) + r2(c.g)) / 2 * s, p = P(c.id), arc = (c.b - c.a) * r1(c.g) * s, rw = RW * s; let t = p.n, tang = false, bw = rw - 8, bh = arc;
    if (s < .62) { t = p.n.replace(/^(Dom|Dona|D\.)\s/, '').split(/[\s,]/)[0]; if (c.g <= 2) { tang = true; bw = arc * .8; bh = rw; } else if (rw < 34) continue; }
    fx.save(); fx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); let q = tang ? a + Math.PI / 2 : a; if (Math.cos(q) < -1e-6) q += Math.PI; fx.rotate(q);
    let f = Math.min(tang ? rw * .36 : 15 * Math.max(1, s * .8), bh * (tang ? .5 : .62), 34); fx.font = `400 ${f}px Newsreader, Georgia, serif`; let w = fx.measureText(t).width;
    if (w > bw) { const nf = f * bw / w; if (nf < 6.5) { const lim = Math.min(f, 8); fx.font = `400 ${lim}px Newsreader, Georgia, serif`; while (t.length > 3 && fx.measureText(t + '…').width > bw) t = t.slice(0, -1); t = t.trimEnd() + '…'; f = lim; } else { f = nf; fx.font = `400 ${f}px Newsreader, Georgia, serif`; } }
    if (f >= 4.5) { const d = !tang && s >= .62 && bh > f * 2.5 && f > 6 ? life(p) : ''; fx.fillStyle = '#23251f'; fx.fillText(t, 0, d ? -f * .45 : 0); if (d) { fx.font = `400 ${Math.max(5.5, f * .68)}px Inter, sans-serif`; fx.fillStyle = '#6d6c61'; fx.fillText(d, 0, f * .62); } }
    fx.restore();
    if (c.hip) { fx.save(); fx.setLineDash([4, 4]); fx.lineWidth = 1; fx.strokeStyle = '#a98a5c'; fx.beginPath(); fx.arc(cx, cy, r1(c.g) * s + 1.5, c.a, c.b); fx.arc(cx, cy, r2(c.g) * s - 1.5, c.b, c.a, true); fx.closePath(); fx.stroke(); fx.restore(); }
  }
  // centro
  const p = P(DB.root), z = R0 * s, ph = img(p.img, paint); fx.fillStyle = '#23251f';
  if (ph) { const w = z * .62, h = z * .74, k = Math.max(w / ph.naturalWidth, h / ph.naturalHeight), sw = w / k, sh = h / k; fx.save(); fx.shadowColor = '#0003'; fx.shadowBlur = 8; fx.fillStyle = '#fff'; fx.fillRect(cx - w / 2 - 2, cy - z * .62 - 2, w + 4, h + 4); fx.restore(); fx.drawImage(ph, (ph.naturalWidth - sw) / 2, (ph.naturalHeight - sh) * .15, sw, sh, cx - w / 2, cy - z * .62, w, h); }
  if (z > 20) { let f = clamp(z * .17, 5, 26); fx.font = `400 ${f}px Newsreader, Georgia, serif`; const mw = z * 1.7, w = fx.measureText(p.n).width; if (w > mw) { f *= mw / w; fx.font = `400 ${f}px Newsreader, Georgia, serif`; } fx.fillText(p.n, cx, cy + z * (ph ? .32 : -.04)); fx.font = `400 ${f * .75}px Inter, sans-serif`; fx.fillStyle = '#84857b'; fx.fillText(life(p), cx, cy + z * (ph ? .53 : .18)); }
  $('#zv') && ($('#zv').textContent = Math.round(s * 100) + '%');
}
function hitFan(x, y) {
  if (!cells.length) return null; const r = Math.hypot(x - cam.x, y - cam.y) / cam.s; if (r < R0) return cells[0]; const g = Math.floor((r - R0) / RW) + 1; if (g > maxG) return null;
  let a = Math.atan2(y - cam.y, x - cam.x); const A = cells[0].a; while (a < A) a += 2 * Math.PI; while (a >= A + 2 * Math.PI) a -= 2 * Math.PI;
  let c = cells[0]; while (c && c.g < g) c = c.ch.find(k => a >= k.a && a < k.b); return c || null;
}
let an = 0; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function fly(c, to, ms = 700) {
  cancelAnimationFrame(an); if (calm || document.hidden) { Object.assign(c, to); return paint(); }
  const f = { ...c }, t0 = performance.now(), mx = (c === cam ? W : MW) / 2, my = (c === cam ? H : MH) / 2, w0 = [(mx - f.x) / f.s, (my - f.y) / f.s], w1 = [(mx - to.x) / to.s, (my - to.y) / to.s];
  const step = t => { const k = clamp((t - t0) / ms, 0, 1), e = 1 - (1 - k) ** 3; c.s = f.s * (to.s / f.s) ** e; const u = Math.abs(to.s - f.s) < 1e-9 ? e : (1 / f.s - 1 / c.s) / (1 / f.s - 1 / to.s); c.x = mx - (w0[0] + (w1[0] - w0[0]) * u) * c.s; c.y = my - (w0[1] + (w1[1] - w0[1]) * u) * c.s; if (k === 1) Object.assign(c, to); paint(); if (k < 1) an = requestAnimationFrame(step); }; an = requestAnimationFrame(step);
}
function fitFan(anim) {
  W = fan.clientWidth; H = fan.clientHeight; const R = r2(maxG); let x0 = -R0, x1 = R0, y0 = -R0, y1 = R0;
  for (const c of cells) if (c.g && c.g <= maxG) for (const a of [c.a, c.b]) { const r = r2(c.g), x = Math.cos(a) * r, y = Math.sin(a) * r; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = clamp(Math.min((W - 60) / (x1 - x0), (H - 190) / (y1 - y0)), .02, 1.4), to = { s, x: W / 2 - (x0 + x1) / 2 * s, y: H / 2 - (y0 + y1) / 2 * s }; anim ? fly(cam, to) : (Object.assign(cam, to), paint());
}
function showIn(c) { if (!c) return; if (c.g > maxG) { maxG = c.g; tools(); } focus = c; const a = (c.a + c.b) / 2, r = (r1(c.g) + r2(c.g)) / 2, s = c.g ? clamp(26 / ((c.b - c.a) * r), .9, 14) : 1; W = fan.clientWidth; H = fan.clientHeight; fly(cam, { s, x: W / 2 - Math.cos(a) * r * s, y: H / 2 - Math.sin(a) * r * s }, 1000); }

/* gestos (árvore e mapa) */
function gestures(cv, c, lim, hit, click) {
  const pts = new Map(); let moved = 0, last;
  const zoom = (x, y, k) => { cancelAnimationFrame(an); const s = clamp(c.s * k, ...lim()); k = s / c.s; c.x = x - (x - c.x) * k; c.y = y - (y - c.y) * k; c.s = s; paint(); };
  cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaMode ? e.deltaY * 30 : e.deltaY; zoom(e.offsetX, e.offsetY, Math.exp(-clamp(d, -120, 120) * (e.ctrlKey ? .01 : .0028))); }, { passive: false });
  cv.addEventListener('pointerdown', e => { cancelAnimationFrame(an); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = pts.size > 1 ? 99 : 0; last = 0; });
  cv.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId); if (!o) return hit(e.offsetX, e.offsetY, e); const n = [e.offsetX, e.offsetY];
    if (pts.size === 1) { moved += Math.hypot(n[0] - o[0], n[1] - o[1]); if (moved > 4) { c.x += n[0] - o[0]; c.y += n[1] - o[1]; cv.classList.add('drag'); $('#tip').hidden = true; paint(); } pts.set(e.pointerId, n); }
    else { pts.set(e.pointerId, n); const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) zoom((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / last); last = d; }
  });
  const up = e => { if (!pts.delete(e.pointerId)) return; cv.classList.remove('drag'); last = 0; if (e.type === 'pointerup' && moved <= 4 && !pts.size) click(e.offsetX, e.offsetY); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { $('#tip').hidden = true; if (hov) { hov = null; paint(); } });
  return zoom;
}
const tip = (t, x, y) => { const e = $('#tip'); e.hidden = !t; if (t) { e.textContent = t; e.style.left = clamp(x, 80, innerWidth - 80) + 'px'; e.style.top = Math.max(y, 50) + 'px'; } };
const zFan = gestures(fan, cam, () => [.02, 60], (x, y, e) => { const c = hitFan(x, y); fan.classList.toggle('hit', !!c); if (c !== hov) { hov = c; paint(); } tip(e.pointerType === 'mouse' && c && c.g ? P(c.id).n : '', x, y); }, (x, y) => { const c = hitFan(x, y); if (c) { focus = c; openP(c.id); paint(); } });

/* ───────── mapa ───────── */
const map = $('#map'), mx = map.getContext('2d'), mc = { x: 0, y: 0, s: 2 }; let MW = 0, MH = 0, land, lakes, lines, pins = [], era = null, selPl = null, mapReady = false;
const proj = (lon, lat) => [lon, -Math.log(Math.tan(Math.PI / 4 + clamp(lat, -84, 84) * Math.PI / 360)) * 180 / Math.PI];
function mkPath(rs, close) { const p = new Path2D(); for (const r of rs) { for (let i = 0; i < r.length; i += 2) { const q = proj(r[i], r[i + 1]); i ? p.lineTo(...q) : p.moveTo(...q); } if (close) p.closePath(); } return p; }
function plCount() { const m = {}; for (const e of ev) if (e.pl && DB.places[e.pl]?.lat != null && (!era || (yr(e.d) != null && Math.floor((yr(e.d) - 1) / 100) + 1 === era))) (m[e.pl] ||= []).push(e); for (const a of DB.arts) if (a.pl && DB.places[a.pl]?.lat != null && !era) m[a.pl] ||= []; return m; }
let cnt = {};
function fitMap(anim) {
  MW = map.clientWidth; MH = map.clientHeight; const q = Object.keys(cnt).map(k => proj(DB.places[k].lon, DB.places[k].lat)); let x0 = -60, x1 = 40, y0 = -65, y1 = 30;
  if (q.length) { x0 = Math.min(...q.map(p => p[0])); x1 = Math.max(...q.map(p => p[0])); y0 = Math.min(...q.map(p => p[1])); y1 = Math.max(...q.map(p => p[1])); }
  const s = clamp(Math.min((MW - 200) / (x1 - x0 || .1), (MH - 260) / (y1 - y0 || .1)), 1, 60), to = { s, x: MW / 2 - (x0 + x1) / 2 * s, y: MH / 2 - (y0 + y1) / 2 * s }; anim ? fly(mc, to) : (Object.assign(mc, to), paint());
}
function drawMap() {
  [MW, MH] = size(map, mx); const M = window.MAPA; if (!land) { land = mkPath(M.land, 1); lakes = mkPath(M.lakes, 1); lines = mkPath(M.lines); }
  const { x, y, s } = mc; mx.fillStyle = '#dce6e7'; mx.fillRect(0, 0, MW, MH); mx.save(); mx.translate(x, y); mx.scale(s, s); mx.fillStyle = '#faf7f2'; mx.fill(land); mx.strokeStyle = '#cfdadb'; mx.lineWidth = .8 / s; mx.stroke(land); mx.fillStyle = '#dce6e7'; mx.fill(lakes); mx.strokeStyle = '#dcd8cf'; mx.lineWidth = .8 / s; mx.stroke(lines); mx.restore();
  const it = Object.entries(cnt).map(([id, l]) => { const p = DB.places[id], q = proj(p.lon, p.lat); return { id, n: l.length, x: x + q[0] * s, y: y + q[1] * s, p }; }).sort((a, b) => b.n - a.n); pins = [];
  for (const i of it) { const c = pins.find(c => Math.hypot(c.x - i.x, c.y - i.y) < 46); if (c && s < 4000) { c.n += i.n; c.m.push(i); } else pins.push({ x: i.x, y: i.y, n: i.n, m: [i], id: i.id }); }
  mx.textAlign = 'center'; mx.textBaseline = 'middle'; const rad = c => c.n < 2 ? 6 : clamp(9 + Math.log10(c.n) * 4.2, 11, 24), used = pins.map(c => [c.x - rad(c), c.y - rad(c), c.x + rad(c), c.y + rad(c)]);
  for (const c of pins) {
    if (c.x < -60 || c.x > MW + 60 || c.y < -60 || c.y > MH + 60) continue; const on = c === hovPin || c.m.some(m => m.id === selPl), r = c.r = rad(c);
    mx.beginPath(); mx.arc(c.x, c.y, r, 0, 7); mx.fillStyle = on ? '#855f38' : '#3b4b4c'; mx.shadowColor = '#0003'; mx.shadowBlur = 6; mx.fill(); mx.shadowBlur = 0; mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.stroke();
    if (c.n > 1) { mx.fillStyle = '#fff'; mx.font = '500 11px Inter, sans-serif'; mx.fillText(num(c.n), c.x, c.y + .5); }
    const cc = [...new Set(c.m.map(m => m.p.c))], t = c.m.length > 6 && cc.length === 1 && cc[0] && s < 14 ? cc[0] : c.m[0].p.n; mx.font = '400 11.5px Inter, sans-serif'; const w = mx.measureText(t).width, ly = c.y + r + 12, bx = [c.x - w / 2, ly - 7, c.x + w / 2, ly + 7];
    if (!used.some(u => u[0] < bx[2] && u[2] > bx[0] && u[1] < bx[3] && u[3] > bx[1])) { used.push(bx); mx.strokeStyle = '#ffffffd0'; mx.lineWidth = 3; mx.strokeText(t, c.x, ly); mx.fillStyle = '#2f3b3b'; mx.fillText(t, c.x, ly); }
  }
  $('#zv') && ($('#zv').textContent = num(Math.round(s * 25)) + '%');
}
let hovPin = null; const hitPin = (x, y) => pins.find(c => Math.hypot(c.x - x, c.y - y) < Math.max(12, c.r + 3));
const zMap = gestures(map, mc, () => [1, 9000], (x, y) => { const c = hitPin(x, y); map.classList.toggle('hit', !!c); if (c?.id !== hovPin?.id) { hovPin = c || null; paint(); } }, (x, y) => {
  const c = hitPin(x, y); if (!c) return; if (c.m.length === 1 || mc.s > 1500) return openPlace(c.id, c.m.map(m => m.id));
  const q = c.m.map(m => proj(m.p.lon, m.p.lat)), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = clamp(Math.min(MW * .6 / (x1 - x0 || 1e-3), MH * .55 / (y1 - y0 || 1e-3)), mc.s * 2, 9000);
  hovPin = null; fly(mc, { s, x: MW / 2 - (x0 + x1) / 2 * s, y: MH / 2 - (y0 + y1) / 2 * s }, 900);
});
function openPlace(id, near = [id]) {
  selPl = id; const p = DB.places[id], l = cnt[id] || [], g = {}; l.forEach(e => (g[e.p] ||= []).push(e)); const ys = l.map(e => yr(e.d)).filter(Boolean), a = DB.arts.filter(a => a.pl === id);
  const list = q => Object.entries(g).filter(([k, es]) => norm(pn(k) + es.map(e => fd(e.d) + e.t).join(' ')).includes(norm(q))).map(([k, es]) => `<button class="row" data-p="${esc(k)}">${av(k, 's')}<span><b>${esc(pn(k))}</b><small>${esc(rel(k))}</small>${es.map(e => `<small style="color:var(--ink)">${esc([fd(e.d), e.t].filter(Boolean).join(' · '))}</small>`).join('')}</span>${ic('right')}</button>`).join('') || '<p class="src">Nada encontrado.</p>';
  panel(p.n, `${near.length > 1 ? `<select class="in" id="near" aria-label="Lugares próximos" style="margin-bottom:16px">${near.map(n => `<option value="${esc(n)}" ${n === id ? 'selected' : ''}>${esc(DB.places[n].n)}</option>`).join('')}</select>` : ''}<h2 style="font-size:36px">${esc(p.n)}</h2><p style="margin:8px 0 2px">${esc([p.c, ys.length && `${Math.min(...ys)} – ${Math.max(...ys)}`].filter(Boolean).join(' · '))}</p><p class="src" style="margin:0">${Object.keys(g).length} pessoas · ${l.length} eventos${a.length ? ` · ${a.length} documentos` : ''}</p>
  ${a.length ? `<div class="strip" style="margin-top:18px">${a.map(thumb).join('')}</div>` : ''}<div class="sec"><h3>Pessoas e eventos</h3></div><input class="in" id="pq" placeholder="Filtrar por nome, ano ou evento" aria-label="Filtrar"><div id="pl" style="margin-top:10px">${list('')}</div>`);
  $('#pq').oninput = e => $('#pl').innerHTML = list(e.target.value); if ($('#near')) $('#near').onchange = e => openPlace(e.target.value, near); paint();
}

/* ───────── painel ───────── */
let onClose = null;
function panel(title, html, menu = '') { const e = $('#panel'); e.innerHTML = `<div class="ptop"><b>${esc(title)}</b>${menu}<button class="ic" data-close aria-label="Fechar">${ic('x')}</button></div><div class="pc">${html}</div>`; e.classList.add('on'); e.classList.remove('scrolled'); e.scrollTop = 0; document.body.classList.add('panel-open'); }
$('#panel').onscroll = e => e.target.classList.toggle('scrolled', e.target.scrollTop > 70);
function closePanel() { $('#panel').classList.remove('on'); document.body.classList.remove('panel-open'); focus = null; selPl = null; paint(); }
const thumb = a => `<button data-a="${esc(a.id)}" title="${esc(a.t)}"><img src="${url(a.img)}" alt="${esc(a.t)}" loading="lazy"></button>`;
let tab = 'story';
function openP(id, t = 'story') {
  const p = P(id); if (!p) return; tab = t; const cs = byId[id] || [], as = artOf(id), T = { story: 'História', fam: 'Família', src: 'Fontes', notes: 'Notas' };
  const row = (i, s) => `<button class="row" data-p="${esc(i)}">${av(i, 's')}<span><b>${esc(pn(i))}</b><small>${esc([s, life(P(i))].filter(Boolean).join(' · '))}</small></span>${ic('right')}</button>`;
  let h = '';
  if (t === 'story') {
    const es = evOf(id);
    h = `${p.h || cs[0]?.hip ? `<div class="hip"><b>Hipótese a confirmar</b>${esc(p.h || P(cs[0].hip).h)}${p.h ? '' : ` <button class="lnk" data-p="${esc(cs[0].hip)}">Ver os indícios em ${esc(pn(cs[0].hip))}</button>`}</div>` : ''}${cs.length > 1 ? `<button class="note" id="paths">${ic('path')}<span>${num(cs.length)} caminhos até ${esc(pn(DB.root))}</span>${ic('down')}</button><div id="pathl" hidden></div>` : ''}
    ${p.bio ? `<div class="bio">${esc(p.bio)}</div>${p.src?.[0] ? `<p class="src">Fonte: <a href="${url(p.src[0].u)}" target="_blank" rel="noopener">${esc(p.src[0].t)}</a></p>` : ''}` : `<p class="src">Ainda sem história. Use Editar para escrever a primeira.</p>`}
    <div class="sec"><h3>Documentos</h3><small>${as.length || ''}</small></div>${as.length ? `<div class="strip">${as.map(thumb).join('')}</div>` : `<button class="btn" data-new="art" data-for="${esc(id)}">${ic('plus')}Adicionar documento</button>`}
    <div class="sec"><h3>Vida</h3><button class="ic" data-new="event" data-for="${esc(id)}" aria-label="Adicionar evento">${ic('plus')}</button></div>
    ${es.map(e => `<div class="ev"><small>${esc([fd(e.d) || 'sem data', DB.places[e.pl]?.n].filter(Boolean).join(' · '))}</small><b>${esc(e.t)}</b>${e.desc ? `<p>${esc(e.desc)}</p>` : ''}${e.id ? `<button class="src lnk" data-delev="${esc(e.id)}">Remover</button>` : ''}</div>`).join('')}`;
  } else if (t === 'fam') {
    const ch = (kids[id] || []).slice().sort((a, b) => (yr(P(a).b) || 0) - (yr(P(b).b) || 0)), sp = [...new Set([...(p.sp || []).map(s => s.o), ...ch.map(c => P(c).f === id ? P(c).m : P(c).f)])].filter(P), sib = [...new Set([...(kids[p.f] || []), ...(kids[p.m] || [])])].filter(i => i !== id);
    const S = (n, l) => l.length ? `<div class="sec"><h3>${n}</h3></div>${l.join('')}` : '';
    h = S('Pais', [P(p.f) && row(p.f, p.h ? 'Pai (hipótese)' : 'Pai'), P(p.m) && row(p.m, p.h ? 'Mãe (hipótese)' : 'Mãe')].filter(Boolean)) + S('Cônjuges', sp.map(i => row(i))) + S('Filhos', ch.map(i => row(i))) + S('Irmãos', sib.map(i => row(i))) + `<div class="two" style="margin-top:24px">${!P(p.f) ? `<button class="btn" data-new="person" data-as="f" data-for="${esc(id)}">${ic('plus')}Pai</button>` : ''}${!P(p.m) ? `<button class="btn" data-new="person" data-as="m" data-for="${esc(id)}">${ic('plus')}Mãe</button>` : ''}<button class="btn" data-new="person" data-as="c" data-for="${esc(id)}">${ic('plus')}Filho(a)</button></div>`;
  } else if (t === 'src') h = (p.src || []).map(s => `<a class="row" style="text-decoration:none;color:inherit" href="${url(s.u)}" target="_blank" rel="noopener">${ic('doc')}<span><b>${esc(s.t)}</b><small>${esc(s.u)}</small></span>${ic('out')}</a>`).join('') + as.map(a => `<button class="row" data-a="${esc(a.id)}">${ic('doc')}<span><b>${esc(a.t)}</b><small>${esc(a.credit || '')}</small></span>${ic('right')}</button>`).join('') || '<p class="src">Nenhuma fonte ainda. Registre de onde veio cada informação: certidão, livro da paróquia, relato de alguém.</p>';
  else h = `<div class="f"><textarea id="notes" aria-label="Notas" placeholder="Dúvidas, pistas, o que perguntar no Natal…" style="height:240px">${esc(p.notes || '')}</textarea></div><p class="src">Salva sozinho neste navegador.</p>`;
  panel(p.n, `<div class="phead">${av(id)}<div><h2>${esc(p.n)}</h2><p>${esc([rel(id), life(p)].filter(Boolean).join(' · '))}</p></div></div><div class="two"><button class="btn k" data-show="${esc(id)}">${ic('tree')}${cs.length ? 'Ver na árvore' : 'Centralizar aqui'}</button><button class="btn" data-edit="${esc(id)}">${ic('pen')}Editar</button></div>
  <div class="tabs">${Object.entries(T).map(([k, n]) => `<button class="${k === t ? 'on' : ''}" data-tab="${k}" data-id="${esc(id)}">${n}</button>`).join('')}</div>${h}`, `<button class="ic" data-pm="${esc(id)}" aria-label="Mais opções">${ic('dots')}</button>`);
  if ($('#notes')) $('#notes').oninput = e => { p.notes = e.target.value; clearTimeout(p._t); const k = setTimeout(save, 500); Object.defineProperty(p, '_t', { value: k, configurable: true, writable: true, enumerable: false }); };
  if ($('#paths')) $('#paths').onclick = () => { const e = $('#pathl'); e.hidden = !e.hidden; e.innerHTML = cs.slice(0, 12).map(c => { const l = []; for (let q = c; q; q = q.up) l.push(q.id); return `<div class="path">${l.map(i => `<button data-p="${esc(i)}">${esc(pn(i))}</button>`).join('<i>→</i>')}</div>`; }).join('') + (cs.length > 12 ? `<p class="src">Mostrando os 12 mais curtos de ${num(cs.length)}.</p>` : ''); };
}

/* ───────── formulários ───────── */
const tag = id => id && P(id) ? `${pn(id)}${life(P(id)) ? ` (${life(P(id))})` : ''} #${id}` : '';
const untag = s => { const m = /#(\S+)$/.exec(s.trim()); if (m && P(m[1])) return m[1]; const l = Object.values(DB.people).filter(p => norm(p.n) === norm(s)); return s.trim() && l.length === 1 ? l[0].id : null; };
const dl = () => `<datalist id="dlp">${Object.keys(DB.people).map(i => `<option value="${esc(tag(i))}">`).join('')}</datalist>`;
const fdF = (n, l, v = '', x = '') => `<label>${l}<input name="${n}" value="${esc(v)}" ${x}></label>`, DT = 'placeholder="02/12/1925, 1925 ou c. 1925"', PLH = 'placeholder="Cidade, UF ou Cidade, País" data-place';
let GZ; const UFN = { AC: 'acre', AL: 'alagoas', AP: 'amapa', AM: 'amazonas', BA: 'bahia', CE: 'ceara', DF: 'distrito federal', ES: 'espirito santo', GO: 'goias', MA: 'maranhao', MT: 'mato grosso', MS: 'mato grosso do sul', MG: 'minas gerais', PA: 'para', PB: 'paraiba', PR: 'parana', PE: 'pernambuco', PI: 'piaui', RJ: 'rio de janeiro', RN: 'rio grande do norte', RS: 'rio grande do sul', RO: 'rondonia', RR: 'roraima', SC: 'santa catarina', SP: 'sao paulo', SE: 'sergipe', TO: 'tocantins' };
function geo(s) { // procura cidade na base local; nada sai do computador
  if (!s?.trim()) return null; if (!GZ) { GZ = {}; for (const c of window.CIDADES) (GZ[norm(c[0])] ||= []).push(c); } const q = norm(s).split(/[,\-\/(]/).map(x => x.trim().replace(/\)$/, '')).filter(Boolean);
  for (const w of q) { const l = GZ[w]; if (!l) continue; const o = q.filter(x => x !== w); return l.map(c => [c, o.some(x => x === norm(c[1]) || UFN[c[1]] === x || x === norm(c[2])) ? 3 : c[2] === 'Brasil' ? 1 : 0]).sort((a, b) => b[1] - a[1])[0][0]; } return null;
}
function place(s) { s = (s || '').trim(); if (!s) return undefined; const e = Object.entries(DB.places).find(([, p]) => norm(p.n) === norm(s)); if (e) return e[0]; const g = geo(s), id = uid('l'); DB.places[id] = g ? { n: s, c: g[2], lat: g[3], lon: g[4] } : { n: s }; return id; }
const photo = (f, m = 1800) => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, m / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok({ img: c.toDataURL('image/jpeg', .86), w: c.width, h: c.height }); }; i.onerror = () => no(new Error('imagem')); i.src = u; });
function form(title, html, go) {
  panel(title, `<h2 style="font-size:32px;margin:4px 0 24px">${esc(title)}</h2><form class="f">${html}<button class="btn k" style="margin-top:8px">Salvar</button></form>${dl()}`); const f = $('#panel form');
  f.addEventListener('input', e => { if ('place' in e.target.dataset) { let h = e.target.nextElementSibling; if (!h) { h = document.createElement('span'); e.target.after(h); } const g = geo(e.target.value); h.textContent = !e.target.value ? '' : g ? `No mapa: ${g[0]}, ${g[1]}` : 'Não achei no mapa. O nome fica salvo mesmo assim.'; } });
  f.onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); for (const k of ['b', 'x', 'd', 'sd']) if (k in d) { const v = pdate(d[k]); if (v === null) { toast(`Data não reconhecida: "${d[k]}". Use 02/12/1925, 12/1925, 1925 ou c. 1925.`); f.elements[k].focus(); return; } d[k] = v || undefined; } for (const k of ['f', 'm', 'so', 'who', 'who2']) if (d[k]?.trim() && !untag(d[k])) { toast(`Escolha "${d[k]}" na lista de sugestões ou cadastre a pessoa antes.`); f.elements[k].focus(); return; } try { await go(d, f); } catch (er) { toast('Não consegui ler essa imagem. Tente JPG ou PNG.'); } }; f.querySelector('input,textarea')?.focus({ preventScroll: true });
}
function editP(id, as, of) {
  const p = id ? P(id) : { s: as === 'f' ? 'f' : as === 'm' ? 'm' : '' }, s0 = p.sp?.[0] || {}, pl = k => DB.places[k]?.n || ''; let f = p.f, m = p.m; if (as === 'c') { if (sex[of] === 'm') m = of; else f = of; }
  form(id ? 'Editar pessoa' : as === 'f' ? `Pai de ${pn(of)}` : as === 'm' ? `Mãe de ${pn(of)}` : 'Nova pessoa', `${fdF('n', 'Nome completo', p.n, 'required')}
  <label>Sexo<select name="s"><option value="">Não informado</option><option value="f" ${(p.s || sex[id]) === 'f' ? 'selected' : ''}>Masculino</option><option value="m" ${(p.s || sex[id]) === 'm' ? 'selected' : ''}>Feminino</option></select></label>
  <div class="two">${fdF('b', 'Nascimento', idate(p.b), DT)}${fdF('bp', 'Onde nasceu', pl(p.bp), PLH)}${fdF('x', 'Morte', idate(p.x), DT)}${fdF('xp', 'Onde morreu', pl(p.xp), PLH)}</div>
  ${fdF('f', 'Pai', tag(f), 'list="dlp"')}${fdF('m', 'Mãe', tag(m), 'list="dlp"')}<div class="two">${fdF('so', 'Cônjuge', tag(s0.o), 'list="dlp"')}${fdF('sd', 'Data do casamento', idate(s0.d), DT)}</div>
  <label>História<textarea name="bio">${esc(p.bio || '')}</textarea></label><div class="two">${fdF('st', 'Fonte', p.src?.[0]?.t, 'placeholder="Certidão, livro, relato de…"')}${fdF('su', 'Link da fonte', p.src?.[0]?.u, 'type="url"')}</div><label>Foto<input type="file" name="ph" accept="image/*"></label>`, async d => {
    const k = id || uid('p'), q = { ...p, n: d.n.trim(), s: d.s || undefined, b: d.b, x: d.x, bp: place(d.bp), xp: place(d.xp), f: untag(d.f) || undefined, m: untag(d.m) || undefined, bio: d.bio.trim() || undefined }; if (q.f === k || q.m === k) return toast('Uma pessoa não pode ser pai ou mãe dela mesma.');
    const src = d.st.trim() || d.su ? [{ t: d.st.trim() || d.su, u: d.su }] : []; q.src = [...src, ...(p.src || []).slice(1)]; const o = untag(d.so); q.sp = o ? [{ ...(s0.o === o ? s0 : {}), o, d: d.sd }, ...(p.sp || []).slice(1).filter(s => s.o !== o)] : (p.sp || []).slice(1);
    if (d.ph?.size) q.img = (await photo(d.ph, 700)).img; DB.people[k] = q; if (as === 'f' || as === 'm') P(of)[as] = k; if (!P(DB.root)) DB.root = k; maxG = 0; commit(); openP(k); toast('Salvo.');
  });
}
const newArt = of => form('Novo documento', `<label>Imagem (foto ou digitalização)<input type="file" name="im" accept="image/*" required></label>${fdF('t', 'Título', '', 'required placeholder="Certidão de casamento dos bisavós"')}<div class="two">${fdF('k', 'Tipo', '', 'placeholder="Certidão, carta, foto…"')}${fdF('d', 'Data', '', DT)}</div>${fdF('who', 'Pessoa', tag(of), 'list="dlp"')}${fdF('who2', 'Outra pessoa', '', 'list="dlp"')}${fdF('pl', 'Lugar', '', PLH)}<label>O que é este documento<textarea name="desc"></textarea></label><label>Transcrição (texto original)<textarea name="t1"></textarea></label><label>Tradução para o português<textarea name="t2"></textarea></label>${fdF('credit', 'Onde está guardado', '', 'placeholder="Caixa da avó, cartório, FamilySearch…"')}`, async d => {
  const a = { id: uid('a'), ...(await photo(d.im)), t: d.t, k: d.k, d: d.d, desc: d.desc, credit: d.credit, pl: place(d.pl), people: [...new Set([untag(d.who), untag(d.who2)].filter(Boolean))], tx: {}, hs: [] }; if (d.t1.trim()) a.tx['Original'] = d.t1; if (d.t2.trim()) a.tx['Português'] = d.t2; DB.arts.push(a); commit(); closePanel(); openA(a.id); $('#viewer').classList.add('info'); });
const newEv = of => form('Novo evento', `${fdF('who', 'Pessoa', tag(of), 'list="dlp" required')}${fdF('t', 'O que aconteceu', '', 'required placeholder="Chegou ao Brasil no navio…"')}<div class="two">${fdF('d', 'Data', '', DT)}${fdF('pl', 'Lugar', '', PLH)}</div><label>Detalhes<textarea name="desc"></textarea></label>`, d => { const w = untag(d.who); DB.events.push({ id: uid('e'), p: w, t: d.t, d: d.d, pl: place(d.pl), desc: d.desc }); commit(); openP(w); });
function commit() { save(); index(); render(); }

/* ───────── documentos ───────── */
let galZ = 1, sub = { artifacts: 'g', timeline: 's' };
const dated = () => DB.arts.slice().sort((a, b) => (yr(a.d) ?? 9999) - (yr(b.d) ?? 9999) || (a.d || '').localeCompare(b.d || ''));
const rot = id => { let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) | 0; return ((h % 30) / 14).toFixed(2); };
const empty = (h, t, b) => `<div class="empty"><h2>${h}</h2><p>${t}</p>${b}</div>`;
function drawGal() {
  const l = dated(), g = $('#gal'); if (!l.length) return g.innerHTML = empty('Nenhum documento ainda', 'Fotografe certidões, cartas e fotos antigas. Cada uma pode ser ligada às pessoas da árvore.', `<button class="btn k" data-new="art">${ic('plus')}Adicionar documento</button>`);
  if (sub.artifacts === 'i') return g.innerHTML = `<div class="ix">${l.map(a => `<button class="row" data-a="${esc(a.id)}"><img src="${url(a.img)}" alt="" loading="lazy"><span><b>${esc(a.t)}</b><small>${esc([a.k, fd(a.d), a.people.map(pn).slice(0, 3).join(', ')].filter(Boolean).join(' · '))}</small></span>${ic('right')}</button>`).join('')}</div>`;
  const c = Math.round(150 * galZ); g.innerHTML = `<div id="galgrid" style="--c:${c}px;grid-template-columns:repeat(auto-fill,minmax(${c}px,1fr))">${l.map(a => `<button class="art ${a.k === 'Retrato' ? 'p' : ''}" style="transform:rotate(${rot(a.id)}deg)" data-a="${esc(a.id)}" title="${esc(a.t)}"><img src="${url(a.img)}" width="${a.w}" height="${a.h}" style="width:auto;height:auto" alt="${esc(a.t)}" loading="lazy"></button>`).join('')}</div>`;
}
let cur = null, list = [], vc = { x: 0, y: 0, s: 1 }, fit = 1, lang = null, hs = -1, marking = false, cmp = null;
function openA(id) { list = dated(); cur = list.findIndex(a => a.id === id); if (cur < 0) return; hs = -1; lang = null; marking = false; cmp = null; $('#viewer').classList.add('on'); viewer(); }
function viewer() {
  const a = list[cur], V = $('#viewer'), info = V.classList.contains('info'), z = n => String(n).padStart(4, '0'), tx = Object.keys(a.tx || {}); if (!lang || !a.tx?.[lang]) lang = tx.find(t => t.startsWith('Português')) || tx[0];
  V.innerHTML = `<div id="vcount">${z(cur + 1)}<i>/</i>${z(list.length)}</div><div id="vtop">${a.u ? `<a class="ic" href="${url(a.u)}" target="_blank" rel="noopener" aria-label="Abrir a fonte">${ic('out')}</a>` : ''}<button class="ic ${info ? 'on' : ''}" id="vi" aria-label="Informações">${ic('info')}</button><button class="ic" id="vx" aria-label="Fechar">${ic('x')}</button></div>
  <div id="vstage" class="grab"><div id="vimg"><img src="${url(a.img)}" width="${a.w}" height="${a.h}" alt="${esc(a.t)}" draggable="false"><div id="vhl" hidden></div></div></div><button class="ic vn" id="vp" aria-label="Anterior">${ic('left')}</button><button class="ic vn" id="vn" aria-label="Próximo">${ic('right')}</button>
  <div id="vcap"><h3>${esc(a.t)}</h3><p>${esc([fd(a.d), a.credit].filter(Boolean).join(' · '))}</p><div id="vzoom"><button data-vz="-1" aria-label="Diminuir">${ic('minus')}</button><span id="vzv"></span><button data-vz="1" aria-label="Aumentar">${ic('plus')}</button></div></div>
  <div id="vinfo"><small>${esc([a.k, fd(a.d)].filter(Boolean).join(' · '))}</small><h3>${esc(a.t)}</h3><div class="tx">${esc(a.desc || '')}</div>${a.u ? `<p><small>Fonte: <a href="${url(a.u)}" target="_blank" rel="noopener">${esc(a.credit || 'link')}</a></small></p>` : ''}
  ${(a.hs || []).map((h, i) => `<button class="hs ${i === hs ? 'on' : ''}" data-hs="${i}">${ic('target')}${esc(h.t)}</button>`).join('')}${(a.cmp || []).map(c => list.find(x => x.id === c)).filter(Boolean).map(c => `<button class="hs ${cmp === c.id ? 'on' : ''}" data-cmp="${esc(c.id)}">${ic('cmp')}Comparar · ${esc(c.t)}</button>`).join('')}
  <button class="hs" id="mark" style="color:#a2a398">${ic('plus')}${marking ? 'Arraste sobre a imagem…' : 'Marcar um trecho'}</button><select id="cmpadd" style="margin-top:8px;width:100%;height:42px;padding:0 12px" aria-label="Comparar com outro documento"><option value="">Comparar com…</option>${list.filter(x => x !== a).map(x => `<option value="${esc(x.id)}">${esc(x.t.slice(0, 60))}</option>`).join('')}</select>
  ${tx.length ? `<hr><small>Texto do documento</small> <select id="vl" aria-label="Idioma">${tx.map(t => `<option ${t === lang ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><div class="tx" id="vt" style="margin-top:12px">${esc(a.tx[lang])}</div>` : ''}
  ${a.people?.length ? `<hr><small>Pessoas</small><div style="margin-top:10px">${who(a.people)}</div>` : ''}<hr><button class="lnk" id="vdel" style="color:#d58a7d">Remover este documento</button></div>`;
  const st = $('#vstage'), im = $('#vimg'); if (cmp) { const c = list.find(x => x.id === cmp); st.style.right = info ? `calc(440px + (100% - 440px)/2)` : '50%'; const q = document.createElement('div'); q.style.cssText = `position:absolute;top:80px;bottom:120px;left:${info ? 'calc((100% - 440px)/2 + 6px)' : 'calc(50% + 6px)'};right:${info ? '446px' : '60px'};display:grid;place-items:center;text-align:center`; q.innerHTML = `<img src="${url(c.img)}" alt="${esc(c.t)}" style="max-width:100%;max-height:calc(100vh - 230px)"><small>${esc(c.t)}</small>`; V.append(q); }
  const put = () => { im.style.transform = `translate(${vc.x}px,${vc.y}px) scale(${vc.s})`; $('#vzv').textContent = Math.round(vc.s / fit * 100) + '%'; };
  const reset = () => { const w = st.clientWidth, h = st.clientHeight; fit = Math.min((w - 140) / a.w, (h - 16) / a.h); vc = { s: fit, x: (w - a.w * fit) / 2, y: (h - a.h * fit) / 2 }; put(); };
  const zoom = (k, x = st.clientWidth / 2, y = st.clientHeight / 2) => { const s = clamp(vc.s * k, fit * .5, fit * 14); k = s / vc.s; vc = { s, x: x - (x - vc.x) * k, y: y - (y - vc.y) * k }; put(); };
  const go = i => { const h = a.hs[i], H = $('#vhl'); im.classList.add('an'); hs = i; $$('.hs[data-hs]').forEach((b, k) => b.classList.toggle('on', k === i)); if (i < 0) { H.hidden = true; return reset(); } const [x, y, w, hh] = h.r, s = Math.min(st.clientWidth * .85 / (w * a.w), st.clientHeight * .7 / (hh * a.h)); H.hidden = false; H.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%`; vc = { s, x: st.clientWidth / 2 - (x + w / 2) * a.w * s, y: st.clientHeight / 2 - (y + hh / 2) * a.h * s }; put(); };
  im.classList.remove('an'); reset(); if (hs >= 0) go(hs);
  st.onwheel = e => { e.preventDefault(); im.classList.remove('an'); const r = st.getBoundingClientRect(); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .003), e.clientX - r.left, e.clientY - r.top); };
  let d = null; st.onpointerdown = e => { st.setPointerCapture(e.pointerId); im.classList.remove('an'); const r = st.getBoundingClientRect(); d = [e.clientX, e.clientY, (e.clientX - r.left - vc.x) / vc.s / a.w, (e.clientY - r.top - vc.y) / vc.s / a.h]; };
  st.onpointermove = e => { if (!d) return; if (marking) { const r = st.getBoundingClientRect(), x = (e.clientX - r.left - vc.x) / vc.s / a.w, y = (e.clientY - r.top - vc.y) / vc.s / a.h; d.r = [Math.min(x, d[2]), Math.min(y, d[3]), Math.abs(x - d[2]), Math.abs(y - d[3])]; $('#vhl').hidden = false; $('#vhl').style.cssText = `left:${d.r[0] * 100}%;top:${d.r[1] * 100}%;width:${d.r[2] * 100}%;height:${d.r[3] * 100}%`; } else { vc.x += e.clientX - d[0]; vc.y += e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; put(); } };
  st.onpointerup = () => { if (marking && d?.r && d.r[2] > .005) { const t = prompt('Nome deste trecho (ex.: Assinatura do bisavô)'); marking = false; if (t) { (a.hs ||= []).push({ t, r: d.r }); save(); hs = a.hs.length - 1; } d = null; return viewer(); } d = null; };
  const nav = n => { cur = (cur + n + list.length) % list.length; hs = -1; cmp = null; marking = false; viewer(); }; $('#vp').onclick = () => nav(-1); $('#vn').onclick = () => nav(1); V.nav = nav;
  $('#vx').onclick = closeV; $('#vi').onclick = () => { V.classList.toggle('info'); viewer(); }; $$('[data-vz]').forEach(b => b.onclick = () => { im.classList.add('an'); zoom(+b.dataset.vz > 0 ? 1.5 : 1 / 1.5); }); $$('.hs[data-hs]').forEach(b => b.onclick = () => { if (cmp) { cmp = null; hs = +b.dataset.hs; return viewer(); } go(+b.dataset.hs === hs ? -1 : +b.dataset.hs); }); $$('[data-cmp]').forEach(b => b.onclick = () => { cmp = cmp === b.dataset.cmp ? null : b.dataset.cmp; hs = -1; viewer(); });
  $('#mark').onclick = () => { marking = !marking; cmp = null; viewer(); }; $('#cmpadd').onchange = e => { if (!e.target.value) return; a.cmp = [...new Set([...(a.cmp || []), e.target.value])]; cmp = e.target.value; save(); viewer(); }; if ($('#vl')) $('#vl').onchange = e => { lang = e.target.value; $('#vt').textContent = a.tx[lang]; };
  $('#vdel').onclick = () => { if (confirm(`Remover "${a.t}"?`)) { DB.arts = DB.arts.filter(x => x !== a); closeV(); commit(); } };
}
const closeV = () => $('#viewer').classList.remove('on', 'info');

/* ───────── linha do tempo ───────── */
const sent = (t, n = 2) => { const m = t.split('\n')[0].match(/.+?(?<!\b(?:[A-Z]|Sr|Dr|St|c|séc|n|D))[.!?](?=\s+\p{Lu}|$)/gu); return m ? m.slice(0, n).join('').trim() : t.slice(0, 280); };
function drawTl() {
  const e = $('#tlin'); if (!ev.length) return e.innerHTML = empty('A história começa aqui', 'Adicione pessoas com datas e a linha do tempo se monta sozinha.', `<button class="btn k" data-new="person">${ic('plus')}Adicionar pessoa</button>`);
  if (sub.timeline === 'e') { const l = ev.filter(x => yr(x.d) != null).sort((a, b) => yr(a.d) - yr(b.d) || a.d.localeCompare(b.d)); let y0; return e.innerHTML = l.map(x => { const y = yr(x.d), s = y !== y0; y0 = y; return `<div class="st sm" style="content-visibility:auto;contain-intrinsic-size:auto 60px"><time>${s ? y : ''}</time><i></i><div><small style="color:var(--mut)">${esc([fd(x.d), DB.places[x.pl]?.n].filter(Boolean).join(' · '))}</small><div class="who"><button data-p="${esc(x.p)}"><b style="font-weight:500">${esc(pn(x.p))}</b></button><span style="color:var(--mut);font-size:13px">${esc(x.t)}</span></div></div></div>`; }).join(''); }
  const it = [...DB.arts.filter(a => a.k !== 'Retrato' && yr(a.d) && a.desc).map(a => ({ d: a.d, t: a.t, x: a.desc, a, p: a.people })), ...DB.events.filter(x => yr(x.d) && x.desc).map(x => ({ d: x.d, t: x.t, x: x.desc, p: [x.p] })), ...Object.values(DB.people).filter(p => yr(p.b) && p.bio && (byId[p.id]?.[0]?.g ?? 0) <= 7).map(p => ({ d: p.b, t: p.n, x: sent(p.bio), a: DB.arts.find(a => a.k === 'Retrato' && a.people.includes(p.id)), p: [p.id] }))].sort((a, b) => yr(a.d) - yr(b.d) || a.d.localeCompare(b.d));
  e.innerHTML = it.map(s => `<div class="st"><time>${esc(fy(s.d))}</time><i></i>${s.a ? `<button class="art ${s.a.k === 'Retrato' ? 'p' : ''}" style="transform:rotate(${rot(s.a.id)}deg)" data-a="${esc(s.a.id)}"><img src="${url(s.a.img)}" width="${s.a.w}" height="${s.a.h}" style="width:auto;height:auto" alt="${esc(s.a.t)}" loading="lazy"></button>` : '<span></span>'}<div><h3>${esc(s.t)}</h3><p>${esc(s.x)}</p>${who(s.p)}</div></div>`).join('') || empty('Ainda sem histórias', 'Escreva a história de alguém ou descreva um documento com data. "Todos os eventos" já mostra as datas cadastradas.', '');
}

/* ───────── resumo ───────── */
function chapters() { const l = []; let id = DB.root, first = true; while (P(id) && l.length < 14) { if (P(id).bio) l.push(id); const p = P(id); id = first || P(p.f) ? (P(p.f) ? p.f : p.m) : p.m; first = false; } for (const c of cells) if (c.g && c.g <= 4 && l.length < 14 && P(c.id).bio && !l.includes(c.id)) l.push(c.id); return l.sort((a, b) => (yr(P(a).b) ?? 0) - (yr(P(b).b) ?? 0)); }
function drawSum() {
  const s = $('#sumin'), ch = chapters(); $('#marks').innerHTML = ''; if (!ch.length) return s.innerHTML = empty('O livro da família', 'Quando você escrever a história das pessoas, os capítulos aparecem aqui em ordem, com fotos e fontes.', P(DB.root) ? `<button class="btn k" data-edit="${esc(DB.root)}">Escrever a primeira história</button>` : `<button class="btn k" data-new="person">${ic('plus')}Adicionar pessoa</button>`);
  const notes = [], ref = x => { let i = notes.findIndex(n => n.u === x.u && n.t === x.t); if (i < 0) i = notes.push(x) - 1; return `<sup><button data-note="${i}">${i + 1}</button></sup>`; }, L = i => `<button class="p" data-p="${esc(i)}">${esc(pn(i))}</button>`;
  const ds = Object.values(DB.people).map(p => yr(p.b)).filter(Boolean);
  s.innerHTML = `<h1>${esc(DB.name)}</h1><hr class="rule"><p>Esta árvore reúne ${num(Object.keys(DB.people).length)} pessoas em ${depth + 1} gerações${ds.length ? `, de ${Math.min(...ds)} a ${Math.max(...ds)}` : ''}, com ${num(DB.arts.length)} documentos e retratos. Os capítulos seguem a linha até ${L(DB.root)}.</p>${DB.intro ? `<p style="font-size:16px;color:var(--mut)">${esc(DB.intro)}</p>` : ''}` + ch.map((id, n) => { const p = P(id), ps = p.bio.split(/\n+/).filter(Boolean).slice(0, 5), as = artOf(id).sort((a, b) => (a.k === 'Retrato') - (b.k === 'Retrato')), pais = [p.f, p.m].filter(P); return `<section id="c${n}"><hr class="rule"><span class="cap">Capítulo ${n + 1}${life(p) ? ' · ' + esc(life(p)) : ''}</span><h2>${esc(p.n)}</h2>${byId[id]?.[0]?.hip ? `<div class="hip"><b>Hipótese a confirmar</b>${esc(P(byId[id][0].hip).h)}</div>` : ''}${ps.map((t, i) => `<p>${esc(t)}${i === ps.length - 1 && p.src?.[0] ? ' ' + ref(p.src[0]) : ''}</p>${i === 0 && as[0] ? `<figure><button data-a="${esc(as[0].id)}"><img src="${url(as[0].img)}" alt="${esc(as[0].t)}" loading="lazy"></button><figcaption>${esc(as[0].t)}${as[0].u ? ' ' + ref({ t: as[0].t + ' · ' + (as[0].credit || ''), u: as[0].u }) : ''}</figcaption></figure>` : ''}`).join('')}${pais.length ? `<p>${id && sex[id] === 'm' ? 'Filha' : sex[id] === 'f' || P(id).s === 'f' ? 'Filho' : 'Filiação:'} ${sex[id] || P(id).s ? 'de ' : ''}${pais.map(L).join(' e ')}${p.h ? ' (hipótese a confirmar)' : ''}.</p>` : ''}</section>`; }).join('') + (notes.length ? `<hr class="rule"><h2>Fontes</h2><ol>${notes.map((n, i) => `<li id="n${i}">${n.u ? `<a href="${url(n.u)}" target="_blank" rel="noopener">${esc(n.t)}</a>` : esc(n.t)}</li>`).join('')}</ol>` : '');
  $('#marks').innerHTML = ch.map((id, n) => `<button data-c="${n}" title="${esc(pn(id))}" aria-label="${esc(pn(id))}"></button>`).join(''); marks();
}
const marks = () => { const b = $$('#marks button'); let k = 0; b.forEach((_, i) => { if ($('#c' + i)?.getBoundingClientRect().top < innerHeight * .5) k = i; }); b.forEach((x, i) => x.classList.toggle('on', i === k)); };
$('#v-summary').addEventListener('scroll', marks, { passive: true });

/* ───────── navegação ───────── */
let view = 'tree'; const NAV = { tree: 'Árvore', artifacts: 'Documentos', timeline: 'Linha do tempo', places: 'Lugares', summary: 'Resumo' };
const zp = `<div class="pill" id="zoom"><button data-z="-1" aria-label="Diminuir zoom">${ic('minus')}</button><span id="zv">100%</span><button data-z="1" aria-label="Aumentar zoom">${ic('plus')}</button></div>`, fp = `<div class="pill round"><button data-fit aria-label="Ajustar à tela">${ic('full')}</button></div>`;
function tools() {
  const t = $('#tools');
  t.innerHTML = view === 'tree' ? (cells.length ? `<div class="pill" id="genb"><button>${ic('layers')}<span>${maxG + 1} gerações</span>${ic('down')}</button></div><div class="pill" id="modeb"><button>${ic('fan')}<span>${MODES[mode][0]}</span>${ic('down')}</button></div>${zp}${fp}` : '') : view === 'places' ? `<div class="pill" id="erab"><button>${ic('cal')}<span>${era ? 'Século ' + rom(era) : 'Todos os anos'}</span>${ic('down')}</button></div>${zp}${fp}` : view === 'summary' ? `<div class="pill" id="dlb"><button>${ic('dl')}Baixar${ic('down')}</button></div>` : zp;
  if (view === 'artifacts') $('#zv').textContent = Math.round(galZ * 100) + '%'; if (view === 'timeline') $('#zv').textContent = Math.round(tlZ * 100) + '%';
}
const rom = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'][n]; let tlZ = 1;
function render() {
  $('#bname').textContent = DB.name; document.title = DB.name; document.body.dataset.view = view; $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + view)); $('#nav').innerHTML = Object.entries(NAV).map(([k, n]) => `<button class="${k === view ? 'on' : ''}" data-v="${k}" ${k === view ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  const S = { artifacts: [['g', 'Galeria'], ['i', 'Índice']], timeline: [['s', 'Histórias'], ['e', 'Todos os eventos']] }[view]; $('#sub').hidden = !S; if (S) $('#sub').innerHTML = S.map(([k, n]) => `<button class="${sub[view] === k ? 'on' : ''}" data-sub="${k}">${n}</button>`).join('');
  cnt = plCount(); $('#v-tree .empty')?.remove(); tools(); if (view === 'tree' && !cells.length) $('#v-tree').insertAdjacentHTML('beforeend', `<div class="empty" style="position:absolute;inset:0;margin:26vh auto"><h2>Comece por você</h2><p>Adicione a primeira pessoa, depois pai, mãe e avós. Se já tem uma árvore em outro site, importe o arquivo GEDCOM.</p><button class="btn k" data-new="person">${ic('plus')}Adicionar pessoa</button> <button class="btn" data-import>${ic('up')}Importar</button></div>`);
  ({ artifacts: drawGal, timeline: drawTl, summary: drawSum })[view]?.(); if (view === 'places' && !mapReady) { mapReady = true; fitMap(); } paint();
}
function go(v) { if (v === view && v === 'tree') return fitFan(true); view = v; closePanel(); $('#tip').hidden = true; history.replaceState(null, '', '#' + v); render(); }
function reset() { maxG = 0; focus = null; mapReady = false; era = null; closePanel(); index(); render(); fitFan(); }
function menu(at, items) {
  $('.menu')?.remove(); const m = document.createElement('div'); m.className = 'menu'; m.innerHTML = items.map((i, k) => i ? `<button data-k="${k}" class="${i[3] ? 'on' : ''}">${i[2] ? ic(i[2]) : ''}${esc(i[0])}</button>` : '<hr>').join(''); document.body.append(m); const r = at.getBoundingClientRect(), up = r.top > innerHeight / 2; m.style.left = clamp(r.left, 8, innerWidth - m.offsetWidth - 8) + 'px'; m.style[up ? 'bottom' : 'top'] = (up ? innerHeight - r.top : r.bottom) + 8 + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (b) { m.remove(); items[b.dataset.k][1](); } }; setTimeout(() => addEventListener('pointerdown', function f(e) { if (!m.contains(e.target)) m.remove(); if (!m.isConnected) removeEventListener('pointerdown', f, true); }, true)); m.querySelector('button').focus({ preventScroll: true });
}
const down = (t, n, m) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: m })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const baixar = () => down(JSON.stringify(DB), norm(DB.name).replace(/\W+/g, '-') + '.json', 'application/json');
const brandMenu = b => menu(b, [['Minha família', () => abrir('minha'), 'user', KEY === 'minha'], ['Exemplo: Dom Pedro II', () => abrir('exemplo'), 'tree', KEY === 'exemplo'], null, ['Renomear', () => { const n = prompt('Nome da árvore', DB.name); if (n?.trim()) { DB.name = n.trim(); commit(); } }, 'pen'], ['Importar GEDCOM ou cópia', () => $('#file').click(), 'up'], ['Baixar cópia', baixar, 'dl'], ...(KEY === 'exemplo' ? [['Restaurar o exemplo', async () => { await kv('readwrite', s => s.delete('exemplo')); abrir('exemplo'); }, 'out']] : [])]);
const addMenu = b => menu(b, [['Pessoa', () => editP(), 'user'], ['Documento', () => newArt(), 'doc'], ['Evento', () => newEv(), 'cal']]);

document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-close]'); if (!b) return; const d = b.dataset;
  if (d.p) { closeV(); $('#cmd').hidden = true; openP(d.p); } else if (d.a) openA(d.a); else if (d.v) go(d.v); else if ('close' in d) closePanel(); else if (d.tab) openP(d.id, d.tab); else if (d.edit) editP(d.edit);
  else if (d.new) ({ person: () => editP(null, d.as, d.for), art: () => newArt(d.for), event: () => newEv(d.for) })[d.new](); else if ('import' in d) $('#file').click(); else if (d.sub) { sub[view] = d.sub; $('#v-' + view).scrollTop = 0; render(); }
  else if (d.show) { const c = byId[d.show]?.[0]; closePanel(); if (!c) { DB.root = d.show; maxG = 0; commit(); view = 'tree'; render(); return fitFan(); } if (view !== 'tree') { view = 'tree'; render(); } showIn(c); }
  else if (d.pm) menu(b, [['Centralizar a árvore aqui', () => { DB.root = d.pm; maxG = 0; commit(); view = 'tree'; closePanel(); render(); fitFan(); }, 'target'], ['Remover pessoa', () => { if (!confirm(`Remover ${pn(d.pm)} da árvore?`)) return; delete DB.people[d.pm]; for (const p of Object.values(DB.people)) { if (p.f === d.pm) delete p.f; if (p.m === d.pm) delete p.m; if (p.sp) p.sp = p.sp.filter(s => s.o !== d.pm); } DB.events = DB.events.filter(x => x.p !== d.pm); DB.arts.forEach(a => a.people = a.people.filter(x => x !== d.pm)); if (DB.root === d.pm) DB.root = Object.keys(DB.people)[0] || null; maxG = 0; closePanel(); commit(); fitFan(); }, 'trash']]);
  else if (d.delev) { const x = DB.events.find(x => x.id === d.delev); DB.events = DB.events.filter(y => y !== x); commit(); openP(x.p); } else if (d.note) $('#n' + d.note).scrollIntoView({ behavior: 'smooth', block: 'center' }); else if (d.c) $('#c' + d.c).scrollIntoView({ behavior: 'smooth' });
  else if (d.z) { const k = +d.z > 0 ? 1.5 : 1 / 1.5; if (view === 'tree') zFan(W / 2, H / 2, k); else if (view === 'places') zMap(MW / 2, MH / 2, k); else if (view === 'artifacts') { galZ = clamp(galZ * (+d.z > 0 ? 1.25 : .8), .5, 3); render(); } else { tlZ = clamp(tlZ + d.z * .1, .6, 1.6); $('#tlin').style.setProperty('--z', tlZ); tools(); } } else if ('fit' in d) view === 'tree' ? fitFan(true) : fitMap(true);
  else { const q = b.parentElement.id; if (q === 'brand') brandMenu(b); else if (q === 'add') addMenu(b); else if (q === 'search') cmd(); else if (q === 'genb') menu(b, [...Array(depth + 1).keys()].filter(g => g > 0).map(g => [`${g + 1} gerações`, () => { maxG = g; tools(); fitFan(true); }, 0, g === maxG]).reverse()); else if (q === 'modeb') menu(b, Object.entries(MODES).map(([k, m]) => [m[0], () => { mode = k; const g = maxG; layoutTree(); maxG = g; tools(); fitFan(); }, 0, k === mode])); else if (q === 'erab') { const c = [...new Set(ev.map(x => yr(x.d)).filter(Boolean).map(y => Math.floor((y - 1) / 100) + 1))].sort((a, b) => a - b); menu(b, [['Todos os anos', () => { era = null; render(); }, 0, !era], ...c.map(s => ['Século ' + rom(s), () => { era = s; render(); fitMap(true); }, 0, era === s])]); } else if (q === 'dlb') menu(b, [['Imprimir ou salvar em PDF', () => print(), 'doc'], ['Cópia dos dados (JSON)', baixar, 'dl']]); }
});
function cmd() {
  const c = $('#cmd'); c.hidden = false; c.innerHTML = '<div><input placeholder="Pessoa, documento ou lugar" aria-label="Buscar"><div id="cmdr"></div></div>'; const i = c.querySelector('input'); let k = 0;
  const run = () => { const q = norm(i.value).split(/\s+/), ok = t => { t = norm(t); return q.every(w => t.includes(w)); }; const gen = p => byId[p.id]?.[0]?.g ?? 99; k = 0; const r = [...Object.values(DB.people).filter(p => ok(p.n)).sort((a, b) => gen(a) - gen(b)).slice(0, 14).map(p => `<button class="row" data-p="${esc(p.id)}">${av(p.id, 's')}<span><b>${esc(p.n)}</b><small>${esc([rel(p.id), life(p)].filter(Boolean).join(' · '))}</small></span></button>`), ...(i.value ? DB.arts.filter(a => a.k !== 'Retrato' && ok(a.t)).slice(0, 6).map(a => `<button class="row" data-a="${esc(a.id)}">${ic('doc')}<span><b>${esc(a.t)}</b><small>${esc(fd(a.d))}</small></span></button>`) : []), ...(i.value ? Object.entries(DB.places).filter(([id, p]) => cnt[id] && ok(p.n)).slice(0, 6).map(([id, p]) => `<button class="row" data-pl="${esc(id)}">${ic('target')}<span><b>${esc(p.n)}</b><small>${esc(p.c || '')}</small></span></button>`) : [])]; $('#cmdr').innerHTML = r.join('') || '<p class="src">Nada encontrado.</p>'; mark(); };
  const mark = () => $$('#cmdr .row').forEach((r, j) => { r.classList.toggle('on', j === k); if (j === k) r.scrollIntoView({ block: 'nearest' }); });
  i.oninput = run; i.onkeydown = e => { const n = $$('#cmdr .row').length; if (e.key === 'ArrowDown') { k = Math.min(k + 1, n - 1); mark(); e.preventDefault(); } if (e.key === 'ArrowUp') { k = Math.max(k - 1, 0); mark(); e.preventDefault(); } if (e.key === 'Enter') $$('#cmdr .row')[k]?.click(); };
  c.onclick = e => { const r = e.target.closest('.row'); if (r || e.target === c) c.hidden = true; if (r?.dataset.pl) { const id = r.dataset.pl, p = DB.places[id]; era = null; go('places'); const q = proj(p.lon, p.lat), s = 300; fly(mc, { s, x: MW / 2 - q[0] * s - 200, y: MH / 2 - q[1] * s }, 900); openPlace(id); } }; run(); i.focus();
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmd(); } else if (e.key === 'Escape') { if ($('.menu')) $('.menu').remove(); else if (!$('#cmd').hidden) $('#cmd').hidden = true; else if ($('#viewer').classList.contains('on')) closeV(); else closePanel(); } else if ($('#viewer').classList.contains('on') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'ArrowRight') $('#viewer').nav(1); if (e.key === 'ArrowLeft') $('#viewer').nav(-1); } });
let rz; addEventListener('resize', () => { paint(); clearTimeout(rz); rz = setTimeout(() => { if (view === 'tree' && !focus) fitFan(); if ($('#viewer').classList.contains('on')) viewer(); }, 150); });

/* ───────── importação ───────── */
function gedcom(txt) {
  const root = { ch: [] }, st = [root]; for (const ln of txt.split(/\r\n?|\n/)) { const m = /^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?: (.*))?$/.exec(ln); if (!m) continue; const n = { l: +m[1], id: m[2], t: m[3], v: m[4] || '', ch: [] }; st.length = Math.min(st.length, n.l + 1); (st[n.l] || root).ch.push(n); st[n.l + 1] = n; }
  const g = (n, t) => n?.ch.find(c => c.t === t), full = n => n.v + n.ch.map(c => c.t === 'CONT' ? '\n' + c.v : c.t === 'CONC' ? c.v : '').join(''), D = vazio(), old = DB; DB = D; const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const date = n => { const v = (g(n, 'DATE')?.v || '').toUpperCase().replace(/@#[^@]*@\s*/, ''), m = /(?:(\d{1,2})\s+)?(?:([A-Z]{3})\s+)?(\d{3,4})/.exec(v); if (!m) return undefined; const y = m[3].padStart(4, '0'), k = M.indexOf(m[2]) + 1; return (/ABT|CAL|EST|BEF|AFT|BET|FROM/.test(v) ? '~' : '') + y + (k ? '-' + String(k).padStart(2, '0') + (m[1] ? '-' + m[1].padStart(2, '0') : '') : ''); }, pl = n => place(g(n, 'PLAC')?.v.replace(/^[\s,]+/, '')), notes = Object.fromEntries(root.ch.filter(n => n.t === 'NOTE' && n.id).map(n => [n.id, full(n)]));
  const E = { BAPM: 'Batismo', CHR: 'Batismo', BURI: 'Sepultamento', IMMI: 'Imigração', EMIG: 'Emigração', NATU: 'Naturalização', RESI: 'Residência', OCCU: 'Profissão', CENS: 'Censo', EDUC: 'Estudos', GRAD: 'Formatura', EVEN: 'Evento' };
  for (const n of root.ch) if (n.t === 'INDI' && n.id) { const b = g(n, 'BIRT'), x = g(n, 'DEAT'), s = g(n, 'SEX')?.v, nt = n.ch.filter(c => c.t === 'NOTE').map(c => notes[c.v] || full(c)).join('\n\n'); D.people[n.id] = { n: (g(n, 'NAME')?.v || 'Sem nome').replace(/\//g, ' ').replace(/\s+/g, ' ').trim() || 'Sem nome', s: s === 'M' ? 'f' : s === 'F' ? 'm' : undefined, b: date(b), bp: b && pl(b), x: date(x), xp: x && pl(x), bio: nt || undefined, sp: [] }; for (const c of n.ch) if (E[c.t]) D.events.push({ id: uid('e'), p: n.id, t: E[c.t] + (c.v && c.v !== 'Y' ? ': ' + c.v : g(c, 'TYPE') ? ': ' + g(c, 'TYPE').v : ''), d: date(c), pl: pl(c), desc: g(c, 'NOTE') ? full(g(c, 'NOTE')) : undefined }); }
  for (const n of root.ch) if (n.t === 'FAM') { const h = g(n, 'HUSB')?.v, w = g(n, 'WIFE')?.v, m = g(n, 'MARR'); for (const c of n.ch) if (c.t === 'CHIL' && D.people[c.v]) { const k = D.people[c.v]; if (D.people[h] && !k.f) k.f = h; if (D.people[w] && !k.m) k.m = w; } if (D.people[h] && D.people[w]) { const s = { d: date(m), pl: m && pl(m) }; D.people[h].sp.push({ o: w, ...s }); D.people[w].sp.push({ o: h, ...s }); } }
  DB = old; const memo = {}, dep = (i, seen = new Set()) => { if (!D.people[i] || seen.has(i)) return 0; if (memo[i]) return memo[i]; seen.add(i); const v = 1 + Math.max(dep(D.people[i].f, seen), dep(D.people[i].m, seen)); seen.delete(i); return memo[i] = v; }; D.root = Object.keys(D.people).sort((a, b) => dep(b) - dep(a))[0] || null; return D;
}
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; try {
    const buf = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); } const d = /^\s*\{/.test(t) ? JSON.parse(t) : gedcom(t); if (!d.people || !Object.keys(d.people).length) throw 0; const mine = await kv('readonly', s => s.get('minha')).catch(() => null);
    if (mine && Object.keys(mine.people).length && !confirm(`Isto substitui "${mine.name}" (${Object.keys(mine.people).length} pessoas) neste navegador. Continuar?`)) return; view = 'tree'; carregar(d); toast(`${num(Object.keys(d.people).length)} pessoas importadas. Para mudar o centro, abra a pessoa e use os três pontos.`);
  } catch { toast('Não consegui ler o arquivo. Use GEDCOM (.ged) ou uma cópia baixada daqui (.json).'); }
};

/* ───────── início ───────── */
$('#brand button').insertAdjacentHTML('beforeend', ic('down')); $('#search button').innerHTML = `${ic('search')}<span>Buscar</span><kbd>Ctrl K</kbd>`; $('#add button').innerHTML = ic('plus');
if (NAV[location.hash.slice(1)]) view = location.hash.slice(1);
let ini = window.FAMILIA ? 'minha' : 'exemplo'; 
abrir(ini); document.fonts?.ready.then(paint);
