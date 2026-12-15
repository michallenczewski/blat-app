// Blat — płótno tablicy. Jeden plik, bez frameworka i bez budowania, jak Gapa.
// Model: board = { v, name, items:[...], view:{x,y,z} }; element: { id, type:'image'|'note'|'frame'|'drawing'|'arrow'|'shape', x,y,w,h, … }.
// Nazwy typów są te same co w webowym Blacie (obraz, notatka, ramka, rysunek), żeby kiedyś wymiana była prosta.
'use strict';
const $ = s => document.querySelector(s);
const isMac = api.platform === 'darwin';
const MOD = isMac ? '⌘' : 'Ctrl+';
const SHIFT = isMac ? '⇧' : 'Shift';
const errors = [];
addEventListener('error', e => errors.push(String(e.message || e)));
addEventListener('unhandledrejection', e => errors.push(String(e.reason && e.reason.message || e.reason)));

/* ---------- ikony (cienka linia, jak w Gapie) ---------- */
const svg = (d, s = 15) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const IC = {
  side: svg('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11"/>', 16),
  select: svg('<path d="M4 2.5 12 8l-3.6.9L10.5 13l-1.6.8-2.1-4.1L4 12.5z"/>'),
  note: svg('<path d="M3 3h10v6.5L9.5 13H3z"/><path d="M13 9.5H9.5V13"/>'),   // karteczka z zagiętym rogiem
  frame: svg('<rect x="2.5" y="3.5" width="11" height="9" rx="2"/><path d="M5 6.5h3"/>'),
  gum: svg('<path d="M6.2 13.5h7.3M2.9 9.8l6.6-6.6a1.5 1.5 0 0 1 2.1 0l1.8 1.8a1.5 1.5 0 0 1 0 2.1L7.8 13.5H6.2L2.9 10.2a.3.3 0 0 1 0-.4z"/><path d="M5.6 7.1l4.3 4.3"/>'),
  pen: svg('<path d="M3 13l.9-3.2 7-7a1.6 1.6 0 0 1 2.3 2.3l-7 7z"/><path d="M9.6 4.1l2.3 2.3"/>'),
  // kształty: kwadracik i strzałka; w pasku rodzaje: strzałka, linia, prostokąt, elipsa
  shape: svg('<rect x="2.5" y="8.5" width="5" height="5" rx="1"/><path d="M7 9l6-6M9 3h4v4"/>'),
  k_arrow: svg('<path d="M3.5 12.5l9-9M7.5 3.5h5v5"/>'),
  k_line: svg('<path d="M3.5 12.5l9-9"/>'),
  k_rect: svg('<rect x="2.5" y="3.5" width="11" height="9" rx="1"/>'),
  k_ellipse: svg('<ellipse cx="8" cy="8" rx="5.5" ry="4.5"/>'),
  // porządkowanie: dwa paski jeden pod drugim (w 15 px musi być bardzo proste)
  arrange: svg('<rect x="2.5" y="3.5" width="11" height="3.5" rx="1"/><rect x="2.5" y="9" width="11" height="3.5" rx="1"/>'),
  // przypinka: klasyczna pinezka przechylona o 45° (wybór Michała 25.11.2026); przypięta ma pełną główkę
  pin: svg('<g transform="rotate(45 8 8)"><path d="M5.5 2.5h5l-.8 4.5h-3.4z"/><path d="M6.3 7h3.4l1.8 2.5h-7zM8 9.5v4.5"/></g>'),
  pinOn: svg('<g transform="rotate(45 8 8)"><path d="M5.5 2.5h5l-.8 4.5h-3.4z" fill="currentColor"/><path d="M6.3 7h3.4l1.8 2.5h-7zM8 9.5v4.5"/></g>'),
  plus: svg('<path d="M8 3v10M3 8h10"/>', 13),
  // pasek wyrównywania: linia, do której równamy, i dwa klocki
  al_left: svg('<path d="M2.5 2.5v11"/><rect x="5" y="4" width="8" height="3" rx=".8"/><rect x="5" y="9" width="4.5" height="3" rx=".8"/>'),
  al_cx: svg('<path d="M8 2.5v11"/><rect x="3.5" y="4" width="9" height="3" rx=".8"/><rect x="5.5" y="9" width="5" height="3" rx=".8"/>'),
  al_right: svg('<path d="M13.5 2.5v11"/><rect x="3" y="4" width="8" height="3" rx=".8"/><rect x="6.5" y="9" width="4.5" height="3" rx=".8"/>'),
  al_top: svg('<path d="M2.5 2.5h11"/><rect x="4" y="5" width="3" height="8" rx=".8"/><rect x="9" y="5" width="3" height="4.5" rx=".8"/>'),
  al_cy: svg('<path d="M2.5 8h11"/><rect x="4" y="3.5" width="3" height="9" rx=".8"/><rect x="9" y="5.5" width="3" height="5" rx=".8"/>'),
  al_bottom: svg('<path d="M2.5 13.5h11"/><rect x="4" y="3" width="3" height="8" rx=".8"/><rect x="9" y="6.5" width="3" height="4.5" rx=".8"/>'),
  al_dx: svg('<path d="M2.5 2.5v11M13.5 2.5v11"/><rect x="6" y="4.5" width="4" height="7" rx=".8"/>'),
  al_dy: svg('<path d="M2.5 2.5h11M2.5 13.5h11"/><rect x="4.5" y="6" width="7" height="4" rx=".8"/>'),
  ui: svg('<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 6.2h12"/>'),
  fs: svg('<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>') + svg('<path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5"/>'),
  wmin: svg('<path d="M3.5 8.5h9"/>'),
  wmax: svg('<rect x="3.5" y="3.5" width="9" height="9" rx="1"/>'),
  wrest: svg('<rect x="3.5" y="5.5" width="7" height="7" rx="1"/><path d="M5.5 5.5v-1a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1"/>'),
  wclose: svg('<path d="M4 4l8 8M12 4l-8 8"/>'),
  set: svg('<path d="M2.5 5.5h11M2.5 10.5h11"/><circle cx="6" cy="5.5" r="1.8" fill="var(--bg)"/><circle cx="10.5" cy="10.5" r="1.8" fill="var(--bg)"/>'),
};

/* ---------- stan ---------- */
let board = null;            // otwarta tablica
let sel = new Set();         // id zaznaczonych elementów
let tool = 'select';
const els = new Map();       // id -> element DOM
const undoStack = [], redoStack = [];
let saveT = 0, dirty = false;
const main = $('#main'), world = $('#world');
const DPR = () => window.devicePixelRatio || 1;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* ---------- drobiazgi ---------- */
let tipT = 0;
function tip(text) { const t = $('#tip'); t.textContent = text; t.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => t.classList.remove('on'), 2200); }
const bbox = list => { let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; for (const i of list) { x1 = Math.min(x1, i.x); y1 = Math.min(y1, i.y); x2 = Math.max(x2, i.x + i.w); y2 = Math.max(y2, i.y + i.h); } return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; };
const byId = id => board.items.find(i => i.id === id);
const selItems = () => board.items.filter(i => sel.has(i.id));
const inside = (a, f) => { const cx = a.x + a.w / 2, cy = a.y + a.h / 2; return a !== f && cx > f.x && cx < f.x + f.w && cy > f.y && cy < f.y + f.h; };
// zaznaczenie razem z zawartością zaznaczonych ramek
function movingSet() {
  const m = new Set(sel); for (const id of sel) { const f = byId(id); if (f && f.type === 'frame') for (const o of board.items) if (o.type !== 'frame' && inside(o, f)) m.add(o.id); }
  for (const o of board.items) if (isMark(o) && o.parent && m.has(o.parent)) m.add(o.id);   // kreski mazaka i kształty jadą ze swoim obrazem
  return m;
}
// do kopii i wycięcia: także strzałki, których wszystkie przyczepione końce są w zbiorze (przy przesuwaniu ich nie dokładamy —
// przyczepiony koniec idzie za elementem sam, a wolny zostaje na miejscu)
function withArrows(m) {
  for (const o of board.items) if (o.type === 'arrow' && (o.a || o.b) && (!o.a || m.has(o.a.id)) && (!o.b || m.has(o.b.id))) m.add(o.id);
  return m;
}
/* ---------- mazak ---------- */
// Kreska to element „drawing”: punkty względem (x, y) w rozmiarze bazowym bw × bh, grubość sw, kolor c,
// parent = id obrazu, na którym ją narysowano (przesuwa się, skaluje i znika razem z nim).
const PEN = '#E5484D';
// kolory mazaka (ostatni to półprzezroczysty zakreślacz) i grubości w px na ekranie
const PENS = [['#E5484D', 'Czerwony'], ['#1a1a19', 'Czarny'], ['#2F5BEA', 'Niebieski'], ['#30A46C', 'Zielony'], ['#FFD21F', 'Zakreślacz', true]];
const SIZES = [[2, 'Cienki'], [4, 'Średni'], [8, 'Gruby']];
let penSt = { c: 0, w: 1, pv: 2 }, gum = false;
// zapamiętany mazak: do wersji 0.4.1 zakreślacz był czwarty (c: 3); od dojścia zielonego (pv: 2) jest piąty
function penMigrate(o) { o = { ...o }; if (o.pv !== 2) { if (o.c >= 3) o.c++; o.pv = 2; } if (!(o.c >= 0 && o.c < PENS.length)) o.c = 0; return o; }
try { Object.assign(penSt, penMigrate({ ...penSt, ...JSON.parse(localStorage.getItem('blatPen') || '{}') })); } catch (e) {}
const penPx = (c, w) => SIZES[w][0] * (PENS[c][2] ? 2.2 : 1);
// zaznaczone kreski, kształty i strzałki — pasek kolorów i grubości zmienia je wszystkie
function softSel() { return board ? selItems().filter(isSoft) : []; }
// zmiana koloru/grubości: na zaznaczonych kreskach, kształtach i strzałkach albo jako ustawienie mazaka (kształtów)
function setPen(o) {
  const ds = softSel();
  if (ds.length && tool !== 'pen' && tool !== 'shape') {
    snapshot();
    for (const d of ds) {
      if (d.type !== 'drawing') { if (o.c != null && !PENS[o.c][2]) d.c = PENS[o.c][0]; if (o.w != null) d.sw = SHAPE_W[o.w]; continue; }   // kształt nie bywa zakreślaczem
      const ci = o.c != null ? o.c : Math.max(0, PENS.findIndex(p => p[0] === d.c)), cur = d.w / d.bw;
      const wi = o.w != null ? o.w : SIZES.reduce((b, s, i) => Math.abs(s[0] * (d.hl ? 2.2 : 1) - d.sw * cur * board.view.z) < Math.abs(SIZES[b][0] * (d.hl ? 2.2 : 1) - d.sw * cur * board.view.z) ? i : b, 0);
      d.c = PENS[ci][0]; d.hl = !!PENS[ci][2]; d.sw = penPx(ci, wi) / (board.view.z * cur);
    }
    drawAll(); changed(); return;
  }
  const st = tool === 'shape' ? shapeSt : penSt;
  if (o.c != null && !(st === shapeSt && PENS[o.c][2])) st.c = o.c; if (o.w != null) st.w = o.w; if (o.k != null && st === shapeSt) st.k = o.k;
  gum = false; try { localStorage.setItem('blatPen', JSON.stringify(penSt)); localStorage.setItem('blatShape', JSON.stringify(shapeSt)); } catch (e) {}
  renderPenOpts();
}
function setGum(v) { if (v && tool !== 'pen') setTool('pen'); if (v && !gum) tip(_t('Gumka: przeciągnij po kreskach · M wraca do mazaka')); gum = !!v; renderPenOpts(); }
// gumka usuwa całe kreski, których dotknie (promień ~10 px na ekranie)
function eraseAt(x, y, noSnap) {
  const r = 10 / board.view.z, hit = [];
  for (const d of board.items) {
    if (d.type !== 'drawing') continue;
    const k = d.w / d.bw, half = d.sw * k / 2;
    if (x < d.x - r || x > d.x + d.w + r || y < d.y - r || y > d.y + d.h + r) continue;
    for (let i = 1; i < d.pts.length; i++) {
      const ax = d.x + d.pts[i - 1][0] * k, ay = d.y + d.pts[i - 1][1] * k, bx = d.x + d.pts[i][0] * k, by = d.y + d.pts[i][1] * k;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
      if (Math.hypot(ax + t * dx - x, ay + t * dy - y) <= r + half) { hit.push(d.id); break; }
    }
  }
  if (!hit.length) return false;
  if (!noSnap) snapshot();
  const h = new Set(hit); board.items = board.items.filter(i => !h.has(i.id)); for (const id of h) sel.delete(id);
  drawAll(); changed(); return true;
}
let penOptsKey = '';
function renderPenOpts() {
  const box = $('#penopts'); if (!box) return;
  // mazak: gumka, kolory, grubości; kształty: rodzaj, kolory bez zakreślacza, grubości; zaznaczone rysunki: kolory i grubości
  const mode = tool === 'pen' || tool === 'shape' ? tool : '', ds = mode ? [] : softSel(), show = !!mode || ds.length > 0;
  const hlOk = mode === 'pen' || ds.some(d => d.type === 'drawing');
  const cur = ds.length ? { c: PENS.findIndex(p => p[0] === ds[0].c), w: ds.every(d => d.type !== 'drawing' && d.sw === ds[0].sw) ? SHAPE_W.indexOf(ds[0].sw) : -1, k: -1 } : mode === 'shape' ? shapeSt : penSt;
  const key = [show, mode, cur.c, cur.w, cur.k, gum, ds.length > 0, hlOk, _lang].join();
  main.classList.toggle('gum', tool === 'pen' && gum);
  if (key === penOptsKey) return; penOptsKey = key;
  box.classList.toggle('on', show);
  box.innerHTML = (mode === 'pen' ? '<button class="ib gm' + (gum ? ' wybr' : '') + '" title="' + _t('Gumka') + ' (E)">' + IC.gum + '</button><span class="sp"></span>' : '')
    + (mode === 'shape' ? KINDS.map(([k, n], i) => '<button class="ib kd' + (cur.k === i ? ' wybr' : '') + '" data-s="' + i + '" title="' + _t(n) + '">' + IC['k_' + k] + '</button>').join('') + '<span class="sp"></span>' : '')
    + PENS.map(([c, n, hl], i) => hl && !hlOk ? '' : '<button class="ib k' + (cur.c === i && !gum ? ' wybr' : '') + '" data-k="' + i + '" title="' + _t(n) + '"><span class="dot" style="background:' + c + (hl ? ';opacity:.75' : '') + '"></span></button>').join('')
    + '<span class="sp"></span>'
    + SIZES.map(([w, n], i) => '<button class="ib g' + (cur.w === i && !gum ? ' wybr' : '') + '" data-g="' + i + '" title="' + _t(n) + '"><svg width="16" height="16" aria-hidden="true"><line x1="3.5" y1="12.5" x2="12.5" y2="3.5" stroke="currentColor" stroke-linecap="round" stroke-width="' + [1.4, 2.6, 4.4][i] + '"/></svg></button>').join('');
  const g = box.querySelector('.gm'); if (g) g.onclick = () => setGum(!gum);
  box.querySelectorAll('.k').forEach(b => b.onclick = () => setPen({ c: +b.dataset.k }));
  box.querySelectorAll('.g').forEach(b => b.onclick = () => setPen({ w: +b.dataset.g }));
  box.querySelectorAll('.kd').forEach(b => b.onclick = () => setPen({ k: +b.dataset.s }));
}
const kidsOf = id => board.items.filter(o => isMark(o) && o.parent === id);
// punkty, po których poznajemy obraz pod kreską albo kształtem
const markPts = o => o.type === 'drawing' ? o.pts.map(([px, py]) => [o.x + px * (o.w / o.bw), o.y + py * (o.w / o.bw)])
  : [[o.x, o.y], [o.x + o.w, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h], [o.x + o.w / 2, o.y + o.h / 2]];
function imageUnder(ptsAbs) {
  // od wierzchu: wyższe z, a przy równym z później dodany (tak samo jak na ekranie)
  const imgs = board.items.map((o, n) => [o, n]).filter(([o]) => o.type === 'image').sort((a, b) => ((b[0].z || 0) - (a[0].z || 0)) || (b[1] - a[1])).map(([o]) => o);
  for (const im of imgs) { const n = ptsAbs.filter(([x, y]) => x >= im.x && x <= im.x + im.w && y >= im.y && y <= im.y + im.h).length; if (n >= ptsAbs.length * 0.6) return im.id; }
  return null;
}
function penPath(pts) {
  if (pts.length < 2) return '';
  let d = 'M' + pts[0][0] + ' ' + pts[0][1];
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += 'Q' + pts[i][0] + ' ' + pts[i][1] + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1); }
  const l = pts[pts.length - 1]; return d + 'L' + l[0] + ' ' + l[1];
}
function makeDrawing(ptsAbs, sw, c, hl) {
  if (ptsAbs.length < 2) return null;
  snapshot();
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of ptsAbs) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  const x = x1 - sw, y = y1 - sw, w = Math.max(1, x2 - x1 + 2 * sw), h = Math.max(1, y2 - y1 + 2 * sw);
  const pts = ptsAbs.map(([px, py]) => [Math.round((px - x) * 10) / 10, Math.round((py - y) * 10) / 10]);
  const top = Math.max(0, ...board.items.map(i => i.z || 0));
  const d = { id: uid(), type: 'drawing', x, y, w, h, bw: w, bh: h, pts, sw, c: c || PEN, parent: imageUnder(ptsAbs), z: top + 1 };
  if (hl) d.hl = true;
  board.items.push(d); drawAll(); changed(); return d.id;
}
// kreski przesunięte bez swojego obrazu szukają obrazu pod sobą
function reparent(ids) {
  for (const id of ids) { const o = byId(id); if (o && isMark(o) && !ids.has(o.parent)) o.parent = imageUnder(markPts(o)); }
}
// obraz zmienił miejsce lub rozmiar: jego kreski i kształty idą za nim (o = stare położenie obrazu)
function followParent(im, o) {
  const k = o.w ? im.w / o.w : 1;
  for (const c of kidsOf(im.id)) { c.x = im.x + (c.x - o.x) * k; c.y = im.y + (c.y - o.y) * k; c.w *= k; c.h *= k; if (c.type === 'shape') c.sw *= k; drawItem(c); }
}

/* ---------- kształty i strzałki ---------- */
// Strzałka i linia to element „arrow” (linia: head: false), prostokąt i elipsa — „shape” (kind: 'rect' | 'ellipse');
// nazwy jak w Blacie w przeglądarce. Strzałka trzyma końce w świecie (x1, y1, x2, y2), a x, y, w, h to prostokąt wokół nich
// (zaznaczanie ramką, dopasowanie widoku). Koniec przyczepiony (a, b = { id }) leży zawsze na środku boku elementu;
// bok wybieramy od nowa przy każdym ruchu tak, żeby droga była najkrótsza (wybór Michała 11.12.2026: tylko środki boków).
// Kształt to sam kontur w swoim prostokącie, grubość sw w jednostkach świata; narysowany na obrazie ma parent i jedzie z nim.
const KINDS = [['arrow', 'Strzałka'], ['line', 'Linia'], ['rect', 'Prostokąt'], ['ellipse', 'Elipsa']];
// grubości strzałek i kształtów w wymiarach blatu — te same bez względu na przybliżenie przy rysowaniu (Michał 14.12.2026)
const SHAPE_W = [3, 6, 12];
let shapeSt = { k: 0, c: 1, w: 1 };
try { Object.assign(shapeSt, JSON.parse(localStorage.getItem('blatShape') || '{}')); } catch (e) {}
if (!(shapeSt.c >= 0 && shapeSt.c < PENS.length) || PENS[shapeSt.c][2]) shapeSt.c = 1;
if (!(shapeSt.k >= 0 && shapeSt.k < KINDS.length)) shapeSt.k = 0;
if (!(shapeSt.w >= 0 && shapeSt.w < SIZES.length)) shapeSt.w = 1;
function isMark(o) { return o.type === 'drawing' || o.type === 'shape'; }   // rysunek na obrazie: jedzie za nim (parent)
function isSoft(o) { return isMark(o) || o.type === 'arrow'; }             // bez wyrównywania, przyciągania i liczenia w ramce
const ANCHOR = { image: 1, note: 1, frame: 1 };
// spis elementów po id i strzałek przyczepionych do każdego z nich; liczony od nowa, gdy zmieni się lista elementów
let idxOf = null, itemMap = new Map(), arrowIdx = new Map();
function indexArrows() {
  idxOf = board.items; itemMap = new Map(board.items.map(o => [o.id, o])); arrowIdx = new Map();
  for (const o of board.items) if (o.type === 'arrow') for (const e of [o.a, o.b]) if (e) { if (!arrowIdx.has(e.id)) arrowIdx.set(e.id, []); arrowIdx.get(e.id).push(o); }
}
const getItem = id => { if (idxOf !== board.items) indexArrows(); return itemMap.get(id) || byId(id); };
const sideMids = t => [[t.x + t.w / 2, t.y], [t.x + t.w, t.y + t.h / 2], [t.x + t.w / 2, t.y + t.h], [t.x, t.y + t.h / 2]];
const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const nearestMid = (t, p) => sideMids(t).reduce((b, m) => dist2(m, p) < dist2(b, p) ? m : b);
// przyczepione końce na środki boków dających najkrótszą drogę; wolne zostają; potem prostokąt wokół końców
function arrowGeom(o) {
  const A = o.a && getItem(o.a.id), B = o.b && getItem(o.b.id), N = (v, d) => Number.isFinite(v) ? v : d;
  // strzałki sprzed 0.5.1 miały grubość zależną od przybliżenia przy rysowaniu: dostają najbliższą z trzech (także dane bez grubości)
  if (!SHAPE_W.includes(o.sw)) o.sw = o.sw > 0 ? SHAPE_W.reduce((b, s) => Math.abs(Math.log(s / o.sw)) < Math.abs(Math.log(b / o.sw)) ? s : b) : SHAPE_W[1];
  let p = [N(o.x1, N(o.x, 0)), N(o.y1, N(o.y, 0))], q = [N(o.x2, p[0] + N(o.w, 0)), N(o.y2, p[1] + N(o.h, 0))];
  if (A && B) { let best = Infinity; for (const m of sideMids(A)) for (const n of sideMids(B)) { const d = dist2(m, n); if (d < best - 1e-6) { best = d; p = m; q = n; } } }
  else if (A) p = nearestMid(A, q); else if (B) q = nearestMid(B, p);
  o.x1 = p[0]; o.y1 = p[1]; o.x2 = q[0]; o.y2 = q[1];
  o.x = Math.min(p[0], q[0]); o.y = Math.min(p[1], q[1]); o.w = Math.max(1, Math.abs(q[0] - p[0])); o.h = Math.max(1, Math.abs(q[1] - p[1]));
}
// element, do którego przyczepi się koniec w punkcie p: obraz albo notatka pod kursorem (z zapasem 10 px na ekranie),
// ramka tylko przy swojej krawędzi; z kilku — ten na wierzchu
function anchorAt(p, ex) {
  const tol = 10 / board.view.z, ft = 14 / board.view.z; let best = null, bs = -Infinity;
  for (const o of board.items) {
    if (!ANCHOR[o.type] || (ex && ex.has(o.id))) continue;
    if (p.x < o.x - tol || p.x > o.x + o.w + tol || p.y < o.y - tol || p.y > o.y + o.h + tol) continue;
    if (o.type === 'frame' && Math.min(Math.abs(p.x - o.x), Math.abs(p.x - o.x - o.w), Math.abs(p.y - o.y), Math.abs(p.y - o.y - o.h)) > ft) continue;
    const s = o.type === 'frame' ? (o.z || 0) - 1e9 : rank.get(o.id) ?? 0;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// Shift: kierunek od punktu P co 45°
function snap45(P, w) {
  const a = Math.round(Math.atan2(w.y - P[1], w.x - P[0]) / (Math.PI / 4)) * (Math.PI / 4), c = Math.cos(a), s = Math.sin(a), L = (w.x - P[0]) * c + (w.y - P[1]) * s;
  return { x: P[0] + c * L, y: P[1] + s * L };
}
let snapHiId = null;
function snapHi(id) { if (snapHiId === id) return; const o = snapHiId && els.get(snapHiId); if (o) o.classList.remove('snapto'); snapHiId = id || null; const n = id && els.get(id); if (n) n.classList.add('snapto'); }
// strzałka przyczepiona do usuniętego elementu zostaje, a jej koniec staje tam, gdzie był
function detachGone(gone) { for (const o of board.items) if (o.type === 'arrow') for (const E of ['a', 'b']) if (o[E] && gone.has(o[E].id)) o[E] = null; }
function shiftItem(o, dx, dy) { o.x += dx; o.y += dy; if (o.type === 'arrow') { o.x1 += dx; o.y1 += dy; o.x2 += dx; o.y2 += dy; } }
// ścieżka strzałki we współrzędnych jej prostokąta; grot to dwie krótkie kreski przy końcu b
function arrowPath(it) {
  const x1 = it.x1 - it.x, y1 = it.y1 - it.y, x2 = it.x2 - it.x, y2 = it.y2 - it.y, f = v => Math.round(v * 100) / 100;
  let d = 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2);
  if (it.head !== false) {
    const L = Math.hypot(x2 - x1, y2 - y1), hl = Math.min(L * 0.45, 5 + it.sw * 2.6), an = Math.atan2(y2 - y1, x2 - x1);
    d += 'M' + f(x2 - hl * Math.cos(an - 0.5)) + ' ' + f(y2 - hl * Math.sin(an - 0.5)) + 'L' + f(x2) + ' ' + f(y2) + 'L' + f(x2 - hl * Math.cos(an + 0.5)) + ' ' + f(y2 - hl * Math.sin(an + 0.5));
  }
  return d;
}
const toWorld = (cx, cy) => { const r = main.getBoundingClientRect(), v = board.view; return { x: (cx - r.left - v.x) / v.z, y: (cy - r.top - v.y) / v.z }; };
const centerWorld = () => { const r = main.getBoundingClientRect(); return toWorld(r.left + r.width / 2, r.top + r.height / 2); };

/* ---------- motyw ---------- */
// motyw: jasny, ciemny albo jak w systemie (brak zapisu = jak w systemie); wybór w menu ustawień
const themeMode = () => { try { return localStorage.getItem('blatTheme') || 'system'; } catch (e) { return 'system'; } };
function setThemeMode(m) { try { if (m === 'system') localStorage.removeItem('blatTheme'); else localStorage.setItem('blatTheme', m); } catch (e) {} applyTheme(); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (themeMode() === 'system') applyTheme(); });
function applyTheme() {
  let t = themeMode();
  if (t === 'system') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  const cs = getComputedStyle(document.documentElement);
  // Windows: w trybie bez nawigacji przyciski okna leżą na płótnie, więc dostają jego kolor i niższy pasek
  const bareWin = isBare() && !isFs();
  if (api.chromeColors) api.chromeColors(cs.getPropertyValue(bareWin ? '--paper' : '--bg').trim(), cs.getPropertyValue('--text2').trim(), bareWin ? 32 : 52);
}

/* ---------- rysowanie elementów ---------- */
// widoczny obszar płótna (we współrzędnych świata) z zapasem pół ekranu z każdej strony; liczony raz na odświeżenie widoku
let viewRect = null;
function visRect() {
  if (viewRect) return viewRect;
  const v = board.view, w = main.clientWidth, h = main.clientHeight;
  return (viewRect = { x: (-v.x - w / 2) / v.z, y: (-v.y - h / 2) / v.z, w: 2 * w / v.z, h: 2 * h / v.z });
}
addEventListener('resize', () => { viewRect = null; if (typeof toolInd === 'function') toolInd(); });   // wskaźnik narzędzi, gdy w wąskim oknie część narzędzi znika
function imgSrc(it) {
  // na małym ekranowym rozmiarze wystarczy miniatura; pełny obraz dopiero po przybliżeniu (720 px fizycznych,
  // czyli na ekranie Retina już od 360 px) i tylko dla obrazów na ekranie albo tuż obok — reszta wraca do miniatury
  const px = Math.max(it.w, it.h) * board.view.z * DPR(), r = visRect();
  const seen = it.x < r.x + r.w && it.x + it.w > r.x && it.y < r.y + r.h && it.y + it.h > r.y;
  return api.imageUrl(board.name, px > 720 && seen && it.img.full ? it.img.full : it.img.thumb || it.img.full);
}
function drawItem(it) {
  let el = els.get(it.id);
  if (!el) {
    el = document.createElement('div'); el.className = 'it ' + it.type; el.dataset.id = it.id;
    if (it.type === 'image') { const im = document.createElement('img'); im.decoding = 'async'; im.draggable = false; im.addEventListener('error', () => { if (!im.dataset.err) im.dataset.err = 1; }); im.addEventListener('load', () => { delete im.dataset.err; }); el.appendChild(im); }
    if (it.type === 'frame') el.innerHTML = '<div class="fl"><b></b><span></span></div>';
    if (it.type === 'note') el.dataset.ph = _t('Pisz…');
    if (it.type === 'drawing') el.innerHTML = '<svg preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="hit"/><path class="ln"/></svg>';
    if (it.type === 'arrow') el.innerHTML = '<svg fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="hit"/><path class="ln"/></svg>';
    if (it.type === 'shape') { const t = it.kind === 'ellipse' ? 'ellipse' : 'rect'; el.innerHTML = '<svg fill="none" stroke-linejoin="round"><' + t + ' class="hit"/><' + t + ' class="ln"/></svg>'; }
    els.set(it.id, el);
    world.appendChild(el);
  }
  if (it.type === 'arrow') arrowGeom(it);
  el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; el.style.width = it.w + 'px';
  el.style.height = it.type === 'note' ? 'auto' : it.h + 'px';
  // kolejność warstw: ramki na dole, potem obrazy, notatki i strzałki wg (z, kolejność dodania); kreska i kształt tuż nad swoim obrazem
  const mk = isMark(it), rk = rank.get(mk ? it.parent : it.id);
  el.style.zIndex = it.type === 'frame' ? (it.z || 0) : rk == null ? 1000 + 2 * rank.size + 2 + (it.z || 0) : 1000 + 2 * rk + (mk ? 1 : 0);
  if (it.type === 'arrow') {
    const s = el.firstChild, d = arrowPath(it), ln = s.querySelector('.ln'), hit = s.querySelector('.hit');
    if (s.dataset.d !== d) { s.dataset.d = d; ln.setAttribute('d', d); hit.setAttribute('d', d); }
    ln.setAttribute('stroke', it.c || PEN); ln.setAttribute('stroke-width', it.sw); hit.setAttribute('stroke-width', Math.max(it.sw * 1.5, 12 / board.view.z));
    // zaznaczona sama: kółka na końcach do przepięcia
    const ae = sel.has(it.id) && sel.size === 1; let hs = el.querySelectorAll('.ae');
    if (ae && !hs.length) { for (const e of ['a', 'b']) { const h = document.createElement('span'); h.className = 'ae'; h.dataset.e = e; el.appendChild(h); } hs = el.querySelectorAll('.ae'); }
    if (!ae) hs.forEach(h => h.remove());
    else for (const h of hs) { const a = h.dataset.e === 'a'; h.style.left = ((a ? it.x1 : it.x2) - it.x) + 'px'; h.style.top = ((a ? it.y1 : it.y2) - it.y) + 'px'; h.style.transform = 'scale(' + 1 / board.view.z + ')'; }
  }
  if (it.type === 'shape') {
    const W = Math.max(0, it.w - it.sw), H = Math.max(0, it.h - it.sw), hit = Math.max(it.sw * 1.5, 12 / board.view.z);
    el.classList.toggle('free', !it.parent);   // poza obrazem: w ciemnym motywie czarny kontur rysuje się jasno
    for (const n of el.firstChild.children) {
      if (it.kind === 'ellipse') { n.setAttribute('cx', it.w / 2); n.setAttribute('cy', it.h / 2); n.setAttribute('rx', W / 2); n.setAttribute('ry', H / 2); }
      else { n.setAttribute('x', it.sw / 2); n.setAttribute('y', it.sw / 2); n.setAttribute('width', W); n.setAttribute('height', H); }
      n.setAttribute('stroke-width', n.classList.contains('hit') ? hit : it.sw); if (n.classList.contains('ln')) n.setAttribute('stroke', it.c || PEN);
    }
  }
  if (it.type === 'drawing') {
    const s = el.firstChild, d = penPath(it.pts);
    if (s.dataset.d !== d) { s.dataset.d = d; s.setAttribute('viewBox', '0 0 ' + it.bw + ' ' + it.bh); s.querySelector('.ln').setAttribute('d', d); s.querySelector('.hit').setAttribute('d', d); }
    const ln = s.querySelector('.ln'); ln.setAttribute('stroke', it.c || PEN); ln.setAttribute('stroke-width', it.sw);
    ln.style.opacity = it.hl ? .45 : ''; ln.style.mixBlendMode = it.hl ? 'multiply' : '';   // zakreślacz: tekst pod nim zostaje czytelny
    s.querySelector('.hit').setAttribute('stroke-width', Math.max(it.sw * 1.5, 12 / board.view.z * (it.bw / it.w)));   // ok. 12 px na ekranie, nie mniej niż kreska
  }
  if (it.type === 'image') { const im = el.firstChild, s = imgSrc(it); if (im.getAttribute('src') !== s) im.src = s; }
  if (it.type === 'frame') {
    const nb = el.querySelector('.fl b'); if (nb) nb.textContent = it.name || _t('Ramka');   // podczas zmiany nazwy w miejscu <b> jest pole tekstowe
    const n = board.items.filter(o => o.type !== 'frame' && !isSoft(o) && inside(o, it)).length;
    el.querySelector('span').textContent = n ? n + ' ' + plural(n, 'element', 'elementy', 'elementów') : '';
  }
  if (it.type === 'note' && !el.isContentEditable) {
    // sam tekst notatki, bez rzędu znaczków i uchwytów; przepisujemy tylko, gdy się różni (inaczej każda klatka przebudowywałaby notatkę)
    const tn = [...el.childNodes].filter(n => !(n.nodeType === 1 && (n.classList.contains('emo') || n.classList.contains('hd'))));
    if (tn.length !== 1 || tn[0].nodeType !== 3 || tn[0].data !== (it.text || '')) { for (const n of tn) n.remove(); el.insertBefore(document.createTextNode(it.text || ''), el.firstChild); }
  }
  if (EMO_T[it.type]) drawEmo(el, it);
  el.classList.toggle('sel', sel.has(it.id)); if (sel.has(it.id)) el.style.setProperty('--k', 1 / board.view.z);   // grubość linii zaznaczenia na ekranie
  let hd = el.querySelector('.hd');
  const showHd = sel.has(it.id) && (it.type === 'shape' ? sel.size === 1 : !isSoft(it) && soloSel()) && !(it.type === 'note' && el.isContentEditable);   // w edytowanej notatce uchwytów nie ma: tekst wpadałby do ich środka   // jeden element (kreski zaznaczone razem z nim się nie liczą)
  if (showHd && !hd) { addHandles(el, it.type === 'frame'); hd = true; }
  if (!showHd && hd) for (const h of el.querySelectorAll('.hd')) h.remove();
  if (hd) scaleHandles(el);
  if (it.type === 'note' && el.isConnected) it.h = Math.max(20, el.offsetHeight);   // wysokość notatki wynika z tekstu
  if (ANCHOR[it.type]) { if (idxOf !== board.items) indexArrows(); const as = arrowIdx.get(it.id); if (as) for (const a of as) drawItem(a); }   // przyczepione strzałki idą za elementem
}
// znaczki (prośba Michała 14.12.2026): emoji przyklejone do dolnej krawędzi obrazu, notatki albo ramki, zawsze tej samej
// wielkości na ekranie (--iz = 1/przybliżenie, ustawiane w applyView na samych rzędach znaczków). Pole `emoji` to lista znaków; obce znaczki z Blatu w przeglądarce też się pokażą.
const emoRows = document.getElementsByClassName('emo');   // żywa lista, bez szukania przy każdej klatce
const EMOJI = ['👍', '👎', '❤️', '⭐', '✅', '❌', '❓', '🔥'], EMO_T = { image: 1, note: 1, frame: 1 };
const emoList = it => Array.isArray(it.emoji) ? it.emoji.filter(e => typeof e === 'string' && e && e.length <= 16) : [];
function drawEmo(el, it) {
  const list = emoList(it); let row = el.querySelector(':scope > .emo');
  if (!list.length || (it.type === 'note' && el.isContentEditable)) { if (row) row.remove(); return; }   // w pisanej notatce znaczki wpadałyby do tekstu
  if (!row) { row = document.createElement('div'); row.className = 'emo'; row.contentEditable = 'false'; row.style.setProperty('--iz', 1 / board.view.z); }
  if (row.parentNode !== el) el.appendChild(row);
  const key = list.join(' ');
  if (row.dataset.k !== key) { row.dataset.k = key; row.textContent = ''; for (const e of list) { const s = document.createElement('span'); s.dataset.e = e; s.textContent = e; row.appendChild(s); } }
}
const emoTargets = () => selItems().filter(o => EMO_T[o.type]);
// przełączenie znaczka na zaznaczonych: jeśli mają go wszystkie, znika ze wszystkich, inaczej dostają go te, które nie mają
function toggleEmoji(e, list = emoTargets()) {
  if (!list.length) return false;
  snapshot();
  const all = list.every(o => emoList(o).includes(e));
  for (const o of list) { const l = emoList(o).filter(x => x !== e); if (!all) l.push(e); if (l.length) o.emoji = l; else delete o.emoji; drawItem(o); }
  changed(); return true;
}
// wybór znaczka: rząd ośmiu przycisków w okienku menu, pod zaznaczeniem; zostaje otwarty, żeby dało się dodać kilka
function emojiPick(x, y) {
  const list = emoTargets();
  if (!list.length) { tip(_t('Zaznacz obraz, notatkę albo ramkę')); return false; }
  if (x == null) { const b = bbox(list), r = main.getBoundingClientRect(), v = board.view; x = r.left + v.x + b.x * v.z; y = r.top + v.y + (b.y + b.h) * v.z + 28; }   // pod rzędem znaczków
  const m = $('#menu'); m.innerHTML = ''; delete m.dataset.set;
  const row = document.createElement('div'); row.className = 'emopick';
  const paint = () => { const t = emoTargets(); for (const b of row.children) b.classList.toggle('on', t.length > 0 && t.every(o => emoList(o).includes(b.dataset.e))); };
  for (const e of EMOJI) {
    const b = document.createElement('button'); b.className = 'ib'; b.dataset.e = e; b.innerHTML = '<i></i>'; b.firstChild.textContent = e;
    b.onclick = () => { toggleEmoji(e); paint(); };
    row.appendChild(b);
  }
  m.appendChild(row); paint();
  m.style.display = 'block'; $('#abar').classList.remove('on');
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
  return true;
}
// czy zaznaczony jest dokładnie jeden element (kreski zaznaczone razem z nim się nie liczą); liczone raz na stan zaznaczenia
// (ważne do zmiany zbioru sel, jego rozmiaru albo liczby elementów; drawAll liczy zawsze od nowa)
let soloSet = null, soloSize = -1, soloLen = -1, soloVal = false;
function soloSel() {
  if (soloSet === sel && soloSize === sel.size && soloLen === board.items.length) return soloVal;
  const ids = new Map(board.items.map(o => [o.id, o])); let n = 0;
  for (const id of sel) { const o = ids.get(id); if (o && !isSoft(o) && ++n > 1) break; }
  soloSet = sel; soloSize = sel.size; soloLen = board.items.length; soloVal = n === 1; return soloVal;
}
function plural(n, one, few, many) {
  if (_lang !== 'pl') return n === 1 ? _t(one) : _t(many);
  if (n === 1) return one;
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}
let rank = new Map();
function ranks() {
  rank = new Map(board.items.map((o, n) => [o, n]).filter(([o]) => o.type !== 'frame' && !isMark(o))
    .sort((a, b) => ((a[0].z || 0) - (b[0].z || 0)) || (a[1] - b[1])).map(([o], r) => [o.id, r]));
}
function drawAll() {
  ranks(); indexArrows(); renderPenOpts(); soloSet = null;
  const ids = new Set(board.items.map(i => i.id));
  for (const [id, el] of els) if (!ids.has(id)) { el.remove(); els.delete(id); }
  for (const it of board.items) drawItem(it);   // ramki (z licznikiem zawartości) też tu
  main.classList.toggle('isempty', board.items.length === 0);
  updateGbox();
}
function frameCounts() { for (const f of board.items) if (f.type === 'frame') drawItem(f); }
function applyView() {
  const v = board.view; viewRect = null;
  world.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.z + ')';
  // znaczki: ta sama wielkość na ekranie; zmienna na samych rzędach znaczków (na #world przeliczałaby styl wszystkich elementów)
  if (emoRows.length) for (const r of emoRows) r.style.setProperty('--iz', 1 / v.z);
  if (bgMode !== 'none') bgView();
  if (sel.size && sel.size <= 60) { const k = 1 / v.z; for (const id of sel) { const el = els.get(id); if (el) { el.style.setProperty('--k', k); if (el.querySelector('.hd')) scaleHandles(el); } } const g = $('#gbox'); if (g && g.style.display === 'block') { g.style.setProperty('--k', k); scaleHandles(g); } }   // linia i uchwyty zaznaczenia zostają tej samej wielkości także w trakcie przybliżania
  $('#zoomPct').textContent = Math.round(v.z * 100) + '%';
  clearTimeout(applyView.t); abarMove = true; $('#abar').classList.remove('on');   // pasek wyrównywania wraca, gdy widok stanie
  applyView.t = setTimeout(() => { abarMove = false; for (const it of board.items) if (it.type === 'image' || isSoft(it) || sel.has(it.id)) drawItem(it); updateGbox(); }, 160);   // podmiana miniatura/pełny obraz po zakończeniu przybliżania
}

