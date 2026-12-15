# Architektura Blatu

## Pliki

- `main.js` — proces główny Electrona: okno, menu, ustawienia (`ustawienia.json` w danych programu), zapis i odczyt blatów, protokół `blat://`, pobieranie obrazów przeciągniętych z przeglądarki, sprawdzanie aktualizacji.
- `preload.js` — most `window.api` między oknem a procesem głównym.
- `renderer/index.html` — układ i style (zmienne kolorów jak w Gapie, jasny i ciemny motyw).
- `renderer/app.js` — tablica: rysowanie, narzędzia, zaznaczanie, cofanie, przyjmowanie obrazów, skróty, `window.blatTest`.
- `renderer/i18n.js`, `renderer/lang/en.js` — napisy (polski jest kluczem, angielski w słowniku).
- `renderer/web-api.js` — zastępczy `api` w pamięci, działa tylko w przeglądarce (do testów).
- `scripts/serve.mjs` — serwer do testów w przeglądarce; `scripts/tlumaczenia.mjs` — sprawdzenie słownika.
- `build/` — ikony i podpisywanie ad hoc na Macu; `.github/workflows/build.yml` — budowanie instalatorów na żądanie (wydanie tworzy zadanie `check`, jeszcze nie jako „latest”; zadania dla Maca i Windows dokładają do niego pliki, a zadanie `latest` oznacza je jako najnowsze dopiero, gdy są w nim instalatory dla Windows i obu Maców — programy nie widzą wydania bez swojego instalatora); `.github/workflows/lockfile.yml` — odświeża `package-lock.json` i wypycha go od razu na `main` (w rozmowach z asystentem często nie ma sieci).

## Tryb bez nawigacji i pełny ekran

Jak w Gapie: Tab dodaje do `body` klasę `bare`, która chowa pasek i listę tablic. Na Macu płótno sięga samej góry okna: przyciski okna pokazują się nad nim tylko przy ruchu myszy (`setWindowButtonVisibility`), a okno przesuwa się za niewidoczny pas 28 px przy górnej krawędzi. Na Windows zostaje pasek 32 px na systemowe przyciski okna. Pełny ekran (⌃⌘F, Ctrl+spacja) włączony z programu od razu chowa interfejs, a po wyjściu przywraca poprzedni stan. Pastylka w prawym górnym rogu pojawia się przy ruchu myszy. Widok przesuwamy o różnicę położenia płótna, żeby obrazy nie przeskakiwały.

## Przypięcie w trybie bez nawigacji

Gdy okno jest przypięte („zawsze na wierzchu”), w trybie bez nawigacji widać przypinkę z pastylki — ten sam przycisk i ten sam rozmiar. Bez ruchu myszy przejeżdża ona do narożnika okna (na Windows z systemowymi przyciskami: tuż obok nich), a po ruchu myszy wraca na swoje miejsce w pastylce, która wyrasta wokół niej. Przesunięcie do narożnika liczy `pinCorner()` (zmienne `--pin-dx`, `--pin-dy` na `#fspill`) przy zmianie trybu, przypięcia, pełnego ekranu, przycisków okna i rozmiaru okna. Sama przypinka nie jest obszarem `no-drag`, więc róg okna dalej da się przeciągać.

## Własne przyciski okna na Windows

Opcja w ustawieniach „Przyciski okna w stylu Blatu” (tylko Windows, `settings.ownButtons`). Okno powstaje wtedy bez systemowej nakładki (`titleBarStyle: 'hidden'` bez `titleBarOverlay`), a minimalizuj, maksymalizuj/przywróć i zamknij rysuje Blat: w zwykłym widoku na końcu górnego paska, w trybie bez nawigacji w pastylce przy samym rogu (razem z przypinką, interfejsem i pełnym ekranem). Sterują oknem przez `win-ctl`; stan maksymalizacji przychodzi zdarzeniem `win-max`. Zamknij ma czerwone tło przy najechaniu, jak w Windows. Ustawienie działa od utworzenia okna, więc jego zmiana zapisuje blat i uruchamia Blat ponownie. W wąskim oknie (≤ 460 px) zostaje samo „zamknij”. Bez systemowych przycisków znika menu przyciągania okien Windows 11 po najechaniu na „maksymalizuj” (zostają Win+strzałki i przeciąganie do krawędzi ekranu).

## Mazak (element „drawing”)

