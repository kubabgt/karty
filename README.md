# 🃏 Karty

Pięć gier karcianych w przeglądarce, idealnych na nudny wykład. Trzy pasjanse oraz makao i tysiąc przeciwko komputerowi. Karty są narysowane od zera, w stylu ludowej wycinanki.

### 👉 [Zagraj](https://kubabgt.github.io/karty/)

![Pasjans w trakcie gry](img/zrzut.jpg)

## ✨ Co tu jest

- **Pasjans (Klondike)**: po jednej albo po trzy karty, a każde rozdanie na pewno da się ułożyć
- **Pająk**: jeden, dwa albo cztery kolory
- **FreeCell**: numery rozdań takie same jak w starym Windowsie
- **Makao**: od 2 do 4 graczy, z karami, żądaniami i krzyczeniem „makao!”
- **Tysiąc**: trzech graczy, licytacja, musik, meldunki i gra do 1000 punktów

W pasjansach karty można przeciągać albo po prostu klikać. `Ctrl+Z` cofa, `H` podpowiada, a zaczęte rozdanie czeka, aż wrócisz.

## 🤓 Jak to działa (w skrócie)

Zasady gier są oddzielone od wyglądu, więc testy same rozgrywają setki partii i pilnują, żeby żadna karta nie wyparowała.

Przeciwnicy w tysiącu nie podglądają kart. Przed każdym ruchem losują 60 możliwych układów tego, czego nie widzą, dogrywają je do końca i wybierają ruch, który średnio wychodzi najlepiej.

## 📁 Co jest w folderach

| Gdzie | Co tam jest |
| --- | --- |
| `js/solitaire.js` | zasady pasjansów |
| `js/makao.js, js/tysiac.js` | zasady makao i tysiąca razem z przeciwnikami |
| `js/*-ui.js` | to, co widać i klika się w każdej grze |
| `js/deck.js, js/board.js` | talia, wygląd kart i stół |
| `js/seeds.js` | numery pasjansów, które da się ułożyć |
| `js/app.js` | menu i przełączanie gier |
| `tools/znajdz.mjs` | szuka rozdań do `seeds.js` |
| `test/` | testy, które grają w karty |
| `css/` | wygląd strony |
| `img/` | zrzuty do tego README |
| `index.html` | strona, od niej wszystko startuje |

## 🚀 Jak odpalić u siebie

Nic nie trzeba instalować ani budować, wystarczy zwykły serwer plików:

```
python -m http.server
```

i wchodzisz na http://localhost:8000. Testy (potrzebny Node): `npm test`.