/* ---------- zapis, cofanie ---------- */
function snapshot() { undoStack.push(JSON.stringify(board.items)); if (undoStack.length > 120) undoStack.shift(); redoStack.length = 0; }
function changed() {
  dirty = true; $('#saved').textContent = _t('zapisuję…');
  clearTimeout(saveT); saveT = setTimeout(saveNow, 700);
  main.classList.toggle('isempty', board.items.length === 0);
}
// Zapisy idą po kolei (nigdy dwa naraz). Nieudany zapis ponawia się sam po 2 s.
let saving = null;
// force: zapis w trakcie zmiany nazwy, wołany przez samą zmianę nazwy; inne zapisy w tym czasie czekają chwilę
async function saveNow(force) {
  if (dirSwitch && !force) return;   // w trakcie zmiany folderu nic nie zapisujemy (chooseDir zapisał wcześniej)
  if (renaming && !force) { if (dirty) { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); } return; }
  while (saving) await saving;
  if (!board || !dirty) return;
  clearTimeout(saveT); dirty = false;
  const b = board;
  saving = (async () => {
    try {
      // plik zmienił się na drugim komputerze: łączymy element po elemencie i zapisujemy jeszcze raz (najwyżej kilka prób)
      let sent = itemsMap(b.items), r = await api.boardSave(b.name, b, board === b ? diskRev : null);
      for (let k = 0; r && r.conflict && board === b && k < 4; k++) {
        // w trakcie przeciągania albo pisania łączenie podmieniłoby elementy pod ręką: zapis czeka chwilę
        if (busyEdit()) { dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 1000); return; }
        if (wasGone) { b.items = unionItems(b.items, r.board.items || []); diskRev = r.rev; wasGone = false; drawAll(); }   // folder wrócił z inną treścią: nic nie usuwamy
        else applyRemote(r.board, r.rev, true);
        sent = itemsMap(b.items); r = await api.boardSave(b.name, b, diskRev);
      }
      if (r && r.conflict) throw new Error('konflikt zapisu');
      if (board === b) { if (r && r.rev) { diskRev = r.rev; syncBase = sent; wasGone = false; } noteImgs(b.items); $('#saved').textContent = _t('zapisane'); }
      boardRow(r && r.row);
    }
    catch (e) {
      errors.push(e.message);
      // folder blatu zniknął (kosz, Finder, Eksplorator, odłączony dysk, OneDrive): zmiany zostają w oknie,
      // napis mówi o tym wprost, a zapis próbuje dalej co 10 s — gdy folder wróci, wszystko się zapisze
      const gone = /nie istnieje/.test(e.message);
      if (gone) boardsCache = boardsCache.filter(x => x.name !== b.name);
      if (gone && board === b) wasGone = true;   // folder, który wróci z inną treścią, dostaje sumę: nasze elementy i jego   // przejście na inny blat nie jest blokowane
      if (board === b) { dirty = true; $('#saved').textContent = gone ? _t('Folder blatu zniknął — zmiany nie są zapisywane') : _t('nie udało się zapisać'); clearTimeout(saveT); saveT = setTimeout(saveNow, gone ? 10000 : 2000); }
    }
  })();
  try { await saving; } finally { saving = null; }
}
const byName = n => boardsCache.some(b => b.name === n);
// po zapisie odświeżamy tylko wiersz bieżącego blatu (bez czytania wszystkich blatów z dysku)
function boardRow(row) {
  if (!row) return;
  const li = [...$('#boards').children].find(l => l.dataset.name === row.name);
  if (!li) { refreshBoards(); return; }
  const c = boardsCache.find(b => b.name === row.name); if (c) Object.assign(c, row);
  li.querySelector('small').textContent = row.count;
  const th = li.querySelector('.th'), key = row.thumbs.join('|');
  if (th.dataset.k !== key) { th.dataset.k = key; th.innerHTML = ''; for (const t of row.thumbs) { const i = document.createElement('i'); i.style.backgroundImage = 'url("' + api.imageUrl(row.name, t) + '")'; th.appendChild(i); } }
  if (li !== li.parentNode.firstElementChild) li.parentNode.prepend(li);   // ostatnio zmieniony na górze, jak po odświeżeniu
}
function undo(redo) {
  const from = redo ? redoStack : undoStack, to = redo ? undoStack : redoStack;
  if (!from.length) return;
  to.push(JSON.stringify(board.items));
  board.items = JSON.parse(from.pop());
  sel = new Set([...sel].filter(id => byId(id)));
  drawAll(); changed();
}

/* ---------- tablice ---------- */
let boardsCache = [];
async function refreshBoards() {
  const r = await api.boardsList();
  boardsCache = r.boards;
  $('#where').textContent = _t('Blaty w') + ': ' + r.dir.replace(/^.*[\\/](Documents|Dokumenty)[\\/]/, (m, d) => d + '/');
  $('#where').title = r.dir;
  const ul = $('#boards'); ul.innerHTML = '';
  for (const b of r.boards) {
    const li = document.createElement('li'); li.className = board && b.name === board.name ? 'on' : ''; li.dataset.name = b.name;
    const th = document.createElement('span'); th.className = 'th'; th.dataset.k = b.thumbs.join('|');
    for (const t of b.thumbs) { const i = document.createElement('i'); i.style.backgroundImage = 'url("' + api.imageUrl(b.name, t) + '")'; th.appendChild(i); }
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = b.name;
    const sm = document.createElement('small'); sm.textContent = b.count;
    li.append(th, nm, sm);
    li.onclick = () => openBoard(b.name);
    li.oncontextmenu = e => { e.preventDefault(); showMenu(e.clientX, e.clientY, [
      [_t('Zmień nazwę…'), () => { openBoard(b.name).then(() => { if (board && board.name === b.name) renameStart(); }); }],
      [_t(isMac ? 'Pokaż w Finderze' : 'Pokaż w Eksploratorze'), () => api.boardReveal(b.name)],
      '-',
      [_t('Przenieś do kosza'), () => trashBoard(b.name), 'warn']]); };
    ul.appendChild(li);
  }
  return r;
}
async function openBoard(name) {
  while (renaming) await renaming;
  clearTimeout(viewT); if (viewT) { viewT = 0; dirty = true; }   // przesunięty widok zapisujemy od razu
  await saveNow();
  if (dirty && board && byName(board.name)) { tip(_t('Nie udało się zapisać — spróbuję jeszcze raz')); return; }
  if (dirty && board) tip(_t('Zmiany w blacie bez folderu nie zostały zapisane') + ': ' + board.name);   // folder blatu zniknął
  if (board) pruneImages(board);
  const b = await api.boardLoad(name);
  if (!b) { tip(_t('Nie udało się otworzyć blatu')); return; }
  setBoard(b);
}
function setBoard(b) {
  const rev = b.rev; delete b.rev;
  board = b; board.items = board.items || []; board.view = board.view || { x: 0, y: 0, z: 1 };
  seenImgs = new Set(); remoteGone = new Set(); wasGone = false; setSynced(board.items, rev);
  for (const el of els.values()) el.remove(); els.clear();
  sel.clear(); undoStack.length = 0; redoStack.length = 0;
  if (renameEnd) renameEnd(false);   // pole nazwy należało do poprzedniego blatu
  bnameEl().textContent = board.name; document.title = board.name + ' — Blat';
  $('#saved').textContent = '';
  applyView(); drawAll(); refreshBoards();
  if (!board.items.length) { const r = main.getBoundingClientRect(); board.view = { x: r.width / 2, y: r.height / 2, z: 1 }; applyView(); }
}
async function newBoard() { while (renaming) await renaming; await saveNow(); const b = await api.boardNew(_t('Nowy blat')); setBoard(b); renameStart(); }
async function trashBoard(name) {
  while (renaming) await renaming;
  if (board && board.name === name) { dirty = false; clearTimeout(saveT); clearTimeout(viewT); viewT = 0; }
  if (!(await api.boardTrash(name))) { tip(_t('Nie udało się przenieść blatu do kosza')); return; }
  const r = await refreshBoards();
  if (!board || board.name === name) { if (r.boards[0]) openBoard(r.boards[0].name); else newBoard(); }
}
// pliki obrazów w trakcie dodawania: jeszcze ich nie ma w elementach blatu, a nie wolno ich skasować
const pending = new Set();
function pruneImages(b) {
  const keep = [...pending].filter(k => k.startsWith(b.name + '/')).map(k => k.slice(b.name.length + 1));
  for (const i of [...b.items, ...(clip && clip.board === b.name ? clip.items : [])]) if (i.img) { if (i.img.full) keep.push(i.img.full); if (i.img.thumb) keep.push(i.img.thumb); }   // wycięte obrazy czekają w schowku
  // usuwamy tylko obrazy, które ten komputer widział w blacie (seenImgs) — nie te, które przyszły z drugiego komputera przed jego board.json
  if (b === board) noteImgs(b.items);
  return api.imagesPrune(b.name, keep, b === board ? [...seenImgs].filter(f => !remoteGone.has(f)) : []);
}

/* ---------- synchronizacja przez folder w chmurze ---------- */
// Blaty w folderze OneDrive, Dropboxa albo Dysku Google zmieniają się też na drugim komputerze. Okno pamięta wersję pliku
// (diskRev) i stan elementów z chwili ostatniego odczytu albo zapisu (syncBase). Gdy plik na dysku jest inny, łączymy
// element po elemencie: zmiana z jednej strony wygrywa z brakiem zmiany po drugiej; gdy obie strony zmieniły ten sam
// element, zostaje wersja z tego komputera, a usunięcie przegrywa z edycją (nic nie ginie po cichu). Widok zostaje nasz.
let diskRev = null, syncBase = new Map(), seenImgs = new Set(), remoteGone = new Set(), wasGone = false, dirSwitch = false;
const itemsMap = items => new Map(items.map(i => [i.id, JSON.stringify(i)]));
const imgFiles = items => { const f = []; for (const i of items) if (i.img) { if (i.img.full) f.push(i.img.full); if (i.img.thumb) f.push(i.img.thumb); } return f; };
function noteImgs(items) { for (const f of imgFiles(items)) seenImgs.add(f); }
function setSynced(items, rev) { diskRev = rev || null; syncBase = itemsMap(items); noteImgs(items); }
// czy trwa coś, czego łączenie nie może podmienić pod ręką: przeciąganie, pisanie w notatce, nazwa ramki lub blatu
const busyEdit = () => { const a = document.activeElement; return !!drag || !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName))); };
function mergeItems(base, mine, theirs) {
  const M = new Map(mine.map(i => [i.id, i])), Ms = itemsMap(mine), T = itemsMap(theirs), out = [];
  let took = 0;
  for (const id of [...Ms.keys(), ...[...T.keys()].filter(id => !Ms.has(id))]) {
    const b = base.get(id), m = Ms.get(id), t = T.get(id);
    let v = m;
    if (m !== t) {
      if (m === b) { v = t; took++; }                       // tu bez zmian, tam zmiana albo usunięcie
      else if (t !== b && m === undefined) { v = t; took++; } // tu usunięty, tam zmieniony: zostaje
    }
    if (v === undefined) continue;
    if (v === m) { out.push(M.get(id)); continue; }
    const o = M.get(id), n = JSON.parse(v);
    if (o) { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, n); out.push(o); }   // ten sam obiekt: odwołania w oknie zostają ważne
    else out.push(n);
  }
  return { items: out, took };
}
// suma bez usuwania: elementy z drugiej wersji, których tu nie ma (kopia konfliktu chmury, folder, który wrócił z inną treścią)
function unionItems(mine, theirs) { const ids = new Set(mine.map(i => i.id)); return mine.concat(theirs.filter(i => i && i.id && !ids.has(i.id)).map(i => JSON.parse(JSON.stringify(i)))); }
function applyRemote(theirs, rev, inSave) {   // inSave: wołane z zapisu, który zaraz zapisze wynik
  const before = board.items, r = mergeItems(syncBase, before, theirs.items || []);
  const keep = new Set(r.items.map(i => i.id)), gone = new Set(before.filter(i => !keep.has(i.id)).map(i => i.id));
  const imgsNow = new Set(imgFiles(r.items)); for (const f of imgFiles(before)) if (!imgsNow.has(f)) remoteGone.add(f);   // obraz usunięty tam: pliku tu nie sprzątamy (tam można cofnąć)
  board.items = r.items; setSynced(theirs.items || [], rev);
  if (gone.size) detachGone(gone);
  if (r.took) {
    undoStack.length = 0; redoStack.length = 0;   // cofanie zabrałoby zmiany z drugiego komputera
    sel = new Set([...sel].filter(id => byId(id)));
    drawAll(); tip(_t('Blat zaktualizowany zmianami z drugiego komputera'));
  }
  const ms = itemsMap(board.items);
  if (!inSave && (ms.size !== syncBase.size || [...ms].some(([id, s]) => syncBase.get(id) !== s))) changed();   // nasze zmiany jeszcze nie są w pliku
  return r.took;
}
// kopie konfliktów zostawione przez chmurę: dołączamy ich elementy, których tu nie ma, a kopię program odkłada obok
function applyCopies(copies) {
  const n0 = board.items.length;
  for (const c of copies) board.items = unionItems(board.items, c.items || []);
  if (board.items.length !== n0) { snapshot(); drawAll(); changed(); }
  tip(_t('Dołączono drugą wersję blatu zostawioną przez chmurę'));
}
// sprawdzanie co 3 s (gdy okno widać) i po powrocie do okna; nie w trakcie przeciągania, pisania, zapisu ani zmiany folderu
let syncing = false;
async function syncCheck() {
  if (!board || !api.boardPeek || renaming || saving || syncing || dirSwitch || busyEdit()) return false;
  syncing = true;
  try {
    const b = board, r = await api.boardPeek(b.name, diskRev);
    if (!r || board !== b || saving || renaming || dirSwitch || busyEdit()) return false;
    if (r.board) applyRemote(r.board, r.rev);
    if (r.copies && r.copies.length) { applyCopies(r.copies); for (const c of r.copies) api.boardCopyDone(b.name, c.file); }
    return true;
  } finally { syncing = false; }
}
// obraz, którego plik jeszcze nie przyszedł z chmury, próbuje się wczytać ponownie (co 3 s, przez minutę)
function retryImages() {
  for (const im of world.querySelectorAll('img[data-err]')) {
    const n = +im.dataset.err; if (n > 20) continue;
    const s = im.getAttribute('src'); im.dataset.err = n + 1; im.removeAttribute('src'); im.src = s;
  }
}
setInterval(() => { if (document.visibilityState === 'visible') { syncCheck(); retryImages(); } }, 3000);
let listT = 0;
addEventListener('focus', () => { syncCheck(); if (board && Date.now() - listT > 15000) { listT = Date.now(); refreshBoards(); } });   // nowe blaty z drugiego komputera
// wybór folderu blatów (Finder / Eksplorator); pusty folder dostaje kopie blatów z poprzedniego
async function chooseDir() {
  while (renaming) await renaming;
  clearTimeout(viewT); if (viewT) { viewT = 0; dirty = true; }
  await saveNow();
  if (dirty && board && byName(board.name)) { tip(_t('Nie udało się zapisać — spróbuję jeszcze raz')); return; }
  if (board) await pruneImages(board);   // jeszcze w starym folderze
  dirSwitch = true;
  try {
    let d; try { d = await api.dirChoose(); } catch (e) { errors.push(e.message); tip(_t('Nie udało się skopiować blatów do nowego folderu')); return; }
    if (!d) return;
    board = null; dirty = false; clearTimeout(saveT);   // stary blat nie może zapisać się do nowego folderu
    const r = await refreshBoards();
    const name = r.last && r.boards.some(b => b.name === r.last) ? r.last : r.boards[0] && r.boards[0].name;
    if (name) await openBoard(name); else setBoard(await api.boardNew(_t('Pierwszy blat')));
    if (d.copied) tip(_t('Blaty skopiowane do nowego folderu') + ': ' + d.copied);
  } finally { dirSwitch = false; }
}
// Zmiana nazwy dotyczy blatu otwartego w chwili jej rozpoczęcia — nawet jeśli w trakcie kliknięto inny blat.
// Kolejne zmiany nazwy czekają na poprzednią; przełączenie blatu, nowy blat, kosz i zamykanie też.
let renaming = null;
function renameBoard(v) {
  const prev = renaming;
  const run = async () => {
    if (prev) await prev;
    const b = board, from = b.name;
    if (v === from) return from;
    clearTimeout(viewT); if (viewT) { viewT = 0; dirty = true; }
    await saveNow(true);
    let n; try { n = await api.boardRename(from, v); } catch (e) { errors.push(e.message); tip(_t('Nie udało się zmienić nazwy blatu')); return null; }
    if (!n) { tip(_t('Blat o tej nazwie już istnieje')); return null; }
    if (clip && clip.board === from) clip.board = n;
    b.name = n;
    if (board === b) { bnameEl().textContent = n; document.title = n + ' — Blat'; dirty = true; await saveNow(true); drawAll(); }
    refreshBoards();
    return n;
  };
  const p = run(), q = p.catch(() => null).finally(() => { if (renaming === q) renaming = null; });
  renaming = q;
  return p;
}
// nazwa blatu w pasku: na czas zmiany nazwy zastępuje ją pole, więc trzymamy ją w zmiennej, a nie szukamy po id
let bnameNode = null, renameEnd = null;
const bnameEl = () => bnameNode || (bnameNode = $('#bname'));
function renameStart() {
  if (renameEnd) renameEnd(false);
  const b = bnameEl(), inp = document.createElement('input'); inp.value = board.name; b.replaceWith(inp); inp.focus(); inp.select();
  // zdjęcie pola z paska samo wywołuje „blur”, czyli done(true) — bez tej blokady Esc zatwierdzał nazwę,
  // a po przełączeniu blatu nazwa poprzedniego trafiała do nowego
  let closed = false;
  const done = ok => {
    if (closed || !inp.isConnected) return;
    closed = true; renameEnd = null;
    const v = inp.value.trim(); inp.replaceWith(b);
    if (ok && v && v !== board.name) renameBoard(v);
  };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  inp.onblur = () => done(true);
  renameEnd = done;
}

/* ---------- dodawanie obrazów ---------- */
/* ---------- obrazy na zewnątrz: zapis do folderu i przeciągnięcie poza okno ---------- */
// nazwa pliku: ta, pod którą obraz trafił do Blatu (bez adresu i rozszerzenia), rozszerzenie pełnej wersji
function outName(o) {
  const ext = ((o.img.full.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0]).toLowerCase();
  let n = String(o.img.src || '').split(/[?#]/)[0].split(/[\\/]/).pop();
  try { n = decodeURIComponent(n); } catch (e) {}
  n = n.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 80);
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)) n += '_';   // nazwy zastrzeżone na Windows
  return (n || _t('obraz')) + ext;
}
// obrazy z zaznaczenia (także z zaznaczonych ramek), w kolejności czytania; powtórzone nazwy dostają „ 2”, „ 3”
// (tak samo jak w procesie głównym, więc okno zna nazwy wyciąganych plików)
function outImages(ids) {
  const taken = new Set();
  return [...ids].map(byId).filter(o => o && o.type === 'image' && o.img && o.img.full).sort((a, b) => a.y - b.y || a.x - b.x).map(o => {
    const n = outName(o), ext = (n.match(/\.[^.]*$/) || [''])[0], base = n.slice(0, n.length - ext.length);
    let f = n, k = 2; while (taken.has(f.toLowerCase())) f = base + ' ' + k++ + ext;
    taken.add(f.toLowerCase()); return { file: o.img.full, name: f };
  });
}
async function saveImages() {
  const list = outImages(movingSet()); if (!list.length || !api.imagesSave) return;
  const r = await api.imagesSave(board.name, list, _t(list.length > 1 ? 'Zapisz obrazy…' : 'Zapisz obraz…'));
  if (!r) return;
  tip(r.failed && !r.n ? _t('Nie udało się zapisać obrazów') : r.failed ? _t('Nie udało się zapisać części obrazów') : r.n === 1 ? _t('Obraz zapisany') : _t('Obrazy zapisane') + ': ' + r.n);
}
// Przesuwany obraz wyciągnięty poza okno staje się plikiem (Finder / Eksplorator, pulpit, poczta, Photoshop).
// Elementy wracają na swoje miejsce, jakby przesuwania nie było. Kursor musi naprawdę wyjść z okna — samo dosunięcie
// do krawędzi ekranu (okno na cały ekran) nic nie wyciąga; na pełnym ekranie wyciągania nie ma.
const outOfWindow = e => !document.documentElement.classList.contains('fs') && (e.clientX < 0 || e.clientY < 0 || e.clientX >= innerWidth || e.clientY >= innerHeight);
// outDrop: nazwy właśnie wyciągniętych plików — upuszczone z powrotem w oknie Blatu nic nie dodają.
// Ważne tylko do końca tego przeciągania: znika przy pierwszym ruchu myszy nad oknem po nim (w trakcie przeciągania
// systemu okno dostaje tylko dragover), przy kliknięciu, Esc i po 20 s.
let outDrop = null;
const outDropOff = () => { if (outDrop && Date.now() - outDrop.t > 300) outDrop = null; };
addEventListener('pointermove', outDropOff, true); addEventListener('pointerdown', outDropOff, true);
addEventListener('keydown', e => { if (e.key === 'Escape') outDrop = null; }, true);
const outDropOn = () => outDrop && Date.now() - outDrop.t < 20000;
function dragOutNow(e, list) {
  const d = drag; drag = null;
  for (const [o, x, y, x1, y1, x2, y2] of d.start) if (o.type === 'arrow') Object.assign(o, { x1, y1, x2, y2 }); else { o.x = x; o.y = y; }
  undoStack.pop(); redoStack.length = 0; redoStack.push(...d.redo0);
  clearGuides(); snapCache = null; drawAll();
  changed();   // autozapis w trakcie przesuwania mógł zapisać przesunięte położenia — zapisujemy przywrócone
  try { main.releasePointerCapture(e.pointerId); } catch (er) {}
  outDrop = { names: new Set(list.map(x => x.name.toLowerCase())), t: Date.now() };
  api.dragOut(board.name, list);
}

const MAXFULL = 4096, THUMB = 768;
async function toBlob(bmp, max, type, q) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, type, q));
}
// obraz trafia do tablicy w dwóch wersjach: miniatura do oglądania z daleka i pełny (najwyżej 4K)
async function storeImage(blob, name, bname) {
  const bmp = await createImageBitmap(blob);
  const id = uid(), keepOrig = Math.max(bmp.width, bmp.height) <= MAXFULL && /^image\/(jpeg|png|webp|gif)$/.test(blob.type);
  const ext = keepOrig ? ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' })[blob.type] : 'webp';
  const full = keepOrig ? blob : await toBlob(bmp, MAXFULL, 'image/webp', 0.9);
  const thumb = Math.max(bmp.width, bmp.height) > THUMB ? await toBlob(bmp, THUMB, 'image/webp', 0.85) : null;
  const img = { full: id + '.' + ext, thumb: thumb ? id + '-m.webp' : null, w: bmp.width, h: bmp.height, src: name || '' };
  bmp.close();
  for (const f of [img.full, img.thumb]) if (f) pending.add(bname + '/' + f);
  await api.imagePut(bname, img.full, await full.arrayBuffer());
  if (thumb) await api.imagePut(bname, img.thumb, await thumb.arrayBuffer());
  return img;
}
// kilka obrazów naraz: układamy je w rząd od wskazanego punktu, o jednakowej wysokości
// Obrazy trafiają zawsze do blatu, na którym zaczął się import — także jeśli w trakcie przełączono blat.
async function addImages(blobs, at) {
  if (!blobs.length) return [];
  const target = board, p = at || centerWorld();
  tip(blobs.length > 1 ? _t('Dodaję obrazy…') + ' ' + blobs.length : _t('Dodaję obraz…'));
  const H = Math.round(260 / target.view.z);   // nowe obrazy mają ok. 260 px wysokości na ekranie
  const made = [];
  try {
    for (const [blob, name] of blobs) {
      try { made.push(await storeImage(blob, name, target.name)); }
      catch (e) { if (!byName(target.name) && boardsCache.length) break; tip(_t('Tego formatu Blat jeszcze nie czyta') + (name ? ': ' + name : '')); }
    }
    if (!made.length) return [];
    const items = placeImages(target, made, p, H);
    const cur = board && board.name === target.name ? board : null;   // także gdy w trakcie wrócono na ten blat
    if (cur) {
      snapshot(); cur.items.push(...items); sel = new Set(items.map(i => i.id)); drawAll(); changed();
      tip(items.length > 1 ? _t('Dodane obrazy') + ': ' + items.length : _t('Dodany obraz'));
    } else {
      // blat zmieniono w trakcie: dopisujemy do tamtego blatu (wczytanego na nowo, bo mógł się zmienić) i zapisujemy
      // dopisuje proces główny, w kolejce zapisów tamtego blatu (bez zmiany „ostatnio otwartego”)
      try { await api.boardAppend(target.name, items); refreshBoards(); tip(_t('Obrazy dodane do blatu') + ' „' + target.name + '”'); }
      catch (e) { errors.push(e.message); tip(_t('Nie udało się dodać obrazów do blatu') + ' „' + target.name + '”'); return []; }
    }
    return items;
  } finally { for (const img of made) for (const f of [img.full, img.thumb]) pending.delete(target.name + '/' + f); }
}
function placeImages(target, made, p, H) {
  const top = Math.max(0, ...target.items.map(i => i.z || 0)) + 1;
  let x = p.x, y = p.y - H / 2;
  const rowW = Math.max(900, Math.sqrt(made.length) * H * 1.6);
  const items = [];
  made.forEach((img, k) => {
    const w = Math.round(H * img.w / img.h);
    if (x - p.x > rowW) { x = p.x; y += H + 16; }
    items.push({ id: uid(), type: 'image', x: Math.round(x), y: Math.round(y), w, h: Math.round(H), z: top + k, img }); x += w + 16;
  });
  return items;
}
const isImgName = n => /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(n || '');
async function filesToBlobs(files) {
  const out = [];
  for (const f of files) {
    if (f.type && f.type.startsWith('image/')) out.push([f, f.name]);
    else if (isImgName(f.name)) out.push([new Blob([await f.arrayBuffer()], { type: 'image/' + f.name.split('.').pop().toLowerCase().replace('jpg', 'jpeg') }), f.name]);
    else tip(_t('Tego formatu Blat jeszcze nie czyta') + ': ' + f.name);
  }
  return out;
}

/* ---------- notatki i ramki ---------- */
function addNote(p, text) {
  snapshot();
  // karteczka: pusta powstaje tak, żeby początek tekstu (za marginesem karteczki) wypadł pod kursorem
  const it = { id: uid(), type: 'note', x: Math.round(p.x - (text ? 0 : 14)), y: Math.round(p.y - (text ? 0 : 22)), w: 220, h: 100, text: text || '', z: Math.max(0, ...board.items.map(i => i.z || 0)) + 1 };
  board.items.push(it); sel = new Set([it.id]); drawAll(); changed();
  if (!text) editNote(it);
  return it;
}
function editNote(it) {
  const el = els.get(it.id); if (!el) return;
  el.contentEditable = 'plaintext-only';   // wklejony tekst bez formatowania i obrazków
  for (const h of el.querySelectorAll('.hd, .emo')) h.remove();   // uchwyty i znaczki siedzą w elemencie notatki — na czas pisania muszą zniknąć
  el.focus();
  const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const done = () => {
    el.contentEditable = 'false'; el.removeEventListener('blur', done);
    const t = el.innerText.replace(/\n+$/, '');
    if (!t.trim()) { if (it.text) snapshot(); board.items = board.items.filter(i => i !== it); detachGone(new Set([it.id])); sel.delete(it.id); drawAll(); changed(); return; }   // notatka z tekstem: usunięcie da się cofnąć
    if (t !== it.text) { snapshot(); it.text = t; changed(); }
    drawItem(it);
  };
  el.addEventListener('blur', done);
  el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); el.blur(); } };
}
function frameAround(list) {
  if (!list.length) return;
  snapshot();
  const b = bbox(list), pad = 20;
  const f = { id: uid(), type: 'frame', x: b.x - pad, y: b.y - pad - 26, w: b.w + 2 * pad, h: b.h + 2 * pad + 26, name: _t('Ramka'), z: 0 };
  board.items.push(f); sel = new Set([f.id]); drawAll(); changed();
  renameFrame(f);
}
function renameFrame(f) {
  const el = els.get(f.id); if (!el) return;
  const b = el.querySelector('b'), inp = document.createElement('input');
  inp.value = f.name || ''; inp.style.cssText = 'font:inherit;font-weight:500;color:var(--text);background:var(--card);border:0;outline:0;box-shadow:0 0 0 1.5px var(--text);border-radius:5px;padding:1px 5px;margin:-2px -6px;width:200px';
  b.replaceWith(inp); inp.focus(); inp.select();
  const done = ok => { if (!inp.isConnected) return; inp.replaceWith(b); if (ok && inp.value.trim() && inp.value.trim() !== f.name) { snapshot(); f.name = inp.value.trim(); changed(); } drawItem(f); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  inp.onblur = () => done(true);
  inp.onpointerdown = e => e.stopPropagation();
}

/* ---------- układanie ---------- */
// zaznaczone obrazy (albo zawartość zaznaczonej ramki) w równych rzędach, od lewego górnego rogu zaznaczenia
function arrange() {
  let list = selItems().filter(i => i.type !== 'frame' && !isSoft(i));
  let frame = null;
  if (!list.length) { const f = selItems().find(i => i.type === 'frame'); if (f) { frame = f; list = board.items.filter(o => o.type !== 'frame' && !isSoft(o) && inside(o, f)); } }
  if (list.length < 2) { const b = $('#arrangeBtn'); b.classList.remove('nie'); void b.offsetWidth; b.classList.add('nie'); tip(_t('Zaznacz co najmniej dwa obrazy')); return; }
  snapshot();
  const kids = list.flatMap(i => kidsOf(i.id));
  const moved = [...list, ...kids, ...(frame ? [frame] : [])], before = new Map(moved.map(i => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]));
  const b = bbox(list), gap = 16;
  const imgs = list.filter(i => i.type === 'image'), notes = list.filter(i => i.type !== 'image');
  const H = imgs.length ? imgs.map(i => i.h).sort((a, c) => a - c)[Math.floor(imgs.length / 2)] : 200;
  const area = imgs.reduce((s, i) => s + (i.w / i.h) * H * H, 0);
  const rowW = Math.max(H * 2, Math.sqrt(area) * 1.5);
  let x = b.x, y = b.y, row = [];
  const flush = () => { if (!row.length) return; x = b.x; y += H + gap; row = []; };
  for (const i of imgs) { const w = Math.round(H * i.w / i.h); if (x > b.x && x - b.x + w > rowW) flush(); i.x = Math.round(x); i.y = Math.round(y); i.w = w; i.h = Math.round(H); x += w + gap; row.push(i); }
  if (row.length) y += H + gap;
  for (const n of notes) { n.x = b.x; n.y = Math.round(y); y += (n.h || 24) + gap; }
  for (const i of list) if (i.type === 'image') followParent(i, before.get(i.id));
  if (frame) { const nb = bbox(list); frame.x = nb.x - 20; frame.y = nb.y - 46; frame.w = nb.w + 40; frame.h = nb.h + 66; }
  drawAll(); changed(); glide(moved, before);
  const ab = $('#arrangeBtn'); ab.classList.remove('tak', 'nie'); void ab.offsetWidth; ab.classList.add('tak');
}
// obrazy przejeżdżają ze starych miejsc na nowe (FLIP, sama transformacja — płynnie także przy setkach obrazów)
function glide(items, before) {
  if (items.length > 400) return;
  const done = e => { const el = e.currentTarget; el.style.transition = ''; el.style.transform = ''; el.style.transformOrigin = ''; el.removeEventListener('transitionend', done); };
  const els2 = [];
  for (const it of items) {
    const el = els.get(it.id), o = before.get(it.id); if (!el || !o) continue;
    const sx = it.w ? o.w / it.w : 1, sy = it.type === 'note' || !it.h ? 1 : o.h / it.h;
    if (Math.abs(o.x - it.x) < 1 && Math.abs(o.y - it.y) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) continue;
    el.style.transition = 'none'; el.style.transformOrigin = '0 0';
    el.style.transform = 'translate(' + (o.x - it.x) + 'px,' + (o.y - it.y) + 'px) scale(' + sx + ',' + sy + ')';
    els2.push(el);
  }
  if (!els2.length) return;
  // przyczepione strzałki stoją od razu w nowym miejscu — chowamy je, póki obrazy nie dojadą
  const ids = new Set(items.map(i => i.id)), fade = [];
  for (const a of board.items) if (a.type === 'arrow' && !ids.has(a.id) && ((a.a && ids.has(a.a.id)) || (a.b && ids.has(a.b.id)))) { const el = els.get(a.id); if (el) { el.style.transition = 'none'; el.style.opacity = '0'; fade.push(el); } }
  void world.offsetWidth;
  const late = 480 + Math.min((els2.length - 1) * 12, 160);
  fade.forEach(el => { el.style.transition = 'opacity .2s ease ' + late + 'ms'; el.style.opacity = ''; el.addEventListener('transitionend', function f() { el.style.transition = ''; el.removeEventListener('transitionend', f); }); });
  els2.forEach((el, n) => { el.style.transition = 'transform .5s var(--spring) ' + Math.min(n * 12, 160) + 'ms'; el.style.transform = ''; el.addEventListener('transitionend', done); });
}