Kreska to element typu `drawing` (nazwa wspólna z Blatem w przeglądarce): `x, y, w, h` jak inne elementy, punkty `pts` względem `(x, y)` w rozmiarze bazowym `bw × bh` (SVG z `viewBox` i `preserveAspectRatio="none"`, więc skaluje się razem z `w × h`), grubość `sw`, kolor `c` i `parent` — id obrazu, na którym kreskę narysowano (≥ 60% punktów na obrazie, licząc od wierzchu). Kreski przesuwają się, skalują (zmiana rozmiaru, porządkowanie) i usuwają razem z obrazem; przesunięta osobno kreska szuka nowego obrazu. Obszar kreski ma `pointer-events:none`, klikalny jest tylko niewidoczny, szerszy ślad `.hit`, żeby kreska nie zasłaniała obrazu. Warstwy: elementy dostają `z-index` wg (z, kolejność dodania), kreska tuż nad swoim obrazem. Ślad `.hit` ma ok. 12 px na ekranie i odświeża się po przybliżeniu; kreska przesunięta bez swojego obrazu (myszą lub strzałkami) szuka nowego (`reparent`). Uwaga: Blat starszy niż 0.2.5 nie zna `drawing` — pokaże w miejscu kreski pusty, klikalny prostokąt, a porządkowanie potraktuje kreski jak notatki. Blaty z kreskami otwieramy więc tylko w 0.2.5 i nowszych (aktualizacja przychodzi sama).

## Strzałki i kształty (elementy „arrow” i „shape”)

Narzędzie Kształty (K) rysuje strzałkę, linię, prostokąt albo elipsę; rodzaj, kolor (kolory mazaka bez zakreślacza) i grubość wybiera się w pasku obok narzędzi, zapamiętane w `localStorage` (`blatShape`). Nazwy jak w Blacie w przeglądarce: strzałka i linia to `arrow` (linia ma `head: false`), prostokąt i elipsa to `shape` z `kind: 'rect' | 'ellipse'`; zapis jest płaski (bez `data`), tak jak reszta elementów Blatu.

Strzałka trzyma końce w układzie blatu (`x1, y1, x2, y2`), a `x, y, w, h` to prostokąt wokół nich (zaznaczanie ramką, dopasowanie widoku). Koniec może być przyczepiony do obrazu, notatki albo ramki (`a`, `b` = `{ id }`; ramka łapie tylko przy swojej krawędzi). Przyczepiony koniec leży zawsze na środku boku, a bok `arrowGeom` wybiera od nowa przy każdym rysowaniu tak, żeby droga była najkrótsza (wybór Michała 11.12.2026: tylko środki boków). `drawItem` elementu odświeża przyczepione do niego strzałki (spis `arrowIdx`, liczony od nowa, gdy zmieni się lista elementów). Przesuwanie, strzałki klawiatury, wspólne skalowanie i wklejanie przesuwają końce strzałki (`shiftItem`), wolny koniec zostaje tam, gdzie był. Usunięcie elementu odczepia koniec w miejscu, w którym stał. Kopia i wycięcie zabierają strzałki, których wszystkie przyczepione końce są w kopii (`withArrows`); przy przesuwaniu ich nie dokładamy. Zaznaczona sama strzałka ma kółka na końcach (`.ae`) do przepięcia; ⌥ / Alt rysuje bez przyczepiania (w tym narzędziu nie przesuwa widoku — do tego spacja), Shift prostuje co 45°. Wyrównywanie zabiera wolne strzałki leżące w ramce; przy przejeździe obrazów przyczepione strzałki chowają się na pół sekundy. Strzałki nie liczą się jako elementy (lista blatów, ramka, schowek).

Grubość `sw` strzałek i kształtów to jedna z trzech wartości w jednostkach blatu (`SHAPE_W`: 3, 6, 12), ta sama bez względu na przybliżenie przy rysowaniu (do 0.5.0 zależała od niego; starsze strzałki dostają najbliższą z trzech w `arrowGeom`). Kształt to sam kontur w swoim prostokącie; jego grubość rośnie przy skalowaniu razem z obrazem. Narysowany na obrazie dostaje `parent` jak kreska mazaka i jedzie z nim (`isMark`: kreska albo kształt). Kreski, kształty i strzałki (`isSoft`) nie biorą udziału w wyrównywaniu, przyciąganiu ani liczeniu elementów ramki. Obszar strzałki i kształtu ma `pointer-events:none`, klika się tylko ślad `.hit`. W ciemnym motywie czarna strzałka i czarny kształt poza obrazem rysują się jasno (w pliku zostają czarne). Uwaga: Blat starszy niż 0.5 nie zna `arrow` i `shape` — pokaże w ich miejscu puste prostokąty.

