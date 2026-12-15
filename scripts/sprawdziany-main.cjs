// Sprawdzian procesu głównego: aktualizacje (zgłoszenie Michała 27.11: licznik pobierania 107% i podwójne pobieranie,
// gdy automatyczne sprawdzenie 15 s po starcie trafiło w trwające pobieranie). Bez Electrona — moduł 'electron' jest podmieniony.
// Uruchom: node scripts/sprawdziany-main.cjs
Object.defineProperty(process, 'platform', { value: 'darwin' });
const Module = require('module'), path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const handlers = {}; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blatu-'));
const SIZE = 200000, data = crypto.randomBytes(SIZE), digest = 'sha256:' + crypto.createHash('sha256').update(data).digest('hex');
let downloads = 0, opened = 0;
const net = { fetch: async (url, opt) => {
  if (url.includes('api.github.com')) return new Response(JSON.stringify({ tag_name: 'v9.9.9', assets: [{ name: 'Blat-9.9.9-mac-' + process.arch + '.dmg', browser_download_url: 'https://x/dl', size: SIZE, digest }] }), { status: 200 });
  downloads++;
  let i = 0; const body = new ReadableStream({ async pull(c) { await new Promise(r => setTimeout(r, 20)); if (i >= SIZE) return c.close(); c.enqueue(new Uint8Array(data.subarray(i, i + 10000))); i += 10000; } });
  return new Response(body, { status: 200 });
} };
const fake = { app: { getPath: k => path.join(tmp, k), requestSingleInstanceLock: () => false, quit() {}, on() {}, whenReady: () => new Promise(() => {}), getVersion: () => '0.3.0', isPackaged: true, getLocale: () => 'pl' },
  BrowserWindow: { getAllWindows: () => [], fromWebContents: () => null }, dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: [global.__dirPick] }) }, ipcMain: { handle: (c, f) => handlers[c] = f, on: (c, f) => { handlers['on:' + c] = f; }, removeListener() {} }, shell: { openPath: () => { opened++; } }, protocol: { registerSchemesAsPrivileged() {} }, net, nativeTheme: {}, Menu: {}, screen: {}, clipboard: {}, nativeImage: { createFromBuffer: () => ({ isEmpty: () => true }), createFromPath: () => ({ resize: () => ({ isEmpty: () => false }) }) } };
