---
name: sprawdzian-wydajnosci
description: Pomiar płynności Blatu przy 500 obrazach; uruchamiać po zmianach w rysowaniu, wczytywaniu obrazów albo zapisie.
---

# Sprawdzian wydajności

W przeglądarce (patrz `test-w-przegladarce`):

```js
await blatTest.newBoard('Wydajność');
let t = performance.now(); await blatTest.addTest(500, 1600, 1000); const add = performance.now() - t;
blatTest.fit(); const pan = await blatTest.fps(2000);
blatTest.zoom(3); const zoom = await blatTest.fps(2000);
```

`fps(ms)` przez podany czas przesuwa i przybliża widok w każdej klatce i zwraca liczbę klatek na sekundę.

## Wyniki bazowe

Chrome bez okna w kontenerze, renderowanie programowe; liczby służą do porównań, nie oddają szybkości na prawdziwym komputerze.

| data | dodanie 500 obrazów | przesuwanie (fps) | przybliżone ×3 (fps) |
|---|---|---|---|
| 2026-11-22 | 22,1 s (głównie tworzenie obrazów testowych) | 54 | 59 |
| 2026-11-25 | 25,8 s; po dodaniu animacji „sprężyna” (porządkowanie 300 obrazów: 24 ms, przejazd 47 fps) | 53 | 59 |
| 2026-11-25 | 22,0 s; po dodaniu mazaka i kolejności warstw (porządkowanie 300 obrazów: 19 ms, przejazd 52 fps) | 54 | 60 |
| 2026-11-27 | 20,2 s; po audycie: pełne obrazy tylko na ekranie, kolejka zapisów, lista blatów bez czytania z dysku (porządkowanie 500 obrazów: 12 ms) | 55 | 59 |
| 2026-11-27 | 23,4 s; po przyciąganiu i wyrównywaniu (ruch myszy przy przeciąganiu z przyciąganiem, 500 obrazów na ekranie: mediana 3–4 ms, najwyżej 11 ms; ten sam pomiar przed zmianą: 53 / 59) | 52 | 58 |
| 2026-12-11 | 9,5 s; po dodaniu strzałek i kształtów (podgląd w aplikacji Claude, okno widoczne; przy ukrytym oknie wychodzi ok. 15 fps — mierzyć tylko przy widocznym) | 61 | 60 |
| 2026-12-11 | po dodaniu tła w kropki (kratka: przesuwanie 60 fps); okno widoczne | 61 | 55 |

## Zasada

Wynik gorszy o więcej niż 30% od ostatniego wiersza albo przesuwanie poniżej 50 fps to sygnał z `ARCHITEKTURA.md`: powiedz o tym Michałowi, zanim pójdziesz dalej. Po świadomej zmianie dopisz nowy wiersz z datą.