## Tło płótna i kratka

Kratka z przyciąganiem albo gładkie tło — do wyboru w ustawieniach, zapamiętane w `localStorage` (`blatBg`, domyślnie kratka; od 14.12.2026 bez kropek — zapamiętane kropki stają się kratką, `bgFrom`). Wzór to `background-image` samego `main` (gradient, bez obrazków), a `bgView` przy każdej zmianie widoku ustawia jego rozmiar i położenie (`view.x, view.y`), więc kratka jedzie i skaluje się razem z płótnem. Oczko (`gridStep`) ma 20 px blatu, przy oddaleniu 100, 500…, żeby na ekranie nie było gęstsze niż 12 px. Kolor `--gridl` jest osobny dla jasnego i ciemnego motywu.

Gdy kratka jest włączona, przyciąga się do oczka, które widać (`gsnap`, `gridPt`; oczko to zawsze liczba całkowita): przesuwany element lewym górnym narożnikiem (`snapMove`), przeciągany narożnik przy zmianie rozmiaru (`resizeBox`), nowa ramka, prostokąt i elipsa oraz wolne końce strzałek. Przyciąganie do innych elementów wygrywa z kratką (w swojej osi; przy obrazie z zachowanymi proporcjami kratka działa tylko wtedy, gdy nic innego nie przyciąga). ⌥ / Alt wyłącza oba. Koniec strzałki najpierw szuka elementu pod kursorem, a na kratkę staje dopiero, gdy nic nie złapał. Sprawdziany zaczynają bez kratki i na końcu przywracają ustawienie, nie zapisując go (`setBg(m, true)`).

## Znaczki (pole `emoji`)

Obraz, notatka i ramka mogą mieć listę emoji w polu `emoji` (np. `["👍", "⭐"]`). Rząd znaczków siedzi na dolnej krawędzi elementu, 16 px ekranu od lewego rogu (żeby nie zasłaniał uchwytu), i ma zawsze tę samą wielkość na ekranie: `scale(var(--iz))`, gdzie `--iz` = 1/przybliżenie ustawiane w `applyView` tylko na samych rzędach znaczków (na `#world` przeliczałoby styl wszystkich elementów przy każdej klatce). Wybór ośmiu znaczków (`emojiPick`) otwiera klawisz R albo prawy klik („Znaczek…”); przycisk przełącza znaczek na wszystkich zaznaczonych, kliknięcie znaczka na blacie go zdejmuje. W pisanej notatce znaczków nie ma, żeby nie trafiły do tekstu.

## Synchronizacja przez folder w chmurze

Folder blatów da się wskazać w ustawieniach („Folder blatów…”, `settings.dir` w procesie głównym), np. w OneDrive, Dropboxie albo na Dysku Google; ten sam folder wskazuje się na drugim komputerze. Pusty nowy folder dostaje kopie blatów z poprzedniego (stare zostają na miejscu); folder, w którym blaty już są, zostaje bez zmian. Serwera nie ma — pliki przenosi program chmury.