fs.mkdirSync(path.join(tmp, 'downloads'), { recursive: true });
const orig = Module._load; Module._load = function (r, ...a) { return r === 'electron' ? fake : orig.call(this, r, ...a); };
require(path.join(__dirname, '..', 'main.js'));
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
(async () => {
  const H = c => handlers[c]({});
  let u = await H('update-check'); ok(u.state === 'available', 'sprawdzenie widzi nową wersję');
  const inst = H('update-install'); await new Promise(r => setTimeout(r, 150));
  u = await H('update-check'); ok(u.state === 'downloading', 'sprawdzenie w trakcie pobierania nie przywraca „Zainstaluj”');
  ok(await H('update-install') === false, 'drugie „Zainstaluj” w trakcie pobierania nic nie robi');
  ok(await inst === true, 'pobieranie kończy się powodzeniem');
  u = await H('update-check'); ok(u.got === SIZE && !u.error && downloads === 1 && opened === 1 && u.state === 'opened', 'jedno pobieranie, licznik równy rozmiarowi, obraz dysku otwarty raz');
  // synchronizacja przez folder w chmurze (14.12.2026): zapis nie nadpisuje zmian z drugiego komputera
  { const E = (c, ...x) => handlers[c]({}, ...x), dir = path.join(tmp, 'documents', 'Blat', 'Chmura.blat'), f = path.join(dir, 'board.json');
    const b0 = await E('board-new', 'Chmura'); ok(b0.rev && b0.name === 'Chmura', 'nowy blat ma wersję pliku');
    const s1 = await E('board-save', 'Chmura', { v: 1, name: 'Chmura', items: [{ id: 'a' }], view: {} }, b0.rev); ok(s1.rev && s1.rev !== b0.rev && !s1.conflict, 'zapis z aktualną wersją przechodzi i daje nową');
    ok(await E('board-peek', 'Chmura', s1.rev) === null, 'bez zmian z zewnątrz podgląd nic nie zwraca');
    await new Promise(r => setTimeout(r, 20));
    fs.writeFileSync(f, JSON.stringify({ v: 1, name: 'Chmura', items: [{ id: 'a' }, { id: 'zdalny' }], view: {} }));   // drugi komputer przez chmurę
    const pk = await E('board-peek', 'Chmura', s1.rev); ok(pk && pk.rev !== s1.rev && pk.board.items.length === 2, 'zmiana pliku z zewnątrz jest widoczna');
    const s2 = await E('board-save', 'Chmura', { v: 1, name: 'Chmura', items: [{ id: 'a' }, { id: 'lokalny' }], view: {} }, s1.rev);
    ok(s2.conflict && s2.board.items.some(i => i.id === 'zdalny') && JSON.parse(fs.readFileSync(f, 'utf8')).items.some(i => i.id === 'zdalny'), 'zapis ze starą wersją nie nadpisuje pliku, tylko oddaje stan z dysku');
    const s3 = await E('board-save', 'Chmura', { v: 1, name: 'Chmura', items: [{ id: 'a' }, { id: 'zdalny' }, { id: 'lokalny' }], view: {} }, s2.rev); ok(!s3.conflict && s3.rev, 'zapis po połączeniu przechodzi');
    const ld = await E('board-load', 'Chmura'); ok(ld.rev === s3.rev, 'wczytany blat ma tę samą wersję co po zapisie');
    fs.mkdirSync(path.join(dir, 'img'), { recursive: true }); for (const n of ['stary.jpg', 'obcy.jpg', 'jest.jpg']) fs.writeFileSync(path.join(dir, 'img', n), 'x');
    await E('images-prune', 'Chmura', ['jest.jpg'], ['stary.jpg', 'jest.jpg']); const left = fs.readdirSync(path.join(dir, 'img')).sort().join(',');
    ok(left === 'jest.jpg,obcy.jpg', 'sprzątanie usuwa tylko obrazy znane temu komputerowi (' + left + ')');
    // plik w trakcie synchronizacji (ucięty): podgląd nic nie łączy, zapis ze starą wersją nie przechodzi, kopia .bak nie udaje stanu z dysku
    fs.writeFileSync(f, '{"v":1,"items":[{"id":"a"'); await new Promise(r => setTimeout(r, 20));
    ok(!(await E('board-peek', 'Chmura', s3.rev)), 'ucięty plik z chmury: podgląd czeka');
    let thr = null; try { await E('board-save', 'Chmura', { v: 1, name: 'Chmura', items: [{ id: 'a' }], view: {} }, s3.rev); } catch (err) { thr = err.message; }
    ok(thr && /synchronizacji/.test(thr), 'ucięty plik z chmury: zapis czeka, zamiast łączyć z kopią zapasową');
    const s4 = await E('board-save', 'Chmura', { v: 1, name: 'Chmura', items: [{ id: 'a' }, { id: 'zdalny' }], view: {} });   // bez wersji: jak dotąd
    ok(s4.rev === crypto.createHash('sha1').update(fs.readFileSync(f, 'utf8')).digest('hex'), 'wersja po zapisie to skrót zapisanych bajtów');
    // kopia konfliktu z chmury
    fs.writeFileSync(path.join(dir, 'board (konflikt Dropboxa).json'), JSON.stringify({ v: 1, items: [{ id: 'zkopii' }] }));
    const pc = await E('board-peek', 'Chmura', s4.rev); ok(pc && pc.copies && pc.copies[0].items[0].id === 'zkopii' && !pc.board, 'kopia konfliktu chmury jest widoczna');
    await E('board-copy-done', 'Chmura', 'board (konflikt Dropboxa).json');
    ok(!(await E('board-peek', 'Chmura', s4.rev)) && fs.existsSync(path.join(dir, 'board (konflikt Dropboxa).json.polaczona')), 'dołączona kopia zostaje obok i nie wraca');
    // wybór folderu: pusty dostaje kopie blatów, stare zostają
    global.__dirPick = path.join(tmp, 'OneDrive', 'Blat'); fs.mkdirSync(global.__dirPick, { recursive: true });
    const dc = await E('dir-choose');
    ok(dc && dc.copied >= 1 && fs.existsSync(path.join(global.__dirPick, 'Chmura.blat', 'img', 'jest.jpg')) && fs.existsSync(f), 'nowy pusty folder dostaje kopie blatów, stare zostają');
    const lst = await E('boards-list'); ok(lst.dir === global.__dirPick && lst.boards.some(b => b.name === 'Chmura'), 'lista blatów pokazuje nowy folder'); }
  // obrazy na zewnątrz: zapis do folderu pod czytelnymi nazwami (bez nadpisywania) i kopie do przeciągnięcia
  { const E = (c, ...x) => handlers[c]({}, ...x), img = path.join(global.__dirPick, 'Chmura.blat', 'img');
    fs.writeFileSync(path.join(img, 'id1.png'), 'P1'); fs.writeFileSync(path.join(img, 'id2.png'), 'P2');
    global.__dirPick = path.join(tmp, 'Pobrane'); fs.mkdirSync(global.__dirPick, { recursive: true }); fs.writeFileSync(path.join(global.__dirPick, 'Szkic.png'), 'stary');
    const r = await E('images-save', 'Chmura', [{ file: 'id1.png', name: 'Szkic.png' }, { file: 'id2.png', name: 'Szkic.png' }, { file: '../board.json', name: 'a:b?.png' }, { file: 'brak.png', name: 'x.png' }], 'Zapisz obrazy…');
    const got = fs.readdirSync(global.__dirPick).sort().join(',');
    ok(r && r.n === 2 && r.failed === 2 && got === 'Szkic 2.png,Szkic 3.png,Szkic.png' && fs.readFileSync(path.join(global.__dirPick, 'Szkic.png'), 'utf8') === 'stary', 'zapis obrazów nie nadpisuje plików, nie wychodzi poza blat (' + got + ')');
    fs.mkdirSync(path.join(tmp, 'temp'), { recursive: true }); let sd = null; handlers['on:drag-out']({ sender: { startDrag: x => { sd = x; } } }, 'Chmura', [{ file: 'id1.png', name: 'Dom.png' }], null);
    ok(sd && sd.files.length === 1 && path.basename(sd.file) === 'Dom.png' && fs.readFileSync(sd.file, 'utf8') === 'P1' && !sd.file.startsWith(img), 'wyciągany obraz to kopia pod czytelną nazwą, nie plik z blatu'); }
  console.log(fails.length ? 'NIE PRZESZŁO:\n  ' + fails.join('\n  ') : 'W porządku: aktualizacje, synchronizacja i obrazy na zewnątrz (proces główny).'); process.exit(fails.length ? 1 : 0);
})();