/* ---------- wyrównywanie i rozkładanie (menu przycisku układania, prawy przycisk, skróty ⌥ / Alt) ---------- */
// Jednostki: ramka razem z zawartością albo pojedynczy obraz lub notatka; kreski mazaka jadą za swoim obrazem.
function alignUnits() {
  const list = selItems().filter(i => !isSoft(i)), used = new Set(), units = [];
  for (const f of list.filter(i => i.type === 'frame')) {
    const items = [f, ...board.items.filter(o => o.type !== 'frame' && !isSoft(o) && !used.has(o.id) && inside(o, f))];
    items.forEach(o => used.add(o.id));
    units.push({ b: f, items });
  }
  for (const i of list) if (i.type !== 'frame' && !used.has(i.id)) { units.push({ b: i, items: [i] }); used.add(i.id); }
  // kreski na tle ramki jadą z ramką bezpośrednio — tylko te, których obraz nie jest w żadnej jednostce
  // (kreski obrazów jadą za nimi przez followParent; inaczej kreska przesunęłaby się dwa razy)
  for (const u of units) if (u.b.type === 'frame')
    for (const o of board.items) if (isMark(o) && !used.has(o.id) && !(o.parent && used.has(o.parent)) && inside(o, u.b)) { u.items.push(o); used.add(o.id); }
  // wolne (nieprzyczepione) strzałki w ramce też jadą z nią; przyczepione idą za swoimi elementami same
  for (const u of units) if (u.b.type === 'frame')
    for (const o of board.items) if (o.type === 'arrow' && !o.a && !o.b && !used.has(o.id) && inside(o, u.b)) { u.items.push(o); used.add(o.id); }
  return units;
}
// reaguje przycisk, który wywołał wyrównanie: z paska przy zaznaczeniu albo (skrót, menu) przycisk w górnym pasku
let reactBtn = null;
function shake(msg) { const b = reactBtn || $('#arrangeBtn'); b.classList.remove('tak', 'nie'); void b.offsetWidth; b.classList.add('nie'); if (msg) tip(msg); }
function nod() { const b = reactBtn || $('#arrangeBtn'); b.classList.remove('tak', 'nie'); void b.offsetWidth; b.classList.add('tak'); }
// Wspólna wysokość (szerokość): mediana zaznaczonych, proporcje obrazów zostają. Lewy górny róg każdego zostaje,
// a jeśli elementy stały w rzędzie (kolumnie), zostają też odstępy między nimi — nic na siebie nie najeżdża.
const sameSizeUnits = (units, dim) => units.filter(u => u.items.length === 1 && (u.b.type === 'image' || (dim === 'w' && u.b.type === 'note')));
function sameSize(units, dim) {
  const P = dim === 'h' ? 'x' : 'y', S = dim === 'h' ? 'w' : 'h', T = dim;
  const us = sameSizeUnits(units, dim);
  if (us.length < 2) return false;
  const vals = us.map(u => u.b[T]).sort((a, c) => a - c), V = Math.round(vals[Math.floor((vals.length - 1) / 2)]);
  us.sort((p, q) => p.b[P] - q.b[P]);
  const o = us.map(u => ({ x: u.b.x, y: u.b.y, w: u.b.w, h: u.b.h }));
  const row = us.every((u, i) => !i || o[i][P] >= o[i - 1][P] + o[i - 1][S]);   // stoją jeden za drugim bez nachodzenia
  us.forEach((u, i) => {
    const it = u.b, k = V / it[T];
    if (it.type === 'note') { it.w = V; drawItem(it); }   // notatka po zwężeniu robi się wyższa — nowa wysokość przed ustawieniem następnej
    else { it.w = Math.round(it.w * k); it.h = Math.round(it.h * k); }
    if (row && i) it[P] = Math.round(us[i - 1].b[P] + us[i - 1].b[S] + (o[i][P] - o[i - 1][P] - o[i - 1][S]));
    followParent(it, o[i]);
  });
  return true;
}
function alignSel(how) {
  const units = alignUnits();
  if (units.length < 2) { shake(_t('Zaznacz co najmniej dwa elementy')); return; }
  if ((how === 'dx' || how === 'dy') && units.length < 3) { shake(_t('Równe odstępy potrzebują co najmniej trzech elementów')); return; }
  if ((how === 'sameH' || how === 'sameW') && sameSizeUnits(units, how === 'sameH' ? 'h' : 'w').length < 2) { shake(_t('Zaznacz co najmniej dwa obrazy')); return; }
  const moved = [...new Set(units.flatMap(u => u.items.flatMap(i => [i, ...kidsOf(i.id)])))], before = new Map(moved.map(i => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]));
  const all = bbox(units.map(u => u.b)), redo0 = redoStack.slice();
  snapshot();
  const move = (u, dx, dy) => { dx = Math.round(dx); dy = Math.round(dy); if (!dx && !dy) return; for (const i of u.items) { const o = { x: i.x, y: i.y, w: i.w, h: i.h }; shiftItem(i, dx, dy); if (i.type === 'image') followParent(i, o); } };
  if (how === 'left') units.forEach(u => move(u, all.x - u.b.x, 0));
  else if (how === 'right') units.forEach(u => move(u, all.x + all.w - u.b.x - u.b.w, 0));
  else if (how === 'cx') units.forEach(u => move(u, all.x + all.w / 2 - u.b.x - u.b.w / 2, 0));
  else if (how === 'top') units.forEach(u => move(u, 0, all.y - u.b.y));
  else if (how === 'bottom') units.forEach(u => move(u, 0, all.y + all.h - u.b.y - u.b.h));
  else if (how === 'cy') units.forEach(u => move(u, 0, all.y + all.h / 2 - u.b.y - u.b.h / 2));
  else if (how === 'dx' || how === 'dy') {
    // skrajne elementy zostają, środkowe dostają równe odstępy
    const P = how === 'dx' ? 'x' : 'y', S = how === 'dx' ? 'w' : 'h';
    const us = units.slice().sort((p, q) => p.b[P] + p.b[S] / 2 - q.b[P] - q.b[S] / 2);
    const first = us[0].b, last = us[us.length - 1].b, span = last[P] + last[S] - first[P];
    const gap = (span - us.reduce((t, u) => t + u.b[S], 0)) / (us.length - 1);
    let at = first[P] + first[S] + gap;
    for (const u of us.slice(1, -1)) { const d = at - u.b[P]; move(u, P === 'x' ? d : 0, P === 'y' ? d : 0); at += u.b[S] + gap; }
  }
  else if (how === 'sameH' || how === 'sameW') sameSize(units, how === 'sameH' ? 'h' : 'w');
  // nic się nie ruszyło (np. już wyrównane): bez kroku cofania i bez zapisu
  const same = (p, q) => Math.abs(p - q) < .01;
  if (moved.every(i => { const o = before.get(i.id); return same(o.x, i.x) && same(o.y, i.y) && same(o.w, i.w) && same(o.h, i.h); })) { undoStack.pop(); redoStack.push(...redo0); nod(); return; }
  drawAll(); changed(); glide(moved, before); nod();
}
const ALT = isMac ? '⌥' : 'Alt+', ALTSH = isMac ? '⌥⇧' : 'Alt+Shift+';
function arrangeRows() {
  return [
    [_t('Ułóż w rzędach'), arrange, 'A'],
    '-',
    [_t('Wspólna wysokość'), () => alignSel('sameH')],
    [_t('Wspólna szerokość'), () => alignSel('sameW')],
    '-',
    [_t('Wyrównaj do lewej'), () => alignSel('left'), ALT + 'A'],
    [_t('Wyrównaj do osi pionowej'), () => alignSel('cx'), ALT + 'V'],
    [_t('Wyrównaj do prawej'), () => alignSel('right'), ALT + 'D'],
    [_t('Wyrównaj do góry'), () => alignSel('top'), ALT + 'W'],
    [_t('Wyrównaj do osi poziomej'), () => alignSel('cy'), ALT + 'H'],
    [_t('Wyrównaj do dołu'), () => alignSel('bottom'), ALT + 'S'],
    '-',
    [_t('Równe odstępy w poziomie'), () => alignSel('dx'), ALTSH + 'H'],
    [_t('Równe odstępy w pionie'), () => alignSel('dy'), ALTSH + 'V'],
  ];
}
// pasek wyrównywania przy zaznaczeniu: sam się pojawia nad wspólną ramką, gdy zaznaczone są co najmniej dwa elementy;
// leży poza płótnem (stała wielkość na ekranie), chowa się na czas przeciągania i ruchu widoku
const ABAR = [['left', 'A'], ['cx', 'V'], ['right', 'D'], ['top', 'W'], ['cy', 'H'], ['bottom', 'S'], null, ['dx', 'H', 1], ['dy', 'V', 1]];
const ABAR_T = { left: 'Wyrównaj do lewej', cx: 'Wyrównaj do osi pionowej', right: 'Wyrównaj do prawej', top: 'Wyrównaj do góry', cy: 'Wyrównaj do osi poziomej', bottom: 'Wyrównaj do dołu', dx: 'Równe odstępy w poziomie', dy: 'Równe odstępy w pionie' };
let abarDown = false, abarMove = false;
function initAbar() {
  const bar = $('#abar'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', _t('Ułóż i wyrównaj'));
  for (const r of ABAR) {
    if (!r) { const sp = document.createElement('span'); sp.className = 'sp'; bar.appendChild(sp); continue; }
    const b = document.createElement('button'); b.className = 'ib'; b.dataset.how = r[0]; b.innerHTML = IC['al_' + r[0]]; b.title = _t(ABAR_T[r[0]]) + ' (' + (r[2] ? ALTSH : ALT) + r[1] + ')';
    b.onclick = () => { reactBtn = b; try { alignSel(r[0]); } finally { reactBtn = null; } };
    bar.appendChild(b);
  }
  bar.addEventListener('mousedown', e => e.preventDefault());   // kliknięcie myszą nie zabiera fokusu płótnu (skróty działają dalej)
  bar.addEventListener('pointerleave', updateAbar);
  bar.addEventListener('contextmenu', e => e.preventDefault());
  // kółko i gładzik nad paskiem działają jak nad płótnem (pasek leży poza nim, więc przekazujemy zdarzenie)
  bar.addEventListener('wheel', e => { e.preventDefault(); main.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
  main.addEventListener('pointerdown', () => { abarDown = true; updateAbar(); }, true);
  const up = () => { if (!abarDown) return; abarDown = false; setTimeout(updateAbar); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  if (window.ResizeObserver) new ResizeObserver(() => updateAbar()).observe(main);
}
function updateAbar() {
  const bar = $('#abar'); if (!bar || !board) return;
  const list = tool === 'select' && !abarDown && !abarMove && $('#menu').style.display !== 'block' ? selItems().filter(i => !isSoft(i)) : [];
  if (list.length < 2) { bar.classList.remove('on'); return; }
  if (bar.classList.contains('on') && bar.matches(':hover')) return;   // pod kursorem stoi w miejscu, żeby kolejne kliknięcie trafiło w ten sam przycisk
  const b = bbox(list), v = board.view, r = main.getBoundingClientRect(), w = bar.offsetWidth, h = bar.offsetHeight;
  const x1 = r.left + v.x + b.x * v.z, y1 = r.top + v.y + b.y * v.z, x2 = x1 + b.w * v.z, y2 = y1 + b.h * v.z;
  if (x2 < r.left || x1 > r.right || y2 < r.top || y1 > r.bottom) { bar.classList.remove('on'); return; }   // zaznaczenia nie widać — paska też nie
  // nad zaznaczeniem; gdy brak tam miejsca — pod nim; gdy zaznaczenie wypełnia płótno od góry do dołu — u góry płótna
  let top = y1 - 20 - h; if (top < r.top + 8) top = y2 + 20; if (top + h > r.bottom - 8) top = r.top + 8;
  bar.style.left = Math.round(Math.max(r.left + 8, Math.min(r.right - w - 8, (x1 + x2) / 2 - w / 2))) + 'px'; bar.style.top = Math.round(top) + 'px';
  bar.classList.add('on');
}
function showArrangeMenu(x, y) {
  if (x != null) { showMenu(x, y, arrangeRows()); return; }
  const r = $('#arrangeBtn').getBoundingClientRect(); showMenu(r.left, r.bottom + 6, arrangeRows());
  const m = $('#menu'); m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8)) + 'px';
}

/* ---------- przyciąganie (jak w Blacie w przeglądarce: snapMove, spacingSnap, resizeBox) ---------- */
// Do krawędzi i środków innych elementów na ekranie oraz do równych odstępów; ⌥ / Alt w trakcie przeciągania wyłącza.
const SNAP_PX = 6;   // próg na ekranie
function guideLayer() { let g = $('#guides'); if (!g) { g = document.createElement('div'); g.id = 'guides'; world.appendChild(g); } return g; }
function clearGuides() { const g = $('#guides'); if (g) g.innerHTML = ''; }
// Linie i odstępy innych elementów liczymy raz na przeciąganie (w trakcie się nie zmieniają) — przy setkach
// obrazów na ekranie liczenie odstępów co ruch myszy byłoby za wolne.
let snapCache = null;
function snapTargets(exclude) {
  if (snapCache && snapCache.ex === exclude && snapCache.z === board.view.z && snapCache.vx === board.view.x && snapCache.vy === board.view.y) return snapCache.t;
  const v = board.view, x0 = -v.x / v.z, y0 = -v.y / v.z, x1 = x0 + main.clientWidth / v.z, y1 = y0 + main.clientHeight / v.z;
  const xs = [], ys = [], boxes = [];
  for (const o of board.items) {
    if (exclude.has(o.id) || isSoft(o)) continue;
    if (o.x > x1 || o.x + o.w < x0 || o.y > y1 || o.y + o.h < y0) continue;   // tylko to, co widać
    xs.push({ v: o.x, b: o }, { v: o.x + o.w / 2, b: o }, { v: o.x + o.w, b: o });
    ys.push({ v: o.y, b: o }, { v: o.y + o.h / 2, b: o }, { v: o.y + o.h, b: o });
    if (o.type !== 'frame') boxes.push(o);
  }
  const t = { xs, ys, boxes, gaps: {} };
  snapCache = { ex: exclude, z: v.z, vx: v.x, vy: v.y, t };
  return t;
}
function bestSnap(ours, targets, th) {
  let best = null;
  for (const o of ours) for (const t of targets) { const d = t.v - o; if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, v: t.v, b: t.b }; }
  return best;
}
// taki sam odstęp jak między innymi elementami w rzędzie (kolumnie) albo dokładnie pośrodku między sąsiadami
function spacingSnap(axis, box, boxes, th) {
  const P = axis, S = axis === 'x' ? 'w' : 'h', Q = axis === 'x' ? 'y' : 'x', T = axis === 'x' ? 'h' : 'w';
  const overlap = (a, b) => a[Q] < b[Q] + b[T] && a[Q] + a[T] > b[Q];
  const memo = (snapCache && snapCache.t.boxes === boxes) ? snapCache.t.gaps : {};
  let gaps = memo[axis];
  if (!gaps) {
    gaps = memo[axis] = [];
    for (const a of boxes) {
      let best = null;
      for (const b of boxes) { if (a === b || !overlap(a, b) || b[P] < a[P] + a[S]) continue; const g = b[P] - (a[P] + a[S]); if (!best || g < best.g) best = { g, a, b }; }
      if (best && best.g > 0 && best.g < 2000) gaps.push(best);
    }
  }
  const line = boxes.filter(o => overlap(o, box)), c = box[P] + box[S] / 2;
  const before = line.filter(o => o[P] + o[S] <= c).sort((a, b) => b[P] + b[S] - (a[P] + a[S]))[0];
  const after = line.filter(o => o[P] >= c).sort((a, b) => a[P] - b[P])[0];
  let res = null;
  const consider = (target, info) => { const d = target - box[P]; if (Math.abs(d) <= th && (!res || Math.abs(d) < Math.abs(res.d))) res = { d, ...info }; };
  if (before && after) consider((before[P] + before[S] + after[P] - box[S]) / 2, { kind: 'center', before, after });
  for (const gp of gaps) {
    if (before) consider(before[P] + before[S] + gp.g, { kind: 'gap', n: before, side: 'before', gp });
    if (after) consider(after[P] - gp.g - box[S], { kind: 'gap', n: after, side: 'after', gp });
  }
  return res;
}
function drawGuide(dir, v, a, b) {
  const g = document.createElement('div'), pad = 12 / board.view.z, t = 1 / board.view.z;
  g.className = 'gd';
  if (dir === 'v') { const y0 = Math.min(a.y, b.y) - pad, y1 = Math.max(a.y + a.h, b.y + b.h) + pad; Object.assign(g.style, { left: v - t / 2 + 'px', top: y0 + 'px', width: t + 'px', height: y1 - y0 + 'px' }); }
  else { const x0 = Math.min(a.x, b.x) - pad, x1 = Math.max(a.x + a.w, b.x + b.w) + pad; Object.assign(g.style, { top: v - t / 2 + 'px', left: x0 + 'px', height: t + 'px', width: x1 - x0 + 'px' }); }
  guideLayer().appendChild(g);
}
// odcinek z kreseczkami na końcach pokazujący odstęp między a i b (a przed b)
function drawGap(axis, a, b) {
  const g = document.createElement('div'), t = 1 / board.view.z; g.className = 'gd gap ' + (axis === 'x' ? 'h' : 'v'); g.style.setProperty('--t', t + 'px');
  if (axis === 'x') { const y = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2, x0 = a.x + a.w; Object.assign(g.style, { left: x0 + 'px', top: y - t / 2 + 'px', width: b.x - x0 + 'px', height: t + 'px' }); }
  else { const x = (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2, y0 = a.y + a.h; Object.assign(g.style, { top: y0 + 'px', left: x - t / 2 + 'px', height: b.y - y0 + 'px', width: t + 'px' }); }
  guideLayer().appendChild(g);
}
function drawSpacing(axis, s, box) {
  if (s.kind === 'center') { drawGap(axis, s.before, box); drawGap(axis, box, s.after); }
  else { if (s.side === 'before') drawGap(axis, s.n, box); else drawGap(axis, box, s.n); drawGap(axis, s.gp.a, s.gp.b); }
}
function snapMove(box, exclude, noSnap) {
  clearGuides();
  if (noSnap) return { ...box, x: Math.round(box.x), y: Math.round(box.y) };
  const th = SNAP_PX / board.view.z, { xs, ys, boxes } = snapTargets(exclude);
  let { x, y } = box;
  const ax = bestSnap([x, x + box.w / 2, x + box.w], xs, th), ay = bestSnap([y, y + box.h / 2, y + box.h], ys, th);
  const gx = spacingSnap('x', box, boxes, th);
  const useGx = gx && (!ax || Math.abs(gx.d) < Math.abs(ax.d) - .01);   // wyrównanie krawędzi wygrywa przy remisie
  if (useGx) x += gx.d; else if (ax) x += ax.d;
  const gy = spacingSnap('y', { ...box, x }, boxes, th);
  const useGy = gy && (!ay || Math.abs(gy.d) < Math.abs(ay.d) - .01);
  if (useGy) y += gy.d; else if (ay) y += ay.d;
  // kratka: oś, której nie przyciągnął inny element, staje lewym górnym narożnikiem na kratce
  if (gridOn()) { if (!useGx && !ax) x = gsnap(x); if (!useGy && !ay) y = gsnap(y); }
  const out = { ...box, x: Math.round(x), y: Math.round(y) };
  if (useGx) drawSpacing('x', gx, out); else if (ax) drawGuide('v', ax.v, out, ax.b);
  if (useGy) drawSpacing('y', gy, out); else if (ay) drawGuide('h', ay.v, out, ay.b);
  return out;
}
// Zmiana rozmiaru za narożnik c ('tl', 'tr', 'bl', 'br'): przeciwległy narożnik stoi, przeciągany przyciąga się do linii innych.
function resizeCorner(b0, c, mx, my, exclude, keepRatio, minW, noSnap, only) {
  const sx = c[1] === 'r' ? 1 : -1, sy = c[0] === 'b' ? 1 : -1;
  const ax = sx > 0 ? b0.x : b0.x + b0.w, ay = sy > 0 ? b0.y : b0.y + b0.h;   // narożnik, który stoi
  // odbicie do przypadku „prawy dolny” względem stojącego narożnika, a potem z powrotem
  const r = resizeBox({ x: 0, y: 0, w: b0.w, h: b0.h }, (mx - ax) * sx, (my - ay) * sy, exclude, keepRatio, minW, noSnap, { ax, ay, sx, sy }, only);
  return { x: sx > 0 ? ax : ax - r.w, y: sy > 0 ? ay : ay - r.h, w: r.w, h: r.h };
}
// zmiana rozmiaru za prawy dolny róg: lewy górny stoi, prawy dolny przyciąga się do linii innych elementów
// (fr: odbicie z resizeCorner — przeciągany narożnik w układzie świata to ax + sx·x, ay + sy·y)
// only: 'x' albo 'y' — przyciąga się tylko ta oś (uchwyt na środku boku ramki)
function resizeBox(b0, mx, my, exclude, keepRatio, minW, noSnap, fr, only) {
  fr = fr || { ax: 0, ay: 0, sx: 1, sy: 1 };
  const toW = (v, a, s) => fr[a] + fr[s] * v, toL = (v, a, s) => (v - fr[a]) * fr[s];
  clearGuides();
  let sx = null, sy = null;
  if (!noSnap) {
    const th = SNAP_PX / board.view.z, { xs, ys } = snapTargets(exclude);
    sx = only === 'y' ? null : bestSnap([toW(mx, 'ax', 'sx')], xs, th); sy = only === 'x' ? null : bestSnap([toW(my, 'ay', 'sy')], ys, th);
    if (sx) mx = toL(toW(mx, 'ax', 'sx') + sx.d, 'ax', 'sx'); if (sy) my = toL(toW(my, 'ay', 'sy') + sy.d, 'ay', 'sy');
    // kratka: przeciągany narożnik na najbliższy węzeł, w osi, której nie przyciągnął inny element
    if (gridOn() && !(keepRatio && (sx || sy))) {
      const cx = toW(mx, 'ax', 'sx'), cy = toW(my, 'ay', 'sy');
      if (!sx && only !== 'y') { const v = gsnap(cx); sx = { d: v - cx, v, grid: true }; mx = toL(v, 'ax', 'sx'); }
      if (!sy && only !== 'x') { const v = gsnap(cy); sy = { d: v - cy, v, grid: true }; my = toL(v, 'ay', 'sy'); }
    }
  }
  let w = Math.max(minW, mx - b0.x), h = Math.max(minW, my - b0.y);
  if (keepRatio) {
    const r = b0.w / b0.h;
    if (sx && (!sy || Math.abs(sx.d) <= Math.abs(sy.d))) h = w / r;
    else if (sy) w = h * r;
    else { const k = Math.max(w / b0.w, h / b0.h); w = b0.w * k; h = b0.h * k; }
    if (w < minW) { w = minW; h = w / r; }
  }
  const out = { x: b0.x, y: b0.y, w, h };
  const wb = { x: fr.sx > 0 ? fr.ax : fr.ax - w, y: fr.sy > 0 ? fr.ay : fr.ay - h, w, h };   // ramka w świecie (do linii pomocniczych)
  if (sx && !sx.grid && Math.abs(sx.v - toW(w, 'ax', 'sx')) < .75) drawGuide('v', sx.v, wb, sx.b);
  if (sy && !sy.grid && Math.abs(sy.v - toW(h, 'ay', 'sy')) < .75) drawGuide('h', sy.v, wb, sy.b);
  return out;
}
// wspólna ramka kilku zaznaczonych, z uchwytem do skalowania wszystkich naraz
// uchwyty zmiany rozmiaru we wszystkich czterech narożnikach; stała wielkość na ekranie w każdym powiększeniu
// ramka ma też uchwyty na środkach boków (t, b, l, r): przesuwają tylko jeden bok
const CORNERS = ['tl', 'tr', 'bl', 'br'], EDGES = ['t', 'b', 'l', 'r'];
function addHandles(el, edges) { for (const c of edges ? [...CORNERS, ...EDGES] : CORNERS) { const h = document.createElement('span'); h.className = 'hd ' + c; h.dataset.c = c; el.appendChild(h); } }
function scaleHandles(el) {
  const k = 1 / board.view.z, sw = parseFloat(el.style.width) * board.view.z, sh = parseFloat(el.style.height) * board.view.z;
  for (const h of el.querySelectorAll('.hd')) {
    const c = h.dataset.c; h.style.transform = 'scale(' + k + ')';
    h.style.transformOrigin = '50% 50%';   // środek uchwytu stoi na krawędzi, skalujemy wokół niego
    if (c.length === 1) h.style.display = (c === 't' || c === 'b' ? sw : sh) < 56 ? 'none' : '';   // na małej ramce zostają same narożniki
  }
}
function updateGbox() {
  let g = $('#gbox');
  const list = drag && drag.kind === 'gresize' ? null : selItems().filter(i => !isSoft(i));
  updateAbar();
  if (list && (list.length < 2 || tool !== 'select')) { if (g) g.style.display = 'none'; return; }
  if (!g) { g = document.createElement('div'); g.id = 'gbox'; addHandles(g); world.appendChild(g); }
  const b = list ? bbox(list) : drag.cur, k = 1 / board.view.z;
  Object.assign(g.style, { display: 'block', left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', zIndex: 100000 });
  g.style.setProperty('--k', k); scaleHandles(g);
}

/* ---------- widok ---------- */
function zoomAt(f, cx, cy) {
  const v = board.view, r = main.getBoundingClientRect();
  if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
  const nz = Math.max(0.05, Math.min(8, v.z * f)), k = nz / v.z;
  v.x = cx - r.left - (cx - r.left - v.x) * k; v.y = cy - r.top - (cy - r.top - v.y) * k; v.z = nz;
  applyView(); changedView();
}
function fit(list) {
  list = list || board.items; if (!list.length) return;
  const b = bbox(list), r = main.getBoundingClientRect(), pad = 60;
  const z = Math.max(0.05, Math.min(2, Math.min((r.width - 2 * pad) / b.w, (r.height - 2 * pad) / b.h)));
  board.view = { z, x: r.width / 2 - (b.x + b.w / 2) * z, y: r.height / 2 - (b.y + b.h / 2) * z };
  applyView(); changedView();
}
let viewT = 0;
function changedView() { clearTimeout(viewT); viewT = setTimeout(() => { viewT = 0; dirty = true; saveNow(); }, 1500); }   // widok zapisujemy po cichu

/* ---------- myszka ---------- */
let drag = null, spaceDown = false;
main.addEventListener('pointerdown', e => {
  if (e.target.closest('input')) return;
  const em = !e.button && !e.altKey && !e.shiftKey && !e.metaKey && !e.ctrlKey && tool === 'select' && e.target.closest('.emo span');
  if (em) { const o = byId(em.closest('.it').dataset.id); if (o) { e.preventDefault(); hideMenu(); toggleEmoji(em.dataset.e, [o]); return; } }
  const it = e.target.closest('.it'), item = it && byId(it.dataset.id);
  if (item && item.type === 'note' && els.get(item.id).isContentEditable) return;
  main.focus({ preventScroll: true });
  hideMenu();
  const w = toWorld(e.clientX, e.clientY);
  if (e.button === 1 || spaceDown || (e.button === 0 && e.altKey && !item && !e.target.classList.contains('hd') && tool !== 'shape')) {   // ⌥ na uchwycie: skalowanie bez przyciągania
    drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: board.view.x, vy: board.view.y }; main.classList.add('panning');
  } else if (e.button !== 0) return;
  else if (e.target.classList.contains('ae') && item) drag = { kind: 'aend', o: item, end: e.target.dataset.e, moved: false, sx: e.clientX, sy: e.clientY };   // koniec zaznaczonej strzałki
  else if (tool === 'shape') {
    const K = KINDS[shapeSt.k][0], c = PENS[shapeSt.c][0], sw = SHAPE_W[shapeSt.w], redo0 = redoStack.slice(), q = gridPt(w, e);
    snapshot(); sel.clear();
    const z = Math.max(0, ...board.items.map(i => i.z || 0)) + 1;
    if (K === 'arrow' || K === 'line') {
      const an = e.altKey ? null : anchorAt(w), o = { id: uid(), type: 'arrow', x1: q.x, y1: q.y, x2: q.x, y2: q.y, a: an ? { id: an.id } : null, b: null, c, sw, head: K === 'arrow', z };
      board.items.push(o); drawAll();
      drag = { kind: 'aend', o, end: 'b', moved: false, isNew: true, redo0, sx: e.clientX, sy: e.clientY };
    } else {
      const o = { id: uid(), type: 'shape', kind: K, x: q.x, y: q.y, w: 1, h: 1, c, sw, z };
      board.items.push(o); drawAll();
      drag = { kind: 'newshape', o, ox: q.x, oy: q.y, redo0 };
    }
  }
  else if (tool === 'note') {
    // to samo kliknięcie przeniosłoby zaraz fokus z nowej notatki na płótno, a pusta notatka bez fokusu znika
    main.addEventListener('mousedown', ev => ev.preventDefault(), { once: true, capture: true });
    addNote(w); setTool('select'); return;
  }
  else if (tool === 'pen' && gum) { drag = { kind: 'gum', snap: false }; if (eraseAt(w.x, w.y)) drag.snap = true; }
  else if (tool === 'pen') {
    const P = PENS[penSt.c], sw = penPx(penSt.c, penSt.w) / board.view.z;
    const live = document.createElement('div'); live.className = 'it drawing live';
    live.innerHTML = '<svg fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="' + P[0] + '" stroke-width="' + sw + '"' + (P[2] ? ' style="opacity:.45;mix-blend-mode:multiply"' : '') + '/></svg>';
    world.appendChild(live); sel.clear(); drawAll();
    drag = { kind: 'pen', pts: [[w.x, w.y]], sw, c: P[0], hl: !!P[2], live };
  }
  else if (tool === 'frame') { const redo0 = redoStack.slice(); snapshot(); const q = gridPt(w, e), f = { id: uid(), type: 'frame', x: q.x, y: q.y, w: 1, h: 1, name: _t('Ramka'), z: 0 }; board.items.push(f); sel = new Set([f.id]); drawAll(); drag = { kind: 'newframe', f, ox: q.x, oy: q.y, redo0 }; }
  else if (e.target.classList.contains('hd') && e.target.closest('#gbox')) {
    // skalowanie kilku zaznaczonych naraz: wszystko (z zawartością ramek i kreskami) rośnie od lewego górnego rogu
    const ms = movingSet(), list = [...ms].map(byId).filter(Boolean), b0 = bbox(list.filter(i => !isSoft(i)));
    // najmniejszy element nie schodzi poniżej 24 px (chyba że już był mniejszy — wtedy nie zmniejszamy wcale)
    const minDim = Math.min(...list.filter(i => !isSoft(i)).map(i => Math.min(i.w, i.type === 'note' ? i.w : i.h)));
    const c = e.target.dataset.c || 'br', cx = c[1] === 'r' ? b0.x + b0.w : b0.x, cy = c[0] === 'b' ? b0.y + b0.h : b0.y;
    drag = { kind: 'gresize', moved: false, b0, cur: b0, c, kMin: Math.min(1, 24 / minDim), gx: cx - w.x, gy: cy - w.y, ms, start: list.map(o => [o, o.x, o.y, o.w, o.h, o.sw, o.x1, o.y1, o.x2, o.y2]) };
  }
  else if (e.target.classList.contains('hd') && item) {
    // uchwyt na środku boku (jedna litera): chwyt liczy się tylko w osi tego boku
    const c = e.target.dataset.c || 'br', cx = c.length === 1 ? (c === 'r' ? item.x + item.w : c === 'l' ? item.x : w.x) : c[1] === 'r' ? item.x + item.w : item.x,
      cy = c.length === 1 ? (c === 'b' ? item.y + item.h : c === 't' ? item.y : w.y) : c[0] === 'b' ? item.y + item.h : item.y;
    drag = { kind: 'resize', moved: false, item, c, x0: item.x, y0: item.y, w0: item.w, h0: item.h, ratio: item.type === 'image' ? item.w / item.h : 0,
      gx: cx - w.x, gy: cy - w.y, kids: kidsOf(item.id).map(k => [k, k.x, k.y, k.w, k.h, k.sw]) };
    drag.ex = new Set([item.id, ...drag.kids.map(c => c[0].id)]);   // raz na przeciąganie (snapCache)
  } else if (item) {
    if (e.shiftKey || e.metaKey || e.ctrlKey) { sel.has(item.id) ? sel.delete(item.id) : sel.add(item.id); }
    else if (!sel.has(item.id)) sel = new Set([item.id]);
    // ramka przesuwa się razem z tym, co w niej leży
    const moving = movingSet(), start = [...moving].map(id => { const o = byId(id); return [o, o.x, o.y, o.x1, o.y1, o.x2, o.y2]; });
    const solid = start.map(s => s[0]).filter(o => !isSoft(o));   // sama kreska: przyciąga się jej prostokąt
    drag = { kind: 'move', ox: w.x, oy: w.y, start, moved: false, moving, box0: bbox(solid.length ? solid : start.map(s => s[0])) };
    drawAll();
  } else {
    if (!e.shiftKey) sel.clear();
    drag = { kind: 'marq', ox: w.x, oy: w.y, sx: e.clientX, sy: e.clientY, base: new Set(sel) };
    drawAll();
  }
  try { main.setPointerCapture(e.pointerId); } catch (er) {}   // sztuczne zdarzenia sprawdzianów nie mają prawdziwego wskaźnika
});
main.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!(e.buttons & 7)) { endDrag(); return; }
  const w = toWorld(e.clientX, e.clientY);
  if (drag.kind === 'pan') { board.view.x = drag.vx + e.clientX - drag.sx; board.view.y = drag.vy + e.clientY - drag.sy; applyView(); }
  else if (drag.kind === 'gum') { if (eraseAt(w.x, w.y, drag.snap)) drag.snap = true; }
  else if (drag.kind === 'pen') {
    const p = drag.pts, r2 = v => Math.round(v * 10) / 10;
    if (e.shiftKey) drag.pts = [p[0], [r2(w.x), r2(w.y)]];
    else for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) {
      const q = toWorld(ev.clientX, ev.clientY), l = p[p.length - 1];
      if (Math.hypot(q.x - l[0], q.y - l[1]) * board.view.z >= 1.5) p.push([r2(q.x), r2(q.y)]);
    }
    drag.live.querySelector('path').setAttribute('d', penPath(drag.pts));
  }
  else if (drag.kind === 'move') {
    if (drag.moved && api.dragOut && outOfWindow(e)) { const list = outImages(drag.moving); if (list.length) { dragOutNow(e, list); return; } }
    let dx = w.x - drag.ox, dy = w.y - drag.oy;
    if (!drag.moved && Math.hypot(dx, dy) * board.view.z < 3) return;
    if (!drag.moved && drag.start.every(([o]) => o.type === 'arrow' && o.a && o.b)) return;   // strzałka przyczepiona z obu stron stoi przy swoich elementach
    if (!drag.moved) { drag.moved = true; drag.redo0 = redoStack.slice(); snapshot(); }
    const b = snapMove({ ...drag.box0, x: drag.box0.x + dx, y: drag.box0.y + dy }, drag.moving, e.altKey);   // ⌥ / Alt: bez przyciągania
    dx = b.x - drag.box0.x; dy = b.y - drag.box0.y;
    for (const [o, x, y, x1, y1, x2, y2] of drag.start) { if (o.type === 'arrow') { o.x1 = x1 + dx; o.y1 = y1 + dy; o.x2 = x2 + dx; o.y2 = y2 + dy; } else { o.x = Math.round(x + dx); o.y = Math.round(y + dy); } drawItem(o); }
    updateGbox();
  } else if (drag.kind === 'gresize') {
    if (!drag.moved) { drag.moved = true; snapshot(); }
    const b0 = drag.b0, c = drag.c, nb = resizeCorner(b0, c, w.x + drag.gx, w.y + drag.gy, drag.ms, true, 24, e.altKey), k = Math.max(drag.kMin, nb.w / b0.w);
    if (nb.w / b0.w < drag.kMin) clearGuides();   // przy dolnej granicy ramka nie stoi na linii, do której przyciągnęło
    const W = b0.w * k, H = b0.h * k, X = c[1] === 'r' ? b0.x : b0.x + b0.w - W, Y = c[0] === 'b' ? b0.y : b0.y + b0.h - H;   // przeciwległy narożnik stoi
    drag.cur = { x: X, y: Y, w: W, h: H };
    for (const [o, x, y, ow, oh, sw, x1, y1, x2, y2] of drag.start) {
      if (o.type === 'arrow') { o.x1 = X + (x1 - b0.x) * k; o.y1 = Y + (y1 - b0.y) * k; o.x2 = X + (x2 - b0.x) * k; o.y2 = Y + (y2 - b0.y) * k; drawItem(o); continue; }
      o.x = X + (x - b0.x) * k; o.y = Y + (y - b0.y) * k; o.w = ow * k; if (o.type !== 'note') o.h = oh * k; if (o.type === 'shape') o.sw = sw * k; drawItem(o);
    }
    updateGbox();
  } else if (drag.kind === 'resize') {
    if (!drag.moved) { drag.moved = true; snapshot(); }   // krok cofania dopiero przy prawdziwej zmianie rozmiaru
    const it = drag.item, note = it.type === 'note', ed = drag.c.length === 1 ? drag.c : '', edH = ed === 'l' || ed === 'r', edV = ed === 't' || ed === 'b';
    // notatka: wysokość z tekstu, zmienia się tylko szerokość; środek boku: ten sam rachunek co narożnik, ale druga oś stoi
    const c = ed ? (ed === 'l' ? 'bl' : ed === 't' ? 'tr' : 'br') : note ? 'b' + drag.c[1] : drag.c;
    const nb = resizeCorner({ x: drag.x0, y: drag.y0, w: drag.w0, h: drag.h0 }, c, edV ? drag.x0 + drag.w0 : w.x + drag.gx, note || edH ? drag.y0 + drag.h0 : w.y + drag.gy, drag.ex, !!drag.ratio, note ? 80 : 24, e.altKey, edH ? 'x' : edV ? 'y' : undefined);   // karteczka węższa niż 80 px nie mieści tekstu
    if (!edV) { it.w = Math.round(nb.w); it.x = Math.round(c[1] === 'r' ? drag.x0 : drag.x0 + drag.w0 - it.w); }
    if (!note && !edH) { it.h = Math.round(nb.h); it.y = Math.round(c[0] === 'b' ? drag.y0 : drag.y0 + drag.h0 - it.h); }
    drawItem(it);
    const k = it.w / drag.w0; for (const [kd, x, y, cw, ch, csw] of drag.kids) { kd.x = it.x + (x - drag.x0) * k; kd.y = it.y + (y - drag.y0) * k; kd.w = cw * k; kd.h = ch * k; if (kd.type === 'shape') kd.sw = csw * k; drawItem(kd); }
  } else if (drag.kind === 'aend') {
    // koniec strzałki: przyczepia się do elementu pod kursorem (⌥ / Alt: nie), Shift prostuje względem drugiego końca
    const o = drag.o, E = drag.end, oth = E === 'a' ? 'b' : 'a';
    if (!drag.moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 3) return; drag.moved = true; if (!drag.isNew) snapshot(); }
    // element szukamy pod kursorem (przyciąganie do elementu wygrywa); kratka dopiero dla wolnego końca
    const raw = e.shiftKey ? snap45(E === 'a' ? [o.x2, o.y2] : [o.x1, o.y1], w) : w;
    const an = e.altKey ? null : anchorAt(raw, o[oth] ? new Set([o[oth].id]) : null), p = an || e.shiftKey ? raw : gridPt(w, e);
    o[E] = an ? { id: an.id } : null;
    if (E === 'a') { o.x1 = p.x; o.y1 = p.y; } else { o.x2 = p.x; o.y2 = p.y; }
    drawItem(o); snapHi(an && an.id);
  } else if (drag.kind === 'newshape') {
    const o = drag.o, q = gridPt(w, e); let dx = q.x - drag.ox, dy = q.y - drag.oy;
    if (e.shiftKey) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = (dx < 0 ? -1 : 1) * m; dy = (dy < 0 ? -1 : 1) * m; }   // kwadrat, koło
    o.x = Math.min(drag.ox, drag.ox + dx); o.y = Math.min(drag.oy, drag.oy + dy); o.w = Math.abs(dx); o.h = Math.abs(dy); drawItem(o);
  } else if (drag.kind === 'newframe') {
    const f = drag.f, w = gridPt(toWorld(e.clientX, e.clientY), e); f.x = Math.min(drag.ox, w.x); f.y = Math.min(drag.oy, w.y); f.w = Math.abs(w.x - drag.ox); f.h = Math.abs(w.y - drag.oy); drawItem(f);
  } else if (drag.kind === 'marq') {
    const m = $('#marq'), r = main.getBoundingClientRect();
    const x1 = Math.min(drag.sx, e.clientX) - r.left, y1 = Math.min(drag.sy, e.clientY) - r.top;
    Object.assign(m.style, { display: 'block', left: x1 + 'px', top: y1 + 'px', width: Math.abs(e.clientX - drag.sx) + 'px', height: Math.abs(e.clientY - drag.sy) + 'px' });
    const q = { x: Math.min(drag.ox, w.x), y: Math.min(drag.oy, w.y), w: Math.abs(w.x - drag.ox), h: Math.abs(w.y - drag.oy) };
    sel = new Set(drag.base);
    for (const o of board.items) if (o.x < q.x + q.w && o.x + o.w > q.x && o.y < q.y + q.h && o.y + o.h > q.y && (o.type !== 'frame' || (o.x >= q.x && o.y >= q.y && o.x + o.w <= q.x + q.w && o.y + o.h <= q.y + q.h))) sel.add(o.id);
    for (const o of board.items) els.get(o.id).classList.toggle('sel', sel.has(o.id));
  }
});
function endDrag() {
  if (abarDown) { abarDown = false; setTimeout(updateAbar); }   // także gdy puszczenie przycisku zginęło poza oknem
  if (!drag) return;
  const d = drag; drag = null;
  main.classList.remove('panning'); $('#marq').style.display = 'none'; clearGuides(); snapCache = null;
  if (d.kind === 'pan') changedView();
  if (d.kind === 'pen') {
    d.live.remove();
    const len = d.pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - d.pts[i - 1][0], p[1] - d.pts[i - 1][1]) : 0, 0);
    if (len * board.view.z >= 3) makeDrawing(d.pts, d.sw, d.c, d.hl);
  }
  if (d.kind === 'move' && d.moved) {
    reparent(new Set(d.start.map(([o]) => o.id)));
    changed(); frameCounts();
  }
  if (d.kind === 'resize' && d.moved) { if (d.item.type === 'shape') reparent(new Set([d.item.id])); changed(); drawItem(d.item); frameCounts(); }
  if (d.kind === 'gresize' && d.moved) {
    for (const [o] of d.start) { if (o.type === 'arrow') continue; o.x = Math.round(o.x); o.y = Math.round(o.y); o.w = Math.max(1, Math.round(o.w)); if (o.type !== 'note') o.h = Math.max(1, Math.round(o.h)); }
    changed(); frameCounts();
  }
  // nowa strzałka albo kształt za krótki (samo kliknięcie): jakby go nie było
  const drop = o => { board.items = board.items.filter(i => i !== o); undoStack.pop(); redoStack.length = 0; redoStack.push(...d.redo0); };
  if (d.kind === 'aend') {
    snapHi(null);
    const o = d.o;
    if (d.isNew && (!d.moved || Math.hypot(o.x2 - o.x1, o.y2 - o.y1) * board.view.z < 8)) drop(o);
    else if (d.moved) changed();
  }
  if (d.kind === 'newshape') {
    const o = d.o, z = board.view.z;
    if (o.w * z < 6 || o.h * z < 6) drop(o);
    else { o.x = Math.round(o.x); o.y = Math.round(o.y); o.w = Math.round(o.w); o.h = Math.round(o.h); o.parent = imageUnder(markPts(o)); changed(); }
  }
  if (d.kind === 'newframe') {
    if (d.f.w < 20 || d.f.h < 20) { board.items = board.items.filter(i => i !== d.f); sel.clear(); undoStack.pop(); redoStack.push(...d.redo0); }   // za mała ramka: jakby jej nie było
    else { d.f.x = Math.round(d.f.x); d.f.y = Math.round(d.f.y); d.f.w = Math.round(d.f.w); d.f.h = Math.round(d.f.h); changed(); setTool('select'); renameFrame(d.f); }
  }
  drawAll();
}
main.addEventListener('pointerup', endDrag);
// fokus pola tekstowego przy krawędzi (nazwa ramki, notatka) potrafi przewinąć płótno mimo overflow:hidden;
// wtedy współrzędne kursora rozjeżdżają się z elementami — płótno zawsze wraca na zero
main.addEventListener('scroll', () => { if (main.scrollLeft || main.scrollTop) { main.scrollLeft = 0; main.scrollTop = 0; } });
main.addEventListener('pointercancel', endDrag);
main.addEventListener('dblclick', e => {
  if (tool === 'pen' || tool === 'shape') return;   // z mazakiem, gumką i kształtami dwuklik nic nie dodaje
  // przechwycony wskaźnik (setPointerCapture przy wciśnięciu) kieruje dwuklik na płótno zamiast na element pod kursorem — szukamy go sami
  const tg = e.target === main ? document.elementFromPoint(e.clientX, e.clientY) || main : e.target;
  if (!main.contains(tg)) return;
  const el = tg.closest('.it'), it = el && byId(el.dataset.id);
  if (!it) { addNote(toWorld(e.clientX, e.clientY)); return; }
  if (it.type === 'note') editNote(it);
  if (it.type === 'frame' && tg.closest('.fl')) renameFrame(it);
  if (it.type === 'image') fit([it]);
});
// kółko myszy: przybliżanie wokół kursora (albo przesuwanie — w ustawieniach); gładzik dwoma palcami: przesuwanie;
// Ctrl/⌘ + kółko albo szczypanie na gładziku: zawsze przybliżanie; Shift + kółko: przesuwanie w poziomie;
// wciśnięte kółko (środkowy przycisk), spacja albo Alt + przeciąganie: przesuwanie
// Mysz czy gładzik: ząbek kółka daje wheelDeltaY w wielokrotnościach 120 (także przy powiększeniu ekranu w Windows),
// a gładzik w Chromium ma wheelDeltaY = −3 × deltaY albo wartości ułamkowe i ruch w poziomie.
function wheelKind(e, pure) {
  let k;
  if (e.deltaMode === 1 || e.deltaMode === 2) k = 'mouse';
  else if (e.deltaX) k = 'pad';
  else { const w = e.wheelDeltaY; k = w && w % 120 === 0 && w !== -3 * e.deltaY ? 'mouse' : 'pad'; }
  if (pure) return k;
  // jeden gest = jedno rozpoznanie (bezwładność gładzika potrafi wyglądać jak kółko)
  const now = performance.now(); if (now - wheelKind.t < 220) k = wheelKind.k; wheelKind.t = now; wheelKind.k = k; return k;
}
wheelKind.t = -1e9; wheelKind.k = 'pad';   // -1e9: pierwszy ruch kółka zaraz po starcie też rozpoznany na nowo
// tło płótna: kratka z przyciąganiem albo gładkie (ustawienia; od 14.12 bez kropek — zapamiętane kropki stają się kratką);
// kratka co 20 px blatu, przy oddaleniu co 100, 500… żeby nie gęstniała; przyciąga się do tej, którą widać
const bgFrom = v => v === 'none' ? 'none' : 'grid';
let bgMode = 'grid'; try { bgMode = bgFrom(localStorage.getItem('blatBg')); } catch (e) {}
function setBg(m, temp) { bgMode = bgFrom(m); if (!temp) try { localStorage.setItem('blatBg', bgMode); } catch (e) {} applyBg(); }   // temp: sprawdziany nie zmieniają zapamiętanego ustawienia
function applyBg() { main.classList.toggle('bg-grid', bgMode === 'grid'); if (board) bgView(); }
function bgView() {
  if (bgMode === 'none') { main.style.backgroundSize = main.style.backgroundPosition = ''; return; }
  const v = board.view, s = gridStep() * v.z;
  main.style.backgroundSize = s + 'px ' + s + 'px'; main.style.backgroundPosition = v.x + 'px ' + v.y + 'px';
}
function gridStep() { let g = 20; while (g * board.view.z < 12) g *= 5; return g; }   // oczko kratki w wymiarach blatu
const gridOn = () => bgMode === 'grid';
const gsnap = v => { const g = gridStep(); return Math.round(v / g) * g; };
// punkt na najbliższym węźle kratki (gdy kratka jest włączona i nie trzymamy ⌥ / Alt)
const gridPt = (p, e) => gridOn() && !(e && e.altKey) ? { x: gsnap(p.x), y: gsnap(p.y) } : p;
let wheelMode = 'zoom'; try { if (localStorage.getItem('blatWheel') === 'pan') wheelMode = 'pan'; } catch (e) {}
function setWheelMode(m) { wheelMode = m; try { localStorage.setItem('blatWheel', m); } catch (e) {} wheelTexts(); tip(m === 'zoom' ? _t('Kółko myszy przybliża') : _t('Kółko myszy przesuwa')); }
main.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) { const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; zoomAt(Math.exp(-Math.max(-120, Math.min(120, d)) / (Math.abs(d) < 40 ? 120 : 400)), e.clientX, e.clientY); return; }
  if (!e.shiftKey && wheelMode === 'zoom' && wheelKind(e) === 'mouse') {
    // jeden ząbek ≈ 15%; kierunek zawsze z deltaY, liczba ząbków z wheelDeltaY (gdy to wielokrotność 120)
    const w = Math.abs(e.wheelDeltaY || 0), steps = w && w % 120 === 0 ? w / 120 : Math.max(1, Math.abs(e.deltaMode === 1 ? e.deltaY / 3 : e.deltaY / 100));
    const n = -Math.sign(e.deltaY) * steps;
    zoomAt(Math.pow(1.15, Math.max(-3, Math.min(3, n))), e.clientX, e.clientY); return;
  }
  board.view.x -= e.shiftKey ? (e.deltaY || e.deltaX) : e.deltaX; board.view.y -= e.shiftKey ? 0 : e.deltaY; applyView(); changedView();
}, { passive: false });
main.addEventListener('contextmenu', e => {
  e.preventDefault();
  const el = e.target.closest('.it'), it = el && byId(el.dataset.id);
  if (it && !sel.has(it.id)) { sel = new Set([it.id]); drawAll(); }
  const p = toWorld(e.clientX, e.clientY);
  showMenu(e.clientX, e.clientY, sel.size ? [
    [_t('Kopiuj'), () => { const t = copySel(); clipMark(true); navigator.clipboard.writeText(t).catch(() => {}); }, MOD + 'C'],
    [_t('Wytnij'), () => { const t = cutSel(); clipMark(true); navigator.clipboard.writeText(t).catch(() => {}); }, MOD + 'X'],
    [_t('Powiel'), duplicateSel, MOD + 'D'],
    ...(outImages(movingSet()).length ? [[_t(outImages(movingSet()).length > 1 ? 'Zapisz obrazy…' : 'Zapisz obraz…'), saveImages]] : []),
    '-',
    [_t('Ułóż i wyrównaj…'), () => showArrangeMenu(e.clientX, e.clientY)],
    [_t('Ramka wokół zaznaczonych'), () => frameAround(selItems()), MOD + 'G'],
    [_t('Na wierzch'), () => reorder(1)], [_t('Na spód'), () => reorder(-1)],
    [_t('Pokaż'), () => fit(selItems()), 'Z'],
    ...(emoTargets().length ? [[_t('Znaczek…'), () => emojiPick(e.clientX, e.clientY), 'R']] : []),
    '-', [_t('Usuń'), removeSel, isMac ? '⌫' : 'Delete', 'warn']
  ] : [
    [_t('Notatka'), () => addNote(p), 'T'],
    [_t('Wklej'), () => pasteFromClipboard(p), MOD + 'V'],
    [_t('Pokaż wszystko'), () => fit(), '0'],
    '-', [_t(isBare() ? 'Pokaż interfejs' : 'Ukryj interfejs'), () => toggleBare(), 'Tab'],
    [_t('Skróty klawiszowe'), () => toggleKeys(true), '?']
  ]);
});
function reorder(d) {
  snapshot();
  const zs = board.items.map(i => i.z || 0);
  let top = Math.max(0, ...zs), bot = Math.min(0, ...zs);
  for (const it of selItems()) it.z = d > 0 ? ++top : --bot;
  drawAll(); changed();
}
function removeSel() {
  if (!sel.size) return;
  snapshot();
  const gone = new Set(board.items.filter(i => sel.has(i.id) || (isMark(i) && sel.has(i.parent))).map(i => i.id));
  board.items = board.items.filter(i => !gone.has(i.id));
  detachGone(gone);
  sel.clear(); drawAll(); changed();
}