- **Wersja pliku.** Skrót (sha1) treści `board.json`, liczony z tych samych bajtów, które przeczytano albo zapisano (`readStrict`, `sha(data)`); `fileRev` do szybkiego sprawdzania przelicza go tylko po zmianie czasu, rozmiaru albo i-węzła pliku. Okno podaje wersję przy zapisie; jeśli na dysku jest inna, `board-save` niczego nie zapisuje i oddaje stan z dysku.
- **Plik w trakcie synchronizacji** (pusty albo ucięty) nie jest łączony ani zastępowany kopią `.bak` (starszą, mogła przyjść z drugiego komputera): podgląd czeka, zapis rzuca błąd i ponawia się za 2 s.
- **Łączenie element po elemencie** (`mergeItems`, trójstronnie: stan z ostatniego odczytu/zapisu `syncBase`, okno, dysk). Zmiana z jednej strony wygrywa z brakiem zmiany po drugiej; ten sam element zmieniony na obu — zostaje wersja z tego komputera; usunięcie przegrywa z edycją. Przyjęta zmiana trafia do tego samego obiektu (odwołania w oknie zostają ważne). Strzałki przyczepione do usuniętych elementów się odpinają. Widok i nazwa zostają z okna. Po przyjęciu cudzych zmian cofanie jest czyszczone.
- **Nie pod ręką:** w trakcie przeciągania albo pisania (notatka, nazwa ramki lub blatu) ani sprawdzanie, ani zapis z konfliktem nie łączą — zapis czeka sekundę i próbuje znowu.
- **Sprawdzanie** co 3 s, gdy okno widać, i po powrocie do okna (`board-peek`); lista blatów odświeża się po powrocie do okna najwyżej co 15 s.
- **Kopie konfliktów chmury** („board (… conflicted copy …).json” z Dropboxa, „board-KOMPUTER.json” z OneDrive): ich elementy, których w blacie nie ma, dołączają się (bez usuwania), a kopia zostaje obok jako `….polaczona`.
- **Folder, który zniknął i wrócił** z inną treścią dostaje sumę: elementy z okna i te z pliku (nic nie jest usuwane).
- **Obrazy** przychodzą z chmury osobno i bywają po `board.json`: obraz, który się nie wczytał, próbuje ponownie co 3 s przez minutę. Sprzątanie nieużywanych obrazów usuwa tylko pliki, które to okno widziało w blacie (`seenImgs`), i nie te, które usunięto na drugim komputerze (`remoteGone`, tam można cofnąć).
- **Czego nie ma:** pracy na żywo we dwóch. Ten sam element zmieniony naraz na obu komputerach — wygrywa ten, który zapisze. Pliki tymczasowe i `board.json.bak` też jadą przez chmurę.

## Ikona

