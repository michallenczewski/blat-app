// Wersja przeglądarkowa do testów (umiejętność `test-w-przegladarce`): ten sam zestaw co preload.js,
// ale tablice żyją w pamięci strony. W programie (Electron) window.api istnieje już wcześniej i ten plik nic nie robi.
'use strict';
if (!window.api) (() => {
  const boards = new Map(), files = new Map();   // nazwa -> board; "tablica/plik" -> blob URL
  let last = null;
  const clone = o => JSON.parse(JSON.stringify(o));
  // wersja pliku jak w programie (tam skrót treści board.json); _external udaje zmianę z drugiego komputera
  const revs = new Map(), rev = n => 'r' + (revs.get(n) || 0), bump = n => revs.set(n, (revs.get(n) || 0) + 1);
  window.api = {
    platform: /Mac/.test(navigator.platform) ? 'darwin' : 'win32', web: true,
    async boardsList() { return { dir: 'Dokumenty/Blat (przeglądarka)', last, boards: [...boards.entries()].map(([name, b]) => ({ name, count: b.items.filter(i => i.type !== 'drawing').length, thumbs: b.items.filter(i => i.img).slice(0, 2).map(i => i.img.thumb || i.img.full), modified: b.modified || 0 })).sort((a, b) => b.modified - a.modified) }; },
    async boardLoad(n) { if (!boards.has(n)) return null; last = n; const b = clone(boards.get(n)); b.name = n; b.rev = rev(n); return b; },
    async boardPeek(n, r) { if (!boards.has(n)) return null; const c = this._copies.get(n), out = rev(n) === r ? null : { board: clone(boards.get(n)), rev: rev(n) }; return c ? { ...(out || {}), copies: clone(c) } : out; },
    _external(n, fn) { const b = boards.get(n); fn(b); b.modified = Date.now(); bump(n); },
    _files: () => files,
    _copies: new Map(), _copy(n, items) { this._copies.set(n, [{ file: 'board (konflikt).json', items: clone(items) }]); },
    async boardCopyDone(n) { this._copies.delete(n); return true; },
    async boardNew(base) { let n = base || 'Nowy blat', k = 2; while (boards.has(n)) n = (base || 'Nowy blat') + ' ' + k++; const b = { v: 1, name: n, items: [], view: { x: 0, y: 0, z: 1 }, modified: Date.now() }; boards.set(n, b); bump(n); last = n; return { ...clone(b), rev: rev(n) }; },
    // _failSave: ile następnych zapisów ma się nie udać (sprawdziany), jak odrzucona podmiana pliku na Windows
    _failSave: 0,
    async boardSave(n, b, r) { if (!boards.has(n)) throw new Error('blat nie istnieje: ' + n); if (this._failSave > 0) { this._failSave--; throw new Error('EPERM'); }
      if (r && r !== rev(n)) return { conflict: true, board: clone(boards.get(n)), rev: rev(n) };
      b.modified = Date.now(); boards.set(n, clone(b)); bump(n); return { rev: rev(n), modified: b.modified, row: { name: n, count: b.items.filter(i => i.type !== 'drawing').length, thumbs: b.items.filter(i => i.img).slice(0, 2).map(i => i.img.thumb || i.img.full), modified: b.modified } }; },
    async boardAppend(n, items) { if (!boards.has(n)) throw new Error('blat nie istnieje: ' + n); const x = boards.get(n); x.items = (x.items || []).concat(clone(items)); x.modified = Date.now(); bump(n); return null; },
    // _slowRename: opóźnienie zmiany nazwy w ms (sprawdziany: wolna zmiana nazwy folderu na Windows)
    _slowRename: 0,
    async boardRename(a, b) { if (this._slowRename) await new Promise(r => setTimeout(r, this._slowRename)); if (boards.has(b)) return null; const x = boards.get(a); boards.delete(a); boards.set(b, x); revs.set(b, revs.get(a)); revs.delete(a); /* jak na dysku: board.json zachowuje starą nazwę, prawdą jest folder */ for (const [k, v] of [...files]) if (k.startsWith(a + '/')) { files.set(b + k.slice(a.length), v); files.delete(k); } return b; },
    async boardTrash(n) { boards.delete(n); return true; },
    boardReveal() {},
    async imagePut(n, f, bytes) { if (!boards.has(n)) throw new Error('blat nie istnieje: ' + n); files.set(n + '/' + f, URL.createObjectURL(new Blob([bytes], { type: /\.png$/.test(f) ? 'image/png' : /\.jpe?g$/.test(f) ? 'image/jpeg' : 'image/webp' }))); return true; },
    async imagesPrune(n, keep, cand) { const k = new Set(keep), cs = cand && new Set(cand); let c = 0; for (const key of [...files.keys()]) if (key.startsWith(n + '/') && !k.has(key.slice(n.length + 1)) && (!cs || cs.has(key.slice(n.length + 1)))) { files.delete(key); c++; } return c; },
    async updateGet() { return { state: 'none', current: '0.0.0-web' }; }, async updateCheck() { return { state: 'none', current: '0.0.0-web' }; }, async updateInstall() { return false; }, onUpdateStatus() {},
    // schowek systemu: w przeglądarce testowej tylko zapamiętujemy, co by tam trafiło (sprawdziany)
    // _clipOurs: wynik porównania odcisku obrazu w schowku (null = obraz zapisany przez nas, jeśli jakiś był)
    // własne przyciski okna: w przeglądarce testowej przełączają się od razu (w programie Blat uruchamia się ponownie)
    ownButtons: false, _winCtl: null, async setOwnButtons(v) { this.ownButtons = !!v; return true; }, winCtl(c) { this._winCtl = c; }, onWinMax() {},
    _clip: null, _clipOurs: null, _clipFileFail: false, async clipWrite(img) { if (img.file && this._clipFileFail) return false; this._clip = { ...img }; return true; },
    async clipOurs() { return this._clipOurs == null ? !!this._clip : this._clipOurs; },
    async imageCopy(a, b, f) { const u = files.get(a + '/' + f) || files.get(b + '/' + f); if (u) files.set(b + '/' + f, u); return !!u; },
    // zapis i przeciąganie obrazów na zewnątrz: w przeglądarce testowej tylko zapamiętujemy, co by wyszło
    _saved: null, _saveCancel: false, async imagesSave(n, list) { if (this._saveCancel) return null; this._saved = { board: n, list: clone(list) }; return { n: list.length, failed: 0, dir: 'Pobrane' }; },
    _out: null, dragOut(n, list) { this._out = { board: n, list: clone(list) }; },
    imageUrl: (n, f) => files.get(n + '/' + f) || '',
    setOnTop() {}, setSide() {}, uiState: async () => ({ side: true, onTop: false }),
  };
})();