/* ---------- przeciąganie i schowek ---------- */
let dragDepth = 0;
main.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; if (outDropOn()) return; main.classList.add('drag'); dropHint(e); });   // własny wyciągany obraz: bez „Upuść tutaj”
main.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; main.classList.remove('drag'); emptyTexts(); } });
main.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
function dropHint(e) {
  const n = e.dataTransfer && e.dataTransfer.items ? [...e.dataTransfer.items].filter(i => i.kind === 'file').length : 0;
  $('#emptyBig').textContent = n > 1 ? _t('Upuść tutaj obrazy') + ' (' + n + ')' : _t('Upuść tutaj');
}
main.addEventListener('drop', async e => {
  e.preventDefault(); dragDepth = 0; main.classList.remove('drag'); emptyTexts();
  const p = toWorld(e.clientX, e.clientY);
  const files = [...e.dataTransfer.files];
  // obraz wyciągnięty z Blatu i upuszczony z powrotem w jego oknie: nic nie dodajemy (zostaje na swoim miejscu)
  if (files.length && outDropOn() && files.every(f => outDrop.names.has(f.name.toLowerCase()))) { outDrop = null; return; }
  if (files.length) { addImages(await filesToBlobs(files), p); return; }
  // obraz przeciągnięty z przeglądarki internetowej bez pliku: pobieramy go z adresu
  const url = (e.dataTransfer.getData('text/uri-list') || '').split('\n').find(u => /^https?:/.test(u)) || ((e.dataTransfer.getData('text/html') || '').match(/<img[^>]+src="([^"]+)"/) || [])[1];
  if (url) {
    try {
      // w programie pobiera proces główny (okno nie może przez CORS), w przeglądarce testowej zwykły fetch
      const b = api.urlFetch ? await api.urlFetch(url).then(r => new Blob([r.bytes], { type: r.type })) : await (await fetch(url)).blob();
      if (b.type.startsWith('image/')) { addImages([[b, url.split('/').pop().split('?')[0]]], p); return; }
    } catch (err) {}
    tip(_t('Nie udało się pobrać obrazu z przeglądarki')); return;
  }
  const text = e.dataTransfer.getData('text/plain');
  if (text) addNote(p, text);
});
document.addEventListener('paste', async e => {
  if (e.target.closest && (e.target.closest('input') || e.target.isContentEditable)) return;
  e.preventDefault();
  const p = pastePoint();
  const files = [...(e.clipboardData.files || [])];
  if (await ourClipboard(e.clipboardData.getData('text/plain'))) { pasteClip(p); return; }
  if (files.length) { addImages(await filesToBlobs(files), p); return; }
  const text = e.clipboardData.getData('text/plain');
  if (text) addNote(p, text);
});
/* ---------- kopiowanie elementów ---------- */
// clip: kopia elementów (z ramką i jej zawartością, z kreskami obrazów), blat źródłowy i tekst zapisany w schowku systemowym,
// po którym przy wklejaniu poznajemy, że w schowku jest nasza kopia, a nie coś z innego programu
let clip = null, lastPaste = null;
const eol = t => (t || '').replace(/\r\n/g, '\n');
const isOurClip = t => !!clip && eol(t) === eol(clip.text);   // schowek Windows potrafi zamienić \n na \r\n
function copySel() {
  if (!sel.size) return null;
  const items = [...withArrows(movingSet())].map(byId).filter(Boolean).map(o => JSON.parse(JSON.stringify(o)));
  const notes = items.filter(i => i.type === 'note' && i.text).map(i => i.text);
  const n = items.filter(i => !isSoft(i)).length;
  clip = { board: board.name, items, text: notes.length ? notes.join('\n\n') : 'Blat: ' + n + ' ' + plural(n, 'element', 'elementy', 'elementów') };
  return clip.text;
}
async function pasteClip(at, offset) {
  if (!clip || !clip.items.length) return false;
  const items = clip.items.map(o => JSON.parse(JSON.stringify(o))), target = board;
  // obrazy z innego blatu: kopiujemy ich pliki do bieżącego
  let missing = 0;
  if (clip.board !== target.name) for (const o of items) if (o.img) for (const f of [o.img.full, o.img.thumb]) if (f && !(await api.imageCopy(clip.board, target.name, f))) missing++;
  if (board !== target) return false;   // w trakcie przełączono blat: nie wklejamy do innego niż ten, na którym zaczęto
  lastPaste = { missing };
  if (missing) tip(_t('Nie znalazłem plików części obrazów — blat źródłowy usunięto albo przeniesiono'));
  snapshot();
  const map = new Map(items.map(o => [o.id, uid()])), b = bbox(items.filter(o => !isSoft(o)).length ? items.filter(o => !isSoft(o)) : items);
  const dx = offset ? offset : at.x - (b.x + b.w / 2), dy = offset ? offset : at.y - (b.y + b.h / 2);
  let top = Math.max(0, ...board.items.map(i => i.z || 0));
  for (const o of items.sort((a, c) => (a.z || 0) - (c.z || 0))) {
    o.id = map.get(o.id); if (o.type === 'arrow') shiftItem(o, dx, dy); else { o.x = Math.round(o.x + dx); o.y = Math.round(o.y + dy); } if (o.type !== 'frame') o.z = ++top;
    if (isMark(o)) o.parent = map.get(o.parent) || null;
    if (o.type === 'arrow') for (const E of ['a', 'b']) if (o[E]) o[E] = map.has(o[E].id) ? { id: map.get(o[E].id) } : null;   // koniec przy elemencie spoza kopii zostaje wolny
    board.items.push(o);
  }
  reparent(new Set(items.filter(o => isMark(o) && !o.parent).map(o => o.id)));
  sel = new Set(items.map(o => o.id)); drawAll(); changed(); return true;
}
const pastePoint = () => lastPointer && document.elementFromPoint(lastPointer.x, lastPointer.y)?.closest('main') ? toWorld(lastPointer.x, lastPointer.y) : centerWorld();
function cutSel() { const t = copySel(); if (t == null) return null; sel = withArrows(movingSet()); removeSel(); return t; }   // ramka razem z zawartością
function duplicateSel() { if (!sel.size) return; const keep = clip; copySel(); pasteClip(null, Math.round(24 / board.view.z)); clip = keep || clip; }
// Do innych programów (Photoshop, Chrome, Word) trafia sam obraz w pełnej rozdzielczości, bez tekstu — inaczej Word czy
// Notatki wkleiłyby tekst-znacznik. Zapis odkładamy do chwili, gdy okno Blatu traci fokus (przejście do innego programu),
// więc zwykłe ⌘C / ⌘V wewnątrz Blatu nic nie kosztuje. Blat poznaje potem własną kopię po odcisku obrazu (api.clipOurs).
// Schowek mieści jeden obraz: idzie pierwszy obraz kopii (z zaznaczenia albo z ramki). Kreski mazaka nie idą — sam plik.
// clipGen: każda kopia (także zwykły tekst w notatce) unieważnia starszą, jeszcze niezapisaną.
let clipGen = 0, clipPending = null, clipWrittenGen = -1, clipT = 0;
function clipMark(withImage) {
  const g = ++clipGen; clipPending = null; clearTimeout(clipT);
  if (!withImage || !api.clipWrite || !clip) return;
  const im = clip.items.find(o => o.type === 'image' && o.img && o.img.full);
  if (!im) return;
  clipPending = { g, file: im.img.full, w: im.img.w, h: im.img.h };
  clipT = setTimeout(clipFlush, 1000);   // chwilę po kopii, żeby zdążyć przed szybkim ⌘V w innym programie (albo wcześniej, na blur)
}
// jedno zapisywanie naraz; wywołane drugi raz (blur w trakcie) czeka na to samo
function clipFlush() {
  const p = clipPending; if (!p) return Promise.resolve();
  clipPending = null; clearTimeout(clipT);
  return p.run || (p.run = clipWriteNow(p));
}
async function clipWriteNow(p) {
  if (p.g !== clipGen || !clip) return;
  const b = clip.board;   // bieżąca nazwa (zmiana nazwy blatu poprawia clip.board)
  try {
    // JPEG i PNG czyta proces główny; gdy się nie uda (CMYK, 16 bitów, obrót z EXIF — inne wymiary), dekoduje okno
    if (/\.(jpe?g|png)$/i.test(p.file) && await api.clipWrite({ board: b, file: p.file, w: p.w, h: p.h })) { clipWrittenGen = p.g; return; }
    const im = new Image(); im.src = api.imageUrl(b, p.file); await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); im.src = '';
    const png = await new Promise(r => c.toBlob(r, 'image/png')); c.width = c.height = 0;   // pamięć zwalniamy od razu
    const buf = png && await png.arrayBuffer();
    if (buf && p.g === clipGen && await api.clipWrite({ png: buf })) clipWrittenGen = p.g;   // nowsza kopia w trakcie: nie nadpisujemy jej
  } catch (err) { errors.push(err.message); }
}
addEventListener('blur', () => { clipFlush(); });
// unieważniamy obraz tylko wtedy, gdy kopiowanie naprawdę coś zapisuje (tekst w polu, notatce albo zaznaczony tekst)
const textCopy = e => (e.target.closest && (e.target.closest('input') || e.target.isContentEditable)) || (!sel.size && String(getSelection()).length > 0);
document.addEventListener('copy', e => {
  if (textCopy(e)) { clipMark(false); return; }
  if (!sel.size) return;
  e.preventDefault(); e.clipboardData.setData('text/plain', copySel()); clipMark(true);
});
document.addEventListener('cut', e => {
  if (textCopy(e)) { clipMark(false); return; }
  if (!sel.size) return;
  e.preventDefault(); e.clipboardData.setData('text/plain', cutSel()); clipMark(true);   // plik wyciętego obrazu zostaje (pruneImages trzyma pliki ze schowka)
});
// wklejamy własną kopię, jeśli w schowku jest jej tekst albo nasz obraz (po przejściu do innego programu i z powrotem)
// (obraz tylko wtedy, gdy zapisała go właśnie bieżąca kopia — stary nasz obraz przywrócony z historii schowka to zwykły obraz)
const ourClipboard = async text => isOurClip(text) || (!!clip && !text && clipWrittenGen === clipGen && !!api.clipOurs && await api.clipOurs());
async function pasteFromClipboard(p) {
  let text = ''; try { text = await navigator.clipboard.readText(); } catch (e) {}
  if (await ourClipboard(text)) { pasteClip(p); return; }
  try {
    for (const ci of await navigator.clipboard.read()) {
      const t = ci.types.find(x => x.startsWith('image/'));
      if (t) { addImages([[await ci.getType(t), 'schowek']], p); return; }
      if (ci.types.includes('text/plain')) { addNote(p, await (await ci.getType('text/plain')).text()); return; }
    }
  } catch (e) { tip(_t('Schowek jest pusty')); }
}
let lastPointer = null;
main.addEventListener('pointermove', e => { lastPointer = { x: e.clientX, y: e.clientY }; }, { passive: true });

/* ---------- klawiatura ---------- */
// wskaźnik pod wybranym narzędziem; w wąskim oknie część narzędzi jest schowana — gdy wybrane jest schowane, wskaźnika nie pokazujemy.
// Przeliczany po zmianie narzędzia, rozmiaru okna, trybu bez nawigacji i pełnego ekranu.
function toolInd() {
  const on = $('#tools .ib.on'), ind = $('#tools .ind'); if (!on || !ind) return;
  ind.style.transform = 'translateX(' + on.offsetLeft + 'px)'; ind.style.opacity = on.offsetParent ? '' : '0';
}
function setTool(t) {
  if (t === 'shape' && tool !== 'shape') tip(_t('Kształty: przeciągnij · końce strzałek łapią środki boków · Shift prosto albo kwadrat · Esc kończy').replace('Shift', SHIFT));
  if (t === 'pen' && tool !== 'pen') tip(_t('Mazak: rysuj po obrazach · Shift prosta kreska · Esc kończy').replace('Shift', SHIFT));
  tool = t; if (t !== 'pen') gum = false;
  for (const b of document.querySelectorAll('#tools .ib')) b.classList.toggle('on', b.dataset.tool === t);
  toolInd();
  main.className = main.className.replace(/\btool-\w+/g, '').trim(); if (t !== 'select') main.classList.add('tool-' + t);
  renderPenOpts();
  if (board) updateGbox();   // wspólna ramka tylko przy zaznaczaniu
}
addEventListener('keydown', e => {
  if (e.target.closest && (e.target.closest('input') || e.target.isContentEditable)) return;
  // AltGr na Windows to Ctrl+Alt (polskie znaki) — nie traktujemy go jak Ctrl
  const k = e.key.toLowerCase(), mod = (e.metaKey || e.ctrlKey) && !(!isMac && e.ctrlKey && e.altKey);
  if (keysOpen()) { if (k === 'escape' || k === '?') { e.preventDefault(); toggleKeys(false); } return; }
  if (k === '?') { e.preventDefault(); toggleKeys(true); return; }
  // pełny ekran: Ctrl+spacja na Windows (na Macu systemowe ⌃⌘F); Esc wychodzi, jeśli pełny ekran włączono stąd
  if (!isMac && e.ctrlKey && !e.shiftKey && !e.altKey && k === ' ' && !e.repeat && !spaceDown) { e.preventDefault(); fullscreenToggle(); return; }
  if (k === ' ' && !spaceDown) { spaceDown = true; main.classList.add('space'); e.preventDefault(); return; }
  if (mod && k === 'z') { e.preventDefault(); undo(e.shiftKey); return; }
  if (mod && k === 'y') { e.preventDefault(); undo(true); return; }
  if (mod && k === 'a') { e.preventDefault(); sel = new Set(board.items.map(i => i.id)); drawAll(); return; }
  if (mod && k === 'g') { e.preventDefault(); frameAround(selItems()); return; }
  if (mod && k === 'd') { e.preventDefault(); duplicateSel(); return; }
  if (mod && k === 'n') { e.preventDefault(); newBoard(); return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); zoomAt(1.25); return; }
  if (mod && k === '-') { e.preventDefault(); zoomAt(0.8); return; }
  if (mod && k === 's') { e.preventDefault(); dirty = true; saveNow(); return; }
  if (mod) return;
  // wyrównywanie: ⌥ / Alt + A D W S (krawędzie), V H (osie), ⇧ H V (równe odstępy); e.code, bo ⌥ na Macu zmienia znak
  // ⌥ / Alt + litera nigdy nie uruchamia zwykłych skrótów (na Windows Alt+F włączałby ramkę); przytrzymanie = jedno wyrównanie
  if (e.altKey && /^Key[A-Z]$/.test(e.code)) {
    const A = e.shiftKey ? { KeyH: 'dx', KeyV: 'dy' } : { KeyA: 'left', KeyD: 'right', KeyW: 'top', KeyS: 'bottom', KeyV: 'cx', KeyH: 'cy' };
    if (A[e.code]) { e.preventDefault(); if (!e.repeat) alignSel(A[e.code]); }
    return;
  }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); removeSel(); }
  else if (k === 'escape') { if (isFs() && fsBare !== null && !sel.size && tool === 'select') fullscreenToggle(); sel.clear(); setTool('select'); drawAll(); hideMenu(); }
  else if (k === 'v') setTool('select');
  else if (k === 't') setTool('note');
  else if (k === 'f') setTool('frame');
  else if (k === 'm') { setTool('pen'); setGum(false); }
  else if (k === 'k') setTool('shape');
  else if (k === 'e') setGum(true);
  else if (k === 'r') emojiPick();
  else if (k === 'a') arrange();
  else if (k === 'p') toggleTop();
  else if (k === '0') fit();
  else if (k === '1') zoomAt(1 / board.view.z);
  else if (k === 'z') sel.size ? fit(selItems()) : fit();
  else if (k === 'tab') { e.preventDefault(); toggleBare(); }
  else if (k.startsWith('arrow') && sel.size) {
    e.preventDefault(); snapshot();
    const s = e.shiftKey ? 50 : 5, dx = k === 'arrowleft' ? -s : k === 'arrowright' ? s : 0, dy = k === 'arrowup' ? -s : k === 'arrowdown' ? s : 0;
    const ms = movingSet(); for (const id of ms) { const o = byId(id); shiftItem(o, dx, dy); drawItem(o); } reparent(ms); frameCounts(); changed();
  }
});
addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; main.classList.remove('space'); } });
addEventListener('blur', () => { spaceDown = false; main.classList.remove('space'); });

/* ---------- menu ---------- */
function showMenu(x, y, rows) {
  const m = $('#menu'); m.innerHTML = ''; delete m.dataset.set;
  for (const r of rows) {
    if (r === '-') { m.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button'); if (r[3] === 'warn' || r[2] === 'warn') b.className = 'warn'; if (r[3] === 'info') { b.className = 'info'; b.disabled = true; } if (r[3] === 'acc') b.className = 'acc';
    b.innerHTML = '<span></span>' + (r[2] && r[2] !== 'warn' ? '<kbd>' + r[2] + '</kbd>' : '');
    b.firstChild.textContent = r[0];
    b.onclick = () => { hideMenu(); r[1](); };
    m.appendChild(b);
  }
  m.style.display = 'block'; $('#abar').classList.remove('on');   // przy otwartym menu pasek wyrównywania znika
  const w = m.offsetWidth, h = Math.min(m.offsetHeight, innerHeight - 16);   // w niskim oknie menu się przewija (max-height w CSS)
  m.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
}
function hideMenu() { const m = $('#menu'); if (m.style.display === 'none') return; m.style.display = 'none'; updateAbar(); }
addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) hideMenu(); }, true);