Źródło to `projekt/logo/blat.svg` (wypchnięta kratka na #FF6B1A, wspólna rodzina z Gapą i Modo). `build/icon.png` (1024 px, kwadrat 824 px według siatki Apple), `build/icon-win.png` (1024 px, bez marginesu, tak jak w Gapie — inaczej w menu Start ikona wychodzi mniejsza od ikon Gapy i Modo) i `renderer/favicon.png` (64 px) renderujemy z niego przez `rsvg-convert`.

## Format tablicy

Tablice leżą w `Dokumenty/Blat/`. Każda to folder `<Nazwa>.blat`:

```
board.json   { v:1, name, items:[…], view:{x,y,z}, modified }
board.json.bak   poprzednia wersja (gdy board.json jest uszkodzony, wczytujemy ją)
img/         <id>.<ext> (pełny obraz) i <id>-m.webp (miniatura, gdy obraz ma więcej niż 768 px)
```

Element ma `id, type, x, y, w, h, z` oraz zależnie od typu `img:{full, thumb, w, h, src}`, `text` albo `name`. Usunięte obrazy sprzątamy z `img/`, gdy okno przechodzi do innego blatu (`images-prune`), a nie przy każdym usunięciu, żeby cofnięcie w trakcie pracy wciąż miało pliki. Zostają też pliki obrazów w schowku (wycięte) i pliki właśnie zapisywane przez trwający import.

### Zapis

Autozapis wysyła sam JSON. Proces główny zapisuje go do pliku tymczasowego o niepowtarzalnej nazwie, robi `fsync`, odkłada poprzednią wersję jako `board.json.bak` i podmienia plik. Zapisy jednego blatu idą w kolejce, nigdy dwa naraz. Na Windows podmiana bywa chwilowo odrzucana (OneDrive, antywirus) — wtedy kilka prób, a nieudany zapis okno ponawia samo po 2 s. Zapis nie tworzy folderu blatu: blat przeniesiony do kosza nie wraca. Przy zamykaniu okna, przy ⌘Q, wylogowaniu i wyłączeniu komputera (`before-quit`) oraz przed instalacją aktualizacji proces główny prosi okno o zapis ostatnich zmian i widoku (najpierw kończy edycję notatki albo nazwy) i czeka na potwierdzenie, najwyżej 3 s. Gdy zapis się nie uda, okno zostaje otwarte z komunikatem, a drugie zamknięcie w ciągu 20 s zamyka bez zapisu (później okno znów jest pytane o zapis); aktualizacja się wtedy nie instaluje. Nazwa blatu to nazwa folderu: `board-load` nadpisuje nią pole `name` z `board.json`. Gdy folder blatu zniknie (kosz, odłączony dysk, OneDrive), zmiany czekają w oknie z trwałym napisem, a zapis próbuje co 10 s. Zmiana nazwy blatu dotyczy blatu otwartego w chwili jej rozpoczęcia; przełączenie blatu czeka, aż się skończy. Import kilku obrazów kończy się zawsze w blacie, na którym się zaczął, nawet jeśli w trakcie przełączono blat (wtedy dopisuje go proces główny przez `board-append`, w tej samej kolejce co zapisy i odczyty tego blatu).

Folder zamiast jednego pliku pozwala zapisywać po każdej zmianie sam lekki JSON. Wysłanie tablicy komuś to spakowanie folderu.

## Rysowanie

Każdy element to zwykły `div` w warstwie przesuwanej transformacją (`translate` i `scale`). Przesuwanie i przybliżanie zmienia jedną transformację, więc nie przerysowuje elementów. Po zatrzymaniu przybliżania albo przesuwania podmieniamy miniatury na pełne obrazy tam, gdzie obraz na ekranie przekracza 720 px **fizycznych** (na ekranie Retina to już 360 px CSS), ale tylko dla obrazów na ekranie albo w pasie pół ekranu wokół niego; obrazy dalej wracają do miniatury.

Cofanie trzyma migawki listy elementów (do 120 kroków). To proste i wystarcza, dopóki tablice mają setki, a nie dziesiątki tysięcy elementów.

## Kopiowanie do innych programów

⌘C / ⌘X (i „Kopiuj” / „Wytnij” w menu) zapisuje do schowka tekst-znacznik kopii Blatu, jak dotąd. Gdy w kopii jest obraz, Blat zapamiętuje go (`clipMark`) i zapisuje do schowka systemu **sam obraz, bez tekstu** (`clipFlush`) — sekundę po kopii albo wcześniej, gdy okno traci fokus (przejście do innego programu), a także przy zamykaniu okna (po zapisie blatu, najwyżej 1,5 s, żeby całość zmieściła się w 3 s procesu głównego). Word, Notatki czy pola tekstowe w Chrome nie wklejają więc znacznika zamiast obrazu. Każda kopia, która naprawdę coś zapisuje (także zwykły tekst w notatce, polu albo zaznaczony tekst), podbija `clipGen` i unieważnia starszy obraz; puste ⌘C nic nie unieważnia.

Schowek mieści jeden obraz: idzie pierwszy obraz kopii (z zaznaczenia albo z ramki), sam plik, bez kresek mazaka. JPEG i PNG proces główny czyta z pliku (`clip-write`, nazwa przez `imgName`, tylko z folderu blatu). Gdy się nie uda albo wymiary nie zgadzają się z Blatem (JPEG w CMYK, 16 bitów, obrót z EXIF), obraz dekoduje okno i przysyła PNG — tak samo dla WebP i GIF, których Windows nie odczyta. PNG z okna: do 150 MB i do 8192×8192 px, wymiary sprawdzane w nagłówku przed dekodowaniem. Obrót zdjęcia o 180° z EXIF (te same wymiary) nie jest wykrywany.

Po zapisie proces główny pamięta odcisk obrazu w schowku: wymiary i SHA-1 całej bitmapy (liczone tylko przy zgodnych wymiarach). Przy wklejaniu w Blacie, gdy w schowku nie ma tekstu, a jest obraz, `clip-ours` porównuje odciski — ale tylko gdy obraz zapisała bieżąca kopia (`clipWrittenGen`). Zgodny znaczy własną kopię (wraca kopia Blatu z notatkami i ramkami); niezgodny albo stary nasz obraz przywrócony z historii schowka — zwykły import.

## Przyciąganie, skalowanie wielu i wyrównywanie

Przyciąganie jest przeniesione 1:1 z Blatu w przeglądarce (`snapMove`, `spacingSnap`, `resizeBox`, próg 6 px na ekranie): przesuwany element (albo cała przesuwana grupa) przyciąga się krawędziami i środkiem do linii innych elementów widocznych na ekranie oraz do równych odstępów w rzędzie lub kolumnie; zmiana rozmiaru przyciąga przeciągany narożnik. Linie pomocnicze rysujemy w warstwie `#guides` w świecie, o grubości 1 px na ekranie. Cele i odstępy liczymy raz na przeciąganie (`snapCache`), bo przy setkach obrazów na ekranie liczenie odstępów (n²) przy każdym ruchu myszy byłoby za wolne. ⌥ / Alt w trakcie przeciągania wyłącza przyciąganie.

Zaznaczony element i wspólna ramka `#gbox` kilku zaznaczonych mają uchwyty we wszystkich czterech narożnikach (`addHandles`, `resizeCorner`): przeciągany narożnik się przesuwa, przeciwległy stoi. Wspólna ramka skaluje wszystko naraz (z zawartością ramek i kreskami mazaka) z zachowaniem proporcji. Notatka zmienia tylko szerokość (wysokość wynika z tekstu); za lewy narożnik stoi jej prawa krawędź. Notatka (`note`) wygląda jak żółta karteczka (kolor stały, ten sam w obu motywach, tylko w CSS — w danych nic się nie zmieniło): nowa ma 220 px szerokości i co najmniej 100 px wysokości, rośnie w dół z tekstem, nie zwęża się poniżej 80 px. Uchwyty zmiany rozmiaru są dziećmi elementu notatki, więc na czas pisania je zdejmujemy — inaczej kursor trafia do środka uchwytu. Zaznaczona ramka ma dodatkowo uchwyty na środkach boków (`EDGES`: `t`, `b`, `l`, `r`): przesuwają tylko jeden bok, zawartość stoi, a przyciąganie działa tylko w osi tego boku (parametr `only` w `resizeBox`); na ramce mniejszej niż 56 px na ekranie zostają same narożniki.

Wyrównywanie (`alignSel`) działa na jednostkach: ramka razem z zawartością albo pojedynczy obraz lub notatka; kreski jadą za swoim obrazem. Sposoby: do lewej, prawej, góry, dołu, do osi pionowej i poziomej, równe odstępy (skrajne elementy zostają, potrzebne co najmniej trzy), wspólna wysokość i szerokość (mediana zaznaczonych, proporcje obrazów zostają, elementy w rzędzie zachowują odstępy). Każde wyrównanie to jeden krok cofania i płynny przejazd (`glide`).

Pasek wyrównywania (`#abar`, `initAbar`, `updateAbar`) pojawia się sam nad wspólną ramką, gdy zaznaczone są co najmniej dwa elementy: sześć wyrównań i dwa równe odstępy, te same co w menu przycisku „Ułóż i wyrównaj” i pod skrótami. Leży poza płótnem (`position: fixed`, stała wielkość na ekranie), więc jego położenie liczymy z widoku; chowa się na czas wciśniętego przycisku myszy na płótnie, ruchu widoku i otwartego menu oraz gdy zaznaczenia nie widać na ekranie; kółko i gładzik nad paskiem przekazujemy płótnu, a pod kursorem stoi w miejscu, żeby kolejne kliknięcie trafiło w ten sam przycisk. Kliknięcie myszą nie zabiera fokusu płótnu. Reakcję „tak / nie” pokazuje przycisk, który wywołał wyrównanie (`reactBtn`).

Płótno (`main`) nie może się przewijać: fokus pola tekstowego przy krawędzi przewijał je mimo `overflow:hidden` i współrzędne kursora rozjeżdżały się z elementami — nasłuch `scroll` zawsze wraca na zero.

## Przyjmowanie obrazów

- Przeciągnięcie plików z dysku, z Gapy albo z Findera i Eksploratora.
- Przeciągnięcie obrazu z przeglądarki (adres pobiera proces główny przez `net.fetch`, bo okno blokuje CORS; tylko obrazy, do 100 MB).
- Wklejanie ze schowka.
- Później: wysłanie widoku z Modo i z Gapy bez przeciągania.

Duże obrazy zmniejszamy do 4096 px i zapisujemy jako WebP; mniejsze JPG, PNG, WebP i GIF zostają w oryginale.

## Obrazy na zewnątrz

- **⌘C / Ctrl+C:** pierwszy zaznaczony obraz trafia do schowka systemu w pełnej rozdzielczości (opis wyżej, przy schowku).
- **„Zapisz obraz…” / „Zapisz obrazy…”** (prawy przycisk; ramka zapisuje swoje obrazy): okno wybiera folder (domyślnie Pobrane, potem ostatnio wybrany — `saveDir` w ustawieniach), a proces główny (`images-save`) kopiuje pełne pliki. Nazwa pliku to nazwa, pod którą obraz trafił do Blatu (`img.src`, bez adresu), albo „obraz”; istniejących plików nie nadpisujemy („nazwa 2”).
- **Wyciągnięcie poza okno:** przesuwany obraz, gdy kursor wyjdzie poza okno, wraca na miejsce (bez kroku cofania), a proces główny (`drag-out`) kopiuje pliki do folderu tymczasowego `Blat-wyciagniete-*` i woła `startDrag` — tak, żeby „przenieś” w Finderze nie zabrał pliku z blatu. Kopie leżą dzień, sprzątamy je przy starcie i przy kolejnych przeciąganiach. Upuszczenie z powrotem w oknie Blatu nic nie dodaje (`outDrop`). Na pełnym ekranie wyciągania nie ma. Obsługa `drag-out` i miniatura pod kursorem pochodzą z Gapy (`gapa/main.js`, `drag-out`); różnica: w Gapie przeciąganie zaczyna `dragstart`, w Blacie wyjście kursora poza okno przy przesuwaniu.

## Bezpieczeństwo okna

Okno działa w piaskownicy (`sandbox`, `contextIsolation`, bez `nodeIntegration`) i widzi tylko `window.api` z `preload.js`. Nie ma wywołania, które czytałoby dowolny plik, a zapis poza folder blatów robi tylko „Zapisz obrazy…” (do folderu wskazanego przez użytkownika w oknie systemu) i wyciąganie (kopie w folderze tymczasowym): obrazy z dysku przychodzą przez przeciągnięcie (`File` w oknie), a nazwy blatów i plików obrazów są oczyszczane, więc nie wychodzą poza folder blatów. Zamiast domyślnego menu Electrona jest własne (na Macu role Electrona: program, File z ⌘W, Edit, View z samym pełnym ekranem ⌃⌘F, Window — wszystkie po angielsku, żeby nie mieszać języków; na Windows żadne, więc nie działa też F11, pełny ekran to Ctrl+spacja). Nie ma więc przeładowania okna ⌘R / Ctrl+R ani narzędzi deweloperskich. Aktualizacja uruchamia instalator dopiero po sprawdzeniu rozmiaru i sumy SHA-256 z wydania GitHuba (pole `digest`; gdy wydanie go nie ma, sprawdzamy sam rozmiar). Pobieranie przerywa się po 30 s bez danych. Błędy aktualizacji idą do okna jako kody i są tłumaczone tam.

## Licencje

Blat ma licencję MIT. Wszystkie zależności służą tylko do budowania i nie trafiają do programu. Trzy pośrednie zależności electron-buildera (`sanitize-filename`, `truncate-utf8-bytes`, `utf8-byte-length`) mają licencję WTFPL lub WTFPL/ISC — z MIT nie ma konfliktu.

## Wspólne z Gapą i Modo

Ten sam wygląd (zmienne kolorów, nagłówek, przyciski okna), ten sam sposób aktualizacji z wydań GitHuba, te same zasady testów w przeglądarce. Programy na razie rozmawiają przez zwykłe przeciąganie plików; wspólny kod przenosimy dopiero, gdy będzie go dużo.

## Sygnały, że trzeba wrócić do tematu

- **Pamięć:** tablica z kilkuset dużymi obrazami zajmuje więcej niż około 1,5 GB albo cofanie zauważalnie zwalnia. Wtedy wirtualizacja elementów poza ekranem albo cofanie oparte na różnicach.
- **Wydajność:** sprawdzian wydajności spada o więcej niż 30% względem tabeli w umiejętności `sprawdzian-wydajnosci`, albo przesuwanie przy 500 obrazach schodzi poniżej 50 klatek. Wtedy rozważamy canvas lub WebGL.
- **Wspólny kod z Gapą:** gdy kopiujemy z Gapy więcej niż dekodery i aktualizację, czas na wspólny pakiet.
- **Synchronizacja z Blatem w przeglądarce:** format jest zgodny w nazwach typów, ale synchronizacja to osobny projekt, nie łatka na wersję desktopową. Synchronizacja między komputerami przez folder w chmurze (wyżej) nie jest tym projektem; jeśli zaczną ginąć zmiany przy pracy na dwóch komputerach naraz albo pojawi się potrzeba pracy na żywo, wracamy do serwera jak w Blacie na plankton.group.
