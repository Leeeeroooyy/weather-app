Jednoduchá jednostránková aplikace (SPA) pro zobrazení 5denní předpovědi počasí

## Funkce
- Výběr města z lokálního souboru `city.list.json` s jednoduchými našeptávači
- Načítání předpovědi z REST API **OpenWeatherMap** (`/data/2.5/forecast`) v jednotkách **metric**
- Skupinové zobrazení záznamů po dnech, ikony počasí, rychlost a směr větru
- Uložení **API klíče** a **naposledy vybraného města** do `localStorage`
- Tlačítko **My location** (geolokace) pro rychlé načtení předpovědi dle polohy
- Optimalizace pro velký seznam měst: interní zjednodušený index, debounce vyhledávání

## Požadavky
- API klíč z [openweathermap.org/api](https://openweathermap.org/api).
- Lokální webový server (kvůli načítání JSONu přes `fetch`)
- Soubor `city.list.json`

## Jak spustit
1. Stáhněte a rozbalte seznam měst
2. Spusťte lokální server v adresáři projektu
3. Do pole vložte OWM API key → Save
4. Začněte psát název města

Pokud stránku otevřete přes index.html, prohlížeč zablokuje fetch() a uvidíte chybu typu *NetworkError*. Vždy používejte lokální server.