/* ---------- pasek, panel boczny ---------- */
function toggleSide(v) { const on = v == null ? document.body.classList.contains('noside') : v; document.body.classList.toggle('noside', !on); if (v == null) api.setSide(on); }
// tryb bez nawigacji (jak w Gapie): Tab chowa pasek i listę tablic, zostaje samo płótno
const isBare = () => document.body.classList.contains('bare');
const isFs = () => document.documentElement.classList.contains('fs');
// Przypięte okno w trybie bez nawigacji: bez ruchu myszy przypinka (ten sam przycisk, ten sam rozmiar) przejeżdża
// do narożnika okna, a po ruchu wraca na swoje miejsce w pastylce. Przesunięcie liczymy z położenia w pastylce.
function pinCorner() {
  const pill = $('#fspill'), pt = $('#pillTop'); if (!pill || !pt) return;
  const de = document.documentElement, sys = de.classList.contains('frame-win') && !de.classList.contains('own-btns') && !de.classList.contains('fs');
  const R = sys ? 152 : 8, T = sys ? 2 : 8;   // na Windows z systemowymi przyciskami róg zajmują one — przypinka staje tuż obok
  const pr = pill.getBoundingClientRect(), x = pr.left + pt.offsetLeft, y = pr.top + pt.offsetTop;
  pill.style.setProperty('--pin-dx', Math.round(innerWidth - R - pt.offsetWidth - x) + 'px');
  pill.style.setProperty('--pin-dy', Math.round(T - y) + 'px');
}
addEventListener('resize', () => pinCorner());
function toggleBare(v) {
  const r0 = main.getBoundingClientRect();
  document.body.classList.toggle('bare', v == null ? !isBare() : !!v);
  // płótno zostaje w tym samym miejscu na ekranie, choć zmienia rozmiar
  const r1 = main.getBoundingClientRect();
  if (board) { board.view.x += r0.left - r1.left; board.view.y += r0.top - r1.top; applyView(); }
  if (api.setBare) api.setBare(isBare());
  syncButtons(); applyTheme(); pillTips(); toolInd(); pinCorner();
  if (v == null) tip(isBare() ? _t('Tab pokazuje interfejs') : _t('Interfejs widoczny'));
}
let fsBare = null;
function fullscreenToggle() {
  if (api.fullscreenToggle) api.fullscreenToggle();
  else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
}
// pełny ekran (skrót, pastylka, ⌃⌘F albo zielony przycisk na Macu) od razu chowa interfejs; po wyjściu wraca poprzedni stan
function onFullscreen(v) {
  document.documentElement.classList.toggle('fs', v);
  if (v && fsBare === null) { fsBare = isBare(); if (!fsBare) toggleBare(true); }
  else if (!v && fsBare !== null) { if (!fsBare) toggleBare(false); fsBare = null; }
  syncButtons(); applyTheme(); pillTips(); toolInd(); pinCorner();
}
// przyciski okna na Macu: ukryte w trybie bez nawigacji (poza pełnym ekranem), dopóki mysz stoi
let btnShown = true;
/* ---------- własne przyciski okna (Windows, opcja w ustawieniach) ---------- */
// W zwykłym widoku na końcu górnego paska, w trybie bez nawigacji w pastylce — w tym samym stylu co reszta przycisków.
let winMax = false;
function winBtnsHtml() {
  const b = (w, ic, t) => '<button class="ib wb" data-w="' + w + '" title="' + t + '">' + ic + '</button>';
  return b('min', IC.wmin, _t('Minimalizuj') + ' (Win+↓)') + b('max', winMax ? IC.wrest : IC.wmax, (winMax ? _t('Przywróć') : _t('Maksymalizuj')) + ' (Win+↑)') + b('close', IC.wclose, _t('Zamknij') + ' (Alt+F4)');
}
function applyOwnButtons(v) {
  document.documentElement.classList.toggle('own-btns', !!v);
  for (const id of ['winBtns', 'pillWin']) { const o = document.getElementById(id); if (o) o.remove(); }
  if (!v) { pinCorner(); return; }
  const h = document.createElement('div'); h.id = 'winBtns'; h.className = 'wbs'; h.innerHTML = '<span class="sep"></span>' + winBtnsHtml(); $('header').appendChild(h);
  const p = document.createElement('span'); p.id = 'pillWin'; p.className = 'wbs'; p.innerHTML = '<span class="sep"></span>' + winBtnsHtml(); $('#fspill').appendChild(p); pinCorner();
  for (const el of document.querySelectorAll('.wbs .wb')) el.onclick = e => { e.stopPropagation(); api.winCtl(el.dataset.w); };
}
async function toggleOwnButtons() {
  const v = !api.ownButtons;
  if (api.web) { await api.setOwnButtons(v); applyOwnButtons(v); return; }
  tip(_t('Blat uruchomi się ponownie z nowymi przyciskami okna…'));
  setTimeout(() => api.setOwnButtons(v), 600);
}
function syncButtons() {
  const v = !isMac || !isBare() || isFs() || document.body.classList.contains('moving');
  if (v !== btnShown && api.windowButtons) { btnShown = v; api.windowButtons(v); }
}
const FSK = isMac ? '⌃⌘F' : 'Ctrl+' + _t('spacja');
function pillTips() {
  $('#pillUi').title = _t('Pokaż interfejs') + ' (Tab)';
  $('#pillFs').title = isFs() ? _t('Wyjdź z pełnego ekranu') + ' (' + FSK + ' / Esc)' : _t('Pełny ekran') + ' (' + FSK + ')';
}
// ściąga skrótów (?), jak w Gapie; opisy zależą od systemu (Mac / Windows)
const keysOpen = () => $('#keys').classList.contains('on');
function renderKeys() {
  const K = (k, t, c) => '<div class="k' + (c ? ' ' + c : '') + '"><i>' + k + '</i><small>' + t + '</small></div>';
  const row = (m, ks) => '<div class="kr" style="margin-left:' + m + 'px">' + ks.join('') + '</div>';
  const L = [
    [MOD + 'V', _t('wklej obraz albo tekst')], [MOD + 'C  ' + MOD + 'X', _t('kopiuj / wytnij elementy')], [MOD + 'D', _t('powiel zaznaczone')], [MOD + 'G', _t('ramka wokół zaznaczonych')],
    [isMac ? '⌘Z  ⇧⌘Z' : 'Ctrl+Z  Ctrl+Y', _t('cofnij / ponów')], [MOD + 'N', _t('nowy blat')],
    [MOD + 'A', _t('zaznacz wszystko')], [wheelMode === 'zoom' ? _t('kółko') : MOD + _t('kółko'), _t('przybliżanie')],
    [_t('strzałki'), _t('przesuń zaznaczone') + ' (' + SHIFT + ' ×10)'], [isMac ? '⌫' : 'Delete', _t('usuń zaznaczone')],
    [_t('wciśnięte kółko') + ' / ' + (isMac ? '⌥' : 'Alt') + ' + ' + _t('przeciąganie'), _t('przesuwanie płótna')], [FSK, _t('pełny ekran')],
    [(isMac ? '⌥' : 'Alt') + ' + ' + _t('przeciąganie elementu'), _t('bez przyciągania')], [_t('obraz poza okno'), _t('wyciągnij jako plik')], [ALT + 'A  ' + ALT + 'D  ' + ALT + 'W  ' + ALT + 'S', _t('wyrównaj do lewej, prawej, góry, dołu')],
    [ALT + 'V  ' + ALT + 'H', _t('wyrównaj do osi pionowej / poziomej')], [ALTSH + 'H  ' + ALTSH + 'V', _t('równe odstępy w poziomie / w pionie')],
  ];
  $('#keys').innerHTML = '<div class="kc"><div class="kh"><b>' + _t('Skróty klawiszowe') + '</b><span>' + _t('? otwiera tę ściągę · Esc zamyka') + '</span></div>'
    + row(0, [K('1', _t('100%')), K('0', _t('całość'))])
    + row(20, [K('E', _t('gumka')), K('R', _t('znaczek')), K('T', _t('notatka')), K('P', _t('zawsze na wierzchu'))])
    + row(34, [K('A', _t('ułóż zaznaczone')), K('F', _t('ramka')), K('K', _t('kształty') + '<em>' + SHIFT + ' ' + _t('prosto, kwadrat') + '</em>')])
    + row(54, [K('Z', _t('dopasuj zaznaczone')), K('V', _t('zaznaczanie') + '<em>Esc ' + _t('odznacz') + '</em>'), K('M', _t('mazak') + '<em>' + SHIFT + ' ' + _t('prosta kreska') + '</em>')])
    + row(0, [K('Tab', _t('ukryj interfejs'), 'w'), K(_t('spacja'), _t('przytrzymaj i przeciągnij: przesuwanie płótna'), 'sp')])
    + '<div class="km">' + L.map(([k, t]) => '<div><kbd>' + k + '</kbd>' + t + '</div>').join('') + '</div></div>';
}
function toggleKeys(v) { const o = $('#keys'); v = v == null ? !keysOpen() : v; if (v) renderKeys(); o.classList.toggle('on', v); if (v) try { localStorage.setItem('blatSeenKeys', '1'); } catch (e) {} }
function wheelTexts() { $('#zoomHint').textContent = wheelMode === 'zoom' ? _t('kółko') : MOD + _t('kółko'); if (keysOpen()) renderKeys(); }
// ustawienia: motyw, skróty, kółko myszy, aktywowanie po najechaniu (Mac), wersja i aktualizacje
let updState = null;
// Aktualizacja nie zajmuje miejsca w oknie: gdy jest nowa wersja albo trwa instalacja, przycisk ustawień ma kropkę,
// a stan i instalacja są na dole menu ustawień (WYTYCZNE_INTERAKCJE, pkt 8).
function updShow(s) {
  updState = s;
  const on = !!(s && /^(available|downloading|ready|opened)$/.test(s.state)), b = $('#setBtn');
  b.classList.toggle('upd', on);
  b.title = _t('Ustawienia') + (on && s.version ? ' · ' + _t('Nowa wersja') + ' ' + s.version : '');
  if (on && $('#menu').style.display === 'block' && $('#menu').dataset.set) showSettings();   // otwarte menu pokazuje bieżący postęp
}
function showSettings() {
  const r = $('#setBtn').getBoundingClientRect(), u = updState || {};
  const tm = themeMode();
  const rows = [
    [_t('Jasny motyw'), () => setThemeMode('light'), tm === 'light' ? '✓' : ''],
    [_t('Ciemny motyw'), () => setThemeMode('dark'), tm === 'dark' ? '✓' : ''],
    [_t('Motyw jak w systemie'), () => setThemeMode('system'), tm === 'system' ? '✓' : ''],
    '-',
    [_t('Kratka z przyciąganiem'), () => setBg('grid'), bgMode === 'grid' ? '✓' : ''],
    [_t('Tło gładkie'), () => setBg('none'), bgMode === 'none' ? '✓' : ''],
    '-',
    ...(api.dirChoose ? [[_t('Folder blatów…'), chooseDir], '-'] : []),
    [_t('Skróty klawiszowe'), () => toggleKeys(true), '?'],
    '-',
    [_t('Ukryj interfejs'), () => toggleBare(true), 'Tab'],   // w trybie bez nawigacji przycisku ustawień nie widać, więc tylko „ukryj”
    '-',
    [_t('Kółko myszy przybliża'), () => setWheelMode('zoom'), wheelMode === 'zoom' ? '✓' : ''],
    [_t('Kółko myszy przesuwa'), () => setWheelMode('pan'), wheelMode === 'pan' ? '✓' : ''],
    '-',
    ...(isMac || api.web ? [[_t('Aktywuj Blat po najechaniu kursorem'), () => setHoverFocus(!hoverFocus), hoverFocus ? '✓' : ''], '-'] : []),
    ...(!isMac && api.winCtl ? [[_t('Przyciski okna w stylu Blatu'), toggleOwnButtons, api.ownButtons ? '✓' : ''], '-'] : []),
    ['Blat ' + (u.current || ''), () => {}, '', 'info']
  ];
  const inst = () => api.updateInstall && api.updateInstall();
  if (u.state === 'available') rows.push([_t('Zainstaluj wersję') + ' ' + u.version, inst, '', 'acc']);
  else if (u.state === 'downloading') rows.push([_t('Pobieram wersję') + ' ' + u.version + (u.size ? ' — ' + Math.min(100, Math.round(u.got / u.size * 100)) + '%' : ''), () => {}, '', 'info']);
  else if (u.state === 'ready') rows.push([_t('Instaluję…'), () => {}, '', 'info']);
  else if (u.state === 'opened') rows.push([_t('Przeciągnij Blat do Programów'), inst, '', 'acc']);   // ponownie otwiera pobrany obraz dysku
  else rows.push([_t('Sprawdź aktualizacje'), checkUpdates]);
  showMenu(r.left, r.bottom + 6, rows);
  const m = $('#menu'); m.dataset.set = '1'; m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8)) + 'px';
}
async function checkUpdates() {
  if (!api.updateCheck) return;
  tip(_t('Sprawdzam aktualizacje…'));
  const s = await api.updateCheck(); updState = { ...(updState || {}), ...s };
  updShow(updState);
  if (s.state === 'available') tip(_t('Dostępna wersja') + ' ' + s.version + ' — ' + _t('zainstalujesz ją w ustawieniach'));
  else if (s.state === 'none') tip(_t('Masz najnowszą wersję') + ' (' + (s.current || '') + ')');
  else tip(_t('Nie udało się sprawdzić aktualizacji'));
}
// aktywowanie po najechaniu: szczypanie gładzikiem na Macu dociera tylko do aktywnego programu
let hoverFocus = false; try { hoverFocus = localStorage.getItem('blatHoverFocus') === '1'; } catch (e) {}
function setHoverFocus(v) { hoverFocus = !!v; try { localStorage.setItem('blatHoverFocus', hoverFocus ? '1' : '0'); } catch (e) {} if (v) tip(_t('Blat stanie się aktywny, gdy najedziesz na niego kursorem')); }
let hoverT = 0;
document.addEventListener('mousemove', () => {
  if (!hoverFocus || !isMac || document.hasFocus() || !api.focusWindow || Date.now() - hoverT < 800) return;
  hoverT = Date.now(); api.focusWindow();
}, { passive: true });
/* ---------- wciśnięcie przycisku ---------- */
// :active trwa tyle co kliknięcie (~0,1 s) i ugięcie ikony ledwo zaczyna się przed puszczeniem;
// trzymamy je co najmniej 90 ms, a po puszczeniu ikona wraca sprężyną (przejście z .ib>svg)
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.ib'); if (!b || e.button) return;
  b.classList.add('wcis'); const t0 = performance.now();
  const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setTimeout(() => b.classList.remove('wcis'), Math.max(0, 90 - (performance.now() - t0))); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
/* ---------- podpowiedzi przy przyciskach ---------- */
// zamiast systemowego dymka: po 0,5 s bez ruchu pod przyciskiem pojawia się nazwa i skrót; między sąsiednimi przyciskami od razu
let hintT = 0, hintEl = null, hintLast = 0;
function hintShow(el) {
  const h = $('#hint'), t = el.dataset.tip || ''; if (!t) return;
  const m = t.match(/^(.*?)\s*\(([^)]+)\)$/);
  h.innerHTML = ''; const n = document.createElement('span'); n.textContent = m ? m[1] : t; h.appendChild(n);
  if (m) { const k = document.createElement('kbd'); k.textContent = m[2]; h.appendChild(k); }
  h.classList.add('on'); const r = el.getBoundingClientRect(), w = h.offsetWidth, hh = h.offsetHeight;
  const below = r.bottom + 8 + hh < innerHeight;
  h.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
  h.style.top = (below ? r.bottom + 6 : r.top - hh - 6) + 'px';
}
function hintHide() { clearTimeout(hintT); if (hintEl) hintLast = Date.now(); hintEl = null; $('#hint').classList.remove('on'); }
document.addEventListener('pointerover', e => {
  const el = e.target.closest && e.target.closest('.ib'); if (!el || el === hintEl) return;
  if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }   // systemowy dymek nie dubluje naszego
  hintHide(); hintEl = el;
  hintT = setTimeout(() => { if (hintEl === el) hintShow(el); }, Date.now() - hintLast < 400 ? 0 : 500);
});
document.addEventListener('pointerout', e => { const el = e.target.closest && e.target.closest('.ib'); if (el && el === hintEl && !el.contains(e.relatedTarget)) hintHide(); });
// opis zmieniony przez program (przypinka, motyw, pełny ekran…) też trafia do data-tip, bez systemowego dymka
new MutationObserver(ms => { for (const m of ms) { const el = m.target; if (!el.title || !el.matches('.ib')) continue; el.dataset.tip = el.title; el.removeAttribute('title'); if (el === hintEl && $('#hint').classList.contains('on')) hintShow(el); } })
  .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['title'] });
addEventListener('pointerdown', hintHide, true); addEventListener('wheel', hintHide, { passive: true });
let onTop = false;
// przypięcie na wierzchu: pomarańczowy przycisk z pełną pinezką; w trybie bez nawigacji mała pinezka w rogu
function toggleTop(v) {
  onTop = v == null ? !onTop : v; pinCorner();
  const anim = onTop !== $('#topBtn').classList.contains('pinned');
  for (const b of [$('#topBtn'), $('#pillTop')]) { if (!b) continue; b.classList.toggle('pinned', onTop);
    if (anim) { b.classList.remove('pinIn', 'pinOut'); void b.offsetWidth; b.classList.add(onTop ? 'pinIn' : 'pinOut'); } b.innerHTML = onTop ? IC.pinOn : IC.pin; b.title = (onTop ? _t('Przypięty na wierzchu') : _t('Zawsze na wierzchu')) + ' (P)'; }
  document.body.classList.toggle('ontop', onTop);
  if (v == null) { api.setOnTop(onTop); tip(onTop ? _t('Blat zostaje na wierzchu') : _t('Blat zachowuje się jak zwykłe okno')); } }
function emptyTexts() {
  $('#emptyBig').textContent = _t('Puste płótno');
  $('#emptySub').textContent = _t('Przeciągnij obrazy z Gapy, Eksploratora albo przeglądarki, albo wklej je ze schowka.').replace('Eksploratora', isMac ? 'Findera' : 'Eksploratora').replace('Explorer', isMac ? 'Finder' : 'Explorer');
  $('#emptyKeys').innerHTML = [[MOD + 'V', 'wklej'], ['T', 'notatka'], ['F', 'ramka'], [_t('Spacja'), 'przesuwanie płótna']].map(([k, t]) => '<span><kbd>' + k + '</kbd>' + _t(t) + '</span>').join('');
}
function initUi() {
  document.documentElement.classList.add(api.web ? 'frame-web' : isMac ? 'frame-mac' : 'frame-win');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = _t(el.dataset.t);
  $('#sideBtn').innerHTML = IC.side; $('#sideBtn').title = _t('Panel boczny'); $('#sideBtn').onclick = () => toggleSide();
  $('#newBtn').innerHTML = IC.plus; $('#newBtn').title = _t('Nowy blat') + ' (' + MOD + 'N)'; $('#newBtn').onclick = newBoard;
  initAbar();
  $('#arrangeBtn').innerHTML = IC.arrange; $('#arrangeBtn').title = _t('Ułóż i wyrównaj'); $('#arrangeBtn').onclick = e => { e.stopPropagation(); showArrangeMenu(); };
  $('#topBtn').onclick = () => toggleTop(); $('#pillTop').onclick = e => { e.stopPropagation(); toggleTop(); }; toggleTop(onTop);
  if (!isMac && api.ownButtons) applyOwnButtons(true);
  if (api.onWinMax) api.onWinMax(v => { winMax = v; if (api.ownButtons) applyOwnButtons(true); });
  $('#setBtn').innerHTML = IC.set; $('#setBtn').title = _t('Ustawienia'); $('#setBtn').onclick = e => { e.stopPropagation(); showSettings(); };
  $('#keys').addEventListener('click', e => { if (!e.target.closest('.kc')) toggleKeys(false); });
  bnameEl().ondblclick = renameStart; bnameEl().title = _t('Dwuklik zmienia nazwę');
  $('#where').onclick = () => api.boardReveal();
  wheelTexts();
  const tools = [['select', IC.select, 'Zaznaczanie', 'V'], ['note', IC.note, 'Notatka', 'T'], ['frame', IC.frame, 'Ramka', 'F'], ['pen', IC.pen, 'Mazak', 'M'], ['shape', IC.shape, 'Kształty', 'K']];
  $('#tools').innerHTML = '<div class="ind"></div>' + tools.map(([t, ic, n, k]) => '<button class="ib" data-tool="' + t + '" title="' + _t(n) + ' (' + k + ')">' + ic + '</button>').join('');
  for (const b of document.querySelectorAll('#tools .ib')) b.onclick = () => setTool(b.dataset.tool);
  // pastylka w trybie bez nawigacji: pojawia się przy ruchu myszy, znika po dwóch sekundach
  $('#pillUi').innerHTML = IC.ui; $('#pillUi').onclick = e => { e.stopPropagation(); toggleBare(false); };
  $('#pillFs').innerHTML = IC.fs; $('#pillFs').onclick = e => { e.stopPropagation(); fullscreenToggle(); };
  let idleT = 0;
  main.addEventListener('pointermove', e => { if (!gum) return; const g = $('#gumCur'), r = main.getBoundingClientRect(); g.style.left = (e.clientX - r.left) + 'px'; g.style.top = (e.clientY - r.top) + 'px'; }, { passive: true });
  addEventListener('mousemove', () => { document.body.classList.add('moving'); syncButtons(); clearTimeout(idleT); idleT = setTimeout(() => { document.body.classList.remove('moving'); syncButtons(); }, 2000); }, { passive: true });
  if (api.onFullscreen) api.onFullscreen(onFullscreen); else document.addEventListener('fullscreenchange', () => onFullscreen(!!document.fullscreenElement));
  setTool('select'); emptyTexts(); applyTheme(); applyBg(); pillTips();
  // zamykanie okna (także przed instalacją aktualizacji): proces główny czeka, aż zapiszemy ostatnie zmiany i widok
  // najpierw kończymy edycję (tekst notatki i nazwy trafia do danych dopiero przy opuszczeniu pola);
  // zwraca false, gdy zapis się nie udał — wtedy okno zostaje otwarte, a drugie zamknięcie zamyka już bez zapisu
  const flush = async reason => {
    const clipDone = clipFlush();   // skopiowany obraz zostaje w schowku systemu także po zamknięciu — ale zapis blatu ma pierwszeństwo
    if (!board) { await Promise.race([clipDone, new Promise(r => setTimeout(r, 1500))]); return true; }
    const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
    await new Promise(r => setTimeout(r));   // zmiana nazwy po opuszczeniu pola zaczyna się asynchronicznie
    while (renaming) await renaming;
    clearTimeout(viewT); if (viewT) { viewT = 0; dirty = true; }
    await saveNow();
    if (dirty && reason !== 'update') tip(_t('Nie udało się zapisać zmian. Zamknij jeszcze raz, żeby wyjść bez zapisu.'));   // przy aktualizacji mówi o tym jej komunikat
    await Promise.race([clipDone, new Promise(r => setTimeout(r, 1500))]);   // razem z zapisem mieści się w 3 s procesu głównego
    return !dirty;
  };
  if (api.onFlush) api.onFlush(flush); else addEventListener('beforeunload', () => { if (dirty || viewT) api.boardSave(board.name, board); });
  // aktualizacje: kropka na przycisku ustawień, reszta w menu ustawień (opened: na Macu pobrany obraz dysku jest otwarty,
  // przeciągnięcie do Programów robi użytkownik)
  if (api.onUpdateStatus) {
    const show = updShow;
    // błąd pokazujemy tylko po próbie pobrania (nie przy cichym sprawdzaniu w tle); kod z procesu głównego tłumaczymy tutaj
    const UPDERR = { network: 'brak połączenia', incomplete: 'pobrany plik jest niepełny', checksum: 'pobrany plik jest uszkodzony', disk: 'nie udało się zapisać pliku', save: 'najpierw trzeba zapisać zmiany w blacie' };
    api.onUpdateStatus(s => { const err = s && s.error && updState && /^(downloading|ready)$/.test(updState.state); updState = s; show(s); if (err) tip(_t('Nie udało się pobrać aktualizacji') + ': ' + _t(UPDERR[s.error] || UPDERR.network)); }); api.updateGet().then(s => { updState = s; show(s); });
  }
}

/* ---------- polecenia testowe (umiejętność test-w-przegladarce) ---------- */
window.blatTest = {
  syncCheck: () => syncCheck(),
  emoji: e => toggleEmoji(e), emojiPick: () => emojiPick(),
  state: () => ({ board: board && board.name, items: board ? board.items.length : 0, sel: [...sel], view: board && { ...board.view }, tool, dirty, errors: errors.slice() }),
  items: () => JSON.parse(JSON.stringify(board.items)),
  // n sztucznych obrazów w kolorach — do testów i do sprawdzianu wydajności
  async addTest(n = 4, w = 1600, h = 1000) { return (await addImages(await this.testBlobs(n, w, h))).map(i => i.id); },
  async testBlobs(n = 4, w = 1600, h = 1000) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.fillStyle = 'hsl(' + (i * 47 % 360) + ',25%,' + (45 + i % 3 * 10) + '%)'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.font = Math.round(h / 4) + 'px sans-serif'; g.fillText(String(i + 1), w / 10, h / 2);
      out.push([await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8)), 'test-' + (i + 1) + '.jpg']);
    }
    return out;
  },
  note: (x, y, text) => addNote({ x, y }, text).id,
  stroke: (pts, sw) => makeDrawing(pts, sw || penPx(penSt.c, penSt.w) / board.view.z, PENS[penSt.c][0], !!PENS[penSt.c][2]),
  pen: o => { if (o) setPen(o); return { ...penSt }; },
  saveImages: () => saveImages(), outImages: () => outImages(movingSet()),
  copy: () => copySel(), cut: () => cutSel(), paste: () => pasteClip(centerWorld()), duplicate: () => duplicateSel(),
  eraseAt: (x, y) => eraseAt(x, y),
  shapeOpts: o => { if (o) { Object.assign(shapeSt, o); renderPenOpts(); } return { ...shapeSt }; },
  // przeciągnięcie jak myszą: wciśnięcie, kilka ruchów, puszczenie; p, q we współrzędnych blatu
  drag(p, q, o = {}) {
    const S = ([x, y]) => { const r = main.getBoundingClientRect(), v = board.view; return [r.left + v.x + x * v.z, r.top + v.y + y * v.z]; };
    const [ax, ay] = S(p), [bx, by] = S(q), opt = (x, y, b) => ({ bubbles: true, button: 0, buttons: b, clientX: x, clientY: y, pointerId: 1, shiftKey: !!o.shift, altKey: !!o.alt });
    const tg = o.target || document.elementFromPoint(ax, ay); (tg && main.contains(tg) ? tg : main).dispatchEvent(new PointerEvent('pointerdown', opt(ax, ay, 1)));
    for (let i = 1; i <= 4; i++) main.dispatchEvent(new PointerEvent('pointermove', opt(ax + (bx - ax) * i / 4, ay + (by - ay) * i / 4, 1)));
    main.dispatchEvent(new PointerEvent('pointerup', opt(bx, by, 0)));
  },
  // przeciągnięcie końca zaznaczonej strzałki (end: 'a' albo 'b') w punkt q
  dragEnd(id, end, q) { const o = byId(id), h = els.get(id) && els.get(id).querySelector('.ae[data-e="' + end + '"]'); if (!h) return false; this.drag(end === 'a' ? [o.x1, o.y1] : [o.x2, o.y2], q, { target: h }); return true; },
  select: ids => { sel = new Set(ids); drawAll(); },
  selectAll: () => { sel = new Set(board.items.map(i => i.id)); drawAll(); },
  move: (dx, dy) => { snapshot(); const ms = movingSet(); for (const o of [...ms].map(byId)) shiftItem(o, dx, dy); reparent(ms); drawAll(); changed(); },
  frame: name => { frameAround(selItems()); const f = selItems()[0]; const inp = f && els.get(f.id).querySelector('input'); if (inp) { if (name) inp.value = name; inp.blur(); } return f && f.id; },
  bare: v => { toggleBare(v); return isBare(); },
  align: how => alignSel(how),
  // przesunięcie jednego boku ramki o d (edge: 't', 'b', 'l', 'r'), jak uchwytem na środku boku
  resizeEdge: (id, edge, d) => { const it = byId(id); if (!it || it.type !== 'frame') return; snapshot();
    if (edge === 'r') it.w = Math.max(24, it.w + d); else if (edge === 'b') it.h = Math.max(24, it.h + d);
    else if (edge === 'l') { const w = Math.max(24, it.w - d); it.x += it.w - w; it.w = w; } else if (edge === 't') { const h = Math.max(24, it.h - d); it.y += it.h - h; it.h = h; }
    drawAll(); changed(); },
  // pasek wyrównywania przy zaznaczeniu: czy widać i gdzie stoi
  abar: () => { const b = $('#abar'), r = b.getBoundingClientRect(); return { on: b.classList.contains('on'), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; },
  tool: t => { if (t) setTool(t); return tool; },
  top: v => { toggleTop(v); return onTop; },
  theme: m => { if (m) setThemeMode(m); return themeMode(); },
  reorder: d => reorder(d),
  resize: (id, w) => { const it = byId(id); if (!it) return; snapshot(); const o = { x: it.x, y: it.y, w: it.w, h: it.h }, k = w / it.w; it.w = Math.round(w); if (it.type !== 'note') it.h = Math.round(it.h * k); if (it.type === 'image') followParent(it, o); drawAll(); changed(); },
  rename: to => renameBoard(to),
  trash: n => trashBoard(n || board.name),
  keys: v => { toggleKeys(v); return keysOpen(); },
  bg: m => { if (m) setBg(m, true); return bgMode; },   // bez zapamiętywania
  wheelMode: m => { if (m) setWheelMode(m); return wheelMode; },
  arrange, fit: () => fit(), zoom: f => zoomAt(f), undo: () => undo(false), redo: () => undo(true), remove: removeSel,
  save: () => { dirty = true; return saveNow(); }, open: openBoard, newBoard: async name => { await saveNow(); setBoard(await api.boardNew(name || 'Test')); return board.name; },
  // sprawdziany (umiejętność `sprawdziany`): każdy zgłoszony błąd dopisujemy tu jako przypadek; zwraca listę porażek
  async sprawdziany() {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const bgUser = bgMode; setBg('none', true);   // przypadki liczą położenia bez kratki; kratkę sprawdzają osobno, na końcu wraca ustawienie
    const name = await this.newBoard('Sprawdzian ' + Date.now());
    const ids = await this.addTest(3, 800, 600);
    ok(board.items.length === 3, 'dodanie 3 obrazów');
    ok(board.items.every(i => i.img && i.img.full), 'obraz ma zapisany plik');
    ok(Math.abs(board.items[0].w / board.items[0].h - 800 / 600) < 0.02, 'proporcje obrazu');
    this.select(ids.slice(0, 2)); const f = this.frame('Ramka testowa');
    ok(byId(f) && byId(f).type === 'frame' && byId(f).name === 'Ramka testowa', 'ramka wokół zaznaczonych z nazwą');
    const a0 = byId(ids[0]).x; this.select([f]); this.move(100, 0);
    ok(byId(ids[0]).x === a0 + 100, 'ramka przesuwa swoją zawartość');
    this.undo(); ok(byId(ids[0]).x === a0, 'cofnięcie przesunięcia');
    this.redo(); ok(byId(ids[0]).x === a0 + 100, 'ponowienie');
    const n = this.note(0, -300, 'notatka testowa'); ok(byId(n) && byId(n).text === 'notatka testowa', 'notatka z tekstem');
    this.select(ids); arrange(); const ys = new Set(ids.map(i => byId(i).h)); ok(ys.size === 1, 'ułożone obrazy mają równą wysokość');
    await this.save(); const back = await api.boardLoad(name);
    ok(back && back.items.length === board.items.length, 'zapis i ponowne wczytanie');
    this.select([n]); this.remove(); ok(!byId(n), 'usunięcie'); this.undo(); ok(!!byId(n), 'cofnięcie usunięcia');
    const mw = main.getBoundingClientRect().width; this.bare(true);
    ok(getComputedStyle($('header')).display === 'none' && getComputedStyle($('aside')).display === 'none', 'tryb bez nawigacji chowa pasek i listę blatów');
    ok(main.getBoundingClientRect().width > mw && Math.abs(main.getBoundingClientRect().width - innerWidth) < 2, 'płótno w trybie bez nawigacji zajmuje całą szerokość');
    for (const fr of ['frame-mac', 'frame-win']) { const de = document.documentElement, was = [...de.classList].find(c => c.startsWith('frame-')); de.classList.replace(was, fr);
      ok(Math.abs(main.getBoundingClientRect().top) < 1, (fr === 'frame-mac' ? 'na Macu' : 'na Windows') + ' w trybie bez nawigacji płótno sięga górnej krawędzi');
      if (fr === 'frame-win') { toggleTop(true); const p = $('#pillTop').getBoundingClientRect(); ok(p.top < 30 && innerWidth - p.right >= 140, 'na Windows przypinka stoi u góry, obok przycisków okna'); toggleTop(false); }
      de.classList.replace(fr, was); }
    this.bare(false); ok(getComputedStyle($('header')).display !== 'none' && Math.abs(main.getBoundingClientRect().width - mw) < 2, 'powrót interfejsu');
    // okno da się przesuwać: niewidoczna warstwa z no-drag nie może leżeć nad paskiem (Electron liczy obszary przeciągania bez względu na przezroczystość)
    { const hr = $('header').getBoundingClientRect(), bad = [...document.querySelectorAll('body *')].filter(el => {
        const cs = getComputedStyle(el); if (cs.getPropertyValue('-webkit-app-region') !== 'no-drag' || el.closest('header')) return false;
        const hidden = cs.opacity === '0' || cs.pointerEvents === 'none' || cs.visibility === 'hidden'; if (!hidden || cs.display === 'none') return false;
        const r = el.getBoundingClientRect(); return r.width && r.height && r.left < hr.right && r.right > hr.left && r.top < hr.bottom && r.bottom > hr.top; });
      ok(!bad.length, 'pasek okna nie jest zasłonięty niewidoczną warstwą (' + bad.map(e => e.id || e.className).join(', ') + ')'); }
    // kółko myszy przybliża, gładzik przesuwa (zgłoszenie Michała 24.11.2026)
    { const K = (dy, wdy, dx = 0, mode = 0) => typeof wheelKind === 'function' ? wheelKind({ deltaY: dy, wheelDeltaY: wdy, deltaX: dx, deltaMode: mode }, true) : 'pad';
      ok(K(4, -120) === 'mouse', 'kółko myszy na Macu rozpoznane jako mysz');
      ok(K(100, -120) === 'mouse' && K(125, -120) === 'mouse' && K(-240, 240) === 'mouse', 'kółko myszy na Windows (także przy powiększeniu ekranu) rozpoznane jako mysz');
      ok(K(3, 0, 0, 1) === 'mouse', 'kółko w trybie linii rozpoznane jako mysz');
      ok(K(-2.5, 7.5) === 'pad' && K(40, -120) === 'pad' && K(10, -120, 3) === 'pad', 'gładzik rozpoznany jako gładzik');
      const z0 = board.view.z; main.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, deltaMode: 1, clientX: 300, clientY: 300, cancelable: true }));
      ok(board.view.z > z0, 'kółko myszy przybliża płótno'); }
    // przypięcie na wierzchu ma być wyraźnie widać (zgłoszenie Michała 24.11.2026)
    { const was = onTop, bg = () => { const c = getComputedStyle($('#topBtn'), '::before'); return c.content === 'none' ? getComputedStyle($('#topBtn')).backgroundColor : c.backgroundColor; };
      toggleTop(true); const on = bg(); toggleTop(false); const off = bg();
      ok(on === 'rgb(255, 107, 26)' && off !== on, 'przypięty przycisk pinezki jest pomarańczowy, odpięty nie');
      // przypięcie w trybie bez nawigacji: widać samą przypinkę z pastylki, a po ruchu myszy pastylka wyrasta wokół niej — pinezka nie przeskakuje (zgłoszenie Michała 27.11)
      toggleBare(true); document.body.classList.add('moving'); toggleTop(true); await new Promise(r => setTimeout(r, 500)); const pt = $('#pillTop'), r1 = pt.getBoundingClientRect();
      document.body.classList.remove('moving'); await new Promise(r => setTimeout(r, 500)); const r2 = pt.getBoundingClientRect(), op = el => +getComputedStyle(el).opacity;
      ok(op($('#fspill')) > .9 && op(pt) > .9 && op($('#pillUi')) < .1, 'w trybie bez nawigacji przypięcie widać w rogu (sama przypinka)');
      ok(Math.abs(r1.width - r2.width) < .5 && Math.abs(r1.height - r2.height) < .5, 'przypinka ma ten sam rozmiar w pastylce i w rogu');
      const sysR = document.documentElement.classList.contains('frame-win') && !document.documentElement.classList.contains('own-btns') ? 150 : 0;   // na Windows róg zajmują systemowe przyciski
      ok(innerWidth - sysR - r2.right <= 12 && r2.top <= 12 && r2.left > r1.left, 'bez ruchu myszy przypinka przejeżdża do narożnika');
      ok(getComputedStyle($('#fspill')).getPropertyValue('-webkit-app-region') !== 'no-drag', 'sama przypinka nie blokuje przeciągania okna');
      toggleTop(false); await new Promise(r => setTimeout(r, 300)); ok(op($('#fspill')) < .1, 'po odpięciu przypinka w rogu znika'); toggleBare(false); toggleTop(was); }
    // animacje „sprężyna” i reakcja porządkowania (prośba Michała 25.11.2026)
    { setTool('note'); const ind = $('#tools .ind'), on = $('#tools .ib[data-tool="note"]');
      ok(ind && Math.abs(ind.getBoundingClientRect().left - on.getBoundingClientRect().left) < 40 && ind.style.transform.includes('translate'), 'wskaźnik narzędzi przesuwa się pod wybrane narzędzie'); setTool('select');
      // wybrane narzędzie widać w obu motywach: wskaźnik wyraźnie jaśniejszy od tła grupy narzędzi
      const lum = c => { const m = c.match(/\d+/g).map(Number); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, th = document.documentElement.dataset.theme;
      for (const t of ['light', 'dark']) { document.documentElement.dataset.theme = t;
        const d = lum(getComputedStyle(ind).backgroundColor) - lum(getComputedStyle($('#tools')).backgroundColor);
        ok(d >= 12, 'wybrane narzędzie widać w motywie ' + (t === 'dark' ? 'ciemnym' : 'jasnym') + ' (różnica jasności ' + Math.round(d) + ')'); }
      document.documentElement.dataset.theme = th;
      sel.clear(); arrange(); ok($('#arrangeBtn').classList.contains('nie'), 'porządkowanie bez zaznaczenia potrząsa przyciskiem');
      const imgs = board.items.filter(i => i.type === 'image').slice(0, 3);
      if (imgs.length >= 2) { imgs[0].x += 500; drawAll(); sel = new Set(imgs.map(i => i.id)); arrange(); const el = els.get(imgs[0].id);
        ok(el.style.transition.includes('transform') || el.style.transform !== '', 'uporządkowane obrazy przejeżdżają na nowe miejsca');
        ok($('#arrangeBtn').classList.contains('tak'), 'przycisk porządkowania reaguje na udane porządkowanie'); undo(); sel.clear(); }
      else ok(false, 'za mało obrazów do sprawdzenia porządkowania'); }
    // mazak: wykreślanie uwag na obrazach (prośba Michała 25.11.2026)
    { const im = board.items.find(i => i.type === 'image');
      if (!im || typeof this.stroke !== 'function') ok(false, 'mazak: jest polecenie blatTest.stroke');
      else {
        im.z = Math.max(0, ...board.items.map(i => i.z || 0)) + 1; drawAll();
        const n0 = board.items.length, d = byId(this.stroke([[im.x + 20, im.y + 20], [im.x + im.w / 2, im.y + 30], [im.x + im.w - 20, im.y + 40]]));
        ok(d && d.type === 'drawing' && board.items.length === n0 + 1 && d.pts.length >= 2, 'mazak tworzy element „drawing” z punktami');
        ok(d && d.parent === im.id, 'kreska na obrazie przyczepia się do obrazu na wierzchu');
        const x0 = d.x; sel = new Set([im.id]); this.move(100, 0); ok(Math.abs(byId(d.id).x - (x0 + 100)) < 1, 'kreska przesuwa się razem z obrazem');
        const el = els.get(d.id); ok(getComputedStyle(el).pointerEvents === 'none', 'obszar kreski nie zasłania obrazu pod spodem');
        { const other = board.items.find(i => i.type === 'image' && i !== im); if (other) { other.z = im.z + 1; drawAll();
            ok(+els.get(d.id).style.zIndex > +els.get(im.id).style.zIndex && +els.get(d.id).style.zIndex < +els.get(other.id).style.zIndex, 'kreska leży tuż nad swoim obrazem, pod obrazami na wierzchu'); other.z = 0; drawAll(); } }
        sel = new Set([im.id]); this.remove(); ok(!byId(d.id), 'usunięcie obrazu usuwa jego kreski'); this.undo();
        ok(byId(d.id) && byId(im.id), 'cofnięcie przywraca obraz z kreską');
        const f = board.items.find(i => i.type === 'frame'); if (f) { drawItem(f); const n = board.items.filter(o => o.type !== 'frame' && o.type !== 'drawing' && inside(o, f)).length;
          ok(els.get(f.id).querySelector('span').textContent.startsWith(n ? String(n) : ''), 'ramka nie liczy kresek jako elementów'); }
        // ślad kreski (do klikania) ma stałą szerokość na ekranie także po przybliżeniu
        { const z0 = board.view.z, hw = () => +els.get(d.id).querySelector('.hit').getAttribute('stroke-width') * board.view.z * (d.w / d.bw);
          zoomAt(4); await new Promise(r => setTimeout(r, 250)); const h4 = hw(); zoomAt(z0 / board.view.z); await new Promise(r => setTimeout(r, 250));
          ok(h4 < 40, 'ślad kreski po przybliżeniu nie rośnie (' + Math.round(h4) + ' px)'); }
        // kreska zjechana strzałkami z obrazu odczepia się od niego
        { sel = new Set([d.id]); for (let i = 0; i < 60; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));
          ok(byId(d.id).parent !== im.id, 'kreska przesunięta strzałkami z obrazu odczepia się od niego'); this.undo(); sel.clear(); }
        ok(!els.get(d.id).querySelector('.hd') || (sel = new Set([d.id]), drawAll(), !els.get(d.id).querySelector('.hd')), 'sama kreska nie ma uchwytu zmiany rozmiaru'); sel.clear(); drawAll();
        sel = new Set([d.id]); this.remove(); sel.clear(); drawAll();
        // kolory, grubości i gumka
        if (typeof this.pen !== 'function') ok(false, 'mazak: jest polecenie blatTest.pen');
        else {
          const HL = PENS.findIndex(p => p[2]), p0 = this.pen(); this.pen({ c: HL, w: 2 });   // zakreślacz szukamy po rodzaju, nie po miejscu na liście (doszedł zielony)
          const hl = byId(this.stroke([[im.x + 30, im.y + 60], [im.x + 160, im.y + 62]]));
          ok(hl && hl.hl === true && hl.c !== PEN && hl.sw > penPx(0, 2) / board.view.z * 1.5, 'zakreślacz zapisuje się jako półprzezroczysta kreska w swoim kolorze');
          this.pen({ c: 1, w: 0 }); const th = byId(this.stroke([[im.x + 30, im.y + 120], [im.x + 160, im.y + 122]]));
          ok(th && th.sw < hl.sw && th.c !== hl.c && !th.hl, 'cienka czarna kreska jest cieńsza od zakreślacza');
          sel = new Set([th.id]); this.pen({ c: 2 }); ok(byId(th.id).c === PENS[2][0], 'kolor zmienia się na zaznaczonej kresce');
          // zielony mazak (prośba Michała 11.12): stoi w opcjach przed zakreślaczem i zmienia kolor kreski
          { const G = PENS.findIndex(p => p[1] === 'Zielony'); ok(G > 0 && G < HL && !PENS[G][2], 'mazak ma zielony kolor, przed zakreślaczem');
            if (G > 0) { this.pen({ c: G }); ok(byId(th.id).c === PENS[G][0], 'zaznaczona kreska zmienia się na zieloną'); setTool('pen'); const dots = [...document.querySelectorAll('#penopts .k')];
              ok(dots.length === PENS.length && dots[G].title === _t('Zielony'), 'w opcjach mazaka jest zielona kropka z podpowiedzią');
              await new Promise(r => setTimeout(r, 500));   // opcje wysuwają się przez 0,42 s — mierzymy dopiero po wysunięciu
              const pr = $('#penopts').getBoundingClientRect(), lr = dots[dots.length - 1].getBoundingClientRect(); ok(lr.right <= pr.right + 1, 'opcje mazaka mieszczą wszystkie kolory'); setTool('select'); sel = new Set([th.id]); }
            // zapamiętany w starej wersji zakreślacz (wtedy czwarty na liście) zostaje zakreślaczem, a nie robi się zielony
            ok(penMigrate({ c: 3, w: 1 }).c === HL && penMigrate({ c: 2, w: 1 }).c === 2 && penMigrate({ c: G, w: 1, pv: 2 }).c === G, 'zapamiętany kolor mazaka ze starej wersji przechodzi na właściwy'); }
          sel.clear(); const n1 = board.items.filter(i => i.type === 'drawing').length;
          this.eraseAt(im.x + 90, im.y + 121); ok(!byId(th.id) && board.items.filter(i => i.type === 'drawing').length === n1 - 1, 'gumka usuwa dotkniętą kreskę w całości');
          this.undo(); ok(byId(th.id), 'cofnięcie przywraca wymazaną kreskę');
          for (const o of board.items.filter(i => i.type === 'drawing')) sel.add(o.id); this.remove(); sel.clear(); this.pen(p0); drawAll();
        }
      } }
    // kopiowanie, wycinanie, wklejanie i powielanie (prośba Michała 25.11.2026)
    if (typeof this.copy !== 'function') ok(false, 'kopiowanie: są polecenia blatTest.copy / paste / duplicate');
    else {
      const im = board.items.find(i => i.type === 'image'), dr = byId(this.stroke([[im.x + 20, im.y + 20], [im.x + 120, im.y + 24]]));
      const n0 = board.items.length; sel = new Set([im.id]); this.copy(); await this.paste();
      const pIm = board.items.filter(i => i.type === 'image').slice(-1)[0], pDr = board.items.filter(i => i.type === 'drawing').find(d => d.parent === pIm.id);
      ok(board.items.length === n0 + 2 && pIm.id !== im.id && pIm.img.full === im.img.full && pDr, 'wklejony obraz ma nowe id, ten sam plik i swoją kopię kreski');
      ok([...sel].length === 2 && sel.has(pIm.id), 'wklejone elementy są zaznaczone');
      this.undo(); ok(board.items.length === n0, 'cofnięcie wklejenia');
      sel = new Set([im.id]); this.duplicate(); const dIm = board.items.filter(i => i.type === 'image').slice(-1)[0];
      ok(dIm.id !== im.id && Math.abs(dIm.x - im.x) > 0 && board.items.length === n0 + 2, 'powielanie robi kopię obok');
      this.undo();
      const cut = board.items.find(i => i.type === 'note') || byId(this.note(im.x, im.y - 80, 'do wycięcia')); const nb = board.items.length;
      sel = new Set([cut.id]); this.cut(); ok(!byId(cut.id) && board.items.length === nb - 1, 'wycinanie usuwa element');
      await this.paste(); ok(board.items.length === nb && board.items.some(i => i.type === 'note' && i.text === cut.text), 'wklejenie wyciętej notatki');
      // wycięcie ramki zabiera też jej zawartość (uwaga recenzenta)
      { const f = board.items.find(i => i.type === 'frame'); if (f) { const inside0 = board.items.filter(o => o.type !== 'frame' && inside(o, f)).map(o => o.id); const nb2 = board.items.length;
          sel = new Set([f.id]); this.cut(); ok(!byId(f.id) && inside0.every(id => !byId(id)) && board.items.length === nb2 - 1 - inside0.length, 'wycięcie ramki zabiera jej zawartość');
          this.undo(); ok(byId(f.id) && inside0.every(id => byId(id)), 'cofnięcie wycięcia ramki'); } }
      // tekst ze schowka z końcami wierszy Windows nadal rozpoznany jako nasza kopia
      { sel = new Set([cut.id]); const t = this.copy(); ok(isOurClip(t.replace(/\n/g, '\r\n')), 'kopia rozpoznana także z końcami wierszy Windows'); }
      // na inny blat: pliki obrazów jadą razem z nim
      const src = board.name; sel = new Set([im.id]); this.copy(); await this.newBoard('Wklejanie ' + Date.now()); await this.paste();
      const ni = board.items.find(i => i.type === 'image'); ok(ni && lastPaste && lastPaste.missing === 0, 'obraz wklejony na inny blat ma swój plik w nowym blacie');
      const tmp = board.name; await this.open(src); await api.boardTrash(tmp); await refreshBoards();
      sel = new Set([dr.id]); this.remove(); sel.clear(); drawAll();
    }
    // ustawienia w prawym górnym rogu, motyw i skróty w menu ustawień (wspólna zasada rodziny, 26.11.2026)
    { const sb = $('#setBtn'), hd = $('header'), btns = [...hd.querySelectorAll('.ib')].filter(b => b.offsetParent);
      ok(sb && hd.contains(sb) && btns[btns.length - 1] === sb, 'przycisk ustawień jest ostatni w górnym pasku');
      ok(!$('#themeBtn') && !$('#keysBtn'), 'na dole bocznego paska nie ma osobnych przycisków motywu i ściągi');
      const th0 = localStorage.getItem('blatTheme'); showSettings(); await new Promise(r => setTimeout(r, 30)); const t = $('#menu').innerText;
      ok(t.includes(_t('Jasny motyw')) && t.includes(_t('Ciemny motyw')) && t.includes(_t('Motyw jak w systemie')) && t.includes(_t('Skróty klawiszowe')), 'menu ustawień ma motyw i skróty klawiszowe');
      const mr = $('#menu').getBoundingClientRect(), br = sb.getBoundingClientRect(); ok(mr.top >= br.bottom - 1 && mr.right <= innerWidth, 'menu ustawień otwiera się pod przyciskiem');
      hideMenu(); setThemeMode('dark'); ok(document.documentElement.dataset.theme === 'dark', 'ciemny motyw z ustawień'); setThemeMode('light'); ok(document.documentElement.dataset.theme === 'light', 'jasny motyw z ustawień');
      if (th0) localStorage.setItem('blatTheme', th0); else localStorage.removeItem('blatTheme'); applyTheme(); }
    // ustawienia: wersja, aktualizacje, aktywowanie po najechaniu (prośba Michała 25.11.2026)
    { showSettings(); await new Promise(r => setTimeout(r, 50)); const t = $('#menu').innerText;
      ok(/Blat \S+/.test(t) && t.includes(_t('Sprawdź aktualizacje')), 'ustawienia pokazują wersję i „Sprawdź aktualizacje”');
      ok(t.includes(_t('Aktywuj Blat po najechaniu kursorem')), 'ustawienia mają aktywowanie po najechaniu'); hideMenu();
      const r0 = typeof hoverFocus !== 'undefined' && hoverFocus; if (typeof setHoverFocus === 'function') { setHoverFocus(true); ok(localStorage.getItem('blatHoverFocus') === '1', 'aktywowanie po najechaniu zapamiętane'); setHoverFocus(r0); } }
    // zmiana opisu przycisku (np. przypinka) nie przywraca systemowego dymka (uwaga recenzenta)
    { toggleTop(true); toggleTop(false); await new Promise(r => setTimeout(r, 30)); ok(!$('#topBtn').title && ($('#topBtn').dataset.tip || '').length > 0, 'przycisk po zmianie opisu nie ma systemowego dymka'); }
    // wciśnięcie przycisku widać także przy szybkim kliknięciu (ikona ugina się i sprężyście wraca)
    { const b = $('#arrangeBtn'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); dispatchEvent(new PointerEvent('pointerup', { button: 0 }));
      ok(b.classList.contains('wcis'), 'po szybkim kliknięciu przycisk zostaje chwilę wciśnięty'); await new Promise(r => setTimeout(r, 160)); ok(!b.classList.contains('wcis'), 'i wraca'); }
    // podpowiedź po zatrzymaniu kursora na narzędziu
    { hintLast = 0; const b = $('#tools .ib[data-tool="pen"]'); b.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); await new Promise(r => setTimeout(r, 250));
      ok(!$('#hint').classList.contains('on'), 'opis nie pojawia się przed upływem 0,5 s'); await new Promise(r => setTimeout(r, 450));
      const h = $('#hint'); ok(h && h.classList.contains('on') && h.textContent.includes(_t('Mazak')) && !b.title, 'po zatrzymaniu kursora na narzędziu pojawia się jego opis');
      b.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })); await new Promise(r => setTimeout(r, 50)); ok(h && !h.classList.contains('on'), 'opis znika po zjechaniu z narzędzia'); }
    // ===== audyt 27.11.2026 =====
    // pełny obraz tylko dla obrazów na ekranie (albo tuż obok), reszta zostaje przy miniaturze
    { const far = await this.addTest(2, 1600, 1000); const [a, b] = far.map(byId); b.x = a.x + 20000; drawAll();
      fit([a]); zoomAt(Math.max(1.05, 1000 / (Math.max(a.w, a.h) * board.view.z * DPR()))); await new Promise(r => setTimeout(r, 250));   // obraz na ekranie > 720 px w każdym oknie
      const src = it => els.get(it.id).firstChild.getAttribute('src');
      ok(src(a) === api.imageUrl(board.name, a.img.full), 'obraz na ekranie po przybliżeniu dostaje pełny plik');
      ok(src(b) === api.imageUrl(board.name, b.img.thumb), 'obraz daleko poza ekranem zostaje przy miniaturze');
      sel = new Set(far); removeSel(); fit(); }
    // nieudany zapis (np. odrzucona podmiana pliku na Windows) ponawia się sam
    const eN = errors.length;   // błędy wywołane celowo (EPERM, zapis blatu z kosza) zdejmujemy po tych przypadkach
    { api._failSave = 1; const n0 = byId(this.note(0, -600, 'zapis z ponowieniem')); await this.save(); clearTimeout(viewT);
      ok(dirty && $('#saved').textContent === _t('nie udało się zapisać'), 'nieudany zapis zostaje oznaczony');
      await new Promise(r => setTimeout(r, 2300)); const back = await api.boardLoad(board.name); api._failSave = 0;
      ok(!dirty && back && back.items.some(i => i.id === n0.id), 'nieudany zapis ponawia się bez kolejnej zmiany'); }
    // dwa zapisy naraz nie mieszają się, a po nich w pliku jest ostatni stan
    { const nn = byId(this.note(0, -700, 'pierwszy')); dirty = true; const p1 = saveNow(); nn.text = 'drugi'; dirty = true; const p2 = saveNow(); await Promise.all([p1, p2]);
      const back = await api.boardLoad(board.name); ok(back.items.find(i => i.id === nn.id).text === 'drugi', 'dwa zapisy pod rząd: w pliku zostaje ostatni stan'); }
    // import kilku obrazów przerwany przełączeniem blatu nie miesza plików między blatami
    { const src = board.name, other = await this.newBoard('Przełączanie ' + Date.now()); await this.open(src);
      const n0 = board.items.length, bl = await this.testBlobs(3, 900, 600), pr = addImages(bl); await this.open(other); await pr; await new Promise(r => setTimeout(r, 100));
      ok(board.name === other && !board.items.some(i => i.type === 'image'), 'obrazy importowane w tle nie trafiają do blatu, na który przełączono');
      await this.open(src); const imgs = board.items.filter(i => i.type === 'image');
      ok(board.items.length === n0 + 3 && imgs.every(i => api.imageUrl(src, i.img.full)), 'obrazy trafiają do blatu, na którym zaczął się import, razem z plikami');
      await api.boardTrash(other); await refreshBoards(); }
    // zapis blatu przeniesionego do kosza nie odtwarza go
    { const t = await this.newBoard('Kosz ' + Date.now()); this.note(0, 0, 'x'); await api.boardTrash(t); dirty = true; await saveNow(); const r = await api.boardsList();
      ok(!r.boards.some(b => b.name === t), 'zapis blatu z kosza nie tworzy go na nowo'); await this.open(name); }
    // folder blatu znika w trakcie pracy: zmiany zostają w oknie, napis mówi o tym, a gdy folder wróci, zapis się udaje
    { const t = await this.newBoard('Znika ' + Date.now()); const n1 = byId(this.note(0, 0, 'nie zgubić')); await this.save();
      await api.boardTrash(t); dirty = true; await saveNow();
      ok(dirty && $('#saved').textContent === _t('Folder blatu zniknął — zmiany nie są zapisywane'), 'zniknięcie folderu blatu: zmiany czekają w oknie i jest o tym napis');
      await api.boardNew(t); clearTimeout(saveT); await saveNow(); const back = await api.boardLoad(t);
      ok(!dirty && back && back.items.some(i => i.id === n1.id), 'gdy folder wraca, czekające zmiany się zapisują'); await api.boardTrash(t); await this.open(name); }
    errors.splice(eN, errors.length - eN, ...errors.slice(eN).filter(m => !/EPERM|nie istnieje/.test(m)));
    // menu kontekstowe w niskim oknie mieści się w oknie i nie wchodzi pod pasek okna
    { showMenu(20, 4, Array.from({ length: 60 }, (_, i) => ['Pozycja ' + i, () => {}])); const r = $('#menu').getBoundingClientRect();
      ok(r.top >= 8 && r.bottom <= innerHeight, 'długie menu mieści się w oknie'); ok(getComputedStyle($('#menu')).getPropertyValue('-webkit-app-region') === 'no-drag', 'menu nie jest obszarem przeciągania okna'); hideMenu(); }
    // podpowiedzi przy nazwie blatu i ścieżce folderu zostają (systemowe), bo nie są przyciskami
    ok(!!$('#bname').title && !!$('#where').title, 'nazwa blatu i ścieżka folderu mają podpowiedź');
    // usunięcie wyczyszczonej notatki ma własny krok cofania
    { const nn = byId(this.note(300, -500, 'do wyczyszczenia')); sel = new Set([nn.id]); this.move(50, 0); const x1 = nn.x;
      editNote(nn); els.get(nn.id).textContent = ''; els.get(nn.id).blur(); ok(!byId(nn.id), 'wyczyszczona notatka znika');
      this.undo(); const back = byId(nn.id); ok(back && back.x === x1 && back.text === 'do wyczyszczenia', 'cofnięcie przywraca notatkę bez cofania wcześniejszej zmiany');
      sel = new Set([nn.id]); removeSel(); }
    // licznik w ramce odświeża się po przesunięciu strzałkami
    { const f = board.items.find(i => i.type === 'frame'), o = f && board.items.find(i => i.type === 'image' && inside(i, f));
      if (f && o) { sel = new Set([o.id]); for (let i = 0; i < 40; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }));
        const n = board.items.filter(x => x.type !== 'frame' && x.type !== 'drawing' && inside(x, f)).length;
        ok(els.get(f.id).querySelector('span').textContent === (n ? n + ' ' + plural(n, 'element', 'elementy', 'elementów') : ''), 'licznik ramki po przesunięciu strzałkami');
        this.undo(); sel.clear(); drawAll(); } else ok(false, 'licznik ramki: brak ramki z obrazem'); }
    // dwuklik z mazakiem nie tworzy notatki
    { setTool('pen'); const n0 = board.items.length, r = main.getBoundingClientRect();
      main.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: r.left + 5, clientY: r.bottom - 5 }));
      ok(board.items.length === n0, 'dwuklik z mazakiem nie tworzy notatki'); setTool('select'); }
    // samo kliknięcie w uchwyt zmiany rozmiaru nie dodaje kroku cofania
    { const im = board.items.find(i => i.type === 'image'); sel = new Set([im.id]); drawAll(); const u0 = undoStack.length, hd = els.get(im.id).querySelector('.hd'), r = hd.getBoundingClientRect();
      hd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, clientX: r.left + 3, clientY: r.top + 3, pointerId: 1 }));
      main.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, clientX: r.left + 3, clientY: r.top + 3, pointerId: 1 }));
      ok(undoStack.length === u0, 'kliknięcie w uchwyt bez przeciągania nie dodaje kroku cofania'); sel.clear(); drawAll(); }
    // notatka przyjmuje wklejany tekst bez formatowania
    { const nn = byId(this.note(0, -800, 'x')); ok(/plaintext-only/.test(els.get(nn.id).getAttribute('contenteditable') || '') || (editNote(nn), els.get(nn.id).contentEditable === 'plaintext-only'), 'notatka przy edycji przyjmuje tylko czysty tekst'); els.get(nn.id).blur(); }
    // skróty w menu zgodne z systemem
    { const im = board.items.find(i => i.type === 'image'); sel = new Set([im.id]); drawAll(); const r = els.get(im.id).getBoundingClientRect();
      main.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 5, clientY: r.top + 5 }));
      const t = $('#menu').innerText; ok(isMac ? t.includes('⌫') && !t.includes('Del') : t.includes('Delete'), 'skrót usuwania w menu zgodny z systemem'); hideMenu(); sel.clear(); drawAll(); }
    { renderKeys(); const t = $('#keys').innerText; ok(isMac || !t.includes('⇧'), 'ściąga na Windows pisze Shift, nie ⇧'); }
    // w trybie bez nawigacji pastylka, gdy jej nie widać, nie blokuje przeciągania okna
    { toggleBare(true); document.body.classList.remove('moving'); ok(getComputedStyle($('#fspill')).getPropertyValue('-webkit-app-region') !== 'no-drag', 'niewidoczna pastylka nie blokuje przeciągania okna'); toggleBare(false); }
    // zmiana nazwy trwa, a w tym czasie kliknięto inny blat: nowa nazwa dostaje się temu blatowi, który zmieniano (zgłoszenie recenzenta)
    { const A = await this.newBoard('A ' + Date.now()); const na = byId(this.note(0, 0, 'treść A')); await this.save();
      const B = await this.newBoard('B ' + Date.now()); const nb = byId(this.note(0, 0, 'treść B')); await this.save();
      api._slowRename = 200; const pr = this.rename(B + ' nowa'); const po = this.open(A); await pr; await po; api._slowRename = 0;
      const bn = await api.boardLoad(B + ' nowa'), an = await api.boardLoad(A);
      ok(bn && bn.items.some(i => i.id === nb.id) && !bn.items.some(i => i.id === na.id) && an && an.items.some(i => i.id === na.id) && board.name === A, 'zmiana nazwy w trakcie przełączania blatu nie miesza treści blatów');
      await api.boardTrash(A); await api.boardTrash(B + ' nowa'); await this.open(name); }
    // pole zmiany nazwy otwarte, a w tym czasie otwiera się inny blat (np. z menu, gdy okno nie ma fokusu i pole nie straciło go samo): pole się zamyka, nazwa w pasku jest nazwą otwartego blatu
    // blurNaZdjecie: jak Chrome w oknie z fokusem — zdjęcie pola z paska wywołuje najpierw jego „blur” (tu niezależnie od fokusu okna)
    const blurNaZdjecie = inp => { const rw = inp.replaceWith.bind(inp); let raz = true; inp.replaceWith = n => { if (raz) { raz = false; inp.onblur && inp.onblur(); } if (inp.isConnected) rw(n); }; };
    { const A = await this.newBoard('Pole ' + Date.now()); renameStart(); let err = ''; const inp = $('header input'); inp.value = A + ' x'; blurNaZdjecie(inp);
      try { await this.open(name); while (renaming) await renaming; } catch (e) { err = ' — błąd: ' + e.message; }
      ok(!err && !$('header input') && $('#bname') && $('#bname').textContent === name && board.name === name && !(await api.boardsList()).boards.some(x => x.name === A + ' x'), 'otwarcie innego blatu przy otwartym polu nazwy zamyka pole i niczego nie przemianowuje' + err);
      try { await this.open(name); } catch (e) {} await api.boardTrash(A); await refreshBoards(); }
    // Esc w polu nazwy blatu nie zmienia nazwy (zdjęcie pola wywołuje „blur”, który zatwierdzał wpisaną nazwę)
    { const A = await this.newBoard('Esc ' + Date.now()); renameStart(); const inp = $('header input'); inp.value = A + ' zmieniona'; blurNaZdjecie(inp);
      inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); while (renaming) await renaming;
      ok(board.name === A && bnameEl().textContent === A && !$('header input') && !(await api.boardsList()).boards.some(x => x.name === A + ' zmieniona'), 'Esc w polu nazwy blatu nie zmienia nazwy');
      await this.open(name); await api.boardTrash(A); await api.boardTrash(A + ' zmieniona').catch(() => {}); await refreshBoards(); }
    // nowy blat w trakcie zmiany nazwy: nowa nazwa trafia do zmienianego blatu, a po ponownym otwarciu blat ma nazwę folderu
    { const A = await this.newBoard('Zmiana ' + Date.now()); this.note(0, 0, 'a'); await this.save(); api._slowRename = 200;
      const pr = this.rename(A + ' v1'); const nb = newBoard(); await pr; await nb; api._slowRename = 0; const inp = $('header input'); if (inp) inp.blur(); await new Promise(r => setTimeout(r, 50));   // pole nazwy nowego blatu
      const back = await api.boardLoad(A + ' v1'); ok(back && back.name === A + ' v1' && back.items.length === 1, 'nowy blat w trakcie zmiany nazwy: zmieniony blat ma nową nazwę i swoją treść');
      ok(board.name !== A + ' v1' && board.name !== A, 'nowy blat jest osobnym blatem'); const nn = board.name; await this.open(name); await api.boardTrash(A + ' v1'); await api.boardTrash(nn); await refreshBoards(); }
    // wskaźnik narzędzi po trybie bez nawigacji
    { this.bare(true); this.tool('note'); this.bare(false); const ind = $('#tools .ind'), on = $('#tools .ib[data-tool="note"]');
      ok(ind.style.opacity !== '0' && on.offsetLeft > 0 && ind.style.transform === 'translateX(' + on.offsetLeft + 'px)', 'wskaźnik narzędzi po wyjściu z trybu bez nawigacji stoi pod narzędziem'); this.tool('select'); }
    // import skończony po przełączeniu blatu nie zmienia „ostatnio otwartego” blatu
    { const src = board.name, other = await this.newBoard('Ostatni ' + Date.now()); await this.open(src); const bl = await this.testBlobs(2, 600, 400), pr = addImages(bl); await this.open(other); await pr;
      ok((await api.boardsList()).last === other, 'import w tle nie zmienia ostatnio otwartego blatu'); await this.open(src); await api.boardTrash(other); await refreshBoards(); }
    // polecenia testowe dla funkcji bez myszy: zmiana nazwy, kolejność warstw, narzędzie, motyw, rozmiar
    { const t = await this.newBoard('Nazwa ' + Date.now()); const n2 = await this.rename(t + ' b'); ok(n2 === t + ' b' && board.name === n2 && (await api.boardsList()).boards.some(x => x.name === n2), 'zmiana nazwy blatu');
      const a = byId(this.note(0, 0, 'a')), c = byId(this.note(10, 10, 'c')); sel = new Set([a.id]); this.reorder(1); ok((a.z || 0) > (c.z || 0), 'na wierzch'); this.reorder(-1); ok((a.z || 0) < (c.z || 0), 'na spód');
      ok(this.tool('pen') === 'pen' && this.tool('select') === 'select', 'wybór narzędzia');
      const im = byId((await this.addTest(1, 800, 400))[0]), w0 = im.w; this.resize(im.id, w0 * 2); ok(im.w === w0 * 2 && Math.abs(im.w / im.h - 2) < .02, 'zmiana rozmiaru obrazu z zachowaniem proporcji'); this.undo(); ok(byId(im.id).w === w0, 'cofnięcie zmiany rozmiaru');
      await this.trash(); ok(!(await api.boardsList()).boards.some(x => x.name === n2), 'przeniesienie blatu do kosza'); await this.open(name); }
    // aktualizacja nie siedzi w bocznym pasku: kropka na przycisku ustawień, stan i instalacja w menu ustawień (zgłoszenie Michała 27.11)
    { const u0 = updState; updShow({ state: 'ready', version: '9.9.9', current: '0.2.6' });
      ok(!$('aside #upd') && !document.querySelector('aside button:not(.ib)'), 'w bocznym pasku nie ma informacji o aktualizacji');
      ok($('#setBtn').classList.contains('upd'), 'nowa wersja: kropka na przycisku ustawień');
      showSettings(); ok($('#menu').innerText.includes(_t('Instaluję…')), 'stan aktualizacji w menu ustawień'); hideMenu();
      updShow({ state: 'none', current: '0.2.6' }); ok(!$('#setBtn').classList.contains('upd'), 'bez nowej wersji nie ma kropki'); updState = u0; updShow(u0); }
    // ustawienia mają „Ukryj interfejs” (Tab), jak menu kontekstowe płótna (prośba Michała 27.11)
    { showSettings(); const row = [...$('#menu').querySelectorAll('button')].find(x => x.firstChild.textContent === _t('Ukryj interfejs'));
      ok(row && row.querySelector('kbd') && row.querySelector('kbd').textContent === 'Tab', 'w ustawieniach jest „Ukryj interfejs” ze skrótem Tab');
      if (row) row.click(); ok(isBare(), '„Ukryj interfejs” w ustawieniach chowa interfejs'); toggleBare(false); hideMenu(); }
    // pole tekstowe przy krawędzi (np. nazwa ramki) nie może przewinąć płótna — inaczej kursor i elementy się rozjeżdżają
    { main.scrollLeft = 300; main.scrollTop = 200; await new Promise(r => setTimeout(r, 30)); ok(main.scrollLeft === 0 && main.scrollTop === 0, 'płótno nie daje się przewinąć (fokus pola tekstowego)'); }
    // ===== wyrównywanie, przyciąganie, skalowanie wielu (prośba Michała 27.11, jak w Blacie w przeglądarce i w Miro) =====
    { const tb = await this.newBoard('Wyrównanie ' + Date.now()), tin = $('header input'); if (tin) tin.blur();   // osobny blat: inne elementy nie wpływają na przyciąganie
      const ids = await this.addTest(3, 800, 600); let [a, b, c] = ids.map(byId); const rebind = () => { [a, b, c] = ids.map(byId); };   // cofanie podmienia obiekty elementów
      const put = () => { a.x = 0; a.y = 0; a.w = 400; a.h = 300; b.x = 500; b.y = 60; b.w = 300; b.h = 150; c.x = 900; c.y = -40; c.w = 200; c.h = 300; drawAll(); };
      put(); sel = new Set(ids);
      this.align('top'); ok(a.y === -40 && b.y === -40 && c.y === -40, 'wyrównaj do góry');
      put(); this.align('bottom'); ok(a.y + a.h === 300 && b.y + b.h === 300 && c.y + c.h === 300, 'wyrównaj do dołu');
      put(); this.align('cy'); const cy = v => v.y + v.h / 2; ok(Math.abs(cy(a) - cy(b)) <= 1 && Math.abs(cy(b) - cy(c)) <= 1, 'wyrównaj do osi poziomej (środki na jednej wysokości)');
      put(); this.align('left'); ok(a.x === 0 && b.x === 0 && c.x === 0, 'wyrównaj do lewej');
      put(); this.align('right'); ok(a.x + a.w === 1100 && b.x + b.w === 1100, 'wyrównaj do prawej');
      put(); this.align('cx'); const cx = v => v.x + v.w / 2; ok(Math.abs(cx(a) - cx(b)) <= 1 && Math.abs(cx(a) - cx(c)) <= 1, 'wyrównaj do osi pionowej');
      put(); b.x = 420; drawAll(); this.align('dx'); ok(Math.abs((b.x - (a.x + a.w)) - (c.x - (b.x + b.w))) <= 1 && a.x === 0 && c.x + c.w === 1100, 'równe odstępy w poziomie, skrajne zostają');
      put(); const r0 = [a, b, c].map(v => v.w / v.h); this.align('sameH');
      ok(a.h === b.h && b.h === c.h && [a, b, c].every((v, i) => Math.abs(v.w / v.h - r0[i]) < .02), 'wspólna wysokość z zachowaniem proporcji');
      ok(b.x >= a.x + a.w && c.x >= b.x + b.w, 'po wspólnej wysokości obrazy w rzędzie nie nachodzą na siebie');
      put(); this.align('sameW'); ok(a.w === b.w && b.w === c.w && [a, b, c].every((v, i) => Math.abs(v.w / v.h - r0[i]) < .02), 'wspólna szerokość z zachowaniem proporcji');
      put(); const u0 = undoStack.length; this.align('top'); ok(undoStack.length === u0 + 1, 'wyrównanie to jeden krok cofania'); this.undo(); rebind(); ok(b.y === 60 && c.y === -40, 'cofnięcie wyrównania');
      // kreska mazaka jedzie z obrazem, ramka z zawartością wyrównuje się w całości
      put(); const st = byId(this.stroke([[b.x + 20, b.y + 20], [b.x + 80, b.y + 40]])), sx = st.x - b.x, sy = st.y - b.y;
      sel = new Set(ids); this.align('top'); ok(Math.abs(st.x - b.x - sx) < 1 && Math.abs(st.y - b.y - sy) < 1, 'kreska mazaka jedzie z wyrównanym obrazem');
      put(); sel = new Set([c.id]); frameAround([c]); const fr = selItems()[0]; const fin = document.querySelector('.fl input'); if (fin) fin.blur(); const off = c.y - fr.y; sel = new Set([a.id, fr.id]); this.align('top');
      ok(fr.y === Math.min(0, fr.y) && c.y - fr.y === off, 'ramka wyrównuje się razem z zawartością');
      sel = new Set([fr.id]); removeSel(); sel = new Set([st.id]); removeSel();
      // za mało zaznaczonych: przycisk potrząsa się i jest podpowiedź
      sel = new Set([a.id]); this.align('left'); ok($('#arrangeBtn').classList.contains('nie'), 'wyrównanie jednego elementu: przycisk potrząsa się');
      sel = new Set([a.id, b.id]); put(); this.align('dx'); ok(b.x === 500 && $('#arrangeBtn').classList.contains('nie'), 'równe odstępy potrzebują trzech elementów');
      // skróty ⌥/Alt
      put(); sel = new Set(ids); dispatchEvent(new KeyboardEvent('keydown', { key: isMac ? 'å' : 'a', code: 'KeyA', altKey: true })); ok(a.x === 0 && b.x === 0 && c.x === 0, '⌥A / Alt+A wyrównuje do lewej');
      put(); dispatchEvent(new KeyboardEvent('keydown', { key: 'H', code: 'KeyH', altKey: true, shiftKey: true })); ok(Math.abs((b.x - (a.x + a.w)) - (c.x - (b.x + b.w))) <= 1, '⌥⇧H / Alt+Shift+H: równe odstępy w poziomie');
      // przycisk układania otwiera menu z wyrównaniem
      put(); $('#arrangeBtn').click(); const mt = $('#menu').innerText; ok(mt.includes(_t('Wyrównaj do lewej')) && mt.includes(_t('Wspólna wysokość')) && mt.includes(_t('Równe odstępy w poziomie')) && mt.includes(_t('Ułóż w rzędach')), 'przycisk układania otwiera menu wyrównywania'); hideMenu();
      // przyciąganie przy przesuwaniu: krawędź do krawędzi, z linią pomocniczą; ⌥/Alt wyłącza
      const drag = async (el, fx, fy, tx, ty, opt = {}) => { const P = (t, x, y, tg) => tg.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: x, clientY: y, pointerId: 1, ...opt }));
        P('pointerdown', fx, fy, el); P('pointermove', (fx + tx) / 2, (fy + ty) / 2, main); P('pointermove', tx, ty, main); const g = $('#guides') ? $('#guides').childElementCount : 0; P('pointerup', tx, ty, main); return g; };
      const scr = (x, y) => { const r = main.getBoundingClientRect(), v = board.view; return [r.left + v.x + x * v.z, r.top + v.y + y * v.z]; };
      put(); sel.clear(); drawAll(); fit([a, b]); await new Promise(r => setTimeout(r, 30));
      let [fx, fy] = scr(b.x + 50, b.y + 50), [tx, ty] = scr(b.x + 50, b.y + 50 - 60 + 3 / board.view.z);   // b o 57 w górę → górna krawędź 3 px ekranu pod górą a
      let g = await drag(els.get(b.id), fx, fy, tx, ty); ok(b.y === a.y, 'przesuwany obraz przyciąga się do krawędzi innego'); ok(g > 0, 'przy przyciąganiu widać linię pomocniczą'); ok(!$('#guides') || !$('#guides').childElementCount, 'po puszczeniu linie znikają');
      put(); [fx, fy] = scr(b.x + 50, b.y + 50); [tx, ty] = scr(b.x + 50, b.y + 50 - 60 + 3 / board.view.z); await drag(els.get(b.id), fx, fy, tx, ty, { altKey: true }); ok(b.y !== a.y, '⌥ / Alt przy przeciąganiu wyłącza przyciąganie');
      this.undo(); rebind();
      // równe odstępy: trzeci obraz przyciąga się do odstępu jak między pierwszymi dwoma
      put(); b.y = 0; b.h = 300; b.w = 300; c.y = 0; c.x = 900 + 7; drawAll(); fit([a, b, c]); await new Promise(r => setTimeout(r, 30));   // odstęp a–b = 100, b–c = 107
      [fx, fy] = scr(c.x + 50, c.y + 50); [tx, ty] = [fx - 5, fy]; await drag(els.get(c.id), fx, fy, tx, ty); ok(c.x - (b.x + b.w) === 100, 'przyciąganie do równego odstępu');   // 5 px na ekranie w lewo, w każdym powiększeniu
      // zmiana rozmiaru przyciąga prawą krawędź do krawędzi innego obrazu
      put(); a.y = 400; drawAll(); sel = new Set([a.id]); drawAll(); fit([a, b]); await new Promise(r => setTimeout(r, 30));
      const hd = els.get(a.id).querySelector('.hd.br'), [cx0, cy0] = scr(a.x + a.w, a.y + a.h); [tx, ty] = scr(b.x + b.w - 4 / board.view.z, a.y + a.h);   // chwyt dokładnie w rogu, róg 4 px przed krawędzią
      await drag(hd, cx0, cy0, tx, ty); ok(a.x + a.w === b.x + b.w, 'zmiana rozmiaru przyciąga się do krawędzi innego obrazu');
      // skalowanie wielu: wspólna ramka zaznaczenia z uchwytem, proporcje i odległości skalują się razem
      put(); sel = new Set([a.id, b.id]); drawAll(); fit([a, b]); await new Promise(r => setTimeout(r, 30));
      const gb = $('#gbox'), gh = gb && gb.querySelector('.hd.br'); ok(gb && gb.style.display !== 'none' && gh, 'przy kilku zaznaczonych jest wspólna ramka z uchwytem');
      if (gh) { const box0 = bbox([a, b]), bx0 = b.x - a.x, [gx0, gy0] = scr(box0.x + box0.w, box0.y + box0.h); [tx, ty] = scr(box0.x + box0.w * 1.5, box0.y + box0.h * 1.5);
        await drag(gh, gx0, gy0, tx, ty, { altKey: true }); const k = a.w / 400;
        ok(Math.abs(k - 1.5) < .02 && Math.abs(b.w / 300 - k) < .02 && Math.abs((b.x - a.x) / bx0 - k) < .02 && a.x === 0 && a.y === 0, 'skalowanie wielu elementów naraz od lewego górnego rogu');
        this.undo(); rebind(); ok(a.w === 400 && b.w === 300, 'cofnięcie skalowania wielu'); }
      sel = new Set([a.id]); drawAll(); ok(!$('#gbox') || $('#gbox').style.display === 'none', 'przy jednym zaznaczonym nie ma wspólnej ramki');
      // skalowanie za każdy z czterech narożników (prośba Michała 27.11): przeciwległy narożnik stoi w miejscu
      { put(); sel = new Set([a.id]); drawAll(); fit([a, b]); await new Promise(r => setTimeout(r, 30));
        ok(els.get(a.id).querySelectorAll('.hd').length === 4, 'zaznaczony obraz ma uchwyty we wszystkich czterech narożnikach');
        const r0 = { x: a.x, y: a.y, w: a.w, h: a.h }, [hx, hy] = scr(a.x, a.y), [tx3, ty3] = scr(a.x - 100, a.y - 75);
        await drag(els.get(a.id).querySelector('.hd.tl'), hx, hy, tx3, ty3, { altKey: true });
        ok(Math.abs(a.x + a.w - (r0.x + r0.w)) <= 1 && Math.abs(a.y + a.h - (r0.y + r0.h)) <= 1 && Math.abs(a.w - 500) <= 2 && Math.abs(a.w / a.h - 4 / 3) < .02, 'lewy górny narożnik: prawy dolny stoi, proporcje zostają');
        this.undo(); rebind(); put(); sel = new Set([a.id]); drawAll();
        const [hx2, hy2] = scr(a.x + a.w, a.y), [tx4, ty4] = scr(a.x + a.w + 100, a.y - 75); await drag(els.get(a.id).querySelector('.hd.tr'), hx2, hy2, tx4, ty4, { altKey: true });
        ok(a.x === 0 && Math.abs(a.y + a.h - 300) <= 1 && Math.abs(a.w - 500) <= 2, 'prawy górny narożnik: lewy dolny stoi'); this.undo(); rebind();
        // wspólna ramka kilku: lewy dolny narożnik, prawy górny róg ramki stoi
        put(); sel = new Set([a.id, b.id]); drawAll(); const g0 = bbox([a, b]); ok($('#gbox').querySelectorAll('.hd').length === 4, 'wspólna ramka ma cztery uchwyty');
        const [gx1, gy1] = scr(g0.x, g0.y + g0.h), [gx2, gy2] = scr(g0.x - g0.w * .5, g0.y + g0.h * 1.5); await drag($('#gbox .hd.bl'), gx1, gy1, gx2, gy2, { altKey: true }); rebind();
        const g1 = bbox([a, b]); ok(Math.abs(g1.x + g1.w - (g0.x + g0.w)) <= 2 && Math.abs(g1.y - g0.y) <= 2 && Math.abs(g1.w / g0.w - 1.5) < .02, 'wspólna ramka: lewy dolny narożnik, prawy górny stoi'); this.undo(); rebind();
        // lewy narożnik też przyciąga się do krawędzi innego obrazu
        put(); sel = new Set([b.id]); drawAll(); const [bx1, by1] = scr(b.x, b.y), [bx2, by2] = scr(400 + 3 / board.view.z, b.y);
        await drag(els.get(b.id).querySelector('.hd.tl'), bx1, by1, bx2, by2); rebind(); ok(b.x === 400 && b.x + b.w === 800, 'lewy narożnik przyciąga się do krawędzi innego obrazu'); this.undo(); rebind();
        // notatka za lewy narożnik: zmienia się szerokość, prawa krawędź stoi
        const nt = byId(this.note(0, 600, 'notatka')); nt.w = 300; sel = new Set([nt.id]); drawAll(); const right0 = nt.x + nt.w, [nx, ny] = scr(nt.x, nt.y), [nx2] = scr(nt.x - 80, 0);
        await drag(els.get(nt.id).querySelector('.hd.tl'), nx, ny, nx2, ny, { altKey: true }); ok(Math.abs(nt.x + nt.w - right0) <= 1 && Math.abs(nt.w - 380) <= 2, 'notatka za lewy narożnik: prawa krawędź stoi'); sel = new Set([nt.id]); removeSel(); }
      // uchwyty na środkach boków ramki (prośba Michała 2.12): przesuwają tylko jeden bok, zawartość stoi
      { put(); sel = new Set([c.id]); frameAround([c]); const fi = document.querySelector('.fl input'); if (fi) fi.blur(); const fid = selItems()[0].id; let fr = byId(fid);
        const pick = () => { rebind(); fr = byId(fid); sel = new Set([fid]); drawAll(); return els.get(fid); };
        let fe = pick(); fit([a, b, c]); await new Promise(r => setTimeout(r, 30));
        ok(fe.querySelectorAll('.hd').length === 8 && ['t', 'b', 'l', 'r'].every(k => fe.querySelector('.hd.' + k)), 'zaznaczona ramka ma osiem uchwytów: narożniki i środki boków');
        const f0 = { x: fr.x, y: fr.y, w: fr.w, h: fr.h }, c0 = { x: c.x, y: c.y, w: c.w, h: c.h }, u0 = undoStack.length;
        let [p, q] = scr(fr.x + fr.w, fr.y + fr.h / 2), [p2, q2] = scr(fr.x + fr.w + 120, fr.y + fr.h / 2 + 50);
        if (fe.querySelector('.hd.r')) await drag(fe.querySelector('.hd.r'), p, q, p2, q2, { altKey: true });
        ok(Math.abs(fr.w - f0.w - 120) <= 2 && fr.x === f0.x && fr.y === f0.y && fr.h === f0.h && c.x === c0.x && c.w === c0.w && undoStack.length === u0 + 1, 'prawy bok ramki: zmienia się tylko szerokość, zawartość stoi');
        if (undoStack.length > u0) this.undo(); fe = pick();
        [p, q] = scr(fr.x + fr.w / 2, fr.y); [p2, q2] = scr(fr.x + fr.w / 2 + 40, fr.y - 80);
        if (fe.querySelector('.hd.t')) await drag(fe.querySelector('.hd.t'), p, q, p2, q2, { altKey: true });
        ok(Math.abs(fr.y - (f0.y - 80)) <= 2 && Math.abs(fr.y + fr.h - (f0.y + f0.h)) <= 1 && fr.x === f0.x && fr.w === f0.w && c.y === c0.y && c.h === c0.h, 'górny bok ramki: dolny stoi, szerokość bez zmian');
        if (undoStack.length > u0) this.undo(); fe = pick();
        [p, q] = scr(fr.x, fr.y + fr.h / 2); [p2, q2] = scr(fr.x - 60, fr.y + fr.h / 2 - 30);
        if (fe.querySelector('.hd.l')) await drag(fe.querySelector('.hd.l'), p, q, p2, q2, { altKey: true });
        ok(Math.abs(fr.x - (f0.x - 60)) <= 2 && Math.abs(fr.x + fr.w - (f0.x + f0.w)) <= 1 && fr.y === f0.y && fr.h === f0.h, 'lewy bok ramki: prawy stoi, wysokość bez zmian');
        if (undoStack.length > u0) this.undo(); fe = pick();
        [p, q] = scr(fr.x + fr.w / 2, fr.y + fr.h); [p2, q2] = scr(fr.x + fr.w / 2, fr.y + fr.h + 70);
        if (fe.querySelector('.hd.b')) await drag(fe.querySelector('.hd.b'), p, q, p2, q2, { altKey: true });
        ok(Math.abs(fr.h - f0.h - 70) <= 2 && fr.y === f0.y && fr.x === f0.x && fr.w === f0.w, 'dolny bok ramki: zmienia się tylko wysokość');
        if (undoStack.length > u0) this.undo(); pick(); removeSel(); rebind(); }
      // pasek wyrównywania przy zaznaczeniu (prośba Michała 2.12): pojawia się sam, gdy zaznaczone są co najmniej dwa elementy
      { put(); sel = new Set([a.id, b.id]); drawAll(); fit([a, b, c]); await new Promise(r => setTimeout(r, 220));
        const ab = $('#abar'), on = () => !!ab && ab.classList.contains('on'), mr = main.getBoundingClientRect(), r = ab ? ab.getBoundingClientRect() : { left: -1, right: -1, top: -1, bottom: -1 };
        ok(on() && ab.querySelectorAll('.ib').length === 8, 'przy kilku zaznaczonych pojawia się pasek wyrównywania z ośmioma przyciskami');
        ok(on() && r.left >= mr.left && r.right <= mr.right && r.top >= mr.top && r.bottom <= mr.bottom, 'pasek wyrównywania mieści się w płótnie');
        const gr = $('#gbox').getBoundingClientRect(); ok(on() && (r.bottom <= gr.top || r.top >= gr.bottom), 'pasek wyrównywania nie zasłania zaznaczenia');
        ok(on() && [...ab.querySelectorAll('.ib')].every(x => (x.title || x.dataset.tip || '').length > 3), 'przyciski paska mają podpowiedzi');
        const bt = ab && ab.querySelector('.ib[data-how="top"]'); if (bt) bt.click(); ok(a.y === b.y && bt && bt.classList.contains('tak'), 'przycisk paska wyrównuje do góry i potwierdza to błyskiem');
        if (a.y === b.y) { this.undo(); rebind(); } sel = new Set([a.id, b.id]); drawAll();
        const bd = ab && ab.querySelector('.ib[data-how="dx"]'); if (bd) bd.click(); ok(bd && bd.classList.contains('nie') && b.x === 500, 'równe odstępy przy dwóch elementach: przycisk paska się potrząsa');
        const ie = els.get(a.id), [ax, ay] = scr(a.x + 20, a.y + 20), P = (t, tg) => tg.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: ax, clientY: ay, pointerId: 1 }));
        P('pointerdown', ie); ok(!on(), 'pasek chowa się na czas przeciągania'); P('pointerup', main); await new Promise(r => setTimeout(r, 30)); ok(on(), 'i wraca po puszczeniu');
        // po recenzji: zgubione puszczenie przycisku (ruch już bez przycisku) też przywraca pasek
        P('pointerdown', ie); main.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 0, clientX: ax + 5, clientY: ay + 5, pointerId: 1 })); await new Promise(r => setTimeout(r, 30)); ok(on(), 'pasek wraca także po zgubionym puszczeniu przycisku');
        showMenu(ax, ay, [['x', () => {}]]); ok(!on(), 'przy otwartym menu paska nie ma'); hideMenu(); ok(on(), 'i wraca po zamknięciu menu');
        { const v0 = { ...board.view }; board.view.y = -(a.y + a.h + b.h + 400) * board.view.z; applyView(); await new Promise(r => setTimeout(r, 220)); ok(!on(), 'zaznaczenie poza ekranem: paska nie ma');
          const hh = this.abar().h; board.view.y = main.getBoundingClientRect().height - (Math.min(a.y, b.y) + 30) * board.view.z; applyView(); ok(!on(), 'pasek chowa się na czas ruchu widoku'); await new Promise(r => setTimeout(r, 220));
          const rr = ab.getBoundingClientRect(), m2 = main.getBoundingClientRect(); ok(on() && rr.top >= m2.top && rr.bottom <= m2.bottom && hh > 0, 'zaznaczenie przy dolnej krawędzi: pasek zostaje w płótnie');
          board.view.y = (20 - Math.max(a.y + a.h, b.y + b.h)) * board.view.z; applyView(); await new Promise(r => setTimeout(r, 220));
          const r3 = ab.getBoundingClientRect(); ok(on() && r3.top >= m2.top && r3.bottom <= m2.bottom, 'zaznaczenie przy górnej krawędzi: pasek nie wchodzi na górny pasek programu');
          board.view = v0; applyView(); await new Promise(r => setTimeout(r, 220)); }
        { const fid2 = (sel = new Set([c.id]), frameAround([c]), selItems()[0].id), fi2 = document.querySelector('.fl input'); if (fi2) fi2.blur(); const w0 = byId(fid2).w, x0 = byId(fid2).x;
          this.resizeEdge(fid2, 'l', -40); ok(byId(fid2).w === w0 + 40 && byId(fid2).x === x0 - 40, 'polecenie resizeEdge przesuwa jeden bok ramki'); sel = new Set([fid2]); removeSel(); rebind(); sel = new Set([a.id, b.id]); drawAll(); }
        setTool('note'); ok(!on(), 'pasek wyrównywania znika przy innym narzędziu'); setTool('select'); ok(on(), 'i wraca przy zaznaczaniu');
        sel = new Set([a.id]); drawAll(); ok(!on(), 'przy jednym zaznaczonym paska wyrównywania nie ma'); }
      // ===== po recenzji =====
      // przesunięcie samej kreski (bez obrazu pod spodem) nie psuje jej położenia
      { put(); const st = byId(this.stroke([[1300, 600], [1400, 650]])); sel = new Set([st.id]); drawAll(); const [p0, q0] = scr(st.x + 2, st.y + 2);
        const P = (t, x, y, tg) => tg.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: x, clientY: y, pointerId: 1 }));
        const x0 = st.x; P('pointerdown', p0, q0, els.get(st.id).querySelector('.hit') || els.get(st.id)); P('pointermove', p0 + 30, q0 + 20, main); P('pointerup', p0 + 30, q0 + 20, main);
        const s2 = byId(st.id); ok(s2 && Number.isFinite(s2.x) && Number.isFinite(s2.y) && s2.x !== x0, 'przesunięta sama kreska ma poprawne położenie'); sel = new Set([st.id]); removeSel(); }
      // skalowanie wielu w dół nie zmniejsza żadnego elementu poniżej 24 px
      { put(); a.w = 2000; a.h = 1500; b.x = 2100; b.y = 0; b.w = 40; b.h = 30; drawAll(); sel = new Set([a.id, b.id]); drawAll(); fit([a, b]); await new Promise(r => setTimeout(r, 30));
        const box0 = bbox([a, b]), [gx0, gy0] = scr(box0.x + box0.w, box0.y + box0.h), [tx2, ty2] = scr(box0.x + 10, box0.y + 10);
        await drag($('#gbox .hd.br'), gx0, gy0, tx2, ty2, { altKey: true }); rebind(); ok(Math.min(b.w, b.h) >= 23.5 && a.h > 0, 'skalowanie wielu nie zmniejsza elementu poniżej 24 px'); this.undo(); rebind(); }
      // wspólna szerokość notatek w kolumnie: zawinięty tekst nie najeżdża na następną notatkę
      { const n1 = byId(this.note(0, 1000, 'Długi tekst notatki, który po zwężeniu do wąskiej kolumny zawinie się w kilka wierszy i urośnie w dół.')), n2 = byId(this.note(0, 1100, 'krótka'));
        n1.w = 600; n2.w = 200; n2.y = n1.y + n1.h + 20; drawAll(); sel = new Set([n1.id, n2.id]); this.align('sameW');
        ok(n1.w === n2.w && n2.y >= n1.y + n1.h, 'wspólna szerokość notatek nie powoduje nachodzenia'); sel = new Set([n1.id, n2.id]); removeSel(); }
      // kreska narysowana na tle ramki (bez obrazu) jedzie z ramką przy wyrównaniu
      { put(); frameAround([c]); const fin2 = document.querySelector('.fl input'); if (fin2) fin2.blur(); const fr2 = selItems()[0];
        const st = byId(this.stroke([[fr2.x + 8, fr2.y + 30], [fr2.x + 14, fr2.y + 34]])); st.parent = null; const off = st.x - fr2.x, offY = st.y - fr2.y, fy0 = fr2.y;
        sel = new Set([a.id, fr2.id]); this.align('bottom'); ok(fr2.y !== fy0 && Math.abs(st.x - fr2.x - off) < 1 && Math.abs(st.y - fr2.y - offY) < 1, 'kreska na tle ramki jedzie z ramką przy wyrównaniu');
        sel = new Set([fr2.id, st.id]); removeSel(); }
      // nieudana wspólna wysokość nie kasuje historii ponawiania
      { put(); const n1 = byId(this.note(0, 1300, 'x')), n2 = byId(this.note(0, 1400, 'y')); sel = new Set([n1.id]); this.move(10, 0); this.undo(); rebind();
        const r1 = redoStack.length; sel = new Set(board.items.filter(i => i.type === 'note').map(i => i.id)); this.align('sameH'); ok(r1 > 0 && redoStack.length === r1, 'nieudana wspólna wysokość nie kasuje ponawiania'); removeSel(); }
      // zmiana narzędzia chowa wspólną ramkę
      { put(); sel = new Set([a.id, b.id]); drawAll(); setTool('note'); ok($('#gbox').style.display === 'none', 'wspólna ramka znika przy innym narzędziu'); setTool('select'); ok($('#gbox').style.display === 'block', 'i wraca przy zaznaczaniu'); }
      // ⌥/Alt + litera bez zaznaczenia nie uruchamia zwykłych skrótów; przytrzymany skrót to jeden krok cofania; wyrównanie bez zmiany nie dodaje kroku
      { sel.clear(); drawAll(); const t0 = tool, n0 = board.items.length; dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', altKey: true })); dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true }));
        ok(tool === t0 && board.items.length === n0, 'Alt + litera bez zaznaczenia nie włącza zwykłych skrótów');
        put(); sel = new Set(ids); const u0 = undoStack.length; dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true })); for (let i = 0; i < 3; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true, repeat: true }));
        ok(undoStack.length === u0 + 1, 'przytrzymany skrót wyrównania to jeden krok cofania'); dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true })); ok(undoStack.length === u0 + 1, 'wyrównanie bez zmiany nie dodaje kroku cofania'); }
      // kreska obrazu spoza ramki, leżąca w ramce, jedzie przy wyrównaniu tylko raz (z obrazem)
      { put(); a.y = -100; c.y = 0; c.x = 900; drawAll(); const fr3 = { id: uid(), type: 'frame', x: 900, y: 150, w: 400, h: 300, name: 'r', z: 0 }; board.items.push(fr3);
        const st = byId(this.stroke([[c.x + 50, c.y + 200], [c.x + 90, c.y + 220]])); st.parent = c.id; drawAll(); const dx0 = st.x - c.x, dy0 = st.y - c.y;
        sel = new Set([a.id, c.id, fr3.id, st.id]); this.align('top'); ok(Math.abs(st.x - c.x - dx0) < 1 && Math.abs(st.y - c.y - dy0) < 1, 'kreska obrazu spoza ramki leżąca w ramce jedzie tylko z obrazem');
        sel = new Set([fr3.id, st.id]); removeSel(); }
      // AltGr na Windows (Ctrl+Alt) to polskie znaki, nie skróty z Ctrl
      if (!isMac) { put(); sel = new Set([a.id]); const n0 = board.items.length; dispatchEvent(new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', ctrlKey: true, altKey: true }));
        dispatchEvent(new KeyboardEvent('keydown', { key: 'g', code: 'KeyG', ctrlKey: true, altKey: true })); ok(board.items.length === n0, 'AltGr + litera nie powiela i nie tworzy ramki'); }
      // obraz zaznaczony razem ze swoją kreską ma uchwyt zmiany rozmiaru
      { put(); const st = byId(this.stroke([[a.x + 20, a.y + 20], [a.x + 60, a.y + 30]])); sel = new Set([a.id, st.id]); drawAll(); ok(!!els.get(a.id).querySelector('.hd'), 'obraz zaznaczony z kreską ma uchwyt zmiany rozmiaru'); sel = new Set([st.id]); removeSel(); }
      sel = new Set(ids); removeSel(); await this.open(name); await api.boardTrash(tb); await refreshBoards(); fit(); }
    // obrazy na zewnątrz: „Zapisz obrazy…” w menu i obraz wyciągnięty poza okno jako plik (prośba Michała 15.12.2026)
    if (api.imagesSave && api.dragOut) {
      const z0 = Math.max(0, ...board.items.map(i => i.z || 0)), X = 70000, Y = 70000;
      const fr = { id: 'zo-f', type: 'frame', x: X, y: Y, w: 700, h: 300, name: 'Wyjście', z: 0 };
      const i1 = { id: 'zo-1', type: 'image', x: X + 380, y: Y + 50, w: 200, h: 150, img: { full: 'zo1.png', w: 200, h: 150, src: 'https://example.com/a/Szkic%20dom.PNG?x=1' }, z: z0 + 1 };
      const i2 = { id: 'zo-2', type: 'image', x: X + 50, y: Y + 50, w: 200, h: 150, img: { full: 'zo2.webp', w: 200, h: 150, src: '' }, z: z0 + 2 };
      const nt = { id: 'zo-n', type: 'note', x: X + 900, y: Y, w: 200, h: 100, text: 'tekst', z: z0 + 3 };
      board.items.push(fr, i1, i2, nt); reparent(new Set([i1.id, i2.id])); drawAll();
      ok(outName(i1) === 'Szkic dom.png' && outName(i2) === _t('obraz') + '.webp', 'zapisany obraz ma nazwę, pod którą trafił do Blatu, albo „obraz”');
      const menuAt = o => { sel = new Set([o.id]); drawAll(); const r = els.get(o.id).getBoundingClientRect(); main.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 5, clientY: r.top + 5 })); const t = $('#menu').innerText; hideMenu(); return t; };
      ok(menuAt(i1).includes(_t('Zapisz obraz…')), 'menu obrazu ma „Zapisz obraz…”');
      { const i3 = { ...i1, id: 'zo-3', y: i1.y + 200 }; board.items.push(i3); sel = new Set([i1.id, i3.id]); ok(this.outImages().map(x => x.name).join() === 'Szkic dom.png,Szkic dom 2.png', 'obrazy o tej samej nazwie wychodzą jako „nazwa 2”'); board.items = board.items.filter(i => i !== i3); drawAll(); }
      ok(!menuAt(nt).includes(_t('Zapisz obraz…')) && !menuAt(nt).includes(_t('Zapisz obrazy…')), 'menu samej notatki nie ma zapisu obrazów');
      sel = new Set([fr.id]); api._saved = null; await this.saveImages();
      ok(api._saved && api._saved.list.map(x => x.file).join() === 'zo2.webp,zo1.png', 'zaznaczona ramka zapisuje wszystkie swoje obrazy, od lewej');
      api._saveCancel = true; api._saved = null; await saveImages(); api._saveCancel = false; ok(!api._saved, 'anulowany wybór folderu niczego nie zapisuje');
      // wyciągnięcie poza okno: obraz staje się plikiem, a na blacie zostaje tam, gdzie był
      sel.clear(); drawAll(); fit([i1]); await new Promise(r => setTimeout(r, 30));
      const r = els.get(i1.id).getBoundingClientRect(), u0 = undoStack.length, x0 = i1.x, y0 = i1.y, P = (t, x, y, tg) => tg.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: x, clientY: y, pointerId: 1 }));
      api._out = null; P('pointerdown', r.left + 20, r.top + 20, els.get(i1.id)); P('pointermove', r.left + 60, r.top + 40, main); P('pointermove', innerWidth + 30, r.top + 40, main); P('pointerup', innerWidth + 30, r.top + 40, main);
      ok(api._out && api._out.list.length === 1 && api._out.list[0].name === 'Szkic dom.png', 'obraz przeciągnięty poza okno wychodzi jako plik');
      ok(i1.x === x0 && i1.y === y0 && undoStack.length === u0 && !drag, 'wyciągnięty obraz zostaje na swoim miejscu, bez kroku cofania');
      api._out = null; P('pointerdown', r.left + 20, r.top + 20, els.get(i1.id)); P('pointermove', r.left + 60, r.top + 40, main); P('pointerup', r.left + 60, r.top + 40, main);
      ok(!api._out && i1.x !== x0, 'zwykłe przesunięcie w oknie nie wyciąga pliku'); this.undo();
      // upuszczony z powrotem w oknie Blatu nie dodaje kopii
      const n0 = board.items.length, dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(8)], 'Szkic dom.png', { type: 'image/png' }));
      outDrop = { names: new Set(['szkic dom.png']), t: Date.now() };
      main.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: r.left + 5, clientY: r.top + 5, dataTransfer: dt })); await new Promise(r => setTimeout(r, 300));
      ok(board.items.length === n0, 'obraz wyciągnięty i upuszczony z powrotem w Blacie nie dubluje się');
      const gone = new Set([fr.id, i1.id, i2.id, nt.id]); board.items = board.items.filter(i => !gone.has(i.id)); sel.clear(); drawAll(); changed();
    } else ok(false, 'obrazy na zewnątrz: są api.imagesSave i api.dragOut');
    // kopiowanie obrazu do innych programów (Photoshop, Chrome, Word): sam obraz trafia do schowka systemu,
    // gdy okno Blatu traci fokus; Blat poznaje własną kopię po odcisku obrazu (prośba Michała 27.11, recenzja)
    { const [i1, i2] = (await this.addTest(2, 1600, 1000)).map(byId), wait = ms => new Promise(r => setTimeout(r, ms));
      const cp = (t = document) => t.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() }));
      const leave = async () => { dispatchEvent(new Event('blur')); await wait(600); };
      api._clip = null; sel = new Set([i1.id]); cp(); await wait(50); ok(!api._clip, 'samo ⌘C w Blacie nie zapisuje jeszcze obrazu do schowka systemu');
      await leave(); ok(api._clip && api._clip.file === i1.img.full && api._clip.board === board.name && !('text' in api._clip), 'po przejściu do innego programu w schowku jest sam obraz, bez tekstu');
      const f0 = i2.img.full; i2.img.full = i2.img.thumb; api._clip = null; sel = new Set([i2.id]); cp(); await leave();
      ok(api._clip && api._clip.png && api._clip.png.byteLength > 1000 && !api._clip.file, 'obraz .webp trafia do schowka jako PNG'); i2.img.full = f0;
      // nowsza kopia wygrywa: obraz, a zaraz potem notatka — do schowka systemu obraz już nie trafia
      const nn = byId(this.note(0, -900, 'tylko tekst')); api._clip = null; sel = new Set([i2.id]); i2.img.full = i2.img.thumb; cp(); sel = new Set([nn.id]); cp(); await leave(); i2.img.full = f0;
      ok(!api._clip, 'kopia notatki po kopii obrazu: do schowka nie trafia stary obraz');
      // zwykłe ⌘C tekstu w notatce lub polu po kopii obrazu: tekst zostaje, obraz go nie nadpisuje
      api._clip = null; sel = new Set([i1.id]); cp(); const inp = document.createElement('input'); document.body.appendChild(inp); cp(inp); inp.remove(); await leave();
      ok(!api._clip, 'zwykłe kopiowanie tekstu po kopii obrazu nie zostaje nadpisane obrazem');
      // ramka z obrazem: do innych programów trafia obraz z ramki
      i1.x = 60000; i1.y = 60000; drawAll();   // z dala od innych obrazów
      frameAround([i1]); const fin = document.querySelector('.fl input'); if (fin) fin.blur(); const fr = selItems()[0]; api._clip = null; sel = new Set([fr.id]); cp(); await leave();
      ok(api._clip && api._clip.file === i1.img.full, 'kopia ramki z obrazem: obraz trafia do schowka systemu'); sel = new Set([fr.id]); this.undo();
      // wklejenie w Blacie, gdy w schowku jest tylko nasz obraz (bez tekstu): wraca kopia Blatu z notatką, nie nowy import
      sel = new Set([i1.id, nn.id]); cp(); await leave(); api._clipOurs = true;
      const dt = new DataTransfer(); dt.items.add(new File([await (await fetch(api.imageUrl(board.name, i1.img.thumb))).blob()], 'image.png', { type: 'image/png' }));
      const n0 = board.items.length; document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })); await wait(400);
      let added = board.items.slice(n0); ok(added.length === 2 && added.some(i => i.type === 'note') && added.some(i => i.type === 'image' && i.img.full === i1.img.full), 'wklejenie naszego obrazu ze schowka daje kopię Blatu');
      sel = new Set(added.map(i => i.id)); removeSel();
      // obraz z innego programu (odcisk się nie zgadza): zwykły import
      api._clipOurs = false; const n1 = board.items.length; document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })); await wait(600);
      added = board.items.slice(n1); ok(added.length === 1 && added[0].type === 'image' && added[0].img.full !== i1.img.full, 'obraz z innego programu wkleja się jako nowy obraz');
      sel = new Set(added.map(i => i.id)); removeSel(); api._clipOurs = null;
      // stary nasz obraz w schowku (np. przywrócony z historii schowka) po nowszej kopii w Blacie: wkleja się jako obraz, nie jako nowsza kopia
      { sel = new Set([i1.id]); cp(); await leave(); sel = new Set([nn.id]); cp(); api._clipOurs = true;   // odcisk zgodny ze starym obrazem
        const n2 = board.items.length; document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })); await wait(600);
        const ad = board.items.slice(n2); ok(ad.length === 1 && ad[0].type === 'image', 'stary obraz ze schowka po nowszej kopii wkleja się jako obraz'); sel = new Set(ad.map(i => i.id)); removeSel(); api._clipOurs = null; }
      // ⌘C bez zaznaczenia i bez zaznaczonego tekstu nie unieważnia skopiowanego obrazu
      { api._clip = null; sel = new Set([i1.id]); cp(); sel.clear(); getSelection().removeAllRanges(); cp(); await leave(); ok(api._clip && api._clip.file === i1.img.full, 'puste ⌘C nie unieważnia skopiowanego obrazu'); }
      // obraz, którego proces główny nie odczyta z pliku (np. JPEG w CMYK, obrót z EXIF): idzie zdekodowany przez okno jako PNG
      { api._clip = null; api._clipFileFail = true; sel = new Set([i1.id]); cp(); await leave(); api._clipFileFail = false;
        ok(api._clip && api._clip.png && api._clip.png.byteLength > 1000, 'gdy plik się nie wczyta, obraz idzie jako PNG z okna'); }
      // obraz trafia do schowka także bez przełączania programu, chwilę po kopii (żeby zdążyć przed szybkim ⌘V w innym programie)
      { api._clip = null; sel = new Set([i1.id]); cp(); await wait(1600); ok(api._clip && api._clip.file === i1.img.full, 'obraz trafia do schowka chwilę po kopii, bez przełączania'); }
      // wycięcie obrazu: znika z blatu, a jego plik i tak trafia do schowka systemu
      sel = new Set([i2.id]); document.dispatchEvent(new ClipboardEvent('cut', { bubbles: true, cancelable: true, clipboardData: new DataTransfer() })); api._clip = null; await leave();
      ok(!byId(i2.id) && api._clip && api._clip.file === f0, 'wycięty obraz trafia do schowka systemu'); this.undo();
      sel = new Set([i1.id, nn.id, ...board.items.filter(i => i.id === i2.id).map(i => i.id)]); removeSel(); }
    // własne przyciski okna na Windows (opcja w ustawieniach; prośba Michała 27.11): w pasku i w pastylce trybu bez nawigacji
    if (!isMac) { const de = document.documentElement, was = [...de.classList].find(c => c.startsWith('frame-')); de.classList.replace(was, 'frame-win');
      showSettings(); const row = [...$('#menu').querySelectorAll('button')].find(x => x.firstChild.textContent === _t('Przyciski okna w stylu Blatu'));
      ok(!!row, 'na Windows w ustawieniach jest opcja własnych przycisków okna'); if (row) row.click(); hideMenu(); await new Promise(r => setTimeout(r, 30));
      const wb = $('header #winBtns'); ok(wb && wb.querySelectorAll('.ib').length === 3 && de.classList.contains('own-btns'), 'włączone: trzy przyciski okna na końcu górnego paska');
      if (wb) { wb.querySelector('[data-w="min"]').click(); ok(api._winCtl === 'min', 'przycisk minimalizuj działa');
        ok(getComputedStyle(wb).getPropertyValue('-webkit-app-region') === 'no-drag', 'przyciski okna nie są obszarem przeciągania');
        ok(getComputedStyle($('header')).paddingRight !== '150px', 'bez miejsca na systemowe przyciski');
        const r = wb.getBoundingClientRect(); ok(r.right <= innerWidth && innerWidth - r.right < 20, 'przyciski okna przy prawej krawędzi'); }
      toggleBare(true); document.body.classList.add('moving'); const pb = $('#fspill .wbs'); ok(pb && pb.querySelectorAll('.ib').length === 3, 'w trybie bez nawigacji przyciski okna są w pastylce');
      ok(getComputedStyle($('#fspill')).right === '12px' || parseInt(getComputedStyle($('#fspill')).right) < 20, 'pastylka przy samym rogu (nie ma systemowych przycisków)'); document.body.classList.remove('moving'); toggleBare(false);
      showSettings(); [...$('#menu').querySelectorAll('button')].find(x => x.firstChild.textContent === _t('Przyciski okna w stylu Blatu')).click(); hideMenu(); await new Promise(r => setTimeout(r, 30));
      ok(!$('header #winBtns') && !de.classList.contains('own-btns'), 'wyłączone: znowu przyciski systemowe'); de.classList.replace('frame-win', was); }
    else { showSettings(); ok(!$('#menu').innerText.includes(_t('Przyciski okna w stylu Blatu')), 'na Macu nie ma opcji przycisków okna'); hideMenu(); }
    // narzędzie Notatka: notatka powstaje już przy wciśnięciu przycisku myszy, a samo kliknięcie przenosiło potem fokus na płótno —
    // pusta notatka traciła fokus i od razu znikała; kliknięcie, które ją tworzy, nie może już przenosić fokusu
    { setTool('note'); const n0 = board.items.length, r = main.getBoundingClientRect();
      main.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
      const md = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); main.dispatchEvent(md);
      const nt = board.items[board.items.length - 1], ne = nt && els.get(nt.id);
      ok(board.items.length === n0 + 1 && nt.type === 'note' && ne.isContentEditable && md.defaultPrevented, 'kliknięcie narzędziem Notatka zostawia nową notatkę w edycji (nie zabiera jej fokusu)');
      const md2 = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); main.dispatchEvent(md2); ok(!md2.defaultPrevented, 'następne kliknięcie działa już zwyczajnie');
      // karteczka (prośba Michała 2.12): notatka to żółta karteczka stałej wielkości, kursor stoi w niej pod miejscem kliknięcia, karteczka rośnie z tekstem
      { const cs = ne ? getComputedStyle(ne) : {}, kr = ne ? ne.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0, height: 0 }, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        ok(cs.backgroundColor === 'rgb(245, 230, 163)' && kr.height * (1 / board.view.z) >= 95 && parseFloat(cs.paddingLeft) >= 10, 'nowa notatka jest żółtą karteczką');
        ok(kr.left < cx && kr.right > cx && kr.top < cy && kr.bottom > cy && cx - kr.left < 30 * board.view.z && cy - kr.top < 40 * board.view.z, 'karteczka powstaje pod kursorem, początek tekstu przy miejscu kliknięcia');
        ok(ne && ne.dataset.ph === _t('Pisz…'), 'pusta karteczka zachęca do pisania');
        if (ne) { const h0 = ne.offsetHeight; ne.textContent = 'wiersz\n'.repeat(12); ok(ne.offsetHeight > h0 + 40, 'karteczka rośnie w dół razem z tekstem'); ne.textContent = ''; } }
      // uchwyty zmiany rozmiaru nie mogą siedzieć w edytowanej notatce: kursor trafiał do środka uchwytu (9 px) i tekst układał się w słupek po jednej literze
      const an = getSelection().anchorNode;
      ok(ne && !ne.querySelector('.hd') && (an === ne || (an && an.parentNode === ne && an.nodeType === 3)), 'edytowana notatka nie ma w środku uchwytów, kursor stoi w samej notatce');
      if (ne) { drawItem(nt); ok(!ne.querySelector('.hd'), 'przerysowanie w trakcie edycji nie wkłada uchwytów do notatki'); ne.textContent = 'wpisany tekst'; }
      if (ne) ne.dispatchEvent(new FocusEvent('blur')); ok(byId(nt.id) && byId(nt.id).text === 'wpisany tekst' && ne.querySelectorAll('.hd').length === 4 && ne.textContent === 'wpisany tekst', 'po wyjściu z edycji tekst jest zapisany, a uchwyty wracają');
      sel = new Set([nt.id]); removeSel(); ok(board.items.length === n0, 'notatka usunięta'); setTool('select');
      // dwuklik w notatkę otwiera jej edycję także wtedy, gdy zdarzenie przychodzi na płótno (przechwycony wskaźnik kieruje je tam, nie na notatkę) — powstawała druga, nałożona notatka
      { const dn = addNote(toWorld(r.left + r.width / 2, r.top + 90), 'dwuklik'), de = els.get(dn.id), dr = de.getBoundingClientRect(), nb = board.items.length;
        main.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: dr.left + 12, clientY: dr.top + dr.height / 2 }));
        ok(board.items.length === nb && de.isContentEditable, 'dwuklik w notatkę otwiera jej edycję zamiast dodawać nową');
        if (de.isContentEditable) de.dispatchEvent(new FocusEvent('blur')); else { const x = board.items[board.items.length - 1]; if (x !== dn) els.get(x.id).dispatchEvent(new FocusEvent('blur')); }
        sel = new Set([dn.id]); removeSel(); }
      setTool('note'); main.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); main.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      const n2 = board.items[board.items.length - 1], e2 = els.get(n2.id); e2.dispatchEvent(new FocusEvent('blur')); ok(board.items.length === n0, 'pusta notatka znika po wyjściu z edycji'); setTool('select'); }
    // strzałki i kształty (prośba Michała 11.12.2026): końce linii i strzałek przyczepiają się do środków boków,
    // a przy ruchu elementów przechodzą na boki, które dają najkrótszą drogę
    { const bg0 = bgMode; setBg('none', true);   // te przypadki liczą położenia bez przyciągania do kratki
      sel.clear(); setTool('select'); let [A, B] = (await this.addTest(2, 800, 600)).map(byId);   // osobno, z dala od elementów z wcześniejszych sprawdzianów
      Object.assign(A, { x: 20000, y: 20000, w: 400, h: 300 }); Object.assign(B, { x: 20800, y: 20100, w: 400, h: 300 }); drawAll(); fit([A, B]);
      const last = () => board.items[board.items.length - 1], n0 = board.items.length, near = (a, b) => Math.abs(a - b) < 0.6;
      dispatchEvent(new KeyboardEvent('keydown', { key: 'k' })); ok(tool === 'shape', 'K wybiera narzędzie kształtów');
      ok($('#penopts').classList.contains('on') && $('#penopts').querySelectorAll('.kd').length === 4 && !$('#penopts').querySelector('.gm'), 'kształty mają do wyboru strzałkę, linię, prostokąt i elipsę (bez gumki)');
      ok(![...$('#penopts').querySelectorAll('.k')].some(b => PENS[+b.dataset.k][2]), 'kształty nie mają zakreślacza');
      this.shapeOpts({ k: 0, c: 3, w: 1 });
      this.drag([A.x + 200, A.y + 150], [B.x + 200, B.y + 150]); const ar = last();
      ok(board.items.length === n0 + 1 && ar.type === 'arrow' && ar.head !== false && ar.c === PENS[3][0], 'przeciągnięcie tworzy strzałkę w wybranym kolorze');
      ok(ar.a && ar.a.id === A.id && ar.b && ar.b.id === B.id, 'końce strzałki przyczepiają się do obrazów pod kursorem');
      ok(near(ar.x1, A.x + A.w) && near(ar.y1, A.y + A.h / 2) && near(ar.x2, B.x) && near(ar.y2, B.y + B.h / 2), 'strzałka łączy środki boków zwróconych do siebie');
      const ael = els.get(ar.id); ok(ael && getComputedStyle(ael).pointerEvents === 'none' && ael.querySelector('.hit'), 'obszar strzałki nie zasłania obrazów, chwyta się samą kreskę');
      sel = new Set([B.id]); this.move(-800, 500);
      ok(near(ar.x1, A.x + A.w / 2) && near(ar.y1, A.y + A.h) && near(ar.x2, B.x + B.w / 2) && near(ar.y2, B.y), 'po przesunięciu obrazu strzałka przechodzi na najbliższe boki');
      this.undo(); ok(near(byId(ar.id).x2, byId(B.id).x), 'cofnięcie przesunięcia wraca strzałkę');
      this.resize(A.id, 200); ok(near(byId(ar.id).x1, A.x + 200) && near(byId(ar.id).y1, A.y + 75), 'strzałka idzie za zmianą rozmiaru obrazu'); this.undo();
      A = byId(A.id); B = byId(B.id);   // cofnięcie podmienia elementy na kopie z zapisu
      // wolny koniec zostaje tam, gdzie go puszczono; Shift prostuje do poziomu, pionu albo 45°
      this.drag([A.x + 100, A.y - 300], [A.x + 500, A.y - 290], { shift: true }); const fr = last();
      ok(fr.type === 'arrow' && !fr.a && !fr.b && near(fr.x1, A.x + 100) && near(fr.y1, A.y - 300) && near(fr.y2, fr.y1), 'wolna strzałka stoi tam, gdzie ją narysowano, Shift prostuje ją do poziomu');
      { const ax = A.x; sel = new Set([A.id]); this.move(30, 0); ok(A.x === ax + 30 && near(fr.x1, ax + 100) && near(fr.y1, A.y - 300), 'wolna strzałka nie jedzie z obrazem obok'); } this.undo(); A = byId(A.id); B = byId(B.id);
      this.shapeOpts({ k: 1 }); this.drag([A.x + 200, A.y + 150], [A.x + 200, A.y - 200]); const ln = last();
      ok(ln.type === 'arrow' && ln.head === false && ln.a && ln.a.id === A.id && !ln.b && near(ln.y1, A.y), 'linia bez grotu, przyczepiona do górnego boku');
      // prostokąt i elipsa: same kontury; narysowane na obrazie jadą z nim jak kreski mazaka
      this.shapeOpts({ k: 2 }); this.drag([A.x + 40, A.y + 40], [A.x + 160, A.y + 120]); const rc = last();
      ok(rc.type === 'shape' && rc.kind === 'rect' && near(rc.w, 120) && near(rc.h, 80) && rc.parent === A.id, 'prostokąt na obrazie przyczepia się do obrazu');
      ok(els.get(rc.id) && els.get(rc.id).querySelector('rect.ln') && getComputedStyle(els.get(rc.id).querySelector('rect.ln')).fill === 'none', 'prostokąt to sam kontur');
      this.shapeOpts({ k: 3 }); this.drag([A.x + 600, A.y - 250], [A.x + 700, A.y - 220], { shift: true }); const el = last();
      ok(el.type === 'shape' && el.kind === 'ellipse' && near(el.w, el.h) && !el.parent, 'elipsa z Shift jest kołem, poza obrazem nie ma rodzica');
      const rx = rc.x; sel = new Set([A.id]); this.move(50, 0); ok(near(byId(rc.id).x, rx + 50), 'prostokąt jedzie razem ze swoim obrazem'); this.undo();
      const nk = board.items.length; this.drag([A.x + 600, A.y - 100], [A.x + 601, A.y - 100]); ok(board.items.length === nk, 'samo kliknięcie narzędziem nic nie dodaje');
      this.undo(); ok(!byId(el.id) && byId(rc.id), 'cofnięcie usuwa ostatni kształt');
      // zaznaczona strzałka: końce do przepięcia, kolor i grubość z paska
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); ok(tool === 'select', 'Esc kończy rysowanie kształtów');
      // po przeglądzie (11.12): ⌥ / Alt na obrazie zaczyna strzałkę bez przyczepiania; wolna strzałka w ramce jedzie z ramką przy wyrównywaniu
      { const n1 = board.items.length; setTool('shape'); this.shapeOpts({ k: 1 }); this.drag([A.x + 20, A.y + 250], [A.x + 120, A.y + 250], { alt: true }); const fa = last();
        ok(board.items.length === n1 + 1 && fa.type === 'arrow' && !fa.a && !fa.b, 'z ⌥ / Alt linia nie przyczepia się do obrazu');
        setTool('select'); sel = new Set([A.id]); const fid = this.frame('R'); sel = new Set([fid, B.id]); const x0 = fa.x1, fx0 = byId(fid).x;
        this.align('right'); ok(byId(fid).x !== fx0 && near(fa.x1, x0 + byId(fid).x - fx0), 'wolna linia w ramce jedzie z ramką przy wyrównywaniu');
        this.undo(); this.undo(); this.undo(); A = byId(A.id); B = byId(B.id); setTool('shape'); }
      // przy przejeździe wyrównywanych obrazów strzałka znika na chwilę, zamiast wisieć w powietrzu
      { setTool('select'); sel = new Set([A.id, B.id]); this.align('top'); ok(+getComputedStyle(els.get(ar.id)).opacity < .1, 'przyczepiona strzałka chowa się na czas przejazdu obrazów'); this.undo(); A = byId(A.id); B = byId(B.id); }
      // notatka opróżniona z tekstu znika — strzałka do niej odczepia się jak przy usunięciu
      { const nn = addNote({ x: A.x, y: A.y + 1200 }, 'cel'); setTool('shape'); this.shapeOpts({ k: 0 }); this.drag([nn.x + 40, nn.y + 30], [nn.x + 400, nn.y + 30]); const na = last();
        ok(na.a && na.a.id === nn.id, 'strzałka przyczepia się do notatki'); editNote(nn); els.get(nn.id).textContent = ''; els.get(nn.id).dispatchEvent(new FocusEvent('blur'));
        ok(!byId(nn.id) && byId(na.id) && !byId(na.id).a, 'po zniknięciu pustej notatki strzałka zostaje z wolnym końcem'); setTool('select'); }
      this.select([ar.id]); ok(els.get(ar.id).querySelectorAll('.ae').length === 2 && !els.get(ar.id).querySelector('.hd'), 'zaznaczona strzałka ma dwa uchwyty na końcach');
      ok($('#penopts').classList.contains('on') && !$('#penopts .gm'), 'przy zaznaczonej strzałce widać kolory i grubości');
      this.pen({ c: 0 }); ok(byId(ar.id).c === PENS[0][0], 'zmiana koloru zaznaczonej strzałki');
      this.dragEnd(ar.id, 'b', [B.x + B.w + 300, B.y - 200]); ok(!byId(ar.id).b && near(byId(ar.id).x2, B.x + B.w + 300), 'koniec przeciągnięty na puste miejsce odczepia się');
      this.undo(); ok(byId(ar.id).b && byId(ar.id).b.id === B.id, 'cofnięcie przepięcia');
      // usunięcie obrazu: strzałka zostaje, jej koniec staje w miejscu, w którym był
      { const x2 = byId(ar.id).x2; sel = new Set([B.id]); removeSel(); const a2 = byId(ar.id);
        ok(a2 && !a2.b && near(a2.x2, x2), 'po usunięciu obrazu strzałka zostaje z wolnym końcem'); this.undo(); ok(byId(ar.id).b && byId(ar.id).b.id === B.id, 'cofnięcie usunięcia przyczepia strzałkę z powrotem'); }
      // kopia dwóch obrazów zabiera łączącą je strzałkę, przyczepioną do kopii
      { sel = new Set([A.id, B.id]); this.duplicate(); const cp = board.items.filter(i => i.type === 'arrow' && sel.has(i.id) && i.b);
        ok(cp.length === 1 && cp[0].a && sel.has(cp[0].a.id) && cp[0].b && sel.has(cp[0].b.id), 'powielenie obrazów powiela łączącą je strzałkę'); this.undo(); }
      // czarna strzałka na ciemnym płótnie prawie znikała: w ciemnym motywie rysuje się jasno, w pliku zostaje czarna
      { const de = document.documentElement, th = de.dataset.theme, a = byId(ar.id); a.c = PENS[1][0]; drawItem(a); de.dataset.theme = 'dark';
        ok(getComputedStyle(els.get(a.id).querySelector('.ln')).stroke !== 'rgb(26, 26, 25)' && a.c === PENS[1][0], 'czarna strzałka w ciemnym motywie jest jasna'); de.dataset.theme = th; }
      await this.save(); const back = await api.boardLoad(board.name), ba = back && back.items.find(i => i.id === ar.id);
      ok(ba && ba.type === 'arrow' && ba.a && ba.a.id === A.id && back.items.some(i => i.id === rc.id && i.type === 'shape'), 'strzałki i kształty zapisują się i wczytują');
      setTool('shape'); const nd = board.items.length, r = main.getBoundingClientRect();
      main.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: r.left + 20, clientY: r.bottom - 20 })); ok(board.items.length === nd, 'dwuklik z narzędziem kształtów nie dodaje notatki'); setTool('select');
      sel = new Set([A.id, B.id, ...board.items.filter(i => i.type === 'arrow' || i.type === 'shape').map(i => i.id)]); removeSel(); setBg(bg0, true); }
    // obrazy mają ostre narożniki: zaokrąglenie skalowało się z przybliżeniem i zjadało krawędź obrazu (prośba Michała 11.12.2026)
    { const im = board.items.find(i => i.type === 'image'), el = im && els.get(im.id);
      ok(el && getComputedStyle(el).borderRadius === '0px' && getComputedStyle(el.firstChild).borderRadius === '0px', 'obraz ma ostre narożniki'); }
    // zaznaczenie leży na krawędzi: odstęp linii i uchwytów liczony w wymiarach blatu rósł z przybliżeniem i uchwyt wisiał obok narożnika (Michał 11.12.2026)
    { const [P, Q] = board.items.filter(i => i.type === 'image'), v0 = { ...board.view }, mid = r => [r.left + r.width / 2, r.top + r.height / 2];
      for (const z of [0.3, 1, 3]) {
        board.view = { z, x: 100 - P.x * z, y: 100 - P.y * z }; applyView(); sel = new Set([P.id]); drawAll();
        const el = els.get(P.id), r = el.getBoundingClientRect(), h = el.querySelector('.hd.br'), cs = getComputedStyle(el);
        const [hx, hy] = h ? mid(h.getBoundingClientRect()) : [0, 0], lw = parseFloat(cs.outlineWidth) * z, off = parseFloat(cs.outlineOffset) * z;
        ok(h && Math.abs(hx - r.right) < 1.5 && Math.abs(hy - r.bottom) < 1.5, 'uchwyt stoi dokładnie w narożniku obrazu przy przybliżeniu ' + z * 100 + '%');
        ok(Math.abs(lw - 1.5) < .3 && off <= 0 && off > -1.6, 'linia zaznaczenia leży na krawędzi i ma stałą grubość przy przybliżeniu ' + z * 100 + '%');
        sel = new Set([P.id, Q.id]); drawAll(); const g = $('#gbox'), gh = g.querySelector('.hd.tl'), gr = g.getBoundingClientRect(), [gx, gy] = mid(gh.getBoundingClientRect());
        ok(Math.abs(gx - gr.left) < 1.5 && Math.abs(gy - gr.top) < 1.5 && parseFloat(getComputedStyle(g).outlineOffset) <= 0, 'uchwyt wspólnej ramki stoi w jej narożniku przy przybliżeniu ' + z * 100 + '%'); }
      sel.clear(); board.view = v0; applyView(); drawAll(); }
    // tło płótna do wyboru w ustawieniach: kropki, kratka albo gładkie (prośba Michała 11.12.2026); wzór jedzie i skaluje się z widokiem
    { const was = typeof bgMode === 'string' ? bgMode : 'none', bi = () => getComputedStyle(main).backgroundImage;
      showSettings(); const rows = [...$('#menu').querySelectorAll('button')].map(x => x.firstChild.textContent); hideMenu();
      // 14.12: zostaje sama kratka (z przyciąganiem) albo gładkie tło; zapamiętane kropki stają się kratką
      ok([_t('Kratka z przyciąganiem'), _t('Tło gładkie')].every(t => rows.includes(t)) && !rows.some(t => /kropki|dots/i.test(t)), 'w ustawieniach jest kratka albo gładkie tło (bez kropek)');
      ok(bgFrom('dots') === 'grid' && bgFrom(null) === 'grid' && bgFrom('none') === 'none', 'zapamiętane kropki stają się kratką, domyślnie kratka');
      this.bg('grid'); ok(bi().includes('linear-gradient'), 'tło w kratkę');
      { const v = { ...board.view }; board.view.z = 1; board.view.x = 7; applyView(); const s1 = parseFloat(main.style.backgroundSize), p1 = main.style.backgroundPosition;
        board.view.z = 2; board.view.x = 31; applyView(); const s2 = parseFloat(main.style.backgroundSize);
        ok(Math.abs(s2 - 2 * s1) < .5 && main.style.backgroundPosition !== p1, 'wzór tła skaluje się i przesuwa razem z płótnem');
        board.view.z = 0.05; applyView(); ok(parseFloat(main.style.backgroundSize) >= 12, 'przy dużym oddaleniu wzór nie robi się gęsty');
        board.view = v; applyView(); }
      for (const t of ['light', 'dark']) { const de = document.documentElement, th = de.dataset.theme; de.dataset.theme = t;
        ok(getComputedStyle(main).getPropertyValue('--gridl').trim() !== getComputedStyle(main).backgroundColor, 'kratka widoczna w motywie ' + (t === 'dark' ? 'ciemnym' : 'jasnym')); de.dataset.theme = th; }
      this.bg('none'); ok(bi() === 'none', 'tło gładkie'); this.bg(was); }
    // strzałki i kształty mają grubość niezależną od przybliżenia, przy którym je narysowano; kratka przyciąga (prośba Michała 14.12.2026)
    { const was = bgMode, v0 = { ...board.view }, last = () => board.items[board.items.length - 1], X = 30000, Y = 30000, g20 = v => Math.abs(v / 20 - Math.round(v / 20)) < .001;
      const at = z => { board.view = { z, x: 200 - X * z, y: 150 - Y * z }; applyView(); };
      setTool('shape'); this.shapeOpts({ k: 0, w: 1 }); at(0.5); this.drag([X + 5, Y + 5], [X + 205, Y + 5], { alt: true }); const a1 = last();
      at(2); this.drag([X + 5, Y + 40], [X + 105, Y + 40], { alt: true }); const a2 = last();
      ok(a1.type === 'arrow' && a2.type === 'arrow' && a1.sw === a2.sw && a1.sw === SHAPE_W[1], 'strzałka ma tę samą grubość bez względu na przybliżenie przy rysowaniu');
      { const old = { ...a1, id: uid(), sw: 13.7 }; board.items.push(old); drawAll(); ok(SHAPE_W.includes(old.sw), 'stara strzałka dostaje najbliższą z trzech grubości'); board.items.pop(); drawAll(); }
      this.bg('grid'); at(1);
      this.shapeOpts({ k: 2 }); this.drag([X + 3, Y + 205], [X + 97, Y + 261]); const r1 = last();
      ok(r1.type === 'shape' && r1.x === X && r1.y === Y + 200 && r1.w === 100 && r1.h === 60, 'prostokąt rysuje się po kratce');
      this.shapeOpts({ k: 0 }); this.drag([X + 3, Y + 403], [X + 101, Y + 419]); const a3 = last();
      ok(a3.type === 'arrow' && !a3.a && !a3.b && g20(a3.x1) && g20(a3.y1) && g20(a3.x2) && g20(a3.y2), 'wolne końce strzałki stają na kratce');
      setTool('select'); const [im] = (await this.addTest(1, 800, 600)).map(byId); Object.assign(im, { x: X + 307, y: Y + 3, w: 200, h: 150 }); drawAll();
      this.drag([im.x + 100, im.y + 75], [im.x + 133, im.y + 122]); ok(g20(im.x) && g20(im.y), 'przesuwany obraz staje na kratce');
      const ix = im.x; this.drag([im.x + 100, im.y + 75], [im.x + 113, im.y + 75], { alt: true }); ok(im.x === ix + 13, 'z ⌥ / Alt obraz nie przyciąga się do kratki');
      sel = new Set([im.id]); drawAll(); const h = els.get(im.id).querySelector('.hd.br'); this.drag([im.x + im.w, im.y + im.h], [im.x + im.w + 37, im.y + im.h + 9], { target: h });
      ok(g20(im.x + im.w) || g20(im.y + im.h), 'zmiana rozmiaru obrazu przyciąga narożnik do kratki');
      sel = new Set([r1.id]); drawAll(); const rh = els.get(r1.id).querySelector('.hd.br'); this.drag([r1.x + r1.w, r1.y + r1.h], [r1.x + r1.w + 37, r1.y + r1.h + 9], { target: rh });
      ok(g20(r1.x + r1.w) && g20(r1.y + r1.h) && r1.w > 100, 'zmiana rozmiaru prostokąta: narożnik na kratce w obu osiach'); sel.clear(); drawAll();
      // koniec strzałki tuż obok krawędzi obrazu przyczepia się, choć najbliższy węzeł kratki leży dalej (przegląd 14.12)
      Object.assign(im, { x: X + 311, y: Y + 3 }); drawAll(); at(2); setTool('shape'); this.shapeOpts({ k: 0 });
      this.drag([im.x - 60, im.y + 40], [im.x - 4, im.y + 60]); const a4 = last();
      ok(a4.type === 'arrow' && a4.b && a4.b.id === im.id, 'przy kratce koniec strzałki przyczepia się do obrazu pod kursorem');
      ok([a4.x1, a4.y1].every(v => v === Math.round(v)), 'węzły kratki są liczbami całkowitymi'); at(0.3); ok(gridStep() === Math.round(gridStep()), 'oczko kratki przy oddaleniu jest liczbą całkowitą'); at(1); setTool('select');
      this.bg('none'); setTool('shape'); this.shapeOpts({ k: 2 }); this.drag([X + 3, Y + 805], [X + 97, Y + 861]); const r2 = last();
      ok(r2.type === 'shape' && r2.x === X + 3, 'bez kratki nic się do niej nie przyciąga');
      setTool('select'); sel = new Set([a1.id, a2.id, r1.id, a3.id, a4.id, im.id, r2.id]); removeSel(); this.bg(was); board.view = v0; applyView(); }
    this.keys(true); ok(keysOpen() && $('#keys .kc') && $('#keys .kc').getBoundingClientRect().width < innerWidth, 'ściąga skrótów otwiera się i mieści w oknie');
    this.keys(false); ok(!keysOpen(), 'ściąga skrótów się zamyka');
    // znaczki (prośba Michała 14.12.2026): emoji na dolnej krawędzi obrazu, notatki albo ramki
    { sel.clear(); setTool('select'); const [im] = (await this.addTest(1, 800, 600)).map(byId); Object.assign(im, { x: 40000, y: 40000, w: 400, h: 300 });
      const nt = byId(this.note(40500, 40000, 'pomysł')); board.view = { x: 300 - 40000, y: 200 - 40000, z: 1 }; applyView(); drawAll();
      sel = new Set([im.id, nt.id]); drawAll(); this.emoji('👍');
      const es = o => [...els.get(o.id).querySelectorAll('.emo span')].map(s => s.textContent).join('');
      ok(im.emoji && im.emoji.join('') === '👍' && nt.emoji && nt.emoji.join('') === '👍' && es(im) === '👍' && es(nt) === '👍', 'znaczek trafia na wszystkie zaznaczone i widać go na blacie');
      this.emoji('⭐'); ok(es(im) === '👍⭐', 'kilka znaczków obok siebie');
      this.emoji('👍'); ok(es(im) === '⭐' && im.emoji.join('') === '⭐', 'ten sam znaczek drugi raz zdejmuje go');
      this.undo(); ok(es(byId(im.id)) === '👍⭐', 'cofnięcie przywraca znaczek');
      const ir = () => els.get(im.id).querySelector('.emo span').getBoundingClientRect().height;
      const h1 = ir(); zoomAt(0.4); const h2 = ir(); zoomAt(2.5 / board.view.z); const h3 = ir(); board.view = { x: 300 - 40000, y: 200 - 40000, z: 1 }; applyView();
      ok(h1 > 14 && Math.abs(h1 - h2) < 1.5 && Math.abs(h1 - h3) < 1.5, 'znaczek ma tę samą wielkość na ekranie przy każdym przybliżeniu (' + [h1, h2, h3].map(Math.round) + ')');
      const ib = els.get(im.id).getBoundingClientRect(), sp = els.get(im.id).querySelector('.emo span').getBoundingClientRect();
      ok(sp.top < ib.bottom && sp.bottom > ib.bottom && sp.left >= ib.left, 'znaczek siedzi na dolnej krawędzi, od lewej');
      // notatka: po zmianie tekstu znaczki zostają, a do tekstu nie trafiają
      const n2 = byId(nt.id); n2.emoji = ['❓']; drawItem(n2); editNote(n2); const ne = els.get(n2.id); ne.textContent = 'nowy tekst'; ne.blur(); drawItem(n2);
      ok(n2.text === 'nowy tekst' && es(n2) === '❓', 'pisanie w notatce nie zabiera znaczka ani nie wpisuje go do tekstu');
      // R otwiera wybór, kliknięcie dodaje
      sel = new Set([im.id]); drawAll(); dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR' }));
      const pk = $('#menu .emopick'); ok(pk && pk.children.length === 8 && $('#menu').style.display === 'block', 'R otwiera wybór ośmiu znaczków');
      if (pk) { const fire = pk.querySelector('[data-e="🔥"]'); fire.click(); ok(byId(im.id).emoji.includes('🔥') && fire.classList.contains('on') && $('#menu').style.display === 'block', 'kliknięcie w wyborze dodaje znaczek i wybór zostaje otwarty'); }
      hideMenu();
      // kliknięcie znaczka na blacie zdejmuje go
      const fs = [...els.get(im.id).querySelectorAll('.emo span')].find(s => s.dataset.e === '🔥'), fr = fs.getBoundingClientRect();
      fs.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, clientX: fr.left + 4, clientY: fr.top + 4, pointerId: 1 })); main.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, clientX: fr.left + 4, clientY: fr.top + 4, pointerId: 1 }));
      ok(!byId(im.id).emoji.includes('🔥') && byId(im.id).x === 40000, 'kliknięcie znaczka na blacie zdejmuje go i nie przesuwa obrazu');
      const s2 = els.get(im.id).querySelector('.emo span'), r2 = s2.getBoundingClientRect();
      s2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, shiftKey: true, clientX: r2.left + 4, clientY: r2.top + 4, pointerId: 1 })); main.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, shiftKey: true, clientX: r2.left + 4, clientY: r2.top + 4, pointerId: 1 }));
      ok(byId(im.id).emoji.length === 2, '⇧ / Shift + klik na znaczku zaznacza, nie zdejmuje znaczka');
      const nr = els.get(nt.id).querySelector('.emo'); drawItem(byId(nt.id)); drawAll();
      ok(nr && els.get(nt.id).querySelector('.emo') === nr, 'notatka ze znaczkiem nie przebudowuje się przy każdym rysowaniu');
      // sama kreska mazaka nie dostaje znaczka
      sel.clear(); drawAll(); ok(this.emojiPick() === false, 'bez obrazu, notatki ani ramki wybór się nie otwiera');
      ok(_t('Znaczek…') && renderKeys.toString().includes("K('R'"), 'R jest w ściądze skrótów');
      sel = new Set([im.id, nt.id]); removeSel(); }
    // synchronizacja przez folder w chmurze (prośba Michała 14.12.2026): zmiany z drugiego komputera łączą się element po elemencie
    { const tb = board.name, it = (id, x) => ({ id, type: 'note', x, y: 0, w: 100, h: 50, text: id });
      const base = [it('a', 0), it('b', 0), it('c', 0), it('d', 0)];
      const m = mergeItems(itemsMap(base), [it('a', 5), it('b', 0), it('d', 7)], [it('a', 0), it('b', 9), it('c', 0), it('e', 0)]).items, g = id => m.find(i => i.id === id);
      ok(g('a') && g('a').x === 5 && g('b') && g('b').x === 9 && !g('c') && g('d') && g('d').x === 7 && g('e'), 'łączenie zmian z dwóch komputerów element po elemencie');
      const m2 = mergeItems(itemsMap(base), [it('a', 1), it('b', 0), it('c', 0), it('d', 0)], [it('a', 2), it('b', 0), it('c', 0)]).items;
      ok(m2.find(i => i.id === 'a').x === 1 && !m2.find(i => i.id === 'd'), 'ten sam element zmieniony na obu: zostaje wersja z tego komputera; usunięty tam znika tu');
      sel.clear(); setTool('select'); await saveNow();
      api._external(tb, j => j.items.push({ id: 'zdalna1', type: 'note', x: 50000, y: 50000, w: 200, h: 100, text: 'z biura', z: 1 }));
      ok(await this.syncCheck() && byId('zdalna1') && els.has('zdalna1'), 'notatka dodana na drugim komputerze pojawia się na blacie');
      snapshot(); board.items.push({ id: 'lokalna1', type: 'note', x: 50300, y: 50000, w: 200, h: 100, text: 'z domu', z: 1 }); drawAll(); changed();
      api._external(tb, j => j.items.push({ id: 'zdalna2', type: 'note', x: 50600, y: 50000, w: 200, h: 100, text: 'też z biura', z: 1 }));
      await saveNow(); const st = (await api.boardLoad(tb)).items.map(i => i.id);
      ok(byId('zdalna2') && els.has('zdalna2') && st.includes('zdalna2') && st.includes('lokalna1') && !dirty, 'zmiany z obu komputerów naraz zapisują się razem');
      ok(!(await this.syncCheck()), 'po własnym zapisie blat nie wczytuje się drugi raz');
      api._external(tb, j => { j.items = j.items.filter(i => i.id !== 'zdalna1'); }); await this.syncCheck();
      ok(!byId('zdalna1') && !els.has('zdalna1'), 'notatka usunięta na drugim komputerze znika');
      sel = new Set(['zdalna2', 'lokalna1']); removeSel(); await saveNow();
      // sprzątanie obrazów: plik, którego ten komputer nie widział w blacie (przyszedł z chmury przed board.json), zostaje
      await api.imagePut(tb, 'z-chmury.jpg', new Uint8Array([1, 2])); await pruneImages(board);
      ok(api._files().has(tb + '/z-chmury.jpg'), 'obraz z drugiego komputera bez jego blatu nie znika przy sprzątaniu');
      seenImgs.add('z-chmury.jpg'); await pruneImages(board);
      ok(!api._files().has(tb + '/z-chmury.jpg'), 'obraz usunięty z blatu na tym komputerze jest sprzątany');
      // obraz usunięty na drugim komputerze: plik zostaje (tam można cofnąć usunięcie)
      await api.imagePut(tb, 'tam-usuniety.jpg', new Uint8Array([1])); snapshot(); board.items.push({ id: 'obr-z', type: 'image', x: 52000, y: 50000, w: 100, h: 100, img: { full: 'tam-usuniety.jpg', w: 100, h: 100 }, z: 1 }); drawAll(); changed(); await saveNow();
      api._external(tb, j => { j.items = j.items.filter(i => i.id !== 'obr-z'); }); await this.syncCheck(); await pruneImages(board);
      ok(!byId('obr-z') && api._files().has(tb + '/tam-usuniety.jpg'), 'obraz usunięty na drugim komputerze nie jest tu sprzątany');
      // pisanie w notatce w chwili, gdy przychodzą zmiany z drugiego komputera: zapis czeka, tekst nie ginie
      const pn = byId(this.note(53000, 50000, 'stary')); await saveNow(); editNote(pn); const pe = els.get(pn.id);
      api._external(tb, j => { const o = j.items.find(i => i.id === pn.id); o.x += 40; j.items.push({ id: 'zdalna3', type: 'note', x: 53500, y: 50000, w: 200, h: 100, text: 'x', z: 1 }); });
      snapshot(); byId('zdalna2') || 0; changed(); await saveNow();
      ok(dirty && byId(pn.id) === pn, 'w trakcie pisania zapis z konfliktem czeka i nie podmienia notatki');
      pe.textContent = 'nowy tekst'; pe.blur(); await new Promise(r => setTimeout(r)); clearTimeout(saveT); await saveNow();
      const st2 = (await api.boardLoad(tb)).items, pz = st2.find(i => i.id === pn.id);
      ok(pz && pz.text === 'nowy tekst' && pz.x === pn.x && st2.some(i => i.id === 'zdalna3') && !dirty, 'po skończeniu pisania tekst i zmiany z drugiego komputera zapisują się razem');
      // kopia konfliktu zostawiona przez chmurę: jej elementy dołączają się, kopia już nie wraca
      api._copy(tb, [{ id: 'z-kopii', type: 'note', x: 54000, y: 50000, w: 200, h: 100, text: 'z kopii', z: 1 }]);
      ok(await this.syncCheck() && byId('z-kopii') && !(await this.syncCheck()), 'kopia konfliktu chmury dołącza się raz');
      sel = new Set(['zdalna3', 'z-kopii', pn.id]); removeSel(); await saveNow(); }
    await api.boardTrash(name); await refreshBoards(); setBg(bgUser, true);
    return fail;
  },
  // płynność: ile klatek na sekundę przy przesuwaniu i przybliżaniu płótna przez ok. sekundę
  async fps(ms = 1000) {
    let frames = 0; const t0 = performance.now(), v0 = { ...board.view };
    await new Promise(res => { const step = t => { frames++; const k = (t - t0) / ms; board.view.x = v0.x + Math.sin(k * 6) * 300; board.view.z = v0.z * (1 + 0.3 * Math.sin(k * 3)); applyView(); if (t - t0 < ms) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    board.view = v0; applyView();
    return Math.round(frames / ((performance.now() - t0) / 1000));
  },
};

/* ---------- start ---------- */
(async () => {
  initUi();
  try { const u = await api.uiState(); toggleSide(u.side); toggleTop(u.onTop); } catch (e) {}
  const r = await refreshBoards();
  const name = r.last && r.boards.some(b => b.name === r.last) ? r.last : r.boards[0] && r.boards[0].name;
  try { if (!api.web && !localStorage.getItem('blatSeenKeys')) setTimeout(() => toggleKeys(true), 1400); } catch (e) {}
  if (name) await openBoard(name); else setBoard(await api.boardNew(_t('Pierwszy blat')));
})();
